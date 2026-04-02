import { Handle, Position } from "@xyflow/react";
import { useRuntimeContext } from "../context/RuntimeContext";
import { NODE_COLORS, TYPE_COLORS } from "./builderNodeStyles";

function configSummary(config) {
  if (!config || typeof config !== "object") return null;

  const entries = Object.entries(config).filter(
    ([, value]) => value !== "" && value !== null && value !== undefined
  );

  if (entries.length === 0) return null;

  return entries.map(([key, value]) => `${key}: ${value}`).join(", ");
}

const STATUS_STYLE = {
  idle: null,
  running: { bg: "#fff8e1", color: "#f57f17", label: "RUN" },
  success: { bg: "#e8f5e9", color: "#2e7d32", label: "OK" },
  error: { bg: "#ffebee", color: "#c62828", label: "ERR" },
};

export default function BaseBuilderNode({ id, data, selected, children }) {
  const { label, nodeType, inputType, outputType, description, config } = data;
  const color = NODE_COLORS[nodeType] || "#999";
  const summary = configSummary(config);
  const runtime = useRuntimeContext();
  const nodeRunState = runtime.byNode?.[id] || runtime.defaultNodeState;
  const trace = runtime.trace?.[id] || null;
  const statusStyle = STATUS_STYLE[nodeRunState.status];
  const isActive = runtime.currentNodeId === id && runtime.sessionStatus === "running";
  const borderColor = selected ? "#333" : (statusStyle?.color ?? color);
  const glow = isActive ? `0 0 0 3px ${statusStyle?.color || color}33` : "none";

  return (
    <div
      style={{
        background: statusStyle?.bg ?? "#fff",
        border: `2px solid ${borderColor}`,
        borderRadius: "8px",
        padding: "10px 14px",
        minWidth: "170px",
        maxWidth: "230px",
        fontSize: "12px",
        boxShadow: selected
          ? "0 0 0 2px rgba(0,0,0,0.15)"
          : `0 1px 4px rgba(0,0,0,0.08), ${glow}`,
        transition: "border-color 0.15s, background 0.15s, box-shadow 0.15s, transform 0.15s",
        position: "relative",
        transform: isActive ? "translateY(-1px)" : "none",
      }}
    >
      {statusStyle && (
        <div
          style={{
            position: "absolute",
            top: "6px",
            right: "6px",
            background: statusStyle.color,
            color: "#fff",
            borderRadius: "999px",
            padding: "2px 6px",
            fontSize: "8px",
            fontWeight: 700,
            lineHeight: 1,
            letterSpacing: "0.4px",
          }}
        >
          {statusStyle.label}
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px", flexWrap: "wrap" }}>
        <div
          style={{
            background: color,
            color: "#fff",
            padding: "2px 8px",
            borderRadius: "4px",
            fontSize: "10px",
            fontWeight: 700,
            display: "inline-block",
            textTransform: "uppercase",
            letterSpacing: "0.5px",
          }}
        >
          {nodeType}
        </div>
        {trace?.order && (
          <div
            style={{
              background: "#f5f5f5",
              color: "#666",
              borderRadius: "999px",
              padding: "1px 6px",
              fontSize: "9px",
              fontWeight: 700,
            }}
          >
            #{trace.order}
          </div>
        )}
      </div>

      <div style={{ fontWeight: 600, color: "#333", marginBottom: "2px" }}>
        {label}
      </div>

      {description && (
        <div style={{ color: "#999", fontSize: "10px", marginBottom: "4px" }}>
          {description}
        </div>
      )}

      {summary && (
        <div
          style={{
            background: "#f5f5f5",
            borderRadius: "3px",
            padding: "3px 6px",
            fontSize: "9px",
            color: "#666",
            fontFamily: "Consolas, 'Courier New', monospace",
            marginBottom: "4px",
            wordBreak: "break-word",
          }}
        >
          {summary}
        </div>
      )}

      {children}

      {trace?.durationMs !== null && trace?.durationMs !== undefined && (
        <div style={{ marginTop: "6px", fontSize: "9px", color: "#777" }}>
          {trace.durationMs} ms
        </div>
      )}

      {nodeRunState?.lastError && (
        <div
          style={{
            marginTop: "6px",
            padding: "4px 6px",
            borderRadius: "4px",
            background: "#ffebee",
            color: "#b71c1c",
            fontSize: "9px",
            lineHeight: 1.35,
            maxHeight: "46px",
            overflow: "hidden",
            wordBreak: "break-word",
          }}
        >
          {nodeRunState.lastError}
        </div>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: "6px",
          fontSize: "9px",
          color: "#888",
        }}
      >
        {inputType ? (
          <span
            style={{
              background: TYPE_COLORS[inputType] + "22",
              color: TYPE_COLORS[inputType],
              padding: "1px 5px",
              borderRadius: "3px",
              fontWeight: 600,
            }}
          >
            in: {inputType}
          </span>
        ) : (
          <span />
        )}
        {outputType ? (
          <span
            style={{
              background: TYPE_COLORS[outputType] + "22",
              color: TYPE_COLORS[outputType],
              padding: "1px 5px",
              borderRadius: "3px",
              fontWeight: 600,
            }}
          >
            out: {outputType}
          </span>
        ) : (
          <span />
        )}
      </div>

      {inputType && (
        <Handle
          type="target"
          position={Position.Left}
          style={{
            background: TYPE_COLORS[inputType] || TYPE_COLORS.any,
            width: 10,
            height: 10,
            border: "2px solid #fff",
            boxShadow: `0 0 0 1px ${TYPE_COLORS[inputType] || TYPE_COLORS.any}`,
          }}
        />
      )}

      {outputType && (
        <Handle
          type="source"
          position={Position.Right}
          style={{
            background: TYPE_COLORS[outputType] || TYPE_COLORS.any,
            width: 10,
            height: 10,
            border: "2px solid #fff",
            boxShadow: `0 0 0 1px ${TYPE_COLORS[outputType] || TYPE_COLORS.any}`,
          }}
        />
      )}
    </div>
  );
}
