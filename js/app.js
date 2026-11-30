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

function makeNoiseBuffer(durationSec) {
  const len = Math.max(1, Math.floor(audioCtx.sampleRate * durationSec));
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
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
  if (!audioEl.paused) audioEl.pause();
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
  if (playOffsetSec >= dur - 0.05) playOffsetSec = 0;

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
    if (mediaStreamDest?.stream) tracks.push(...mediaStreamDest.stream.getAudioTracks());
    const stream = new MediaStream(tracks);
    const mime = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find((m) => MediaRecorder.isTypeSupported(m));

    recorder = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 6000000 } : undefined);
    recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };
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
      statusBar.textContent = "تم تصدير الفيديو.";
    };

    const drawFrameToCanvas = (curT) => {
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

    window.__drawExportFrame = drawFrameToCanvas;
    recorder.start(200);
    isExporting = true;
    exportBtn.disabled = true;
    statusBar.textContent = "جاري تصدير الفيديو...";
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
    const elapsed = audioEl.src && !audioEl.paused ? audioEl.currentTime : playOffsetSec + (nowMs - playStartMs) / 1000;
    const clamped = Math.min(dur, Math.max(0, elapsed));
    
    window.render(clamped);
    fireDueSfx(clamped);

    if (isExporting && typeof window.__drawExportFrame === "function") {
      window.__drawExportFrame(clamped);
    }

    progressFill.style.width = `${((clamped / Math.max(0.1, dur)) * 100).toFixed(1)}%`;

    if (clamped >= dur - 0.02 || (audioEl.src && audioEl.ended)) {
      playOffsetSec = 0;
      isPlaying = false;
      if (recorder && recorder.state !== "inactive") recorder.stop();
      else statusBar.textContent = "اكتمل التشغيل.";
      return;
    }
    rafId = requestAnimationFrame(step);
  };
  rafId = requestAnimationFrame(step);
}

// --- دوال التوليد الجديدة المرتبطة بـ studio.js ---
function initFromStudio() {
  const scriptText = scriptEditor.value;
  // استخدام دالة buildBeats من studio.js
  const studioBeats = window.buildBeats(scriptText, { series: 'din', intro: true, outro: true });
  
  // تحويل مخرجات studio.js لشكل يفهمه المحرك
  beatsConfig = studioBeats.map(b => ({
    ...b,
    archetype: b.scene || 'auto',
    dress: 'auto',
    tr: b.tr || 'iris'
  }));

  syncEngineBeats();
}

function syncEngineBeats() {
  const total = beatsConfig.length;
  window.BEATS = beatsConfig.map((b, idx) => {
    const arch = b.archetype && b.archetype !== "auto" ? b.archetype : (b.scene || "mosque_dawn");
    return {
      ...b,
      archetype: arch,
      back: b.back || null, 
      draw: b.draw || null,
    };
  });
  window.TIMING = null;
  window.DUR = null;
  window.init();
  totalDurLabel.textContent = `${Number(window.DUR || 0).toFixed(1)}s`;
  renderBeatsEditor();
}

function renderBeatsEditor(activeIdx = -1) {
  beatsList.innerHTML = "";
  (window.BEATS || []).forEach((b, idx) => {
    const div = document.createElement("div");
    div.className = `beat-item ${idx === activeIdx ? "active" : ""}`;
    div.innerHTML = `
      <div class="beat-head">
        <span>#${idx + 1} (${b.t.toFixed(1)}s – ${(b.t + b.d).toFixed(1)}s)</span>
        <span>${(b.text || '').replace(/[*{}]/g, "")}</span>
      </div>
    `;
    beatsList.appendChild(div);
  });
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

// ربط الأزرار
tplHistoryBtn.addEventListener("click", () => { scriptEditor.value = TEMPLATES.history; initFromStudio(); });
tplReflectionBtn.addEventListener("click", () => { scriptEditor.value = TEMPLATES.reflection; initFromStudio(); });
tplQuestionBtn.addEventListener("click", () => { scriptEditor.value = TEMPLATES.question; initFromStudio(); });
tplBoostBtn.addEventListener("click", () => { scriptEditor.value = TEMPLATES.entertainment; initFromStudio(); });

loadPresetBtn.addEventListener("click", () => { scriptEditor.value = DEFAULT_SCRIPT; initFromStudio(); });
applyScriptBtn.addEventListener("click", () => { initFromStudio(); statusBar.textContent = "تم توليد المشاهد السينمائية."; });
playBtn.addEventListener("click", () => startPlayback({ exportVideo: false }));
pauseBtn.addEventListener("click", () => {
  if (!isPlaying) return;
  playOffsetSec = audioEl.src && !audioEl.paused ? audioEl.currentTime : playOffsetSec + (performance.now() - playStartMs) / 1000;
  stopPlayback(false);
  statusBar.textContent = "تم الإيقاف المؤقت.";
});
exportBtn.addEventListener("click", () => startPlayback({ exportVideo: true }));

aspectSelect.addEventListener("change", () => {
  applyAspect(true);
  window.init();
  totalDurLabel.textContent = `${Number(window.DUR || 0).toFixed(1)}s`;
});
window.addEventListener("resize", fitStageToViewport);

// التهيئة الأولية
applyAspect(false);
initFromStudio();
fitStageToViewport();
