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

if (scriptEditor) {
  scriptEditor.value = DEFAULT_SCRIPT;
}

let currentTemplate = "history";
let beatsConfig = [];
let manualStarts = null;
let audioDuration = null;
let audioSpeechSegments = null;
let audioCues = [];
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

function setStatus(msg) {
  if (statusBar) statusBar.textContent = msg;
}

function diagnoseStage() {
  const sv = document.getElementById("svg");
  const st = document.getElementById("stage");
  const sw = document.getElementById("stageWrapper");

  if (!sv || !st || !sw) {
    return "عناصر المسرح (#stage / #svg / #stageWrapper) غير موجودة في الصفحة.";
  }

  const svRect = sv.getBoundingClientRect();
  const childCount = sv.children ? sv.children.length : 0;

  if (typeof window.init !== "function" || typeof window.render !== "function") {
    return "دوال المحرك (init أو render) غير مُعرّفة — تحقق من مسار js/engine.js وعدم وجود خطأ قبله.";
  }

  if (!Array.isArray(window.BEATS) || window.BEATS.length === 0) {
    return "مصفوفة المشاهد (window.BEATS) فارغة.";
  }

  if (childCount === 0) {
    return "تم استدعاء render لكن لم تُضاف عناصر داخل #svg (راجع Console لمعرفة الخطأ).";
  }

  if (svRect.width < 10 || svRect.height < 10) {
    return `أبعاد #svg صغيرة جدًا (${Math.round(svRect.width)}×${Math.round(svRect.height)}) بسبب تحجيم المسرح.`;
  }

  return `المسرح نشط (${childCount} عناصر SVG) — أبعاد العرض ${Math.round(svRect.width)}×${Math.round(svRect.height)}.`;
}

function safeRender(t) {
  try {
    if (typeof window.render === "function") {
      window.render(t);
    } else {
      setStatus("تنبيه: دالة render غير متاحة من engine.js");
    }
  } catch (err) {
    console.error("Render error:", err);
    setStatus(`خطأ أثناء الرسم: ${err.message}`);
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

      if (audioEl?.src) {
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
    audioDuration = decoded.duration;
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

function buildAudioCues(items, durs, totalSec = null) {
  let cur = 0;
  const cues = items.map((text, idx) => {
    const start = Number(cur.toFixed(2));
    const dur = Number((durs[idx] ?? 2.2).toFixed(2));
    const end = Number((start + dur).toFixed(2));
    cur = end;
    return { index: idx, start, end, dur, text };
  });
  if (totalSec && cues.length) {
    cues[cues.length - 1].end = Number(Math.max(cues[cues.length - 1].start + 0.5, totalSec).toFixed(2));
    cues[cues.length - 1].dur = Number((cues[cues.length - 1].end - cues[cues.length - 1].start).toFixed(2));
  }
  audioCues = cues;
  return cues;
}

function makeNoiseBuffer(durationSec) {
  const len = Math.max(1, Math.floor(audioCtx.sampleRate * durationSec));
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function triggerSfx(name, gainDb = -4) {
  if (sfxModeSelect?.value === "off") return;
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

function buildBeatsFromLines(lines, targetDur = null, speechSegments = null, tplKey = currentTemplate) {
  const cleanLines = lines.map((l) => l.trim()).filter(Boolean);
  const items = cleanLines.length ? cleanLines : ["مرحباً بك في *خط ونور*"];
  const durs = computeDurations(items, targetDur, speechSegments);
  buildAudioCues(items, durs, targetDur);

  const seriesMap = window.TEMPLATE_TO_SERIES || {
    history: "din",
    reflection: "din",
    question: "edu",
    entertainment: "fun"
  };
  const resolvedSeries = seriesMap[tplKey] || "din";

  const scenes = items.map((_, idx) => beatsConfig[idx]?.archetype || "auto");
  const dresses = items.map((_, idx) => beatsConfig[idx]?.dress || "auto");
  const bgs = items.map((_, idx) => beatsConfig[idx]?.bg || null);
  const trs = items.map((_, idx) => (idx === 0 ? "cut" : (beatsConfig[idx]?.tr || null)));

  if (typeof window.buildBeats === "function") {
    try {
      const studioBeats = window.buildBeats(items.join("\n"), {
        series: resolvedSeries,
        template: tplKey,
        durs,
        scenes,
        dresses,
        bgs,
        trs,
        intro: true,
        outro: true
      });
      if (Array.isArray(studioBeats) && studioBeats.length) {
        let curT = 0;
        return studioBeats.map((sb, idx) => {
          const isContentBeat = idx > 0 && idx <= items.length;
          const contentIdx = isContentBeat ? idx - 1 : -1;
          const prev = contentIdx >= 0 ? beatsConfig[contentIdx] : null;
          const dur = prev?.d ?? sb.d ?? 2.2;
          const b = {
            ...sb,
            t: Number(curT.toFixed(2)),
            d: dur,
            archetype: contentIdx >= 0 ? (prev?.archetype || sb.scene || "auto") : (sb.scene || "auto"),
            dress: contentIdx >= 0 ? (prev?.dress || "auto") : "auto",
            bg: contentIdx >= 0 ? (prev?.bg || sb.bg || "cream") : (sb.bg || "cream"),
            tr: idx === 0 ? "cut" : (contentIdx >= 0 ? (prev?.tr || sb.tr || "iris") : (sb.tr || "iris"))
          };
          curT += b.d;
          return b;
        });
      }
    } catch (err) {
      console.error("studio.buildBeats error:", err);
      setStatus(`تنبيه في studio.js: ${err.message}`);
    }
  }

  let cursor = 0;
  return items.map((text, idx) => {
    const prev = beatsConfig[idx];
    const d = prev?.d ?? durs[idx];
    const b = {
      t: Number(cursor.toFixed(2)),
      d,
      archetype: prev?.archetype || "auto",
      dress: prev?.dress || "auto",
      bg: prev?.bg || "cream",
      text,
      tr: idx === 0 ? "cut" : (prev?.tr || "iris"),
      draw: () => ""
    };
    cursor += d;
    return b;
  });
}

function syncEngineBeats() {
  window.BEATS = beatsConfig.map((b) => ({
    ...b,
    _wt: undefined,
    _spans: undefined,
    _el: undefined
  }));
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
    setStatus(`خطأ أثناء التهيئة: ${err.message}`);
    safeRender(0);
  }

  if (totalDurLabel) {
    totalDurLabel.textContent = `${Number(window.DUR || 0).toFixed(1)}s`;
  }
  renderBeatsEditor();
}

function fitStageToViewport() {
  if (!stageWrapper || !aspectSelect) return;
  const [W, H] = aspectSelect.value.split("x").map(Number);
  const ratio = W / H;
  const isMobile = window.innerWidth <= 960;

  const maxW = Math.min(window.innerWidth - 28, W >= H ? 760 : isMobile ? 360 : 440);
  const maxH = Math.min(window.innerHeight * (isMobile ? 0.52 : 0.8), 820);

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
  if (!aspectSelect) return;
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
  if (!beatsList) return;
  beatsList.innerHTML = "";
  (window.BEATS || []).forEach((b, idx) => {
    const div = document.createElement("div");
    div.className = `beat-item ${idx === activeIdx ? "active" : ""}`;
    div.innerHTML = `
      <div class="beat-head">
        <span>#${idx + 1} (${Number(b.t || 0).toFixed(1)}s – ${(Number(b.t || 0) + Number(b.d || 0)).toFixed(1)}s)</span>
        <span>${(b.text || "").replace(/[*{}]/g, "")}</span>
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
      if (!beatsConfig[idx]) return;
      if (field === "d") {
        beatsConfig[idx].d = Math.max(0.8, parseFloat(e.target.value) || 2);
      } else {
        beatsConfig[idx][field] = e.target.value;
      }
      const lines = scriptEditor.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      beatsConfig = buildBeatsFromLines(lines, audioDuration, audioSpeechSegments, currentTemplate);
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

function getSyncedCaptionBeat(t) {
  const beats = window.BEATS || [];
  if (!beats.length) return null;

  if (audioEl?.src && audioCues.length) {
    const cue = audioCues.find((c) => t >= c.start - 0.02 && t <= c.end + 0.05) || audioCues[audioCues.length - 1];
    const matchedBeat = beats.find((b) => (b.text || "").trim() === (cue.text || "").trim());
    if (matchedBeat) {
      return {
        ...matchedBeat,
        t: cue.start,
        d: Math.max(0.4, cue.end - cue.start)
      };
    }
  }

  let active = beats[0];
  for (const b of beats) {
    if (t >= b.t - 0.02) active = b;
  }
  return active;
}

function drawCaptionOnCanvas(ectx, t, W, H) {
  const active = getSyncedCaptionBeat(t);
  if (!active) return;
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
  if (audioEl && !audioEl.paused) {
    audioEl.pause();
  }
  if (reset) {
    playOffsetSec = 0;
    if (audioEl?.src) audioEl.currentTime = 0;
    safeRender(0);
    if (progressFill) progressFill.style.width = "0%";
  }
}

function startPlayback({ exportVideo = false } = {}) {
  stopPlayback(false);
  ensureAudioCtx();
  firedSfxKeys.clear();

  const dur = audioEl?.src && Number.isFinite(audioEl.duration) && audioEl.duration > 0
    ? Math.max(Number(window.DUR || 0), audioEl.duration)
    : Math.max(1, Number(window.DUR || 10));

  if (playOffsetSec >= dur - 0.05) {
    playOffsetSec = 0;
  }

  let recorder = null;
  let chunks = [];

  if (exportVideo && typeof MediaRecorder !== "undefined") {
    playOffsetSec = 0;
    if (audioEl?.src) audioEl.currentTime = 0;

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
      if (exportBtn) exportBtn.disabled = false;
      setStatus("تم تصدير الفيديو بالنصوص والصوت والمؤثرات.");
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
    if (exportBtn) exportBtn.disabled = true;
    setStatus("جاري تصدير الفيديو بالنصوص والصوت... انتظر حتى النهاية.");
  } else {
    setStatus("جاري التشغيل...");
  }

  if (audioEl?.src) {
    audioEl.currentTime = playOffsetSec;
    audioEl.play().catch(() => {});
  }

  isPlaying = true;
  playStartMs = performance.now();

  const step = (nowMs) => {
    if (!isPlaying) return;
    const elapsed =
      audioEl?.src && !audioEl.paused
        ? audioEl.currentTime
        : playOffsetSec + (nowMs - playStartMs) / 1000;

    const clamped = Math.min(dur, Math.max(0, elapsed));
    safeRender(clamped);
    fireDueSfx(clamped);

    if (isExporting && typeof window.__drawExportFrame === "function") {
      window.__drawExportFrame(clamped);
    }

    if (progressFill) {
      progressFill.style.width = `${((clamped / Math.max(0.1, dur)) * 100).toFixed(1)}%`;
    }

    if (clamped >= dur - 0.02 || (audioEl?.src && audioEl.ended)) {
      playOffsetSec = 0;
      isPlaying = false;
      if (recorder && recorder.state !== "inactive") {
        recorder.stop();
      } else {
        setStatus(`اكتمل التشغيل. ${diagnoseStage()}`);
      }
      return;
    }

    rafId = requestAnimationFrame(step);
  };

  rafId = requestAnimationFrame(step);
  setStatus(`جاري التشغيل... ${diagnoseStage()}`);
}

let cueIndex = 1;
tapCueBtn?.addEventListener("click", () => {
  const lines = scriptEditor.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return;
  const curTime = audioEl?.src && !audioEl.paused ? audioEl.currentTime : playOffsetSec;
  if (!Array.isArray(manualStarts) || manualStarts.length !== lines.length) {
    manualStarts = lines.map((_, i) => (i === 0 ? 0 : i * 2.2));
    cueIndex = 1;
  }
  if (cueIndex < lines.length) {
    manualStarts[cueIndex] = Math.max(manualStarts[cueIndex - 1] + 0.5, Number(curTime.toFixed(2)));
    beatsConfig = buildBeatsFromLines(lines, audioDuration, audioSpeechSegments, currentTemplate);
    syncEngineBeats();
    setStatus(`تم ضبط بداية الجملة #${cueIndex + 1} عند ${manualStarts[cueIndex]}s.`);
    cueIndex++;
  } else {
    setStatus("تم تحديد توقيت جميع الجمل.");
  }
});

resetCuesBtn?.addEventListener("click", () => {
  manualStarts = null;
  cueIndex = 1;
  beatsConfig = buildBeatsFromLines(scriptEditor.value.split(/\r?\n/), audioDuration, audioSpeechSegments, currentTemplate);
  syncEngineBeats();
  setStatus("تمت إعادة ضبط التوقيت التلقائي.");
});

function applyTemplate(tplKey) {
  currentTemplate = TEMPLATES[tplKey] ? tplKey : "history";
  manualStarts = null;
  cueIndex = 1;
  beatsConfig = [];
  scriptEditor.value = TEMPLATES[currentTemplate] || DEFAULT_SCRIPT;
  beatsConfig = buildBeatsFromLines(
    scriptEditor.value.split("\n"),
    audioDuration,
    audioSpeechSegments,
    currentTemplate
  );
  syncEngineBeats();
  const seriesLabel = (window.TEMPLATE_TO_SERIES?.[currentTemplate] || "din").toUpperCase();
  setStatus(`تم تحميل القالب (${currentTemplate} → ${seriesLabel}). ${diagnoseStage()}`);
}

tplHistoryBtn?.addEventListener("click", () => applyTemplate("history"));
tplReflectionBtn?.addEventListener("click", () => applyTemplate("reflection"));
tplQuestionBtn?.addEventListener("click", () => applyTemplate("question"));
tplBoostBtn?.addEventListener("click", () => applyTemplate("entertainment"));

audioFileInput?.addEventListener("change", async (e) => {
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
  if (audioStatus) {
    audioStatus.textContent = `تم تحميل: ${file.name} — جاري تحليل وقفات ونبض الصوت...`;
  }
  const linesCount = scriptEditor.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).length || 1;
  audioSpeechSegments = await analyzeAudioSegments(file, linesCount);
  if (audioDuration && Number.isFinite(audioDuration)) {
    beatsConfig = buildBeatsFromLines(scriptEditor.value.split(/\r?\n/), audioDuration, audioSpeechSegments, currentTemplate);
    syncEngineBeats();
  }
});

audioEl?.addEventListener("loadedmetadata", () => {
  if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
    audioDuration = audioEl.duration;
    if (audioStatus) {
      audioStatus.textContent = audioSpeechSegments
        ? `مدة الصوت: ${audioDuration.toFixed(1)}s — تم تحليل الوقفات وتوزيع المدد.`
        : `مدة الصوت: ${audioDuration.toFixed(1)}s — تم توزيع المشاهد تلقائيًا.`;
    }
    beatsConfig = buildBeatsFromLines(scriptEditor.value.split(/\r?\n/), audioDuration, audioSpeechSegments, currentTemplate);
    syncEngineBeats();
  }
});

loadPresetBtn?.addEventListener("click", () => applyTemplate("history"));

applyScriptBtn?.addEventListener("click", async () => {
  const file = audioFileInput?.files?.[0];
  const linesCount = scriptEditor.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).length || 1;
  if (!manualStarts && file) {
    audioSpeechSegments = await analyzeAudioSegments(file, linesCount);
  }
  beatsConfig = [];
  beatsConfig = buildBeatsFromLines(scriptEditor.value.split(/\r?\n/), audioDuration, audioSpeechSegments, currentTemplate);
  syncEngineBeats();
  setStatus(`تم توليد المشاهد من النص. ${diagnoseStage()}`);
});

addBeatBtn?.addEventListener("click", () => {
  beatsConfig.push({
    t: 0,
    d: 2.5,
    archetype: "auto",
    dress: "auto",
    bg: "cream",
    text: "مشهد جديد *بالتأكيد*",
    tr: TRANSITIONS[beatsConfig.length % TRANSITIONS.length].id,
    draw: () => ""
  });
  scriptEditor.value = beatsConfig.map((b) => b.text).join("\n");
  manualStarts = null;
  audioSpeechSegments = null;
  syncEngineBeats();
});

aspectSelect?.addEventListener("change", () => {
  applyAspect(true);
  try {
    if (typeof window.init === "function") window.init();
  } catch {}
  if (totalDurLabel) {
    totalDurLabel.textContent = `${Number(window.DUR || 0).toFixed(1)}s`;
  }
  setStatus("تم تغيير الأبعاد؛ يُفضّل إعادة تحميل الصفحة لضبط الثوابت الهندسية بالكامل.");
});

playBtn?.addEventListener("click", () => startPlayback({ exportVideo: false }));
pauseBtn?.addEventListener("click", () => {
  if (!isPlaying) return;
  playOffsetSec = audioEl?.src && !audioEl.paused
    ? audioEl.currentTime
    : playOffsetSec + (performance.now() - playStartMs) / 1000;
  stopPlayback(false);
  setStatus("تم الإيقاف المؤقت.");
});
exportBtn?.addEventListener("click", () => startPlayback({ exportVideo: true }));

exportJsonBtn?.addEventListener("click", () => {
  const data = {
    template: currentTemplate,
    dur: window.DUR,
    cues: audioCues,
    beats: beatsConfig.map(({ t, d, archetype, dress, bg, text, tr }) => ({
      t, d, archetype, dress, bg, text, tr
    }))
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "khatt-w-noor-beats.json";
  a.click();
  URL.revokeObjectURL(url);
  setStatus("تم تصدير ملف khatt-w-noor-beats.json.");
});

window.addEventListener("resize", fitStageToViewport);

// تهيئة أولية
applyAspect(false);
beatsConfig = buildBeatsFromLines(DEFAULT_SCRIPT.split("\n"), null, null, currentTemplate);
syncEngineBeats();
fitStageToViewport();
setStatus(diagnoseStage());
