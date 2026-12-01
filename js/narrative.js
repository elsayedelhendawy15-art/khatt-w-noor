import { DRESS_OPTIONS } from "./data/wardrobe.js";
import {
  intelligenceCore,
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
  applyContinuityMemory,
  verifyAndRepairProductionPlan,
  compilePlanToBeats
} from "./core/cinematic-intelligence-core.js";
import { getObjectCatalogSummary } from "./data/universal-objects.js";

export {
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
  applyContinuityMemory,
  verifyAndRepairProductionPlan,
  compilePlanToBeats
};

export const normalizeArabicText = (str = "") =>
  String(str ?? "")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[ؤئ]/g, "ء")
    .replace(/\s+/g, " ")
    .trim();

let lastProductionPlan = null;

export function getLastStorySummary() {
  if (!lastProductionPlan) return null;
  return {
    title: lastProductionPlan.meta?.title,
    genre: lastProductionPlan.meta?.genre,
    engineSource: lastProductionPlan.meta?.engineSource,
    totalBeats: lastProductionPlan.scenes?.length || 0,
    charactersCount: lastProductionPlan.characters?.length || 0,
    validationScore: lastProductionPlan.validationReport?.score ?? 100
  };
}

export function getLastProductionPlan() {
  return lastProductionPlan;
}

export async function checkAiDirectorHealth() {
  try {
    const res = await fetch("/api/director/health");
    if (!res.ok) return { ok: false, aiAvailable: false };
    return await res.json();
  } catch {
    return { ok: false, aiAvailable: false };
  }
}

export async function analyzeStoryPipeline(rawText, options = {}) {
  const {
    mode = "auto", // "auto" | "gemini" | "local"
    style = options.template || "auto",
    onStage = null
  } = options;

  const notify = (stage, label) => {
    if (typeof onStage === "function") {
      onStage({ stage, label });
    }
  };

  notify("understanding", "1/5 فهم النص والسياق واستخراج الشخصيات...");

  if (mode === "gemini" || mode === "auto") {
    let aiAvailable = mode === "gemini";
    if (mode === "auto") {
      const health = await checkAiDirectorHealth();
      aiAvailable = Boolean(health?.aiAvailable);
    }

    if (aiAvailable) {
      notify("ai_planning", "2/5 استدعاء نموذج Gemini لتحليل الدراما وتخطيط المشاهد...");
      const response = await fetch("/api/director/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ story: rawText, style })
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload?.ok || !payload?.plan) {
        const err = new Error(payload?.message || "فشل تحليل القصة عبر Gemini API.");
        err.code = payload?.code || "GEMINI_ERROR";
        err.status = response.status;
        throw err;
      }

      notify("continuity_verify", "4/5 تطبيق الاستمرارية ومراجعة الجودة وبناء الجدول الزمني...");
      const hydrated = intelligenceCore.hydrateExternalAiPlan(payload.plan, rawText, {
        ...options,
        style,
        model: payload.model
      });
      lastProductionPlan = hydrated;
      notify("ready", "5/5 اكتمل المخطط السينمائي بنجاح.");
      return hydrated;
    }
  }

  notify("dramatic_map", "2/5 بناء الخريطة الدرامية والشخصيات...");
  notify("directing", "3/5 اتخاذ القرارات الإخراجية وتصميم اللقطات...");
  const plan = intelligenceCore.buildLocalProductionPlan(rawText, {
    ...options,
    style
  });
  notify("continuity_verify", "4/5 فحص الاستمرارية والتحقق الذاتي...");
  lastProductionPlan = plan;
  notify("ready", "5/5 اكتمل المخطط السينمائي المحلي بنجاح.");
  return plan;
}

export async function regenerateSceneInPlan(plan, sceneIndex, rawText, options = {}) {
  if (!plan || !Array.isArray(plan.scenes) || !plan.scenes[sceneIndex]) {
    throw new Error("المشهد المطلوب إعادة توليده غير موجود.");
  }

  const targetScene = plan.scenes[sceneIndex];
  const style = options.style || plan.meta?.style || "auto";

  if (options.useGemini) {
    const surrounding = [
      plan.scenes[sceneIndex - 1] || null,
      plan.scenes[sceneIndex + 1] || null
    ].filter(Boolean);

    const response = await fetch("/api/director/regenerate-scene", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        story: rawText,
        scene: targetScene,
        sceneIndex,
        characters: plan.characters,
        surroundingScenes: surrounding,
        style
      })
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload?.ok || !payload?.scene) {
      throw new Error(payload?.message || "فشل إعادة توليد المشهد عبر Gemini API.");
    }

    const nextScenes = plan.scenes.map((sc, idx) =>
      idx === sceneIndex ? { ...sc, ...payload.scene, sceneId: sc.sceneId } : sc
    );
    const { scenes: continuous, continuityMemory } = applyContinuityMemory(nextScenes, plan.characters);
    const { plan: verified, validationReport } = verifyAndRepairProductionPlan({
      ...plan,
      scenes: continuous,
      continuityMemory
    });
    const beats = compilePlanToBeats(verified, options);
    lastProductionPlan = {
      ...verified,
      validationReport,
      timeline: {
        totalDuration: Number(beats.reduce((s, b) => s + b.d, 0).toFixed(3)),
        sceneCount: beats.length
      },
      beats
    };
    return lastProductionPlan;
  }

  // Local re-direction cycling camera/angle/lighting creatively while preserving story truth
  const shotRotation = ["wide_shot", "medium_shot", "close_up", "over_the_shoulder", "low_angle"];
  const camRotation = ["dolly_in", "pan_right", "dolly_out", "pan_left", "tracking_shot"];
  const nextShot = shotRotation[(shotRotation.indexOf(targetScene.shotType) + 1) % shotRotation.length];
  const nextCam = camRotation[(camRotation.indexOf(targetScene.cameraMovement) + 1) % camRotation.length];

  const nextScenes = plan.scenes.map((sc, idx) =>
    idx === sceneIndex
      ? {
          ...sc,
          shotType: nextShot,
          cameraMovement: nextCam,
          cameraAngle: nextShot === "low_angle" ? "low_angle" : "eye_level"
        }
      : sc
  );

  const { scenes: continuous, continuityMemory } = applyContinuityMemory(nextScenes, plan.characters);
  const { plan: verified, validationReport } = verifyAndRepairProductionPlan({
    ...plan,
    scenes: continuous,
    continuityMemory
  });
  const beats = compilePlanToBeats(verified, options);
  lastProductionPlan = {
    ...verified,
    validationReport,
    timeline: {
      totalDuration: Number(beats.reduce((s, b) => s + b.d, 0).toFixed(3)),
      sceneCount: beats.length
    },
    beats
  };
  return lastProductionPlan;
}

export async function buildNarrativeBeats(rawText, options = {}) {
  const plan = await analyzeStoryPipeline(rawText, {
    mode: options.mode || "local",
    style: options.style || options.template || "auto",
    dress: options.dress,
    gender: options.gender,
    onStage: options.onStage
  });
  return {
    plan,
    beats: plan.beats,
    beatsMeta: plan.beats,
    summary: getLastStorySummary()
  };
}

export async function analyzeAudioToFilmPipeline(options = {}) {
  const {
    audioBase64 = "",
    mimeType = "audio/mpeg",
    fileName = "audio",
    durationSec = 0,
    acousticSegments = [],
    transcriptSegments = [],
    manualTranscript = "",
    style = "auto",
    mode = "auto",
    dress = "auto",
    gender = "auto",
    onStage = null
  } = options;

  const notify = (stage, label) => {
    if (typeof onStage === "function") onStage({ stage, label });
  };

  if (mode === "gemini" || mode === "auto") {
    const health = mode === "auto" ? await checkAiDirectorHealth() : { aiAvailable: true };
    if (health?.aiAvailable && audioBase64) {
      notify("stt", "1/4 تفريغ الصوت سحابيًا عبر Gemini واستخراج الطوابع الزمنية...");
      const res = await fetch("/api/director/audio-to-film", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ audioBase64, mimeType, fileName, durationSec, style })
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload?.ok || !payload?.plan) {
        const err = new Error(payload?.message || "تعذر التفريغ الصوتي السحابي.");
        err.code = payload?.code || "AUDIO_AI_ERROR";
        throw err;
      }
      const rawText = payload.transcript?.fullTranscript || manualTranscript || "";
      const hydrated = intelligenceCore.hydrateExternalAiPlan(payload.plan, rawText, {
        style,
        dress,
        gender,
        model: payload.model
      });
      lastProductionPlan = hydrated;
      notify("ready", "4/4 اكتمل تحويل الصوت إلى فيلم متزامن عبر Gemini.");
      return { plan: hydrated, transcript: payload.transcript };
    }
  }

  // Honest Local Audio-to-Film pipeline: uses real acoustic intervals + user-reviewed transcript (never fakes spoken words)
  notify("acoustic", "1/4 ربط المشاهد بالفترات الزمنية الحقيقية للصوت...");
  const effectiveSegs = Array.isArray(transcriptSegments) && transcriptSegments.length
    ? transcriptSegments
    : (Array.isArray(acousticSegments) ? acousticSegments : []);

  if (!effectiveSegs.length) {
    throw new Error("لا توجد مقاطع صوتية محللة بعد. ارفع ملفًا صوتيًا صالحًا أولًا.");
  }

  const linesForCore = effectiveSegs.map((seg, idx) =>
    seg.text && seg.text.trim()
      ? seg.text.trim()
      : `مقطع صوتي ${idx + 1} يحتاج لمراجعة النص`
  );
  const combinedScript = linesForCore.join("\n");
  const basePlan = intelligenceCore.buildLocalProductionPlan(combinedScript, {
    style,
    dress,
    gender
  });

  // Lock each scene directly to its exact audio window [startTime, endTime]
  const syncedScenes = effectiveSegs.map((seg, idx) => {
    const templateScene = basePlan.scenes[Math.min(idx, basePlan.scenes.length - 1)];
    const start = Number(seg.startTime || 0);
    const end = Number(seg.endTime ?? start + 2.5);
    const lockedDur = Number(Math.max(0.8, end - start).toFixed(2));
    const cloned = structuredClone(templateScene);
    const hasWrittenSpeech = Boolean(seg.text && seg.text.trim());
    cloned.sceneId = `scene_${String(idx + 1).padStart(2, "0")}`;
    cloned.narrationText = hasWrittenSpeech
      ? seg.text.trim()
      : seg.placeholderLabel || `مقطع صوتي ${idx + 1} (${start.toFixed(1)}s - ${end.toFixed(1)}s)`;
    cloned.duration = lockedDur;
    cloned.audioCue = {
      lockedTiming: true,
      startTime: Number(start.toFixed(2)),
      endTime: Number(end.toFixed(2)),
      speakerType: seg.speakerType || "narrator",
      speakerName: seg.speakerName || "",
      confidence: Number(seg.confidence ?? (hasWrittenSpeech ? 0.8 : 0)),
      needsReview: seg.needsReview !== undefined ? Boolean(seg.needsReview) : !hasWrittenSpeech,
      uncertainWords: Array.isArray(seg.uncertainWords) ? seg.uncertainWords : []
    };
    return cloned;
  });

  const { scenes: continuous, continuityMemory } = applyContinuityMemory(
    syncedScenes,
    basePlan.characters
  );
  const { plan: verified, validationReport } = verifyAndRepairProductionPlan({
    ...basePlan,
    meta: {
      ...basePlan.meta,
      title: `فيلم من صوت: ${fileName}`,
      engineSource: "local_audio_sync"
    },
    scenes: continuous,
    continuityMemory
  });

  const beats = compilePlanToBeats(verified, { dress, gender });
  const totalDuration = Number(beats.reduce((s, b) => s + b.d, 0).toFixed(3));
  const finalPlan = {
    ...verified,
    validationReport,
    timeline: {
      totalDuration,
      sceneCount: beats.length
    },
    beats
  };
  lastProductionPlan = finalPlan;
  notify("ready", "4/4 اكتملت مزامنة الفيلم مع التوقيت الأصلي للصوت.");

  return {
    plan: finalPlan,
    transcript: {
      language: "ar",
      fullTranscript: effectiveSegs.map((s) => s.text || s.placeholderLabel || "").join("\n"),
      overallConfidence: effectiveSegs.every((s) => !s.needsReview) ? 0.85 : 0.45,
      segments: effectiveSegs
    }
  };
}
