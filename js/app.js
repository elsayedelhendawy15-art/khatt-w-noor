const DEFAULT_SCRIPT = `في قلب الصحراء/ قام *قائد* يجمع صفوفه
السلاح في اليد/ والعهد في *القلوب*
أمام جيش كبير/ لم يتراجع *عن قراره*
ساعة المواجهة حانت/ والزمن *يختبر المعادن*
من صبر وثبت/ كتب *النصر* للتاريخ`;

const TEMPLATES = {
  history: DEFAULT_SCRIPT,
  reflection: `تخيّل إنك صحيت/ ولقيت *العالم واقف*
الساعات مجمّدة/ ومفيش *أي صوت*
وسط السكون ده/ لقيت نفسك *بتتحرك*
المسألة مش *في الوقت*/ المسألة *إنت صاحي* ولا نايم؟
إصحى قبل/ ما عمرك *يعدّي*`,
  question: `ليه أغلب الناس/ بتجري طول *اليوم*؟
تعب مستمر/ والنتيجة *محدودة*
المسألة مش *في المجهود*/ المسألة *في الاتجاه*
لو فتحت *الباب الصح*/ كل حاجة *تتغير*`,
  boost: `كل مرة بتقع/ بتفكر إنك *اتأخرت*
الدوشة في دماغك/ بتقولك *وقف*
المسألة مش إنك تغلط/ المسألة إنك *تقوم*
خد الخطوة الجاية/ *النور* قدامك`
};

const PALETTES = [
  { id: "cream", label: "كريمي دافئ" },
  { id: "peach", label: "خوخي مشرق" },
  { id: "sand", label: "رملي هادئ" },
  { id: "navy", label: "كحلي عميق" },
  { id: "night", label: "ليلي داكن" }
];

const TRANSITIONS = [
  { id: "iris", label: "دائرة ضوئية (Iris)" },
  { id: "wipe", label: "مسح حاد (Wipe)" },
  { id: "fade", label: "تلاشي ناعم (Fade)" }
];

const OUTFITS = [
  { id: "auto", label: "زي: تلقائي" },
  { id: "commander", label: "زي: قائد وعباءة" },
  { id: "armor", label: "زي: درع ومواجهة" },
  { id: "traveler", label: "زي: رحالة ومسافر" },
  { id: "scholar", label: "زي: عالم وحكيم" },
  { id: "modern", label: "زي: معاصر وبسيط" },
  { id: "plain", label: "زي: خطي صافي" }
];

const SCENE_ARCHETYPES = [
  { id: "auto", label: "مشهد: تلقائي ذكي" },
  { id: "hist_commander_speech", label: "تاريخي: خطبة القائد أمام الصفوف" },
  { id: "hist_army_march", label: "تاريخي: زحف الجيوش والمسير" },
  { id: "hist_fortress_stand", label: "تاريخي: حصون وأسوار المواجهة" },
  { id: "hist_caravan_journey", label: "تاريخي: قافلة ورحلة الصحراء" },
  { id: "hist_covenant_oath", label: "تاريخي: عهد وميثاق الكتاب" },
  { id: "hist_clash_turning", label: "تاريخي: لحظة الصدام والانعطاف" },
  { id: "hist_victory_dawn", label: "تاريخي: فجر النصر والرفعة" },
  { id: "hist_empire_fall_rise", label: "تاريخي: سقوط ونهوض الحضارات" },
  { id: "hist_council_debate", label: "تاريخي: مجلس الشورى والنقاش" },
  { id: "hist_watchtower_horizon", label: "تاريخي: مراقبة الأفق والآتي" },
  { id: "time_freeze", label: "زمني: توقف الزمن والساعة" },
  { id: "silence_pause", label: "درامي: سكون وصدمة اللحظة" },
  { id: "motion_step", label: "حركة: خطوة وسعي للأمام" },
  { id: "crowd_question", label: "تساؤل: حيرة الجمهور والسؤال" },
  { id: "confusion_loop", label: "انكسار: دوامة الحيرة ثم النهوض" },
  { id: "door_choice", label: "قرار: باب الاختيار والفرصة" },
  { id: "idea_spark", label: "بصيرة: ومضة الفكرة والوعي" },
  { id: "growth_bars", label: "تراكم: صعود المنحنى والنتيجة" },
  { id: "light_awakening", label: "إشراقة: نور الصحوة والبداية" }
];

const aspectSelect = document.getElementById("aspectSelect");
const sfxModeSelect = document.getElementById("sfxModeSelect");
const audioFileInput = document.getElementById("audioFileInput");
const audioEl = document.getElementById("audioEl");
const audioStatus = document.getElementById("audioStatus");
const tapCueBtn = document.getElementById("tapCueBtn");
const resetCuesBtn = document.getElementById("resetCuesBtn");
const scriptEditor = document.getElementById("scriptEditor");
const loadPresetBtn = document.getElementById("loadPresetBtn");
const applyScriptBtn = document.getElementById("applyScriptBtn");
const addBeatBtn = document.getElementById("addBeatBtn");
const beatsList = document.getElementById("beatsList");
const totalDurLabel = document.getElementById("totalDurLabel");
const playBtn = document.getElementById("playBtn");
const pauseBtn = document.getElementById("pauseBtn");
const exportBtn = document.getElementById("exportBtn");
const exportJsonBtn = document.getElementById("exportJsonBtn");
const progressFill = document.getElementById("progressFill");
const statusBar = document.getElementById("statusBar");
const stageWrapper = document.getElementById("stageWrapper");

const tplHistoryBtn = document.getElementById("tplHistoryBtn");
const tplReflectionBtn = document.getElementById("tplReflectionBtn");
const tplQuestionBtn = document.getElementById("tplQuestionBtn");
const tplBoostBtn = document.getElementById("tplBoostBtn");

scriptEditor.value = DEFAULT_SCRIPT;

let beatsConfig = [];
let manualStarts = null;
let audioDuration = null;
let audioSpeechSegments = null;
let rafId = null;
let isPlaying = false;
let isExporting = false;
let playStartMs = 0;
let playOffsetSec = 0;

let audioCtx = null;
let masterGain = null;
let mediaStreamDest = null;
let voiceSourceNode = null;
let firedSfxKeys = new Set();

function ensureAudioCtx() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AC();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.65;
    masterGain.connect(audioCtx.destination);

    mediaStreamDest = audioCtx.createMediaStreamDestination();
    masterGain.connect(mediaStreamDest);

    if (audioEl.src) {
      voiceSourceNode = audioCtx.createMediaElementSource(audioEl);
      voiceSourceNode.connect(audioCtx.destination);
      voiceSourceNode.connect(mediaStreamDest);
    }
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

async function analyzeAudioSegments(file, numBeats) {
  try {
    ensureAudioCtx();
    const arrBuf = await file.arrayBuffer();
    const decoded = await audioCtx.decodeAudioData(arrBuf);
    const ch = decoded.getChannelData(0);
    const sr = decoded.sampleRate;
    const win = Math.max(1, Math.floor(sr * 0.03));
    const energies = [];

    for (let i = 0; i < ch.length; i += win) {
      let sum = 0;
      const end = Math.min(ch.length, i + win);
      for (let j = i; j < end; j++) sum += ch[j] * ch[j];
      energies.push(Math.sqrt(sum / Math.max(1, end - i)));
    }

    const sorted = [...energies].sort((a, b) => a - b);
    const noiseFloor = sorted[Math.floor(sorted.length * 0.25)] || 0;
    const peak = sorted[Math.floor(sorted.length * 0.92)] || 0.01;
    const thresh = noiseFloor + Math.max(0.008, (peak - noiseFloor) * 0.25);

    const intervals = [];
    let startIdx = null;
    for (let i = 0; i < energies.length; i++) {
      if (energies[i] >= thresh && startIdx === null) {
        startIdx = i;
      } else if (energies[i] < thresh && startIdx !== null) {
        const s = (startIdx * win) / sr;
        const e = (i * win) / sr;
        if (e - s >= 0.12) intervals.push([s, e]);
        startIdx = null;
      }
    }
    if (startIdx !== null) {
      const s = (startIdx * win) / sr;
      const e = decoded.duration;
      if (e - s >= 0.12) intervals.push([s, e]);
    }

    const merged = [];
    for (const iv of intervals) {
      if (!merged.length || iv[0] - merged[merged.length - 1][1] > 0.18) {
        merged.push([...iv]);
      } else {
        merged[merged.length - 1][1] = iv[1];
      }
    }

    if (merged.length >= numBeats && numBeats > 1) {
      const bounds = [0];
      for (let k = 1; k < numBeats; k++) {
        const segIdx = Math.min(merged.length - 1, Math.floor((k * merged.length) / numBeats));
        const splitPt = (merged[segIdx - 1][1] + merged[segIdx][0]) / 2;
        bounds.push(Math.max(bounds[bounds.length - 1] + 0.5, splitPt));
      }
      bounds.push(decoded.duration);
      return bounds.slice(0, -1).map((st, idx) => Math.max(0.6, bounds[idx + 1] - st));
    }
    return null;
  } catch {
    return null;
  }
}

function makeNoiseBuffer(durationSec) {
  const len = Math.max(1, Math.floor(audioCtx.sampleRate * durationSec));
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

function triggerSfx(name, gainDb = -4) {
  if (sfxModeSelect.value === "off") return;
  ensureAudioCtx();
  const now = audioCtx.currentTime;
  const dbGain = Math.pow(10, gainDb / 20) * 0.65;

  const g = audioCtx.createGain();
  g.gain.setValueAtTime(Math.max(0.001, dbGain), now);
  g.connect(masterGain);

  if (name === "whoosh" || name === "soft") {
    const dur = name === "whoosh" ? 0.35 : 0.4;
    const src = audioCtx.createBufferSource();
    src.buffer = makeNoiseBuffer(dur);
    const filter = audioCtx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(name === "whoosh" ? 450 : 600, now);
    filter.frequency.exponentialRampToValueAtTime(name === "whoosh" ? 2400 : 300, now + dur);
    filter.Q.value = 1.6;
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(g);
    src.start(now);
    src.stop(now + dur);
  } else if (name === "swell" || name === "riser") {
    const dur = 0.55;
    const osc = audioCtx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(name === "swell" ? 330 : 220, now);
    osc.frequency.exponentialRampToValueAtTime(name === "swell" ? 660 : 900, now + dur);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(dbGain * 0.45, now + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    osc.start(now);
    osc.stop(now + dur);
  } else if (name === "chime" || name === "ding" || name === "sparkle") {
    const freqs = name === "chime" ? [523.25, 783.99, 1046.5] : [1320, 1980];
    freqs.forEach((f, idx) => {
      const osc = audioCtx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now + idx * 0.04);
      const og = audioCtx.createGain();
      og.gain.setValueAtTime(dbGain * (0.5 / (idx + 1)), now + idx * 0.04);
      og.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.04 + 0.65);
      osc.connect(og);
      og.connect(masterGain);
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.7);
    });
  } else if (name === "thud" || name === "heartbeat") {
    const dur = 0.25;
    const osc = audioCtx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + dur);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    osc.start(now);
    osc.stop(now + dur);
  } else {
    const dur = name === "step" ? 0.07 : 0.05;
    const osc = audioCtx.createOscillator();
    osc.type = name === "step" ? "triangle" : "sine";
    osc.frequency.setValueAtTime(name === "step" ? 190 : name === "pop" ? 780 : 1800, now);
    osc.frequency.exponentialRampToValueAtTime(name === "step" ? 75 : 320, now + dur);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    osc.start(now);
    osc.stop(now + dur);
  }
}

function cinematicBackdrop(style, lt = 0) {
  const u = window.u, W = window.W, GY = window.GY, CX = window.CX;
  const ink = window.BG?.ink || "#1B1511";
  const topSpace = Math.max(window.SAFE + 35 * u, GY - 460 * u);

  if (style === "dunes") {
    return `<g opacity="0.2">
      <path d="M-20 ${GY - 65 * u} Q${CX * 0.5} ${GY - 125 * u} ${CX} ${GY - 75 * u} T${W + 20} ${GY - 95 * u}" fill="none" stroke="${ink}" stroke-width="${2 * u}"/>
      <path d="M-20 ${GY - 30 * u} Q${CX * 0.6} ${GY - 70 * u} ${CX * 1.2} ${GY - 40 * u} T${W + 20} ${GY - 50 * u}" fill="none" stroke="${ink}" stroke-width="${1.5 * u}"/>
    </g>`;
  }

  if (style === "fortress") {
    let s = `<g opacity="0.18">`;
    for (let i = -3; i <= 3; i++) {
      const bx = CX + i * 145 * u;
      const bh = (110 + (i % 2 === 0 ? 35 : 0)) * u;
      s += `<rect x="${bx - 38 * u}" y="${GY - bh}" width="${76 * u}" height="${bh}" fill="none" stroke="${ink}" stroke-width="${2 * u}"/>`;
      s += `<line x1="${bx - 38 * u}" y1="${GY - bh}" x2="${bx - 38 * u}" y2="${GY - bh - 16 * u}" stroke="${ink}" stroke-width="${2 * u}"/>`;
      s += `<line x1="${bx + 38 * u}" y1="${GY - bh}" x2="${bx + 38 * u}" y2="${GY - bh - 16 * u}" stroke="${ink}" stroke-width="${2 * u}"/>`;
    }
    s += `</g>`;
    return s;
  }

  if (style === "pillars") {
    let s = `<g opacity="0.18">`;
    [-220, 220].forEach((ox) => {
      const px = CX + ox * u;
      s += `<line x1="${px}" y1="${topSpace}" x2="${px}" y2="${GY}" stroke="${ink}" stroke-width="${2.2 * u}"/>`;
      s += `<line x1="${px - 24 * u}" y1="${topSpace}" x2="${px + 24 * u}" y2="${topSpace}" stroke="${ink}" stroke-width="${2.2 * u}"/>`;
    });
    s += `</g>`;
    return s;
  }

  if (style === "grid") {
    const shift = (lt * 24 * u) % (48 * u);
    let s = `<g opacity="0.14">`;
    for (let x = -shift; x <= W; x += 64 * u) {
      s += `<line x1="${x}" y1="${topSpace}" x2="${x}" y2="${GY}" stroke="${ink}" stroke-width="${1.3 * u}"/>`;
    }
    s += `</g>`;
    return s;
  }

  if (style === "beams") {
    const pulse = 0.14 + 0.06 * Math.sin(lt * 2.2);
    return `<g opacity="${pulse.toFixed(2)}">
      <line x1="${CX - 260 * u}" y1="${GY - 390 * u}" x2="${CX + 260 * u}" y2="${GY - 390 * u}" stroke="${window.OR}" stroke-width="${2 * u}" stroke-dasharray="${14 * u} ${12 * u}"/>
    </g>`;
  }

  return "";
}

function spearOrBanner(x, y, h, k, t, isBanner = false) {
  const u = window.u;
  const topY = y - h * u * k;
  const wave = window.wob(t, 3.2, 8 * u);
  let s = `<line x1="${x}" y1="${y}" x2="${x}" y2="${topY}" stroke="${window.INK}" stroke-width="${3 * u}" stroke-linecap="round"/>`;
  if (isBanner) {
    s += `<path d="M${x} ${topY} Q${x + 42 * u} ${topY + 14 * u + wave} ${x + 76 * u} ${topY + 26 * u - wave} L${x} ${topY + 52 * u} Z" fill="${window.OR}" opacity="${Math.min(1, k * 2)}"/>`;
  } else {
    s += `<polygon points="${x},${topY - 14 * u} ${x - 8 * u},${topY + 4 * u} ${x + 8 * u},${topY + 4 * u}" fill="${window.OR}" opacity="${Math.min(1, k * 2)}"/>`;
  }
  return s;
}

const ALL_ARCHETYPE_IDS = SCENE_ARCHETYPES.filter((a) => a.id !== "auto").map((a) => a.id);

function inferSceneFromMeaning(text, idx, total, usedArchetypes = []) {
  const plain = text.replace(/[*{}]/g, "").trim();
  const hasAny = (words) => words.some((w) => plain.includes(w));

  let candidate = null;
  if (hasAny(["قائد", "جيش", "جيوش", "صفوف", "راية", "معركة", "سيف", "قيادة", "فرسان"])) {
    candidate = idx % 2 === 0 ? "hist_commander_speech" : "hist_army_march";
  } else if (hasAny(["حصن", "حصون", "سلاح", "قلعة", "أسوار", "ثبت", "مواجهة", "دفاع"])) {
    candidate = idx % 2 === 0 ? "hist_fortress_stand" : "hist_clash_turning";
  } else if (hasAny(["صحراء", "قافلة", "رحلة", "سفر", "طريق", "وادي", "مسير"])) {
    candidate = idx % 2 === 0 ? "hist_caravan_journey" : "hist_watchtower_horizon";
  } else if (hasAny(["عهد", "ميثاق", "كتاب", "علم", "تاريخ", "وعد", "دستور"])) {
    candidate = idx % 2 === 0 ? "hist_covenant_oath" : "hist_council_debate";
  } else if (hasAny(["نصر", "انتصار", "فتح", "مجد", "رفعة", "فجر", "تاريخ"])) {
    candidate = "hist_victory_dawn";
  } else if (hasAny(["سقوط", "انهيار", "حضارة", "دولة", "نهوض", "زوال"])) {
    candidate = "hist_empire_fall_rise";
  } else if (hasAny(["ساعة", "ساعات", "وقت", "الوقت", "عمر", "عمرك", "زمن", "يعدي", "يعدّي", "فات", "اليوم"])) {
    candidate = "time_freeze";
  } else if (hasAny(["صوت", "سكون", "هادئ", "هدوء", "واقف", "واقفين", "متجمد", "مجمّدة", "صمت"])) {
    candidate = "silence_pause";
  } else if (hasAny(["تتحرك", "بتتحرك", "امشي", "يمشي", "تجري", "يجري", "خطوة", "خطوات", "سعي"])) {
    candidate = "motion_step";
  } else if (hasAny(["؟", "ليه", "إزاي", "ازاي", "تفتكر", "مين", "إمتى", "امتى", "ناس", "الناس"])) {
    candidate = "crowd_question";
  } else if (hasAny(["ذنب", "غلطة", "تغلط", "توب", "حيرة", "محتار", "مشكلة", "توهان", "تقع", "دوشة"])) {
    candidate = "confusion_loop";
  } else if (hasAny(["باب", "فرصة", "اختيار", "قرار", "تبدأ", "جديد", "مفتوح"])) {
    candidate = "door_choice";
  } else if (hasAny(["فكرة", "فهمت", "اكتشفت", "سر", "حقيقة", "معلومة", "ذكاء"])) {
    candidate = "idea_spark";
  } else if (hasAny(["يزيد", "نمو", "تراكم", "أرباح", "نتيجة", "أثر", "مستوى", "كبيرة"])) {
    candidate = "growth_bars";
  } else if (hasAny(["نور", "صحوة", "تصحى", "صاحي", "أمل", "جنة", "بكرة", "تقوم"])) {
    candidate = "light_awakening";
  }

  // منع التكرار المتتالي والقريب: لو المشهد المرشح ظهر في آخر مشهدين، نختار مشهدًا بديلاً غير مستخدم مؤخرًا
  const recent = usedArchetypes.slice(-2);
  let archetype = candidate;
  if (!archetype || recent.includes(archetype)) {
    const pool = ALL_ARCHETYPE_IDS.filter((id) => !recent.includes(id));
    archetype = pool[(idx * 3 + plain.length) % pool.length] || ALL_ARCHETYPE_IDS[idx % ALL_ARCHETYPE_IDS.length];
  }

  const defaultOutfitMap = {
    hist_commander_speech: "commander",
    hist_army_march: "armor",
    hist_fortress_stand: "armor",
    hist_caravan_journey: "traveler",
    hist_covenant_oath: "scholar",
    hist_clash_turning: "armor",
    hist_victory_dawn: "commander",
    hist_empire_fall_rise: "scholar",
    hist_council_debate: "scholar",
    hist_watchtower_horizon: "traveler",
    time_freeze: "scholar",
    silence_pause: "plain",
    motion_step: "traveler",
    crowd_question: "modern",
    confusion_loop: "plain",
    door_choice: "modern",
    idea_spark: "modern",
    growth_bars: "modern",
    light_awakening: "traveler"
  };

  let bg = "cream";
  let tr = idx === 0 ? "cut" : "iris";
  if (["hist_clash_turning", "hist_empire_fall_rise", "confusion_loop", "crowd_question"].includes(archetype)) {
    bg = idx % 2 === 0 ? "navy" : "night";
    tr = idx === 0 ? "cut" : "wipe";
  } else if (["hist_caravan_journey", "hist_fortress_stand", "time_freeze", "silence_pause"].includes(archetype)) {
    bg = idx % 2 === 0 ? "sand" : "peach";
    tr = idx === 0 ? "cut" : idx % 2 === 1 ? "iris" : "wipe";
  } else {
    const seq = ["cream", "peach", "sand", "navy"];
    bg = seq[idx % seq.length];
    tr = idx === 0 ? "cut" : idx % 2 === 1 ? "iris" : "wipe";
  }

  const sfxMap = {
    hist_commander_speech: [[0.2, "swell", -5], [0.85, "thud", -6]],
    hist_army_march: [[0.2, "step", -7], [0.5, "step", -7], [0.8, "step", -7], [1.1, "thud", -6]],
    hist_fortress_stand: [[0.25, "thud", -5], [0.8, "pop", -6]],
    hist_caravan_journey: [[0.25, "step", -8], [0.65, "step", -8], [1.05, "soft", -7]],
    hist_covenant_oath: [[0.25, "chime", -5]],
    hist_clash_turning: [[0.15, "whoosh", -5], [0.6, "thud", -4]],
    hist_victory_dawn: [[0.25, "chime", -4], [0.85, "sparkle", -5]],
    hist_empire_fall_rise: [[0.2, "heartbeat", -5], [0.95, "swell", -5]],
    hist_council_debate: [[0.2, "pop", -6], [0.55, "pop", -6]],
    hist_watchtower_horizon: [[0.3, "soft", -7]],
    time_freeze: [[0.2, "tick", -6], [0.7, "tick", -6]],
    silence_pause: [[0.35, "soft", -7]],
    motion_step: [[0.2, "step", -8], [0.6, "step", -8]],
    crowd_question: [[0.2, "pop", -6], [0.4, "pop", -6]],
    confusion_loop: [[0.25, "heartbeat", -5], [0.85, "thud", -5]],
    door_choice: [[0.3, "ding", -5]],
    idea_spark: [[0.22, "sparkle", -5]],
    growth_bars: [[0.25, "pop", -6], [0.6, "chime", -5]],
    light_awakening: [[0.25, "chime", -4]]
  };

  const shotMode = idx % 3;
  const focus = shotMode === 2
    ? [window.CX + (idx % 2 === 0 ? 55 : -55) * window.u, window.GY - 210 * window.u]
    : [window.CX, window.MID];
  const push = shotMode === 2 ? 0.06 : shotMode === 1 ? 0.04 : 0.025;

  return {
    archetype,
    outfit: defaultOutfitMap[archetype] || "plain",
    bg,
    tr,
    at: [window.CX + (idx % 2 === 0 ? 120 : -120) * window.u, window.GY - 175 * window.u],
    focus,
    push,
    sfx: sfxMap[archetype] || [[0.25, "pop", -6]]
  };
}

function resolveOutfit(explicitOutfit, inferredOutfit) {
  return explicitOutfit && explicitOutfit !== "auto" ? explicitOutfit : inferredOutfit;
}

function drawByArchetype(archetype, idx, total, explicitOutfit = "auto") {
  const dirFlip = idx % 2 === 0 ? 1 : -1;
  const sideX = window.CX + dirFlip * 135 * window.u;
  const figX = window.CX - dirFlip * 95 * window.u;
  const inferred = inferSceneFromMeaning("", idx, total, []);
  const outfit = resolveOutfit(explicitOutfit, inferred.outfit);

  switch (archetype) {
    case "hist_commander_speech":
      return (lt) => {
        const enterK = window.span(lt, 0, 0.35, window.easeOut);
        return (
          cinematicBackdrop("pillars", lt) +
          window.crowd(3, { s: 0.56, gap: 115, cx: sideX }, (i) => ({
            pose: i === 1 ? window.P.lookUp() : window.P.stand(),
            outfit: "armor",
            lt
          })) +
          window.fig({
            x: figX,
            s: 0.96 + 0.06 * enterK,
            dir: dirFlip,
            pose: window.P.talk(lt),
            outfit,
            hl: 1,
            lt
          }) +
          spearOrBanner(figX + dirFlip * 48 * window.u, window.GY, 240, enterK, lt, true)
        );
      };

    case "hist_army_march":
      return (lt) => {
        const marchShift = window.wob(lt, 0.4, 55 * window.u);
        return (
          cinematicBackdrop("dunes", lt) +
          window.crowd(4, { s: 0.62, gap: 135, cx: window.CX + marchShift }, (i) => ({
            pose: window.P.walk(lt + i * 0.15, 1.35),
            outfit: i === 2 ? outfit : "armor",
            hl: i === 2 ? 1 : 0,
            lt
          })) +
          window.crowd.last.map((h, i) => spearOrBanner(h.foot[0] + dirFlip * 30 * window.u, window.GY, 185, 1, lt + i * 0.2, i === 2)).join("")
        );
      };

    case "hist_fortress_stand":
      return (lt) => {
        const k = window.span(lt, 0, 0.5, window.easeOut);
        return (
          cinematicBackdrop("fortress", lt) +
          window.block(sideX, 130, 75) +
          window.fig({
            x: figX,
            dir: dirFlip,
            pose: window.mixPose(window.P.stand(), window.P.talk(lt), k),
            outfit,
            hl: 1,
            lt
          }) +
          spearOrBanner(figX + dirFlip * 42 * window.u, window.GY, 215, k, lt, false)
        );
      };

    case "hist_caravan_journey":
      return (lt) => {
        const travel = (window.span(lt, 0, 1.4, window.ease) - 0.5) * 90 * window.u * dirFlip;
        return (
          cinematicBackdrop("dunes", lt) +
          window.sun(sideX, window.span(lt, 0, 1.0, window.easeOut), lt * 0.6, 48) +
          window.fig({
            x: window.CX + travel,
            dir: dirFlip,
            pose: window.P.walk(lt, 1.15),
            outfit,
            hl: 1,
            lt
          })
        );
      };

    case "hist_covenant_oath":
      return (lt) => {
        const bK = window.span(lt, 0.1, 0.7, window.easeOut);
        return (
          cinematicBackdrop("pillars", lt) +
          window.book(sideX, window.GY - 210 * window.u, bK, lt, 1.05) +
          window.fig({
            x: figX,
            dir: dirFlip,
            pose: bK > 0.5 ? window.P.talk(lt) : window.P.point(),
            outfit,
            hl: 1,
            lt
          })
        );
      };

    case "hist_clash_turning":
      return (lt) => {
        const clashK = window.span(lt, 0.15, 0.85, window.ease);
        return (
          cinematicBackdrop("fortress", lt) +
          window.fig({
            x: window.CX - 130 * window.u + clashK * 35 * window.u,
            dir: 1,
            pose: window.P.run(lt, 1.8),
            outfit,
            hl: 1,
            lt
          }) +
          window.fig({
            x: window.CX + 130 * window.u - clashK * 25 * window.u,
            dir: -1,
            pose: window.mixPose(window.P.stand(), window.P.shock(), clashK),
            outfit: "armor",
            lt
          }) +
          window.rings(window.CX, window.GY - 170 * window.u, 95 * window.u, lt)
        );
      };

    case "hist_victory_dawn":
      return (lt) => {
        const sunK = window.span(lt, 0, 1.1, window.easeOut);
        const liftK = window.span(lt, 0.45, 1.15, window.ease);
        return (
          cinematicBackdrop("dunes", lt) +
          window.sun(sideX, sunK, lt, 66) +
          window.fig({
            x: figX,
            dir: dirFlip,
            pose: window.mixPose(window.P.talk(lt), window.P.raise(lt), liftK),
            outfit,
            hl: 1,
            lt
          }) +
          spearOrBanner(figX + dirFlip * 46 * window.u, window.GY, 235, sunK, lt, true)
        );
      };

    case "hist_empire_fall_rise":
      return (lt) => {
        const fallK = window.span(lt, 0.1, 0.55, window.easeIn);
        const riseK = window.span(lt, 0.7, 1.4, window.easeOut);
        const pose = riseK > 0
          ? window.mixPose(window.P.kneel(), window.P.raise(lt), riseK)
          : window.mixPose(window.P.stand(), window.P.kneel(), fallK);
        return (
          cinematicBackdrop("pillars", lt) +
          window.fig({ x: window.CX, dir: dirFlip, pose, outfit, hl: riseK > 0.35 ? 1 : 0, lt }) +
          (riseK > 0.3 ? window.rings(window.CX, window.GY - 155 * window.u, 120 * window.u, lt) : "")
        );
      };

    case "hist_council_debate":
      return (lt) => {
        const speakerIdx = idx % 3;
        return (
          cinematicBackdrop("pillars", lt) +
          window.crowd(3, { s: 0.72, gap: 165 }, (i) => ({
            pose: i === speakerIdx ? window.P.talk(lt) : window.P.think(),
            outfit: i === speakerIdx ? outfit : "scholar",
            hl: i === speakerIdx ? 1 : 0,
            lt
          }))
        );
      };

    case "hist_watchtower_horizon":
      return (lt) => {
        const k = window.span(lt, 0.1, 0.8, window.easeOut);
        return (
          cinematicBackdrop("dunes", lt) +
          window.arrow(figX, window.GY - 240 * window.u, sideX + dirFlip * 50 * window.u, window.GY - 240 * window.u, k) +
          window.fig({
            x: figX,
            dir: dirFlip,
            pose: window.mixPose(window.P.lookUp(), window.P.talk(lt), window.span(lt, 0.5, 1.1)),
            outfit,
            hl: 1,
            lt
          })
        );
      };

    case "time_freeze":
      return (lt) => {
        const k = window.span(lt, 0, 0.45, window.easeOut);
        return (
          cinematicBackdrop("pillars", lt) +
          window.clock(sideX, window.GY - 255 * window.u, 64, lt, 0.08, k) +
          window.fig({ x: figX, dir: dirFlip, pose: window.P.talk(lt), outfit, hl: 1, lt })
        );
      };

    case "silence_pause":
      return (lt) => {
        const k = window.span(lt, 0, 0.4, window.easeOut);
        return (
          cinematicBackdrop("grid", lt) +
          window.rings(window.CX, window.GY - 165 * window.u, 110 * window.u, lt * 0.35, 3) +
          window.fig({ x: window.CX, dir: dirFlip, pose: window.mixPose(window.P.shock(), window.P.talk(lt), k), outfit, hl: 1, lt })
        );
      };

    case "motion_step":
      return (lt) => {
        const travel = window.wob(lt, 0.45, 65 * window.u);
        return (
          cinematicBackdrop("dunes", lt) +
          window.arrow(window.CX - dirFlip * 185 * window.u, window.GY - 235 * window.u, window.CX + dirFlip * 185 * window.u, window.GY - 235 * window.u, window.span(lt, 0.1, 0.75)) +
          window.fig({ x: window.CX + travel, dir: dirFlip, pose: window.P.walk(lt, 1.4), outfit, hl: 1, lt })
        );
      };

    case "crowd_question":
      return (lt) => {
        const focusIdx = idx % 4;
        return (
          cinematicBackdrop("beams", lt) +
          window.crowd(4, { s: 0.62, gap: 145 }, (i) => ({
            pose: i === focusIdx ? window.P.talk(lt) : window.P.ask(lt + i * 0.2),
            outfit: i === focusIdx ? outfit : "modern",
            hl: i === focusIdx ? 1 : 0,
            lt
          })) +
          window.crowd.last.map((h, i) => (i === focusIdx ? window.qmark(h.top[0], h.top[1] - 36 * window.u, 52, window.span(lt, 0.1, 0.45)) : "")).join("")
        );
      };

    case "confusion_loop":
      return (lt) => {
        const riseK = window.span(lt, 0.65, 1.35, window.easeOut);
        return (
          cinematicBackdrop("grid", lt) +
          window.scribble(window.CX, window.GY - 310 * window.u, 42 * window.u, window.span(lt, 0.05, 0.45), lt) +
          window.fig({ x: window.CX, dir: dirFlip, pose: riseK > 0.2 ? window.P.talk(lt) : window.P.kneel(), outfit, hl: riseK > 0.3 ? 1 : 0, lt })
        );
      };

    case "door_choice":
      return (lt) => {
        const openK = window.span(lt, 0.15, 0.95, window.easeOut);
        return (
          cinematicBackdrop("pillars", lt) +
          window.door(sideX, openK, lt) +
          window.fig({ x: figX + openK * dirFlip * 40 * window.u, dir: dirFlip, pose: openK > 0.5 ? window.P.talk(lt) : window.P.point(), outfit, hl: 1, lt })
        );
      };

    case "idea_spark":
      return (lt) => {
        const bK = window.span(lt, 0.1, 0.6, window.easeOut);
        return (
          cinematicBackdrop("beams", lt) +
          window.bulb(window.CX, window.GY - 315 * window.u, bK, lt) +
          window.fig({ x: window.CX, dir: dirFlip, pose: bK > 0.4 ? window.P.talk(lt) : window.P.think(), outfit, hl: 1, lt })
        );
      };

    case "growth_bars":
      return (lt) => {
        const gK = window.span(lt, 0.1, 0.8, window.easeOut);
        return (
          cinematicBackdrop("fortress", lt) +
          window.bars(sideX, [0.25, 0.48, 0.74, 1.0], gK) +
          window.fig({ x: figX, dir: dirFlip, pose: gK > 0.5 ? window.P.talk(lt) : window.P.point(), outfit, hl: 1, lt })
        );
      };

    case "light_awakening":
    default:
      return (lt) => {
        const sunK = window.span(lt, 0, 1.15, window.easeOut);
        return (
          cinematicBackdrop("beams", lt) +
          window.sun(sideX, sunK, lt) +
          window.fig({ x: figX, dir: dirFlip, pose: window.P.talk(lt), outfit, hl: 1, lt })
        );
      };
  }
}

function computeDurations(items, targetDur = null, speechSegments = null) {
  if (Array.isArray(manualStarts) && manualStarts.length === items.length) {
    const endT = targetDur && targetDur > manualStarts[manualStarts.length - 1] + 0.8
      ? targetDur
      : manualStarts[manualStarts.length - 1] + 2.2;
    return items.map((_, i) => {
      const nextT = i + 1 < items.length ? Math.max(manualStarts[i] + 0.6, manualStarts[i + 1]) : endT;
      return Number((nextT - manualStarts[i]).toFixed(2));
    });
  }

  if (Array.isArray(speechSegments) && speechSegments.length === items.length && targetDur && targetDur > 0) {
    const segSum = speechSegments.reduce((a, b) => a + b, 0) || 1;
    return speechSegments.map((s) => Number(((s / segSum) * targetDur).toFixed(2)));
  }

  const rawDurs = items.map((line, i) => {
    const wordsCount = line.replace(/[*/{}]/g, " ").trim().split(/\s+/).filter(Boolean).length;
    const isLast = i === items.length - 1;
    const base = Math.max(1.8, 0.45 * wordsCount + 1.1);
    return isLast ? base * 1.2 : base;
  });

  const sumRaw = rawDurs.reduce((a, b) => a + b, 0);
  const scale = targetDur && targetDur > 0 ? targetDur / sumRaw : 1;
  return rawDurs.map((d) => Number((d * scale).toFixed(2)));
}

function buildBeatsFromLines(lines, targetDur = null, speechSegments = null) {
  const cleanLines = lines.map((l) => l.trim()).filter(Boolean);
  const items = cleanLines.length ? cleanLines : ["مرحباً بك في *خط ونور*"];
  const durs = computeDurations(items, targetDur, speechSegments);

  let cursor = 0;
  const usedArchetypes = [];
  return items.map((text, idx) => {
    const isLast = idx === items.length - 1;
    const d = !Array.isArray(manualStarts) && isLast && targetDur && targetDur > 0
      ? Math.max(0.6, Number((targetDur - cursor).toFixed(2)))
      : durs[idx];

    const startT = Array.isArray(manualStarts) && manualStarts.length === items.length
      ? Number(manualStarts[idx].toFixed(2))
      : Number(cursor.toFixed(2));

    const prev = beatsConfig[idx];
    const inferred = inferSceneFromMeaning(text, idx, items.length, usedArchetypes);
    const archetype = prev?.archetype && prev.archetype !== "auto" ? prev.archetype : inferred.archetype;
    usedArchetypes.push(archetype);

    const outfit = prev?.outfit || "auto";
    const bg = prev?.bg || inferred.bg;
    const tr = idx === 0 ? "cut" : (prev?.tr || inferred.tr);

    const beat = {
      t: startT,
      d,
      archetype,
      outfit,
      bg,
      text,
      tr,
      at: inferred.at,
      focus: inferred.focus,
      push: inferred.push,
      sfx: inferred.sfx,
      draw: drawByArchetype(archetype, idx, items.length, outfit)
    };
    cursor = startT + d;
    return beat;
  });
}

function syncEngineBeats() {
  const total = beatsConfig.length;
  const used = [];
  window.BEATS = beatsConfig.map((b, idx) => {
    const inferred = inferSceneFromMeaning(b.text || "", idx, total, used);
    const arch = b.archetype && b.archetype !== "auto" ? b.archetype : inferred.archetype;
    used.push(arch);
    const outfit = b.outfit || "auto";
    return {
      ...b,
      archetype: arch,
      outfit,
      _wt: undefined,
      _spans: undefined,
      _el: undefined,
      draw: drawByArchetype(arch, idx, total, outfit)
    };
  });
  window.TIMING = null;
  window.DUR = null;
  window.init();
  totalDurLabel.textContent = `${Number(window.DUR || 0).toFixed(1)}s`;
  renderBeatsEditor();
}

function fitStageToViewport() {
  const [W, H] = aspectSelect.value.split("x").map(Number);
  const ratio = W / H;

  const maxW = Math.min(window.innerWidth - 32, W >= H ? 760 : 440);
  const maxH = Math.min(window.innerHeight * 0.8, 820);

  let boxW = maxW;
  let boxH = boxW / ratio;

  if (boxH > maxH) {
    boxH = maxH;
    boxW = boxH * ratio;
  }

  stageWrapper.style.maxWidth = "none";
  stageWrapper.style.maxHeight = "none";
  stageWrapper.style.width = `${Math.round(boxW)}px`;
  stageWrapper.style.height = `${Math.round(boxH)}px`;

  const scale = boxW / W;
  const stage = document.getElementById("stage");
  stage.style.width = `${W}px`;
  stage.style.height = `${H}px`;
  stage.style.transform = `scale(${scale.toFixed(5)})`;
}

function applyAspect(reinit = true) {
  const [W, H] = aspectSelect.value.split("x").map(Number);
  window.CFG = { W, H };
  if (reinit) {
    const sv = document.getElementById("svg");
    sv.setAttribute("width", W);
    sv.setAttribute("height", H);
    sv.setAttribute("viewBox", `0 0 ${W} ${H}`);
  }
  fitStageToViewport();
}

function renderBeatsEditor(activeIdx = -1) {
  beatsList.innerHTML = "";
  (window.BEATS || []).forEach((b, idx) => {
    const div = document.createElement("div");
    div.className = `beat-item ${idx === activeIdx ? "active" : ""}`;
    div.innerHTML = `
      <div class="beat-head">
        <span>#${idx + 1} (${b.t.toFixed(1)}s – ${(b.t + b.d).toFixed(1)}s)</span>
        <span>${b.text.replace(/[*{}]/g, "")}</span>
      </div>
      <div class="beat-controls">
        <select data-idx="${idx}" data-field="archetype">
          ${SCENE_ARCHETYPES.map((a) => `<option value="${a.id}" ${b.archetype === a.id ? "selected" : ""}>${a.label}</option>`).join("")}
        </select>
        <select data-idx="${idx}" data-field="outfit">
          ${OUTFITS.map((o) => `<option value="${o.id}" ${b.outfit === o.id ? "selected" : ""}>${o.label}</option>`).join("")}
        </select>
        <input type="number" step="0.2" min="0.8" max="20" data-idx="${idx}" data-field="d" value="${b.d}" />
      </div>
      <div class="beat-controls">
        <select data-idx="${idx}" data-field="bg">
          ${PALETTES.map((p) => `<option value="${p.id}" ${b.bg === p.id ? "selected" : ""}>خلفية: ${p.label}</option>`).join("")}
        </select>
        <select data-idx="${idx}" data-field="tr">
          ${[{ id: "cut", label: "قطع مباشر" }, ...TRANSITIONS].map((tr) => `<option value="${tr.id}" ${b.tr === tr.id ? "selected" : ""}>انتقال: ${tr.label}</option>`).join("")}
        </select>
        <div></div>
      </div>
    `;
    beatsList.appendChild(div);
  });

  beatsList.querySelectorAll("select, input").forEach((el) => {
    el.addEventListener("change", (e) => {
      const idx = Number(e.target.dataset.idx);
      const field = e.target.dataset.field;
      if (field === "d") {
        beatsConfig[idx].d = Math.max(0.8, parseFloat(e.target.value) || 2);
      } else {
        beatsConfig[idx][field] = e.target.value;
      }
      syncEngineBeats();
    });
  });
}

function fireDueSfx(t) {
  const beats = window.BEATS || [];
  beats.forEach((b, bi) => {
    if (bi > 0 && t >= b.t - 0.25 && t <= b.t + 0.1) {
      const trKey = `tr_${bi}`;
      if (!firedSfxKeys.has(trKey)) {
        firedSfxKeys.add(trKey);
        if (b.tr === "wipe") triggerSfx("whoosh", -6);
        else if (b.tr === "iris") triggerSfx("swell", -6);
        else if (b.tr === "fade") triggerSfx("soft", -7);
      }
    }
    (b.sfx || []).forEach(([ltOff, sfxName, db], si) => {
      const absT = b.t + ltOff;
      const key = `s_${bi}_${si}`;
      if (t >= absT && !firedSfxKeys.has(key)) {
        firedSfxKeys.add(key);
        triggerSfx(sfxName, db ?? -5);
      }
    });
  });
}

function stopPlayback(reset = false) {
  isPlaying = false;
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (!audioEl.paused) {
    audioEl.pause();
  }
  if (reset) {
    playOffsetSec = 0;
    if (audioEl.src) audioEl.currentTime = 0;
    window.render(0);
    progressFill.style.width = "0%";
  }
}

function startPlayback({ exportVideo = false } = {}) {
  stopPlayback(false);
  ensureAudioCtx();
  firedSfxKeys.clear();

  const dur = Number(window.DUR || 10);
  if (playOffsetSec >= dur - 0.05) {
    playOffsetSec = 0;
  }

  let recorder = null;
  let chunks = [];

  if (exportVideo && typeof MediaRecorder !== "undefined") {
    playOffsetSec = 0;
    if (audioEl.src) audioEl.currentTime = 0;

    const [W, H] = aspectSelect.value.split("x").map(Number);
    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = W;
    exportCanvas.height = H;
    const ectx = exportCanvas.getContext("2d");

    const canvasStream = exportCanvas.captureStream(30);
    const tracks = [...canvasStream.getVideoTracks()];
    if (mediaStreamDest?.stream) {
      tracks.push(...mediaStreamDest.stream.getAudioTracks());
    }
    const stream = new MediaStream(tracks);
    const mime = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find((m) =>
      MediaRecorder.isTypeSupported(m)
    );

    recorder = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 6000000 } : undefined);
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mime || "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "khatt-w-noor.webm";
      a.click();
      URL.revokeObjectURL(url);
      isExporting = false;
      exportBtn.disabled = false;
      statusBar.textContent = "تم تصدير وتنزيل الفيديو بنجاح.";
    };

    const drawSvgToCanvas = () => {
      const svgEl = document.getElementById("svg");
      const serializer = new XMLSerializer();
      const svgStr = serializer.serializeToString(svgEl);
      const img = new Image();
      const svgBlob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(svgBlob);
      img.onload = () => {
        ectx.clearRect(0, 0, W, H);
        ectx.drawImage(img, 0, 0, W, H);
        URL.revokeObjectURL(url);
      };
      img.src = url;
    };

    window.__drawExportFrame = drawSvgToCanvas;
    recorder.start(200);
    isExporting = true;
    exportBtn.disabled = true;
    statusBar.textContent = "جاري تصدير الفيديو بالصوت والمؤثرات... انتظر حتى النهاية.";
  } else {
    statusBar.textContent = "جاري التشغيل...";
  }

  if (audioEl.src) {
    audioEl.currentTime = playOffsetSec;
    audioEl.play().catch(() => {});
  }

  isPlaying = true;
  playStartMs = performance.now();

  const step = (nowMs) => {
    if (!isPlaying) return;
    const elapsed =
      audioEl.src && !audioEl.paused
        ? audioEl.currentTime
        : playOffsetSec + (nowMs - playStartMs) / 1000;

    const clamped = Math.min(dur, Math.max(0, elapsed));
    window.render(clamped);
    fireDueSfx(clamped);

    if (isExporting && typeof window.__drawExportFrame === "function") {
      window.__drawExportFrame();
    }

    progressFill.style.width = `${((clamped / Math.max(0.1, dur)) * 100).toFixed(1)}%`;

    if (clamped >= dur - 0.02 || (audioEl.src && audioEl.ended)) {
      playOffsetSec = 0;
      isPlaying = false;
      if (recorder && recorder.state !== "inactive") {
        recorder.stop();
      } else {
        statusBar.textContent = "اكتمل التشغيل.";
      }
      return;
    }

    rafId = requestAnimationFrame(step);
  };

  rafId = requestAnimationFrame(step);
}

let cueIndex = 1;
tapCueBtn.addEventListener("click", () => {
  const lines = scriptEditor.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return;
  const curTime = audioEl.src && !audioEl.paused ? audioEl.currentTime : playOffsetSec;
  if (!Array.isArray(manualStarts) || manualStarts.length !== lines.length) {
    manualStarts = lines.map((_, i) => (i === 0 ? 0 : i * 2.2));
    cueIndex = 1;
  }
  if (cueIndex < lines.length) {
    manualStarts[cueIndex] = Math.max(manualStarts[cueIndex - 1] + 0.5, Number(curTime.toFixed(2)));
    beatsConfig = buildBeatsFromLines(lines, audioDuration, audioSpeechSegments);
    syncEngineBeats();
    statusBar.textContent = `تم ضبط بداية الجملة #${cueIndex + 1} عند ${manualStarts[cueIndex]}s.`;
    cueIndex++;
  } else {
    statusBar.textContent = "تم تحديد توقيت جميع الجمل.";
  }
});

resetCuesBtn.addEventListener("click", () => {
  manualStarts = null;
  cueIndex = 1;
  beatsConfig = buildBeatsFromLines(scriptEditor.value.split(/\r?\n/), audioDuration, audioSpeechSegments);
  syncEngineBeats();
  statusBar.textContent = "تمت إعادة ضبط التوقيت التلقائي.";
});

function applyTemplate(tplKey) {
  manualStarts = null;
  cueIndex = 1;
  beatsConfig = [];
  scriptEditor.value = TEMPLATES[tplKey] || DEFAULT_SCRIPT;
  beatsConfig = buildBeatsFromLines(scriptEditor.value.split("\n"), audioDuration, audioSpeechSegments);
  syncEngineBeats();
  statusBar.textContent = "تم تحميل القالب وتوليد المشاهد والملابس المتنوعة.";
}

tplHistoryBtn.addEventListener("click", () => applyTemplate("history"));
tplReflectionBtn.addEventListener("click", () => applyTemplate("reflection"));
tplQuestionBtn.addEventListener("click", () => applyTemplate("question"));
tplBoostBtn.addEventListener("click", () => applyTemplate("boost"));

audioFileInput.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  manualStarts = null;
  cueIndex = 1;
  const url = URL.createObjectURL(file);
  audioEl.src = url;
  if (audioCtx && !voiceSourceNode) {
    voiceSourceNode = audioCtx.createMediaElementSource(audioEl);
    voiceSourceNode.connect(audioCtx.destination);
    voiceSourceNode.connect(mediaStreamDest);
  }
  audioStatus.textContent = `تم تحميل: ${file.name} — جاري تحليل الإيقاع الصوتي...`;
  const linesCount = scriptEditor.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).length || 1;
  audioSpeechSegments = await analyzeAudioSegments(file, linesCount);
  if (audioDuration && Number.isFinite(audioDuration)) {
    beatsConfig = buildBeatsFromLines(scriptEditor.value.split(/\r?\n/), audioDuration, audioSpeechSegments);
    syncEngineBeats();
  }
});

audioEl.addEventListener("loadedmetadata", () => {
  if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
    audioDuration = audioEl.duration;
    audioStatus.textContent = audioSpeechSegments
      ? `مدة الصوت: ${audioDuration.toFixed(1)}s — تم التوزيع حسب الوقفات الصوتية.`
      : `مدة الصوت: ${audioDuration.toFixed(1)}s — تم توزيع المشاهد تلقائيًا.`;
    beatsConfig = buildBeatsFromLines(scriptEditor.value.split(/\r?\n/), audioDuration, audioSpeechSegments);
    syncEngineBeats();
  }
});

loadPresetBtn.addEventListener("click", () => applyTemplate("history"));

applyScriptBtn.addEventListener("click", async () => {
  const file = audioFileInput.files?.[0];
  const linesCount = scriptEditor.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).length || 1;
  if (!manualStarts && file) {
    audioSpeechSegments = await analyzeAudioSegments(file, linesCount);
  }
  beatsConfig = [];
  beatsConfig = buildBeatsFromLines(scriptEditor.value.split(/\r?\n/), audioDuration, audioSpeechSegments);
  syncEngineBeats();
  statusBar.textContent = "تم توليد مشاهد متنوعة بدون تكرار مع الشخصية المتحدثة والملابس.";
});

addBeatBtn.addEventListener("click", () => {
  const nextIdx = beatsConfig.length;
  const inferred = inferSceneFromMeaning("مشهد جديد *بالتأكيد*", nextIdx, nextIdx + 1, beatsConfig.map((b) => b.archetype));
  beatsConfig.push({
    t: 0,
    d: 2.5,
    archetype: inferred.archetype,
    outfit: "auto",
    bg: inferred.bg,
    text: "مشهد جديد *بالتأكيد*",
    tr: TRANSITIONS[nextIdx % TRANSITIONS.length].id,
    at: inferred.at,
    focus: inferred.focus,
    push: inferred.push,
    sfx: inferred.sfx,
    draw: drawByArchetype(inferred.archetype, nextIdx, nextIdx + 1, "auto")
  });
  scriptEditor.value = beatsConfig.map((b) => b.text).join("\n");
  manualStarts = null;
  audioSpeechSegments = null;
  syncEngineBeats();
});

aspectSelect.addEventListener("change", () => {
  applyAspect(true);
  window.init();
  totalDurLabel.textContent = `${Number(window.DUR || 0).toFixed(1)}s`;
  statusBar.textContent = "تم تغيير الأبعاد؛ يُفضّل إعادة تحميل الصفحة لضبط الثوابت الهندسية بالكامل.";
});

playBtn.addEventListener("click", () => startPlayback({ exportVideo: false }));
pauseBtn.addEventListener("click", () => {
  if (!isPlaying) return;
  playOffsetSec = audioEl.src && !audioEl.paused ? audioEl.currentTime : playOffsetSec + (performance.now() - playStartMs) / 1000;
  stopPlayback(false);
  statusBar.textContent = "تم الإيقاف المؤقت.";
});
exportBtn.addEventListener("click", () => startPlayback({ exportVideo: true }));

exportJsonBtn.addEventListener("click", () => {
  const data = {
    dur: window.DUR,
    beats: beatsConfig.map(({ t, d, archetype, outfit, bg, text, tr, at, focus, push, sfx }) => ({
      t, d, archetype, outfit, bg, text, tr, at, focus, push, sfx
    }))
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "khatt-w-noor-beats.json";
  a.click();
  URL.revokeObjectURL(url);
  statusBar.textContent = "تم تصدير ملف khatt-w-noor-beats.json.";
});

window.addEventListener("resize", fitStageToViewport);

// تهيئة أولية
applyAspect(false);
beatsConfig = buildBeatsFromLines(DEFAULT_SCRIPT.split("\n"), null, null);
syncEngineBeats();
fitStageToViewport();
