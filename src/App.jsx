import { useEffect, useCallback, useState, useMemo, useRef } from "react";
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  Panel,
  addEdge,
  useNodesState,
  useEdgesState,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { builderNodeTypes } from "./graph/nodeTypes";
import useBuilderGraph from "./hooks/useBuilderGraph";
import BuilderToolbar from "./components/BuilderToolbar";
import BuilderInspector from "./components/BuilderInspector";
import ValidationPanel from "./components/ValidationPanel";
import RunToolbar from "./components/RunToolbar";
import RuntimeResultsPanel from "./components/RuntimeResultsPanel";
import { RuntimeContext } from "./context/RuntimeContext";

const API = "http://localhost:3001";

// ── Shared styles ──────────────────────────────────────

const btnStyle = {
  padding: "5px 10px",
  cursor: "pointer",
  border: "1px solid #bbb",
  borderRadius: "4px",
  background: "#fff",
  color: "#333",
  fontSize: "12px",
  fontWeight: 500,
};
const btnPrimary = { ...btnStyle, background: "#e3f2fd", color: "#1565c0", border: "1px solid #64b5f6" };
const btnSuccess = { ...btnStyle, background: "#e8f5e9", color: "#2e7d32", border: "1px solid #81c784" };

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

const separatorStyle = {
  width: "1px",
  height: "22px",
  background: "#ccc",
  margin: "0 2px",
};

const sidePanelStyle = {
  position: "absolute",
  top: 0,
  right: 0,
  width: "420px",
  height: "100%",
  background: "#fff",
  borderLeft: "2px solid #ddd",
  zIndex: 20,
  display: "flex",
  flexDirection: "column",
  boxShadow: "-4px 0 12px rgba(0,0,0,0.08)",
};

const sidePanelHeader = {
  padding: "12px 16px",
  borderBottom: "1px solid #eee",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  background: "#fafafa",
};

const metaRow = {
  padding: "8px 16px",
  borderBottom: "1px solid #f0f0f0",
  fontSize: "12px",
  color: "#555",
  display: "flex",
  gap: "16px",
  flexWrap: "wrap",
  background: "#fafafa",
};

const tagStyle = (bg, color) => ({
  display: "inline-block",
  padding: "1px 7px",
  borderRadius: "10px",
  fontSize: "11px",
  fontWeight: 600,
  background: bg,
  color: color,
  marginLeft: "4px",
});

const modeToggleStyle = {
  display: "flex",
  borderRadius: "6px",
  overflow: "hidden",
  border: "1px solid #bbb",
  boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
};

const modeBtn = (active) => ({
  padding: "6px 14px",
  cursor: "pointer",
  border: "none",
  background: active ? "#333" : "#fff",
  color: active ? "#fff" : "#333",
  fontSize: "12px",
  fontWeight: 600,
  transition: "background 0.15s, color 0.15s",
});

const toastStyle = {
  padding: "6px 14px",
  background: "#fff9c4",
  border: "1px solid #f9a825",
  borderRadius: "4px",
  fontSize: "12px",
  color: "#333",
  fontWeight: 500,
};

// ── Component ─────────────────────────────────────────

export default function App() {
  const [mode, setMode] = useState("codemap");

  // ── Code-map state ──
  const [cmNodes, setCmNodes, onCmNodesChange] = useNodesState([]);
  const [cmEdges, setCmEdges, onCmEdgesChange] = useEdgesState([]);
  const [cmSelectedNodes, setCmSelectedNodes] = useState([]);
  const [cmSelectedEdges, setCmSelectedEdges] = useState([]);
  const [activeFile, setActiveFile] = useState(null);
  const [fileContent, setFileContent] = useState("");
  const [fileDirty, setFileDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  // ── Builder state ──
  const builder = useBuilderGraph();
  const builderImportRef = useRef(null);

  // ════════════════════════════════════════════════
  //  CODE-MAP MODE
  // ════════════════════════════════════════════════

  const fetchGraph = useCallback(() => {
    fetch(`${API}/graph`)
      .then((r) => r.json())
      .then((data) => {
        setCmNodes(data.nodes || []);
        setCmEdges(data.edges || []);
      })
      .catch(() => setStatusMsg("Failed to fetch graph"));
  }, [setCmNodes, setCmEdges]);

  useEffect(() => { fetchGraph(); }, [fetchGraph]);

  const onCmConnect = useCallback(
    (params) => setCmEdges((eds) => addEdge(params, eds)),
    [setCmEdges]
  );

  const onCmSelectionChange = useCallback(({ nodes: sn, edges: se }) => {
    setCmSelectedNodes(sn || []);
    setCmSelectedEdges(se || []);
  }, []);

  const onCmNodeClick = useCallback((_event, node) => {
    const filePath = node.data?.filePath;
    if (!filePath) return;
    fetch(`${API}/file?path=${encodeURIComponent(filePath)}`)
      .then((r) => r.json())
      .then((data) => {
        setActiveFile({ ...node.data, path: data.path });
        setFileContent(data.content);
        setFileDirty(false);
        setStatusMsg("");
      })
      .catch(() => setStatusMsg("Could not read file"));
  }, []);

  const cmConnectedNodeIds = useMemo(() => {
    if (cmSelectedNodes.length !== 1) return null;
    const id = cmSelectedNodes[0].id;
    const ids = new Set([id]);
    cmEdges.forEach((e) => {
      if (e.source === id) ids.add(e.target);
      if (e.target === id) ids.add(e.source);
    });
    return ids;
  }, [cmSelectedNodes, cmEdges]);

  const cmConnectedEdgeIds = useMemo(() => {
    if (cmSelectedNodes.length !== 1) return null;
    const id = cmSelectedNodes[0].id;
    const ids = new Set();
    cmEdges.forEach((e) => {
      if (e.source === id || e.target === id) ids.add(e.id);
    });
    return ids;
  }, [cmSelectedNodes, cmEdges]);

  const { incoming, outgoing } = useMemo(() => {
    if (cmSelectedNodes.length !== 1) return { incoming: [], outgoing: [] };
    const id = cmSelectedNodes[0].id;
    const out = cmEdges.filter((e) => e.source === id).map((e) => {
      const n = cmNodes.find((nd) => nd.id === e.target);
      return n?.data?.label || e.target;
    });
    const inc = cmEdges.filter((e) => e.target === id).map((e) => {
      const n = cmNodes.find((nd) => nd.id === e.source);
      return n?.data?.label || e.source;
    });
    return { incoming: inc, outgoing: out };
  }, [cmSelectedNodes, cmEdges, cmNodes]);

  const cmStyledNodes = useMemo(() => {
    if (!cmConnectedNodeIds) return cmNodes;
    return cmNodes.map((n) => ({
      ...n,
      style: {
        ...n.style,
        opacity: cmConnectedNodeIds.has(n.id) ? 1 : 0.25,
        transition: "opacity 0.2s",
      },
    }));
  }, [cmNodes, cmConnectedNodeIds]);

  const cmStyledEdges = useMemo(() => {
    if (!cmConnectedEdgeIds) return cmEdges;
    return cmEdges.map((e) => {
      const connected = cmConnectedEdgeIds.has(e.id);
      const isOut = cmSelectedNodes.length === 1 && e.source === cmSelectedNodes[0].id;
      return {
        ...e,
        style: {
          ...e.style,
          stroke: connected ? (isOut ? "#1a78c2" : "#4caf50") : "#ddd",
          strokeWidth: connected ? 2.5 : 1,
        },
      };
    });
  }, [cmEdges, cmConnectedEdgeIds, cmSelectedNodes]);

  const cmDetailNode = cmSelectedNodes.length === 1 ? cmSelectedNodes[0] : null;

  const saveFile = useCallback(() => {
    if (!activeFile) return;
    setSaving(true);
    fetch(`${API}/file`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: activeFile.path, content: fileContent }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.ok) {
          setFileDirty(false);
          setStatusMsg("Saved!");
          setTimeout(() => setStatusMsg(""), 2000);
        } else {
          setStatusMsg("Save failed: " + (data.error || "unknown"));
        }
      })
      .catch(() => setStatusMsg("Save failed"))
      .finally(() => setSaving(false));
  }, [activeFile, fileContent]);

  const extractNode = useCallback(() => {
    const name = prompt("New file name (e.g. utils/helper.js):", "");
    if (!name) return;
    fetch(`${API}/create-file`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: `./src/${name}` }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.ok) {
          setStatusMsg(`Created ${name}`);
          setTimeout(() => { setStatusMsg(""); fetchGraph(); }, 1000);
        } else {
          setStatusMsg("Create failed: " + (data.error || "unknown"));
        }
      })
      .catch(() => setStatusMsg("Create failed"));
  }, [fetchGraph]);

  const autoLayout = useCallback(() => {
    const folderMap = {};
    cmNodes.forEach((n) => {
      const folder = n.data?.folder || "/";
      if (!folderMap[folder]) folderMap[folder] = [];
      folderMap[folder].push(n.id);
    });
    const folderKeys = Object.keys(folderMap).sort();
    const idToPos = {};
    folderKeys.forEach((folder, fi) => {
      folderMap[folder].forEach((id, idx) => {
        idToPos[id] = { x: fi * 320 + 40, y: idx * 150 + 40 };
      });
    });
    setCmNodes((nds) => nds.map((n) => ({ ...n, position: idToPos[n.id] || n.position })));
  }, [cmNodes, setCmNodes]);

  const saveGraph = useCallback(() => {
    localStorage.setItem("graph-data", JSON.stringify({ nodes: cmNodes, edges: cmEdges }));
    setStatusMsg("Graph saved");
    setTimeout(() => setStatusMsg(""), 2000);
  }, [cmNodes, cmEdges]);

  const loadGraph = useCallback(() => {
    const raw = localStorage.getItem("graph-data");
    if (!raw) { setStatusMsg("No saved graph"); return; }
    try {
      const data = JSON.parse(raw);
      setCmNodes(data.nodes || []);
      setCmEdges(data.edges || []);
      setStatusMsg("Graph loaded");
      setTimeout(() => setStatusMsg(""), 2000);
    } catch { setStatusMsg("Bad saved data"); }
  }, [setCmNodes, setCmEdges]);

  const exportGraph = useCallback(() => {
    const blob = new Blob([JSON.stringify({ nodes: cmNodes, edges: cmEdges }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "graph.json";
    a.click();
    URL.revokeObjectURL(url);
  }, [cmNodes, cmEdges]);

  // ── Delete key (mode-aware) ──

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT") return;
      if (e.key !== "Delete") return;
      if (mode === "codemap") {
        if (cmSelectedNodes.length > 0) {
          const ids = new Set(cmSelectedNodes.map((n) => n.id));
          setCmNodes((nds) => nds.filter((n) => !ids.has(n.id)));
          setCmEdges((eds) => eds.filter((ed) => !ids.has(ed.source) && !ids.has(ed.target)));
        }
        if (cmSelectedEdges.length > 0) {
          const ids = new Set(cmSelectedEdges.map((ed) => ed.id));
          setCmEdges((eds) => eds.filter((ed) => !ids.has(ed.id)));
        }
      } else {
        builder.deleteSelected();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mode, cmSelectedNodes, cmSelectedEdges, setCmNodes, setCmEdges, builder]);

  // ════════════════════════════════════════════════
  //  RENDER
  // ════════════════════════════════════════════════

  return (
    <div style={{ width: "100vw", height: "100vh", display: "flex" }}>

      {/* ── Main canvas ── */}
      <div style={{ flex: 1, position: "relative", minWidth: 0 }}>

        {/* Mode toggle */}
        <div style={{ position: "absolute", zIndex: 30, top: 10, right: 12 }}>
          <div style={modeToggleStyle}>
            <button style={modeBtn(mode === "codemap")} onClick={() => setMode("codemap")}>
              Code Map
            </button>
            <button style={modeBtn(mode === "builder")} onClick={() => setMode("builder")}>
              Builder
            </button>
          </div>
        </div>

        {/* ════ CODE-MAP MODE ════ */}
        {mode === "codemap" && (
          <ReactFlow
            nodes={cmStyledNodes}
            edges={cmStyledEdges}
            onNodesChange={onCmNodesChange}
            onEdgesChange={onCmEdgesChange}
            onConnect={onCmConnect}
            onNodeClick={onCmNodeClick}
            onSelectionChange={onCmSelectionChange}
            fitView
          >
            <Panel position="top-left">
              <div style={toolbarStyle}>
                <button style={btnPrimary} onClick={fetchGraph}>Rescan</button>
                <button style={btnStyle} onClick={autoLayout}>Auto Layout</button>
                <button style={btnSuccess} onClick={extractNode}>Extract Node</button>
                <div style={separatorStyle} />
                <button style={btnStyle} onClick={saveGraph}>Save</button>
                <button style={btnStyle} onClick={loadGraph}>Load</button>
                <button style={btnStyle} onClick={exportGraph}>Export</button>
              </div>
            </Panel>

            {statusMsg && (
              <Panel position="top-center">
                <div style={toastStyle}>{statusMsg}</div>
              </Panel>
            )}

            {cmDetailNode && (
              <Panel position="bottom-left">
                <div style={{
                  background: "rgba(255,255,255,0.95)",
                  border: "1px solid #ddd",
                  borderRadius: "6px",
                  padding: "12px 16px",
                  fontSize: "12px",
                  color: "#333",
                  maxWidth: "320px",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                }}>
                  <div style={{ fontWeight: 700, marginBottom: 6, fontSize: "13px" }}>
                    {cmDetailNode.data?.label}
                  </div>
                  <div><strong>ID:</strong> {cmDetailNode.id}</div>
                  <div><strong>Folder:</strong> {cmDetailNode.data?.folder || "/"}</div>
                  <div><strong>Imports:</strong> {cmDetailNode.data?.importCount ?? "?"}</div>
                  {cmDetailNode.data?.isCircular && (
                    <div style={tagStyle("#fff3e0", "#e65100")}>Circular dep</div>
                  )}
                  {cmDetailNode.data?.isTooManyImports && (
                    <div style={tagStyle("#ffebee", "#c62828")}>Too many imports</div>
                  )}
                  {outgoing.length > 0 && (
                    <div style={{ marginTop: 6 }}>
                      <strong>Imports:</strong>{" "}
                      <span style={{ color: "#1565c0" }}>{outgoing.join(", ")}</span>
                    </div>
                  )}
                  {incoming.length > 0 && (
                    <div style={{ marginTop: 2 }}>
                      <strong>Imported by:</strong>{" "}
                      <span style={{ color: "#2e7d32" }}>{incoming.join(", ")}</span>
                    </div>
                  )}
                </div>
              </Panel>
            )}

            <Panel position="bottom-right">
              <div style={{
                background: "rgba(255,255,255,0.9)",
                border: "1px solid #ddd",
                borderRadius: "6px",
                padding: "8px 12px",
                fontSize: "11px",
                color: "#555",
              }}>
                <div style={{ fontWeight: 600, marginBottom: 4 }}>Legend</div>
                <div><span style={{ color: "#1565c0" }}>Blue edge</span> = imports (outgoing)</div>
                <div><span style={{ color: "#2e7d32" }}>Green edge</span> = imported by</div>
                <div><span style={{ color: "#ff9800" }}>Orange border</span> = circular dep</div>
                <div><span style={{ color: "#f44336" }}>Red border</span> = too many imports</div>
              </div>
            </Panel>

            <MiniMap />
            <Controls />
            <Background />
          </ReactFlow>
        )}

        {/* ════ BUILDER MODE ════ */}
        {mode === "builder" && (
          <RuntimeContext.Provider value={builder.runtime}>
            <ReactFlow
              nodes={builder.nodes}
              edges={builder.edges}
              onNodesChange={builder.onNodesChange}
              onEdgesChange={builder.onEdgesChange}
              onConnect={builder.onConnect}
              onSelectionChange={builder.onSelectionChange}
              isValidConnection={builder.isValidConnection}
              nodeTypes={builderNodeTypes}
              fitView
            >
              <Panel position="top-left">
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <BuilderToolbar
                    onAddNode={builder.addNode}
                    onSave={builder.saveGraph}
                    onLoad={builder.loadGraph}
                    onClear={builder.clearGraph}
                    onExport={builder.exportGraph}
                    onImport={() => builderImportRef.current?.click()}
                  />
                  <RunToolbar
                    onRun={builder.runGraph}
                    onStep={builder.stepGraph}
                    onPause={builder.pauseGraph}
                    onResume={builder.resumeGraph}
                    onReset={builder.clearRunState}
                    runtimeStatus={builder.runtimeStatus}
                    runSummary={builder.runSummary}
                    hasRunState={builder.hasRunState}
                  />
                </div>
              </Panel>

              {(builder.persistMsg) && (
                <Panel position="top-center">
                  <div style={toastStyle}>{builder.persistMsg}</div>
                </Panel>
              )}

              <Panel position="bottom-left">
                <ValidationPanel
                  errors={builder.validation.errors}
                  warnings={builder.validation.warnings}
                />
              </Panel>

              <Panel position="bottom-right">
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <RuntimeResultsPanel
                    runtimeStatus={builder.runtimeStatus}
                    runSummary={builder.runSummary}
                    finalOutputs={builder.finalOutputs}
                    executionOrder={builder.runtime.executionOrder}
                  />
                  <div style={{
                    background: "rgba(255,255,255,0.9)",
                    border: "1px solid #ddd",
                    borderRadius: "6px",
                    padding: "8px 12px",
                    fontSize: "11px",
                    color: "#555",
                  }}>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>Handle Types</div>
                    <div><span style={{ color: "#4caf50" }}>Green</span> = string</div>
                    <div><span style={{ color: "#2196f3" }}>Blue</span> = object</div>
                    <div><span style={{ color: "#ff9800" }}>Orange</span> = boolean</div>
                    <div><span style={{ color: "#9e9e9e" }}>Gray</span> = any</div>
                  </div>
                </div>
              </Panel>

              <MiniMap />
              <Controls />
              <Background />
            </ReactFlow>
          </RuntimeContext.Provider>
        )}
      </div>

      {/* ── Code-map file editor (right panel) ── */}
      {mode === "codemap" && activeFile && (
        <div style={sidePanelStyle}>
          <div style={sidePanelHeader}>
            <div style={{ fontWeight: 700, fontSize: "14px", color: "#333" }}>
              {activeFile.fileName || activeFile.label}
            </div>
            <button
              style={{ ...btnStyle, fontSize: "14px", padding: "2px 8px" }}
              onClick={() => { setActiveFile(null); setFileContent(""); setFileDirty(false); }}
            >
              X
            </button>
          </div>
          <div style={metaRow}>
            <span><strong>Path:</strong> {activeFile.path}</span>
            <span><strong>Folder:</strong> {activeFile.folder || "/"}</span>
            <span><strong>Imports:</strong> {activeFile.importCount ?? "?"}</span>
            {activeFile.isCircular && <span style={tagStyle("#fff3e0", "#e65100")}>Circular</span>}
            {activeFile.isTooManyImports && <span style={tagStyle("#ffebee", "#c62828")}>Too many imports</span>}
          </div>
          <textarea
            value={fileContent}
            onChange={(e) => { setFileContent(e.target.value); setFileDirty(true); }}
            spellCheck={false}
            style={{
              flex: 1,
              resize: "none",
              border: "none",
              outline: "none",
              padding: "12px 16px",
              fontFamily: "Consolas, 'Courier New', monospace",
              fontSize: "13px",
              lineHeight: "1.5",
              color: "#333",
              background: fileDirty ? "#fffde7" : "#fff",
              tabSize: 2,
            }}
          />
          <div style={{
            padding: "10px 16px",
            borderTop: "1px solid #eee",
            display: "flex",
            gap: "8px",
            alignItems: "center",
            background: "#fafafa",
          }}>
            <button
              style={fileDirty ? btnSuccess : btnStyle}
              onClick={saveFile}
              disabled={saving || !fileDirty}
            >
              {saving ? "Saving..." : "Save File"}
            </button>
            {fileDirty && (
              <span style={{ fontSize: "11px", color: "#f57f17" }}>Unsaved changes</span>
            )}
          </div>
        </div>
      )}

      {/* ── Builder inspector (right panel) ── */}
      {mode === "builder" && builder.detailNode && (
        <BuilderInspector
          key={builder.detailNode.id}
          node={builder.detailNode}
          connections={builder.detailConnections}
          onUpdateConfig={builder.updateNodeConfig}
          onClose={builder.clearSelection}
        />
      )}

      {/* Hidden file input for builder import */}
      <input
        ref={builderImportRef}
        type="file"
        accept=".json"
        style={{ display: "none" }}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) builder.handleImport(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}
