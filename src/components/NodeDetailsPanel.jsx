const panelStyle = {
  background: "rgba(255,255,255,0.95)",
  border: "1px solid #ddd",
  borderRadius: "6px",
  padding: "12px 16px",
  fontSize: "12px",
  color: "#333",
  maxWidth: "280px",
  boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
};

const configStyle = {
  marginTop: "6px",
  padding: "6px 8px",
  background: "#f5f5f5",
  borderRadius: "4px",
  fontSize: "10px",
  fontFamily: "Consolas, 'Courier New', monospace",
  color: "#555",
};

export default function NodeDetailsPanel({ node, connections }) {
  if (!node) return null;
  const { config } = node.data || {};

  return (
    <div style={panelStyle}>
      <div style={{ fontWeight: 700, marginBottom: 6, fontSize: "13px" }}>
        {node.data?.label}
      </div>
      <div><strong>ID:</strong> {node.id}</div>
      <div><strong>Type:</strong> {node.data?.nodeType}</div>
      <div>
        <strong>Input:</strong> {node.data?.inputType || "none"}
        {" / "}
        <strong>Output:</strong> {node.data?.outputType || "none"}
      </div>
      <div><strong>Incoming:</strong> {connections.inCount}</div>
      <div><strong>Outgoing:</strong> {connections.outCount}</div>
      {node.data?.description && (
        <div style={{ marginTop: 4, color: "#888", fontStyle: "italic", fontSize: "11px" }}>
          {node.data.description}
        </div>
      )}
      {config && typeof config === "object" && Object.keys(config).length > 0 && (
        <div style={configStyle}>
          {Object.entries(config).map(([k, v]) => (
            <div key={k}>
              <strong>{k}:</strong> {v === "" ? <span style={{ color: "#bbb" }}>(empty)</span> : String(v)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
