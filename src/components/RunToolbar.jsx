const bar = {
  display: "flex",
  alignItems: "center",
  gap: "8px",
  padding: "6px 12px",
  background: "rgba(255,255,255,0.95)",
  border: "1px solid #ddd",
  borderRadius: "6px",
  fontSize: "12px",
  boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
  flexWrap: "wrap",
};

const buttonStyle = (variant, disabled) => ({
  padding: "5px 10px",
  cursor: disabled ? "not-allowed" : "pointer",
  borderRadius: "4px",
  fontSize: "12px",
  fontWeight: 600,
  border: `1px solid ${variant.border}`,
  background: disabled ? variant.bgSoft : variant.bg,
  color: disabled ? variant.border : variant.color,
  opacity: disabled ? 0.7 : 1,
});

const variants = {
  run: { bg: "#1976d2", bgSoft: "#e3f2fd", color: "#fff", border: "#1976d2" },
  step: { bg: "#fff", bgSoft: "#f5f5f5", color: "#1565c0", border: "#64b5f6" },
  pause: { bg: "#fff8e1", bgSoft: "#fffaf0", color: "#f57f17", border: "#ffcc80" },
  resume: { bg: "#e8f5e9", bgSoft: "#f1f8e9", color: "#2e7d32", border: "#81c784" },
  reset: { bg: "#fff", bgSoft: "#f5f5f5", color: "#555", border: "#bbb" },
};

function statusTone(status) {
  if (status === "running") return { bg: "#fff8e1", color: "#f57f17" };
  if (status === "paused") return { bg: "#e3f2fd", color: "#1565c0" };
  if (status === "success") return { bg: "#e8f5e9", color: "#2e7d32" };
  if (status === "error") return { bg: "#ffebee", color: "#c62828" };
  return { bg: "#f5f5f5", color: "#666" };
}

export default function RunToolbar({
  onRun,
  onStep,
  onPause,
  onResume,
  onReset,
  runtimeStatus,
  runSummary,
  hasRunState,
}) {
  const isRunning = runtimeStatus === "running";
  const isPaused = runtimeStatus === "paused";
  const isComplete = runtimeStatus === "success" || runtimeStatus === "error";
  const tone = statusTone(runtimeStatus);

  return (
    <div style={bar}>
      <button
        style={buttonStyle(variants.run, isRunning)}
        onClick={onRun}
        disabled={isRunning}
      >
        Run
      </button>
      <button
        style={buttonStyle(variants.step, isRunning || isComplete)}
        onClick={onStep}
        disabled={isRunning || isComplete}
      >
        Step
      </button>
      <button
        style={buttonStyle(variants.pause, !isRunning)}
        onClick={onPause}
        disabled={!isRunning}
      >
        Pause
      </button>
      <button
        style={buttonStyle(variants.resume, !isPaused)}
        onClick={onResume}
        disabled={!isPaused}
      >
        Resume
      </button>
      <button
        style={buttonStyle(variants.reset, isRunning || !hasRunState)}
        onClick={onReset}
        disabled={isRunning || !hasRunState}
      >
        Reset
      </button>

      <span
        style={{
          padding: "2px 8px",
          borderRadius: "999px",
          fontSize: "11px",
          fontWeight: 700,
          background: tone.bg,
          color: tone.color,
          textTransform: "capitalize",
        }}
      >
        {runtimeStatus}
      </span>

      {runSummary && (
        <>
          <span style={{ color: "#888", fontSize: "11px" }}>
            Executed {runSummary.total}
          </span>
          <span style={{ color: "#4caf50", fontWeight: 600, fontSize: "11px" }}>
            Success {runSummary.success}
          </span>
          <span style={{ color: runSummary.failed > 0 ? "#f44336" : "#777", fontWeight: 600, fontSize: "11px" }}>
            Failed {runSummary.failed}
          </span>
        </>
      )}
    </div>
  );
}
