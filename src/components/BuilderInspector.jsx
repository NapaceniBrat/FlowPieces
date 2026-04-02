import { useState } from "react";
import BuilderConfigForm from "./BuilderConfigForm";
import { NODE_COLORS } from "../nodes/builderNodeStyles";
import { useRuntimeContext } from "../context/RuntimeContext";

const inspector = {
  width: "320px",
  height: "100%",
  background: "#fff",
  borderLeft: "1px solid #ddd",
  display: "flex",
  flexDirection: "column",
  boxShadow: "-2px 0 8px rgba(0,0,0,0.06)",
  flexShrink: 0,
  overflow: "hidden",
};

const tabButton = (active) => ({
  border: "1px solid #ddd",
  background: active ? "#333" : "#fff",
  color: active ? "#fff" : "#555",
  borderRadius: "999px",
  padding: "4px 10px",
  fontSize: "11px",
  fontWeight: 600,
  cursor: "pointer",
});

function formatTime(value) {
  if (!value) return "n/a";
  return new Date(value).toLocaleString();
}

function formatDuration(value) {
  if (value === null || value === undefined) return "n/a";
  if (value < 1000) return `${value} ms`;
  return `${(value / 1000).toFixed(2)} s`;
}

function prettyValue(value, maxChars = 2000) {
  if (value === undefined) return "undefined";
  if (value === null) return "null";

  let text;
  if (typeof value === "string") {
    text = value;
  } else {
    try {
      text = JSON.stringify(value, null, 2);
    } catch {
      text = String(value);
    }
  }

  if (text.length <= maxChars) {
    return text;
  }

  return `${text.slice(0, maxChars)}\n...truncated`;
}

function statusTone(status) {
  if (status === "success") {
    return { background: "#e8f5e9", color: "#2e7d32" };
  }
  if (status === "error") {
    return { background: "#ffebee", color: "#c62828" };
  }
  if (status === "running") {
    return { background: "#fff8e1", color: "#f57f17" };
  }
  if (status === "paused") {
    return { background: "#e3f2fd", color: "#1565c0" };
  }
  return { background: "#f5f5f5", color: "#666" };
}

function DataBlock({ title, value }) {
  return (
    <div style={{ marginBottom: "10px" }}>
      <div style={{ fontSize: "10px", fontWeight: 700, color: "#888", marginBottom: "4px", textTransform: "uppercase" }}>
        {title}
      </div>
      <pre
        style={{
          background: "#f5f5f5",
          border: "1px solid #e0e0e0",
          borderRadius: "4px",
          padding: "6px 8px",
          fontSize: "10px",
          fontFamily: "Consolas, 'Courier New', monospace",
          color: "#333",
          margin: 0,
          overflowX: "auto",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          maxHeight: "180px",
          overflowY: "auto",
        }}
      >
        {prettyValue(value)}
      </pre>
    </div>
  );
}

export default function BuilderInspector({ node, connections, onUpdateConfig, onClose }) {
  const runtime = useRuntimeContext();
  const [activeTab, setActiveTab] = useState("config");

  if (!node) return null;

  const { label, nodeType, inputType, outputType, description } = node.data || {};
  const color = NODE_COLORS[nodeType] || "#999";
  const nodeRun = runtime.byNode?.[node.id] || runtime.defaultNodeState;
  const trace = runtime.trace?.[node.id] || null;
  const finalOutput = runtime.finalOutputs?.find((entry) => entry.nodeId === node.id);
  const tone = statusTone(nodeRun.status);

  return (
    <div style={inspector}>
      <div
        style={{
          padding: "10px 14px",
          borderBottom: "1px solid #eee",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          background: "#fafafa",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span
            style={{
              background: color,
              color: "#fff",
              padding: "1px 7px",
              borderRadius: "3px",
              fontSize: "9px",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.5px",
            }}
          >
            {nodeType}
          </span>
          <span style={{ fontWeight: 700, fontSize: "13px", color: "#333" }}>{label}</span>
        </div>
        <button
          onClick={onClose}
          style={{
            cursor: "pointer",
            border: "none",
            background: "none",
            fontSize: "18px",
            color: "#aaa",
            padding: "0 2px",
            lineHeight: 1,
          }}
        >
          x
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "12px 14px" }}>
        <div style={{ marginBottom: "14px" }}>
          <div style={{ fontSize: "11px", color: "#999", marginBottom: "6px" }}>
            {description}
          </div>
          <div style={{ fontSize: "11px", color: "#666", display: "flex", flexDirection: "column", gap: "3px" }}>
            <div><strong>ID:</strong> {node.id}</div>
            <div><strong>In:</strong> {inputType || "none"} <strong>Out:</strong> {outputType || "none"}</div>
            <div><strong>Connections:</strong> in {connections.inCount} / out {connections.outCount}</div>
          </div>
        </div>

        <div style={{ display: "flex", gap: "8px", marginBottom: "12px", flexWrap: "wrap" }}>
          <button style={tabButton(activeTab === "config")} onClick={() => setActiveTab("config")}>Config</button>
          <button style={tabButton(activeTab === "runtime")} onClick={() => setActiveTab("runtime")}>Runtime</button>
          <button style={tabButton(activeTab === "trace")} onClick={() => setActiveTab("trace")}>Trace</button>
        </div>

        {activeTab === "config" && (
          <div style={{ borderTop: "1px solid #eee", paddingTop: "12px" }}>
            <BuilderConfigForm node={node} onUpdateConfig={onUpdateConfig} />
          </div>
        )}

        {activeTab === "runtime" && (
          <div style={{ borderTop: "1px solid #eee", paddingTop: "12px" }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                padding: "2px 8px",
                borderRadius: "3px",
                fontSize: "11px",
                fontWeight: 600,
                marginBottom: "8px",
                background: tone.background,
                color: tone.color,
                textTransform: "capitalize",
              }}
            >
              {nodeRun.status}
            </div>

            <div style={{ fontSize: "11px", color: "#666", display: "flex", flexDirection: "column", gap: "4px", marginBottom: "12px" }}>
              <div><strong>Execution order:</strong> {nodeRun.order ?? "n/a"}</div>
              <div><strong>Started:</strong> {formatTime(nodeRun.startedAt)}</div>
              <div><strong>Finished:</strong> {formatTime(nodeRun.finishedAt)}</div>
              <div><strong>Duration:</strong> {formatDuration(nodeRun.durationMs)}</div>
              {finalOutput && <div><strong>Final Output:</strong> {finalOutput.destination}</div>}
            </div>

            <DataBlock title="Latest Inputs" value={nodeRun.lastInputs} />

            {nodeRun.lastError ? (
              <DataBlock title="Latest Error" value={nodeRun.lastError} />
            ) : (
              <DataBlock title="Latest Output" value={finalOutput?.output ?? nodeRun.lastOutput} />
            )}
          </div>
        )}

        {activeTab === "trace" && (
          <div style={{ borderTop: "1px solid #eee", paddingTop: "12px" }}>
            {!trace && (
              <div style={{ fontSize: "11px", color: "#777" }}>
                No trace recorded for this node yet.
              </div>
            )}

            {trace && (
              <>
                <div style={{ fontSize: "11px", color: "#666", display: "flex", flexDirection: "column", gap: "4px", marginBottom: "12px" }}>
                  <div><strong>Status:</strong> {trace.status}</div>
                  <div><strong>Execution order:</strong> {trace.order}</div>
                  <div><strong>Started:</strong> {formatTime(trace.startedAt)}</div>
                  <div><strong>Finished:</strong> {formatTime(trace.finishedAt)}</div>
                  <div><strong>Duration:</strong> {formatDuration(trace.durationMs)}</div>
                </div>
                <DataBlock title="Trace Inputs" value={trace.inputs} />
                {trace.error ? (
                  <DataBlock title="Trace Error" value={trace.error} />
                ) : (
                  <DataBlock title="Trace Output" value={trace.output} />
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
