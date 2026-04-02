export default function ValidationPanel({ errors, warnings }) {
  const hasIssues = errors.length > 0 || warnings.length > 0;

  if (!hasIssues) {
    return (
      <div style={{
        padding: "6px 12px",
        fontSize: "11px",
        color: "#4caf50",
        fontWeight: 600,
        background: "rgba(255,255,255,0.9)",
        border: "1px solid #c8e6c9",
        borderRadius: "6px",
        boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
      }}>
        ✓ Valid
      </div>
    );
  }

  return (
    <div style={{
      background: "#fff",
      border: "1px solid #ddd",
      borderRadius: "6px",
      fontSize: "12px",
      color: "#333",
      maxWidth: "300px",
      maxHeight: "180px",
      overflowY: "auto",
      boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
    }}>
      <div style={{
        padding: "5px 10px",
        borderBottom: "1px solid #eee",
        fontWeight: 700,
        fontSize: "11px",
        display: "flex",
        gap: "10px",
        background: "#fafafa",
        borderRadius: "6px 6px 0 0",
      }}>
        {errors.length > 0 && (
          <span style={{ color: "#f44336" }}>
            {errors.length} error{errors.length !== 1 ? "s" : ""}
          </span>
        )}
        {warnings.length > 0 && (
          <span style={{ color: "#ff9800" }}>
            {warnings.length} warning{warnings.length !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      <div style={{ padding: "4px 0" }}>
        {errors.map((e, i) => (
          <div key={`e-${i}`} style={{
            padding: "3px 10px",
            display: "flex",
            gap: "6px",
            alignItems: "flex-start",
            fontSize: "11px",
          }}>
            <span style={{ color: "#f44336", flexShrink: 0, fontWeight: 700 }}>✕</span>
            <span style={{ color: "#555" }}>{e.message}</span>
          </div>
        ))}
        {warnings.map((w, i) => (
          <div key={`w-${i}`} style={{
            padding: "3px 10px",
            display: "flex",
            gap: "6px",
            alignItems: "flex-start",
            fontSize: "11px",
          }}>
            <span style={{ color: "#ff9800", flexShrink: 0, fontWeight: 700 }}>!</span>
            <span style={{ color: "#555" }}>{w.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
