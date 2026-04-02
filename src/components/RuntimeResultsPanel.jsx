const panelStyle = {
  background: "rgba(255,255,255,0.96)",
  border: "1px solid #ddd",
  borderRadius: "6px",
  padding: "8px 12px",
  fontSize: "11px",
  color: "#555",
  boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
  maxWidth: "320px",
  maxHeight: "280px",
  overflowY: "auto",
};

function formatDuration(durationMs) {
  if (durationMs === null || durationMs === undefined) return "n/a";
  if (durationMs < 1000) return `${durationMs} ms`;
  return `${(durationMs / 1000).toFixed(2)} s`;
}

export default function RuntimeResultsPanel({ runtimeStatus, runSummary, finalOutputs, executionOrder }) {
  if (runtimeStatus === "idle" && !runSummary && finalOutputs.length === 0) {
    return null;
  }

  return (
    <div style={panelStyle}>
      <div style={{ fontWeight: 700, fontSize: "11px", marginBottom: "6px", color: "#333" }}>
        Run Results
      </div>

      <div style={{ marginBottom: "8px", color: "#666", textTransform: "capitalize" }}>
        Session: <strong>{runtimeStatus}</strong>
      </div>

      {runSummary && (
        <div style={{ marginBottom: "8px" }}>
          <div>Executed nodes: {runSummary.total}</div>
          <div style={{ color: "#2e7d32" }}>Success: {runSummary.success}</div>
          <div style={{ color: runSummary.failed > 0 ? "#c62828" : "#777" }}>
            Failed: {runSummary.failed}
          </div>
          <div>Total duration: {formatDuration(runSummary.totalDurationMs)}</div>
        </div>
      )}

      {executionOrder.length > 0 && (
        <div style={{ marginBottom: "8px", color: "#777" }}>
          Order: {executionOrder.join(" -> ")}
        </div>
      )}

      {finalOutputs.length === 0 && runSummary && (
        <div style={{ color: "#777" }}>
          No output nodes produced final UI results in this session.
        </div>
      )}

      {finalOutputs.map((entry) => (
        <div
          key={entry.nodeId}
          style={{
            borderTop: "1px solid #eee",
            paddingTop: "8px",
            marginTop: "8px",
          }}
        >
          <div style={{ fontWeight: 600, color: "#333", marginBottom: "4px" }}>
            Final Output: {entry.label}
          </div>
          <div style={{ fontSize: "10px", color: "#777", marginBottom: "6px" }}>
            {entry.destination} / {entry.format}
          </div>
          <pre
            style={{
              margin: 0,
              padding: "6px 8px",
              background: "#f5f5f5",
              border: "1px solid #e0e0e0",
              borderRadius: "4px",
              color: "#333",
              fontSize: "10px",
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              fontFamily: "Consolas, 'Courier New', monospace",
            }}
          >
            {entry.preview}
          </pre>
        </div>
      ))}
    </div>
  );
}
