import { CinemaEngine, validatePoseCompatibility } from "./cinema-engine.js";
import { buildNarrativeBeats } from "./narrative.js";

const scriptEditor = document.querySelector("#scriptEditor");
const applyScriptBtn = document.querySelector("#applyScriptBtn");
const aspectSelect = document.querySelector("#aspectSelect");
const playBtn = document.querySelector("#playBtn");
const pauseBtn = document.querySelector("#pauseBtn");
const canvas = document.querySelector("#stageCanvas");
const stageEl = document.querySelector("#stage");
const statusBar = document.querySelector("#statusBar");
const totalDurLabel = document.querySelector("#totalDurLabel");
const progressFill = document.querySelector("#progressFill");

const tplButtons = [
  { el: document.querySelector("#tplHistoryBtn"), template: "history" },
  { el: document.querySelector("#tplReflectionBtn"), template: "reflection" },
  { el: document.querySelector("#tplQuestionBtn"), template: "question" },
  { el: document.querySelector("#tplBoostBtn"), template: "daily" }
];

let engine = null;
let currentTemplate = "history";
let lastLoadedText = "";
let lastLoadedTemplate = "";

function setStatus(message) {
  if (statusBar) {
    statusBar.textContent = message;
  }
}

function applyAspectRatio() {
  if (!canvas) return;
  const raw = aspectSelect?.value || "1080x1920";
  const [wStr, hStr] = raw.split("x");
  const w = Math.max(1, Number(wStr) || 1080);
  const h = Math.max(1, Number(hStr) || 1920);

  canvas.width = w;
  canvas.height = h;

  if (stageEl) {
    stageEl.style.aspectRatio = `${w} / ${h}`;
  }

  if (engine && engine.beats?.length) {
    engine.renderAt(engine.elapsed || 0);
  }
}

function updateBeatUI(beat, index) {
  if (!beat || index < 0) {
    setStatus("جاهز للبدء.");
    return;
  }
  const total = engine?.beats?.length || 0;
  setStatus(`لقطة ${index + 1} من ${total}: ${beat.text}`);
  if (progressFill && engine?.duration > 0) {
    const pct = Math.min(100, Math.max(0, (engine.elapsed / engine.duration) * 100));
    progressFill.style.width = `${pct}%`;
  }
}

function initEngine() {
  if (!canvas) {
    console.error("[app.js] عنصر #stageCanvas غير موجود في الصفحة.");
    setStatus("تعذر العثور على شاشة العرض (#stageCanvas).");
    return;
  }

  applyAspectRatio();

  engine = new CinemaEngine({
    canvas,
    buildNarrativeBeats,
    onBeatChange: (beat, index) => {
      updateBeatUI(beat, index);
    },
    onError: (err) => {
      console.error("[CinemaEngine Error]", err);
      setStatus("حدث خطأ أثناء تشغيل القصة — راجع Console.");
    }
  });

  const compatibility = validatePoseCompatibility();
  const incompatible = compatibility.filter((item) => !item.compatible);
  if (incompatible.length) {
    console.warn("[Pose Compatibility Warning]", incompatible);
  }

  if ((scriptEditor?.value || "").trim()) {
    loadCurrentStory(false);
  }
}

async function loadCurrentStory(autoPlay = false) {
  if (!engine) return false;

  const rawText = (scriptEditor?.value || "").trim();
  if (!rawText) {
    setStatus("اكتب النص القصصي أولًا في المحرر.");
    return false;
  }

  const needsReload =
    !engine.beats.length ||
    rawText !== lastLoadedText ||
    currentTemplate !== lastLoadedTemplate;

  try {
    if (needsReload) {
      const info = await engine.loadStory(rawText, { template: currentTemplate });
      lastLoadedText = rawText;
      lastLoadedTemplate = currentTemplate;

      if (totalDurLabel && info?.duration != null) {
        totalDurLabel.textContent = `${Number(info.duration).toFixed(1)}s`;
      }
      if (progressFill) {
        progressFill.style.width = "0%";
      }
    }

    if (autoPlay) {
      engine.play();
    }
    return true;
  } catch (err) {
    console.error("[app.js loadCurrentStory]", err);
    return false;
  }
}

aspectSelect?.addEventListener("change", () => {
  applyAspectRatio();
  if (engine && engine.beats?.length) {
    engine.renderAt(engine.elapsed || 0);
  }
});

applyScriptBtn?.addEventListener("click", () => {
  loadCurrentStory(false);
});

playBtn?.addEventListener("click", () => {
  loadCurrentStory(true);
});

pauseBtn?.addEventListener("click", () => {
  engine?.pause();
  setStatus("تم الإيقاف المؤقت.");
});

tplButtons.forEach(({ el, template }) => {
  el?.addEventListener("click", () => {
    currentTemplate = template;
    tplButtons.forEach((item) => item.el?.classList.remove("active"));
    el.classList.add("active");
    if ((scriptEditor?.value || "").trim()) {
      loadCurrentStory(false);
    } else {
      setStatus(`تم اختيار القالب: ${template}`);
    }
  });
});

window.addEventListener("beforeunload", () => {
  engine?.destroy();
});

initEngine();
