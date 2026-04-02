import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import { buildGraph } from "./src/scanGraph.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "5mb" }));

// Return dependency graph
app.get("/graph", (_req, res) => {
  try {
    const graph = buildGraph();
    res.json(graph);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Read file contents
app.get("/file", (req, res) => {
  const filePath = req.query.path;
  if (!filePath) return res.status(400).json({ error: "path required" });
  try {
    const abs = path.resolve(filePath);
    const content = fs.readFileSync(abs, "utf-8");
    res.json({ path: abs, content });
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});

// Write file contents
app.post("/file", (req, res) => {
  const { path: filePath, content } = req.body;
  if (!filePath || content === undefined)
    return res.status(400).json({ error: "path and content required" });
  try {
    const abs = path.resolve(filePath);
    fs.writeFileSync(abs, content, "utf-8");
    res.json({ ok: true, path: abs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create new file
app.post("/create-file", (req, res) => {
  const { path: filePath } = req.body;
  if (!filePath) return res.status(400).json({ error: "path required" });
  try {
    const abs = path.resolve(filePath);
    const dir = path.dirname(abs);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(abs, "", "utf-8");
    res.json({ ok: true, path: abs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3001, () => {
  console.log("Graph server running on http://localhost:3001");
});
