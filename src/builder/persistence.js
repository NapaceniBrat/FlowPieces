const STORAGE_KEY = "builder-graph-v1";
export const SCHEMA_VERSION = 1;

export function serializeGraph(nodes, edges, meta = {}) {
  return {
    version: SCHEMA_VERSION,
    mode: "builder",
    meta: {
      name: meta.name || "Untitled Flow",
      updatedAt: new Date().toISOString(),
    },
    nodes: nodes.map((n) => ({
      id: n.id,
      type: n.type,
      position: n.position,
      data: n.data,
    })),
    edges: edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle ?? null,
      targetHandle: e.targetHandle ?? null,
    })),
  };
}

export function validateGraphShape(data) {
  if (!data || typeof data !== "object") return "Invalid JSON structure";
  if (data.version !== SCHEMA_VERSION) return `Unsupported schema version: ${data.version}`;
  if (data.mode !== "builder") return "Not a builder graph";
  if (!Array.isArray(data.nodes)) return "Missing nodes array";
  if (!Array.isArray(data.edges)) return "Missing edges array";
  return null;
}

export function saveToStorage(nodes, edges, meta = {}) {
  const data = serializeGraph(nodes, edges, meta);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  return data;
}

export function loadFromStorage() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    const err = validateGraphShape(data);
    if (err) return { error: err };
    return data;
  } catch (e) {
    return { error: e.message };
  }
}

export function exportToFile(nodes, edges, meta = {}) {
  const data = serializeGraph(nodes, edges, meta);
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${(data.meta.name || "flow").replace(/\s+/g, "_")}.builder.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        const err = validateGraphShape(data);
        if (err) reject(new Error(err));
        else resolve(data);
      } catch (e) {
        reject(new Error("Invalid JSON file"));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsText(file);
  });
}
