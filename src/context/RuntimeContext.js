import { createContext, useContext } from "react";

const defaultNodeState = {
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

export const RuntimeContext = createContext({
  sessionStatus: "idle",
  byNode: {},
  trace: {},
  finalOutputs: [],
  executionOrder: [],
  summary: null,
  currentNodeId: null,
  lastRunAt: null,
  isRunning: false,
  defaultNodeState,
});

export function useRuntimeContext() {
  return useContext(RuntimeContext);
}
