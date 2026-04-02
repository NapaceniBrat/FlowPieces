import { NODE_SCHEMAS } from "../builder/schemas/nodeSchemas";

const label = {
  display: "block",
  fontSize: "11px",
  fontWeight: 600,
  color: "#555",
  marginBottom: "3px",
};

const inputBase = {
  width: "100%",
  padding: "5px 8px",
  border: "1px solid #ddd",
  borderRadius: "4px",
  fontSize: "12px",
  color: "#333",
  background: "#fff",
  boxSizing: "border-box",
  outline: "none",
};

export default function BuilderConfigForm({ node, onUpdateConfig }) {
  if (!node) return null;

  const { nodeType, config = {} } = node.data || {};
  const schema = NODE_SCHEMAS[nodeType];
  if (!schema || schema.length === 0) return null;

  const handleChange = (key, value) => {
    onUpdateConfig(node.id, { ...config, [key]: value });
  };

  return (
    <div>
      <div style={{
        fontSize: "11px",
        fontWeight: 700,
        color: "#888",
        textTransform: "uppercase",
        letterSpacing: "0.5px",
        marginBottom: "10px",
      }}>
        Config
      </div>

      {schema.map((field) => {
        const value = config[field.key] ?? "";
        return (
          <div key={field.key} style={{ marginBottom: "10px" }}>
            <label style={label}>
              {field.label}
              {field.required && (
                <span style={{ color: "#f44336", marginLeft: 2 }}>*</span>
              )}
            </label>

            {field.type === "select" && (
              <select
                value={value}
                onChange={(e) => handleChange(field.key, e.target.value)}
                style={inputBase}
              >
                {field.options.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            )}

            {field.type === "text" && (
              <input
                type="text"
                value={value}
                onChange={(e) => handleChange(field.key, e.target.value)}
                style={inputBase}
              />
            )}

            {field.type === "boolean" && (
              <input
                type="checkbox"
                checked={!!value}
                onChange={(e) => handleChange(field.key, e.target.checked)}
                style={{ marginTop: 2, cursor: "pointer" }}
              />
            )}

            {field.type === "textarea" && (
              <textarea
                value={value}
                onChange={(e) => handleChange(field.key, e.target.value)}
                style={{
                  ...inputBase,
                  fontFamily: "Consolas, 'Courier New', monospace",
                  resize: "vertical",
                  minHeight: "64px",
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
