export const BUILDER_CONFIGS = {
  input: {
    label: "Input",
    type: "inputNode",
    inputType: null,
    outputType: "any",
    description: "Provide a manual or JSON value",
    config: { source: "manual", dataType: "string", value: "" },
  },
  process: {
    label: "Process",
    type: "processNode",
    inputType: "any",
    outputType: "any",
    description: "Apply a safe built-in operation",
    config: { operation: "passThrough", expression: "", matchValue: "" },
  },
  output: {
    label: "Output",
    type: "outputNode",
    inputType: "any",
    outputType: null,
    description: "Preview a final runtime result",
    config: { destination: "preview", format: "json" },
  },
};

let idCounter = 0;

export function createBuilderNode(nodeType) {
  const cfg = BUILDER_CONFIGS[nodeType];
  if (!cfg) return null;
  idCounter += 1;
  return {
    id: `b-${idCounter}`,
    type: cfg.type,
    position: {
      x: 150 + Math.random() * 100,
      y: 100 + Math.random() * 100,
    },
    data: {
      label: cfg.label,
      nodeType,
      inputType: cfg.inputType,
      outputType: cfg.outputType,
      description: cfg.description,
      config: { ...cfg.config },
    },
  };
}
