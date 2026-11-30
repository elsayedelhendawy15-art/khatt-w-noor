import { POSES, POSE_SEQUENCE } from "./data/poses.js";

const LIGHT_BGS = new Set(["cream", "peach", "sand"]);
const DARK_BGS = new Set(["navy", "night"]);

export const DRESS_OPTIONS = [
  { id: "auto", label: "زيّ: تلقائي حسب السياق" },
  { id: "thobe", label: "ثوب وقور" },
  { id: "abaya", label: "عباءة هادئة" },
  { id: "shirt", label: "قميص عملي" },
  { id: "hoodie", label: "هودي شبابي" }
];

const CONTEXT_DRESS_MAP = {
  history: ["thobe", "shirt", "abaya", "thobe"],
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

  const scores = {
    history: 0,
    reflection: 0,
    question: 0,
    entertainment: 0
  };

  if (/تاريخ|مسجد|قائد|صفوف|نصر|صحراء|فجر|ماضي|معركه|حضاره/.test(norm)) {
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

function analyzeBeatContext(rawText, normalizedText, index, total, prevState, storyContext) {
  const scores = {
    wake_surprise: 0,
    frozen_time: 0,
    active_walk: 0,
    deep_question: 0,
    message_note: 0,
    awakening_light: 0
  };

  const hasQuestion = /[؟?]|ليه|ازاي|كيف|لماذا|ماذا|هل|متى|اين|كم/.test(normalizedText);
  const hasPauseOrFreeze = /مجمد|مجمده|متوقف|واقف|ساكت|سكون|صمت|توقف|ثبت|ساعه|الساعات|الوقت|وقت|زمن|عمر|يعدي/.test(normalizedText);
  const hasSurpriseOrWake = /صحيت|فجاه|مفاجاه|تخيل|صوت|صرخه|انفجار|ذهول|غريب|استيقظ|تستعد/.test(normalizedText);
  const hasMessageOrRecord = /رساله|جواب|ورقه|خطاب|مكتوب|كتاب|وعد|سر|ذكرى|سجل|كلمه|تاريخ/.test(normalizedText);
  const hasMovementOrJourney = /يمشي|يجري|تجري|سار|رحله|طريق|صفوف|ميكروباص|محطه|ينزل|يتحرك|عبر|دخل|خرج|يجمع/.test(normalizedText);
  const hasClimaxOrLight = /نصر|فجر|نور|امل|صحوه|بدايه|تبدأ|تتغير|حقيقه|السر|النهايه|اخيرا|انتصر|اشرق|قائد/.test(normalizedText);

  if (hasQuestion) scores.deep_question += 4;
  if (hasPauseOrFreeze) scores.frozen_time += 3.5;
  if (hasSurpriseOrWake) scores.wake_surprise += 3.5;
  if (hasMessageOrRecord) scores.message_note += 3.5;
  if (hasMovementOrJourney) scores.active_walk += 3;
  if (hasClimaxOrLight) scores.awakening_light += 3.5;

  if (storyContext === "history") {
    scores.awakening_light += 0.6;
    scores.message_note += 0.5;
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

  if (index === 0 && !hasQuestion) {
    scores.awakening_light += 1.0;
    scores.active_walk += 0.8;
  }

  if (progressRatio >= 0.75 && !hasQuestion) {
    scores.awakening_light += 1.8;
  }

  if (prevState) {
    if (prevState.pose === "active_walk" && (hasPauseOrFreeze || hasSurpriseOrWake)) {
      scores.frozen_time += 1.5;
      scores.wake_surprise += 1.5;
    }
    if (prevState.pose === "deep_question" && (hasMessageOrRecord || hasClimaxOrLight)) {
      scores.message_note += 1.2;
      scores.awakening_light += 1.4;
    }
    if (scores[prevState.pose] !== undefined) {
      scores[prevState.pose] -= 1.2;
    }
  }

  let bestPose = POSE_SEQUENCE[index % POSE_SEQUENCE.length];
  let bestScore = -Infinity;

  for (const [poseId, score] of Object.entries(scores)) {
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
      : hasPauseOrFreeze || hasSurpriseOrWake
      ? "turning_point"
      : "progression";

  return { pose: bestPose, arcRole };
}

function pickContextualDress(storyContext, arcRole, pose, index, prevDress) {
  let dress = "shirt";

  if (pose === "awakening_light" || arcRole === "resolution") {
    dress = storyContext === "entertainment" ? "shirt" : "thobe";
  } else if (pose === "frozen_time" || arcRole === "inquiry") {
    dress = storyContext === "history" ? "thobe" : "abaya";
  } else if (pose === "active_walk" || pose === "wake_surprise") {
    dress = storyContext === "history" ? "shirt" : "hoodie";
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

function pickContextualBg(arcRole, pose, index, prevBg) {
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

function pickContextualCamera(arcRole, index, prevCam) {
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

export function buildNarrativeBeats(rawText, options = {}) {
  const {
    reorderByArc = false,
    defaultDurationPerWord = 0.42,
    previousBeats = [],
    template = "history"
  } = options;

  const units = splitStoryIntoUnits(rawText);
  const items = units.length ? units : ["تبدأ الحكاية/ حين يتغير *المعنى*"];
  const storyContext = detectStoryContext(items.join(" "), template);

  const analyzed = items.map((text, idx) => {
    const norm = normalizeArabicText(text.replace(/[*/{}]/g, " "));
    return { text, norm, rawIndex: idx };
  });

  const ordered = reorderByArc
    ? [...analyzed].sort((a, b) => {
        const rank = (item, i) => {
          if (/ليه|ازاي|كيف|لماذا|هل|\؟|\?/.test(item.norm)) return 2;
          if (/نصر|فجر|نور|بدايه|تتغير|اخيرا|النهايه/.test(item.norm)) return 3;
          return i === 0 ? 0 : 1;
        };
        return rank(a, a.rawIndex) - rank(b, b.rawIndex) || a.rawIndex - b.rawIndex;
      })
    : analyzed;

  let curTime = 0;
  let prevState = null;
  let prevBg = null;
  let prevCam = null;
  let prevDress = null;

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

    const dress =
      prevBeat.dress && prevBeat.dress !== "auto"
        ? prevBeat.dress
        : pickContextualDress(storyContext, context.arcRole, pose, idx, prevDress);

    const bg =
      prevBeat.bg && prevBeat.bg !== "auto"
        ? prevBeat.bg
        : pickContextualBg(context.arcRole, pose, idx, prevBg);

    const camera =
      prevBeat.camera && prevBeat.camera !== "auto"
        ? prevBeat.camera
        : pickContextualCamera(context.arcRole, idx, prevCam);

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
      dress,
      bg,
      camera,
      storyContext,
      arcRole: context.arcRole,
      tr:
        idx === 0
          ? "cut"
          : prevBeat.tr || (DARK_BGS.has(bg) !== DARK_BGS.has(prevBg) ? "wipe" : "iris"),
      shake:
        prevBeat.shake ??
        (context.arcRole === "turning_point" ? (pose === "wake_surprise" ? 4.5 : 1.5) : 0)
    };

    prevState = { pose, arcRole: context.arcRole };
    prevBg = bg;
    prevCam = camera;
    prevDress = dress;
    return beat;
  });
}
