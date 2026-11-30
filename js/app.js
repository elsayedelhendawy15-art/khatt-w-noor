const DEFAULT_SCRIPT = `فجر في ساحة المسجد/ والصفوف *تستعد*
في قلب الصحراء/ قام *قائد* يجمع صفوفه
الساعات مجمّدة/ ومفيش *أي صوت*
ليه أغلب الناس/ بتجري طول *اليوم*؟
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
  entertainment: `في ميكروباص واحد/ 5 أنواع *ناس*
واحد يطلب ينزل/ قبل المحطة *بكيلو*
والتاني نايم/ على اللي *جنبه*
والسواق؟ هو الوحيد/ اللي عارف *الطريق*`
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

const DRESS_OPTIONS = [
  { id: "auto", label: "لباس: تلقائي" },
  { id: "thobe", label: "لباس: ثوب" },
  { id: "abaya", label: "لباس: عباءة" },
  { id: "hoodie", label: "لباس: هودي" },
  { id: "shirt", label: "لباس: قميص" }
];

const SCENE_ARCHETYPES = [
  { id: "auto", label: "مشهد: تلقائي ذكي" },
  { id: "mosque_dawn", label: "تاريخي: فجر في ساحة المسجد" },
  { id: "commander_speech", label: "تاريخي: خطبة القائد والصفوف" },
  { id: "army_march", label: "تاريخي: مسير الصفوف والرايات" },
  { id: "night_lantern", label: "قصصي: ليل وفانوس مضيء" },
  { id: "city_book", label: "قصصي: شارع المدينة وكتاب القرار" },
  { id: "nile_door", label: "قصصي: ضفة النيل وباب النور" },
  { id: "time_freeze", label: "زمني: توقف الزمن والساعة" },
  { id: "silence_pause", label: "درامي: سكون وحلقات التركيز" },
  { id: "crowd_question", label: "تساؤل: حيرة الناس والسؤال" },
  { id: "growth_bars", label: "تراكم: صعود المنحنى والنتيجة" }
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
let audioPeaks = null;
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

// دوال مساعدة آمنة في حال لم تُصدّر من engine.js
const safeClamp = (v, a = 0, b = 1) =>
  typeof window.clamp === "function" ? window.clamp(v, a, b) : Math.max(a, Math.min(b, v));
const safeEase = (k) =>
  typeof window.ease === "function" ? window.ease(k) : (k = safeClamp(k), k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const safeEaseOut = (k) =>
  typeof window.easeOut === "function" ? window.easeOut(k) : 1 - Math.pow(1 - safeClamp(k), 3);
const safeSpan = (t, a, b, f = safeEase) =>
  typeof window.span === "function" ? window.span(t, a, b, f) : f(safeClamp((t - a) / (b - a)));
const safeWob = (t, f = 1, a = 1, ph = 0) =>
  typeof window.wob === "function" ? window.wob(t, f, a, ph) : Math.sin((t * f + ph) * Math.PI * 2) * a;

function safeRender(t) {
  try {
    if (typeof window.render === "function") {
      window.render(t);
    }
  } catch (err) {
    console.error("Render error:", err);
    statusBar.textContent = `تنبيه أثناء الرسم: ${err.message}`;
  }
}

function ensureAudioCtx() {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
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
      audioCtx.resume().catch(() => {});
    }
  } catch {}
}

async function analyzeAudioSegments(file, numBeats) {
  try {
    ensureAudioCtx();
    if (!audioCtx) return null;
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

    const maxE = Math.max(...energies, 0.0001);
    audioPeaks = energies.map((e) => Math.min(1, e / maxE));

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
    audioPeaks = null;
    return null;
  }
}

function getAudioLevelAt(t) {
  if (!audioPeaks || !audioPeaks.length || !audioDuration) {
    return 0.35 + 0.25 * Math.sin(t * 6);
  }
  const idx = Math.min(
    audioPeaks.length - 1,
    Math.max(0, Math.floor((t / audioDuration) * audioPeaks.length))
  );
  return audioPeaks[idx] || 0;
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
  try {
    ensureAudioCtx();
    if (!audioCtx || !masterGain) return;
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
  } catch {}
}

function fallbackBackdrop(kind, lt = 0) {
  const u = window.u || 1, W = window.W || 1080, GY = window.GY || 1430, CX = window.CX || 540;
  const ink = window.BG?.ink || "#1B1511";
  const topY = Math.max((window.SAFE || 500) + 30 * u, GY - 450 * u);

  if (typeof window.back === "function") {
    try {
      const res = window.back(kind, lt, 0);
      if (typeof res === "string" && res.trim()) return res;
    } catch {}
  }

  if (kind === "mosque" || kind === "arcade") {
    let s = `<g opacity="0.2">`;
    for (let i = -3; i <= 3; i++) {
      const ax = CX + i * 155 * u;
      s += `<path d="M${ax - 45 * u} ${GY} L${ax - 45 * u} ${topY + 90 * u} Q${ax} ${topY + 35 * u} ${ax + 45 * u} ${topY + 90 * u} L${ax + 45 * u} ${GY}" fill="none" stroke="${ink}" stroke-width="${2 * u}"/>`;
    }
    return s + `</g>`;
  }

  if (kind === "city") {
    let s = `<g opacity="0.18">`;
    for (let i = -3; i <= 3; i++) {
      const bx = CX + i * 145 * u;
      const bh = (120 + (Math.abs(i) % 2) * 45) * u;
      s += `<rect x="${bx - 38 * u}" y="${GY - bh}" width="${76 * u}" height="${bh}" fill="none" stroke="${ink}" stroke-width="${1.8 * u}"/>`;
    }
    return s + `</g>`;
  }

  if (kind === "dunes" || kind === "palm") {
    return `<g opacity="0.2">
      <path d="M-20 ${GY - 60 * u} Q${CX * 0.5} ${GY - 120 * u} ${CX} ${GY - 70 * u} T${W + 20} ${GY - 90 * u}" fill="none" stroke="${ink}" stroke-width="${2 * u}"/>
    </g>`;
  }

  return `<g opacity="0.14">
    <line x1="${CX - 250 * u}" y1="${GY - 380 * u}" x2="${CX + 250 * u}" y2="${GY - 380 * u}" stroke="${window.OR || "#EE7B30"}" stroke-width="${2 * u}" stroke-dasharray="${14 * u} ${12 * u}"/>
  </g>`;
}

function drawLanternOrTarget(x, y, k = 1, t = 0) {
  const u = window.u || 1;
  if (typeof window.lantern === "function") {
    try {
      const res = window.lantern(x, y, k, t);
      if (typeof res === "string" && res.trim()) return res;
    } catch {}
  }
  const sway = safeWob(t, 2.2, 6 * u);
  const glowSvg = typeof window.glow === "function" ? window.glow(x, y, 110 * u * k, 0.45 * k) : "";
  return (
    glowSvg +
    `<g transform="translate(${x + sway} ${y})" opacity="${Math.min(1, k * 2)}">
      <line x1="0" y1="${-45 * u}" x2="0" y2="${-24 * u}" stroke="${window.INK || "#1B1511"}" stroke-width="${2.5 * u}"/>
      <rect x="${-16 * u}" y="${-24 * u}" width="${32 * u}" height="${48 * u}" rx="${10 * u}" fill="${window.OR || "#EE7B30"}" stroke="${window.INK || "#1B1511"}" stroke-width="${2.5 * u}"/>
      <line x1="0" y1="${-24 * u}" x2="0" y2="${24 * u}" stroke="${window.INK || "#1B1511"}" stroke-width="${2 * u}"/>
    </g>`
  );
}

function expressivePose(lt, t, baseMood = "talk") {
  const amp = getAudioLevelAt(t);
  const P = window.P || {};
  const idle = typeof P.idle === "function" ? P.idle(t) : (typeof P.stand === "function" ? P.stand() : {});
  const talk = typeof P.talk === "function" ? P.talk(t + amp * 0.4) : (typeof P.walk === "function" ? P.walk(t) : {});

  if (typeof window.seqPose === "function") {
    try {
      const p = window.seqPose(lt, [
        [0, baseMood === "walk" && typeof P.walk === "function" ? P.walk(t) : idle],
        [0.35, talk],
        [1.1, baseMood === "raise" && typeof P.raise === "function" ? P.raise(t) : talk]
      ]);
      if (p) {
        return {
          ...p,
          head: (p.head || 0) + safeWob(t, 2.8, 4 * (0.4 + amp)),
          lean: (p.lean || 0) + safeWob(t, 1.3, 2 * (0.4 + amp))
        };
      }
    } catch {}
  }

  return {
    ...talk,
    head: (talk.head || 0) + safeWob(t, 2.8, 4.5 * (0.4 + amp))
  };
}

function figureXWithWalkIn(baseX, dir, lt, t, idx) {
  const u = window.u || 1;
  const inK = typeof window.enter === "function" ? window.enter(lt, 0, 0.45, -85 * u * dir) : 0;
  const walkOffset = typeof window.walkIn === "function" ? window.walkIn(t, 0.15 + idx * 0.1) * 12 * u : 0;
  return baseX + inK + walkOffset;
}

const ALL_ARCHETYPE_IDS = SCENE_ARCHETYPES.filter((a) => a.id !== "auto").map((a) => a.id);

function inferSceneFromMeaning(text, idx, total, usedArchetypes = []) {
  const plain = text.replace(/[*{}]/g, "").trim();
  const hasAny = (words) => words.some((w) => plain.includes(w));

  let candidate = null;
  if (hasAny(["مسجد", "فجر", "صلاة", "مئذنة", "ساحة"])) {
    candidate = "mosque_dawn";
  } else if (hasAny(["قائد", "صفوف", "خطبة", "قرار", "جيش"])) {
    candidate = "commander_speech";
  } else if (hasAny(["ميكروباص", "ناس", "طريق", "محطة", "سواق", "راية", "مسير"])) {
    candidate = idx % 2 === 0 ? "army_march" : "crowd_question";
  } else if (hasAny(["ليل", "فانوس", "نور", "صحوة", "أمل"])) {
    candidate = "night_lantern";
  } else if (hasAny(["مدينة", "شارع", "كتاب", "اختيار", "فكرة"])) {
    candidate = "city_book";
  } else if (hasAny(["باب", "نيل", "فرصة", "يبدأ", "تتغير"])) {
    candidate = "nile_door";
  } else if (hasAny(["ساعة", "ساعات", "وقت", "الوقت", "عمر", "زمن", "يعدي"])) {
    candidate = "time_freeze";
  } else if (hasAny(["صوت", "سكون", "واقف", "مجمّدة", "صمت"])) {
    candidate = "silence_pause";
  } else if (hasAny(["تساؤل", "ليه", "إزاي", "؟", "محدودة"])) {
    candidate = "crowd_question";
  } else if (hasAny(["نصر", "نتيجة", "صعود", "تراكم", "أثر"])) {
    candidate = "growth_bars";
  }

  const recent = usedArchetypes.slice(-2);
  let archetype = candidate;
  if (!archetype || recent.includes(archetype)) {
    const pool = ALL_ARCHETYPE_IDS.filter((id) => !recent.includes(id));
    archetype = pool[(idx * 3 + plain.length) % pool.length] || ALL_ARCHETYPE_IDS[idx % ALL_ARCHETYPE_IDS.length];
  }

  const defaultDressMap = {
    mosque_dawn: "thobe",
    commander_speech: "thobe",
    army_march: "thobe",
    night_lantern: "hoodie",
    city_book: "abaya",
    nile_door: "shirt",
    time_freeze: "shirt",
    silence_pause: "hoodie",
    crowd_question: "shirt",
    growth_bars: "shirt"
  };

  const bgMap = {
    mosque_dawn: "peach",
    commander_speech: "sand",
    army_march: "cream",
    night_lantern: "night",
    city_book: "cream",
    nile_door: "sand",
    time_freeze: "sand",
    silence_pause: "navy",
    crowd_question: "navy",
    growth_bars: "peach"
  };

  const u = window.u || 1, CX = window.CX || 540, GY = window.GY || 1430, MID = window.MID || 1280;
  const shotKind = idx % 3;
  const tr = idx === 0 ? "cut" : shotKind === 1 ? "wipe" : "iris";
  const targetPt = [CX + (idx % 2 === 0 ? 120 : -120) * u, GY - 210 * u];

  return {
    archetype,
    dress: defaultDressMap[archetype] || "shirt",
    bg: bgMap[archetype] || "cream",
    tr,
    at: targetPt,
    focus: shotKind === 2 ? targetPt : [CX, MID],
    push: shotKind === 2 ? 0.075 : shotKind === 1 ? 0.035 : 0.025,
    pan: shotKind === 1 ? [(idx % 2 === 0 ? 1 : -1) * 28 * u, -8 * u] : [(idx % 2 === 0 ? 1 : -1) * 10 * u, 0],
    sfx: [[0.25, "pop", -6], [0.75, "chime", -6]]
  };
}

function resolveDress(explicitDress, inferredDress) {
  return explicitDress && explicitDress !== "auto" ? explicitDress : inferredDress;
}

function drawByArchetype(archetype, idx, total, explicitDress = "auto") {
  const u = window.u || 1, CX = window.CX || 540, GY = window.GY || 1430;
  const dir = idx % 2 === 0 ? 1 : -1;
  const sideX = CX + dir * 130 * u;
  const figX = CX - dir * 95 * u;
  const inferred = inferSceneFromMeaning("", idx, total, []);
  const dress = resolveDress(explicitDress, inferred.dress);
  const target = [sideX, GY - 220 * u];
  const drawFig = (opts) => (typeof window.fig === "function" ? window.fig(opts) : "");
  const drawCrowd = (n, o, fn) => (typeof window.crowd === "function" ? window.crowd(n, o, fn) : "");

  return (lt, t) => {
    try {
      switch (archetype) {
        case "mosque_dawn": {
          const reachK = safeSpan(lt, 0.35, 1.0, safeEase);
          const ringsSvg = typeof window.rings === "function" ? window.rings(sideX, GY - 150 * u, (80 + 35 * reachK) * u, lt) : "";
          return (
            fallbackBackdrop("mosque", lt) +
            ringsSvg +
            drawFig({
              x: figureXWithWalkIn(figX, dir, lt, t, idx),
              dir,
              pose: expressivePose(lt, t, "raise"),
              dress,
              aim: reachK > 0.2 ? { F: target } : undefined,
              look: target,
              hl: 1
            })
          );
        }
        case "commander_speech": {
          const k = safeSpan(lt, 0, 0.8, safeEaseOut);
          const arrSvg = typeof window.arrow === "function" ? window.arrow(figX + dir * 35 * u, GY - 250 * u, sideX, GY - 250 * u, k) : "";
          return (
            fallbackBackdrop("arcade", lt) +
            drawCrowd(3, { s: 0.58, gap: 120, cx: sideX }, (i) => ({
              pose: i === 1 && window.P?.lookUp ? window.P.lookUp() : (window.P?.stand ? window.P.stand() : {}),
              dress: "thobe"
            })) +
            drawFig({
              x: figureXWithWalkIn(figX, dir, lt, t, idx),
              dir,
              pose: expressivePose(lt, t, "talk"),
              dress,
              look: target,
              hl: 1
            }) +
            arrSvg
          );
        }
        case "army_march": {
          const shift = safeWob(t, 0.45, 50 * u);
          return (
            fallbackBackdrop("dunes", lt) +
            drawCrowd(4, { s: 0.6, gap: 135, cx: CX + shift }, (i) => ({
              pose: i === 2 ? expressivePose(lt, t, "walk") : (window.P?.walk ? window.P.walk(t + i * 0.15, 1.25) : {}),
              dress: i === 2 ? dress : "thobe",
              hl: i === 2 ? 1 : 0
            }))
          );
        }
        case "night_lantern": {
          const k = safeSpan(lt, 0, 0.9, safeEaseOut);
          return (
            fallbackBackdrop("palm", lt) +
            drawLanternOrTarget(sideX, GY - 225 * u, k, t) +
            drawFig({
              x: figureXWithWalkIn(figX, dir, lt, t, idx),
              dir,
              pose: expressivePose(lt, t, "talk"),
              dress,
              aim: { F: target },
              look: target,
              hl: 1
            })
          );
        }
        case "city_book": {
          const k = safeSpan(lt, 0.1, 0.85, safeEaseOut);
          const bookSvg = typeof window.book === "function" ? window.book(sideX, GY - 210 * u, k, t, 1.0) : "";
          return (
            fallbackBackdrop("city", lt) +
            bookSvg +
            drawFig({
              x: figureXWithWalkIn(figX, dir, lt, t, idx),
              dir,
              pose: expressivePose(lt, t, "talk"),
              dress,
              aim: { F: target },
              look: target,
              hl: 1
            })
          );
        }
        case "nile_door": {
          const k = safeSpan(lt, 0.15, 1.0, safeEaseOut);
          const doorSvg = typeof window.door === "function" ? window.door(sideX, k, t) : "";
          const ringsSvg = typeof window.rings === "function" ? window.rings(sideX, GY - 150 * u, 95 * u, t) : "";
          return (
            fallbackBackdrop("palm", lt) +
            doorSvg +
            ringsSvg +
            drawFig({
              x: figureXWithWalkIn(figX + k * dir * 35 * u, dir, lt, t, idx),
              dir,
              pose: expressivePose(lt, t, "talk"),
              dress,
              aim: { F: [sideX, GY - 150 * u] },
              look: [sideX, GY - 150 * u],
              hl: 1
            })
          );
        }
        case "time_freeze": {
          const k = safeSpan(lt, 0, 0.5, safeEaseOut);
          const clockSvg = typeof window.clock === "function" ? window.clock(sideX, GY - 255 * u, 62, t, 0.08, k) : "";
          return (
            fallbackBackdrop("city", lt) +
            clockSvg +
            drawFig({ x: figureXWithWalkIn(figX, dir, lt, t, idx), dir, pose: expressivePose(lt, t, "talk"), dress, look: target, hl: 1 })
          );
        }
        case "silence_pause": {
          const ringsSvg = typeof window.rings === "function" ? window.rings(CX, GY - 165 * u, 110 * u, t * 0.35, 3) : "";
          return (
            fallbackBackdrop("arcade", lt) +
            ringsSvg +
            drawFig({ x: figureXWithWalkIn(CX, dir, lt, t, idx), dir, pose: expressivePose(lt, t, "talk"), dress, hl: 1 })
          );
        }
        case "crowd_question": {
          const focusIdx = idx % 4;
          const qSvg = drawCrowd(4, { s: 0.62, gap: 145 }, (i) => ({
            pose: i === focusIdx ? expressivePose(lt, t, "talk") : (window.P?.ask ? window.P.ask(t + i * 0.2) : {}),
            dress: i === focusIdx ? dress : "shirt",
            hl: i === focusIdx ? 1 : 0
          }));
          const marks = Array.isArray(window.crowd?.last) && typeof window.qmark === "function"
            ? window.crowd.last.map((h, i) => (i === focusIdx ? window.qmark(h.top[0], h.top[1] - 36 * u, 52, safeSpan(lt, 0.1, 0.45)) : "")).join("")
            : "";
          return fallbackBackdrop("city", lt) + qSvg + marks;
        }
        case "growth_bars":
        default: {
          const k = safeSpan(lt, 0.1, 0.85, safeEaseOut);
          const barsSvg = typeof window.bars === "function" ? window.bars(sideX, [0.25, 0.48, 0.74, 1.0], k) : "";
          return (
            fallbackBackdrop("mosque", lt) +
            barsSvg +
            drawFig({ x: figureXWithWalkIn(figX, dir, lt, t, idx), dir, pose: expressivePose(lt, t, "talk"), dress, look: target, hl: 1 })
          );
        }
      }
    } catch (e) {
      console.error("Scene draw error:", e);
      return fallbackBackdrop("mosque", lt);
    }
  };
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

    const dress = prev?.dress || "auto";
    const bg = prev?.bg || inferred.bg;
    const tr = idx === 0 ? "cut" : (prev?.tr || inferred.tr);

    const beat = {
      t: startT,
      d,
      archetype,
      dress,
      bg,
      text,
      tr,
      at: inferred.at,
      focus: inferred.focus,
      push: inferred.push,
      pan: inferred.pan,
      sfx: inferred.sfx,
      draw: drawByArchetype(archetype, idx, items.length, dress)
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
    const dress = b.dress || "auto";
    return {
      ...b,
      archetype: arch,
      dress,
      _wt: undefined,
      _spans: undefined,
      _el: undefined,
      draw: drawByArchetype(arch, idx, total, dress)
    };
  });
  window.TIMING = null;
  window.DUR = null;
  try {
    if (typeof window.init === "function") {
      window.init();
    } else {
      safeRender(0);
    }
  } catch (err) {
    console.error("Init error:", err);
    statusBar.textContent = `تنبيه أثناء التهيئة: ${err.message}`;
    safeRender(0);
  }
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
  if (stage) {
    stage.style.width = `${W}px`;
    stage.style.height = `${H}px`;
    stage.style.transform = `scale(${scale.toFixed(5)})`;
  }
}

function applyAspect(reinit = true) {
  const [W, H] = aspectSelect.value.split("x").map(Number);
  window.CFG = { W, H };
  if (reinit) {
    const sv = document.getElementById("svg");
    if (sv) {
      sv.setAttribute("width", W);
      sv.setAttribute("height", H);
      sv.setAttribute("viewBox", `0 0 ${W} ${H}`);
    }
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
        <select data-idx="${idx}" data-field="dress">
          ${DRESS_OPTIONS.map((o) => `<option value="${o.id}" ${b.dress === o.id ? "selected" : ""}>${o.label}</option>`).join("")}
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

function drawCaptionOnCanvas(ectx, t, W, H) {
  const beats = window.BEATS || [];
  if (!beats.length) return;
  let active = beats[0];
  for (const b of beats) {
    if (t >= b.t - 0.02) active = b;
  }
  const lt = t - active.t;
  if (lt < -0.01 || lt > active.d + 0.05) return;

  const port = H > W;
  const u = Math.min(W / 720, H / 900);
  const pal = window.PAL?.[active.bg] || { ink: "#1B1511" };
  const fontSize = Math.round((active.size || 1) * (port ? 64 : 54) * u);
  const lineHeight = Math.round(fontSize * 1.45);
  const topY = Math.round(H * (port ? 0.235 : 0.2));

  const lines = (active.text || "").split("/").map((ln) => ln.trim()).filter(Boolean);
  ectx.save();
  ectx.direction = "rtl";
  ectx.textAlign = "center";
  ectx.textBaseline = "middle";
  ectx.font = `700 ${fontSize}px "IBM Plex Sans Arabic", system-ui, sans-serif`;

  const startY = topY - ((lines.length - 1) * lineHeight) / 2;

  lines.forEach((line, li) => {
    const parts = [];
    let hl = false;
    let buf = "";
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === "*") {
        if (buf) {
          parts.push({ text: buf, hl });
          buf = "";
        }
        hl = !hl;
      } else if (ch !== "{" && ch !== "}") {
        buf += ch;
      }
    }
    if (buf) parts.push({ text: buf, hl });

    const y = startY + li * lineHeight;
    const totalWidth = parts.reduce((acc, p) => acc + ectx.measureText(p.text + " ").width, 0);
    let cursorX = W / 2 + totalWidth / 2;

    parts.forEach((p) => {
      const token = p.text + " ";
      const w = ectx.measureText(token).width;
      ectx.fillStyle = p.hl ? "#EE7B30" : pal.ink;
      ectx.fillText(p.text, cursorX - w / 2, y);
      cursorX -= w;
    });
  });

  ectx.restore();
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
    safeRender(0);
    progressFill.style.width = "0%";
  }
}

function startPlayback({ exportVideo = false } = {}) {
  stopPlayback(false);
  ensureAudioCtx();
  firedSfxKeys.clear();

  const dur = Math.max(1, Number(window.DUR || 10));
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
      statusBar.textContent = "تم تصدير الفيديو بالنصوص والصوت والمؤثرات.";
    };

    const drawFrameToCanvas = (curT) => {
      const svgEl = document.getElementById("svg");
      if (!svgEl) return;
      const serializer = new XMLSerializer();
      const svgStr = serializer.serializeToString(svgEl);
      const img = new Image();
      const svgBlob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(svgBlob);
      img.onload = () => {
        ectx.clearRect(0, 0, W, H);
        ectx.drawImage(img, 0, 0, W, H);
        drawCaptionOnCanvas(ectx, curT, W, H);
        URL.revokeObjectURL(url);
      };
      img.src = url;
    };

    window.__drawExportFrame = drawFrameToCanvas;
    recorder.start(200);
    isExporting = true;
    exportBtn.disabled = true;
    statusBar.textContent = "جاري تصدير الفيديو بالنصوص والصوت... انتظر حتى النهاية.";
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
    safeRender(clamped);
    fireDueSfx(clamped);

    if (isExporting && typeof window.__drawExportFrame === "function") {
      window.__drawExportFrame(clamped);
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
  statusBar.textContent = "تم تحميل القالب وتوليد المشاهد والملابس.";
}

tplHistoryBtn.addEventListener("click", () => applyTemplate("history"));
tplReflectionBtn.addEventListener("click", () => applyTemplate("reflection"));
tplQuestionBtn.addEventListener("click", () => applyTemplate("question"));
tplBoostBtn.addEventListener("click", () => applyTemplate("entertainment"));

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
  audioStatus.textContent = `تم تحميل: ${file.name} — جاري تحليل وقفات ونبض الصوت...`;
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
      ? `مدة الصوت: ${audioDuration.toFixed(1)}s — تم تحليل الوقفات وضبط الكاميرا والحركة على نبض الصوت.`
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
  statusBar.textContent = "تم توليد المشاهد والملابس بدون تكرار.";
});

addBeatBtn.addEventListener("click", () => {
  const nextIdx = beatsConfig.length;
  const inferred = inferSceneFromMeaning("مشهد جديد *بالتأكيد*", nextIdx, nextIdx + 1, beatsConfig.map((b) => b.archetype));
  beatsConfig.push({
    t: 0,
    d: 2.5,
    archetype: inferred.archetype,
    dress: "auto",
    bg: inferred.bg,
    text: "مشهد جديد *بالتأكيد*",
    tr: TRANSITIONS[nextIdx % TRANSITIONS.length].id,
    at: inferred.at,
    focus: inferred.focus,
    push: inferred.push,
    pan: inferred.pan,
    sfx: inferred.sfx,
    draw: drawByArchetype(archetypeOrFallback(inferred.archetype), nextIdx, nextIdx + 1, "auto")
  });
  scriptEditor.value = beatsConfig.map((b) => b.text).join("\n");
  manualStarts = null;
  audioSpeechSegments = null;
  syncEngineBeats();
});

function archetypeOrFallback(a) {
  return ALL_ARCHETYPE_IDS.includes(a) ? a : "mosque_dawn";
}

aspectSelect.addEventListener("change", () => {
  applyAspect(true);
  try {
    if (typeof window.init === "function") window.init();
  } catch {}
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
    beats: beatsConfig.map(({ t, d, archetype, dress, bg, text, tr, at, focus, push, pan, sfx }) => ({
      t, d, archetype, dress, bg, text, tr, at, focus, push, pan, sfx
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
