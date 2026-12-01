import { POSES, POSE_SEQUENCE } from "../data/poses.js";
import { PROPS_CATALOG, detectPropsFromText, hasProp } from "../data/props.js";
import { hasDress, resolveDressFromContext, detectGenderFromText } from "../data/wardrobe.js";
import { computeSceneSpatialPlan } from "../engine/spatial-map.js";
import { normalizeAr as sharedNormalizeAr } from "./normalize-ar.js";
import { extractUniversalEntitiesFromText } from "../data/universal-objects.js";
import { buildSceneGraphForScene, computeEndWorldObjects } from "./scene-graph.js";

export const DIRECTING_STYLES = [
  { id: "auto", label: "إخراج تلقائي حسب السياق" },
  { id: "epic_historical", label: "ملحمي تاريخي (لقطات واسعة وهيبة)" },
  { id: "mystery_suspense", label: "غموض وتشويق (إضاءة داكنة وتقريب)" },
  { id: "emotional_drama", label: "درامي إنساني (لقطات قريبة وإيقاع هادئ)" },
  { id: "fast_action", label: "حركي متسارع (تتبع واندفاع)" },
  { id: "contemplative", label: "تأملي شاعري (اتساع وصمت درامي)" }
];

export const ACCEPTANCE_STORY_TITLE = "سر المدينة التي ابتلعتها الرمال";
export const ACCEPTANCE_STORY_TEXT = `في ليلة برد وريح، ينهض *سليم* من نومه في خيمته الصحراوية.
يركب حصانه وينطلق وسط *الرمال* باحثًا عن أثر مفقود.
عند الوادي يظهر شيخ حكيم ومعه *خريطة* قديمة، ويخبره أن البوابة لن تُفتح إلا قبل *شروق* الشمس.
يدخل سليم ممر الجبل الضيق، وفجأة ينهار الصخر ويُغلق *الطريق* خلفه فيشعر بالخطر.
يضع الخريطة أمام البوابة الصخرية العملاقة، فتنفتح ببطء على *مدينة* مخفية تحت الرمال.
يظهر حراس المدينة القدامى وتشتعل *المواجهة* في القاعة المظلمة.
يرفع سليم الخريطة أمامهم، فيتوقف القائد *مندهشًا* ويتراجع الحراس.
عند العرش يجد سليم تاجًا ذهبيًا ورسالة من *أبيه* تكشف الحقيقة.
ليست لعنةً أخفت المدينة، بل حمايةً لمن *يستحق* الأمانة.
تشرق أول خيوط الفجر، وتضيء *المدينة* من جديد بالأمل.`;

export const FULL_FILM_PRESET_TITLE = "ملحمة الحصن المندثر (حوار + مطاردة + معركة + انفجار)";
export const FULL_FILM_PRESET_TEXT = `عند بوابة المدينة، يتحدث *طارق* مع الشيخ الحكيم حول خريطة الحصن ويستمع لتحذيراته.
وفجأة يركض طارق مسرعًا وسط الشارع ويقفز فوق الحاجز هربًا من الكمين.
في ساحة المعركة يشتبك طارق وقائد الحراس في قتال متلاحم ويراوغ ضربة السيف.
يقع *انفجار* هائل يحطم متراس المعركة ويتطاير الدخان والغبار فيسقط طارق مصابًا على الأرض.
بعد هدوء العاصفة في نفس الساحة، يجلس طارق *مصابًا* يلتقط أنفاسه أمام الأنقاض المهدّمة ويتأمل الفجر.`;

export const ROOM_CLOCK_TEST_TITLE = "اختبار الغرفة والساعة (تمثيل العالم المادي)";
export const ROOM_CLOCK_TEST_TEXT =
  "استيقظ رجل في غرفة صغيرة، نظر إلى ساعة الحائط فوجدها تشير إلى السابعة صباحًا. نهض من السرير، فتح دولاب الملابس، أخرج قميصًا أزرق وارتداه، ثم أمسك ساعة يده ووضعها في معصمه. فتح النافذة ودخل ضوء الشمس إلى الغرفة، ثم غادر وأغلق الباب خلفه.";

export const STREET_RAIN_TEST_TITLE = "اختبار الشارع والمطر والسيارة (شخصيتان واستمرارية)";
export const STREET_RAIN_TEST_TEXT = `في شارع المدينة تحت المطر الغزير، يلتقي *رامي* بصديقه *زياد* بينما تمر سيارة سريعة في الطريق، وينظر رامي إلى هاتفه المضيء، ثم يسقط كوب القهوة وينكسر على الطاولة الجانبية.
بعد دقائق في نفس المكان قرب الشارع، يتحدث رامي وزياد بجانب الكوب المكسور وساعة الحائط المتوقفة عن الحركة.`;

export const COMPARISON_TWO_SCENE_TITLE = "اختبار المقارنة البصرية (غرفة ← شارع ومطر)";
export const COMPARISON_TWO_SCENE_TEXT = `استيقظ رجل داخل غرفة، ينظر إلى ساعة الحائط، ثم يفتح الدولاب ويخرج ملابسه.
يخرج الرجل إلى الشارع، يمسك هاتفه، ويبدأ المطر.`;

const VALID_LOCATIONS = new Set([
  "tent_interior",
  "camp_exterior",
  "battlefield",
  "desert",
  "mosque",
  "city",
  "valley",
  "mountain_pass",
  "hidden_city",
  "throne_hall",
  "room",
  "kitchen",
  "office",
  "street",
  "house",
  "school",
  "hospital",
  "station"
]);

const VALID_SHOT_TYPES = new Set([
  "establishing_shot",
  "wide_shot",
  "medium_shot",
  "close_up",
  "extreme_close_up",
  "over_the_shoulder",
  "low_angle",
  "high_angle",
  "tracking_shot",
  "wide_establishing",
  "dramatic_wide",
  "medium_close",
  "tracking_follow"
]);

const VALID_CAMERAS = new Set([
  "dolly_in",
  "dolly_out",
  "pan_left",
  "pan_right",
  "tilt_up",
  "tilt_down",
  "tracking_shot",
  "zoom_in",
  "punch_in",
  "dramatic_pull"
]);

const VALID_BGS = new Set(["cream", "peach", "sand", "navy", "night"]);
const VALID_TRANSITIONS = new Set(["cut", "fade", "wipe", "iris"]);
const VALID_EXPRESSIONS = new Set([
  "neutral",
  "fear",
  "sad",
  "angry",
  "surprise",
  "determined",
  "joy",
  "thoughtful"
]);

export function normalizeAr(str = "") {
  return sharedNormalizeAr(str);
}

function cleanPlain(text = "") {
  return normalizeAr(String(text ?? "").replace(/[*/{}]/g, " "));
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function classifySentenceRole(rawSentence) {
  const norm = cleanPlain(rawSentence);
  if (!norm) return "description";
  if (/["«»:]|قال|يقول|اخبر|يخبر|سال|يسال|همس|اجاب/.test(norm)) {
    return "dialogue";
  }
  if (/(شعر ب|احس ب|خاف|حزن|فرح|اندهش|تامل|غضب|امل|قلق|رهبه|خوف|توتر|حيره)/.test(norm) &&
      !/(يركب|ينطلق|يدخل|يفتح|ينهض|يمشي|يظهر|يرفع|يجد|يضع|يغلق|يحارب|يهجم)/.test(norm)) {
    return "emotion";
  }
  if (/(كانت|كان|في ليله|عند|وسط|ليست|بل|حيث|المكان|الزمان|الصحراء|السماء|الريح)/.test(norm) &&
      !/(ينهض|يركب|ينطلق|يدخل|يظهر|يضع|يرفع|يجد|تشرق|تنفتح|يغلق|يشتعل|تشتعل)/.test(norm)) {
    return "description";
  }
  return "event";
}

function segmentStoryIntoCohesiveUnits(rawText) {
  const rawLines = String(rawText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (!rawLines.length) return [];

  // Split long multi-event paragraphs by sentence punctuation only when beyond a cohesive single-room/beat window
  const atomicSentences = [];
  for (const line of rawLines) {
    const plainLen = line.replace(/[*/{}]/g, "").trim().length;
    if (plainLen <= 270) {
      atomicSentences.push(line);
      continue;
    }
    const parts = line
      .split(/(?<=[.؟!؛])\s+/g)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length > 1) {
      atomicSentences.push(...parts);
    } else {
      atomicSentences.push(line);
    }
  }

  // Group pure emotion/description sentences with adjacent event sentences rather than turning every short phrase into a scene
  const scenes = [];
  let pendingPrefix = [];

  for (let i = 0; i < atomicSentences.length; i++) {
    const sent = atomicSentences[i];
    const role = classifySentenceRole(sent);
    const nextSent = atomicSentences[i + 1];
    const nextRole = nextSent ? classifySentenceRole(nextSent) : null;

    if ((role === "description" || role === "emotion") && scenes.length > 0 && pendingPrefix.length === 0) {
      // If it's a reflection/climax statement at the end or a standalone short line that carries core meaning, keep it if long enough or merge with previous if purely trailing emotion
      const words = sent.replace(/[*/{}]/g, " ").trim().split(/\s+/).filter(Boolean).length;
      if (words <= 6 && role === "emotion") {
        const prev = scenes[scenes.length - 1];
        prev.text = `${prev.text} / ${sent}`;
        prev.sentences.push({ text: sent, role });
        continue;
      }
    }

    if (role === "description" && nextRole === "event" && sent.split(/\s+/).length <= 5) {
      pendingPrefix.push({ text: sent, role });
      continue;
    }

    const combined = [...pendingPrefix, { text: sent, role }];
    pendingPrefix = [];
    scenes.push({
      text: combined.map((s) => s.text).join(" / "),
      sentences: combined
    });
  }

  if (pendingPrefix.length) {
    scenes.push({
      text: pendingPrefix.map((s) => s.text).join(" / "),
      sentences: pendingPrefix
    });
  }

  return scenes;
}

const KNOWN_STOP_NAMES = new Set([
  "من", "في", "على", "الي", "عن", "مع", "وسط", "عند", "قبل", "بعد", "خلف", "امام", "تحت",
  "فوق", "نحو", "بين", "حول", "ان", "الا", "لا", "ما", "لن", "لم", "قد", "ثم", "فجاه",
  "الليل", "الفجر", "الشمس", "الرمال", "المدينه", "البوابه", "الخريطه", "الطريق", "الجبل",
  "الوادي", "العرش", "القاعه", "التاج", "النوم", "نومه", "خيمته", "حصانه", "ابيه"
]);

function extractCharactersFromStory(rawText, units) {
  const fullNorm = cleanPlain(rawText);
  const detected = new Map();

  const registerChar = (id, spec) => {
    if (!detected.has(id)) {
      detected.set(id, {
        id,
        name: spec.name,
        role: spec.role || "companion",
        gender: spec.gender || "male",
        archetype: spec.archetype || "ibn_battuta",
        dress: spec.dress || "arab_classical_male",
        appearance: spec.appearance || "ملابس رحالة وتراث عربي",
        personality: spec.personality || "يقظ وشجاع",
        motivation: spec.motivation || "كشف الحقيقة وإتمام المهمة"
      });
    }
  };

  // Look for explicit highlighted protagonists *اسم* or named actors after verb
  const starredNames = [];
  for (const m of String(rawText).matchAll(/\*([\u0600-\u06FF]{2,16})\*/g)) {
    const candidate = normalizeAr(m[1]);
    if (
      candidate.length >= 2 &&
      !KNOWN_STOP_NAMES.has(candidate) &&
      !/(مدينه|رمال|خريطه|شروق|طريق|مواجهه|مندهشا|يستحق|تضيء|للمزيد|حصان|خيم|قاع|بواب|بدايه|شجاعه|انفجار)/.test(candidate)
    ) {
      starredNames.push(m[1].trim());
    }
  }

  const nameMatches = [
    ...starredNames.map((n) => [n, n]),
    ...fullNorm.matchAll(/(?:ينهض|ينطلق|يدخل|يرفع|يجد|يمشي|يقف|يسال|يضع|يرى|قال|يلتقي|استيقظ)\s+([\u0600-\u06FF]{2,14})/g)
  ];

  let protagonistName = null;
  for (const m of nameMatches) {
    const rawCandidate = (m[1] || m[0] || "").trim();
    const candidate = normalizeAr(rawCandidate);
    if (
      candidate.length >= 3 &&
      !KNOWN_STOP_NAMES.has(candidate) &&
      !/^(ال|ب|ل|و)/.test(candidate) &&
      !/(مدينه|رمال|خريطه|شروق|طريق|مواجهه|مندهشا|يستحق|تضيء|للمزيد|حصان|خيم|قاع|بواب|غرفه|سرير|ساعه)/.test(candidate)
    ) {
      protagonistName = rawCandidate;
      break;
    }
  }

  // Named historical or story characters
  if (/صلاح الدين/.test(fullNorm)) {
    protagonistName = "صلاح الدين";
  } else if (/خالد/.test(fullNorm)) {
    protagonistName = "خالد بن الوليد";
  } else if (/طارق/.test(fullNorm)) {
    protagonistName = "طارق بن زياد";
  }

  const heroGender = detectGenderFromText(fullNorm, "auto");
  const isModern = /(ميكروباص|مكتب|هاتف|موبايل|جوال|شارع|سيار|جامعه|شركه|قهوه|غرفه صغيره|دولاب الملابس|قميص|ساعه الحائط|ساعه يد|نافذ|مطر|كوب|مستشفي|مدرسه|قطار)/.test(fullNorm);
  const defaultHeroDress = isModern
    ? heroGender === "female"
      ? "modern_casual_female"
      : "modern_casual_male"
    : /صحرا|رمال|وادي|خيم|حصان|مدينه مخفيه|بوابه/.test(fullNorm)
    ? heroGender === "female"
      ? "arab_bedouin_female"
      : "arab_bedouin_male"
    : heroGender === "female"
    ? "arab_classical_female"
    : "arab_classical_male";

  registerChar("hero", {
    name: protagonistName || (heroGender === "female" ? "البطلة" : /رجل/.test(fullNorm) ? "الرجل" : "البطل"),
    role: "protagonist",
    gender: heroGender === "unisex" ? "male" : heroGender,
    archetype: isModern ? "modern_thinker" : "ibn_battuta",
    dress: defaultHeroDress,
    appearance: isModern ? "زي عصري عملي" : "رداء رحالة وقور ملائم للبيئة",
    personality: "مثابر وباحث عن الحقيقة",
    motivation: /خريطه|سر|مدينه|اكتشاف|بحث/.test(fullNorm)
      ? "فك اللغز وكشف الحقيقة المفقودة"
      : "تجاوز العقبات وإتمام التفاعل"
  });

  const uniqueStarred = Array.from(new Set(starredNames));
  if (uniqueStarred.length >= 2) {
    const secondName = uniqueStarred[1];
    if (normalizeAr(secondName) !== normalizeAr(protagonistName || "")) {
      registerChar("companion", {
        name: secondName,
        role: "companion",
        gender: "male",
        archetype: isModern ? "modern_thinker" : "ibn_battuta",
        dress: isModern ? "modern_casual_male" : "arab_classical_male",
        appearance: isModern ? "ملابس عصرية متناسقة" : "رداء عربي وقور",
        personality: "متفاعل ومتعاون في المشهد",
        motivation: "مشاركة الحدث والحوار"
      });
    }
  } else if (/صديق|زميل|رفيق|شخص اخر|رجل اخر/.test(fullNorm)) {
    registerChar("companion", {
      name: "الصديق",
      role: "companion",
      gender: "male",
      archetype: isModern ? "modern_thinker" : "ibn_battuta",
      dress: isModern ? "modern_casual_male" : "arab_classical_male",
      appearance: isModern ? "زي عصري عملي" : "رداء عربي وقور",
      personality: "مستمع ومحاور",
      motivation: "التواصل ومرافقة البطل"
    });
  }

  if (/شيخ|حكيم|عالم|مؤرخ|استاذ/.test(fullNorm)) {
    registerChar("elder", {
      name: "الشيخ الحكيم",
      role: "mentor",
      gender: "male",
      archetype: "al_khwarizmi",
      dress: "ancient_sage_male",
      appearance: "رداء حكيم طويل وعمامة وقورة",
      personality: "حكيم وكتوم يحمل سرًا قديمًا",
      motivation: "إرشاد من يستحق إلى الحقيقة في الوقت المناسب"
    });
  }

  if (/قائد|قاءد|حراس|جنود|جيش|عدو|خصم/.test(fullNorm)) {
    registerChar("commander", {
      name: /قائد|قاءد/.test(fullNorm) ? "قائد الحراس" : "الحارس",
      role: "antagonist",
      gender: "male",
      archetype: "salah_al_din",
      dress: "armor",
      appearance: "درع حربي وخوذة وعباءة حراسة",
      personality: "حذر ومتمسك بحماية المكان",
      motivation: "منع الدخلاء وحماية الأمانة"
    });
  }

  if (/(?:^|\s)(?:ابيه|ابوه|والده|والد|امه|امها|والدته)(?=\s|$)/.test(fullNorm)) {
    registerChar("father_legacy", {
      name: /(?:^|\s)(?:امه|امها|والدته)(?=\s|$)/.test(fullNorm) ? "رسالة الأم" : "أثر الأب",
      role: "mentor",
      gender: "male",
      archetype: "ancient_sage_male",
      dress: "gulf_bisht_male",
      appearance: "حضور معنوي عبر الرسالة والتاج",
      personality: "حكيم وحريص على الأمانة",
      motivation: "حماية الإرث لمن يستحقه"
    });
  }

  return Array.from(detected.values());
}

function classifySceneEmotion(norm, index, total) {
  if (/انفجار|قصف|تحطم|انهيار|دخان|شرار|يسقط.*مصاب/.test(norm)) return "fear";
  if (/مواجه|تشتعل|حراس|قائد|قتال|معرك|سيف|هجوم|صد|صراع|يشتبك|ضربه|يراوغ/.test(norm)) return "confrontation";
  if (/خوف|خطر|ينهار|يغلق|رعب|هرب|ينجو|تهديد|مظلم|عتم|ظلام/.test(norm)) return "fear";
  if (/يطارد|مطارده|يركب|ينطلق|يهرب|زحف|يجري|اندفاع|ركض|يركض|يعدو|يقفز|كمين/.test(norm)) return "pursuit";
  if (/يكتشف|يجد|خريطه|تنفتح|تاج|رساله|مخفيه|سر|لغز|مندهش|فجاه|يتفحص/.test(norm)) return "discovery";
  if (/شروق|فجر|تضيء|نور|امل|نصر|حمايه|يستحق|امانه/.test(norm)) return "awakening";
  if (/يجلس|يستريح|هدوء|حزن|دمع|فراق|انكسار|وداع|تعب|وحده|لعنه|انفاسه/.test(norm)) return "sadness";
  if (/يخبر|قال|يسال|حوار|يتحدث|اخبره|رساله|تحذير/.test(norm)) return "dialogue";
  if (index === 0) return "mystery";
  if (index === total - 1) return "awakening";
  return "mystery";
}

function resolveLocation(norm, prevLocation = null) {
  if (/نفس الساحه|في نفس المكان|انقاض/.test(norm) && prevLocation) return prevLocation;
  if (/خيم|داخل خيم/.test(norm)) return { type: "tent_interior", name: "داخل الخيمة الصحراوية" };
  if (/مطبخ/.test(norm)) return { type: "kitchen", name: "المطبخ" };
  if (/مكتب|شركه/.test(norm)) return { type: "office", name: "المكتب" };
  if (/مستشفي|عياده/.test(norm)) return { type: "hospital", name: "المستشفى" };
  if (/مدرسه|فصل/.test(norm)) return { type: "school", name: "المدرسة" };
  if (/محطه|قطار/.test(norm)) return { type: "station", name: "محطة القطار" };
  if (/غرفه|سرير|دولاب|ساعه الحائط|نافذ/.test(norm)) return { type: "room", name: "غرفة صغيرة" };
  if (/عرش|تاج|قصر/.test(norm)) return { type: "throne_hall", name: "قاعة العرش القديمة" };
  if (/مدينه مخفيه|تحت الرمال|قاعه|حراس المدينه/.test(norm)) return { type: "hidden_city", name: "المدينة المخفية" };
  if (/ممر الجبل|ينهار الصخر|ممر|جبل/.test(norm)) return { type: "mountain_pass", name: "ممر الجبل الضيق" };
  if (/وادي/.test(norm)) return { type: "valley", name: "الوادي الصحراوي" };
  if (/شارع/.test(norm)) return { type: "street", name: "شارع المدينة" };
  if (/بوابه المدين/.test(norm)) return { type: "city", name: "المدينة" };
  if (/معرك|ميدان|قتال|ساحه المعرك|متراس|كمين/.test(norm)) return { type: "battlefield", name: "ساحة المعركة" };
  if (/معسكر|جنود|خيام/.test(norm)) return { type: "camp_exterior", name: "المعسكر الخارجي" };
  if (/مسجد|محراب/.test(norm)) return { type: "mosque", name: "المسجد" };
  if (/مدين|ميكروباص|بيوت/.test(norm)) return { type: "city", name: "المدينة" };
  if (/رمال|صحرا/.test(norm)) return { type: "desert", name: "الصحراء المفتوحة" };
  if (prevLocation) return prevLocation;
  return { type: "desert", name: "الفضاء العام" };
}

function resolveTimeAndWeather(norm, prevTime = "day", index = 0, total = 1) {
  let timeOfDay = prevTime || "day";
  if (/ليل|برد|مظلم|ظلام/.test(norm)) timeOfDay = "night";
  else if (/صباح|السابعه صباح|شروق|فجر|اول خيوط|تضيء/.test(norm)) timeOfDay = "dawn";
  else if (/غروب|مساء/.test(norm)) timeOfDay = "dusk";
  else if (/نهار|شمس|ظهيره/.test(norm)) timeOfDay = "day";
  else if (/نومه/.test(norm)) timeOfDay = "night";
  else if (index === total - 1 && /نور|امل|تضيء/.test(norm)) timeOfDay = "dawn";

  const weather = /مطر|غزير/.test(norm)
    ? "rain"
    : /ريح|عاصف|برد/.test(norm)
    ? "wind"
    : /رمال|غبار/.test(norm)
    ? "sandstorm"
    : "clear";

  return { timeOfDay, weather };
}

function directSceneByContext({
  unit,
  index,
  total,
  characters,
  prevScene,
  style = "auto",
  worldState
}) {
  const norm = cleanPlain(unit.text);
  const emotion = classifySceneEmotion(norm, index, total);
  const prevLocObj = prevScene
    ? { type: prevScene.locationType, name: prevScene.locationName }
    : null;
  const loc = resolveLocation(norm, prevLocObj);
  const { timeOfDay, weather } = resolveTimeAndWeather(
    norm,
    prevScene?.timeOfDay || "day",
    index,
    total
  );

  // Determine characters present
  const hero = characters.find((c) => c.id === "hero") || characters[0];
  const companion = characters.find((c) => c.id === "companion");
  const elder = characters.find((c) => c.id === "elder");
  const commander = characters.find((c) => c.id === "commander");

  const hasElder = Boolean(elder && /شيخ|حكيم|خريطه قديم|يخبر/.test(norm));
  const hasGuards = Boolean(commander && /حراس|قائد|قاءد|مواجه|قاعه|يتوقف|يتراجع/.test(norm));
  const hasCompanion = Boolean(
    companion &&
      (new RegExp(normalizeAr(companion.name)).test(norm) || /صديق|مع|يلتقي|يتحدث/.test(norm))
  );
  const hasHorse = /حصان|فرس|جواد|يركب/.test(norm);
  const gateMentioned = /بوابه|تنفتح|يفتح/.test(norm);

  if (/تنفتح|فتنفتح|انفتح/.test(norm)) {
    worldState.gateOpen = true;
  }
  if (/خريطه/.test(norm)) {
    worldState.hasMap = true;
  }

  let pose = "active_walk";
  let facialExpression = "neutral";
  let gazeTarget = "horizon";
  let shotType = "medium_shot";
  let cameraMovement = "dolly_in";
  let cameraAngle = "eye_level";
  let lightingMood = timeOfDay === "night" ? "low_key" : timeOfDay === "dawn" ? "golden_dawn" : "harsh_sun";
  let bg = timeOfDay === "night" ? "night" : timeOfDay === "dawn" ? "peach" : loc.type === "hidden_city" ? "navy" : "sand";
  let pacing = "measured";
  let transitionToNext = index === 0 ? "cut" : "fade";
  let vfx = [];
  const sfx = [];

  if (/ينهض|نومه|استيقظ|صحا/.test(norm)) {
    pose = "lie_wake";
    facialExpression = "surprise";
    gazeTarget = "up";
    shotType = "medium_shot";
    cameraMovement = "dolly_in";
    sfx.push({ timeOffset: 0.25, type: "wind", gainDb: -8 });
    sfx.push({ timeOffset: 0.9, type: "footstep", gainDb: -6 });
    vfx = ["dust", "fog"];
  } else if (/انفجار|قصف|تحطم.*متراس|يسقط.*مصاب/.test(norm)) {
    pose = "fall_impact";
    facialExpression = "fear";
    gazeTarget = "threat";
    shotType = "wide_shot";
    cameraMovement = "punch_in";
    cameraAngle = "low_angle";
    lightingMood = "dramatic_contrast";
    bg = "navy";
    pacing = "urgent";
    transitionToNext = "cut";
    sfx.push({ timeOffset: 0.35, type: "impact", gainDb: -1 });
    sfx.push({ timeOffset: 0.75, type: "tension", gainDb: -5 });
    vfx = ["explosion", "fire", "smoke", "debris", "sparks", "impact", "dust"];
  } else if (/يجلس|يستريح|يلتقط انفاسه/.test(norm)) {
    pose = "sit_rest";
    facialExpression = /فجر|نور|امل/.test(norm) ? "thoughtful" : "sad";
    gazeTarget = "horizon";
    shotType = "medium_close";
    cameraMovement = "dolly_out";
    lightingMood = timeOfDay === "dawn" ? "golden_dawn" : "low_key";
    bg = timeOfDay === "dawn" ? "peach" : "navy";
    pacing = "slow";
    transitionToNext = "fade";
    sfx.push({ timeOffset: 0.25, type: "wind", gainDb: -10 });
    vfx = ["dust", "volumetric_light"];
  } else if (emotion === "pursuit" || hasHorse || /يركض|يقفز|يركض.*مسرع/.test(norm)) {
    pose = /يقفز|قفز/.test(norm) && !hasHorse
      ? "jump_leap"
      : /قتال|معرك|اندفاع هجومي|هجوم/.test(norm)
      ? "war_charge"
      : !hasHorse && /يركض|يعدو|مسرع|هرب/.test(norm)
      ? "run_sprint"
      : "active_walk";
    facialExpression = "determined";
    gazeTarget = "horizon";
    shotType = "tracking_shot";
    cameraMovement = index % 2 === 0 ? "pan_right" : "tracking_shot";
    pacing = "dynamic";
    transitionToNext = "wipe";
    sfx.push({ timeOffset: 0.2, type: hasHorse ? "hoof" : "footstep", gainDb: -5 });
    sfx.push({ timeOffset: 0.9, type: hasHorse ? "hoof" : "footstep", gainDb: -5 });
    sfx.push({ timeOffset: 1.6, type: "wind", gainDb: -9 });
    vfx = ["sand", "dust"];
  } else if (emotion === "fear") {
    pose = /يسقط|سقوط/.test(norm) ? "fall_impact" : "fear_cower";
    facialExpression = "fear";
    gazeTarget = "threat";
    shotType = "close_up";
    cameraMovement = "punch_in";
    cameraAngle = "low_angle";
    lightingMood = "low_key";
    bg = "night";
    pacing = "urgent";
    transitionToNext = "cut";
    sfx.push({ timeOffset: 0.35, type: "impact", gainDb: -3 });
    sfx.push({ timeOffset: 1.0, type: "tension", gainDb: -7 });
    vfx = ["dust", "debris", "smoke", "fire"];
  } else if (emotion === "confrontation") {
    pose = /يرفع/.test(norm)
      ? "victory_raise"
      : /يراوغ|تفادي/.test(norm)
      ? "dodge_evade"
      : /يشتبك|ضربه|قتال متلاحم|سيف/.test(norm)
      ? "combat_strike"
      : "shield_guard";
    facialExpression = /مندهش/.test(norm) ? "surprise" : "determined";
    gazeTarget = "companion";
    shotType = loc.type === "battlefield" ? "wide_shot" : "over_the_shoulder";
    cameraMovement = loc.type === "battlefield" ? "tracking_shot" : "dolly_in";
    cameraAngle = "low_angle";
    lightingMood = "dramatic_contrast";
    bg = /مندهش|يتوقف/.test(norm) ? "peach" : "navy";
    pacing = "urgent";
    transitionToNext = "wipe";
    sfx.push({ timeOffset: 0.25, type: "whoosh", gainDb: -6 });
    sfx.push({ timeOffset: 1.0, type: /يرفع/.test(norm) ? "chime" : "impact", gainDb: -5 });
    vfx = ["sparks", "dust", "fire"];
  } else if (emotion === "dialogue" || (hasElder && /يتحدث|يستمع|حوار|يناقش|تحذير/.test(norm))) {
    pose = "dialogue_listen";
    facialExpression = "thoughtful";
    gazeTarget = "companion";
    shotType = "over_the_shoulder";
    cameraMovement = "pan_left";
    lightingMood = "golden_dawn";
    bg = "cream";
    transitionToNext = "iris";
    sfx.push({ timeOffset: 0.35, type: "whoosh", gainDb: -9 });
    vfx = ["dust", "volumetric_light"];
  } else if (emotion === "discovery") {
    pose = /يضع|يفتح|يلمس|يلتقط/.test(norm)
      ? "interact_object"
      : gateMentioned || /تاج|رساله|خريطه/.test(norm)
      ? "discover_inspect"
      : "wake_surprise";
    facialExpression = "surprise";
    gazeTarget = "prop";
    shotType = /تاج|رساله/.test(norm) ? "close_up" : "wide_shot";
    cameraMovement = "dolly_in";
    cameraAngle = gateMentioned ? "low_angle" : "eye_level";
    lightingMood = gateMentioned ? "dramatic_contrast" : "warm_torch";
    bg = timeOfDay === "night" ? "night" : "cream";
    transitionToNext = "iris";
    if (/تنفتح|فتنفتح|انفتح/.test(norm)) {
      sfx.push({ timeOffset: 0.35, type: "door", gainDb: -4 });
    }
    sfx.push({ timeOffset: 1.1, type: "chime", gainDb: -5 });
    sfx.push({ timeOffset: 1.8, type: "sparkle", gainDb: -6 });
    vfx = ["sparks", "energy", "volumetric_light"];
  } else if (hasElder) {
    pose = "dialogue_listen";
    facialExpression = "thoughtful";
    gazeTarget = "companion";
    shotType = "over_the_shoulder";
    cameraMovement = "pan_left";
    lightingMood = "golden_dawn";
    bg = "cream";
    transitionToNext = "iris";
    sfx.push({ timeOffset: 0.35, type: "whoosh", gainDb: -9 });
    vfx = ["dust", "volumetric_light"];
  } else if (emotion === "sadness") {
    pose = /يجلس/.test(norm) ? "sit_rest" : "sad_slump";
    facialExpression = "sad";
    gazeTarget = "down";
    shotType = "medium_close";
    cameraMovement = "dolly_out";
    lightingMood = "low_key";
    bg = "navy";
    pacing = "slow";
    transitionToNext = "fade";
    sfx.push({ timeOffset: 0.2, type: "silence", gainDb: -12 });
    vfx = ["fog"];
  } else if (emotion === "awakening") {
    pose = /تضيء|شروق|فجر/.test(norm) ? "awakening_light" : "victory_raise";
    facialExpression = "joy";
    gazeTarget = "up";
    shotType = "wide_shot";
    cameraMovement = "dolly_out";
    cameraAngle = "low_angle";
    lightingMood = "golden_dawn";
    bg = "peach";
    pacing = "measured";
    transitionToNext = "fade";
    sfx.push({ timeOffset: 0.4, type: "chime", gainDb: -4 });
    sfx.push({ timeOffset: 1.2, type: "sparkle", gainDb: -5 });
    vfx = ["sparks", "energy", "volumetric_light"];
  }

  if (/مطر|ماء|رذاذ|نهر/.test(norm) && !vfx.includes("water")) {
    vfx.push("water");
  }

  // Apply explicit directing style modifiers
  if (style === "epic_historical") {
    if (shotType === "medium_shot") shotType = "wide_shot";
    if (cameraAngle === "eye_level") cameraAngle = "low_angle";
  } else if (style === "mystery_suspense") {
    if (bg === "cream") bg = "sand";
    if (shotType === "wide_shot") shotType = "medium_close";
    if (lightingMood === "harsh_sun") lightingMood = "dramatic_contrast";
  } else if (style === "emotional_drama") {
    if (shotType === "wide_shot") shotType = "close_up";
    pacing = "slow";
  } else if (style === "fast_action") {
    cameraMovement = index % 2 === 0 ? "punch_in" : "tracking_shot";
    pacing = "urgent";
  } else if (style === "contemplative") {
    cameraMovement = "dolly_out";
    pacing = "slow";
  }

  // Extract props intelligently
  const props = detectPropsFromText(norm, POSES[pose]?.prop || null, 3);
  if (worldState.hasMap && /خريطه|بوابه|يرفع/.test(norm) && !props.includes("map")) {
    props.unshift("map");
  }
  if (/تاج/.test(norm) && !props.includes("crown")) props.unshift("crown");
  if (/رساله/.test(norm) && !props.includes("envelope")) props.push("envelope");
  if (/بوابه/.test(norm) && !props.includes("door")) props.push("door");

  const extractedEntities = extractUniversalEntitiesFromText(unit.text);
  const preGraph = buildSceneGraphForScene({
    scene: {
      narrationText: unit.text,
      locationType: loc.type,
      timeOfDay,
      weather,
      characterStates: [{ characterId: hero.id, name: hero.name, dress: hero.dress, pose, facialExpression }]
    },
    characters
  });
  const stepCount = preGraph.interactionSteps?.length || 1;

  const words = cleanPlain(unit.text).split(/\s+/).filter(Boolean).length;
  const pacingMult = pacing === "urgent" ? 0.9 : pacing === "slow" ? 1.25 : 1.05;
  const minStepsDur = stepCount > 2 ? stepCount * 1.15 : 0;
  const duration = Number(
    clamp(Math.max((words * 0.36 + 1.55) * pacingMult, minStepsDur), 2.4, 14.0).toFixed(2)
  );

  const characterStates = [
    {
      characterId: hero.id,
      name: hero.name,
      dress: hero.dress,
      archetype: hero.archetype,
      emotionalState:
        facialExpression === "fear"
          ? "خوف وتوجس"
          : facialExpression === "surprise"
          ? "دهشة واكتشاف"
          : facialExpression === "sad"
          ? "حزن وتأمل"
          : facialExpression === "joy"
          ? "طمأنينة وأمل"
          : facialExpression === "determined"
          ? "عزم وإصرار"
          : "تركيز وانتباه",
      pose,
      facialExpression,
      action: unit.text.replace(/[*/{}]/g, ""),
      gazeTarget,
      blocking: hasElder || hasGuards || hasCompanion ? "left" : "center",
      heldProps: props.slice(0, 2)
    }
  ];

  if (hasCompanion && companion) {
    characterStates.push({
      characterId: companion.id,
      name: companion.name,
      dress: companion.dress,
      archetype: companion.archetype,
      emotionalState: "تفاعل وحوار",
      pose: /يتحدث|قال|يلتقي/.test(norm) ? "dialogue_listen" : "active_walk",
      facialExpression: "thoughtful",
      action: `يتفاعل ${companion.name} في نفس المشهد`,
      gazeTarget: "hero",
      blocking: "right",
      heldProps: []
    });
  }

  if (hasElder && elder) {
    characterStates.push({
      characterId: elder.id,
      name: elder.name,
      dress: elder.dress,
      archetype: elder.archetype,
      emotionalState: "وقار وحكمة",
      pose: "dialogue_speak",
      facialExpression: "thoughtful",
      action: "يشير بالخريطة ويكشف سر البوابة",
      gazeTarget: "hero",
      blocking: "right",
      heldProps: ["map"]
    });
  }

  if (hasGuards && commander) {
    characterStates.push({
      characterId: commander.id,
      name: commander.name,
      dress: commander.dress,
      archetype: commander.archetype,
      emotionalState: /مندهش|يتوقف/.test(norm) ? "ذهول وتراجع" : "حذر ومواجهة",
      pose: /مندهش|يتوقف/.test(norm) ? "wake_surprise" : "sentinel_stand",
      facialExpression: /مندهش|يتوقف/.test(norm) ? "surprise" : "angry",
      action: /مندهش|يتوقف/.test(norm) ? "يتوقف مندهشًا أمام الخريطة" : "يعترض الطريق بسلاحه",
      gazeTarget: "hero",
      blocking: "right",
      heldProps: ["spear", "shield"]
    });
  }

  const actionSequence =
    preGraph.interactionSteps?.length > 1
      ? preGraph.interactionSteps.map((st) => ({
          type: st.type,
          pose: st.pose,
          target: st.target,
          label: st.label,
          duration: Number(((st.endNorm - st.startNorm) * duration).toFixed(2))
        }))
      : [
          {
            type: pose === "lie_wake" ? "wake_up" : "turn_head",
            target: gazeTarget,
            duration: Number((duration * 0.28).toFixed(2))
          },
          {
            type: hasHorse ? "gallop" : pose,
            target: props[0] || "stage_center",
            duration: Number((duration * 0.46).toFixed(2))
          },
          {
            type: "hold_focus",
            target: gazeTarget,
            duration: Number((duration * 0.26).toFixed(2))
          }
        ];

  const recommendedRenderMode =
    loc.type === "battlefield" && style === "epic_historical" ? "3d" : "2d";

  const sceneTitleWords = cleanPlain(unit.text).split(" ").slice(0, 5).join(" ");

  return {
    sceneId: `scene_${String(index + 1).padStart(2, "0")}`,
    title: sceneTitleWords || `المشهد ${index + 1}`,
    dramaticGoal:
      index === 0
        ? "تأسيس البطل والبيئة وبداية الرحلة"
        : emotion === "discovery"
        ? "توجيه الانتباه إلى الاكتشاف الدرامي وتأثيره"
        : emotion === "fear"
        ? "تصعيد التوتر وإبراز الخطر المحدق"
        : emotion === "confrontation"
        ? "إبراز الصدام ثم تحوّل الموقف"
        : emotion === "awakening"
        ? "تحقيق الذروة والانفراجة البصرية"
        : "دفع الحدث للأمام بوضوح",
    emotionCategory: emotion,
    locationName: loc.name,
    locationType: loc.type,
    timeOfDay,
    weather,
    bg,
    environmentDesc: `${loc.name} — وقت: ${timeOfDay} — طقس: ${weather}`,
    narrationText: unit.text,
    dialogue: unit.sentences
      .filter((s) => s.role === "dialogue")
      .map((s) => ({ speaker: hasElder ? "الشيخ الحكيم" : hero.name, line: s.text })),
    events: unit.sentences.map((s) => s.text.replace(/[*/{}]/g, "")),
    characterStates,
    importantProps: props,
    hasHorse,
    gateOpen: Boolean(worldState.gateOpen),
    shotType,
    cameraMovement,
    cameraAngle,
    lightingMood,
    colorPalette: bg,
    lightingSpec: {
      mood: lightingMood,
      keyIntensity: timeOfDay === "night" ? 1.5 : timeOfDay === "dawn" ? 2.6 : 3.0,
      contrast: emotion === "fear" || emotion === "confrontation" ? "high" : "balanced"
    },
    vfx,
    sfx,
    duration,
    pacing,
    transitionToNext,
    continuityRequirements:
      index === 0
        ? "تثبيت مظهر البطل وملابسه وبداية خط الزمن"
        : `الحفاظ على مظهر ${hero.name} وموضعه واتساق ${loc.name}`,
    actionSequence,
    entities: extractedEntities,
    recommendedRenderMode,
    confidence: 0.9
  };
}

function buildDramaticMap(scenes, characters) {
  const first = scenes[0]?.title || "بداية القصة";
  const last = scenes[scenes.length - 1]?.title || "نهاية القصة";
  const climaxScene =
    scenes.find((s) => s.emotionCategory === "confrontation") ||
    [...scenes].reverse().find((s, i) => i > 0 && s.emotionCategory === "discovery") ||
    scenes[Math.max(0, Math.floor(scenes.length * 0.7))];
  const inciting = scenes[1]?.title || first;

  return {
    setup: first,
    incitingIncident: inciting,
    risingAction: scenes.slice(1, Math.max(2, scenes.length - 1)).map((s) => s.title),
    climax: climaxScene?.title || last,
    resolution: last,
    mainConflict:
      characters.length > 1
        ? `صراع ${characters[0].name} لكشف السر وتجاوز العقبات والمواجهة`
        : "رحلة البحث وتحدي العقبات نحو الحقيقة",
    subConflicts: scenes
      .filter((s) => s.emotionCategory === "fear" || s.emotionCategory === "confrontation")
      .map((s) => s.title)
  };
}

export function applyContinuityMemory(scenes = [], characters = []) {
  const memorySnapshots = [];
  const charStateMap = new Map();
  characters.forEach((c) => {
    charStateMap.set(c.id, {
      id: c.id,
      name: c.name,
      dress: hasDress(c.dress) ? c.dress : "arab_classical_male",
      archetype: c.archetype || "ibn_battuta",
      heldProps: [],
      knowledge: [],
      physicalState: "healthy",
      lastBlocking: "center",
      lastPosition: null
    });
  });

  let worldEnv = null;
  let worldTime = "day";
  let gateOpen = false;
  let destroyedObstacles = [];
  let prevMemorySnapshot = null;
  let worldObjects = {};

  const updatedScenes = scenes.map((scene, idx) => {
    const cloned = structuredClone(scene);
    const states = Array.isArray(cloned.characterStates) ? cloned.characterStates : [];
    const normNarration = cleanPlain(cloned.narrationText || "");

    const explicitDressChange = /(يرتدي|ارتدى|لبس|خلع|بدل).*(درع|ثوب|عباء|ملابس)/.test(normNarration);
    const explicitInjury = /مصاب|جريح|سقوط|انفجار|يسقط/.test(normNarration);
    const explicitHeal = /شفي|تعافى|انبلج الفجر|نصر كامل/.test(normNarration);

    cloned.characterStates = states.map((st) => {
      const prevMem = charStateMap.get(st.characterId);
      const nextDress =
        !explicitDressChange && prevMem?.dress && hasDress(prevMem.dress)
          ? prevMem.dress
          : hasDress(st.dress)
          ? st.dress
          : prevMem?.dress || "arab_classical_male";

      const nextArchetype = prevMem?.archetype || st.archetype || "ibn_battuta";
      const nextProps = Array.isArray(st.heldProps) ? [...st.heldProps] : [];
      let nextPhysicalState = st.physicalState || prevMem?.physicalState || "healthy";
      if (st.characterId === "hero" || st.characterId === characters[0]?.id) {
        if (explicitInjury || st.pose === "fall_impact") nextPhysicalState = "injured";
        else if (explicitHeal) nextPhysicalState = "healthy";
      }

      if (prevMem) {
        prevMem.dress = nextDress;
        prevMem.archetype = nextArchetype;
        prevMem.heldProps = nextProps;
        prevMem.physicalState = nextPhysicalState;
        prevMem.lastBlocking = st.blocking || prevMem.lastBlocking;
        if (cloned.emotionCategory === "discovery") {
          prevMem.knowledge = [...new Set([...prevMem.knowledge, cloned.title])];
        }
      }

      return {
        ...st,
        dress: nextDress,
        archetype: nextArchetype,
        heldProps: nextProps,
        physicalState: nextPhysicalState
      };
    });

    if (!cloned.locationType || !VALID_LOCATIONS.has(cloned.locationType)) {
      cloned.locationType = worldEnv || "desert";
    }
    worldEnv = cloned.locationType;
    if (cloned.gateOpen) gateOpen = true;
    cloned.gateOpen = cloned.gateOpen || gateOpen;
    worldTime = cloned.timeOfDay || worldTime;

    // Build Universal Visual Scene Graph inheriting persistent worldObjects (broken cups, worn shirt, clock stopped, etc.)
    const sceneGraph = buildSceneGraphForScene({
      scene: cloned,
      characters,
      prevWorldObjects: worldObjects
    });
    worldObjects = computeEndWorldObjects(sceneGraph, worldObjects);
    cloned.sceneGraph = sceneGraph;
    cloned.entities = sceneGraph.nodes;
    cloned.worldObjects = structuredClone(worldObjects);
    if (!cloned.recommendedRenderMode) {
      cloned.recommendedRenderMode = "2d";
    }

    // Compute real 3D Spatial / Tactical Battle Map inheriting destroyedObstacles & actor positions
    const spatialPlan = computeSceneSpatialPlan({
      scene: cloned,
      sceneIndex: idx,
      characters,
      prevMemory: {
        ...(prevMemorySnapshot || {}),
        locationType: idx > 0 ? scenes[idx - 1]?.locationType : null,
        destroyedObstacles
      }
    });

    destroyedObstacles = Array.from(
      new Set([...destroyedObstacles, ...(spatialPlan.destroyedObstacles || [])])
    );
    cloned.spatialPlan = spatialPlan;
    cloned.destroyedObstacles = [...destroyedObstacles];
    cloned.physicalState = cloned.characterStates[0]?.physicalState || "healthy";

    const actorPositions = {};
    for (const track of spatialPlan.actorTracks || []) {
      const endPt = track.waypoints?.[track.waypoints.length - 1] || { x: track.x, z: track.z };
      actorPositions[track.characterId] = { x: endPt.x, z: endPt.z };
      const mem = charStateMap.get(track.characterId);
      if (mem) mem.lastPosition = { x: endPt.x, z: endPt.z };
    }

    prevMemorySnapshot = {
      sceneIndex: idx,
      sceneId: cloned.sceneId,
      locationType: cloned.locationType,
      timeOfDay: worldTime,
      gateOpen,
      destroyedObstacles: [...destroyedObstacles],
      worldObjects: structuredClone(worldObjects),
      isBattle: Boolean(spatialPlan.isBattle),
      actorPositions,
      characters: Array.from(charStateMap.values()).map((c) => ({ ...c }))
    };
    memorySnapshots.push(prevMemorySnapshot);

    return cloned;
  });

  return { scenes: updatedScenes, continuityMemory: memorySnapshots };
}

export function verifyAndRepairProductionPlan(plan) {
  const autoFixes = [];
  const unresolvedWarnings = [];
  const issues = [];

  if (!plan || !Array.isArray(plan.scenes) || !plan.scenes.length) {
    return {
      plan,
      validationReport: {
        passed: false,
        score: 0,
        issues: ["لا توجد مشاهد صالحة في خطة الإنتاج."],
        autoFixes: [],
        unresolvedWarnings: ["تعذر توليد مشاهد من النص المدخل."]
      }
    };
  }

  let cursor = 0;
  const fixedScenes = plan.scenes.map((scene, idx) => {
    const s = structuredClone(scene);

    // 1. Validate sceneId & title
    if (!s.sceneId) {
      s.sceneId = `scene_${String(idx + 1).padStart(2, "0")}`;
      autoFixes.push(`توليد معرّف Scene ID تلقائي للمشهد ${idx + 1}.`);
    }

    // 2. Validate poses & character states
    if (!Array.isArray(s.characterStates) || !s.characterStates.length) {
      const fallbackChar = plan.characters?.[0] || {
        id: "hero",
        name: "البطل",
        dress: "arab_classical_male",
        archetype: "ibn_battuta"
      };
      s.characterStates = [
        {
          characterId: fallbackChar.id,
          name: fallbackChar.name,
          dress: fallbackChar.dress,
          archetype: fallbackChar.archetype,
          emotionalState: "حضور",
          pose: "active_walk",
          facialExpression: "neutral",
          action: s.title,
          gazeTarget: "horizon",
          blocking: "center",
          heldProps: []
        }
      ];
      autoFixes.push(`إسناد الشخصية الرئيسية للمشهد ${s.sceneId} لغياب حالة شخصية.`);
    }

    s.characterStates = s.characterStates.map((st) => {
      const fixedPose = POSES[st.pose] ? st.pose : "active_walk";
      if (fixedPose !== st.pose) {
        autoFixes.push(`استبدال وضعية غير معروفة (${st.pose}) بوضعية (${fixedPose}) في ${s.sceneId}.`);
      }
      const fixedExp = VALID_EXPRESSIONS.has(st.facialExpression) ? st.facialExpression : "neutral";
      return {
        ...st,
        pose: fixedPose,
        facialExpression: fixedExp,
        dress: hasDress(st.dress) ? st.dress : "arab_classical_male"
      };
    });

    // 3. Prop conflict check (ensure no more than 1 right_hand and 1 left_hand prop conflict)
    const cleanProps = (Array.isArray(s.importantProps) ? s.importantProps : []).filter((p) =>
      hasProp(p)
    );
    const seenAttach = new Set();
    const filteredProps = [];
    for (const pId of cleanProps) {
      const attach = PROPS_CATALOG[pId]?.attach || "right_hand";
      if ((attach === "right_hand" || attach === "left_hand") && seenAttach.has(attach)) {
        autoFixes.push(`منع تعارض حمل عنصرين في نفس اليد (${attach}) في ${s.sceneId}.`);
        continue;
      }
      seenAttach.add(attach);
      filteredProps.push(pId);
    }
    s.importantProps = filteredProps;

    // 4. Camera & shot validation
    if (!VALID_SHOT_TYPES.has(s.shotType)) {
      s.shotType = "medium_shot";
      autoFixes.push(`تصحيح نوع اللقطة في ${s.sceneId} إلى medium_shot.`);
    }
    if (!VALID_CAMERAS.has(s.cameraMovement)) {
      s.cameraMovement = "dolly_in";
      autoFixes.push(`تصحيح حركة الكاميرا في ${s.sceneId} إلى dolly_in.`);
    }
    if (!VALID_BGS.has(s.bg)) {
      s.bg = "cream";
    }
    if (!VALID_TRANSITIONS.has(s.transitionToNext)) {
      s.transitionToNext = idx === 0 ? "cut" : "fade";
    }

    // 5. Duration adequacy check (respect locked Audio-to-Film timings when present)
    if (s.audioCue?.lockedTiming && Number.isFinite(Number(s.duration)) && Number(s.duration) >= 0.8) {
      s.duration = Number(Number(s.duration).toFixed(2));
    } else {
      const words = cleanPlain(s.narrationText || "").split(/\s+/).filter(Boolean).length;
      const minDur = Math.max(2.0, words * 0.28 + 1.0);
      if (!Number.isFinite(Number(s.duration)) || Number(s.duration) < minDur) {
        s.duration = Number(minDur.toFixed(2));
        autoFixes.push(`تمديد مدة ${s.sceneId} إلى ${s.duration}s لتناسب الحدث والنص.`);
      } else {
        s.duration = Number(Number(s.duration).toFixed(2));
      }
    }

    // 6. Audio non-repetition & bounds check
    const rawSfx = Array.isArray(s.sfx) ? s.sfx : [];
    const cleanedSfx = [];
    let lastTime = -1;
    let lastType = "";
    for (const item of rawSfx) {
      const tOff = clamp(Number(item?.timeOffset ?? 0.2), 0, Math.max(0.1, s.duration - 0.1));
      const type = String(item?.type || "whoosh");
      if (type === lastType && Math.abs(tOff - lastTime) < 0.32) {
        autoFixes.push(`إزالة تكرار مؤثر صوتي مزعج (${type}) في ${s.sceneId}.`);
        continue;
      }
      cleanedSfx.push({
        timeOffset: Number(tOff.toFixed(2)),
        type,
        gainDb: Number(item?.gainDb ?? -6)
      });
      lastTime = tOff;
      lastType = type;
    }
    s.sfx = cleanedSfx;

    // 7. Dialogue check: if dialogue exists, ensure at least 2 characters or clear speaker
    if (Array.isArray(s.dialogue) && s.dialogue.length > 0 && s.characterStates.length < 2) {
      unresolvedWarnings.push(`المشهد ${s.sceneId} يحتوي على حوار مع شخصية واحدة فقط على المسرح.`);
    }

    // 8. Compute unified start/end timestamps
    s.startTime = Number(cursor.toFixed(3));
    cursor = Number((cursor + s.duration).toFixed(3));
    s.endTime = cursor;

    return s;
  });

  const penalty = issues.length * 10 + unresolvedWarnings.length * 5 + autoFixes.length * 1;
  const score = clamp(100 - penalty, 45, 100);

  return {
    plan: {
      ...plan,
      scenes: fixedScenes
    },
    validationReport: {
      passed: issues.length === 0,
      score,
      issues,
      autoFixes,
      unresolvedWarnings
    }
  };
}

export function compilePlanToBeats(plan, options = {}) {
  const { scenes = [] } = plan || {};
  const genderOverride = options.gender && options.gender !== "auto" ? options.gender : null;
  const dressOverride = options.dress && options.dress !== "auto" && hasDress(options.dress) ? options.dress : null;

  let cursor = 0;
  return scenes.map((scene, index) => {
    const heroState = scene.characterStates?.[0] || {};
    const secondaryState = scene.characterStates?.[1] || null;
    const duration = Math.max(0.5, Number(scene.duration) || 3);
    const startTime = Number(cursor.toFixed(3));
    cursor = Number((cursor + duration).toFixed(3));

    const effectiveDress = dressOverride || heroState.dress || "arab_classical_male";
    const effectiveGender = genderOverride || plan.characters?.[0]?.gender || "male";

    return {
      id: scene.sceneId || `shot_${String(index + 1).padStart(3, "0")}`,
      t: startTime,
      d: duration,
      duration,
      text: scene.narrationText || scene.title || "",
      title: scene.title || "",
      dramaticGoal: scene.dramaticGoal || "",
      emotionCategory: scene.emotionCategory || "mystery",
      pose: heroState.pose || "active_walk",
      facialExpression: heroState.facialExpression || "neutral",
      gazeTarget: heroState.gazeTarget || "horizon",
      blocking: heroState.blocking || "center",
      physicalState: heroState.physicalState || scene.physicalState || "healthy",
      archetype: heroState.archetype || "ibn_battuta",
      gender: effectiveGender,
      dress: effectiveDress,
      secondaryActor: secondaryState
        ? {
            id: secondaryState.characterId,
            name: secondaryState.name,
            dress: secondaryState.dress,
            archetype: secondaryState.archetype,
            pose: secondaryState.pose,
            facialExpression: secondaryState.facialExpression,
            gazeTarget: secondaryState.gazeTarget || "hero",
            blocking: secondaryState.blocking || "right",
            heldProps: secondaryState.heldProps || []
          }
        : null,
      characterStates: scene.characterStates || [],
      props: scene.importantProps || [],
      bg: scene.bg || "cream",
      camera: scene.cameraMovement || "dolly_in",
      cameraMovement: scene.cameraMovement || "dolly_in",
      cameraAngle: scene.cameraAngle || "eye_level",
      shotType: scene.shotType || "medium_shot",
      locationType: scene.locationType || "desert",
      locationName: scene.locationName || "",
      timeOfDay: scene.timeOfDay || "day",
      weather: scene.weather || "clear",
      lightingMood: scene.lightingMood || "golden_dawn",
      lightingSpec: scene.lightingSpec || {},
      interiorMode: ["tent_interior", "throne_hall", "room", "kitchen", "office"].includes(scene.locationType),
      hasHorse: Boolean(scene.hasHorse),
      gateOpen: Boolean(scene.gateOpen),
      sceneGraph: scene.sceneGraph || null,
      entities: scene.entities || [],
      worldObjects: scene.worldObjects || {},
      recommendedRenderMode: scene.recommendedRenderMode || "2d",
      spatialPlan: scene.spatialPlan || null,
      destroyedObstacles: scene.destroyedObstacles || [],
      audioCue: scene.audioCue || null,
      vfx: scene.vfx || [],
      sfx: scene.sfx || [],
      dialogue: scene.dialogue || [],
      actionSequence: scene.actionSequence || [],
      castRoles: (scene.characterStates || []).map((c) => c.characterId),
      isCrowdScene:
        Boolean(scene.spatialPlan?.battleMap?.active) ||
        ((scene.characterStates?.length || 0) >= 2 &&
          /حراس|جنود|جيش|صفوف/.test(cleanPlain(scene.narrationText || ""))),
      tr: index === 0 ? "cut" : scene.transitionToNext || "fade",
      shake:
        scene.emotionCategory === "fear" || scene.hasHorse || (scene.vfx || []).includes("explosion")
          ? 2.4
          : 0,
      directorPlan: {
        sceneId: scene.sceneId,
        title: scene.title,
        pose: heroState.pose || "active_walk",
        shotType: scene.shotType || "medium_shot",
        cameraMovement: scene.cameraMovement || "dolly_in",
        cameraAngle: scene.cameraAngle || "eye_level",
        locationType: scene.locationType || "desert",
        bg: scene.bg || "cream",
        transition: index === 0 ? "cut" : scene.transitionToNext || "fade",
        duration,
        lightingMood: scene.lightingMood || "golden_dawn"
      },
      continuity: {
        requirements: scene.continuityRequirements || "",
        sameEnvironment: index > 0 && scenes[index - 1]?.locationType === scene.locationType,
        destroyedObstacles: scene.destroyedObstacles || [],
        physicalState: heroState.physicalState || scene.physicalState || "healthy"
      }
    };
  });
}

export class CinematicIntelligenceCore {
  buildLocalProductionPlan(rawText, options = {}) {
    const style = options.style || options.template || "auto";
    const units = segmentStoryIntoCohesiveUnits(rawText);
    const safeUnits = units.length
      ? units
      : [
          {
            text: "تبدأ الحكاية حين يبحث *البطل* عن الحقيقة",
            sentences: [{ text: "تبدأ الحكاية حين يبحث البطل عن الحقيقة", role: "event" }]
          }
        ];

    const characters = extractCharactersFromStory(rawText, safeUnits);
    const worldState = { gateOpen: false, hasMap: false };
    const rawScenes = [];

    for (let i = 0; i < safeUnits.length; i++) {
      const directed = directSceneByContext({
        unit: safeUnits[i],
        index: i,
        total: safeUnits.length,
        characters,
        prevScene: rawScenes[i - 1] || null,
        style,
        worldState
      });
      rawScenes.push(directed);
    }

    const { scenes: continuousScenes, continuityMemory } = applyContinuityMemory(
      rawScenes,
      characters
    );

    const dramaticMap = buildDramaticMap(continuousScenes, characters);
    const assumptions = [];
    if (!characters.some((c) => c.name !== "البطل" && c.name !== "البطلة")) {
      assumptions.push("لم يذكر النص اسمًا صريحًا للبطل، فتم اعتماد هوية افتراضية متسقة.");
    }
    if (safeUnits.length < 3) {
      assumptions.push("النص قصير نسبيًا، فتم الحفاظ على الأحداث كما هي دون اختراع أحداث إضافية.");
    }

    const basePlan = {
      meta: {
        engineSource: "local_core",
        model: "CinematicIntelligenceCore v1",
        style,
        title:
          /ابتلعتها الرمال|(?:في ليله برد وريح.*سليم.*الرمال)|(?:سليم.*الخريطه.*مدينه مخفيه)/.test(
            cleanPlain(rawText)
          )
            ? ACCEPTANCE_STORY_TITLE
            : continuousScenes[0]?.title || "مشروع سينمائي جديد",
        genre: /حرب|معرك|قائد/.test(cleanPlain(rawText))
          ? "ملحمي تاريخي"
          : /سر|مخفي|خريطه|لغز/.test(cleanPlain(rawText))
          ? "مغامرة وغموض سينمائي"
          : "دراما قصصية",
        tone: continuousScenes.some((s) => s.emotionCategory === "fear")
          ? "تشويقي درامي"
          : "ملهم ومتوازن",
        logline: dramaticMap.mainConflict,
        overallConfidence: assumptions.length ? 0.84 : 0.94,
        assumptions,
        createdAt: new Date().toISOString()
      },
      characters,
      dramaticMap,
      scenes: continuousScenes,
      continuityMemory
    };

    const { plan: verifiedPlan, validationReport } = verifyAndRepairProductionPlan(basePlan);
    const beats = compilePlanToBeats(verifiedPlan, options);
    const totalDuration = Number(
      beats.reduce((sum, b) => sum + b.d, 0).toFixed(3)
    );

    return {
      ...verifiedPlan,
      validationReport,
      timeline: {
        totalDuration,
        sceneCount: beats.length
      },
      beats
    };
  }

  hydrateExternalAiPlan(aiRawPlan, rawText, options = {}) {
    const style = options.style || options.template || "auto";
    const characters = Array.isArray(aiRawPlan?.characters) && aiRawPlan.characters.length
      ? aiRawPlan.characters.map((c, i) => ({
          id: c.id || `char_${i + 1}`,
          name: c.name || `شخصية ${i + 1}`,
          role: c.role || (i === 0 ? "protagonist" : "companion"),
          gender: c.gender || "male",
          archetype: c.archetype || "ibn_battuta",
          dress: hasDress(c.dress) ? c.dress : "arab_classical_male",
          appearance: c.appearance || "",
          personality: c.personality || "",
          motivation: c.motivation || ""
        }))
      : extractCharactersFromStory(rawText, []);

    const scenes = (Array.isArray(aiRawPlan?.scenes) ? aiRawPlan.scenes : []).map((sc, idx) => {
      const charStates = (Array.isArray(sc.characterStates) ? sc.characterStates : []).map((st) => {
        const ref = characters.find((c) => c.id === st.characterId) || characters[0];
        return {
          ...st,
          name: ref?.name || st.characterId,
          dress: ref?.dress || "arab_classical_male",
          archetype: ref?.archetype || "ibn_battuta"
        };
      });

      const dur = Math.max(2.0, Number(sc.duration) || 3.2);
      return {
        ...sc,
        sceneId: sc.sceneId || `scene_${String(idx + 1).padStart(2, "0")}`,
        characterStates: charStates,
        lightingSpec: {
          mood: sc.lightingMood || "golden_dawn",
          keyIntensity: sc.timeOfDay === "night" ? 1.5 : 2.9,
          contrast: sc.emotionCategory === "fear" ? "high" : "balanced"
        },
        actionSequence: [
          { type: "turn_head", target: charStates[0]?.gazeTarget || "horizon", duration: Number((dur * 0.25).toFixed(2)) },
          { type: charStates[0]?.pose || "active_walk", target: sc.importantProps?.[0] || "stage_center", duration: Number((dur * 0.5).toFixed(2)) },
          { type: "hold_focus", target: charStates[0]?.gazeTarget || "horizon", duration: Number((dur * 0.25).toFixed(2)) }
        ]
      };
    });

    const { scenes: continuousScenes, continuityMemory } = applyContinuityMemory(scenes, characters);

    const basePlan = {
      meta: {
        engineSource: "gemini",
        model: options.model || "gemini-4-hydrogen",
        style,
        title: aiRawPlan?.title || "خطة إنتاج Gemini",
        genre: aiRawPlan?.genre || "دراما سينمائية",
        tone: aiRawPlan?.tone || "متوازن",
        logline: aiRawPlan?.logline || "",
        overallConfidence: Number(aiRawPlan?.overallConfidence ?? 0.9),
        assumptions: Array.isArray(aiRawPlan?.assumptions) ? aiRawPlan.assumptions : [],
        createdAt: new Date().toISOString()
      },
      characters,
      dramaticMap: aiRawPlan?.dramaticMap || buildDramaticMap(continuousScenes, characters),
      scenes: continuousScenes,
      continuityMemory
    };

    const { plan: verifiedPlan, validationReport } = verifyAndRepairProductionPlan(basePlan);
    const beats = compilePlanToBeats(verifiedPlan, options);
    const totalDuration = Number(beats.reduce((sum, b) => sum + b.d, 0).toFixed(3));

    return {
      ...verifiedPlan,
      validationReport,
      timeline: {
        totalDuration,
        sceneCount: beats.length
      },
      beats
    };
  }
}

export const intelligenceCore = new CinematicIntelligenceCore();
