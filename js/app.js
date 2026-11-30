const DEFAULT_SCRIPT = `تخيّل إنك صحيت/ ولقيت *العالم واقف*
الساعات مجمّدة/ ومفيش *أي صوت*
وسط السكون ده/ لقيت نفسك *بتتحرك*
المسألة مش *في الوقت*/ المسألة *إنت صاحي* ولا نايم؟
إصحى قبل/ ما عمرك *يعدّي*`;

const PALETTES = ["cream", "peach", "sand", "navy", "night"];
const TRANSITIONS = ["iris", "wipe", "fade"];

const aspectSelect = document.getElementById("aspectSelect");
const sfxModeSelect = document.getElementById("sfxModeSelect");
const audioFileInput = document.getElementById("audioFileInput");
const audioEl = document.getElementById("audioEl");
const audioStatus = document.getElementById("audioStatus");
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

scriptEditor.value = DEFAULT_SCRIPT;

let beatsConfig = [];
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

function defaultDrawForIndex(idx) {
  const mode = idx % 5;
  if (mode === 0) {
    return (lt) =>
      window.sun(window.CX + 120 * window.u, window.span(lt, 0, 1.4, window.easeOut), lt) +
      window.fig({ x: window.CX - 110 * window.u, pose: window.P.walk(lt) });
  }
  if (mode === 1) {
    return (lt) =>
      window.clock(window.CX + 130 * window.u, window.GY - 240 * window.u, 62, lt, 0.15, window.span(lt, 0, 0.4)) +
      window.fig({ x: window.CX - 90 * window.u, pose: window.P.think() });
  }
  if (mode === 2) {
    return (lt) =>
      window.fig({
        x: window.CX + window.wob(lt, 0.5, 65 * window.u),
        pose: window.P.walk(lt, 1.4),
        hl: 1
      });
  }
  if (mode === 3) {
    return (lt) =>
      window.crowd(4, { s: 0.62, gap: 145 }, (i) => ({ pose: window.P.ask(lt + i * 0.2) })) +
      window.crowd.last.map((h, i) => window.qmark(h.top[0], h.top[1] - 32 * window.u, 48, window.span(lt, 0.15 + i * 0.1, 0.45 + i * 0.1))).join("");
  }
  return (lt) => {
    const r = window.span(lt, 0.3, 1.1);
    const pose = window.mixPose(window.P.kneel(), window.P.raise(lt), r);
    return (
      window.door(window.CX + 140 * window.u, r, lt) +
      window.fig({ x: window.CX - 95 * window.u, pose, hl: 1 }) +
      window.rings(window.CX - 95 * window.u, window.GY - 150 * window.u, 110 * window.u, lt)
    );
  };
}

function defaultBgForIndex(idx) {
  const seq = ["peach", "cream", "sand", "navy", "night"];
  return seq[idx % seq.length];
}

function defaultSfxForIndex(idx) {
  const m = idx % 5;
  if (m === 0) return [[0.25, "step", -8], [0.65, "step", -8], [1.05, "step", -8]];
  if (m === 1) return [[0.2, "tick", -6], [0.7, "tick", -6]];
  if (m === 2) return [[0.2, "step", -8], [0.6, "step", -8]];
  if (m === 3) return [[0.2, "pop", -6], [0.4, "pop", -6]];
  return [[0.3, "chime", -4]];
}

function buildBeatsFromLines(lines, targetDur = null, speechSegments = null) {
  const cleanLines = lines.map((l) => l.trim()).filter(Boolean);
  const items = cleanLines.length ? cleanLines : ["مرحباً بك في *خط ونور*"];

  let durs;
  if (Array.isArray(speechSegments) && speechSegments.length === items.length && targetDur && targetDur > 0) {
    const segSum = speechSegments.reduce((a, b) => a + b, 0) || 1;
    durs = speechSegments.map((s) => Number(((s / segSum) * targetDur).toFixed(2)));
  } else {
    const rawDurs = items.map((line, i) => {
      const wordsCount = line.replace(/[*/{}]/g, " ").trim().split(/\s+/).filter(Boolean).length;
      const isLast = i === items.length - 1;
      const base = Math.max(1.8, 0.45 * wordsCount + 1.1);
      return isLast ? base * 1.2 : base;
    });
    const sumRaw = rawDurs.reduce((a, b) => a + b, 0);
    const scale = targetDur && targetDur > 0 ? targetDur / sumRaw : 1;
    durs = rawDurs.map((d) => Number((d * scale).toFixed(2)));
  }

  let cursor = 0;
  return items.map((text, idx) => {
    const isLast = idx === items.length - 1;
    const d = isLast && targetDur && targetDur > 0
      ? Math.max(0.6, Number((targetDur - cursor).toFixed(2)))
      : durs[idx];

    const beat = {
      t: Number(cursor.toFixed(2)),
      d,
      bg: defaultBgForIndex(idx),
      text,
      tr: idx === 0 ? "cut" : TRANSITIONS[(idx - 1) % TRANSITIONS.length],
      at: [window.CX + 120 * window.u, window.GY - 160 * window.u],
      sfx: defaultSfxForIndex(idx),
      draw: defaultDrawForIndex(idx)
    };
    cursor += d;
    return beat;
  });
}

function syncEngineBeats() {
  window.BEATS = beatsConfig.map((b, idx) => ({
    ...b,
    t: undefined,
    _wt: undefined,
    _spans: undefined,
    _el: undefined,
    draw: b.draw || defaultDrawForIndex(idx)
  }));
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
        <select data-idx="${idx}" data-field="bg">
          ${PALETTES.map((p) => `<option value="${p}" ${b.bg === p ? "selected" : ""}>${p}</option>`).join("")}
        </select>
        <select data-idx="${idx}" data-field="tr">
          ${["cut", ...TRANSITIONS].map((tr) => `<option value="${tr}" ${b.tr === tr ? "selected" : ""}>${tr}</option>`).join("")}
        </select>
        <input type="number" step="0.2" min="0.8" max="20" data-idx="${idx}" data-field="d" value="${b.d}" />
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

audioFileInput.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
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

loadPresetBtn.addEventListener("click", () => {
  scriptEditor.value = DEFAULT_SCRIPT;
  beatsConfig = buildBeatsFromLines(DEFAULT_SCRIPT.split("\n"), audioDuration, audioSpeechSegments);
  syncEngineBeats();
  statusBar.textContent = "تم تحميل السيناريو الجاهز.";
});

applyScriptBtn.addEventListener("click", async () => {
  const file = audioFileInput.files?.[0];
  const linesCount = scriptEditor.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).length || 1;
  if (file) {
    audioSpeechSegments = await analyzeAudioSegments(file, linesCount);
  }
  beatsConfig = buildBeatsFromLines(scriptEditor.value.split(/\r?\n/), audioDuration, audioSpeechSegments);
  syncEngineBeats();
  statusBar.textContent = "تم تحديث المشاهد من النص.";
});

addBeatBtn.addEventListener("click", () => {
  const nextIdx = beatsConfig.length;
  beatsConfig.push({
    t: 0,
    d: 2.5,
    bg: defaultBgForIndex(nextIdx),
    text: "مشهد جديد *بالتأكيد*",
    tr: TRANSITIONS[nextIdx % TRANSITIONS.length],
    at: [window.CX, window.MID],
    sfx: defaultSfxForIndex(nextIdx),
    draw: defaultDrawForIndex(nextIdx)
  });
  scriptEditor.value = beatsConfig.map((b) => b.text).join("\n");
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
    beats: beatsConfig.map(({ t, d, bg, text, tr, at, sfx }) => ({ t, d, bg, text, tr, at, sfx }))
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
