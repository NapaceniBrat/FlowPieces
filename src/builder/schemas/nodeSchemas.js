// Schema-driven config field definitions per node type.
// Each entry: { key, label, type, options?, required? }
// type: "text" | "select" | "boolean" | "textarea"

export const NODE_SCHEMAS = {
  input: [
    {
      key: "source",
      label: "Input Mode",
      type: "select",
      options: ["manual", "json"],
      required: true,
    },
    {
      key: "dataType",
      label: "Data Type",
      type: "select",
      options: ["string", "number", "boolean", "object", "array", "any"],
    },
    {
      key: "value",
      label: "Value",
      type: "textarea",
      required: true,
    },
  ],
  process: [
    {
      key: "operation",
      label: "Operation",
      type: "select",
      options: [
        "passThrough",
        "uppercase",
        "lowercase",
        "trim",
        "map",
        "filter",
        "merge",
      ],
      required: true,
    },
    {
      key: "expression",
      label: "Expression / Key Path",
      type: "textarea",
    },
    {
      key: "matchValue",
      label: "Filter Match Value",
      type: "text",
    },
  ],
  output: [
    {
      key: "destination",
      label: "Destination",
      type: "select",
      options: ["preview", "result"],
      required: true,
    },
    {
      key: "format",
      label: "Format",
      type: "select",
      options: ["json", "text"],
    },
  ],
};
