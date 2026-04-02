import fs from "fs";
import path from "path";
import { parse } from "@babel/parser";

const SRC_DIR = "./src";
const IGNORE_DIRS = ["node_modules", "dist", "build"];

function getFiles(dir, files = []) {
  const entries = fs.readdirSync(dir);
  for (const entry of entries) {
    const fullPath = path.join(dir, entry);
    if (IGNORE_DIRS.some((x) => fullPath.includes(x))) continue;
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      getFiles(fullPath, files);
    } else if (/\.(js|jsx|ts|tsx)$/.test(entry)) {
      files.push(fullPath);
    }
  }
  return files;
}

function parseCode(code) {
  try {
    return parse(code, {
      sourceType: "module",
      plugins: ["jsx", "typescript"],
    });
  } catch {
    return null;
  }
}

function getImports(ast) {
  if (!ast) return [];
  const imports = [];
  ast.program.body.forEach((node) => {
    if (node.type === "ImportDeclaration") {
      imports.push(node.source.value);
    }
  });
  return imports;
}

function getFolder(filePath) {
  const rel = path.relative(SRC_DIR, filePath).replace(/\\/g, "/");
  const parts = rel.split("/");
  return parts.length > 1 ? parts[0] : "/";
}

function detectCircularDeps(files, fileImportsMap, fileToId) {
  const circular = new Set();
  const visited = new Set();
  const stack = new Set();

  function dfs(file, pathStack) {
    if (stack.has(file)) {
      const idx = pathStack.indexOf(file);
      if (idx !== -1) {
        for (let i = idx; i < pathStack.length; i++) {
          circular.add(fileToId.get(pathStack[i]));
        }
      }
      return;
    }
    if (visited.has(file)) return;
    visited.add(file);
    stack.add(file);
    pathStack.push(file);
    const imports = fileImportsMap.get(file) || [];
    for (const imp of imports) {
      dfs(imp, [...pathStack]);
    }
    stack.delete(file);
  }

  for (const file of files) {
    dfs(file, []);
  }
  return circular;
}

const FOLDER_COLORS = {
  components: { bg: "#e8f5e9", border: "#81c784" },
  utils: { bg: "#fff3e0", border: "#ffb74d" },
  services: { bg: "#e3f2fd", border: "#64b5f6" },
  hooks: { bg: "#f3e5f5", border: "#ba68c8" },
  assets: { bg: "#fce4ec", border: "#e57373" },
  "/": { bg: "#f5f5f5", border: "#bdbdbd" },
};

function getFolderStyle(folder) {
  const key = folder.toLowerCase();
  const c = FOLDER_COLORS[key] || { bg: "#f5f5f5", border: "#bdbdbd" };
  return { background: c.bg, border: `2px solid ${c.border}`, borderRadius: "8px" };
}

export function buildGraph() {
  const files = getFiles(SRC_DIR);
  const nodes = [];
  const edges = [];
  const fileToId = new Map();
  const fileImportsMap = new Map();

  // Map files to IDs
  files.forEach((file, i) => {
    fileToId.set(file, String(i));
  });

  // Resolve import to file
  function resolveImport(imp, fromFile) {
    if (!imp.startsWith(".")) return null;
    const dir = path.dirname(fromFile);
    const resolved = path.resolve(dir, imp);
    return files.find((f) => {
      const norm = f.replace(/\\/g, "/");
      const res = resolved.replace(/\\/g, "/");
      return (
        norm === res ||
        norm === res + ".js" ||
        norm === res + ".jsx" ||
        norm === res + ".ts" ||
        norm === res + ".tsx" ||
        norm === res + "/index.js" ||
        norm === res + "/index.jsx"
      );
    });
  }

  // Parse all files and collect import info
  files.forEach((file) => {
    const code = fs.readFileSync(file, "utf-8");
    const ast = parseCode(code);
    const imports = getImports(ast);
    const resolvedImports = [];
    imports.forEach((imp) => {
      const target = resolveImport(imp, file);
      if (target) resolvedImports.push(target);
    });
    fileImportsMap.set(file, resolvedImports);
  });

  // Detect circular dependencies
  const circularIds = detectCircularDeps(files, fileImportsMap, fileToId);

  // Group files by folder for layout
  const folders = {};
  files.forEach((file) => {
    const folder = getFolder(file);
    if (!folders[folder]) folders[folder] = [];
    folders[folder].push(file);
  });

  // Create nodes with folder-based positioning
  const folderKeys = Object.keys(folders);
  files.forEach((file) => {
    const id = fileToId.get(file);
    const folder = getFolder(file);
    const folderIdx = folderKeys.indexOf(folder);
    const fileIdx = folders[folder].indexOf(file);
    const importCount = (fileImportsMap.get(file) || []).length;
    const absPath = path.resolve(file).replace(/\\/g, "/");

    let style = getFolderStyle(folder);
    // Problem detection
    if (circularIds.has(id)) {
      style = { ...style, background: "#fff3e0", border: "2px solid #ff9800" };
    }
    if (importCount > 5) {
      style = { ...style, background: "#ffebee", border: "2px solid #f44336" };
    }

    nodes.push({
      id,
      data: {
        label: path.basename(file),
        filePath: absPath,
        fileName: path.basename(file),
        folder,
        importCount,
        isCircular: circularIds.has(id),
        isTooManyImports: importCount > 5,
      },
      position: {
        x: folderIdx * 320 + 40,
        y: fileIdx * 150 + 40,
      },
      style,
    });
  });

  // Create edges from real imports
  files.forEach((file) => {
    const sourceId = fileToId.get(file);
    const resolvedImports = fileImportsMap.get(file) || [];
    resolvedImports.forEach((targetFile) => {
      const targetId = fileToId.get(targetFile);
      if (sourceId && targetId) {
        edges.push({
          id: `${sourceId}-${targetId}`,
          source: sourceId,
          target: targetId,
          animated: circularIds.has(sourceId) && circularIds.has(targetId),
        });
      }
    });
  });

  return { nodes, edges };
}
