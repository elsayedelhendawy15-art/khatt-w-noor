import { POSES, POSE_SEQUENCE, CHARACTER_ARCHETYPES } from "./data/poses.js";
import {
  DRESS_OPTIONS,
  hasDress,
  resolveDressFromContext,
  detectGenderFromText
} from "./data/wardrobe.js";
import { detectPropsFromText } from "./data/props.js";

export { DRESS_OPTIONS };

const LIGHT_BGS = new Set(["cream", "peach", "sand"]);
const DARK_BGS = new Set(["navy", "night"]);

const VALID_LOCATIONS = new Set([
  "tent_interior",
  "camp_exterior",
  "battlefield",
  "desert",
  "mosque",
  "city"
]);

const DEFAULT_TEMPLATE = "history";

export const normalizeArabicText = (str = "") =>
  String(str ?? "")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[ؤئ]/g, "ء")
    .replace(/\s+/g, " ")
    .trim();

function cleanStoryText(text = "") {
  return normalizeArabicText(
    String(text ?? "").replace(/[*/{}]/g, " ")
  );
}

const CONTEXT_PROFILES = {
  military: {
    keywords:
      /حرب|معرك|جيش|سيف|درع|ترس|قوس|سهم|رمح|حصار|هجوم|كتيب|فارس|قتال|نصر|فتح|حصان|خيم|جنود|صفوف|ميدان|عدو|سلاح|خوذ|مبارز/,
    poses: [
      "commander_rally",
      "sword_salute",
      "shield_guard",
      "archer_aim",
      "war_charge",
      "siege_watch",
      "victory_raise",
      "sentinel_stand"
    ],
    cameras: ["punch_in", "pan_right", "dramatic_pull", "zoom_in", "pan_left"]
  },
  history: {
    keywords:
      /تاريخ|مسجد|قائد|نصر|صحراء|فجر|ماض|حضار|خليف|سلطان|مخطوط|رحل|قديم|تراث|حكاي|قص|مدين|فرعون|رومان|قبط/,
    poses: [
      "commander_rally",
      "scholar_scroll",
      "strategist_plan",
      "awakening_light",
      "sentinel_stand",
      "victory_raise"
    ],
    cameras: ["zoom_in", "pan_right", "dramatic_pull", "pan_left", "punch_in"]
  },
  reflection: {
    keywords:
      /تخيل|صحيت|سكون|صمت|مجمد|عمر|وقت|نور|امل|تامل|وع|روح|ذكر|حنين|خوف|سكين|هدوء|لحظ/,
    poses: [
      "deep_question",
      "frozen_time",
      "awakening_light",
      "message_note",
      "active_walk"
    ],
    cameras: ["dramatic_pull", "zoom_in", "pan_left", "pan_right"]
  },
  science: {
    keywords:
      /علم|عالم|مختبر|تجرب|نظري|فرضي|بحث|اكتشاف|مجر|ذر|معلوم|كتاب|مخطوط|اختراع|حساب|رياضيات|فيزياء|كيمياء|طب|هندس/,
    poses: [
      "scholar_scroll",
      "strategist_plan",
      "deep_question",
      "message_note"
    ],
    cameras: ["zoom_in", "pan_right", "dramatic_pull", "pan_left"]
  },
  art: {
    keywords:
      /فن|فنان|لوح|فرشاه|الوان|رسم|موسيق|لحن|مسرح|تمثال|ابداع|شعر|قصيد|كتاب|الهام/,
    poses: [
      "awakening_light",
      "message_note",
      "deep_question",
      "commander_rally"
    ],
    cameras: ["pan_right", "zoom_in", "dramatic_pull", "pan_left"]
  },
  daily: {
    keywords:
      /ميكروباص|محط|سواق|نايم|يضحك|موقف|يوم|زحم|ناس|طريق|قهو|بيت|شارع|عمل|اصدقاء|هاتف|حوار|غرف|خليج|مصر|اجنب|حديث/,
    poses: [
      "active_walk",
      "sentinel_stand",
      "deep_question",
      "message_note"
    ],
    cameras: ["pan_right", "zoom_in", "pan_left", "dramatic_pull"]
  },
  question: {
    keywords:
      /ليه|ازاي|كيف|لماذا|ماذا|هل|متي|اين|كم|سبب|اتجاه|مجهود|تساؤل|حير/,
    poses: [
      "deep_question",
      "frozen_time",
      "message_note",
      "active_walk"
    ],
    cameras: ["dramatic_pull", "zoom_in", "pan_left", "pan_right"]
  }
};

function countMatches(normText, regex) {
  if (!normText || !(regex instanceof RegExp)) return 0;
  const flags = regex.flags.replace(/g/g, "");
  return [...normText.matchAll(new RegExp(regex.source, `${flags}g`))].length;
}

export function detectStoryContext(fullText = "", fallbackTemplate = DEFAULT_TEMPLATE) {
  const norm = cleanStoryText(fullText);
  if (!norm) return CONTEXT_PROFILES[fallbackTemplate] ? fallbackTemplate : DEFAULT_TEMPLATE;

  const scores = {};
  for (const [ctx, cfg] of Object.entries(CONTEXT_PROFILES)) {
    scores[ctx] = countMatches(norm, cfg.keywords);
  }
  if (CONTEXT_PROFILES[fallbackTemplate]) {
    scores[fallbackTemplate] += 1.0;
  }

  let best = fallbackTemplate;
  let maxScore = -Infinity;
  for (const [ctx, score] of Object.entries(scores)) {
    if (score > maxScore) {
      maxScore = score;
      best = ctx;
    }
  }
  return best;
}

function hasPose(poseId) {
  return Boolean(poseId && POSES?.[poseId]);
}

function getValidArchetype(id) {
  return Boolean(
    id &&
      Array.isArray(CHARACTER_ARCHETYPES) &&
      CHARACTER_ARCHETYPES.some((item) => item.id === id)
  );
}

function getWordCount(text) {
  return String(text || "")
    .replace(/[*/{}]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function isExplicitDressChange(normText) {
  return (
    /(ارتد|يرتدي|لبس|تدرع|خلع|يخلع|بدل|يبدل).*(درع|ثياب|ملابس|زي|جلابي|عباي|توجا|نمس|بدل|معطف)/.test(
      normText
    ) || /(خلع|نزع).*(الدرع|الثياب|الملابس|الزي)/.test(normText)
  );
}

function expandSentenceIntoCinemaShots(rawLine, normLine) {
  const cleanLine = String(rawLine || "").trim();
  const shots = [];

  const hasWakeInTent =
    /(استيقظ|صحا|نهض|قام|فتح عينيه).*(نوم|خيم|فراش|عين|ليل)/.test(normLine);
  const hasSoldiersPrep =
    /(جنود|جيش|كتيب|صفوف).*(يستعد|استعد|يتاهب|اسلح|سلاح)/.test(normLine);
  const hasMountHorse =
    /(امتط|ركب|اعتل).*(حصان|فرس|جواد|صهوه)/.test(normLine);
  const hasChargeBattle =
    /(انطلق|اندفع|توجه|سار|نحو).*(ساح القتال|معرك|ميدان|قتال|عدو)/.test(normLine);

  const count = [hasWakeInTent, hasSoldiersPrep, hasMountHorse, hasChargeBattle].filter(
    Boolean
  ).length;

  if (count >= 2) {
    if (hasWakeInTent) {
      shots.push({
        text: "يستيقظ داخل *الخيمة* مع أول خيط ضوء",
        actionBeat: "wake_in_tent",
        shotType: "medium_close",
        locationType: "tent_interior",
        interiorMode: true,
        hasHorse: false,
        castRoles: ["leader"],
        poseHint: "wake_surprise",
        cameraHint: "zoom_in",
        bgHint: "sand"
      });
      shots.push({
        text: "ينهض ويتجه بخطوات ثابتة نحو *مدخل الخيمة*",
        actionBeat: "exit_tent",
        shotType: "medium_shot",
        locationType: "tent_interior",
        interiorMode: true,
        hasHorse: false,
        castRoles: ["leader"],
        poseHint: "active_walk",
        cameraHint: "pan_right",
        bgHint: "peach"
      });
    }
    if (hasSoldiersPrep) {
      shots.push({
        text: "تنتظم الصفوف في *المعسكر* متأهبة",
        actionBeat: "soldiers_prepare",
        shotType: "wide_establishing",
        locationType: "camp_exterior",
        interiorMode: false,
        hasHorse: false,
        castRoles: ["leader", "soldiers"],
        poseHint: "shield_guard",
        cameraHint: "pan_left",
        bgHint: "cream"
      });
    }
    if (hasMountHorse) {
      shots.push({
        text: "يعتلي صهوة *الحصان* ممسكًا بالزمام",
        actionBeat: "mount_horse",
        shotType: "medium_shot",
        locationType: "camp_exterior",
        interiorMode: false,
        hasHorse: true,
        castRoles: ["leader", "horse"],
        poseHint: "commander_rally",
        cameraHint: "punch_in",
        bgHint: "peach"
      });
    }
    if (hasChargeBattle) {
      shots.push({
        text: "ينطلق نحو *ساحة المعركة* والغبار يثور",
        actionBeat: "horse_charge",
        shotType: "tracking_follow",
        locationType: "battlefield",
        interiorMode: false,
        hasHorse: true,
        castRoles: ["leader", "horse", "soldiers"],
        poseHint: "war_charge",
        cameraHint: "pan_right",
        bgHint: "sand"
      });
      shots.push({
        text: "مشهد واسع في *ساحة القتال* ولحظة الحسم",
        actionBeat: "battlefield_wide",
        shotType: "dramatic_wide",
        locationType: "battlefield",
        interiorMode: false,
        hasHorse: true,
        castRoles: ["leader", "horse", "soldiers"],
        poseHint: "victory_raise",
        cameraHint: "dramatic_pull",
        bgHint: "cream"
      });
    }
    if (shots.length) return shots;
  }

  return [
    {
      text: cleanLine,
      actionBeat: null,
      shotType: null,
      locationType: null,
      interiorMode: /(داخل خيم|في غرف|في بيت)/.test(normLine),
      hasHorse: /(حصان|فرس|جواد|يمتط|يركب|صهوه)/.test(normLine),
      castRoles: /(جنود|جيش|صفوف|ناس|كتيب)/.test(normLine)
        ? ["leader", "soldiers"]
        : ["leader"],
      poseHint: null,
      cameraHint: null,
      bgHint: null
    }
  ];
}

export function splitStoryIntoUnits(rawText = "") {
  const lines = String(rawText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const units = [];
  for (const line of lines) {
    const norm = cleanStoryText(line);
    const expanded = expandSentenceIntoCinemaShots(line, norm);
    if (expanded.length > 1) {
      units.push(...expanded);
      continue;
    }

    const plainLen = line.replace(/[*/{}]/g, "").trim().length;
    if (plainLen <= 85) {
      units.push(expanded[0]);
      continue;
    }

    const parts = line
      .split(/(?<=[.؟!؛،])\s+|\s+(?:ثم|ولكن|لكن|فإذا|وحين|عندما|وبعدها)\s+/g)
      .map((p) => p.trim())
      .filter(Boolean);

    if (parts.length > 1) {
      for (const part of parts) {
        units.push(...expandSentenceIntoCinemaShots(part, cleanStoryText(part)));
      }
    } else {
      units.push(expanded[0]);
    }
  }
  return units;
}

function detectCharacterArchetype(normText, pose, storyContext, index, prevArchetype) {
  const rules = [
    [/صلاح الدين|القدس|حطين/, "salah_al_din"],
    [/خالد|سيف الله|اليرموك/, "khalid_bn_waleed"],
    [/طارق|الاندلس|المضيق/, "tariq_bn_ziyad"],
    [/قطز|عين جالوت/, "qutuz"],
    [/خوارزمي|عالم|كتاب|مخطوط|علم|حساب|تدوين/, "al_khwarizmi"],
    [/رحال|سفر|بحر|صحراء|طريق|مدين|ميكروباص/, "ibn_battuta"],
    [/فرعون|مصر|النيل|اهرام|معبد|قديم/, "pharaoh_sage"],
    [/رومان|قيصر|ساح|ميدان/, "roman_commander"],
    [/فارس|درع|سيف|خوذ|معرك|حرب/, "armored_knight"]
  ];

  for (const [rx, id] of rules) {
    if (rx.test(normText) && getValidArchetype(id)) return id;
  }

  const contextMap = {
    military: ["salah_al_din", "khalid_bn_waleed", "qutuz", "armored_knight"],
    history: ["salah_al_din", "tariq_bn_ziyad", "al_khwarizmi", "pharaoh_sage"],
    reflection: ["al_khwarizmi", "ibn_battuta", "modern_thinker"],
    science: ["al_khwarizmi", "pharaoh_sage", "modern_thinker"],
    art: ["modern_thinker", "ibn_battuta"],
    daily: ["modern_thinker", "ibn_battuta"],
    question: ["modern_thinker", "al_khwarizmi", "ibn_battuta"]
  };

  let pool = (contextMap[storyContext] || contextMap.history).filter(getValidArchetype);
  if (pose === "sword_salute" || pose === "war_charge") {
    pool = ["khalid_bn_waleed", "armored_knight", "qutuz", "salah_al_din"].filter(getValidArchetype);
  } else if (pose === "scholar_scroll" || pose === "strategist_plan") {
    pool = ["al_khwarizmi", "pharaoh_sage", "modern_thinker"].filter(getValidArchetype);
  }

  if (!pool.length) return prevArchetype || "modern_thinker";
  const nonRepeat = pool.filter((id) => id !== prevArchetype);
  const chosen = nonRepeat.length ? nonRepeat : pool;
  return chosen[index % chosen.length];
}

function scorePoseFromSentence(normText, scores, arcRole, index) {
  const rules = [
    [/قائد|يجمع|صفوف|حشد|خطب|يوجه|يناد|يمتط|حصان/, "commander_rally", 4.4],
    [/سيف|عزم|ثبات|قسم|مبارز|شجاع|مواجه/, "sword_salute", 4.3],
    [/ترس|درع|دفاع|صمود|حماي|ثبتوا|صد|يستعد|اسلح/, "shield_guard", 4.3],
    [/قوس|سهم|رام|تصويب|هدف|دق|رم/, "archer_aim", 4.3],
    [/هجوم|اندفاع|زحف|اقتحام|حرب|معرك|كتيب|جيش|ينطلق|ساح القتال/, "war_charge", 4.5],
    [/سور|برج|مراقب|ترقب|حصار|طلائع|افق|ينتظر/, "siege_watch", 4.0],
    [/نصر|فتح|راي|انتصار|عظيم|مجد|نجاح/, "victory_raise", 4.4],
    [/مخطوط|تاريخ|تدوين|علم|كتاب|حكم|سجل|تجرب|بحث|يقرا/, "scholar_scroll", 4.0],
    [/خط|خريط|مسار|استراتيجي|تدبير|حساب|نظري|يخطط/, "strategist_plan", 4.0],
    [/حارس|حراس|رمح|ثغر|يقظ|واقف|يراقب/, "sentinel_stand", 3.8],
    [/[؟?]|ليه|ازاي|كيف|لماذا|ماذا|هل|متي|اين|كم|تساؤل|حير/, "deep_question", 4.5],
    [/مجمد|مجمده|متوقف|سكون|صمت|توقف|ثبت|ساع|الوقت|وقت|زمن|لحظ/, "frozen_time", 3.8],
    [/صحيت|فجاه|مفاجا|تخيل|صوت|صرخ|ذهول|غريب|استيقظ|فتح عينيه/, "wake_surprise", 3.8],
    [/رسال|جواب|ورق|خطاب|مكتوب|وعد|سر|ذكر|كلم/, "message_note", 3.4],
    [/يمش|يجر|تجر|سار|رحل|طريق|ميكروباص|محط|ينزل|يتحرك|عبر|دخل|خرج/, "active_walk", 3.4],
    [/فجر|نور|امل|صحو|بداي|تبدأ|تتغير|حقيق|اشرق|يضيء/, "awakening_light", 3.5]
  ];

  for (const [rx, poseId, pts] of rules) {
    if (scores[poseId] !== undefined && rx.test(normText)) {
      scores[poseId] += pts;
    }
  }

  if (arcRole === "inquiry" && scores.deep_question !== undefined) {
    scores.deep_question += 1.1;
  } else if (arcRole === "resolution" && scores.awakening_light !== undefined) {
    scores.awakening_light += 0.9;
  } else if (index === 0 && scores.active_walk !== undefined) {
    scores.active_walk += 0.5;
  }
}

function analyzeBeatContext(normText, index, total, prevState, storyContext, unitMeta) {
  const scores = {};
  for (const key of POSE_SEQUENCE) {
    scores[key] = 0;
  }

  const progressRatio = total <= 1 ? 0 : index / (total - 1);
  const hasNoLightOrDarkness =
    /(لا يوجد نور|بلا نور|مفيش نور|ظلام|مظلم|عتم|ليل|مطف)/.test(normText);
  const hasQuestion = /[؟?]|ليه|ازاي|كيف|لماذا|ماذا|هل|متي|اين|كم/.test(normText);
  const hasClimaxOrLight =
    !hasNoLightOrDarkness &&
    /نصر|فجر|نور|امل|صحو|بداي|تبدأ|تتغير|حقيق|النهاي|اخير|انتصر|اشرق/.test(normText);

  const arcRole =
    index === 0
      ? "setup"
      : hasQuestion
      ? "inquiry"
      : progressRatio >= 0.82 || hasClimaxOrLight
      ? "resolution"
      : hasNoLightOrDarkness || /هجوم|اندفاع|معرك|حرب|ينطلق/.test(normText)
      ? "turning_point"
      : "progression";

  if (unitMeta?.poseHint && hasPose(unitMeta.poseHint)) {
    scores[unitMeta.poseHint] += 5.2;
  }

  scorePoseFromSentence(normText, scores, arcRole, index);

  const profilePoses = (CONTEXT_PROFILES[storyContext]?.poses || CONTEXT_PROFILES.history.poses).filter(
    hasPose
  );
  const pool = profilePoses.length ? profilePoses : POSE_SEQUENCE.filter(hasPose);

  if (!unitMeta?.poseHint && prevState?.pose && scores[prevState.pose] !== undefined) {
    scores[prevState.pose] -= 2.2;
  }

  for (let i = 0; i < pool.length; i++) {
    const pId = pool[i];
    if (pId !== prevState?.pose) {
      scores[pId] += ((i + index) % 3) * 0.25;
    }
  }

  let bestPose = pool[index % pool.length] || "active_walk";
  let bestScore = -Infinity;

  for (const poseId of POSE_SEQUENCE) {
    if (!hasPose(poseId)) continue;
    const sc = scores[poseId] ?? 0;
    if (sc > bestScore) {
      bestScore = sc;
      bestPose = poseId;
    }
  }

  return {
    pose: bestPose,
    arcRole,
    hasNoLightOrDarkness
  };
}

function buildActionSequence(pose, actionBeat, hasHorse, locationType, duration) {
  const totalDur = Math.max(1.2, Number(duration) || 3);

  const presets = {
    wake_in_tent: [
      { type: "wake_up", target: "tent_bed", ratio: 0.38 },
      { type: "turn_head", target: "tent_entrance", ratio: 0.26 },
      { type: "stand_up", target: "tent_floor", ratio: 0.36 }
    ],
    exit_tent: [
      { type: "turn_head", target: "tent_entrance", ratio: 0.2 },
      { type: "walk", target: "tent_entrance", ratio: 0.58 },
      { type: "stop", target: "tent_entrance", ratio: 0.22 }
    ],
    soldiers_prepare: [
      { type: "form_ranks", target: "camp_ground", ratio: 0.42 },
      { type: "ready_weapons", target: "front_line", ratio: 0.58 }
    ],
    mount_horse: [
      { type: "mount", target: "saddle", ratio: 0.55 },
      { type: "gather_reins", target: "forward_horizon", ratio: 0.45 }
    ],
    horse_charge: [
      { type: "gallop", target: "battlefield_front", ratio: 0.68 },
      { type: "raise_weapon", target: "enemy_line", ratio: 0.32 }
    ],
    battlefield_wide: [
      { type: "engage_ranks", target: "battlefield_center", ratio: 0.6 },
      { type: "hold_ground", target: "battlefield_center", ratio: 0.4 }
    ]
  };

  let rawSteps = presets[actionBeat] || null;
  if (!rawSteps && hasHorse && pose === "war_charge") {
    rawSteps = presets.horse_charge;
  } else if (!rawSteps && pose === "active_walk") {
    rawSteps = [
      {
        type: "walk",
        target: locationType === "tent_interior" ? "tent_entrance" : "forward_path",
        ratio: 0.75
      },
      { type: "stop", target: "current_spot", ratio: 0.25 }
    ];
  } else if (!rawSteps) {
    rawSteps = [
      { type: pose || "active_walk", target: "stage_center", ratio: 0.7 },
      { type: "hold_focus", target: "stage_center", ratio: 0.3 }
    ];
  }

  return rawSteps.map((step) => ({
    type: step.type,
    target: step.target,
    duration: Number(Math.max(0.25, totalDur * step.ratio).toFixed(2))
  }));
}

function pickContextualBg(arcRole, pose, index, prevBg, hasNoLightOrDarkness, unitMeta) {
  if (unitMeta?.bgHint) return unitMeta.bgHint;
  if (hasNoLightOrDarkness) return index % 2 === 0 ? "night" : "navy";

  const roleMap = {
    setup: "peach",
    progression: "cream",
    turning_point: pose === "frozen_time" ? "sand" : "peach",
    inquiry: "navy",
    resolution: "cream"
  };

  let bg = roleMap[arcRole] || "cream";
  if (prevBg && bg === prevBg) {
    const altPool = LIGHT_BGS.has(bg) ? ["sand", "peach", "cream"] : ["navy", "night"];
    const next = altPool.find((c) => c !== prevBg);
    if (next) bg = next;
  }
  return bg;
}

function pickContextualCamera(storyContext, arcRole, pose, index, prevCam, unitMeta) {
  if (unitMeta?.cameraHint) return unitMeta.cameraHint;
  if (pose === "war_charge" || pose === "sword_salute") return "punch_in";
  if (pose === "siege_watch" || pose === "deep_question") return "dramatic_pull";

  const pool = CONTEXT_PROFILES[storyContext]?.cameras || [
    "zoom_in",
    "pan_right",
    "dramatic_pull",
    "pan_left"
  ];
  const candidates = pool.filter((c) => c !== prevCam);
  const chosenPool = candidates.length ? candidates : pool;
  return chosenPool[index % chosenPool.length];
}

function resolveShotType(unitMeta, context, normText, index, total) {
  if (unitMeta?.shotType) return unitMeta.shotType;
  if (index === 0 || /(ساح|معرك|جيش|صفوف|ميدان|افق)/.test(normText)) {
    return "wide_establishing";
  }
  if (context.pose === "deep_question" || /(وجه|عين|نظر|همس|تساؤل)/.test(normText)) {
    return "medium_close";
  }
  if (unitMeta?.hasHorse || context.pose === "war_charge" || context.pose === "active_walk") {
    return "tracking_follow";
  }
  if (index === total - 1) return "dramatic_wide";
  return index % 2 === 0 ? "medium_shot" : "medium_close";
}

function resolveLocationType(unitMeta, normText, storyContext) {
  if (unitMeta?.locationType && VALID_LOCATIONS.has(unitMeta.locationType)) {
    return unitMeta.locationType;
  }
  if (/(خيم|داخل خيم|فراش|سقف الخيم)/.test(normText)) return "tent_interior";
  if (/(ساح القتال|معرك|ميدان القتال|قتال|هجوم|سيوف)/.test(normText)) return "battlefield";
  if (/(معسكر|خيام|جنود|صفوف|استعداد)/.test(normText)) return "camp_exterior";
  if (/(مسجد|فجر|صلاه|مئذن|محراب)/.test(normText)) return "mosque";
  if (/(بيت|بيوت|مدين|شارع|غرف|ميكروباص|محط)/.test(normText)) return "city";
  return storyContext === "military" ? "camp_exterior" : "desert";
}

function resolveCameraShake(context, hasHorse) {
  if (context.pose === "war_charge" || hasHorse) return 3.8;
  if (context.pose === "sword_salute" || context.pose === "shield_guard") return 2.0;
  if (context.arcRole === "turning_point") return context.pose === "wake_surprise" ? 3.5 : 1.4;
  return 0;
}

function pickTransition(index, prevCreated, previousBeats, locationType, bg, arcRole, prevTransition) {
  if (index === 0) return "cut";
  const prevLoc = prevCreated?.locationType ?? previousBeats[index - 1]?.locationType ?? null;
  const prevBg = prevCreated?.bg ?? previousBeats[index - 1]?.bg ?? null;

  let candidate = "iris";
  if (prevLoc && locationType !== prevLoc) candidate = "wipe";
  else if (prevBg && DARK_BGS.has(bg) !== DARK_BGS.has(prevBg)) candidate = "wipe";
  else if (arcRole === "inquiry" || arcRole === "resolution") candidate = "fade";
  else candidate = index % 2 === 0 ? "iris" : "wipe";

  if (candidate === prevTransition && index > 1) {
    const cycle = ["wipe", "iris", "fade"];
    const alt = cycle.find((t) => t !== prevTransition);
    if (alt) return alt;
  }
  return candidate;
}

export class StoryIntelligence {
  constructor() {
    this.lastSummary = null;
  }

  analyzeStory(rawText, template = DEFAULT_TEMPLATE) {
    const units = splitStoryIntoUnits(rawText);
    const items = units.length
      ? units
      : [
          {
            text: "تبدأ الحكاية حين يتغير *المعنى*",
            actionBeat: null,
            shotType: null,
            locationType: null,
            interiorMode: false,
            hasHorse: false,
            castRoles: ["leader"],
            poseHint: null,
            cameraHint: null,
            bgHint: null
          }
        ];

    const fullPlain = items.map((u) => u.text).join(" ");
    const storyContext = detectStoryContext(fullPlain, template);
    const total = items.length;

    const beatsMeta = items.map((unit, index) => {
      const norm = cleanStoryText(unit.text);
      const progress = total <= 1 ? 0 : index / (total - 1);
      const isQuestion = /[؟?]|ليه|ازاي|كيف|لماذا|ماذا|هل|متي|اين|كم/.test(norm);
      const isDarkMood = /(لا يوجد نور|بلا نور|مفيش نور|ظلام|مظلم|عتم|ليل|مطف)/.test(norm);
      const isCrowd =
        (Array.isArray(unit.castRoles) && unit.castRoles.includes("soldiers")) ||
        /(صفوف|ناس|جيش|كتيب|معرك|جنود|جمع|الجميع)/.test(norm);

      const act =
        index === 0
          ? "opening"
          : progress >= 0.78
          ? "climax_resolution"
          : isQuestion || isDarkMood
          ? "conflict_question"
          : "rising_action";

      return {
        index,
        rawIndex: index,
        text: unit.text,
        norm,
        progress,
        act,
        isQuestion,
        isDarkMood,
        isCrowd,
        unitMeta: unit
      };
    });

    this.lastSummary = {
      storyContext,
      totalBeats: total,
      hasQuestions: beatsMeta.some((b) => b.isQuestion),
      hasDarkScenes: beatsMeta.some((b) => b.isDarkMood),
      hasHorseScenes: beatsMeta.some((b) => b.unitMeta?.hasHorse),
      hasInteriorScenes: beatsMeta.some((b) => b.unitMeta?.interiorMode),
      hasCrowdScenes: beatsMeta.some((b) => b.isCrowd)
    };

    return { storyContext, beatsMeta, summary: this.lastSummary };
  }
}

const storyIntelligence = new StoryIntelligence();

export function buildNarrativeBeats(rawText, options = {}) {
  const {
    reorderByArc = false,
    defaultDurationPerWord = 0.42,
    previousBeats = [],
    template = DEFAULT_TEMPLATE,
    gender = "auto",
    dress = "auto"
  } = options;

  const { storyContext, beatsMeta } = storyIntelligence.analyzeStory(rawText, template);

  const ordered = reorderByArc
    ? [...beatsMeta].sort((a, b) => {
        const rank = (item) => {
          if (item.isQuestion) return 2;
          if (item.act === "climax_resolution") return 3;
          return item.rawIndex === 0 ? 0 : 1;
        };
        return rank(a) - rank(b) || a.rawIndex - b.rawIndex;
      })
    : beatsMeta;

  const createdBeats = [];
  let curTime = 0;
  let prevState = null;
  let prevBg = null;
  let prevCam = null;
  let prevTransition = null;
  let prevArchetype = null;
  let stickyArchetype = null;
  let lockedDress = null;
  let prevLocation = null;

  for (let index = 0; index < ordered.length; index++) {
    const item = ordered[index];
    const prevBeat = previousBeats[index] || {};
    const prevCreated = createdBeats[index - 1] || null;
    const unitMeta = item.unitMeta || {};

    const context = analyzeBeatContext(
      item.norm,
      index,
      ordered.length,
      prevState,
      storyContext,
      unitMeta
    );

    const detectedArchetype = detectCharacterArchetype(
      item.norm,
      context.pose,
      storyContext,
      index,
      prevArchetype
    );

    if (!stickyArchetype && /قائد|القائد|فارس|رحال|عالم/.test(item.norm)) {
      stickyArchetype = detectedArchetype;
    }

    const savedArchetype = getValidArchetype(prevBeat.archetype) ? prevBeat.archetype : null;
    const archetype = savedArchetype || stickyArchetype || detectedArchetype;

    const explicitDressChange = isExplicitDressChange(item.norm);
    const resolvedGender = detectGenderFromText(item.norm, gender);
    const preferredDress =
      dress && dress !== "auto" && hasDress(dress)
        ? dress
        : prevBeat.dress &&
          prevBeat.dress !== "auto" &&
          hasDress(prevBeat.dress) &&
          prevBeat.text === item.text
        ? prevBeat.dress
        : "auto";

    const resolvedDress = resolveDressFromContext({
      normText: item.norm,
      pose: context.pose,
      archetype,
      storyContext,
      gender: resolvedGender,
      preferredDress,
      lockedDress,
      explicitDressChange,
      index
    });

    if (!lockedDress || explicitDressChange) {
      lockedDress = resolvedDress;
    }

    const bg =
      prevBeat.bg && prevBeat.bg !== "auto"
        ? prevBeat.bg
        : pickContextualBg(
            context.arcRole,
            context.pose,
            index,
            prevBg,
            context.hasNoLightOrDarkness || item.isDarkMood,
            unitMeta
          );

    const camera =
      prevBeat.camera && prevBeat.camera !== "auto"
        ? prevBeat.camera
        : pickContextualCamera(storyContext, context.arcRole, context.pose, index, prevCam, unitMeta);

    const shotType = resolveShotType(unitMeta, context, item.norm, index, ordered.length);
    const locationType = resolveLocationType(unitMeta, item.norm, storyContext);
    const interiorMode = Boolean(unitMeta.interiorMode || locationType === "tent_interior");
    const hasHorse = Boolean(
      unitMeta.hasHorse || /(حصان|فرس|جواد|يمتط|يركب|صهوه)/.test(item.norm)
    );
    const castRoles = Array.isArray(unitMeta.castRoles)
      ? [...unitMeta.castRoles]
      : item.isCrowd
      ? ["leader", "soldiers"]
      : ["leader"];

    const words = getWordCount(item.text);
    const roleFactor =
      context.arcRole === "turning_point" || context.arcRole === "resolution" ? 1.15 : 1.0;
    const computedDuration = Number(
      Math.max(2.2, (words * defaultDurationPerWord + 1.15) * roleFactor).toFixed(2)
    );
    const duration =
      Number.isFinite(Number(prevBeat.d)) && Number(prevBeat.d) > 0
        ? Number(prevBeat.d)
        : computedDuration;

    const actionSequence = buildActionSequence(
      context.pose,
      unitMeta.actionBeat || null,
      hasHorse,
      locationType,
      duration
    );

    const detectedProps = detectPropsFromText(
      item.norm,
      POSES[context.pose]?.prop || null,
      3
    );

    const startTime = Number(curTime.toFixed(2));
    curTime = Number((curTime + duration).toFixed(2));

    const previousLocation =
      prevCreated?.locationType ?? prevLocation ?? previousBeats[index - 1]?.locationType ?? null;

    const computedTransition = pickTransition(
      index,
      prevCreated,
      previousBeats,
      locationType,
      bg,
      context.arcRole,
      prevTransition
    );
    const transition = prevBeat.tr && prevBeat.tr !== "auto" ? prevBeat.tr : computedTransition;

    const shake = Number.isFinite(Number(prevBeat.shake))
      ? Number(prevBeat.shake)
      : resolveCameraShake(context, hasHorse);

    const sameCharacter = index > 0 && archetype === (prevCreated?.archetype || prevArchetype);
    const sameClothing = index > 0 && resolvedDress === (prevCreated?.dress || lockedDress);
    const sameEnvironment = index > 0 && locationType === previousLocation;

    const directorPlan = {
      act: item.act,
      arcRole: context.arcRole,
      pose: context.pose,
      shotType,
      cameraMovement: camera,
      locationType,
      bg,
      transition,
      duration,
      shake,
      props: detectedProps,
      continuity: {
        sameCharacter,
        sameClothing,
        sameEnvironment
      }
    };

    const beat = {
      id: prevBeat.id || `shot_${String(index + 1).padStart(3, "0")}`,
      t: startTime,
      d: duration,
      text: item.text,
      pose: context.pose,
      archetype,
      gender: resolvedGender,
      dress: resolvedDress,
      props: detectedProps,
      bg,
      camera,
      directorPlan,
      storyContext,
      arcRole: context.arcRole,
      storyAct: item.act,
      actionBeat: unitMeta.actionBeat || null,
      actionSequence,
      shotType,
      locationType,
      interiorMode,
      hasHorse,
      castRoles,
      isCrowdScene: item.isCrowd,
      isDarkNarrative: context.hasNoLightOrDarkness || item.isDarkMood,
      continuity: {
        preserveCharacter: true,
        preserveClothing: true,
        preserveEnvironment: sameEnvironment,
        sameCharacter,
        sameClothing,
        sameLocation: sameEnvironment,
        previousShotId: prevCreated?.id || previousBeats[index - 1]?.id || null
      },
      tr: transition,
      shake
    };

    createdBeats.push(beat);
    prevState = { pose: context.pose, arcRole: context.arcRole };
    prevBg = bg;
    prevCam = camera;
    prevTransition = transition;
    prevArchetype = archetype;
    prevLocation = locationType;
  }

  return createdBeats;
}

export function getLastStorySummary() {
  return storyIntelligence.lastSummary;
}
