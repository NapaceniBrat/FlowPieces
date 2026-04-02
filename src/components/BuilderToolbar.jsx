const toolbarStyle = {
  display: "flex",
  flexWrap: "wrap",
  gap: "6px",
  padding: "8px 12px",
  background: "rgba(255,255,255,0.95)",
  border: "1px solid #ddd",
  borderRadius: "6px",
  alignItems: "center",
  fontSize: "13px",
  boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
};

const sep = {
  width: "1px",
  height: "20px",
  background: "#ddd",
  margin: "0 2px",
};

const btnBase = {
  padding: "5px 10px",
  cursor: "pointer",
  borderRadius: "4px",
  fontSize: "12px",
  fontWeight: 500,
};

const btnNeutral = {
  ...btnBase,
  background: "#fff",
  color: "#333",
  border: "1px solid #bbb",
};

const ADD_BUTTONS = [
  { type: "input",      label: "+ Input",       bg: "#e8f5e9", color: "#2e7d32", border: "#81c784" },
  { type: "process",    label: "+ Process",     bg: "#e3f2fd", color: "#1565c0", border: "#64b5f6" },
  { type: "output",     label: "+ Output",      bg: "#ffebee", color: "#c62828", border: "#e57373" },
];

export default function BuilderToolbar({
  onAddNode,
  onSave,
  onLoad,
  onClear,
  onExport,
  onImport,
}) {
  return (
    <div style={toolbarStyle}>
      {ADD_BUTTONS.map((b) => (
        <button
          key={b.type}
          style={{ ...btnBase, background: b.bg, color: b.color, border: `1px solid ${b.border}` }}
          onClick={() => onAddNode(b.type)}
        >
          {b.label}
        </button>
      ))}

      <div style={sep} />

      <button style={btnNeutral} onClick={onSave}>Save</button>
      <button style={btnNeutral} onClick={onLoad}>Load</button>
      <button style={btnNeutral} onClick={onClear}>Clear</button>

      <div style={sep} />

      <button style={btnNeutral} onClick={onExport}>Export</button>
      <button style={btnNeutral} onClick={onImport}>Import</button>
    </div>
  );
}
