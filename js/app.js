import {
  CinemaEngine,
  validatePoseCompatibility
} from "./cinema-engine.js";
import { ErrorSystem } from "./error-system.js";
import { POSES, POSE_SEQUENCE } from "./data/poses.js";
import { renderSpatialMapCanvas } from "./engine/spatial-map.js";
import {
  validateAudioFile,
  arrayBufferToBase64,
  analyzeAudioTrackAcoustics,
  bindTranscriptToAcousticSegments
} from "./engine/audio-analyzer.js";
import {
  buildNarrativeBeats,
  analyzeAudioToFilmPipeline,
  DRESS_OPTIONS,
  DIRECTING_STYLES,
  ACCEPTANCE_STORY_TITLE,
  ACCEPTANCE_STORY_TEXT,
  FULL_FILM_PRESET_TITLE,
  FULL_FILM_PRESET_TEXT,
  ROOM_CLOCK_TEST_TITLE,
  ROOM_CLOCK_TEST_TEXT,
  STREET_RAIN_TEST_TITLE,
  STREET_RAIN_TEST_TEXT,
  COMPARISON_TWO_SCENE_TITLE,
  COMPARISON_TWO_SCENE_TEXT,
  getObjectCatalogSummary,
  checkAiDirectorHealth,
  regenerateSceneInPlan,
  applyContinuityMemory,
  verifyAndRepairProductionPlan,
  compilePlanToBeats
} from "./narrative.js";

const SCRIPT_PRESETS = {
  sand_city: ACCEPTANCE_STORY_TEXT,
  history: ACCEPTANCE_STORY_TEXT,
  reflection: `في سكون الليل، جلس *طارق* يراقب النجوم من فوق التل.
تذكر رسالة قديمة تركها له *أستاذه* قبل رحيله بسنوات.
نهض بعزم جديد ومشى نحو *الفجر* وهو يحمل الحكمة في قلبه.`,
  question: `توقف *سالم* في مفترق الطرق يتساءل عن سر هذا الصمت الغريب.
هل يكمن الجواب في الخريطة القديمة، أم في *الشجاعة* لفتح الباب المغلق؟`,
  daily: `استيقظ *عمر* صباحًا على صوت المطر في مدينته الهادئة.
حمل حقيبته وانطلق في الشارع مبتسمًا نحو *بداية* يوم مختلف.`
};

const LOCATION_OPTIONS = [
  { id: "room", label: "غرفة داخلية" },
  { id: "street", label: "شارع المدينة" },
  { id: "kitchen", label: "مطبخ" },
  { id: "office", label: "مكتب" },
  { id: "house", label: "منزل" },
  { id: "school", label: "مدرسة" },
  { id: "hospital", label: "مستشفى" },
  { id: "station", label: "محطة" },
  { id: "tent_interior", label: "داخل الخيمة" },
  { id: "camp_exterior", label: "المخيم الخارجي" },
  { id: "desert", label: "الصحراء والرمال" },
  { id: "valley", label: "الوادي" },
  { id: "mountain_pass", label: "ممر الجبل الضيق" },
  { id: "hidden_city", label: "المدينة المخفية والبوابة" },
  { id: "throne_hall", label: "قاعة العرش" },
  { id: "battlefield", label: "ساحة المواجهة" },
  { id: "mosque", label: "المسجد" },
  { id: "city", label: "المدينة" }
];

const SHOT_OPTIONS = [
  { id: "establishing_shot", label: "لقطة تأسيسية (Establishing)" },
  { id: "wide_shot", label: "لقطة واسعة (Wide)" },
  { id: "medium_shot", label: "لقطة متوسطة (Medium)" },
  { id: "close_up", label: "لقطة قريبة (Close-Up)" },
  { id: "extreme_close_up", label: "قريبة جدًا (Extreme CU)" },
  { id: "over_the_shoulder", label: "فوق الكتف (OTS)" },
  { id: "low_angle", label: "زاوية منخفضة (Low Angle)" },
  { id: "high_angle", label: "زاوية مرتفعة (High Angle)" },
  { id: "tracking_shot", label: "تتبع حركي (Tracking)" }
];

const CAMERA_OPTIONS = [
  { id: "dolly_in", label: "تقدّم ناعم (Dolly In)" },
  { id: "dolly_out", label: "تراجع وكشف (Dolly Out)" },
  { id: "pan_right", label: "التفاف يمين (Pan Right)" },
  { id: "pan_left", label: "التفاف يسار (Pan Left)" },
  { id: "tilt_up", label: "رفع للأعلى (Tilt Up)" },
  { id: "tilt_down", label: "خفض للأسفل (Tilt Down)" },
  { id: "tracking_shot", label: "ملاحقة مستمرة (Tracking)" },
  { id: "punch_in", label: "تقريب مفاجئ (Punch In)" }
];

const LIGHTING_OPTIONS = [
  { id: "low_key", label: "إضاءة خافتة وتشويقية (Low Key)" },
  { id: "harsh_sun", label: "نهار صحراوي ساطع (Harsh Sun)" },
  { id: "golden_dawn", label: "شروق ذهبي دافئ (Golden Dawn)" },
  { id: "dramatic_contrast", label: "تباين درامي غامض (Dramatic Contrast)" },
  { id: "warm_torch", label: "مشاعل دافئة (Warm Torch)" }
];

const TRANSITION_OPTIONS = [
  { id: "cut", label: "قطع مباشر (Cut)" },
  { id: "fade", label: "تلاشٍ درامي (Fade)" },
  { id: "wipe", label: "مسح سينمائي (Wipe)" }
];

const scriptEditor = document.querySelector("#scriptEditor");
const applyScriptBtn = document.querySelector("#applyScriptBtn");
const analyzeAiBtn = document.querySelector("#analyzeAiBtn");
const loadPresetBtn = document.querySelector("#loadPresetBtn");
const addBeatBtn = document.querySelector("#addBeatBtn");
const loadSandCityBtn = document.querySelector("#loadSandCityBtn");
const loadFullFilmBtn = document.querySelector("#loadFullFilmBtn");
const loadRoomTestBtn = document.querySelector("#loadRoomTestBtn");
const loadStreetTestBtn = document.querySelector("#loadStreetTestBtn");
const loadComparisonTestBtn = document.querySelector("#loadComparisonTestBtn");

const aspectSelect = document.querySelector("#aspectSelect");
const renderModeSelect = document.querySelector("#renderModeSelect");
const qualitySelect = document.querySelector("#qualitySelect");
const styleSelect = document.querySelector("#styleSelect");
const dressSelect = document.querySelector("#dressSelect");
const genderSelect = document.querySelector("#genderSelect");
const sfxModeSelect = document.querySelector("#sfxModeSelect");
const aiBadge = document.querySelector("#aiBadge");
const pipelineStatus = document.querySelector("#pipelineStatus");

const audioFileInput = document.querySelector("#audioFileInput");
const audioEl = document.querySelector("#audioEl");
const audioStatus = document.querySelector("#audioStatus");
const analyzeAudioBtn = document.querySelector("#analyzeAudioBtn");
const dictateAudioBtn = document.querySelector("#dictateAudioBtn");
const audioTranscriptPanel = document.querySelector("#audioTranscriptPanel");
const tapCueBtn = document.querySelector("#tapCueBtn");
const resetCuesBtn = document.querySelector("#resetCuesBtn");

const beatsList = document.querySelector("#beatsList");
const sceneCountLabel = document.querySelector("#sceneCountLabel");
const totalDurLabel = document.querySelector("#totalDurLabel");
const worldSummaryPanel = document.querySelector("#worldSummaryPanel");
const worldObjectsPanel = document.querySelector("#worldObjectsPanel");
const worldStepsPanel = document.querySelector("#worldStepsPanel");
const dramaticMapPanel = document.querySelector("#dramaticMapPanel");
const charactersPanel = document.querySelector("#charactersPanel");
const spatialSummaryPanel = document.querySelector("#spatialSummaryPanel");
const spatialMapCanvas = document.querySelector("#spatialMapCanvas");
const spatialLegendPanel = document.querySelector("#spatialLegendPanel");
const validationPanel = document.querySelector("#validationPanel");
const continuityPanel = document.querySelector("#continuityPanel");
const errorLogPanel = document.querySelector("#errorLogPanel");

const playBtn = document.querySelector("#playBtn");
const pauseBtn = document.querySelector("#pauseBtn");
const stopBtn = document.querySelector("#stopBtn");
const captionToggleBtn = document.querySelector("#captionToggleBtn");
const exportBtn = document.querySelector("#exportBtn");
const exportJsonBtn = document.querySelector("#exportJsonBtn");
const timelineScrubber = document.querySelector("#timelineScrubber");
const timeReadout = document.querySelector("#timeReadout");

const canvas = document.querySelector("#stageCanvas");
const stageEl = document.querySelector("#stage");
const capsLayer = document.querySelector("#caps");
const statusBar = document.querySelector("#statusBar");
const progressFill = document.querySelector("#progressFill");

const tabButtons = Array.from(document.querySelectorAll(".tab-btn"));
const tabPanels = {
  scenes: document.querySelector("#tab-scenes"),
  world: document.querySelector("#tab-world"),
  drama: document.querySelector("#tab-drama"),
  spatial: document.querySelector("#tab-spatial"),
  qa: document.querySelector("#tab-qa")
};

const tplButtons = [
  { el: document.querySelector("#tplHistoryBtn"), template: "history", style: "epic_historical" },
  { el: document.querySelector("#tplReflectionBtn"), template: "reflection", style: "contemplative" },
  { el: document.querySelector("#tplQuestionBtn"), template: "question", style: "mystery_suspense" },
  { el: document.querySelector("#tplBoostBtn"), template: "daily", style: "fast_action" }
];

const errorSystem = new ErrorSystem({
  statusEl: statusBar,
  logContainerEl: errorLogPanel
});
errorSystem.installGlobalHandlers();

let engine = null;
let currentPlan = null;
let currentTemplate = "history";
let currentStyle = "auto";
let currentDress = "auto";
let currentGender = "auto";
let currentRenderMode = "2d";
let currentQuality = "medium";
let soundEnabled = true;
let showCaptions = true;
let aiAvailable = false;

let lastAudioUrl = null;
let hasAudioTrack = false;
let currentAudioMeta = null;
let currentAudioArrayBuffer = null;
let currentAudioBase64 = "";
let currentAcousticSegments = [];
let currentTranscriptSegments = [];
let speechRecognizer = null;
let tapStartElapsed = 0;

let isLoadingStory = false;
let isExporting = false;
let isScrubbing = false;
let isDestroyed = false;

function el(tag, className = "", text = "") {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null && text !== "") {
    node.textContent = String(text);
  }
  return node;
}

function setStatus(message) {
  if (statusBar) {
    statusBar.textContent = message;
  }
}

function setPipelineStatus(message) {
  if (pipelineStatus) {
    pipelineStatus.textContent = message;
  }
}

function setLoadingState(loading) {
  isLoadingStory = loading;
  const disable = loading || isExporting;

  [
    applyScriptBtn,
    analyzeAiBtn,
    loadPresetBtn,
    addBeatBtn,
    playBtn,
    pauseBtn,
    stopBtn,
    exportBtn,
    scriptEditor,
    styleSelect,
    dressSelect,
    genderSelect
  ].forEach((ctrl) => {
    if (ctrl) ctrl.disabled = disable;
  });

  if (loading) {
    setStatus("جاري تحليل القصة وتجهيز الخطة الإخراجية...");
  }
}

function populateSelectOptions() {
  if (styleSelect && styleSelect.options.length === 0) {
    for (const item of DIRECTING_STYLES) {
      const opt = el("option", "", item.label);
      opt.value = item.id;
      styleSelect.appendChild(opt);
    }
    styleSelect.value = currentStyle;
  }

  if (dressSelect && dressSelect.options.length === 0) {
    for (const item of DRESS_OPTIONS) {
      const opt = el("option", "", item.label);
      opt.value = item.id;
      dressSelect.appendChild(opt);
    }
    dressSelect.value = currentDress;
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

function renderCaptions(beat, localTime = 0) {
  if (!capsLayer) return;
  capsLayer.textContent = "";

  if (!showCaptions || !beat) return;
  const raw = String(beat.text || beat.title || "").trim();
  if (!raw) return;

  const parts = raw.split("/").map((p) => p.trim()).filter(Boolean);
  const duration = Math.max(0.5, Number(beat.d ?? beat.duration) || 3);
  const ratio = Math.min(1, Math.max(0, localTime / duration));
  const partIdx = parts.length > 1 ? Math.min(parts.length - 1, Math.floor(ratio * parts.length)) : 0;
  const activeText = parts[partIdx] || raw;

  // Render safely with *word* accent spans using textContent only (no innerHTML)
  const tokens = activeText.split(/(\*[^*]+\*)/g).filter(Boolean);
  for (const token of tokens) {
    if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
      capsLayer.appendChild(el("span", "caps-accent", token.slice(1, -1)));
    } else {
      capsLayer.appendChild(document.createTextNode(token));
    }
  }
}

function createSelectField(labelText, optionsList, currentValue, onChange) {
  const wrap = el("label", "scene-mini-field");
  wrap.appendChild(el("span", "", labelText));
  const select = el("select");
  let hasMatch = false;
  for (const item of optionsList) {
    const opt = el("option", "", item.label);
    opt.value = item.id;
    if (item.id === currentValue) hasMatch = true;
    select.appendChild(opt);
  }
  if (!hasMatch && currentValue) {
    const fallbackOpt = el("option", "", currentValue);
    fallbackOpt.value = currentValue;
    select.appendChild(fallbackOpt);
  }
  select.value = currentValue || (optionsList[0]?.id ?? "");
  select.addEventListener("change", () => onChange(select.value));
  wrap.appendChild(select);
  return wrap;
}

function recompileEditedPlan(seekIdx = 0) {
  if (!currentPlan || !engine) return;

  const { scenes: continuous, continuityMemory } = applyContinuityMemory(
    currentPlan.scenes,
    currentPlan.characters
  );
  const { plan: verified, validationReport } = verifyAndRepairProductionPlan({
    ...currentPlan,
    scenes: continuous,
    continuityMemory
  });
  const beats = compilePlanToBeats(verified, {
    dress: currentDress,
    gender: currentGender
  });

  currentPlan = {
    ...verified,
    validationReport,
    timeline: {
      totalDuration: Number(beats.reduce((s, b) => s + b.d, 0).toFixed(3)),
      sceneCount: beats.length
    },
    beats
  };

  const targetTime = beats[seekIdx]?.t ?? 0;
  engine.setProductionPlan(currentPlan, { seekTo: targetTime });
  renderAllInspectorPanels();
}

function renderScenesList() {
  if (!beatsList) return;
  beatsList.textContent = "";

  const scenes = currentPlan?.scenes || [];
  const beats = engine?.beats || [];

  if (sceneCountLabel) {
    sceneCountLabel.textContent = String(scenes.length || beats.length);
  }

  if (!scenes.length) {
    beatsList.appendChild(el("div", "info-card", "لا توجد مشاهد بعد. اكتب قصة واضغط «إخراج القصة الآن»."));
    return;
  }

  const poseOptions = POSE_SEQUENCE.map((id) => ({
    id,
    label: POSES[id]?.label || id
  }));

  scenes.forEach((scene, idx) => {
    const beat = beats[idx] || {};
    const heroState = scene.characterStates?.[0] || {};
    const card = el("div", "scene-card");
    card.dataset.index = String(idx);
    if (engine?.currentIndex === idx) {
      card.classList.add("active");
    }

    const head = el("div", "scene-card-head");
    const titleBtn = el(
      "button",
      "scene-title-btn",
      `${idx + 1}. ${scene.title || `مشهد ${idx + 1}`}`
    );
    titleBtn.type = "button";
    titleBtn.addEventListener("click", () => {
      if (engine) {
        engine.seekToBeat(idx);
        if (hasAudioTrack && audioEl) {
          audioEl.currentTime = engine.elapsed;
        }
      }
    });

    const headActions = el("div", "action-row");
    headActions.style.marginBottom = "0";
    const timingSpan = el(
      "span",
      "scene-meta-text",
      `${Number(beat.t ?? scene.startTime ?? 0).toFixed(1)}s • ${Number(scene.duration || 3).toFixed(1)}s`
    );
    const regenBtn = el("button", "btn small", "إعادة توليد المشهد");
    regenBtn.type = "button";
    regenBtn.addEventListener("click", async () => {
      if (!currentPlan) return;
      regenBtn.disabled = true;
      regenBtn.textContent = "جاري التحديث...";
      try {
        const nextPlan = await regenerateSceneInPlan(
          currentPlan,
          idx,
          scriptEditor?.value || "",
          {
            style: currentStyle,
            dress: currentDress,
            gender: currentGender,
            useGemini: aiAvailable
          }
        );
        currentPlan = nextPlan;
        engine?.setProductionPlan(nextPlan, { seekTo: nextPlan.beats[idx]?.t ?? 0 });
        renderAllInspectorPanels();
        setPipelineStatus(`تمت إعادة توليد إخراج المشهد ${idx + 1} مع الحفاظ على الاستمرارية.`);
      } catch (err) {
        errorSystem.error("إعادة توليد المشهد", err);
      } finally {
        regenBtn.disabled = false;
        regenBtn.textContent = "إعادة توليد المشهد";
      }
    });

    headActions.appendChild(timingSpan);
    headActions.appendChild(regenBtn);
    head.appendChild(titleBtn);
    head.appendChild(headActions);

    const textInput = el("input", "scene-text-input");
    textInput.type = "text";
    textInput.value = scene.narrationText || "";
    textInput.addEventListener("change", () => {
      scene.narrationText = textInput.value;
      recompileEditedPlan(idx);
    });

    const grid = el("div", "scene-controls-grid");
    grid.appendChild(
      createSelectField("الموقع", LOCATION_OPTIONS, scene.locationType, (val) => {
        scene.locationType = val;
        recompileEditedPlan(idx);
      })
    );
    grid.appendChild(
      createSelectField("الحركة/الوضعية", poseOptions, heroState.pose || "active_walk", (val) => {
        if (scene.characterStates?.[0]) scene.characterStates[0].pose = val;
        recompileEditedPlan(idx);
      })
    );
    grid.appendChild(
      createSelectField("اللقطة", SHOT_OPTIONS, scene.shotType, (val) => {
        scene.shotType = val;
        recompileEditedPlan(idx);
      })
    );
    grid.appendChild(
      createSelectField("الكاميرا", CAMERA_OPTIONS, scene.cameraMovement, (val) => {
        scene.cameraMovement = val;
        recompileEditedPlan(idx);
      })
    );
    grid.appendChild(
      createSelectField("الإضاءة", LIGHTING_OPTIONS, scene.lightingMood, (val) => {
        scene.lightingMood = val;
        recompileEditedPlan(idx);
      })
    );
    grid.appendChild(
      createSelectField("الانتقال", TRANSITION_OPTIONS, scene.transitionToNext || "fade", (val) => {
        scene.transitionToNext = val;
        recompileEditedPlan(idx);
      })
    );

    const durField = el("label", "scene-mini-field");
    durField.appendChild(el("span", "", "المدة (ث)"));
    const durInput = el("input");
    durInput.type = "number";
    durInput.min = "1";
    durInput.max = "30";
    durInput.step = "0.2";
    durInput.value = String(Number(scene.duration || 3).toFixed(1));
    durInput.addEventListener("change", () => {
      const nextDur = Math.max(1, Number(durInput.value) || 3);
      scene.duration = nextDur;
      recompileEditedPlan(idx);
    });
    durField.appendChild(durInput);
    grid.appendChild(durField);

    const detailLine = el(
      "div",
      "scene-meta-text",
      `الشخصيات: ${(scene.characterStates || []).map((c) => c.name || c.characterId).join("، ") || "البطل"} | الأدوات: ${(scene.importantProps || []).join("، ") || "بدون"} | الصوت: ${(scene.sfx || []).map((s) => s.type).join("، ") || "صمت"}`
    );

    card.appendChild(head);
    card.appendChild(textInput);
    card.appendChild(grid);
    card.appendChild(detailLine);
    beatsList.appendChild(card);
  });
}

function renderDramaPanel() {
  if (dramaticMapPanel) {
    dramaticMapPanel.textContent = "";
    const meta = currentPlan?.meta;
    const map = currentPlan?.dramaticMap;
    if (meta && map) {
      const card = el("div", "info-card");
      card.appendChild(el("div", "info-card-title", `الخريطة الدرامية: ${meta.title || ""}`));
      card.appendChild(el("div", "", `النوع والنبرة: ${meta.genre} — ${meta.tone} (ثقة: ${Math.round((meta.overallConfidence || 0.9) * 100)}%)`));
      card.appendChild(el("div", "", `البداية: ${map.setup}`));
      card.appendChild(el("div", "", `الحدث المحرّك: ${map.incitingIncident}`));
      card.appendChild(el("div", "", `الصراع الرئيسي: ${map.mainConflict}`));
      card.appendChild(el("div", "", `التصاعد: ${(map.risingAction || []).join(" ← ")}`));
      card.appendChild(el("div", "", `الذروة: ${map.climax}`));
      card.appendChild(el("div", "", `الحل والخاتمة: ${map.resolution}`));
      if (meta.assumptions?.length) {
        card.appendChild(el("div", "scene-meta-text", `افتراضات التحليل: ${meta.assumptions.join(" • ")}`));
      }
      dramaticMapPanel.appendChild(card);
    }
  }

  if (charactersPanel) {
    charactersPanel.textContent = "";
    const chars = currentPlan?.characters || [];
    for (const ch of chars) {
      const card = el("div", "info-card");
      card.appendChild(el("div", "info-card-title", `${ch.name} (${ch.role})`));
      card.appendChild(el("div", "", `المظهر والزي: ${ch.appearance || ch.dress} [${ch.dress}]`));
      card.appendChild(el("div", "", `السمات النفسية: ${ch.personality}`));
      card.appendChild(el("div", "", `الدافع الدرامي: ${ch.motivation}`));
      charactersPanel.appendChild(card);
    }
  }
}

function renderQaPanel() {
  if (validationPanel) {
    validationPanel.textContent = "";
    const report = currentPlan?.validationReport;
    if (report) {
      const card = el("div", "info-card");
      card.appendChild(
        el(
          "div",
          "info-card-title",
          `تقرير المراجعة والجودة: ${report.score}/100 (${report.passed ? "ناجح" : "يحتاج مراجعة"})`
        )
      );
      if (report.autoFixes?.length) {
        card.appendChild(el("div", "", `إصلاحات تلقائية منفذة (${report.autoFixes.length}): ${report.autoFixes.join(" | ")}`));
      } else {
        card.appendChild(el("div", "", "لم ترصد تعارضات هندسية أو بصرية في المشاهد."));
      }
      if (report.unresolvedWarnings?.length) {
        card.appendChild(el("div", "scene-meta-text", `تنبيهات متبقية: ${report.unresolvedWarnings.join(" | ")}`));
      }
      validationPanel.appendChild(card);
    }
  }

  if (continuityPanel) {
    continuityPanel.textContent = "";
    const snaps = currentPlan?.continuityMemory || [];
    for (const snap of snaps) {
      const card = el("div", "info-card");
      const charsLine = (snap.characters || [])
        .map((c) => `${c.name}(${c.dress}${c.heldProps?.length ? `: ${c.heldProps.join("+")}` : ""})`)
        .join(" | ");
      const worldObjEntries = Object.values(snap.worldObjects || {}).filter(
        (obj) =>
          obj?.state &&
          (obj.state.wornShirtColor ||
            obj.state.hasWristwatch ||
            obj.state.broken ||
            obj.state.stopped ||
            obj.state.openProgress > 0 ||
            obj.state.sunlightEntering)
      );
      const objSummary = worldObjEntries
        .map((o) => {
          const flags = [];
          if (o.state.wornShirtColor) flags.push(`يرتدي:${o.state.wornShirtColor}`);
          if (o.state.hasWristwatch) flags.push("ساعة يد");
          if (o.state.broken) flags.push("مكسور");
          if (o.state.stopped) flags.push("متوقف");
          if (o.state.openProgress > 0) flags.push("مفتوح");
          if (o.state.sunlightEntering) flags.push("ضوء شمس");
          return `${o.id}(${flags.join("،")})`;
        })
        .join(" | ");
      card.appendChild(
        el(
          "div",
          "info-card-title",
          `مشهد ${snap.sceneIndex + 1} [${snap.locationType}] • ${snap.timeOfDay}${snap.gateOpen ? " • البوابة مفتوحة" : ""}`
        )
      );
      card.appendChild(el("div", "", charsLine));
      if (objSummary) {
        card.appendChild(el("div", "scene-meta-text", `حالة العناصر المستمرة: ${objSummary}`));
      }
      continuityPanel.appendChild(card);
    }
  }
}

function renderWorldObjectsPanel(beatOverride = null) {
  const activeBeat =
    beatOverride || engine?.getBeatAt(engine?.elapsed || 0)?.beat || currentPlan?.beats?.[0];
  const live = engine?.stage?.getLiveFrameState?.() || {};
  const sg = live.sceneGraph || activeBeat?.sceneGraph || null;
  const evalState = live.evaluatedState || null;
  const catalogSummary = getObjectCatalogSummary();

  if (worldSummaryPanel) {
    worldSummaryPanel.textContent = "";
    if (!sg) {
      worldSummaryPanel.appendChild(el("div", "", "لا توجد بيانات تمثيل مادي بعد."));
    } else {
      worldSummaryPanel.appendChild(
        el(
          "div",
          "info-card-title",
          `عالم المشهد: ${sg.environmentId} (${sg.isInterior ? "داخلي" : "خارجي"}) • أسلوب العرض: ${currentRenderMode.toUpperCase()}`
        )
      );
      worldSummaryPanel.appendChild(
        el(
          "div",
          "",
          `العناصر المكتشفة: ${sg.nodes?.length || 0} • العلاقات المكانية: ${sg.relations?.length || 0} • خطوات التفاعل: ${sg.interactionSteps?.length || 0}`
        )
      );
      worldSummaryPanel.appendChild(
        el(
          "div",
          "scene-meta-text",
          `كتالوج الأصول البصرية: ${catalogSummary.total} عنصرًا معرفًا (${catalogSummary.byStatus.library_ready} جاهز بمسار 2D مرسوم) + استنتاج ديناميكي للكلمات الجديدة.`
        )
      );
      if (sg.relations?.length) {
        worldSummaryPanel.appendChild(
          el(
            "div",
            "scene-meta-text",
            `العلاقات: ${sg.relations.map((r) => `${r.subject} [${r.relation}] ${r.object}`).join(" • ")}`
          )
        );
      }
    }
  }

  if (worldObjectsPanel) {
    worldObjectsPanel.textContent = "";
    const nodes = sg?.nodes || [];
    for (const node of nodes) {
      const liveObj = evalState?.objects?.[node.id];
      const liveChar = evalState?.characters?.[node.id];
      const card = el("div", "info-card");
      const head = el("div", "world-item-row");
      const titleWrap = el("div", "world-item-title");
      if (node.color) {
        const swatch = el("span", "color-swatch");
        swatch.style.background = node.color;
        titleWrap.appendChild(swatch);
      }
      titleWrap.appendChild(el("span", "", `${node.label} (${node.id})`));
      const statusTag = el(
        "span",
        `asset-status-tag ${node.assetStatus === "library_ready" ? "ready" : "procedural"}`,
        node.assetStatus === "library_ready" ? "جاهز 2D" : "مولّد إجرائيًا"
      );
      head.appendChild(titleWrap);
      head.appendChild(statusTag);
      card.appendChild(head);

      const st = liveObj || liveChar || node.state || {};
      const stateParts = [`الفئة: ${node.category}`, `الموضع: ${node.surface || "floor"}`];
      if (st.timeDisplay) stateParts.push(`الوقت: ${st.timeDisplay}`);
      if (st.stopped) stateParts.push("الحالة: متوقفة");
      if (st.broken) stateParts.push("الحالة: مكسور");
      if (Number(st.openProgress) > 0.05) stateParts.push(`مفتوح (${Math.round(st.openProgress * 100)}%)`);
      if (st.wornBy) stateParts.push(`مُرتدى (${st.wornBy})`);
      if (st.wornShirtColor) stateParts.push(`لون القميص: ${st.wornShirtColor}`);
      if (st.hasWristwatch) stateParts.push("يرتدي ساعة يد");
      if (st.powerOn) stateParts.push("الشاشة مضيئة");

      card.appendChild(el("div", "scene-meta-text", stateParts.join(" | ")));
      worldObjectsPanel.appendChild(card);
    }
  }

  if (worldStepsPanel) {
    worldStepsPanel.textContent = "";
    const steps = sg?.interactionSteps || [];
    const activeIdx = evalState?.activeStep?.stepIndex ?? -1;
    steps.forEach((step) => {
      const card = el("div", `info-card${step.stepIndex === activeIdx ? " step-card-active" : ""}`);
      card.appendChild(
        el(
          "div",
          "info-card-title",
          `خطوة ${step.stepIndex + 1}: ${step.type} ← ${step.target}`
        )
      );
      card.appendChild(
        el(
          "div",
          "scene-meta-text",
          `${step.label} (${Math.round(step.startNorm * 100)}% - ${Math.round(step.endNorm * 100)}%)`
        )
      );
      worldStepsPanel.appendChild(card);
    });
  }
}

function renderSpatialMapPanel(beatOverride = null) {
  const live = engine?.stage?.getLiveFrameState?.() || {};
  const active = beatOverride || engine?.getBeatAt(engine?.elapsed || 0)?.beat || currentPlan?.beats?.[0];
  const sp = live.spatialPlan || active?.spatialPlan || null;

  if (spatialSummaryPanel) {
    spatialSummaryPanel.textContent = "";
    if (!sp) {
      spatialSummaryPanel.appendChild(el("div", "", "لا توجد بيانات خريطة مكانية نشطة بعد."));
    } else {
      const destroyedCount = (sp.obstacles || []).filter((o) => o.destroyed).length;
      spatialSummaryPanel.appendChild(
        el(
          "div",
          "info-card-title",
          sp.isBattle
            ? `خريطة المعركة التكتيكية 3D [${sp.locationType}]`
            : `التخطيط المكاني 3D [${sp.locationType}]`
        )
      );
      spatialSummaryPanel.appendChild(
        el(
          "div",
          "",
          `نقطة الدخول: (${sp.entryPoint?.x ?? 0}, ${sp.entryPoint?.z ?? 0}) • نقطة الخروج: (${sp.exitPoint?.x ?? 0}, ${sp.exitPoint?.z ?? 0}) • عوائق مهدّمة: ${destroyedCount}`
        )
      );
      if (sp.battleMap?.active) {
        spatialSummaryPanel.appendChild(
          el(
            "div",
            "scene-meta-text",
            `توزيع الفرق: ${sp.battleMap.teamA?.name} (أزرق) ضد ${sp.battleMap.teamB?.name} (أحمر) • عدد الوحدات: ${sp.battleMap.units?.length || 0}`
          )
        );
      }
    }
  }

  if (spatialMapCanvas && sp) {
    renderSpatialMapCanvas(
      spatialMapCanvas,
      sp,
      live.physicsState?.bodies || [],
      live.progress || 0
    );
  }

  if (spatialLegendPanel) {
    spatialLegendPanel.textContent =
      "الأخضر: دخول | الأصفر: خروج | البرتقالي: مسار الشخصيات 3D | الأحمر/الأزرق: وحدات ومسارات المعركة | الأصفر المتحرك: شظايا فيزيائية.";
  }
}

function renderAudioTranscriptPanel() {
  if (!audioTranscriptPanel) return;
  audioTranscriptPanel.textContent = "";

  if (!currentTranscriptSegments.length) {
    audioTranscriptPanel.hidden = true;
    return;
  }

  audioTranscriptPanel.hidden = false;
  const header = el("div", "scene-card-head");
  header.appendChild(
    el("span", "scene-meta-text", `مقاطع التفريغ الصوتي المتزامنة (${currentTranscriptSegments.length})`)
  );
  const applyTranscriptBtn = el("button", "btn small primary", "تطبيق النص والتوقيت على المشاهد");
  applyTranscriptBtn.type = "button";
  applyTranscriptBtn.addEventListener("click", () => runAudioToFilm({ mode: "local" }));
  header.appendChild(applyTranscriptBtn);
  audioTranscriptPanel.appendChild(header);

  currentTranscriptSegments.forEach((seg, idx) => {
    const row = el("div", `transcript-seg-row${seg.needsReview ? " needs-review" : ""}`);
    const head = el("div", "transcript-seg-head");

    const timeLabel = el(
      "span",
      "",
      `#${idx + 1} [${Number(seg.startTime || 0).toFixed(1)}s - ${Number(seg.endTime || 0).toFixed(1)}s]`
    );
    const speakerLabel =
      seg.speakerType === "character"
        ? `حوار: ${seg.speakerName || "شخصية"}`
        : seg.speakerType === "sfx_cue"
        ? "مؤثر صوتي"
        : "الراوي";
    const speakerBadge = el("span", "speaker-badge", speakerLabel);
    const confPct = Math.round(Number(seg.confidence || 0) * 100);
    const confBadge = el(
      "span",
      `confidence-badge${seg.needsReview ? " warn" : ""}`,
      seg.needsReview ? `يحتاج مراجعة (${confPct}%)` : `ثقة ${confPct}%`
    );

    head.appendChild(timeLabel);
    head.appendChild(speakerBadge);
    head.appendChild(confBadge);

    const input = el("input", "transcript-seg-input");
    input.type = "text";
    input.value = seg.text || "";
    input.placeholder = seg.placeholderLabel || "أدخل النص المنطوق في هذه الفترة الزمنية...";
    input.addEventListener("input", () => {
      seg.text = input.value;
      seg.needsReview = !input.value.trim();
      seg.confidence = input.value.trim() ? 0.92 : 0;
      row.classList.toggle("needs-review", seg.needsReview);
      confBadge.textContent = seg.needsReview ? "يحتاج مراجعة" : "تمت المراجعة";
      confBadge.classList.toggle("warn", seg.needsReview);
    });

    row.appendChild(head);
    row.appendChild(input);

    if (Array.isArray(seg.uncertainWords) && seg.uncertainWords.length) {
      row.appendChild(
        el("div", "scene-meta-text", `كلمات غير واضحة: ${seg.uncertainWords.join("، ")}`)
      );
    }

    audioTranscriptPanel.appendChild(row);
  });
}

function renderAllInspectorPanels() {
  renderScenesList();
  renderWorldObjectsPanel();
  renderDramaPanel();
  renderSpatialMapPanel();
  renderQaPanel();
}

function highlightActiveBeatCard(index) {
  if (!beatsList) return;
  const cards = beatsList.querySelectorAll(".scene-card");
  cards.forEach((card, i) => {
    card.classList.toggle("active", i === index);
  });
}

function updateBeatUI(beat, index) {
  highlightActiveBeatCard(index);
  renderWorldObjectsPanel(beat);
  renderSpatialMapPanel(beat);
  if (!beat || index < 0) {
    setStatus("جاهز للبدء.");
    renderCaptions(null, 0);
    return;
  }
  const total = engine?.beats?.length || 0;
  const label = beat.title || beat.text || "مشهد سينمائي";
  setStatus(`مشهد ${index + 1} من ${total}: ${label}`);
  renderCaptions(beat, 0);
}

function updateProgressUI(data = {}) {
  const dur = engine?.duration || Number(data.duration) || 0;
  const elapsed = engine?.elapsed || 0;
  const ratio = dur > 0 ? Math.min(1, Math.max(0, elapsed / dur)) : 0;

  if (progressFill) {
    progressFill.style.width = `${ratio * 100}%`;
  }
  if (totalDurLabel) {
    totalDurLabel.textContent = `${dur.toFixed(1)}s`;
  }
  if (timeReadout) {
    timeReadout.textContent = `${elapsed.toFixed(1)}s / ${dur.toFixed(1)}s`;
  }
  if (timelineScrubber && !isScrubbing) {
    timelineScrubber.max = String(Math.max(0.1, dur));
    timelineScrubber.value = String(elapsed);
  }
  if (data.beat) {
    const localTime = Math.max(0, elapsed - Number(data.beat.t || 0));
    renderCaptions(data.beat, localTime);
    if (tabPanels.world && !tabPanels.world.hidden) {
      renderWorldObjectsPanel(data.beat);
    }
    if (tabPanels.spatial && !tabPanels.spatial.hidden) {
      renderSpatialMapPanel(data.beat);
    }
  }
}

async function refreshAiHealthBadge() {
  const health = await checkAiDirectorHealth();
  aiAvailable = Boolean(health?.aiAvailable);
  if (aiBadge) {
    aiBadge.textContent = aiAvailable ? "Gemini AI متصل" : "المحرك المحلي الذكي";
    aiBadge.classList.toggle("ai", aiAvailable);
    aiBadge.classList.toggle("local", !aiAvailable);
  }
}

async function runStoryProduction({ mode = "auto", autoPlay = false } = {}) {
  if (!engine || isDestroyed || isLoadingStory) return false;

  const rawText = (scriptEditor?.value || "").trim();
  if (!rawText) {
    setStatus("اكتب النص القصصي أولًا في المحرر.");
    return false;
  }

  setLoadingState(true);
  engine.pause();
  if (hasAudioTrack && audioEl) {
    audioEl.pause();
  }

  try {
    const info = await engine.loadStory(rawText, {
      mode,
      template: currentTemplate,
      style: currentStyle,
      dress: currentDress,
      gender: currentGender,
      onStage: ({ label }) => setPipelineStatus(label)
    });

    if (!info || isDestroyed) return false;

    currentPlan = info.plan || null;
    renderAllInspectorPanels();
    updateProgressUI({ duration: info.duration });

    const sourceLabel =
      currentPlan?.meta?.engineSource === "gemini" ? "Gemini AI" : "المحرك المحلي الذكي";
    setPipelineStatus(
      `اكتمل الإخراج (${sourceLabel}): ${info.count} مشهدًا • المدة ${Number(info.duration).toFixed(1)}s • تقييم الجودة ${currentPlan?.validationReport?.score ?? 100}/100.`
    );
    setStatus(`تم تجهيز ${info.count} مشهدًا بنجاح.`);

    if (autoPlay) {
      startSyncedPlayback();
    }
    return true;
  } catch (error) {
    errorSystem.error("المخرج الذكي", error);
    setPipelineStatus(error.message || "تعذر إتمام التحليل.");
    return false;
  } finally {
    if (!isDestroyed) {
      setLoadingState(false);
    }
  }
}

function startSyncedPlayback() {
  if (!engine || !engine.beats.length) return;
  if (engine.elapsed >= engine.duration) {
    engine.seek(0);
    if (hasAudioTrack && audioEl) audioEl.currentTime = 0;
  }
  const started = engine.play();
  if (started && hasAudioTrack && audioEl) {
    audioEl.currentTime = engine.elapsed;
    audioEl.play().catch(() => {});
  }
  if (started) {
    setStatus("جاري تشغيل الفيلم السينمائي...");
  }
}

function pauseSyncedPlayback() {
  if (!engine) return;
  engine.pause();
  if (hasAudioTrack && audioEl) {
    audioEl.pause();
  }
  setStatus("تم الإيقاف المؤقت.");
}

function stopSyncedPlayback() {
  if (!engine) return;
  engine.stop();
  if (hasAudioTrack && audioEl) {
    audioEl.pause();
    audioEl.currentTime = 0;
  }
  setStatus("تم إيقاف التشغيل والعودة للبداية.");
}

async function runAudioToFilm({ mode = "auto" } = {}) {
  if (!engine || isDestroyed || isLoadingStory) return;
  if (!hasAudioTrack || (!currentAcousticSegments.length && !currentTranscriptSegments.length)) {
    setStatus("ارفع ملفًا صوتيًا أولًا ثم اضغط «تحويل الصوت إلى فيلم».");
    return;
  }

  setLoadingState(true);
  engine.pause();
  audioEl?.pause();

  try {
    const segsToUse =
      currentTranscriptSegments.some((s) => s.text && s.text.trim())
        ? currentTranscriptSegments
        : bindTranscriptToAcousticSegments(
            scriptEditor?.value || "",
            currentAcousticSegments,
            currentAudioMeta?.durationSec || 0
          );

    const { plan, transcript } = await analyzeAudioToFilmPipeline({
      audioBase64: currentAudioBase64,
      mimeType: currentAudioMeta?.mimeType || "audio/mpeg",
      fileName: currentAudioMeta?.name || "audio",
      durationSec: currentAudioMeta?.durationSec || 0,
      acousticSegments: currentAcousticSegments,
      transcriptSegments: segsToUse,
      manualTranscript: scriptEditor?.value || "",
      style: currentStyle,
      mode,
      dress: currentDress,
      gender: currentGender,
      onStage: ({ label }) => setPipelineStatus(label)
    });

    if (Array.isArray(transcript?.segments) && transcript.segments.length) {
      currentTranscriptSegments = transcript.segments;
      renderAudioTranscriptPanel();
      if (scriptEditor && transcript.fullTranscript && transcript.segments.some((s) => s.text)) {
        scriptEditor.value = transcript.segments.map((s) => s.text).filter(Boolean).join("\n");
      }
    }

    currentPlan = plan;
    engine.setProductionPlan(plan, { seekTo: 0 });
    renderAllInspectorPanels();
    updateProgressUI({ duration: plan.timeline?.totalDuration || engine.duration });
    setPipelineStatus(
      `تم بناء الفيلم المتزامن مع الصوت (${plan.beats.length} مشهدًا • المدة ${engine.duration.toFixed(1)}s). راجع المقاطع المظللة بالبرتقالي عند الحاجة.`
    );
    setStatus("الفيلم مرتبط بالصوت الأصلي وجاهز للتشغيل.");
  } catch (err) {
    errorSystem.error("تحويل الصوت إلى فيلم", err);
    setPipelineStatus(err.message || "تعذر تحويل الصوت إلى فيلم.");
  } finally {
    if (!isDestroyed) setLoadingState(false);
  }
}

async function exportFilmWebm() {
  if (!engine || !engine.beats.length || !canvas || isExporting) return;
  if (typeof MediaRecorder === "undefined" || typeof canvas.captureStream !== "function") {
    errorSystem.error("التصدير", "متصفحك لا يدعم تسجيل الفيديو عبر MediaRecorder / captureStream.");
    return;
  }

  isExporting = true;
  pauseSyncedPlayback();
  setLoadingState(false);
  exportBtn.disabled = true;
  exportBtn.textContent = "جاري تصدير الفيديو...";
  setStatus("جاري تصدير الفيلم بصيغة .webm، لا تغلق الصفحة...");

  const wasCaptions = engine.renderCaptionsToCanvas;
  engine.renderCaptionsToCanvas = showCaptions;

  const videoStream = canvas.captureStream(30);
  let exportStream = videoStream;
  let audioCtx = null;
  let audioSource = null;

  // Mux original uploaded audio directly into the recorded WebM stream if present
  if (hasAudioTrack && currentAudioArrayBuffer) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        audioCtx = new AudioCtx();
        const decoded = await audioCtx.decodeAudioData(currentAudioArrayBuffer.slice(0));
        const dest = audioCtx.createMediaStreamDestination();
        audioSource = audioCtx.createBufferSource();
        audioSource.buffer = decoded;
        audioSource.connect(dest);
        const audioTrack = dest.stream.getAudioTracks()[0];
        if (audioTrack) {
          exportStream = new MediaStream([...videoStream.getVideoTracks(), audioTrack]);
        }
      }
    } catch {
      // Fallback cleanly to video-only stream if browser refuses audio decode
    }
  }

  const mimeCandidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm"
  ];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "video/webm";
  const recorder = new MediaRecorder(exportStream, { mimeType });
  const chunks = [];

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  try {
    const donePromise = new Promise((resolve, reject) => {
      recorder.onstop = () => resolve();
      recorder.onerror = (ev) => reject(ev.error || new Error("فشل تسجيل الفيديو."));
    });

    recorder.start(250);
    if (audioSource && audioCtx) {
      await audioCtx.resume().catch(() => {});
      audioSource.start(0);
    }

    const fps = 30;
    const step = 1 / fps;
    const total = engine.duration;
    let t = 0;

    while (t <= total && !isDestroyed) {
      engine.seek(t);
      await new Promise((r) => setTimeout(r, 1000 / fps));
      t += step;
    }

    if (audioSource) {
      try {
        audioSource.stop();
      } catch {}
    }
    recorder.stop();
    await donePromise;

    const blob = new Blob(chunks, { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "khatt-w-noor-film.webm";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    setStatus(
      hasAudioTrack && audioSource
        ? "تم تصدير الفيلم مع الصوت الأصلي بصيغة .webm بنجاح."
        : "تم تصدير الفيلم بصيغة .webm بنجاح."
    );
  } catch (err) {
    errorSystem.error("تصدير الفيديو", err);
  } finally {
    if (audioCtx) audioCtx.close().catch(() => {});
    engine.renderCaptionsToCanvas = wasCaptions;
    isExporting = false;
    exportBtn.disabled = false;
    exportBtn.textContent = "تصدير فيديو (.webm)";
    setLoadingState(false);
    engine.seek(0);
  }
}

function exportProductionPlanJson() {
  if (!currentPlan) {
    setStatus("لا توجد خطة إنتاج لتصديرها بعد.");
    return;
  }
  const blob = new Blob([JSON.stringify(currentPlan, null, 2)], {
    type: "application/json;charset=utf-8"
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "khatt-w-noor-production-plan.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  setStatus("تم تصدير خطة الإنتاج الكاملة بصيغة JSON.");
}

function switchTab(tabKey) {
  tabButtons.forEach((btn) => {
    const active = btn.dataset.tab === tabKey;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", active ? "true" : "false");
  });
  Object.entries(tabPanels).forEach(([key, panel]) => {
    if (!panel) return;
    const active = key === tabKey;
    panel.hidden = !active;
    panel.classList.toggle("active", active);
  });
}

function initApp() {
  if (!canvas) {
    errorSystem.fatal("التهيئة", "عنصر #stageCanvas غير موجود في الصفحة.");
    return;
  }

  populateSelectOptions();
  applyAspectRatio();

  if (scriptEditor && !scriptEditor.value.trim()) {
    scriptEditor.value = ACCEPTANCE_STORY_TEXT;
  }

  engine = new CinemaEngine({
    canvas,
    buildNarrativeBeats,
    onBeatChange: (beat, index) => updateBeatUI(beat, index),
    onProgress: (data) => updateProgressUI(data),
    onError: (err) => errorSystem.error("محرك المشاهد", err)
  });

  if (engine.stage?.setRenderMode) {
    engine.stage.setRenderMode(currentRenderMode);
  }
  if (engine.stage?.setSoundEnabled) {
    engine.stage.setSoundEnabled(soundEnabled);
  }
  if (engine.stage?.setQuality) {
    engine.stage.setQuality(currentQuality);
  }

  const compatibility = validatePoseCompatibility();
  const incompatible = compatibility.filter((item) => !item.compatible);
  if (incompatible.length) {
    errorSystem.warn(`وضعيات غير متوافقة: ${incompatible.map((i) => i.pose).join(", ")}`, "التوافق");
  }

  tplButtons.forEach(({ el: btn, template }) => {
    btn?.classList.toggle("active", template === currentTemplate);
  });

  refreshAiHealthBadge();
  runStoryProduction({ mode: "local", autoPlay: false });
}

// === Event Listeners ===
tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    switchTab(btn.dataset.tab);
    if (btn.dataset.tab === "world") {
      renderWorldObjectsPanel();
    } else if (btn.dataset.tab === "spatial") {
      renderSpatialMapPanel();
    }
  });
});

aspectSelect?.addEventListener("change", applyAspectRatio);

renderModeSelect?.addEventListener("change", () => {
  currentRenderMode = renderModeSelect.value || "2d";
  engine?.setRenderMode?.(currentRenderMode);
  renderWorldObjectsPanel();
  const labelMap = {
    "2d": "أسلوب 2D المرسوم",
    "2.5d": "أسلوب 2.5D بارالاكس",
    "3d": "أسلوب 3D الثلاثي الأبعاد"
  };
  setStatus(`تم التحويل إلى: ${labelMap[currentRenderMode] || currentRenderMode}`);
});

qualitySelect?.addEventListener("change", () => {
  currentQuality = qualitySelect.value || "medium";
  engine?.stage?.setQuality?.(currentQuality);
  if (engine?.beats?.length) {
    engine.renderAt(engine.elapsed || 0);
  }
  setStatus(`تم تغيير جودة التصيير الثلاثي الأبعاد إلى: ${currentQuality}`);
});

styleSelect?.addEventListener("change", () => {
  currentStyle = styleSelect.value || "auto";
  if ((scriptEditor?.value || "").trim()) {
    runStoryProduction({ mode: "local", autoPlay: false });
  }
});

dressSelect?.addEventListener("change", () => {
  currentDress = dressSelect.value || "auto";
  if (currentPlan) recompileEditedPlan(Math.max(0, engine?.currentIndex || 0));
});

genderSelect?.addEventListener("change", () => {
  currentGender = genderSelect.value || "auto";
  if (currentPlan) recompileEditedPlan(Math.max(0, engine?.currentIndex || 0));
});

sfxModeSelect?.addEventListener("change", () => {
  soundEnabled = sfxModeSelect.value !== "off";
  engine?.stage?.setSoundEnabled?.(soundEnabled);
  setStatus(soundEnabled ? "تم تفعيل المؤثرات الصوتية." : "تم إيقاف المؤثرات الصوتية.");
});

applyScriptBtn?.addEventListener("click", () => runStoryProduction({ mode: "auto", autoPlay: false }));
analyzeAiBtn?.addEventListener("click", () => runStoryProduction({ mode: "gemini", autoPlay: false }));

loadSandCityBtn?.addEventListener("click", () => {
  if (scriptEditor) scriptEditor.value = ACCEPTANCE_STORY_TEXT;
  currentTemplate = "history";
  currentStyle = "auto";
  if (styleSelect) styleSelect.value = "auto";
  setPipelineStatus(`تم تحميل قصة الاختبار: «${ACCEPTANCE_STORY_TITLE}»`);
  runStoryProduction({ mode: "local", autoPlay: false });
});

loadFullFilmBtn?.addEventListener("click", () => {
  if (scriptEditor) scriptEditor.value = FULL_FILM_PRESET_TEXT;
  currentTemplate = "history";
  currentStyle = "auto";
  if (styleSelect) styleSelect.value = "auto";
  setPipelineStatus(`تم تحميل فيلم الاختبار المتكامل: «${FULL_FILM_PRESET_TITLE}»`);
  runStoryProduction({ mode: "local", autoPlay: false });
});

loadRoomTestBtn?.addEventListener("click", () => {
  if (scriptEditor) scriptEditor.value = ROOM_CLOCK_TEST_TEXT;
  currentTemplate = "daily";
  currentStyle = "auto";
  currentRenderMode = "2d";
  if (styleSelect) styleSelect.value = "auto";
  if (renderModeSelect) renderModeSelect.value = "2d";
  engine?.setRenderMode?.("2d");
  setPipelineStatus(`تم تحميل قصة اختبار التمثيل المادي: «${ROOM_CLOCK_TEST_TITLE}»`);
  runStoryProduction({ mode: "local", autoPlay: false });
});

loadStreetTestBtn?.addEventListener("click", () => {
  if (scriptEditor) scriptEditor.value = STREET_RAIN_TEST_TEXT;
  currentTemplate = "daily";
  currentStyle = "auto";
  currentRenderMode = "2d";
  if (styleSelect) styleSelect.value = "auto";
  if (renderModeSelect) renderModeSelect.value = "2d";
  engine?.setRenderMode?.("2d");
  setPipelineStatus(`تم تحميل قصة اختبار الشارع والمطر: «${STREET_RAIN_TEST_TITLE}»`);
  runStoryProduction({ mode: "local", autoPlay: false });
});

loadComparisonTestBtn?.addEventListener("click", () => {
  if (scriptEditor) scriptEditor.value = COMPARISON_TWO_SCENE_TEXT;
  currentTemplate = "daily";
  currentStyle = "auto";
  currentRenderMode = "2d";
  if (styleSelect) styleSelect.value = "auto";
  if (renderModeSelect) renderModeSelect.value = "2d";
  engine?.setRenderMode?.("2d");
  setPipelineStatus(`تم تحميل اختبار المقارنة البصرية: «${COMPARISON_TWO_SCENE_TITLE}»`);
  runStoryProduction({ mode: "local", autoPlay: false });
});

loadPresetBtn?.addEventListener("click", () => {
  if (scriptEditor) {
    scriptEditor.value = SCRIPT_PRESETS[currentTemplate] || ACCEPTANCE_STORY_TEXT;
  }
  runStoryProduction({ mode: "local", autoPlay: false });
});

addBeatBtn?.addEventListener("click", () => {
  if (!currentPlan || !currentPlan.scenes.length) {
    runStoryProduction({ mode: "local", autoPlay: false });
    return;
  }
  const last = currentPlan.scenes[currentPlan.scenes.length - 1];
  const nextIdx = currentPlan.scenes.length;
  const hero = currentPlan.characters?.[0] || {
    id: "hero",
    name: "البطل",
    dress: "arab_classical_male",
    archetype: "ibn_battuta"
  };

  currentPlan.scenes.push({
    ...structuredClone(last),
    sceneId: `scene_${String(nextIdx + 1).padStart(2, "0")}`,
    title: `مشهد إضافي ${nextIdx + 1}`,
    narrationText: "يتابع المسير بثبات نحو الأفق الجديد.",
    dramaticGoal: "تأكيد استمرار الرحلة",
    duration: 3.0,
    transitionToNext: "fade",
    characterStates: [
      {
        characterId: hero.id,
        name: hero.name,
        dress: hero.dress,
        archetype: hero.archetype,
        emotionalState: "عزم",
        pose: "active_walk",
        facialExpression: "determined",
        action: "يتابع التقدم",
        gazeTarget: "horizon",
        blocking: "center",
        heldProps: last.importantProps?.slice(0, 1) || []
      }
    ]
  });

  recompileEditedPlan(nextIdx);
  setPipelineStatus(`تمت إضافة المشهد ${nextIdx + 1} وإعادة فحص الاستمرارية.`);
});

tplButtons.forEach(({ el: btn, template, style }) => {
  btn?.addEventListener("click", () => {
    currentTemplate = template;
    currentStyle = style;
    if (styleSelect) styleSelect.value = style;
    tplButtons.forEach(({ el: b }) => b?.classList.remove("active"));
    btn.classList.add("active");
    if (scriptEditor && !scriptEditor.value.trim()) {
      scriptEditor.value = SCRIPT_PRESETS[template] || ACCEPTANCE_STORY_TEXT;
    }
    runStoryProduction({ mode: "local", autoPlay: false });
  });
});

audioFileInput?.addEventListener("change", async () => {
  const file = audioFileInput.files?.[0];
  if (!file || !audioEl) return;

  const check = validateAudioFile(file);
  if (!check.valid) {
    errorSystem.error("ملف الصوت", check.message);
    return;
  }

  if (lastAudioUrl) URL.revokeObjectURL(lastAudioUrl);
  lastAudioUrl = URL.createObjectURL(file);
  audioEl.src = lastAudioUrl;
  hasAudioTrack = true;

  if (audioStatus) {
    audioStatus.textContent = `جاري تحليل الموجة الصوتية: ${file.name}...`;
  }

  try {
    const buffer = await file.arrayBuffer();
    currentAudioArrayBuffer = buffer;
    currentAudioBase64 = arrayBufferToBase64(buffer);
    const { durationSec, segments } = await analyzeAudioTrackAcoustics(buffer);
    currentAudioMeta = {
      name: file.name,
      mimeType: check.mimeType,
      durationSec
    };
    currentAcousticSegments = segments;
    currentTranscriptSegments = bindTranscriptToAcousticSegments("", segments, durationSec);
    renderAudioTranscriptPanel();

    if (audioStatus) {
      audioStatus.textContent = `تم تحميل ${file.name} (${durationSec.toFixed(1)}s • ${segments.length} فترات صوتية)`;
    }
    setStatus("تم تحليل الفترات الصوتية. اضغط «تحويل الصوت إلى فيلم» أو أدخل النص في الجدول.");
  } catch (err) {
    errorSystem.warn(`تعذر تحليل الموجة محليًا (${err.message || ""})؛ تم ربط الملف للتشغيل.`, "الصوت");
    if (audioStatus) {
      audioStatus.textContent = `تم تحميل: ${file.name}`;
    }
  }
});

analyzeAudioBtn?.addEventListener("click", () => {
  runAudioToFilm({ mode: aiAvailable ? "gemini" : "auto" });
});

dictateAudioBtn?.addEventListener("click", () => {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    setStatus("المتصفح الحالي لا يدعم الإملاء المباشر (Web Speech API)؛ يمكنك كتابة/تعديل المقاطع أو استخدام Gemini عند توفر المفتاح.");
    return;
  }
  if (speechRecognizer) {
    speechRecognizer.stop();
    speechRecognizer = null;
    dictateAudioBtn.textContent = "إملاء صوتي";
    return;
  }
  speechRecognizer = new SpeechRec();
  speechRecognizer.lang = "ar-SA";
  speechRecognizer.continuous = true;
  speechRecognizer.interimResults = false;
  dictateAudioBtn.textContent = "إيقاف الإملاء";
  setStatus("تحدث الآن بالعربية لإدراج النص في القصة والمقاطع...");

  speechRecognizer.onresult = (ev) => {
    const text = Array.from(ev.results)
      .slice(ev.resultIndex)
      .map((r) => r[0]?.transcript || "")
      .join(" ")
      .trim();
    if (!text) return;
    if (scriptEditor) {
      scriptEditor.value = scriptEditor.value.trim() ? `${scriptEditor.value.trim()}\n${text}` : text;
    }
    if (currentAcousticSegments.length) {
      currentTranscriptSegments = bindTranscriptToAcousticSegments(
        scriptEditor?.value || text,
        currentAcousticSegments,
        currentAudioMeta?.durationSec || 0
      );
      renderAudioTranscriptPanel();
    }
  };
  speechRecognizer.onerror = () => {
    dictateAudioBtn.textContent = "إملاء صوتي";
    speechRecognizer = null;
  };
  speechRecognizer.onend = () => {
    dictateAudioBtn.textContent = "إملاء صوتي";
    speechRecognizer = null;
  };
  speechRecognizer.start();
});

tapCueBtn?.addEventListener("click", () => {
  if (!engine || !currentPlan || !currentPlan.scenes.length) return;
  const currentTime = hasAudioTrack && audioEl && !audioEl.paused ? audioEl.currentTime : engine.elapsed;
  const activeIdx = Math.max(0, engine.currentIndex);
  const targetScene = currentPlan.scenes[activeIdx];
  if (!targetScene) return;

  const beatStart = Number(engine.beats[activeIdx]?.t || 0);
  const stamped = Math.max(1.2, Number((currentTime - beatStart).toFixed(2)));
  targetScene.duration = stamped;
  tapStartElapsed = currentTime;
  recompileEditedPlan(Math.min(currentPlan.scenes.length - 1, activeIdx + 1));
  setStatus(`تم تسجيل مدة المشهد ${activeIdx + 1}: ${stamped.toFixed(1)}s`);
});

resetCuesBtn?.addEventListener("click", () => {
  if (!currentPlan) return;
  currentPlan.scenes.forEach((sc) => {
    const words = String(sc.narrationText || "").trim().split(/\s+/).filter(Boolean).length;
    sc.duration = Number(Math.max(2.6, Math.min(6.0, words * 0.34 + 1.4)).toFixed(2));
  });
  recompileEditedPlan(0);
  setStatus("تمت إعادة التوقيت التلقائي لجميع المشاهد.");
});

timelineScrubber?.addEventListener("pointerdown", () => {
  isScrubbing = true;
});
timelineScrubber?.addEventListener("input", () => {
  if (!engine || !engine.beats.length) return;
  const target = Number(timelineScrubber.value) || 0;
  engine.seek(target);
  if (hasAudioTrack && audioEl) {
    audioEl.currentTime = target;
  }
});
timelineScrubber?.addEventListener("pointerup", () => {
  isScrubbing = false;
});
timelineScrubber?.addEventListener("change", () => {
  isScrubbing = false;
});

playBtn?.addEventListener("click", () => {
  if (!engine?.beats?.length) {
    runStoryProduction({ mode: "local", autoPlay: true });
    return;
  }
  startSyncedPlayback();
});
pauseBtn?.addEventListener("click", pauseSyncedPlayback);
stopBtn?.addEventListener("click", stopSyncedPlayback);

captionToggleBtn?.addEventListener("click", () => {
  showCaptions = !showCaptions;
  captionToggleBtn.textContent = showCaptions ? "الترجمة: ظاهرة" : "الترجمة: مخفية";
  const active = engine?.getBeatAt(engine.elapsed || 0);
  const localTime = active ? Math.max(0, (engine?.elapsed || 0) - Number(active.beat.t || 0)) : 0;
  renderCaptions(active?.beat || null, localTime);
});

exportBtn?.addEventListener("click", exportFilmWebm);
exportJsonBtn?.addEventListener("click", exportProductionPlanJson);

window.addEventListener("beforeunload", () => {
  if (isDestroyed) return;
  isDestroyed = true;
  if (lastAudioUrl) URL.revokeObjectURL(lastAudioUrl);
  engine?.destroy();
  engine = null;
});

initApp();
