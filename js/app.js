import { SceneEngine } from "./engine/scene.js";
import { POSES, CHARACTER_ARCHETYPES } from "./data/poses.js";
import { buildNarrativeBeats, DRESS_OPTIONS } from "./narrative.js";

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

const POSE_OPTIONS = [
  { id: "auto", label: "مشهد/وضعية: تلقائي ذكي" },
  ...Object.values(POSES).map((p) => ({ id: p.id, label: p.label }))
];

const CAMERA_OPTIONS = [
  { id: "auto", label: "كاميرا: تلقائي" },
  { id: "zoom_in", label: "تقريب تدريجي (Zoom In)" },
  { id: "punch_in", label: "اندفاع تركيز (Punch In)" },
  { id: "pan_left", label: "تحريك يسار (Pan Left)" },
  { id: "pan_right", label: "تحريك يمين (Pan Right)" },
  { id: "dramatic_pull", label: "ابتعاد درامي (Pull Out)" }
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
const importJsonBtn = document.getElementById("importJsonBtn");
const importJsonInput = document.getElementById("importJsonInput");
const progressFill = document.getElementById("progressFill");
const statusBar = document.getElementById("statusBar");
const stageWrapper = document.getElementById("stageWrapper");
const stageEl = document.getElementById("stage");
const canvas = document.getElementById("stageCanvas");
const capsEl = document.getElementById("caps");
const ctx = canvas?.getContext("2d", { alpha: false });

const tplHistoryBtn = document.getElementById("tplHistoryBtn");
const tplReflectionBtn = document.getElementById("tplReflectionBtn");
const tplQuestionBtn = document.getElementById("tplQuestionBtn");
const tplBoostBtn = document.getElementById("tplBoostBtn");

if (scriptEditor && !scriptEditor.value.trim()) {
  scriptEditor.value = DEFAULT_SCRIPT;
}

const sceneEngine = new SceneEngine(canvas?.width || 1080, canvas?.height || 1920);

let currentTemplate = "history";
let beats = [];
let totalDuration = 0;
let manualStarts = null;
let audioDuration = null;
let audioSpeechSegments = null;
let audioCues = [];
let rafId = null;
let isPlaying = false;
let isExporting = false;
let playStartMs = 0;
let playOffsetSec = 0;
let cueIndex = 1;

let audioCtx = null;
let masterGain = null;
let mediaStreamDest = null;
let voiceSourceNode = null;
let firedSfxKeys = new Set();

function setStatus(msg) {
  if (statusBar) statusBar.textContent = msg;
}

function reportError(contextLabel, err) {
  const detail = err?.message || String(err || "خطأ غير معروف");
  console.error(`[خط ونور - ${contextLabel}]`, err);
  setStatus(`خطأ (${contextLabel}): ${detail}`);
}

window.addEventListener("error", (event) => {
  const filePart = event.filename ? ` (${event.filename.split("/").pop()}:${event.lineno || 0})` : "";
  setStatus(`خطأ في التشغيل${filePart}: ${event.message || "راجع Console"}`);
});

window.addEventListener("unhandledrejection", (event) => {
  const reason = event.reason?.message || String(event.reason || "رفض غير معالج");
  setStatus(`خطأ غير متوقع: ${reason}`);
});

function diagnoseStage() {
  if (!stageWrapper || !stageEl || !canvas || !ctx) {
    return "عناصر المسرح (#stageWrapper / #stage / #stageCanvas) غير موجودة في الصفحة.";
  }
  const rect = canvas.getBoundingClientRect();
  if (rect.width < 10 || rect.height < 10) {
    return `أبعاد الكانفاس صغيرة (${Math.round(rect.width)}×${Math.round(rect.height)}).`;
  }
  const storyCtx = beats[0]?.storyContext || currentTemplate;
  return `كانفاس المشاهد نشط (${canvas.width}×${canvas.height}) — ${beats.length} مشهد — السياق: ${storyCtx} — المدة ${totalDuration.toFixed(1)}s.`;
}

function recalculateTimeline(list) {
  let cur = 0;
  audioCues = [];
  const updated = list.map((item, idx) => {
    const d = Math.max(0.6, Number(item.d ?? 2.2));
    const t = Number(cur.toFixed(2));
    const end = Number((t + d).toFixed(2));
    cur = end;
    audioCues.push({ index: idx, start: t, end, dur: d, text: item.text || "" });
    return { ...item, t, d };
  });
  totalDuration = Number(cur.toFixed(2));
  window.BEATS = updated;
  window.DUR = totalDuration;
  if (totalDurLabel) totalDurLabel.textContent = `${totalDuration.toFixed(1)}s`;
  return updated;
}

function applyTimingOverrides(generatedBeats, targetDur = null, speechSegments = null) {
  const count = generatedBeats.length;
  if (!count) return [];

  let durs = generatedBeats.map((b) => Number(b.d || 2.2));

  if (Array.isArray(manualStarts) && manualStarts.length === count) {
    const endT =
      targetDur && targetDur > manualStarts[count - 1] + 0.8
        ? targetDur
        : manualStarts[count - 1] + 2.4;
    durs = generatedBeats.map((_, i) => {
      const nextT = i + 1 < count ? Math.max(manualStarts[i] + 0.6, manualStarts[i + 1]) : endT;
      return Number((nextT - manualStarts[i]).toFixed(2));
    });
  } else if (Array.isArray(speechSegments) && speechSegments.length === count && targetDur && targetDur > 0) {
    const segSum = speechSegments.reduce((a, b) => a + b, 0) || 1;
    durs = speechSegments.map((s) => Number(((s / segSum) * targetDur).toFixed(2)));
  } else if (targetDur && targetDur > 0) {
    const sumRaw = durs.reduce((a, b) => a + b, 0) || 1;
    const scale = targetDur / sumRaw;
    durs = durs.map((d) => Number((d * scale).toFixed(2)));
  }

  return recalculateTimeline(generatedBeats.map((beat, idx) => ({ ...beat, d: durs[idx] })));
}

function rebuildBeats(rawText, targetDur = null, speechSegments = null, preservePrev = true) {
  try {
    const textInput = Array.isArray(rawText) ? rawText.join("\n") : String(rawText || "");
    const generated = buildNarrativeBeats(textInput, {
      previousBeats: preservePrev ? beats : [],
      template: currentTemplate
    });

    beats = applyTimingOverrides(generated, targetDur, speechSegments);
    renderBeatsEditor();
    renderAtTime(0);
  } catch (err) {
    reportError("بناء المشاهد", err);
  }
}

function renderCaptionDom(beat, localTime, dur) {
  if (!capsEl) return;
  if (!beat || !beat.text) {
    capsEl.textContent = "";
    capsEl.style.display = "none";
    return;
  }

  const out = 1 - Math.max(0, Math.min(1, (localTime - (dur - 0.35)) / 0.25));
  const fadeIn = Math.max(0, Math.min(1, localTime / 0.25));
  const alpha = Math.max(0, Math.min(1, fadeIn * out));

  const lines = beat.text.split("/").map((ln) => ln.trim()).filter(Boolean);
  capsEl.style.display = "block";
  capsEl.style.opacity = alpha.toFixed(2);
  capsEl.innerHTML = lines
    .map((line) => {
      let hl = false;
      let buf = "";
      let htmlLine = "";
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === "*") {
          if (buf) {
            htmlLine += hl ? `<span class="hl">${buf}</span>` : `<span>${buf}</span>`;
            buf = "";
          }
          hl = !hl;
        } else if (ch !== "{" && ch !== "}") {
          buf += ch;
        }
      }
      if (buf) {
        htmlLine += hl ? `<span class="hl">${buf}</span>` : `<span>${buf}</span>`;
      }
      return `<div class="cap-line">${htmlLine}</div>`;
    })
    .join("");
}

function drawCaptionOnCanvas(targetCtx, beat, localTime, dur, W, H) {
  if (!targetCtx || !beat || !beat.text) return;
  const out = 1 - Math.max(0, Math.min(1, (localTime - (dur - 0.35)) / 0.25));
  const fadeIn = Math.max(0, Math.min(1, localTime / 0.25));
  const alpha = Math.max(0, Math.min(1, fadeIn * out));
  if (alpha <= 0.01) return;

  const isDark = beat.bg === "navy" || beat.bg === "night";
  const ink = isDark ? "#F1E6D8" : "#1B1511";
  const u = Math.min(W / 720, H / 900);
  const fontSize = Math.round((H > W ? 52 : 44) * u);
  const lineHeight = Math.round(fontSize * 1.38);
  const maxTextWidth = W * 0.84;

  const rawLines = beat.text.split("/").map((l) => l.trim()).filter(Boolean);
  const wrappedLines = [];

  targetCtx.save();
  targetCtx.direction = "rtl";
  targetCtx.font = `700 ${fontSize}px "IBM Plex Sans Arabic", system-ui, sans-serif`;

  for (const rLine of rawLines) {
    const words = rLine.replace(/\*/g, "").split(/\s+/).filter(Boolean);
    let current = "";
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (targetCtx.measureText(test).width > maxTextWidth && current) {
        wrappedLines.push(current);
        current = w;
      } else {
        current = test;
      }
    }
    if (current) wrappedLines.push(current);
  }

  const topY = H * (H > W ? 0.16 : 0.14);
  targetCtx.textAlign = "center";
  targetCtx.textBaseline = "middle";
  targetCtx.globalAlpha = alpha;

  wrappedLines.forEach((line, idx) => {
    const y = topY + idx * lineHeight;
    targetCtx.fillStyle = isDark ? "rgba(0,0,0,0.45)" : "rgba(255,255,255,0.65)";
    targetCtx.fillText(line, W / 2 + 2 * u, y + 2 * u);
    targetCtx.fillStyle = ink;
    targetCtx.fillText(line, W / 2, y);
  });

  targetCtx.restore();
}

function getActiveBeatAt(timeSec) {
  if (!beats.length) return { beat: null, index: 0 };
  let idx = 0;
  for (let i = 0; i < beats.length; i++) {
    if (timeSec >= (beats[i].t || 0) - 0.02) idx = i;
  }
  return { beat: beats[idx], index: idx };
}

function renderAtTime(timeSec) {
  if (!ctx || !canvas || !beats.length) return;
  const { beat, index } = getActiveBeatAt(timeSec);
  if (!beat) return;

  try {
    const safePose = POSES[beat.pose] ? beat.pose : "active_walk";
    const localTime = Math.max(0, timeSec - (beat.t || 0));
    sceneEngine.renderBeat(ctx, { ...beat, pose: safePose }, index, timeSec);
    renderCaptionDom(beat, localTime, beat.d || 2.5);
  } catch (err) {
    reportError("رسم المشهد", err);
  }
}

function renderBeatsEditor(activeIdx = -1) {
  if (!beatsList) return;
  beatsList.innerHTML = "";

  beats.forEach((b, idx) => {
    const start = Number(b.t || 0);
    const end = Number((start + (b.d || 0)).toFixed(1));
    const div = document.createElement("div");
    div.className = `beat-item ${idx === activeIdx ? "active" : ""}`;
    div.innerHTML = `
      <div class="beat-head">
        <span>#${idx + 1} (${start.toFixed(1)}s – ${end.toFixed(1)}s)</span>
        <span>${(b.text || "").replace(/[*{}]/g, "")}</span>
      </div>
      <div class="beat-controls">
        <select data-idx="${idx}" data-field="pose">
          ${POSE_OPTIONS.map((p) => `<option value="${p.id}" ${b.pose === p.id ? "selected" : ""}>${p.label}</option>`).join("")}
        </select>
        <select data-idx="${idx}" data-field="archetype">
          ${CHARACTER_ARCHETYPES.filter((a) => a.id !== "auto").map((a) => `<option value="${a.id}" ${b.archetype === a.id ? "selected" : ""}>${a.label}</option>`).join("")}
        </select>
        <input type="number" step="0.2" min="0.8" max="30" data-idx="${idx}" data-field="d" value="${b.d}" />
      </div>
      <div class="beat-controls">
        <select data-idx="${idx}" data-field="dress">
          ${DRESS_OPTIONS.filter((d) => d.id !== "auto").map((d) => `<option value="${d.id}" ${b.dress === d.id ? "selected" : ""}>${d.label}</option>`).join("")}
        </select>
        <select data-idx="${idx}" data-field="camera">
          ${CAMERA_OPTIONS.map((c) => `<option value="${c.id}" ${b.camera === c.id ? "selected" : ""}>${c.label}</option>`).join("")}
        </select>
        <select data-idx="${idx}" data-field="bg">
          ${PALETTES.map((p) => `<option value="${p.id}" ${b.bg === p.id ? "selected" : ""}>خلفية: ${p.label}</option>`).join("")}
        </select>
      </div>
      <div class="beat-controls">
        <select data-idx="${idx}" data-field="tr">
          ${[{ id: "cut", label: "قطع مباشر" }, ...TRANSITIONS].map((tr) => `<option value="${tr.id}" ${b.tr === tr.id ? "selected" : ""}>انتقال: ${tr.label}</option>`).join("")}
        </select>
        <div></div>
        <div></div>
      </div>
    `;
    beatsList.appendChild(div);
  });

  beatsList.querySelectorAll("select, input").forEach((el) => {
    el.addEventListener("change", (e) => {
      const idx = Number(e.target.dataset.idx);
      const field = e.target.dataset.field;
      if (!beats[idx]) return;
      if (field === "d") {
        beats[idx].d = Math.max(0.8, parseFloat(e.target.value) || 2.2);
      } else {
        beats[idx][field] = e.target.value;
      }
      beats = recalculateTimeline(beats);
      renderBeatsEditor(idx);
      renderAtTime(beats[idx].t);
    });
  });
}

function fitStageToViewport() {
  if (!stageWrapper || !stageEl || !aspectSelect || !canvas) return;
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

  const roundedW = Math.round(boxW);
  const roundedH = Math.round(boxH);

  stageWrapper.style.width = `${roundedW}px`;
  stageWrapper.style.height = `${roundedH}px`;

  canvas.width = W;
  canvas.height = H;
  stageEl.style.width = `${W}px`;
  stageEl.style.height = `${H}px`;
  stageEl.style.transform = `scale(${(roundedW / W).toFixed(6)})`;
  stageEl.style.transformOrigin = "top right";

  sceneEngine.setViewport(W, H);
  renderAtTime(playOffsetSec);
}

function ensureAudioCtx() {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.7;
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
  } catch (err) {
    reportError("تهيئة الصوت", err);
  }
}

function triggerSfx(name, gainDb = -5) {
  if (sfxModeSelect?.value === "off") return;
  try {
    ensureAudioCtx();
    if (!audioCtx || !masterGain) return;
    const now = audioCtx.currentTime;
    const amp = Math.pow(10, gainDb / 20) * 0.5;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = name === "swell" ? "sine" : "triangle";
    osc.frequency.setValueAtTime(name === "swell" ? 320 : 540, now);
    osc.frequency.exponentialRampToValueAtTime(name === "swell" ? 640 : 280, now + 0.25);
    g.gain.setValueAtTime(Math.max(0.001, amp), now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  } catch {}
}

function fireDueSfx(t) {
  beats.forEach((b, idx) => {
    if (idx > 0 && t >= b.t - 0.15 && t <= b.t + 0.1) {
      const key = `tr_${idx}`;
      if (!firedSfxKeys.has(key)) {
        firedSfxKeys.add(key);
        triggerSfx(b.tr === "iris" ? "swell" : "whoosh", -6);
      }
    }
  });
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

    const sorted = [...energies].sort((a, b) => a - b);
    const noiseFloor = sorted[Math.floor(sorted.length * 0.25)] || 0;
    const peak = sorted[Math.floor(sorted.length * 0.92)] || 0.01;
    const thresh = noiseFloor + Math.max(0.008, (peak - noiseFloor) * 0.25);

    const intervals = [];
    let startIdx = null;
    for (let i = 0; i < energies.length; i++) {
      if (energies[i] >= thresh && startIdx === null) startIdx = i;
      else if (energies[i] < thresh && startIdx !== null) {
        const s = (startIdx * win) / sr;
        const e = (i * win) / sr;
        if (e - s >= 0.12) intervals.push([s, e]);
        startIdx = null;
      }
    }
    if (startIdx !== null) {
      intervals.push([(startIdx * win) / sr, decoded.duration]);
    }

    const merged = [];
    for (const iv of intervals) {
      if (!merged.length || iv[0] - merged[merged.length - 1][1] > 0.18) merged.push([...iv]);
      else merged[merged.length - 1][1] = iv[1];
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
  } catch (err) {
    reportError("تحليل الصوت", err);
    return null;
  }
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
    renderAtTime(0);
    if (progressFill) progressFill.style.width = "0%";
  }
}

function startPlayback({ exportVideo = false } = {}) {
  try {
    stopPlayback(false);
    ensureAudioCtx();
    firedSfxKeys.clear();

    const dur =
      audioEl?.src && Number.isFinite(audioEl.duration) && audioEl.duration > 0
        ? Math.max(totalDuration, audioEl.duration)
        : Math.max(1, totalDuration);

    if (playOffsetSec >= dur - 0.05) playOffsetSec = 0;

    let recorder = null;
    const chunks = [];
    const [W, H] = aspectSelect.value.split("x").map(Number);

    if (exportVideo) {
      if (typeof MediaRecorder === "undefined" || !canvas) {
        setStatus("خطأ (التصدير): المتصفح لا يدعم MediaRecorder.");
        return;
      }

      playOffsetSec = 0;
      if (audioEl?.src) audioEl.currentTime = 0;

      const canvasStream = canvas.captureStream(30);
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
      recorder.onerror = (ev) => {
        reportError("تسجيل الفيديو", ev.error || new Error("تعذر إتمام التسجيل"));
        isExporting = false;
        if (exportBtn) exportBtn.disabled = false;
      };
      recorder.onstop = () => {
        if (!chunks.length) {
          isExporting = false;
          if (exportBtn) exportBtn.disabled = false;
          setStatus("خطأ (التصدير): لم يتم التقاط إطارات فيديو.");
          return;
        }
        const blob = new Blob(chunks, { type: mime || "video/webm" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "khatt-w-noor.webm";
        a.click();
        URL.revokeObjectURL(url);
        isExporting = false;
        if (exportBtn) exportBtn.disabled = false;
        setStatus("تم تصدير الفيديو (.webm) بنجاح.");
      };

      recorder.start(200);
      isExporting = true;
      if (exportBtn) exportBtn.disabled = true;
      setStatus("جاري تصدير الفيديو... انتظر حتى النهاية.");
    }

    if (audioEl?.src) {
      audioEl.currentTime = playOffsetSec;
      audioEl.play().catch((err) => reportError("تشغيل الصوت", err));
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

      renderAtTime(clamped);
      fireDueSfx(clamped);

      if (isExporting && ctx) {
        const { beat } = getActiveBeatAt(clamped);
        const localT = beat ? Math.max(0, clamped - (beat.t || 0)) : 0;
        drawCaptionOnCanvas(ctx, beat, localT, beat?.d || 2.5, W, H);
      }

      if (progressFill) {
        progressFill.style.width = `${((clamped / Math.max(0.1, dur)) * 100).toFixed(1)}%`;
      }

      if (clamped >= dur - 0.02 || (audioEl?.src && audioEl.ended)) {
        playOffsetSec = 0;
        isPlaying = false;
        if (recorder && recorder.state !== "inactive") recorder.stop();
        else setStatus(`اكتمل التشغيل. ${diagnoseStage()}`);
        return;
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
  } catch (err) {
    isExporting = false;
    if (exportBtn) exportBtn.disabled = false;
    reportError("التشغيل أو التصدير", err);
  }
}

function applyTemplate(tplKey) {
  currentTemplate = TEMPLATES[tplKey] ? tplKey : "history";
  manualStarts = null;
  cueIndex = 1;
  beats = [];
  scriptEditor.value = TEMPLATES[currentTemplate] || DEFAULT_SCRIPT;
  rebuildBeats(scriptEditor.value, audioDuration, audioSpeechSegments, false);
  setStatus(`تم تحميل القالب (${currentTemplate}). ${diagnoseStage()}`);
}

tplHistoryBtn?.addEventListener("click", () => applyTemplate("history"));
tplReflectionBtn?.addEventListener("click", () => applyTemplate("reflection"));
tplQuestionBtn?.addEventListener("click", () => applyTemplate("question"));
tplBoostBtn?.addEventListener("click", () => applyTemplate("entertainment"));
loadPresetBtn?.addEventListener("click", () => applyTemplate("history"));

applyScriptBtn?.addEventListener("click", async () => {
  try {
    const file = audioFileInput?.files?.[0];
    const lines = scriptEditor.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!manualStarts && file) {
      audioSpeechSegments = await analyzeAudioSegments(file, lines.length || 1);
    }
    beats = [];
    rebuildBeats(scriptEditor.value, audioDuration, audioSpeechSegments, false);
    setStatus(`تم توليد المشاهد من النص. ${diagnoseStage()}`);
  } catch (err) {
    reportError("توليد المشاهد", err);
  }
});

addBeatBtn?.addEventListener("click", () => {
  const lines = scriptEditor.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  lines.push("مشهد جديد/ يوضح *الفكرة*");
  scriptEditor.value = lines.join("\n");
  manualStarts = null;
  audioSpeechSegments = null;
  rebuildBeats(scriptEditor.value, audioDuration, null, true);
});

tapCueBtn?.addEventListener("click", () => {
  const lines = scriptEditor.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return;
  const curTime = audioEl?.src && !audioEl.paused ? audioEl.currentTime : playOffsetSec;
  if (!Array.isArray(manualStarts) || manualStarts.length !== lines.length) {
    manualStarts = lines.map((_, i) => (i === 0 ? 0 : i * 2.4));
    cueIndex = 1;
  }
  if (cueIndex < lines.length) {
    manualStarts[cueIndex] = Math.max(manualStarts[cueIndex - 1] + 0.5, Number(curTime.toFixed(2)));
    rebuildBeats(scriptEditor.value, audioDuration, audioSpeechSegments, true);
    setStatus(`تم ضبط بداية الجملة #${cueIndex + 1} عند ${manualStarts[cueIndex]}s.`);
    cueIndex++;
  } else {
    setStatus("تم تحديد توقيت جميع الجمل.");
  }
});

resetCuesBtn?.addEventListener("click", () => {
  manualStarts = null;
  cueIndex = 1;
  rebuildBeats(scriptEditor.value, audioDuration, audioSpeechSegments, true);
  setStatus("تمت إعادة ضبط التوقيت التلقائي.");
});

audioFileInput?.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  manualStarts = null;
  cueIndex = 1;
  audioEl.src = URL.createObjectURL(file);
  if (audioCtx && !voiceSourceNode) {
    voiceSourceNode = audioCtx.createMediaElementSource(audioEl);
    voiceSourceNode.connect(audioCtx.destination);
    voiceSourceNode.connect(mediaStreamDest);
  }
  if (audioStatus) audioStatus.textContent = `تم تحميل: ${file.name} — جاري تحليل الصوت...`;
  const linesCount = scriptEditor.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).length || 1;
  audioSpeechSegments = await analyzeAudioSegments(file, linesCount);
  if (audioDuration && Number.isFinite(audioDuration)) {
    rebuildBeats(scriptEditor.value, audioDuration, audioSpeechSegments, true);
  }
});

audioEl?.addEventListener("loadedmetadata", () => {
  if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
    audioDuration = audioEl.duration;
    if (audioStatus) {
      audioStatus.textContent = `مدة الصوت: ${audioDuration.toFixed(1)}s — تم توزيع المشاهد.`;
    }
    rebuildBeats(scriptEditor.value, audioDuration, audioSpeechSegments, true);
  }
});

aspectSelect?.addEventListener("change", fitStageToViewport);
window.addEventListener("resize", fitStageToViewport);

playBtn?.addEventListener("click", () => startPlayback({ exportVideo: false }));
pauseBtn?.addEventListener("click", () => {
  if (!isPlaying) return;
  playOffsetSec =
    audioEl?.src && !audioEl.paused
      ? audioEl.currentTime
      : playOffsetSec + (performance.now() - playStartMs) / 1000;
  stopPlayback(false);
  setStatus("تم الإيقاف المؤقت.");
});
exportBtn?.addEventListener("click", () => startPlayback({ exportVideo: true }));

exportJsonBtn?.addEventListener("click", () => {
  const payload = {
    template: currentTemplate,
    aspect: aspectSelect?.value || "1080x1920",
    script: scriptEditor?.value || "",
    dur: totalDuration,
    cues: audioCues,
    beats
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "khatt-w-noor-project.json";
  a.click();
  URL.revokeObjectURL(url);
  setStatus("تم تصدير ملف المشروع JSON.");
});

importJsonBtn?.addEventListener("click", () => importJsonInput?.click());

importJsonInput?.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const raw = await file.text();
    const data = JSON.parse(raw);
    if (!Array.isArray(data.beats) || !data.beats.length) {
      setStatus("خطأ (استيراد JSON): الملف لا يحتوي على مصفوفة beats صالحة.");
      return;
    }

    currentTemplate = data.template || currentTemplate;
    if (data.aspect && aspectSelect) {
      const hasOption = Array.from(aspectSelect.options).some((opt) => opt.value === data.aspect);
      if (hasOption) aspectSelect.value = data.aspect;
    }

    beats = recalculateTimeline(
      data.beats.map((b, i) => ({
        t: Number(b.t ?? 0),
        d: Math.max(0.6, Number(b.d ?? 2.2)),
        text: String(b.text || ""),
        pose: POSES[b.pose] ? b.pose : "active_walk",
        archetype: b.archetype || "salah_al_din",
        dress: b.dress || "thobe",
        bg: b.bg || "cream",
        camera: b.camera || "zoom_in",
        storyContext: b.storyContext || currentTemplate,
        arcRole: b.arcRole || "progression",
        tr: b.tr || (i === 0 ? "cut" : "iris"),
        shake: Number(b.shake ?? 0)
      }))
    );

    if (scriptEditor) {
      scriptEditor.value =
        typeof data.script === "string" && data.script.trim()
          ? data.script
          : beats.map((b) => b.text).join("\n");
    }

    manualStarts = beats.map((b) => b.t);
    cueIndex = 1;
    fitStageToViewport();
    renderBeatsEditor();
    renderAtTime(0);
    setStatus(`تم استيراد المشروع (${beats.length} مشهد — ${totalDuration.toFixed(1)}s).`);
  } catch (err) {
    reportError("استيراد JSON", err);
  } finally {
    e.target.value = "";
  }
});

fitStageToViewport();
rebuildBeats(scriptEditor.value, null, null, false);
setStatus(diagnoseStage());
