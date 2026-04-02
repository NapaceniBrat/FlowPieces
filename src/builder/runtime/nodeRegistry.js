export const SUPPORTED_RUNTIME_NODE_TYPES = ["input", "process", "output"];

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function getPrimaryInput(inputs) {
  const values = Object.values(inputs);
  return values[0];
}

function getOutputInput(inputs) {
  const values = Object.values(inputs);
  if (values.length <= 1) return values[0];
  return values;
}

function getValueAtPath(value, path) {
  if (!path) return value;
  return path
    .split(".")
    .map((segment) => segment.trim())
    .filter(Boolean)
    .reduce((current, segment) => {
      if (current === null || current === undefined) return undefined;
      return current[segment];
    }, value);
}

function formatPreview(value, format) {
  if (format === "text") {
    return typeof value === "string" ? value : String(value ?? "");
  }

  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value ?? "");
  }
}

function parseInputValue({ source, dataType, value }) {
  const rawValue = value ?? "";

  if (source === "json") {
    return JSON.parse(rawValue);
  }

  switch (dataType) {
    case "number":
      return Number(rawValue);
    case "boolean":
      return rawValue === true || rawValue === "true" || rawValue === "1";
    case "object":
    case "array":
      return JSON.parse(rawValue);
    case "any":
      try {
        return JSON.parse(rawValue);
      } catch {
        return rawValue;
      }
    case "string":
    default:
      return rawValue;
  }
}

export const nodeExecutors = {
  input: async ({ node }) => {
    const config = node.data?.config ?? {};
    const source = config.source || "manual";
    const dataType = config.dataType || "string";

    if (!["manual", "json"].includes(source)) {
      return {
        success: false,
        error: `Unsupported input source "${source}"`,
      };
    }

    try {
      const output = parseInputValue({
        source,
        dataType,
        value: config.value,
      });

      return {
        success: true,
        output,
        meta: { source, dataType },
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to parse input value: ${error.message}`,
      };
    }
  },

  process: async ({ node, inputs }) => {
    const config = node.data?.config ?? {};
    const operation = config.operation || "passThrough";
    const expression = (config.expression || "").trim();
    const matchValue = config.matchValue ?? "";
    const primaryInput = getPrimaryInput(inputs);

    try {
      switch (operation) {
        case "passThrough":
          return {
            success: true,
            output: primaryInput,
            meta: { operation },
          };

        case "uppercase":
          return {
            success: true,
            output: String(primaryInput ?? "").toUpperCase(),
            meta: { operation },
          };

        case "lowercase":
          return {
            success: true,
            output: String(primaryInput ?? "").toLowerCase(),
            meta: { operation },
          };

        case "trim":
          return {
            success: true,
            output: String(primaryInput ?? "").trim(),
            meta: { operation },
          };

        case "map": {
          if (!Array.isArray(primaryInput)) {
            return {
              success: false,
              error: "Map operation requires an array input",
            };
          }

          const output = expression
            ? primaryInput.map((item) => getValueAtPath(item, expression))
            : primaryInput.map((item) => item);

          return {
            success: true,
            output,
            meta: { operation, expression },
          };
        }

        case "filter": {
          if (!Array.isArray(primaryInput)) {
            return {
              success: false,
              error: "Filter operation requires an array input",
            };
          }

          const output = expression
            ? primaryInput.filter((item) => {
                const candidate = getValueAtPath(item, expression);
                if (matchValue === "") return Boolean(candidate);
                return String(candidate) === String(matchValue);
              })
            : primaryInput.filter(Boolean);

          return {
            success: true,
            output,
            meta: { operation, expression, matchValue },
          };
        }

        case "merge": {
          const inputValues = Object.values(inputs);
          const output = inputValues.every(isPlainObject)
            ? Object.assign({}, ...inputValues)
            : inputValues.flatMap((value) => (Array.isArray(value) ? value : [value]));

          return {
            success: true,
            output,
            meta: { operation, inputCount: inputValues.length },
          };
        }

        default:
          return {
            success: false,
            error: `Unsupported process operation "${operation}"`,
          };
      }
    } catch (error) {
      return {
        success: false,
        error: error.message || "Process execution failed",
      };
    }
  },

  output: async ({ node, inputs, context }) => {
    const config = node.data?.config ?? {};
    const destination = config.destination || "preview";
    const format = config.format || "json";
    const output = getOutputInput(inputs);
    const preview = formatPreview(output, format);

    const finalOutput = {
      nodeId: node.id,
      label: node.data?.label || node.id,
      destination,
      format,
      output,
      preview,
    };

    context.finalOutputs.push(finalOutput);

    return {
      success: true,
      output,
      meta: {
        destination,
        format,
        preview,
        isFinalOutput: true,
      },
    };
  },
};

export function getNodeExecutor(nodeType) {
  return nodeExecutors[nodeType];
}
