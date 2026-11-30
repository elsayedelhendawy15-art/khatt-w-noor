import { POSES, POSE_SEQUENCE, CHARACTER_ARCHETYPES } from "./data/poses.js";

const LIGHT_BGS = new Set(["cream", "peach", "sand"]);
const DARK_BGS = new Set(["navy", "night"]);

export const DRESS_OPTIONS = [
  { id: "auto", label: "زيّ: تلقائي حسب السياق" },
  { id: "thobe", label: "ثوب وقور" },
  { id: "abaya", label: "عباءة قيادة" },
  { id: "armor", label: "درع حربي" },
  { id: "shirt", label: "قميص عملي" },
  { id: "hoodie", label: "هودي شبابي" }
];

const CONTEXT_DRESS_MAP = {
  history: ["abaya", "thobe", "armor", "thobe"],
  military: ["armor", "abaya", "thobe", "armor"],
  reflection: ["abaya", "thobe", "hoodie", "shirt"],
  question: ["shirt", "hoodie", "abaya", "thobe"],
  entertainment: ["hoodie", "shirt", "abaya", "thobe"]
};

export const normalizeArabicText = (str = "") =>
  str
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآا]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();

export function splitStoryIntoUnits(rawText = "") {
  const explicitLines = String(rawText || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const units = [];

  for (const line of explicitLines) {
    const plainLength = line.replace(/[*/{}]/g, "").trim().length;
    if (plainLength <= 85) {
      units.push(line);
      continue;
    }

    const parts = line
      .split(/(?<=[.؟!؛،])\s+|\s+(?:ثم|ولكن|لكن|فإذا|وحين|عندما|وبعدها)\s+/g)
      .map((part) => part.trim())
      .filter(Boolean);

    if (parts.length > 1) {
      units.push(...parts);
    } else {
      units.push(line);
    }
  }

  return units;
}

export function detectStoryContext(fullText = "", fallbackTemplate = "history") {
  const norm = normalizeArabicText(String(fullText || "").replace(/[*/{}]/g, " "));
  if (!norm) return fallbackTemplate;

  if (/حرب|معركه|جيش|سيف|درع|ترس|قوس|سهم|رمح|حصار|هجوم|كتيبه|فارس|قتال|نصر|فتح/.test(norm)) {
    return "military";
  }

  const scores = {
    history: 0,
    reflection: 0,
    question: 0,
    entertainment: 0
  };

  if (/تاريخ|مسجد|قائد|صفوف|نصر|صحراء|فجر|ماضي|معركه|حضاره|خليفه|سلطان|مخطوطه|رحله/.test(norm)) {
    scores.history += 3;
  }
  if (/تخيل|صحيت|سكون|صمت|مجمد|عمر|وقت|نور|امل|تامل|وعي|روح/.test(norm)) {
    scores.reflection += 3;
  }
  if (/ليه|ازاي|كيف|لماذا|ماذا|هل|متى|اين|كم|\؟|\?|سبب|اتجاه|مجهود/.test(norm)) {
    scores.question += 3;
  }
  if (/ميكروباص|محطه|سواق|نايم|يضحك|موقف|يوم|زحمه|ناس|طريق|قهوه/.test(norm)) {
    scores.entertainment += 3;
  }

  if (fallbackTemplate && scores[fallbackTemplate] !== undefined) {
    scores[fallbackTemplate] += 1.2;
  }

  let bestContext = fallbackTemplate || "history";
  let bestScore = -Infinity;
  for (const [ctxKey, sc] of Object.entries(scores)) {
    if (sc > bestScore) {
      bestScore = sc;
      bestContext = ctxKey;
    }
  }
  return bestContext;
}

function detectCharacterArchetype(normText, pose, storyContext, index, prevArchetype) {
  if (/صلاح الدين|القدس|حطين/.test(normText)) return "salah_al_din";
  if (/خالد|سيف الله|اليرموك/.test(normText)) return "khalid_bn_waleed";
  if (/طارق|الاندلس|المضيق/.test(normText)) return "tariq_bn_ziyad";
  if (/قطز|عين جالوت|وا اسلاماه/.test(normText)) return "qutuz";
  if (/خوارزمي|عالم|كتاب|مخطوطه|علم|حساب|تدوين/.test(normText)) return "al_khwarizmi";
  if (/رحاله|سفر|مضيق|بحر|صحراء|طريق|مدينه|ميكروباص/.test(normText)) return "ibn_battuta";
  if (/فرعون|مصري|النيل|اهرام|معبد|قديم/.test(normText)) return "pharaoh_sage";
  if (/روماني|قيصر|ساحه|ميدان/.test(normText)) return "roman_commander";
  if (/فارس|درع|سيف|خوذه|معركه|حرب/.test(normText)) return "armored_knight";

  const poolByContext = {
    military: ["khalid_bn_waleed", "salah_al_din", "qutuz", "armored_knight", "roman_commander"],
    history: ["salah_al_din", "tariq_bn_ziyad", "al_khwarizmi", "ibn_battuta", "pharaoh_sage"],
    reflection: ["al_khwarizmi", "ibn_battuta", "modern_thinker", "salah_al_din"],
    question: ["modern_thinker", "al_khwarizmi", "ibn_battuta"],
    entertainment: ["modern_thinker", "ibn_battuta", "shirt"]
  };

  let pool = (poolByContext[storyContext] || poolByContext.history).filter((id) => id !== "shirt");
  if (pose === "sword_salute" || pose === "war_charge") {
    pool = ["khalid_bn_waleed", "armored_knight", "qutuz", "salah_al_din"];
  } else if (pose === "commander_rally" || pose === "victory_raise") {
    pool = ["salah_al_din", "tariq_bn_ziyad", "qutuz", "roman_commander"];
  } else if (pose === "scholar_scroll") {
    pool = ["al_khwarizmi", "pharaoh_sage", "modern_thinker"];
  }

  const filtered = pool.filter((id) => id !== prevArchetype);
  const finalPool = filtered.length ? filtered : pool;
  return finalPool[index % finalPool.length];
}

function analyzeBeatContext(rawText, normalizedText, index, total, prevState, storyContext) {
  const scores = {};
  for (const key of POSE_SEQUENCE) scores[key] = 0;

  const hasNoLightOrDarkness = /(لا يوجد نور|بلا نور|مفيش نور|ظلام|مظلم|عتمه|ليل|مطفأ)/.test(normalizedText);
  const hasQuestion = /[؟?]|ليه|ازاي|كيف|لماذا|ماذا|هل|متى|اين|كم/.test(normalizedText);
  const hasPauseOrFreeze = /مجمد|مجمده|متوقف|واقف|ساكت|سكون|صمت|توقف|ثبت|ساعه|الساعات|الوقت|وقت|زمن|عمر|يعدي/.test(normalizedText);
  const hasSurpriseOrWake = /صحيت|فجاه|مفاجاه|تخيل|صوت|صرخه|انفجار|ذهول|غريب|استيقظ|تستعد/.test(normalizedText);
  const hasMessageOrRecord = /رساله|جواب|ورقه|خطاب|مكتوب|كتاب|وعد|سر|ذكرى|سجل|كلمه|تاريخ|مخطوطه|علم/.test(normalizedText);
  const hasMovementOrJourney = /يمشي|يجري|تجري|سار|رحله|طريق|صفوف|ميكروباص|محطه|ينزل|يتحرك|عبر|دخل|خرج|يجمع/.test(normalizedText);
  const hasClimaxOrLight = !hasNoLightOrDarkness && /نصر|فجر|نور|امل|صحوه|بدايه|تبدأ|تتغير|حقيقه|السر|النهايه|اخيرا|انتصر|اشرق|قائد|فتح/.test(normalizedText);

  if (/قائد|يجمع|صفوف|حشد|خطبه|يوجه|ينادي/.test(normalizedText)) scores.commander_rally += 4.2;
  if (/سيف|عزم|ثبات|قسم|مبارزه|شجاعه/.test(normalizedText)) scores.sword_salute += 4.2;
  if (/ترس|درع|دفاع|صمود|حمايه|ثبتوا|صد/.test(normalizedText)) scores.shield_guard += 4.2;
  if (/قوس|سهم|رامي|تصويب|هدف|دقه|رمي/.test(normalizedText)) scores.archer_aim += 4.2;
  if (/هجوم|اندفاع|زحف|اقتحام|حرب|معركه|كتيبه|جيش/.test(normalizedText)) scores.war_charge += 4.2;
  if (/سور|برج|مراقبه|ترقب|حصار|طلائع|افق/.test(normalizedText)) scores.siege_watch += 3.8;
  if (/نصر|فتح|رايه|انتصار|عظيم|مجد/.test(normalizedText)) scores.victory_raise += 4.2;
  if (/مخطوطه|تاريخ|تدوين|علم|كتاب|حكمه|سجل/.test(normalizedText)) scores.scholar_scroll += 3.8;
  if (/خطه|خريطه|مسار|استراتيجيه|تدبير|حساب/.test(normalizedText)) scores.strategist_plan += 3.8;
  if (/حارس|حراسه|رمح|ثغر|يقظه/.test(normalizedText)) scores.sentinel_stand += 3.6;

  if (hasQuestion || hasNoLightOrDarkness) scores.deep_question += hasQuestion ? 4.4 : 2.8;
  if (hasPauseOrFreeze) scores.frozen_time += 3.5;
  if (hasSurpriseOrWake) scores.wake_surprise += 3.5;
  if (hasMessageOrRecord) scores.message_note += 3;
  if (hasMovementOrJourney) scores.active_walk += 3;
  if (hasClimaxOrLight) scores.awakening_light += 3;

  if (storyContext === "military") {
    scores.sword_salute += 0.8;
    scores.commander_rally += 0.8;
    scores.shield_guard += 0.6;
  } else if (storyContext === "history") {
    scores.commander_rally += 0.7;
    scores.scholar_scroll += 0.6;
    scores.awakening_light += 0.5;
  } else if (storyContext === "reflection") {
    scores.frozen_time += 0.5;
    scores.deep_question += 0.5;
  } else if (storyContext === "question") {
    scores.deep_question += 0.8;
  } else if (storyContext === "entertainment") {
    scores.active_walk += 0.7;
    scores.wake_surprise += 0.5;
  }

  const progressRatio = total <= 1 ? 0 : index / (total - 1);
  if (progressRatio >= 0.78 && !hasQuestion && !hasNoLightOrDarkness) {
    scores.victory_raise += 1.4;
    scores.awakening_light += 1.2;
  }

  if (prevState && scores[prevState.pose] !== undefined) {
    scores[prevState.pose] -= 1.4;
  }

  const candidatePool =
    storyContext === "military" || storyContext === "history"
      ? [
          "commander_rally",
          "sword_salute",
          "shield_guard",
          "archer_aim",
          "war_charge",
          "siege_watch",
          "victory_raise",
          "scholar_scroll",
          "strategist_plan",
          "sentinel_stand",
          "active_walk",
          "awakening_light",
          "deep_question"
        ]
      : POSE_SEQUENCE;

  let bestPose = candidatePool[index % candidatePool.length];
  let bestScore = -Infinity;

  for (const poseId of candidatePool) {
    const score = scores[poseId] ?? 0;
    if (POSES[poseId] && score > bestScore) {
      bestScore = score;
      bestPose = poseId;
    }
  }

  const arcRole =
    index === 0
      ? "setup"
      : hasQuestion
      ? "inquiry"
      : progressRatio >= 0.75 || hasClimaxOrLight
      ? "resolution"
      : hasNoLightOrDarkness || hasPauseOrFreeze || hasSurpriseOrWake || bestPose === "war_charge"
      ? "turning_point"
      : "progression";

  return { pose: bestPose, arcRole, hasNoLightOrDarkness };
}

function pickContextualDress(storyContext, arcRole, pose, archetype, index, prevDress) {
  let dress = "thobe";

  if (
    archetype === "khalid_bn_waleed" ||
    archetype === "armored_knight" ||
    archetype === "roman_commander" ||
    pose === "war_charge" ||
    pose === "shield_guard" ||
    pose === "archer_aim"
  ) {
    dress = "armor";
  } else if (
    archetype === "salah_al_din" ||
    archetype === "tariq_bn_ziyad" ||
    archetype === "qutuz" ||
    pose === "commander_rally" ||
    pose === "victory_raise"
  ) {
    dress = "abaya";
  } else if (pose === "scholar_scroll" || pose === "strategist_plan") {
    dress = "thobe";
  } else if (storyContext === "entertainment" || archetype === "modern_thinker") {
    dress = index % 2 === 0 ? "hoodie" : "shirt";
  } else {
    const pool = CONTEXT_DRESS_MAP[storyContext] || CONTEXT_DRESS_MAP.history;
    dress = pool[index % pool.length];
  }

  if (dress === prevDress) {
    const pool = CONTEXT_DRESS_MAP[storyContext] || CONTEXT_DRESS_MAP.history;
    const alt = pool.find((d) => d !== prevDress);
    if (alt) dress = alt;
  }

  return dress;
}

function pickContextualBg(arcRole, pose, index, prevBg, hasNoLightOrDarkness) {
  if (hasNoLightOrDarkness) {
    return index % 2 === 0 ? "night" : "navy";
  }

  const roleBgMap = {
    setup: "peach",
    progression: "cream",
    turning_point: pose === "frozen_time" ? "sand" : "peach",
    inquiry: "navy",
    resolution: index > 0 ? "night" : "cream"
  };

  let bg = roleBgMap[arcRole] || "cream";
  if (prevBg && LIGHT_BGS.has(bg) === LIGHT_BGS.has(prevBg) && bg === prevBg) {
    bg = LIGHT_BGS.has(bg)
      ? index % 2 === 0
        ? "navy"
        : "night"
      : index % 2 === 0
      ? "cream"
      : "sand";
  }
  return bg;
}

function pickContextualCamera(arcRole, pose, index, prevCam) {
  if (pose === "war_charge" || pose === "sword_salute") return "punch_in";
  if (pose === "siege_watch" || pose === "victory_raise") return "dramatic_pull";

  const roleCamMap = {
    setup: "zoom_in",
    progression: index % 2 === 0 ? "pan_right" : "pan_left",
    turning_point: "punch_in",
    inquiry: "dramatic_pull",
    resolution: "zoom_in"
  };

  let cam = roleCamMap[arcRole] || "zoom_in";
  if (cam === prevCam) {
    cam = cam === "zoom_in" ? "pan_right" : "zoom_in";
  }
  return cam;
}

export class StoryIntelligence {
  constructor() {
    this.lastSummary = null;
  }

  analyzeStory(rawText, template = "history") {
    const units = splitStoryIntoUnits(rawText);
    const items = units.length ? units : ["تبدأ الحكاية/ حين يتغير *المعنى*"];
    const storyContext = detectStoryContext(items.join(" "), template);
    const total = items.length;

    const beatsMeta = items.map((text, idx) => {
      const norm = normalizeArabicText(text.replace(/[*/{}]/g, " "));
      const progress = total <= 1 ? 0 : idx / (total - 1);
      const isQuestion = /[؟?]|ليه|ازاي|كيف|لماذا|ماذا|هل|متى|اين|كم/.test(norm);
      const isDarkMood = /(لا يوجد نور|بلا نور|مفيش نور|ظلام|مظلم|عتمه|ليل|مطفأ)/.test(norm);
      const isCrowd = /(صفوف|ناس|جيش|كتيبه|معركه|جمع|الجميع)/.test(norm);

      const act =
        idx === 0
          ? "opening"
          : progress >= 0.78
          ? "climax_resolution"
          : isQuestion || isDarkMood
          ? "conflict_question"
          : "rising_action";

      return {
        index: idx,
        rawIndex: idx,
        text,
        norm,
        progress,
        act,
        isQuestion,
        isDarkMood,
        isCrowd
      };
    });

    this.lastSummary = {
      storyContext,
      totalBeats: total,
      hasQuestions: beatsMeta.some((b) => b.isQuestion),
      hasDarkScenes: beatsMeta.some((b) => b.isDarkMood)
    };

    return {
      storyContext,
      beatsMeta,
      summary: this.lastSummary
    };
  }
}

const storyIntelligence = new StoryIntelligence();

export function buildNarrativeBeats(rawText, options = {}) {
  const {
    reorderByArc = false,
    defaultDurationPerWord = 0.42,
    previousBeats = [],
    template = "history"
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

  let curTime = 0;
  let prevState = null;
  let prevBg = null;
  let prevCam = null;
  let prevDress = null;
  let prevArchetype = null;

  return ordered.map((item, idx) => {
    const prevBeat = previousBeats[idx] || {};
    const context = analyzeBeatContext(
      item.text,
      item.norm,
      idx,
      ordered.length,
      prevState,
      storyContext
    );

    const pose =
      prevBeat.pose && prevBeat.pose !== "auto" && POSES[prevBeat.pose]
        ? prevBeat.pose
        : context.pose;

    const archetype =
      prevBeat.archetype &&
      prevBeat.archetype !== "auto" &&
      CHARACTER_ARCHETYPES.some((a) => a.id === prevBeat.archetype)
        ? prevBeat.archetype
        : detectCharacterArchetype(item.norm, pose, storyContext, idx, prevArchetype);

    const dress =
      prevBeat.dress && prevBeat.dress !== "auto"
        ? prevBeat.dress
        : pickContextualDress(storyContext, context.arcRole, pose, archetype, idx, prevDress);

    const bg =
      prevBeat.bg && prevBeat.bg !== "auto"
        ? prevBeat.bg
        : pickContextualBg(
            context.arcRole,
            pose,
            idx,
            prevBg,
            context.hasNoLightOrDarkness || item.isDarkMood
          );

    const camera =
      prevBeat.camera && prevBeat.camera !== "auto"
        ? prevBeat.camera
        : pickContextualCamera(context.arcRole, pose, idx, prevCam);

    const words = item.text.replace(/[*/{}]/g, " ").trim().split(/\s+/).filter(Boolean).length;
    const roleFactor =
      context.arcRole === "turning_point" || context.arcRole === "resolution" ? 1.15 : 1.0;
    const computedDur = Number(
      Math.max(2.0, (words * defaultDurationPerWord + 1.1) * roleFactor).toFixed(2)
    );
    const d = prevBeat.d ?? computedDur;
    const t = Number(curTime.toFixed(2));
    curTime = Number((curTime + d).toFixed(2));

    const beat = {
      t,
      d,
      text: item.text,
      pose,
      archetype,
      dress,
      bg,
      camera,
      storyContext,
      arcRole: context.arcRole,
      storyAct: item.act,
      isCrowdScene: item.isCrowd,
      isDarkNarrative: context.hasNoLightOrDarkness || item.isDarkMood,
      tr:
        idx === 0
          ? "cut"
          : prevBeat.tr || (DARK_BGS.has(bg) !== DARK_BGS.has(prevBg) ? "wipe" : "iris"),
      shake:
        prevBeat.shake ??
        (pose === "war_charge"
          ? 5.0
          : pose === "sword_salute" || pose === "shield_guard"
          ? 2.2
          : context.arcRole === "turning_point"
          ? pose === "wake_surprise"
            ? 4.5
            : 1.5
          : 0)
    };

    prevState = { pose, arcRole: context.arcRole };
    prevBg = bg;
    prevCam = camera;
    prevDress = dress;
    prevArchetype = archetype;
    return beat;
  });
}
