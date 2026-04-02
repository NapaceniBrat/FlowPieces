import { NODE_SCHEMAS } from "./schemas/nodeSchemas";
import { SUPPORTED_RUNTIME_NODE_TYPES } from "./runtime/nodeRegistry";

function hasCycle(nodes, edges) {
  const adj = {};
  nodes.forEach((n) => (adj[n.id] = []));
  edges.forEach((e) => {
    if (adj[e.source]) adj[e.source].push(e.target);
  });

  const visited = new Set();
  const stack = new Set();

  function dfs(id) {
    if (stack.has(id)) return true;
    if (visited.has(id)) return false;
    visited.add(id);
    stack.add(id);
    for (const neighbor of (adj[id] || [])) {
      if (dfs(neighbor)) return true;
    }
    stack.delete(id);
    return false;
  }

  return nodes.some((n) => !visited.has(n.id) && dfs(n.id));
}

export function validateBuilderGraph(nodes, edges) {
  const errors = [];
  const warnings = [];
  const supportedTypes = new Set(SUPPORTED_RUNTIME_NODE_TYPES);

  if (nodes.length === 0) return { errors, warnings };

  const connectedIds = new Set();
  edges.forEach((e) => {
    connectedIds.add(e.source);
    connectedIds.add(e.target);
  });

  nodes.forEach((node) => {
    const { nodeType, config = {}, label } = node.data || {};
    const name = label || node.id;
    const schema = NODE_SCHEMAS[nodeType] || [];
    const incomingEdges = edges.filter((edge) => edge.target === node.id);
    const outgoingEdges = edges.filter((edge) => edge.source === node.id);

    if (!supportedTypes.has(nodeType)) {
      errors.push({
        nodeId: node.id,
        message: `[${name}] Node type "${nodeType}" is not supported by the Builder runtime`,
      });
      return;
    }

    // Required config fields
    schema.forEach((field) => {
      if (field.required) {
        const val = config[field.key];
        if (val === undefined || val === null || val === "") {
          errors.push({
            nodeId: node.id,
            message: `[${name}] Required field "${field.label}" is empty`,
          });
        }
      }
    });

    // Disconnected nodes (when graph has more than one node)
    if (nodes.length > 1 && !connectedIds.has(node.id)) {
      warnings.push({
        nodeId: node.id,
        message: `[${name}] Not connected to any other node`,
      });
    }

    // Input node must not have incoming edges
    if (nodeType === "input" && edges.some((e) => e.target === node.id)) {
      errors.push({
        nodeId: node.id,
        message: `[${name}] Input node should not have incoming connections`,
      });
    }

    if (nodeType === "input" && outgoingEdges.length === 0 && nodes.length > 1) {
      warnings.push({
        nodeId: node.id,
        message: `[${name}] Input node is not connected to any downstream node`,
      });
    }

    if (nodeType === "process" && incomingEdges.length === 0) {
      errors.push({
        nodeId: node.id,
        message: `[${name}] Process node requires at least one incoming connection`,
      });
    }

    if (nodeType === "output" && incomingEdges.length === 0) {
      errors.push({
        nodeId: node.id,
        message: `[${name}] Output node requires at least one incoming connection`,
      });
    }
  });

  if (!nodes.some((node) => node.data?.nodeType === "output")) {
    warnings.push({
      nodeId: null,
      message: "Graph has no output nodes; run results will only be visible per node",
    });
  }

  // Cycle detection (builder graphs should be DAGs)
  if (hasCycle(nodes, edges)) {
    errors.push({
      nodeId: null,
      message: "Graph contains a cycle — flows must be acyclic (DAG)",
    });
  }

  return { errors, warnings };
}
