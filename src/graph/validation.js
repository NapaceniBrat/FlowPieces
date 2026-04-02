export function isValidBuilderConnection(nodes, connection) {
  // Prevent self-connections
  if (connection.source === connection.target) return false;

  const srcNode = nodes.find((n) => n.id === connection.source);
  const tgtNode = nodes.find((n) => n.id === connection.target);
  if (!srcNode || !tgtNode) return false;

  const srcType = srcNode.data.outputType;
  const tgtType = tgtNode.data.inputType;
  if (!srcType || !tgtType) return false;
  if (srcType === "any" || tgtType === "any") return true;
  return srcType === tgtType;
}
