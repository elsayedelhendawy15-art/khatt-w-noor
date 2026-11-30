import {
  CinemaEngine,
  validatePoseCompatibility
} from "./cinema-engine.js";

import { buildNarrativeBeats, DRESS_OPTIONS } from "./narrative.js";

const scriptEditor = document.querySelector("#scriptEditor");
const applyScriptBtn = document.querySelector("#applyScriptBtn");
const aspectSelect = document.querySelector("#aspectSelect");
const dressSelect = document.querySelector("#dressSelect");
const genderSelect = document.querySelector("#genderSelect");
const soundToggleBtn = document.querySelector("#soundToggleBtn");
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
let currentDress = "auto";
let currentGender = "auto";
let soundEnabled = true;

let lastLoadedText = "";
let lastLoadedTemplate = "";
let lastLoadedDress = "";
let lastLoadedGender = "";

let isLoadingStory = false;
let isDestroyed = false;

function setStatus(message) {
  if (statusBar) {
    statusBar.textContent = message;
  }
}

function setLoadingState(loading) {
  isLoadingStory = loading;

  if (applyScriptBtn) {
    applyScriptBtn.disabled = loading;
  }

  if (playBtn) {
    playBtn.disabled = loading;
  }

  if (pauseBtn) {
    pauseBtn.disabled = loading;
  }

  if (scriptEditor) {
    scriptEditor.disabled = loading;
  }

  if (dressSelect) {
    dressSelect.disabled = loading;
  }

  if (genderSelect) {
    genderSelect.disabled = loading;
  }

  if (loading) {
    setStatus("جاري تحليل القصة وتجهيز المشاهد...");
  }
}

function applyAspectRatio() {
  if (!canvas) return;

  const raw = aspectSelect?.value || "1080x1920";
  const [wStr, hStr] = raw.split("x");

  const width = Math.max(1, Number(wStr) || 1080);
  const height = Math.max(1, Number(hStr) || 1920);

  canvas.width = width;
  canvas.height = height;

  if (stageEl) {
    stageEl.style.aspectRatio = `${width} / ${height}`;
  }

  if (engine?.beats?.length) {
    engine.renderAt(engine.elapsed || 0);
  }
}

function populateOptionalControls() {
  if (dressSelect && dressSelect.options.length === 0) {
    for (const item of DRESS_OPTIONS) {
      const opt = document.createElement("option");
      opt.value = item.id;
      opt.textContent = item.label;
      dressSelect.appendChild(opt);
    }
    dressSelect.value = currentDress;
  }
}

function updateBeatUI(beat, index) {
  if (!beat || index < 0) {
    setStatus("جاهز للبدء.");
    return;
  }

  const total = engine?.beats?.length || 0;
  const description = beat.text || beat.description || "مشهد سينمائي";

  setStatus(`لقطة ${index + 1} من ${total}: ${description}`);
}

function updateProgressUI(data = {}) {
  if (progressFill) {
    const ratio =
      typeof data.ratio === "number"
        ? data.ratio
        : engine && engine.duration > 0
        ? (engine.elapsed || 0) / engine.duration
        : 0;
    const percentage = Math.min(100, Math.max(0, ratio * 100));
    progressFill.style.width = `${percentage}%`;
  }

  if (totalDurLabel && data.duration != null) {
    totalDurLabel.textContent = `${Number(data.duration).toFixed(1)}s`;
  }
}

function initEngine() {
  if (!canvas) {
    console.error("[app.js] عنصر #stageCanvas غير موجود.");
    setStatus("تعذر العثور على شاشة العرض.");
    return;
  }

  populateOptionalControls();
  applyAspectRatio();

  try {
    engine = new CinemaEngine({
      canvas,
      buildNarrativeBeats,

      onBeatChange: (beat, index) => {
        updateBeatUI(beat, index);
      },

      onProgress: (data) => {
        updateProgressUI(data);
      },

      onError: (error) => {
        console.error("[CinemaEngine Error]", error);
        setStatus("حدث خطأ أثناء تجهيز المشاهد. راجع Console.");
      }
    });

    if (engine.stage && typeof engine.stage.setSoundEnabled === "function") {
      engine.stage.setSoundEnabled(soundEnabled);
    }

    const compatibility = validatePoseCompatibility();
    const incompatible = compatibility.filter((item) => !item.compatible);

    if (incompatible.length) {
      console.warn("[Pose Compatibility Warning]", incompatible);
    }

    tplButtons.forEach(({ el, template }) => {
      el?.classList.toggle("active", template === currentTemplate);
    });

    if ((scriptEditor?.value || "").trim()) {
      loadCurrentStory(false);
    } else {
      setStatus("اكتب قصتك لبدء تحويلها إلى مشاهد سينمائية.");
    }
  } catch (error) {
    console.error("[app.js initEngine]", error);
    setStatus("تعذر تشغيل محرك المشاهد.");
  }
}

async function loadCurrentStory(autoPlay = false) {
  if (!engine || isDestroyed) return false;

  if (isLoadingStory) {
    setStatus("انتظر حتى ينتهي تجهيز المشاهد...");
    return false;
  }

  const rawText = (scriptEditor?.value || "").trim();

  if (!rawText) {
    setStatus("اكتب النص القصصي أولًا في المحرر.");
    return false;
  }

  const needsReload =
    !engine.beats.length ||
    rawText !== lastLoadedText ||
    currentTemplate !== lastLoadedTemplate ||
    currentDress !== lastLoadedDress ||
    currentGender !== lastLoadedGender;

  if (!needsReload) {
    if (autoPlay) {
      const started = engine.play();

      if (started) {
        setStatus("جاري تشغيل القصة...");
      }
    }

    return true;
  }

  setLoadingState(true);

  engine.pause();

  try {
    const info = await engine.loadStory(rawText, {
      template: currentTemplate,
      dress: currentDress,
      gender: currentGender
    });

    if (!info || isDestroyed) return false;

    lastLoadedText = rawText;
    lastLoadedTemplate = currentTemplate;
    lastLoadedDress = currentDress;
    lastLoadedGender = currentGender;

    if (totalDurLabel) {
      totalDurLabel.textContent = `${Number(info.duration).toFixed(1)}s`;
    }

    if (progressFill) {
      progressFill.style.width = "0%";
    }

    setStatus(`تم تجهيز ${info.count} لقطة سينمائية بنجاح.`);

    if (autoPlay) {
      engine.play();
      setStatus("جاري تشغيل القصة...");
    }

    return true;
  } catch (error) {
    console.error("[app.js loadCurrentStory]", error);

    setStatus("فشل تجهيز القصة. تأكد من النص وراجع Console.");

    return false;
  } finally {
    if (!isDestroyed) {
      setLoadingState(false);
    }
  }
}

function handleTemplateChange(template, clickedElement) {
  if (isDestroyed) return;

  currentTemplate = template;

  tplButtons.forEach(({ el }) => {
    el?.classList.remove("active");
  });

  clickedElement?.classList.add("active");

  if ((scriptEditor?.value || "").trim()) {
    loadCurrentStory(false);
  } else {
    setStatus(`تم اختيار القالب: ${template}`);
  }
}

function cleanupAppResources() {
  if (isDestroyed) return;
  isDestroyed = true;

  if (engine) {
    engine.destroy();
    engine = null;
  }
}

aspectSelect?.addEventListener("change", () => {
  applyAspectRatio();
});

dressSelect?.addEventListener("change", () => {
  currentDress = dressSelect.value || "auto";
  if ((scriptEditor?.value || "").trim()) {
    loadCurrentStory(false);
  }
});

genderSelect?.addEventListener("change", () => {
  currentGender = genderSelect.value || "auto";
  if ((scriptEditor?.value || "").trim()) {
    loadCurrentStory(false);
  }
});

soundToggleBtn?.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  if (engine?.stage && typeof engine.stage.setSoundEnabled === "function") {
    engine.stage.setSoundEnabled(soundEnabled);
  }
  soundToggleBtn.classList.toggle("muted", !soundEnabled);
  setStatus(soundEnabled ? "تم تفعيل المؤثرات الصوتية." : "تم كتم المؤثرات الصوتية.");
});

applyScriptBtn?.addEventListener("click", () => {
  loadCurrentStory(false);
});

playBtn?.addEventListener("click", () => {
  loadCurrentStory(true);
});

pauseBtn?.addEventListener("click", () => {
  if (!engine) return;

  engine.pause();
  setStatus("تم الإيقاف المؤقت.");
});

tplButtons.forEach(({ el, template }) => {
  el?.addEventListener("click", () => {
    handleTemplateChange(template, el);
  });
});

window.addEventListener("beforeunload", cleanupAppResources);
window.addEventListener("pagehide", cleanupAppResources);

initEngine();
