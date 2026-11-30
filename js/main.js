import { POSE_SEQUENCE } from "./data/poses.js";
import { SceneEngine } from "./engine/scene.js";

const DEFAULT_SCRIPT = `تخيّل إنك صحيت بكرة ولقيت العالم كله واقف
لا صوت، لا حركة، حتى الزمن نفسه متجمّد
بس وسط السكون ده، لقيت نفسك لسه بتتحرك
تفتكر إن دي فرصة تبدأ من جديد وتصلّح اللي فات؟
ولا إنك محتاج تصحى قبل ما عمرك يعدّي وإنت واقف؟`;

const CAMERA_STYLES = ["zoom_in", "pan_right", "pan_left", "dramatic_pull", "default"];

const audioInput = document.getElementById("audioInput");
const audioPlayer = document.getElementById("audioPlayer");
const audioInfo = document.getElementById("audioInfo");
const scriptInput = document.getElementById("scriptInput");
const accentWordInput = document.getElementById("accentWordInput");
const transitionSelect = document.getElementById("transitionSelect");
const playBtn = document.getElementById("playBtn");
const stopBtn = document.getElementById("stopBtn");
const exportVideoBtn = document.getElementById("exportVideoBtn");
const exportJsonBtn = document.getElementById("exportJsonBtn");
const sceneCounter = document.getElementById("sceneCounter");
const timeCounter = document.getElementById("timeCounter");
const progressBar = document.getElementById("progressBar");
const statusMsg = document.getElementById("statusMsg");
const canvas = document.getElementById("stageCanvas");

const engine = new SceneEngine(canvas);

scriptInput.value = DEFAULT_SCRIPT;

let scenes = [];
let totalDuration = 30;
let audioDuration = null;
let rafId = null;
let isRecording = false;
let mediaRecorder = null;
let recordedChunks = [];
let audioCtx = null;
let audioSourceNode = null;
let audioDestNode = null;

function pickAccentWord(line, forcedAccent) {
  if (forcedAccent && line.includes(forcedAccent)) {
    return forcedAccent;
  }
  const words = line
    .replace(/[؟!،.:"'()]/g, "")
    .split(/\s+/)
    .filter((w) => w.length >= 3);

  return words.length ? words[words.length - 1] : "";
}

function buildScenes(rawText, forcedAccent, targetDuration) {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const sourceLines = lines.length ? lines : DEFAULT_SCRIPT.split("\n");
  const weights = sourceLines.map((line, idx) => {
    const isLast = idx === sourceLines.length - 1;
    const base = Math.max(18, line.length);
    // منح المشهد الأخير وزنًا إضافيًا لعدم ضغط النهاية
    return isLast ? base * 1.35 : base;
  });

  const weightSum = weights.reduce((a, b) => a + b, 0);
  let cursor = 0;

  return sourceLines.map((line, idx) => {
    const duration = Number(((weights[idx] / weightSum) * targetDuration).toFixed(2));
    const start = Number(cursor.toFixed(2));
    const end = idx === sourceLines.length - 1
      ? Number(targetDuration.toFixed(2))
      : Number((cursor + duration).toFixed(2));

    cursor = end;

    return {
      id: idx + 1,
      text: line,
      accentWord: pickAccentWord(line, forcedAccent),
      pose: POSE_SEQUENCE[idx % POSE_SEQUENCE.length],
      motionStyle: CAMERA_STYLES[idx % CAMERA_STYLES.length],
      start,
      end,
      duration: Number((end - start).toFixed(2))
    };
  });
}

function setupAudioGraph() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
    audioSourceNode = audioCtx.createMediaElementSource(audioPlayer);
    audioDestNode = audioCtx.createMediaStreamDestination();
    audioSourceNode.connect(audioCtx.destination);
    audioSourceNode.connect(audioDestNode);
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

function getTimelineState(elapsedSec) {
  const clamped = Math.max(0, Math.min(elapsedSec, totalDuration));
  let idx = scenes.findIndex((s) => clamped >= s.start && clamped <= s.end);
  if (idx === -1) idx = Math.max(0, scenes.length - 1);

  const currentScene = scenes[idx];
  const prevScene = idx > 0 ? scenes[idx - 1] : null;
  const localProgress = (clamped - currentScene.start) / Math.max(0.05, currentScene.duration);
  const transitionDuration = 0.55;
  const transitionProgress = prevScene
    ? Math.min(1, (clamped - currentScene.start) / transitionDuration)
    : 1;

  return {
    clamped,
    idx,
    currentScene,
    prevScene,
    localProgress: Math.max(0, Math.min(1, localProgress)),
    transitionProgress,
    isLastScene: idx === scenes.length - 1
  };
}

function stopAll(msg = "تم الإيقاف.") {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (!audioPlayer.paused) {
    audioPlayer.pause();
    audioPlayer.currentTime = 0;
  }
  if (isRecording && mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.stop();
  }
  isRecording = false;
  exportVideoBtn.disabled = false;
  statusMsg.textContent = msg;
}

function runLoop({ recordVideo = false } = {}) {
  stopAll();

  const hasAudio = Boolean(audioPlayer.src) && Number.isFinite(audioDuration) && audioDuration > 0;
  totalDuration = hasAudio ? audioDuration : 30;

  scenes = buildScenes(
    scriptInput.value,
    accentWordInput.value.trim(),
    totalDuration
  );

  const transitionMode = transitionSelect.value;

  if (hasAudio) {
    setupAudioGraph();
    audioPlayer.currentTime = 0;
    audioPlayer.play().catch(() => {});
  }

  if (recordVideo && typeof MediaRecorder !== "undefined") {
    recordedChunks = [];
    const canvasStream = canvas.captureStream(30);
    const tracks = [...canvasStream.getVideoTracks()];

    if (hasAudio && audioDestNode?.stream) {
      tracks.push(...audioDestNode.stream.getAudioTracks());
    }

    const combinedStream = new MediaStream(tracks);
    const mimeTypes = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm"
    ];
    const supportedMime = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m)) || "";

    mediaRecorder = new MediaRecorder(
      combinedStream,
      supportedMime ? { mimeType: supportedMime, videoBitsPerSecond: 6000000 } : undefined
    );

    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        recordedChunks.push(e.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: supportedMime || "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "khatt-w-noor-video.webm";
      a.click();
      URL.revokeObjectURL(url);
      statusMsg.textContent = "تم تصوير وتنزيل ملف الفيديو بنجاح.";
    };

    mediaRecorder.start(250);
    isRecording = true;
    exportVideoBtn.disabled = true;
    statusMsg.textContent = "جاري تصوير الفيديو بالصوت والحركة... انتظر حتى النهاية.";
  } else {
    statusMsg.textContent = hasAudio
      ? "جاري التشغيل المتزامن مع المقطع الصوتي..."
      : "جاري المعاينة (ارفع مقطعًا صوتيًا لمزامنة مدته الفعلية).";
  }

  const startMs = performance.now();

  const frameStep = (nowMs) => {
    const elapsedSec = hasAudio && !audioPlayer.paused
      ? audioPlayer.currentTime
      : (nowMs - startMs) / 1000;

    const state = getTimelineState(elapsedSec);

    engine.renderFrame({
      currentScene: state.currentScene,
      prevScene: state.prevScene,
      localProgress: state.localProgress,
      transitionProgress: state.transitionProgress,
      transitionMode,
      globalTimeSec: state.clamped,
      isLastScene: state.isLastScene
    });

    sceneCounter.textContent = `المشهد: ${state.idx + 1} / ${scenes.length}`;
    timeCounter.textContent = `${state.clamped.toFixed(1)}s / ${totalDuration.toFixed(1)}s`;
    progressBar.style.width = `${Math.min(100, (state.clamped / totalDuration) * 100)}%`;

    const finished = hasAudio
      ? (audioPlayer.ended || elapsedSec >= totalDuration - 0.05)
      : elapsedSec >= totalDuration;

    if (!finished) {
      rafId = requestAnimationFrame(frameStep);
    } else {
      const doneMsg = isRecording
        ? "اكتمل العرض، جاري تجهيز ملف الفيديو للتنزيل..."
        : "اكتمل التشغيل بنجاح.";
      stopAll(doneMsg);
    }
  };

  rafId = requestAnimationFrame(frameStep);
}

audioInput.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  audioPlayer.src = url;
  audioInfo.textContent = `الملف: ${file.name} — جاري قراءة المدة...`;
});

audioPlayer.addEventListener("loadedmetadata", () => {
  if (Number.isFinite(audioPlayer.duration) && audioPlayer.duration > 0) {
    audioDuration = audioPlayer.duration;
    audioInfo.textContent = `مدة الصوت: ${audioDuration.toFixed(1)} ثانية — سيتم توزيع المشاهد تلقائيًا.`;
  }
});

playBtn.addEventListener("click", () => runLoop({ recordVideo: false }));
stopBtn.addEventListener("click", () => stopAll("تم إيقاف التشغيل."));
exportVideoBtn.addEventListener("click", () => runLoop({ recordVideo: true }));

exportJsonBtn.addEventListener("click", () => {
  if (!scenes.length) {
    scenes = buildScenes(scriptInput.value, accentWordInput.value.trim(), totalDuration);
  }
  const blob = new Blob(
    [JSON.stringify({ totalDuration, scenes }, null, 2)],
    { type: "application/json" }
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "khatt-w-noor-scenes.json";
  a.click();
  URL.revokeObjectURL(url);
  statusMsg.textContent = "تم تصدير ملف khatt-w-noor-scenes.json.";
});

// رسم أول مشهد عند الفتح
scenes = buildScenes(DEFAULT_SCRIPT, "", 30);
engine.renderFrame({
  currentScene: scenes[0],
  prevScene: null,
  localProgress: 0.25,
  transitionProgress: 1,
  transitionMode: "mixed",
  globalTimeSec: 0,
  isLastScene: false
});
sceneCounter.textContent = `المشهد: 1 / ${scenes.length}`;
timeCounter.textContent = `0.0s / ${totalDuration.toFixed(1)}s`;
