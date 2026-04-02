export function topologicalSort(nodes, edges) {
  const nodeMap = new Map(nodes.map((node) => [node.id, node]));
  const inDegree = new Map();
  const adjacency = new Map();

  nodes.forEach((node) => {
    inDegree.set(node.id, 0);
    adjacency.set(node.id, []);
  });

  edges.forEach((edge) => {
    if (!nodeMap.has(edge.source) || !nodeMap.has(edge.target)) return;
    adjacency.get(edge.source).push(edge.target);
    inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1);
  });

  const queue = nodes.filter((node) => (inDegree.get(node.id) ?? 0) === 0);
  const result = [];

  while (queue.length > 0) {
    const node = queue.shift();
    result.push(node);

    for (const targetId of adjacency.get(node.id) || []) {
      const nextDegree = (inDegree.get(targetId) ?? 0) - 1;
      inDegree.set(targetId, nextDegree);

      if (nextDegree === 0) {
        const targetNode = nodeMap.get(targetId);
        if (targetNode) {
          queue.push(targetNode);
        }
      }
    }
  }

  if (result.length !== nodes.length) {
    throw new Error("Graph contains a cycle and cannot be executed");
  }

  return result;
}
