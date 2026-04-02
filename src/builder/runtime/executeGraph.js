import { createExecutionSession } from "./createExecutionSession";

export async function executeGraph(nodes, edges, { onNodeStart, onNodeComplete } = {}) {
  const session = createExecutionSession(nodes, edges);
  const snapshot = await session.run({ onNodeStart, onNodeComplete });
  return {
    context: {
      startedAt: snapshot.startedAt,
      finalOutputs: snapshot.finalOutputs,
    },
    nodeOutputs: snapshot.nodeOutputs,
    nodeResults: snapshot.nodeResults,
    trace: snapshot.trace,
    finalOutputs: snapshot.finalOutputs,
    executionOrder: snapshot.executionOrder,
    summary: snapshot.summary,
    startedAt: snapshot.startedAt,
    finishedAt: snapshot.finishedAt,
    sessionStatus: snapshot.sessionStatus,
  };
}
