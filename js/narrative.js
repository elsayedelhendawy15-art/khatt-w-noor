
import { POSES, POSE_SEQUENCE, CHARACTER_ARCHETYPES } from "./data/poses.js";

// ============================================================
// 1. الثوابت والإعدادات
// ============================================================

const LIGHT_BGS = new Set(["cream", "peach", "sand"]);
const DARK_BGS = new Set(["navy", "night"]);

const VALID_DRESSES = new Set([
  "thobe",
  "abaya",
  "armor",
  "shirt",
  "hoodie"
]);

const DEFAULT_TEMPLATE = "history";

export const DRESS_OPTIONS = [
  { id: "auto", label: "زيّ: تلقائي حسب السياق" },
  { id: "thobe", label: "ثوب وقور" },
  { id: "abaya", label: "عباءة قيادة" },
  { id: "armor", label: "درع حربي" },
  { id: "shirt", label: "قميص عملي" },
  { id: "hoodie", label: "هودي شبابي" }
];

// ============================================================
// 2. تطبيع النص العربي
// ============================================================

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

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// ============================================================
// 3. قواميس سياقات القصص
// جميع الأنماط متوافقة مع النص بعد التطبيع
// ============================================================

const LEXICON = {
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
    dresses: ["armor", "abaya", "thobe"]
  },

  history: {
    keywords:
      /تاريخ|مسجد|قائد|نصر|صحراء|فجر|ماض|حضار|خليف|سلطان|مخطوط|رحل|قديم|تراث|حكاي|قص|مدين/,
    poses: [
      "commander_rally",
      "scholar_scroll",
      "strategist_plan",
      "victory_raise",
      "awakening_light",
      "sentinel_stand"
    ],
    dresses: ["abaya", "thobe", "armor"]
  },

  reflection: {
    keywords:
      /تخيل|صحيت|سكون|صمت|مجمد|عمر|وقت|نور|امل|تامل|وعي|روح|ذكر|حنين|خوف|سكين|هدوء|لحظ/,
    poses: [
      "deep_question",
      "frozen_time",
      "awakening_light",
      "message_note",
      "active_walk"
    ],
    dresses: ["abaya", "thobe", "hoodie"]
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
    dresses: ["thobe", "shirt"]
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
    dresses: ["shirt", "hoodie", "abaya"]
  },

  daily: {
    keywords:
      /ميكروباص|محط|سواق|نايم|يضحك|موقف|يوم|زحم|ناس|طريق|قهو|بيت|شارع|عمل|اصدقاء|هاتف|حوار|غرف/,
    poses: [
      "active_walk",
      "sentinel_stand",
      "deep_question",
      "message_note"
    ],
    dresses: ["hoodie", "shirt"]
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
    dresses: ["shirt", "hoodie"]
  }
};

// ============================================================
// 4. حساب تطابق الكلمات المفتاحية
// ============================================================

function countLexiconMatches(normText, regex) {
  if (!normText || !(regex instanceof RegExp)) return 0;

  const flags = regex.flags.replace(/g/g, "");
  const globalRegex = new RegExp(regex.source, `${flags}g`);

  return [...normText.matchAll(globalRegex)].length;
}

export function detectStoryContext(
  fullText = "",
  fallbackTemplate = DEFAULT_TEMPLATE
) {
  const norm = cleanStoryText(fullText);

  if (!norm) {
    return LEXICON[fallbackTemplate]
      ? fallbackTemplate
      : DEFAULT_TEMPLATE;
  }

  const scores = {};

  for (const [context, data] of Object.entries(LEXICON)) {
    scores[context] = countLexiconMatches(norm, data.keywords);
  }

  if (LEXICON[fallbackTemplate]) {
    scores[fallbackTemplate] += 1.2;
  }

  let bestContext = fallbackTemplate;
  let bestScore = -Infinity;

  for (const [context, score] of Object.entries(scores)) {
    if (score > bestScore) {
      bestScore = score;
      bestContext = context;
    }
  }

  return bestContext;
}

// ============================================================
// 5. أدوات مساعدة
// ============================================================

function hasPose(pose) {
  return Boolean(pose && POSES?.[pose]);
}

function getCandidatePoses(storyContext) {
  const configured = LEXICON[storyContext]?.poses || LEXICON.history.poses;

  const valid = configured.filter(hasPose);

  if (valid.length) return valid;

  const sequence = Array.isArray(POSE_SEQUENCE)
    ? POSE_SEQUENCE.filter(hasPose)
    : [];

  return sequence.length ? sequence : ["active_walk"];
}

function getValidArchetype(id) {
  return (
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
    /(ارتد|يرتدي|لبس|تدرع|خلع|يخلع|بدل|يبدل).*(درع|ثياب|ملابس|زي)/.test(normText) ||
    /(خلع|نزع).*(الدرع|الثياب|الملابس)/.test(normText)
  );
}

// ============================================================
// 6. توليد تسلسل الحركات
// ============================================================

function buildDefaultActions(
  pose,
  actionBeat,
  hasHorse,
  locationType
) {
  const actions = {
    wake_in_tent: [
      { type: "wake_up", target: "tent_bed", duration: 1.2 },
      { type: "turn_head", target: "tent_entrance", duration: 0.7 },
      { type: "stand_up", target: "tent_floor", duration: 0.9 }
    ],

    exit_tent: [
      { type: "turn_head", target: "tent_entrance", duration: 0.5 },
      { type: "walk", target: "tent_entrance", duration: 2.2 },
      { type: "stop", target: "tent_entrance", duration: 0.4 }
    ],

    soldiers_prepare: [
      { type: "form_ranks", target: "camp_ground", duration: 1.0 },
      { type: "ready_weapons", target: "front_line", duration: 1.8 }
    ],

    mount_horse: [
      { type: "mount", target: "saddle", duration: 1.4 },
      { type: "gather_reins", target: "forward_horizon", duration: 1.1 }
    ],

    horse_charge: [
      { type: "gallop", target: "battlefield_front", duration: 2.8 },
      { type: "raise_weapon", target: "enemy_line", duration: 1.0 }
    ],

    battlefield_wide: [
      { type: "engage_ranks", target: "battlefield_center", duration: 2.4 },
      { type: "hold_ground", target: "battlefield_center", duration: 1.2 }
    ]
  };

  if (actions[actionBeat]) {
    return actions[actionBeat].map((action) => ({ ...action }));
  }

  if (hasHorse && pose === "war_charge") {
    return actions.horse_charge.map((action) => ({ ...action }));
  }

  if (pose === "active_walk") {
    return [
      {
        type: "walk",
        target:
          locationType === "tent_interior"
            ? "tent_entrance"
            : "forward_path",
        duration: 2.4
      },
      { type: "stop", target: "current_spot", duration: 0.5 }
    ];
  }

  return [
    {
      type: pose || "active_walk",
      target: "stage_center",
      duration: 2.2
    }
  ];
}

// ============================================================
// 7. تفكيك الجمل المركبة إلى لقطات سينمائية
// ============================================================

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

  const matchedSequenceCount = [
    hasWakeInTent,
    hasSoldiersPrep,
    hasMountHorse,
    hasChargeBattle
  ].filter(Boolean).length;

  if (matchedSequenceCount >= 2) {
    if (hasWakeInTent) {
      shots.push({
        text: "يستيقظ القائد داخل *خيمته* مع أول ضوء",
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
        text: "ينهض القائد ويتجه نحو *مدخل الخيمة*",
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
        text: "الجنود يستعدون في الصفوف *بأسلحتهم*",
        actionBeat: "soldiers_prepare",
        shotType: "wide_establishing",
        locationType: "camp_exterior",
        interiorMode: false,
        hasHorse: false,
        castRoles: ["soldiers"],
        poseHint: "shield_guard",
        cameraHint: "pan_left",
        bgHint: "cream"
      });
    }

    if (hasMountHorse) {
      shots.push({
        text: "القائد يمتطي *حصانه* متأهبًا",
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
        text: "ينطلق على صهوة جواده نحو *ساحة القتال*",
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
        text: "لقطة واسعة لساحة *المعركة* واحتدام المواجهة",
        actionBeat: "battlefield_wide",
        shotType: "wide_establishing",
        locationType: "battlefield",
        interiorMode: false,
        hasHorse: true,
        castRoles: ["leader", "horse", "soldiers"],
        poseHint: "sword_salute",
        cameraHint: "dramatic_pull",
        bgHint: "peach"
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

// ============================================================
// 8. تقسيم القصة إلى وحدات
// ============================================================

export function splitStoryIntoUnits(rawText = "") {
  const explicitLines = String(rawText || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const units = [];

  for (const line of explicitLines) {
    const normLine = cleanStoryText(line);
    const expandedShots = expandSentenceIntoCinemaShots(
      line,
      normLine
    );

    if (expandedShots.length > 1) {
      units.push(...expandedShots);
      continue;
    }

    const plainLength = line
      .replace(/[*/{}]/g, "")
      .trim().length;

    if (plainLength <= 85) {
      units.push(expandedShots[0]);
      continue;
    }

    const parts = line
      .split(
        /(?<=[.؟!؛،])\s+|\s+(?:ثم|ولكن|لكن|فإذا|وحين|عندما|وبعدها)\s+/g
      )
      .map((part) => part.trim())
      .filter(Boolean);

    if (parts.length > 1) {
      for (const part of parts) {
        units.push(
          ...expandSentenceIntoCinemaShots(
            part,
            cleanStoryText(part)
          )
        );
      }
    } else {
      units.push(expandedShots[0]);
    }
  }

  return units;
}

// ============================================================
// 9. اختيار الشخصية الرئيسية
// ============================================================

function detectCharacterArchetype(
  normText,
  pose,
  storyContext,
  index,
  prevArchetype
) {
  const identityRules = [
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

  for (const [pattern, archetype] of identityRules) {
    if (pattern.test(normText) && getValidArchetype(archetype)) {
      return archetype;
    }
  }

  const poolByContext = {
    military: [
      "salah_al_din",
      "khalid_bn_waleed",
      "qutuz",
      "tariq_bn_ziyad",
      "armored_knight"
    ],
    history: [
      "salah_al_din",
      "tariq_bn_ziyad",
      "al_khwarizmi",
      "ibn_battuta",
      "pharaoh_sage"
    ],
    reflection: [
      "al_khwarizmi",
      "ibn_battuta",
      "modern_thinker"
    ],
    science: [
      "al_khwarizmi",
      "pharaoh_sage",
      "modern_thinker"
    ],
    art: ["modern_thinker", "ibn_battuta"],
    daily: ["modern_thinker", "ibn_battuta"],
    question: [
      "modern_thinker",
      "al_khwarizmi",
      "ibn_battuta"
    ]
  };

  let pool = poolByContext[storyContext] || poolByContext.history;

  if (pose === "sword_salute" || pose === "war_charge") {
    pool = [
      "khalid_bn_waleed",
      "armored_knight",
      "qutuz",
      "salah_al_din"
    ];
  } else if (
    pose === "commander_rally" ||
    pose === "victory_raise"
  ) {
    pool = [
      "salah_al_din",
      "tariq_bn_ziyad",
      "qutuz",
      "roman_commander"
    ];
  } else if (pose === "scholar_scroll") {
    pool = [
      "al_khwarizmi",
      "pharaoh_sage",
      "modern_thinker"
    ];
  }

  const validPool = pool.filter(getValidArchetype);

  if (!validPool.length) {
    return getValidArchetype(prevArchetype)
      ? prevArchetype
      : CHARACTER_ARCHETYPES?.[0]?.id || "modern_thinker";
  }

  const filtered = validPool.filter(
    (id) => id !== prevArchetype
  );

  const finalPool = filtered.length ? filtered : validPool;

  return finalPool[index % finalPool.length];
}

// ============================================================
// 10. تحليل وضعية المشهد
// ============================================================

function scoreActionAndNarrative(normalizedText, scores) {
  const rules = [
    [
      /قائد|يجمع|صفوف|حشد|خطب|يوجه|يناد|يمتط|حصان/,
      "commander_rally",
      4.2
    ],
    [
      /سيف|عزم|ثبات|قسم|مبارز|شجاع|معرك/,
      "sword_salute",
      4.2
    ],
    [
      /ترس|درع|دفاع|صمود|حماي|ثبتوا|صد|يستعد|اسلح/,
      "shield_guard",
      4.2
    ],
    [
      /قوس|سهم|رام|تصويب|هدف|دق|رم/,
      "archer_aim",
      4.2
    ],
    [
      /هجوم|اندفاع|زحف|اقتحام|حرب|معرك|كتيب|جيش|ينطلق|ساح القتال/,
      "war_charge",
      4.2
    ],
    [
      /سور|برج|مراقب|ترقب|حصار|طلائع|افق/,
      "siege_watch",
      3.8
    ],
    [
      /نصر|فتح|راي|انتصار|عظيم|مجد/,
      "victory_raise",
      4.2
    ],
    [
      /مخطوط|تاريخ|تدوين|علم|كتاب|حكم|سجل|تجرب|بحث/,
      "scholar_scroll",
      3.8
    ],
    [
      /خط|خريط|مسار|استراتيجي|تدبير|حساب|نظري/,
      "strategist_plan",
      3.8
    ],
    [
      /حارس|حراس|رمح|ثغر|يقظ/,
      "sentinel_stand",
      3.6
    ],
    [
      /[؟?]|ليه|ازاي|كيف|لماذا|ماذا|هل|متي|اين|كم/,
      "deep_question",
      4.4
    ],
    [
      /مجمد|مجمده|متوقف|واقف|ساكت|سكون|صمت|توقف|ثبت|ساع|الساعات|الوقت|وقت|زمن|عمر|يعد/,
      "frozen_time",
      3.5
    ],
    [
      /صحيت|فجاه|مفاجا|تخيل|صوت|صرخ|انفجار|ذهول|غريب|استيقظ|تستعد|فتح عينيه/,
      "wake_surprise",
      3.5
    ],
    [
      /رسال|جواب|ورق|خطاب|مكتوب|كتاب|وعد|سر|ذكر|سجل|كلم|تاريخ|مخطوط|علم/,
      "message_note",
      3.0
    ],
    [
      /يمش|يجر|تجر|سار|رحل|طريق|صفوف|ميكروباص|محط|ينزل|يتحرك|عبر|دخل|خرج|يجمع|ينطلق/,
      "active_walk",
      3.0
    ],
    [
      /فجر|نور|امل|صحو|بداي|تبدأ|تتغير|حقيق|السر|النهاي|اخير|انتصر|اشرق|قائد|فتح/,
      "awakening_light",
      3.0
    ]
  ];

  for (const [pattern, pose, points] of rules) {
    if (scores[pose] !== undefined && pattern.test(normalizedText)) {
      scores[pose] += points;
    }
  }
}

function analyzeBeatContext(
  rawText,
  normalizedText,
  index,
  total,
  prevState,
  storyContext,
  unitMeta
) {
  const scores = {};

  for (const key of POSE_SEQUENCE) {
    scores[key] = 0;
  }

  if (unitMeta?.poseHint && hasPose(unitMeta.poseHint)) {
    scores[unitMeta.poseHint] =
      (scores[unitMeta.poseHint] || 0) + 5;
  }

  scoreActionAndNarrative(normalizedText, scores);

  if (
    !unitMeta?.poseHint &&
    prevState?.pose &&
    scores[prevState.pose] !== undefined
  ) {
    scores[prevState.pose] -= 1.4;
  }

  const candidatePool = getCandidatePoses(storyContext);

  let bestPose = candidatePool[index % candidatePool.length];
  let bestScore = -Infinity;

  for (const poseId of candidatePool) {
    const score = scores[poseId] ?? 0;

    if (hasPose(poseId) && score > bestScore) {
      bestScore = score;
      bestPose = poseId;
    }
  }

  const progressRatio =
    total <= 1 ? 0 : index / (total - 1);

  const hasNoLightOrDarkness =
    /(لا يوجد نور|بلا نور|مفيش نور|ظلام|مظلم|عتم|ليل|مطف)/.test(
      normalizedText
    );

  const hasQuestion =
    /[؟?]|ليه|ازاي|كيف|لماذا|ماذا|هل|متي|اين|كم/.test(
      normalizedText
    );

  const hasClimaxOrLight =
    !hasNoLightOrDarkness &&
    /نصر|فجر|نور|امل|صحو|بداي|تبدأ|تتغير|حقيق|النهاي|اخير|انتصر|اشرق/.test(
      normalizedText
    );

  const arcRole =
    index === 0
      ? "setup"
      : hasQuestion
      ? "inquiry"
      : progressRatio >= 0.82 || hasClimaxOrLight
      ? "resolution"
      : hasNoLightOrDarkness || bestPose === "war_charge"
      ? "turning_point"
      : "progression";

  return {
    pose: bestPose,
    arcRole,
    hasNoLightOrDarkness
  };
}

// ============================================================
// 11. اختيار الملابس مع تثبيت الاستمرارية
// ============================================================

function pickContextualDress(
  storyContext,
  arcRole,
  pose,
  archetype,
  index,
  prevDress,
  lockedDress,
  normText
) {
  const explicitChange = isExplicitDressChange(normText);

  // تغيير صريح في الملابس يسمح بإعادة اختيار الزي
  if (explicitChange) {
    lockedDress = null;
  } else if (lockedDress && VALID_DRESSES.has(lockedDress)) {
    return lockedDress;
  }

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
  } else if (
    pose === "scholar_scroll" ||
    pose === "strategist_plan"
  ) {
    dress = "thobe";
  } else if (
    storyContext === "daily" ||
    archetype === "modern_thinker"
  ) {
    dress = index % 2 === 0 ? "hoodie" : "shirt";
  } else {
    const pool =
      LEXICON[storyContext]?.dresses ||
      LEXICON.history.dresses;

    dress = pool[index % pool.length];
  }

  // عند تغيير الزي صراحةً، لا نفرض الزي السابق
  if (!explicitChange && prevDress && dress !== prevDress) {
    dress = prevDress;
  }

  return VALID_DRESSES.has(dress) ? dress : "thobe";
}

// ============================================================
// 12. اختيار الخلفية
// ============================================================

function pickContextualBg(
  arcRole,
  pose,
  index,
  prevBg,
  hasNoLightOrDarkness,
  unitMeta
) {
  if (unitMeta?.bgHint) return unitMeta.bgHint;

  if (hasNoLightOrDarkness) {
    return index % 2 === 0 ? "night" : "navy";
  }

  const roleBgMap = {
    setup: "peach",
    progression: "cream",
    turning_point:
      pose === "frozen_time" ? "sand" : "peach",
    inquiry: "navy",
    resolution: index > 0 ? "night" : "cream"
  };

  let bg = roleBgMap[arcRole] || "cream";

  if (
    prevBg &&
    LIGHT_BGS.has(bg) === LIGHT_BGS.has(prevBg) &&
    bg === prevBg
  ) {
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

// ============================================================
// 13. اختيار الكاميرا
// ============================================================

function pickContextualCamera(
  arcRole,
  pose,
  index,
  prevCam,
  unitMeta
) {
  if (unitMeta?.cameraHint) return unitMeta.cameraHint;

  if (pose === "war_charge" || pose === "sword_salute") {
    return "punch_in";
  }

  if (
    pose === "siege_watch" ||
    pose === "victory_raise"
  ) {
    return "dramatic_pull";
  }

  const roleCamMap = {
    setup: "zoom_in",
    progression: index % 2 === 0 ? "pan_right" : "pan_left",
    turning_point: "punch_in",
    inquiry: "dramatic_pull",
    resolution: "zoom_in"
  };

  let camera = roleCamMap[arcRole] || "zoom_in";

  if (camera === prevCam) {
    camera = camera === "zoom_in" ? "pan_right" : "zoom_in";
  }

  return camera;
}

// ============================================================
// 14. نوع اللقطة ومكان التصوير
// ============================================================

function resolveShotType(
  unitMeta,
  context,
  normText,
  index,
  total
) {
  if (unitMeta?.shotType) return unitMeta.shotType;

  if (
    index === 0 ||
    /(ساح|معرك|جيش|صفوف|ميدان|افق)/.test(normText)
  ) {
    return "wide_establishing";
  }

  if (
    context.pose === "deep_question" ||
    /(وجه|عين|نظر|همس|تساؤل)/.test(normText)
  ) {
    return "medium_close";
  }

  if (
    unitMeta?.hasHorse ||
    context.pose === "war_charge" ||
    context.pose === "active_walk"
  ) {
    return "tracking_follow";
  }

  if (index === total - 1) {
    return "dramatic_wide";
  }

  return "medium_shot";
}

function resolveLocationType(
  unitMeta,
  normText,
  storyContext
) {
  if (unitMeta?.locationType) {
    return unitMeta.locationType;
  }

  if (/(خيم|داخل خيم|فراش|سقف الخيم)/.test(normText)) {
    return "tent_interior";
  }

  if (
    /(ساح القتال|معرك|ميدان القتال|قتال|هجوم|سيوف)/.test(
      normText
    )
  ) {
    return "battlefield";
  }

  if (/(معسكر|خيام|جنود|صفوف|استعداد)/.test(normText)) {
    return "camp_exterior";
  }

  if (/(مسجد|فجر|صلاه)/.test(normText)) {
    return "mosque";
  }

  if (/(بيت|بيوت|مدين|شارع|غرف|ميكروباص|محط)/.test(normText)) {
    return "city";
  }

  return storyContext === "military" ? "camp_exterior" : "desert";
}

// ============================================================
// 15. تقدير الاهتزاز السينمائي
// ============================================================

function resolveCameraShake(context, hasHorse) {
  if (
    context.pose === "war_charge" ||
    hasHorse
  ) {
    return 4.2;
  }

  if (
    context.pose === "sword_salute" ||
    context.pose === "shield_guard"
  ) {
    return 2.2;
  }

  if (context.arcRole === "turning_point") {
    return context.pose === "wake_surprise" ? 4.0 : 1.5;
  }

  return 0;
}

// ============================================================
// 16. الكلاس الرئيسي لتحليل القصة
// ============================================================

export class StoryIntelligence {
  constructor() {
    this.lastSummary = null;
  }

  analyzeStory(
    rawText,
    template = DEFAULT_TEMPLATE
  ) {
    const units = splitStoryIntoUnits(rawText);

    const items = units.length
      ? units
      : [
          {
            text: "تبدأ الحكاية/ حين يتغير *المعنى*",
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

    const fullPlain = items
      .map((unit) => unit.text)
      .join(" ");

    const storyContext = detectStoryContext(
      fullPlain,
      template
    );

    const total = items.length;

    const beatsMeta = items.map((unit, index) => {
      const norm = cleanStoryText(unit.text);

      const progress =
        total <= 1 ? 0 : index / (total - 1);

      const isQuestion =
        /[؟?]|ليه|ازاي|كيف|لماذا|ماذا|هل|متي|اين|كم/.test(norm);

      const isDarkMood =
        /(لا يوجد نور|بلا نور|مفيش نور|ظلام|مظلم|عتم|ليل|مطف)/.test(
          norm
        );

      const isCrowd =
        (Array.isArray(unit.castRoles) &&
          unit.castRoles.includes("soldiers")) ||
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
      hasQuestions: beatsMeta.some((beat) => beat.isQuestion),
      hasDarkScenes: beatsMeta.some((beat) => beat.isDarkMood),
      hasHorseScenes: beatsMeta.some(
        (beat) => beat.unitMeta?.hasHorse
      ),
      hasInteriorScenes: beatsMeta.some(
        (beat) => beat.unitMeta?.interiorMode
      ),
      hasCrowdScenes: beatsMeta.some(
        (beat) => beat.isCrowd
      )
    };

    return {
      storyContext,
      beatsMeta,
      summary: this.lastSummary
    };
  }
}

const storyIntelligence = new StoryIntelligence();

// ============================================================
// 17. بناء المشاهد النهائية
// ============================================================

export function buildNarrativeBeats(
  rawText,
  options = {}
) {
  const {
    reorderByArc = false,
    defaultDurationPerWord = 0.42,
    previousBeats = [],
    template = DEFAULT_TEMPLATE
  } = options;

  const { storyContext, beatsMeta } =
    storyIntelligence.analyzeStory(rawText, template);

  const ordered = reorderByArc
    ? [...beatsMeta].sort((a, b) => {
        const rank = (item) => {
          if (item.isQuestion) return 2;
          if (item.act === "climax_resolution") return 3;
          return item.rawIndex === 0 ? 0 : 1;
        };

        return (
          rank(a) - rank(b) ||
          a.rawIndex - b.rawIndex
        );
      })
    : beatsMeta;

  const createdBeats = [];

  let curTime = 0;
  let prevState = null;
  let prevBg = null;
  let prevCam = null;
  let prevArchetype = null;
  let stickyArchetype = null;
  let lockedDress = null;
  let prevLocation = null;

  for (let index = 0; index < ordered.length; index++) {
    const item = ordered[index];

    const prevBeat = previousBeats[index] || {};
    const prevCreated = createdBeats[index - 1] || null;
    const unitMeta = item.unitMeta || {};

    // --------------------------------------------------------
    // تحليل وضعية المشهد
    // --------------------------------------------------------

    const context = analyzeBeatContext(
      item.text,
      item.norm,
      index,
      ordered.length,
      prevState,
      storyContext,
      unitMeta
    );

    // --------------------------------------------------------
    // تحديد الشخصية
    // --------------------------------------------------------

    const detectedArchetype = detectCharacterArchetype(
      item.norm,
      context.pose,
      storyContext,
      index,
      prevArchetype
    );

    if (
      !stickyArchetype &&
      /قائد|القائد|فارس|رحال|عالم/.test(item.norm)
    ) {
      stickyArchetype = detectedArchetype;
    }

    const savedArchetype = getValidArchetype(
      prevBeat.archetype
    )
      ? prevBeat.archetype
      : null;

    const archetype =
      savedArchetype ||
      stickyArchetype ||
      detectedArchetype;

    // --------------------------------------------------------
    // تحديد الملابس
    // --------------------------------------------------------

    const explicitDressChange = isExplicitDressChange(
      item.norm
    );

    let dress;

    if (
      prevBeat.dress &&
      VALID_DRESSES.has(prevBeat.dress)
    ) {
      dress = prevBeat.dress;
    } else {
      dress = pickContextualDress(
        storyContext,
        context.arcRole,
        context.pose,
        archetype,
        index,
        prevCreated?.dress || null,
        lockedDress,
        item.norm
      );
    }

    // عند وجود تغيير صريح، يتم تحديث القفل بالزي الجديد
    if (!lockedDress || explicitDressChange) {
      lockedDress = dress;
    }

    // --------------------------------------------------------
    // تحديد الخلفية والكاميرا
    // --------------------------------------------------------

    const bg =
      prevBeat.bg && prevBeat.bg !== "auto"
        ? prevBeat.bg
        : pickContextualBg(
            context.arcRole,
            context.pose,
            index,
            prevBg,
            context.hasNoLightOrDarkness ||
              item.isDarkMood,
            unitMeta
          );

    const camera =
      prevBeat.camera && prevBeat.camera !== "auto"
        ? prevBeat.camera
        : pickContextualCamera(
            context.arcRole,
            context.pose,
            index,
            prevCam,
            unitMeta
          );

    // --------------------------------------------------------
    // تحديد مواصفات التصوير
    // --------------------------------------------------------

    const shotType = resolveShotType(
      unitMeta,
      context,
      item.norm,
      index,
      ordered.length
    );

    const locationType = resolveLocationType(
      unitMeta,
      item.norm,
      storyContext
    );

    const interiorMode = Boolean(
      unitMeta.interiorMode ||
      locationType === "tent_interior"
    );

    const hasHorse = Boolean(
      unitMeta.hasHorse ||
      /(حصان|فرس|جواد|يمتط|يركب|صهوه)/.test(item.norm)
    );

    const castRoles = Array.isArray(unitMeta.castRoles)
      ? [...unitMeta.castRoles]
      : item.isCrowd
      ? ["leader", "soldiers"]
      : ["leader"];

    // --------------------------------------------------------
    // تسلسل الحركة
    // --------------------------------------------------------

    const actionSequence = buildDefaultActions(
      context.pose,
      unitMeta.actionBeat || null,
      hasHorse,
      locationType
    );

    // --------------------------------------------------------
    // حساب مدة اللقطة والتوقيت
    // --------------------------------------------------------

    const words = getWordCount(item.text);

    const roleFactor =
      context.arcRole === "turning_point" ||
      context.arcRole === "resolution"
        ? 1.15
        : 1.0;

    const computedDuration = Number(
      Math.max(
        2.0,
        (
          words * defaultDurationPerWord + 1.1
        ) * roleFactor
      ).toFixed(2)
    );

    const duration =
      Number.isFinite(Number(prevBeat.d)) &&
      Number(prevBeat.d) > 0
        ? Number(prevBeat.d)
        : computedDuration;

    const startTime = Number(curTime.toFixed(2));

    curTime = Number(
      (curTime + duration).toFixed(2)
    );

    // --------------------------------------------------------
    // الانتقال بين اللقطات
    // --------------------------------------------------------

    const previousLocation =
      prevCreated?.locationType ??
      prevLocation ??
      previousBeats[index - 1]?.locationType ??
      null;

    const previousBackground =
      prevCreated?.bg ??
      previousBeats[index - 1]?.bg ??
      prevBg;

    const computedTransition =
      index === 0
        ? "cut"
        : previousLocation &&
          locationType !== previousLocation
        ? "wipe"
        : previousBackground &&
          DARK_BGS.has(bg) !==
            DARK_BGS.has(previousBackground)
        ? "wipe"
        : "iris";

    const transition =
      prevBeat.tr && prevBeat.tr !== "auto"
        ? prevBeat.tr
        : computedTransition;

    // --------------------------------------------------------
    // الاهتزاز
    // --------------------------------------------------------

    const shake =
      Number.isFinite(Number(prevBeat.shake))
        ? Number(prevBeat.shake)
        : resolveCameraShake(context, hasHorse);

    // --------------------------------------------------------
    // معلومات الاستمرارية
    // --------------------------------------------------------

    const sameCharacter =
      index > 0 &&
      archetype === (prevCreated?.archetype || prevArchetype);

    const sameClothing =
      index > 0 &&
      dress === (prevCreated?.dress || lockedDress);

    const sameEnvironment =
      index > 0 &&
      locationType === previousLocation;

    // --------------------------------------------------------
    // بناء المشهد النهائي
    // --------------------------------------------------------

    const beat = {
      id:
        prevBeat.id ||
        `shot_${String(index + 1).padStart(3, "0")}`,

      t: startTime,
      d: duration,

      text: item.text,

      pose: context.pose,
      archetype,
      dress,
      bg,
      camera,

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
      isDarkNarrative:
        context.hasNoLightOrDarkness ||
        item.isDarkMood,

      continuity: {
        preserveCharacter: true,
        preserveClothing: true,
        preserveEnvironment: sameEnvironment,
        sameCharacter,
        sameClothing,
        sameLocation: sameEnvironment,
        previousShotId:
          prevCreated?.id ||
          previousBeats[index - 1]?.id ||
          null
      },

      tr: transition,
      shake
    };

    createdBeats.push(beat);

    // --------------------------------------------------------
    // تحديث حالة المشهد السابق
    // --------------------------------------------------------

    prevState = {
      pose: context.pose,
      arcRole: context.arcRole
    };

    prevBg = bg;
    prevCam = camera;
    prevArchetype = archetype;
    prevLocation = locationType;
  }

  return createdBeats;
}

// ============================================================
// 18. الحصول على ملخص آخر تحليل
// ============================================================

export function getLastStorySummary() {
  return storyIntelligence.lastSummary;
}
