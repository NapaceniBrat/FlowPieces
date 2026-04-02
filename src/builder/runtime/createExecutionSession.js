import { topologicalSort } from "./topologicalSort";
import { getNodeExecutor } from "./nodeRegistry";

function normalizeResult(result) {
  if (result?.success) {
    return {
      success: true,
      output: result.output,
      meta: result.meta || {},
    };
  }

  return {
    success: false,
    error: result?.error || "Execution failed",
    meta: result?.meta || {},
  };
}

function buildIncomingEdgeMap(edges) {
  return edges.reduce((map, edge) => {
    if (!map.has(edge.target)) {
      map.set(edge.target, []);
    }

    map.get(edge.target).push(edge);
    return map;
  }, new Map());
}

function waitForTick() {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

export function createExecutionSession(nodes, edges) {
  const sorted = topologicalSort(nodes, edges);
  const incomingEdgesByTarget = buildIncomingEdgeMap(edges);
  const nodeOutputs = {};
  const nodeResults = {};
  const trace = {};
  const executionOrder = [];
  const startedAt = Date.now();
  const context = {
    startedAt,
    finalOutputs: [],
  };

  let currentIndex = 0;
  let currentNodeId = null;
  let pauseRequested = false;
  let sessionStatus = "idle";
  let finishedAt = null;

  function hasNext() {
    return currentIndex < sorted.length;
  }

  function isTerminal() {
    return sessionStatus === "success" || sessionStatus === "error";
  }

  function buildSummary() {
    const completed = Object.values(trace).filter(
      (entry) => entry.status === "success" || entry.status === "error"
    );

    return {
      total: completed.length,
      success: completed.filter((entry) => entry.status === "success").length,
      failed: completed.filter((entry) => entry.status === "error").length,
      totalDurationMs: finishedAt !== null ? finishedAt - startedAt : null,
      startedAt,
      finishedAt,
    };
  }

  function getSnapshot() {
    return {
      sessionStatus,
      currentNodeId,
      trace: { ...trace },
      nodeOutputs: { ...nodeOutputs },
      nodeResults: { ...nodeResults },
      finalOutputs: [...context.finalOutputs],
      executionOrder: [...executionOrder],
      summary: buildSummary(),
      startedAt,
      finishedAt,
      hasNext: hasNext(),
    };
  }

  async function performNext({ onNodeStart, onNodeComplete } = {}) {
    if (!hasNext() || isTerminal()) {
      if (!hasNext() && sessionStatus !== "error") {
        sessionStatus = "success";
        finishedAt = finishedAt ?? Date.now();
      }
      return getSnapshot();
    }

    const node = sorted[currentIndex];
    const incoming = incomingEdgesByTarget.get(node.id) || [];
    const inputs = {};

    incoming.forEach((edge) => {
      if (edge.source in nodeOutputs) {
        inputs[edge.source] = nodeOutputs[edge.source];
      }
    });

    const order = executionOrder.length + 1;
    const nodeStartedAt = Date.now();
    currentNodeId = node.id;

    trace[node.id] = {
      order,
      status: "running",
      startedAt: nodeStartedAt,
      finishedAt: null,
      durationMs: null,
      inputs,
      output: null,
      error: null,
    };

    onNodeStart?.(node.id, {
      node,
      order,
      startedAt: nodeStartedAt,
      inputs,
    });

    const executor = getNodeExecutor(node.data?.nodeType);
    let result;

    if (!executor) {
      result = normalizeResult({
        success: false,
        error: `No executor for node type "${node.data?.nodeType}"`,
      });
    } else {
      try {
        result = normalizeResult(
          await executor({ node, inputs, context, nodeResults, nodeOutputs })
        );
      } catch (error) {
        result = normalizeResult({
          success: false,
          error: error?.message || "Unexpected execution error",
        });
      }
    }

    if (result.success) {
      nodeOutputs[node.id] = result.output;
    }

    nodeResults[node.id] = result;
    executionOrder.push(node.id);
    currentIndex += 1;

    const nodeFinishedAt = Date.now();
    trace[node.id] = {
      order,
      status: result.success ? "success" : "error",
      startedAt: nodeStartedAt,
      finishedAt: nodeFinishedAt,
      durationMs: nodeFinishedAt - nodeStartedAt,
      inputs,
      output: result.success ? result.output : null,
      error: result.success ? null : result.error,
    };

    currentNodeId = null;

    if (!result.success) {
      sessionStatus = "error";
      finishedAt = nodeFinishedAt;
    } else if (!hasNext()) {
      sessionStatus = "success";
      finishedAt = nodeFinishedAt;
    }

    onNodeComplete?.(node.id, {
      node,
      order,
      startedAt: nodeStartedAt,
      finishedAt: nodeFinishedAt,
      durationMs: nodeFinishedAt - nodeStartedAt,
      inputs,
      trace: trace[node.id],
      result,
    });

    return getSnapshot();
  }

  async function step(callbacks = {}) {
    if (isTerminal()) {
      return getSnapshot();
    }

    sessionStatus = "running";
    pauseRequested = false;

    await performNext(callbacks);

    if (sessionStatus === "running") {
      sessionStatus = "paused";
    }

    return getSnapshot();
  }

  async function run(callbacks = {}) {
    if (isTerminal()) {
      return getSnapshot();
    }

    sessionStatus = "running";
    pauseRequested = false;

    while (sessionStatus === "running" && hasNext()) {
      await performNext(callbacks);

      if (sessionStatus !== "running") {
        break;
      }

      if (pauseRequested) {
        pauseRequested = false;
        sessionStatus = "paused";
        break;
      }

      if (hasNext()) {
        await waitForTick();
      }
    }

    if (!hasNext() && sessionStatus === "running") {
      sessionStatus = "success";
      finishedAt = finishedAt ?? Date.now();
    }

    return getSnapshot();
  }

  function pause() {
    if (sessionStatus === "running") {
      pauseRequested = true;
    }

    return getSnapshot();
  }

  async function resume(callbacks = {}) {
    if (sessionStatus !== "paused") {
      return getSnapshot();
    }

    return run(callbacks);
  }

  return {
    getSnapshot,
    hasNext,
    isTerminal,
    pause,
    resume,
    run,
    step,
  };
}
