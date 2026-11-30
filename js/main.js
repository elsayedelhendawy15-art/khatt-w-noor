import { POSE_SEQUENCE } from "./data/poses.js";
import { SceneEngine } from "./engine/scene.js";

const DEFAULT_SCRIPT = `تخيّل إنك صحيت بكرة ولقيت العالم كله واقف
لا صوت، لا حركة، حتى الزمن نفسه متجمّد
بس وسط السكون ده، لقيت نفسك لسه بتتحرك
تفتكر إن دي فرصة تبدأ من جديد وتصلّح اللي فات؟
ولا إنك محتاج تصحى قبل ما عمرك يعدّي وإنت واقف؟`;

const MOTION_STYLES = ["gentle_zoom", "zoom_in", "pan_right", "slow_pull"];

const scriptInput = document.getElementById("scriptInput");
const accentWordInput = document.getElementById("accentWordInput");
const endingPadInput = document.getElementById("endingPadInput");
const buildBtn = document.getElementById("buildBtn");
const replayBtn = document.getElementById("replayBtn");
const exportJsonBtn = document.getElementById("exportJsonBtn");
const copyPromptBtn = document.getElementById("copyPromptBtn");
const sceneCounter = document.getElementById("sceneCounter");
const timeCounter = document.getElementById("timeCounter");
const statusMsg = document.getElementById("statusMsg");
const canvas = document.getElementById("stageCanvas");
const subtitleEl = document.getElementById("subtitleBox");

const engine = new SceneEngine(canvas, subtitleEl);

let currentScenes = [];
let totalDuration = 0;
let startTimeMs = null;
let rafId = null;

function pickAccentWord(line, forcedAccent) {
  if (forcedAccent && line.includes(forcedAccent)) {
    return forcedAccent;
  }
  const words = line
    .replace(/[؟!،.:"'()]/g, "")
    .split(/\s+/)
    .filter((w) => w.length >= 3);

  if (!words.length) return "";
  return words[words.length - 1];
}

function buildScenesFromText(rawText, forcedAccent, endingPadSec) {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const sourceLines = lines.length ? lines : DEFAULT_SCRIPT.split("\n");
  let cursor = 0;

  return sourceLines.map((line, index) => {
    const isLast = index === sourceLines.length - 1;
    const baseDuration = Math.max(4.2, Math.min(7.5, line.length * 0.13 + 2.2));
    const duration = isLast ? baseDuration + Math.max(0, endingPadSec) : baseDuration;

    const scene = {
      id: index + 1,
      text: line,
      accentWord: pickAccentWord(line, forcedAccent),
      pose: POSE_SEQUENCE[index % POSE_SEQUENCE.length],
      motionStyle: MOTION_STYLES[index % MOTION_STYLES.length],
      start: Number(cursor.toFixed(2)),
      end: Number((cursor + duration).toFixed(2)),
      duration: Number(duration.toFixed(2))
    };

    cursor += duration;
    return scene;
  });
}

function getActiveSceneInfo(elapsedSec) {
  if (!currentScenes.length) {
    return { scene: null, index: -1, localProgress: 0 };
  }

  for (let i = 0; i < currentScenes.length; i++) {
    const s = currentScenes[i];
    if (elapsedSec >= s.start && elapsedSec <= s.end) {
      const localProgress = (elapsedSec - s.start) / Math.max(0.01, s.duration);
      return { scene: s, index: i, localProgress };
    }
  }

  const lastIdx = currentScenes.length - 1;
  return { scene: currentScenes[lastIdx], index: lastIdx, localProgress: 1 };
}

function tick(nowMs) {
  if (startTimeMs === null) startTimeMs = nowMs;
  const elapsedSec = (nowMs - startTimeMs) / 1000;
  const clampedSec = Math.min(elapsedSec, totalDuration);

  const { scene, index, localProgress } = getActiveSceneInfo(clampedSec);
  const isLastScene = index === currentScenes.length - 1;

  engine.renderFrame(scene, localProgress, clampedSec, isLastScene);

  sceneCounter.textContent = `المشهد: ${index + 1} / ${currentScenes.length}`;
  timeCounter.textContent = `الزمن: ${clampedSec.toFixed(1)}s / ${totalDuration.toFixed(1)}s`;

  if (elapsedSec < totalDuration) {
    rafId = requestAnimationFrame(tick);
  } else {
    statusMsg.textContent = "اكتمل العرض بنجاح مع تثبيت النص وإعطاء مساحة للنهاية.";
    rafId = null;
  }
}

function startPlayback() {
  if (rafId) cancelAnimationFrame(rafId);
  startTimeMs = null;
  statusMsg.textContent = "جاري تشغيل المشاهد...";
  rafId = requestAnimationFrame(tick);
}

function generateAndPlay() {
  const rawText = scriptInput.value.trim() || DEFAULT_SCRIPT;
  if (!scriptInput.value.trim()) {
    scriptInput.value = DEFAULT_SCRIPT;
  }

  const forcedAccent = accentWordInput.value.trim();
  const endingPadSec = parseFloat(endingPadInput.value) || 0;

  currentScenes = buildScenesFromText(rawText, forcedAccent, endingPadSec);
  totalDuration = currentScenes.reduce((acc, s) => acc + s.duration, 0);

  startPlayback();
}

function exportScenesJson() {
  if (!currentScenes.length) {
    generateAndPlay();
  }
  const payload = {
    project: "khatt-w-noor-v2-standalone",
    aspectRatio: "9:16",
    totalDuration: Number(totalDuration.toFixed(2)),
    scenes: currentScenes
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "khatt-w-noor-scenes.json";
  a.click();
  URL.revokeObjectURL(url);
  statusMsg.textContent = "تم تصدير ملف khatt-w-noor-scenes.json لاستخدامه مع السكربتات.";
}

async function copyFreeModelPrompt() {
  const promptText = `حوّل النص التالي إلى مصفوفة JSON لمشاهد فيديو رأسي بأسلوب خطي بسيط (شخصية خطية، خلفية كريمية دافئة، وتأكيد برتقالي لكلمة محورية واحدة في كل مشهد)، مع عدم تقطيع الجملة وإعطاء مساحة زمنية مريحة للجملة الأخيرة. أرجع JSON فقط بالشكل:
{"scenes":[{"text":"...","accentWord":"...","duration":5.5}]}

النص:
${scriptInput.value.trim() || DEFAULT_SCRIPT}`;

  try {
    await navigator.clipboard.writeText(promptText);
    statusMsg.textContent = "تم نسخ الـ Prompt لاستخدامه مع أي نموذج ذكاء اصطناعي مجاني.";
  } catch {
    statusMsg.textContent = "تعذر النسخ التلقائي؛ يمكنك نسخ النص يدويًا.";
  }
}

buildBtn.addEventListener("click", generateAndPlay);
replayBtn.addEventListener("click", () => {
  if (!currentScenes.length) {
    generateAndPlay();
  } else {
    startPlayback();
  }
});
exportJsonBtn.addEventListener("click", exportScenesJson);
copyPromptBtn.addEventListener("click", copyFreeModelPrompt);

// تشغيل أولي تلقائي عند فتح الصفحة
generateAndPlay();
