import { CinemaEngine, validatePoseCompatibility } from "./cinema-engine.js";
import { buildNarrativeBeats } from "./narrative.js";

// عدّل المحددات لتطابق المعرّفات الفعلية في ملف index.html
const storyInput = document.querySelector("#storyInput");
const templateSelect = document.querySelector("#templateSelect");
const speedSelect = document.querySelector("#speedSelect");
const playBtn = document.querySelector("#playBtn");
const pauseBtn = document.querySelector("#pauseBtn");
const stopBtn = document.querySelector("#stopBtn");
const prevBeatBtn = document.querySelector("#prevBeatBtn");
const nextBeatBtn = document.querySelector("#nextBeatBtn");
const beatStatus = document.querySelector("#beatStatus");
const canvas = document.querySelector("#stageCanvas");

let engine = null;
let lastLoadedText = "";
let lastLoadedTemplate = "";

function updateBeatStatus(beat, index) {
  if (!beatStatus) return;
  if (!beat || index < 0) {
    beatStatus.textContent = "جاهز لتحليل القصة";
    return;
  }
  const total = engine?.beats?.length || 0;
  beatStatus.textContent = `لقطة ${index + 1} من ${total}: ${beat.text}`;
}

function getSelectedTemplate() {
  return templateSelect?.value || "history";
}

async function loadCurrentStory(autoPlay = false) {
  if (!engine) return false;

  const rawText = (storyInput?.value || "").trim();
  if (!rawText) {
    if (beatStatus) {
      beatStatus.textContent = "اكتب نص القصة أولًا قبل التشغيل";
    }
    return false;
  }

  const template = getSelectedTemplate();
  const needsReload =
    !engine.beats.length ||
    rawText !== lastLoadedText ||
    template !== lastLoadedTemplate;

  try {
    if (needsReload) {
      await engine.loadStory(rawText, { template });
      lastLoadedText = rawText;
      lastLoadedTemplate = template;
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

function initEngine() {
  if (!canvas) {
    console.error("[app.js] عنصر #stageCanvas غير موجود في الصفحة.");
    if (beatStatus) {
      beatStatus.textContent = "تعذر العثور على شاشة العرض (#stageCanvas)";
    }
    return;
  }

  engine = new CinemaEngine({
    canvas,
    buildNarrativeBeats,
    onBeatChange: (beat, index) => {
      updateBeatStatus(beat, index);
    },
    onError: (err) => {
      console.error("[CinemaEngine Error]", err);
      if (beatStatus) {
        beatStatus.textContent = "حدث خطأ أثناء تشغيل القصة — راجع Console";
      }
    }
  });

  if (speedSelect) {
    engine.setPlaybackRate(Number(speedSelect.value) || 1);
  }

  const compatibility = validatePoseCompatibility();
  const incompatible = compatibility.filter((item) => !item.compatible);
  if (incompatible.length) {
    console.warn("[Pose Compatibility Warning]", incompatible);
  }

  // إذا كان هناك نص جاهز في الحقل عند الفتح، جهّز اللقطة الأولى فورًا
  if ((storyInput?.value || "").trim()) {
    loadCurrentStory(false);
  }
}

playBtn?.addEventListener("click", () => {
  loadCurrentStory(true);
});

pauseBtn?.addEventListener("click", () => {
  engine?.pause();
});

stopBtn?.addEventListener("click", () => {
  engine?.stop();
  if (beatStatus) {
    beatStatus.textContent = "تم الإيقاف والعودة للبداية";
  }
});

prevBeatBtn?.addEventListener("click", () => {
  if (!engine || !engine.beats.length) return;
  engine.pause();
  const prevIndex = Math.max(0, engine.currentIndex - 1);
  engine.seekToBeat(prevIndex);
});

nextBeatBtn?.addEventListener("click", () => {
  if (!engine || !engine.beats.length) return;
  engine.pause();
  const nextIndex = Math.min(engine.beats.length - 1, engine.currentIndex + 1);
  engine.seekToBeat(nextIndex);
});

speedSelect?.addEventListener("change", () => {
  engine?.setPlaybackRate(Number(speedSelect.value) || 1);
});

templateSelect?.addEventListener("change", () => {
  if ((storyInput?.value || "").trim()) {
    loadCurrentStory(false);
  }
});

window.addEventListener("beforeunload", () => {
  engine?.destroy();
});

initEngine();
