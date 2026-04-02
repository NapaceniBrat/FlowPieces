import { useCallback, useState, useMemo, useRef, useEffect } from "react";
import { addEdge, useNodesState, useEdgesState } from "@xyflow/react";
import { createBuilderNode } from "../graph/builderDefaults";
import { isValidBuilderConnection } from "../graph/validation";
import { saveToStorage, loadFromStorage, exportToFile, importFromFile } from "../builder/persistence";
import { validateBuilderGraph } from "../builder/graphValidator";
import { createExecutionSession } from "../builder/runtime/createExecutionSession";

const EMPTY_NODE_RUN_STATE = {
  status: "idle",
  lastInputs: {},
  lastOutput: undefined,
  lastError: null,
  lastRunAt: null,
  startedAt: null,
  finishedAt: null,
  durationMs: null,
  order: null,
  meta: null,
};

function createEmptyRuntimeState() {
  return {
    sessionStatus: "idle",
    byNode: {},
    trace: {},
    finalOutputs: [],
    executionOrder: [],
    summary: null,
    currentNodeId: null,
    lastRunAt: null,
  };
}

function createIdleNodeRunMap(nodes) {
  return nodes.reduce((acc, node) => {
    acc[node.id] = { ...EMPTY_NODE_RUN_STATE };
    return acc;
  }, {});
}

function createInitialRuntimeState(nodes) {
  return {
    sessionStatus: "idle",
    byNode: createIdleNodeRunMap(nodes),
    trace: {},
    finalOutputs: [],
    executionOrder: [],
    summary: null,
    currentNodeId: null,
    lastRunAt: null,
  };
}

function toIsoOrNull(value) {
  return typeof value === "number" ? new Date(value).toISOString() : null;
}

export default function useBuilderGraph() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNodes, setSelectedNodes] = useState([]);
  const [selectedEdges, setSelectedEdges] = useState([]);
  const [graphMeta, setGraphMeta] = useState({ name: "Untitled Flow" });
  const [persistMsg, setPersistMsg] = useState("");
  const [runtimeState, setRuntimeState] = useState(createEmptyRuntimeState);

  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  const runtimeStateRef = useRef(runtimeState);
  const sessionRef = useRef(null);
  const msgTimer = useRef(null);

  useEffect(() => {
    nodesRef.current = nodes;
    edgesRef.current = edges;
    runtimeStateRef.current = runtimeState;
  }, [nodes, edges, runtimeState]);

  const showMsg = useCallback((msg, delay = 2000) => {
    setPersistMsg(msg);
    if (msgTimer.current) clearTimeout(msgTimer.current);
    msgTimer.current = setTimeout(() => setPersistMsg(""), delay);
  }, []);

  const resetRuntimeState = useCallback(() => {
    sessionRef.current = null;
    setRuntimeState(createEmptyRuntimeState());
  }, []);

  const invalidateActiveSession = useCallback((message) => {
    const activeStatus = runtimeStateRef.current.sessionStatus;
    if (activeStatus === "running" || activeStatus === "paused") {
      sessionRef.current = null;
      setRuntimeState(createEmptyRuntimeState());
      if (message) {
        showMsg(message, 2500);
      }
    }
  }, [showMsg]);

  const applySessionSnapshot = useCallback((snapshot) => {
    setRuntimeState((prev) => ({
      ...prev,
      sessionStatus: snapshot.sessionStatus,
      currentNodeId: snapshot.currentNodeId,
      executionOrder: snapshot.executionOrder,
      finalOutputs: snapshot.finalOutputs,
      summary: snapshot.summary,
      lastRunAt: toIsoOrNull(snapshot.finishedAt) || prev.lastRunAt,
    }));
  }, []);

  const runtimeCallbacks = useMemo(() => ({
    onNodeStart: (id, detail) => {
      setRuntimeState((prev) => ({
        ...prev,
        sessionStatus: "running",
        currentNodeId: id,
        trace: {
          ...prev.trace,
          [id]: {
            order: detail.order,
            status: "running",
            startedAt: detail.startedAt,
            finishedAt: null,
            durationMs: null,
            inputs: detail.inputs,
            output: null,
            error: null,
          },
        },
        byNode: {
          ...prev.byNode,
          [id]: {
            ...(prev.byNode[id] || EMPTY_NODE_RUN_STATE),
            status: "running",
            lastInputs: detail.inputs,
            lastError: null,
            startedAt: toIsoOrNull(detail.startedAt),
            finishedAt: null,
            durationMs: null,
            order: detail.order,
            lastRunAt: toIsoOrNull(detail.startedAt),
          },
        },
      }));
    },
    onNodeComplete: (id, detail) => {
      setRuntimeState((prev) => ({
        ...prev,
        currentNodeId: null,
        trace: {
          ...prev.trace,
          [id]: {
            order: detail.order,
            status: detail.result.success ? "success" : "error",
            startedAt: detail.startedAt,
            finishedAt: detail.finishedAt,
            durationMs: detail.durationMs,
            inputs: detail.inputs,
            output: detail.result.success ? detail.result.output : null,
            error: detail.result.success ? null : detail.result.error,
          },
        },
        byNode: {
          ...prev.byNode,
          [id]: {
            ...(prev.byNode[id] || EMPTY_NODE_RUN_STATE),
            status: detail.result.success ? "success" : "error",
            lastInputs: detail.inputs,
            lastOutput: detail.result.success ? detail.result.output : undefined,
            lastError: detail.result.success ? null : detail.result.error,
            startedAt: toIsoOrNull(detail.startedAt),
            finishedAt: toIsoOrNull(detail.finishedAt),
            durationMs: detail.durationMs,
            order: detail.order,
            meta: detail.result.meta || null,
            lastRunAt: toIsoOrNull(detail.finishedAt),
          },
        },
      }));
    },
  }), []);

  const validation = useMemo(
    () => validateBuilderGraph(nodes, edges),
    [nodes, edges]
  );

  const ensureRuntimeReady = useCallback(() => {
    if (nodesRef.current.length === 0) {
      showMsg("Add at least one builder node before running", 3000);
      return null;
    }

    if (validation.errors.length > 0) {
      showMsg("Fix validation errors before running", 3000);
      return null;
    }

    const session = createExecutionSession(nodesRef.current, edgesRef.current);
    sessionRef.current = session;
    setRuntimeState(createInitialRuntimeState(nodesRef.current));
    return session;
  }, [showMsg, validation.errors.length]);

  const syncAfterSessionAction = useCallback((snapshot, successMsg) => {
    applySessionSnapshot(snapshot);

    if (snapshot.sessionStatus === "success") {
      showMsg(successMsg, 2000);
    } else if (snapshot.sessionStatus === "error") {
      showMsg("Execution stopped on a node error", 3500);
    }
  }, [applySessionSnapshot, showMsg]);

  const runGraph = useCallback(async () => {
    const session = ensureRuntimeReady();
    if (!session) return;

    const snapshot = await session.run(runtimeCallbacks);
    syncAfterSessionAction(snapshot, "Run completed");
  }, [ensureRuntimeReady, runtimeCallbacks, syncAfterSessionAction]);

  const stepGraph = useCallback(async () => {
    const activeStatus = runtimeStateRef.current.sessionStatus;
    let session = sessionRef.current;

    if (!session || activeStatus === "idle") {
      session = ensureRuntimeReady();
      if (!session) return;
    }

    if (activeStatus === "running" || activeStatus === "success" || activeStatus === "error") {
      return;
    }

    const snapshot = await session.step(runtimeCallbacks);
    applySessionSnapshot(snapshot);

    if (snapshot.sessionStatus === "paused") {
      showMsg("Step executed", 1500);
    } else if (snapshot.sessionStatus === "success") {
      showMsg("Step completed the graph", 2000);
    } else if (snapshot.sessionStatus === "error") {
      showMsg("Step failed on the current node", 3500);
    }
  }, [applySessionSnapshot, ensureRuntimeReady, runtimeCallbacks, showMsg]);

  const pauseGraph = useCallback(() => {
    const session = sessionRef.current;
    if (!session || runtimeStateRef.current.sessionStatus !== "running") {
      return;
    }

    session.pause();
    showMsg("Pause requested", 1500);
  }, [showMsg]);

  const resumeGraph = useCallback(async () => {
    const session = sessionRef.current;
    if (!session || runtimeStateRef.current.sessionStatus !== "paused") {
      return;
    }

    setRuntimeState((prev) => ({
      ...prev,
      sessionStatus: "running",
    }));

    const snapshot = await session.resume(runtimeCallbacks);
    syncAfterSessionAction(snapshot, "Run resumed and completed");
  }, [runtimeCallbacks, syncAfterSessionAction]);

  const clearRunState = useCallback(() => {
    resetRuntimeState();
  }, [resetRuntimeState]);

  const onConnect = useCallback(
    (params) => {
      invalidateActiveSession("Runtime reset after graph change");
      setEdges((eds) => addEdge(params, eds));
    },
    [invalidateActiveSession, setEdges]
  );

  const onSelectionChange = useCallback(({ nodes: sn, edges: se }) => {
    setSelectedNodes(sn || []);
    setSelectedEdges(se || []);
  }, []);

  const isValidConnection = useCallback(
    (connection) => isValidBuilderConnection(nodes, connection),
    [nodes]
  );

  const addNode = useCallback(
    (nodeType) => {
      invalidateActiveSession("Runtime reset after graph change");
      const node = createBuilderNode(nodeType);
      if (node) setNodes((nds) => [...nds, node]);
    },
    [invalidateActiveSession, setNodes]
  );

  const updateNodeConfig = useCallback((nodeId, newConfig) => {
    invalidateActiveSession("Runtime reset after graph change");
    setNodes((nds) =>
      nds.map((node) =>
        node.id === nodeId ? { ...node, data: { ...node.data, config: newConfig } } : node
      )
    );
  }, [invalidateActiveSession, setNodes]);

  const deleteSelected = useCallback(() => {
    invalidateActiveSession("Runtime reset after graph change");

    if (selectedNodes.length > 0) {
      const ids = new Set(selectedNodes.map((node) => node.id));
      setNodes((nds) => nds.filter((node) => !ids.has(node.id)));
      setEdges((eds) => eds.filter((edge) => !ids.has(edge.source) && !ids.has(edge.target)));
      setRuntimeState((prev) => ({
        ...prev,
        byNode: Object.fromEntries(
          Object.entries(prev.byNode).filter(([id]) => !ids.has(id))
        ),
        trace: Object.fromEntries(
          Object.entries(prev.trace).filter(([id]) => !ids.has(id))
        ),
        finalOutputs: prev.finalOutputs.filter((entry) => !ids.has(entry.nodeId)),
        executionOrder: prev.executionOrder.filter((id) => !ids.has(id)),
      }));
    }

    if (selectedEdges.length > 0) {
      const ids = new Set(selectedEdges.map((edge) => edge.id));
      setEdges((eds) => eds.filter((edge) => !ids.has(edge.id)));
    }
  }, [invalidateActiveSession, selectedNodes, selectedEdges, setNodes, setEdges]);

  const clearSelection = useCallback(() => {
    setNodes((nds) => nds.map((node) => ({ ...node, selected: false })));
    setEdges((eds) => eds.map((edge) => ({ ...edge, selected: false })));
  }, [setNodes, setEdges]);

  const saveGraph = useCallback(() => {
    saveToStorage(nodesRef.current, edgesRef.current, graphMeta);
    showMsg("Saved!");
  }, [graphMeta, showMsg]);

  const loadGraph = useCallback(() => {
    const data = loadFromStorage();
    if (!data) {
      showMsg("No saved graph");
      return;
    }
    if (data.error) {
      showMsg(`Load failed: ${data.error}`, 4000);
      return;
    }

    sessionRef.current = null;
    setNodes(data.nodes || []);
    setEdges(data.edges || []);
    if (data.meta) setGraphMeta(data.meta);
    resetRuntimeState();
    showMsg("Loaded!");
  }, [resetRuntimeState, setNodes, setEdges, showMsg]);

  const clearGraph = useCallback(() => {
    sessionRef.current = null;
    setNodes([]);
    setEdges([]);
    setGraphMeta({ name: "Untitled Flow" });
    resetRuntimeState();
  }, [resetRuntimeState, setNodes, setEdges]);

  const exportGraph = useCallback(() => {
    exportToFile(nodesRef.current, edgesRef.current, graphMeta);
  }, [graphMeta]);

  const handleImport = useCallback((file) => {
    importFromFile(file)
      .then((data) => {
        sessionRef.current = null;
        setNodes(data.nodes || []);
        setEdges(data.edges || []);
        if (data.meta) setGraphMeta(data.meta);
        resetRuntimeState();
        showMsg("Imported!");
      })
      .catch((error) => showMsg(`Import failed: ${error.message}`, 4000));
  }, [resetRuntimeState, setNodes, setEdges, showMsg]);

  const detailNode = useMemo(() => {
    if (selectedNodes.length !== 1) return null;
    const id = selectedNodes[0].id;
    return nodes.find((node) => node.id === id) || null;
  }, [selectedNodes, nodes]);

  const detailConnections = useMemo(() => {
    if (!detailNode) return { inCount: 0, outCount: 0 };
    return {
      inCount: edges.filter((edge) => edge.target === detailNode.id).length,
      outCount: edges.filter((edge) => edge.source === detailNode.id).length,
    };
  }, [detailNode, edges]);

  const runtime = useMemo(() => ({
    sessionStatus: runtimeState.sessionStatus,
    byNode: nodes.reduce((acc, node) => {
      acc[node.id] = runtimeState.byNode[node.id] || { ...EMPTY_NODE_RUN_STATE };
      return acc;
    }, {}),
    trace: runtimeState.trace,
    finalOutputs: runtimeState.finalOutputs,
    executionOrder: runtimeState.executionOrder,
    summary: runtimeState.summary,
    currentNodeId: runtimeState.currentNodeId,
    lastRunAt: runtimeState.lastRunAt,
    isRunning: runtimeState.sessionStatus === "running",
    defaultNodeState: EMPTY_NODE_RUN_STATE,
  }), [nodes, runtimeState]);

  const hasRunState = useMemo(() => {
    return (
      runtimeState.sessionStatus !== "idle" ||
      Object.keys(runtimeState.trace).length > 0 ||
      runtimeState.finalOutputs.length > 0
    );
  }, [runtimeState]);

  return {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    onSelectionChange,
    isValidConnection,
    addNode,
    updateNodeConfig,
    deleteSelected,
    clearSelection,
    saveGraph,
    loadGraph,
    clearGraph,
    exportGraph,
    handleImport,
    graphMeta,
    persistMsg,
    validation,
    detailNode,
    detailConnections,
    runtime,
    runtimeStatus: runtimeState.sessionStatus,
    isRunning: runtimeState.sessionStatus === "running",
    runGraph,
    stepGraph,
    pauseGraph,
    resumeGraph,
    clearRunState,
    runSummary: runtimeState.summary,
    finalOutputs: runtimeState.finalOutputs,
    hasRunState,
  };
}
