import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  getAiHealth,
  analyzeStoryWithGemini,
  regenerateSceneWithGemini,
  transcribeAndDirectAudioWithGemini
} from "./server/gemini-director.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const HOST = "0.0.0.0";

const smallJsonParser = express.json({ limit: "256kb" });
const audioJsonParser = express.json({ limit: "24mb" });

app.get("/api/director/health", (_req, res) => {
  res.json(getAiHealth());
});

app.post("/api/director/analyze", smallJsonParser, async (req, res) => {
  const { story, style } = req.body || {};
  const result = await analyzeStoryWithGemini({ story, style });
  if (!result.ok) {
    return res.status(result.status).json(result);
  }
  return res.json(result);
});

app.post("/api/director/regenerate-scene", smallJsonParser, async (req, res) => {
  const { story, scene, sceneIndex, characters, surroundingScenes, style } = req.body || {};
  const result = await regenerateSceneWithGemini({
    story,
    scene,
    sceneIndex,
    characters,
    surroundingScenes,
    style
  });
  if (!result.ok) {
    return res.status(result.status).json(result);
  }
  return res.json(result);
});

app.post("/api/director/audio-to-film", audioJsonParser, async (req, res) => {
  const { audioBase64, mimeType, fileName, durationSec, style } = req.body || {};
  const result = await transcribeAndDirectAudioWithGemini({
    audioBase64,
    mimeType,
    fileName,
    durationSec,
    style
  });
  if (!result.ok) {
    return res.status(result.status).json(result);
  }
  return res.json(result);
});

app.use(
  express.static(__dirname, {
    dotfiles: "ignore",
    extensions: ["html"]
  })
);

app.use((req, res, next) => {
  if (req.method === "GET" || req.method === "HEAD") {
    return res.sendFile(path.join(__dirname, "index.html"));
  }
  return next();
});

app.listen(PORT, HOST, () => {
  console.log(`Khatt-w-Noor studio listening on http://${HOST}:${PORT}`);
});
