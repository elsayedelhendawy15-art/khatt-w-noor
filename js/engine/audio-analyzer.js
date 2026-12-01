export const MAX_CLIENT_AUDIO_BYTES = 15 * 1024 * 1024;

const ALLOWED_AUDIO_MIMES = new Set([
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/aac",
  "audio/flac"
]);

const ALLOWED_AUDIO_EXT_RE = /\.(mp3|wav|webm|ogg|m4a|mp4|aac|flac)$/i;

export function validateAudioFile(file) {
  if (!file) {
    return { valid: false, message: "لم يتم اختيار أي ملف صوتي." };
  }
  if (file.size <= 0) {
    return { valid: false, message: "الملف الصوتي فارغ." };
  }
  if (file.size > MAX_CLIENT_AUDIO_BYTES) {
    return {
      valid: false,
      message: "حجم الملف يتجاوز 15 ميجابايت. اختر ملفًا أصغر."
    };
  }
  const cleanMime = String(file.type || "").split(";")[0].trim().toLowerCase();
  if (cleanMime && !ALLOWED_AUDIO_MIMES.has(cleanMime) && !ALLOWED_AUDIO_EXT_RE.test(file.name || "")) {
    return {
      valid: false,
      message: `صيغة الملف (${cleanMime}) غير مدعومة. الصيغ المدعومة: MP3, WAV, M4A, OGG, WEBM.`
    };
  }
  return {
    valid: true,
    mimeType: cleanMime || "audio/mpeg",
    name: file.name || "audio"
  };
}

export function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Real Web Audio acoustic RMS segmentation: analyzes speech vs silence/pause intervals
 * directly from decoded waveform PCM data. Never fabricates words.
 */
export async function analyzeAudioTrackAcoustics(arrayBuffer) {
  if (typeof window === "undefined") {
    throw new Error("AudioContext is only available in browser runtime.");
  }
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    throw new Error("المتصفح لا يدعم Web Audio API.");
  }

  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const durationSec = Number(decoded.duration.toFixed(2));
    const sampleRate = decoded.sampleRate;
    const ch0 = decoded.getChannelData(0);
    const ch1 = decoded.numberOfChannels > 1 ? decoded.getChannelData(1) : null;

    const windowSec = 0.05;
    const windowSamples = Math.max(1, Math.floor(sampleRate * windowSec));
    const rmsFrames = [];

    for (let i = 0; i < ch0.length; i += windowSamples) {
      const end = Math.min(ch0.length, i + windowSamples);
      let sum = 0;
      for (let j = i; j < end; j++) {
        const val = ch1 ? (ch0[j] + ch1[j]) * 0.5 : ch0[j];
        sum += val * val;
      }
      rmsFrames.push(Math.sqrt(sum / Math.max(1, end - i)));
    }

    const sortedRms = [...rmsFrames].sort((a, b) => a - b);
    const noiseFloor = sortedRms[Math.floor(sortedRms.length * 0.15)] || 0.002;
    const maxRms = sortedRms[sortedRms.length - 1] || 0.05;
    const speechThresh = Math.max(noiseFloor * 2.2, maxRms * 0.08, 0.008);

    // Detect active speech windows vs pauses (> 0.4s)
    const rawRegions = [];
    let activeStart = null;
    let silenceCount = 0;
    let peak = 0;

    for (let f = 0; f < rmsFrames.length; f++) {
      const r = rmsFrames[f];
      const t = f * windowSec;
      if (r >= speechThresh) {
        if (activeStart === null) activeStart = t;
        silenceCount = 0;
        if (r > peak) peak = r;
      } else if (activeStart !== null) {
        silenceCount++;
        if (silenceCount >= 8) {
          const endT = Math.max(activeStart + 0.6, t - silenceCount * windowSec * 0.5);
          rawRegions.push({
            startTime: Number(activeStart.toFixed(2)),
            endTime: Number(Math.min(durationSec, endT).toFixed(2)),
            energyPeak: Number(peak.toFixed(4))
          });
          activeStart = null;
          silenceCount = 0;
          peak = 0;
        }
      }
    }

    if (activeStart !== null) {
      rawRegions.push({
        startTime: Number(activeStart.toFixed(2)),
        endTime: durationSec,
        energyPeak: Number(peak.toFixed(4))
      });
    }

    // Ensure full continuous audio coverage and split segments > 6.5s at lowest energy valleys
    const segments = [];
    const baseRegions = rawRegions.length
      ? rawRegions
      : [{ startTime: 0, endTime: Math.max(2, durationSec), energyPeak: maxRms }];

    for (const reg of baseRegions) {
      let cur = reg.startTime;
      while (reg.endTime - cur > 6.5) {
        const midStart = Math.floor(((cur + 2.5) / windowSec));
        const midEnd = Math.min(rmsFrames.length - 1, Math.floor(((cur + 5.8) / windowSec)));
        let minIdx = midStart;
        let minVal = Infinity;
        for (let k = Math.max(0, midStart); k <= midEnd; k++) {
          if (rmsFrames[k] < minVal) {
            minVal = rmsFrames[k];
            minIdx = k;
          }
        }
        const splitTime = Number(Math.min(reg.endTime - 1.2, Math.max(cur + 1.5, minIdx * windowSec)).toFixed(2));
        segments.push({
          startTime: cur,
          endTime: splitTime,
          energyPeak: reg.energyPeak,
          isLowSignal: reg.energyPeak < maxRms * 0.25,
          needsReview: true
        });
        cur = splitTime;
      }
      segments.push({
        startTime: cur,
        endTime: reg.endTime,
        energyPeak: reg.energyPeak,
        isLowSignal: reg.energyPeak < maxRms * 0.25,
        needsReview: true
      });
    }

    // Stretch boundaries cleanly so timeline is gapless from 0 to durationSec
    for (let i = 0; i < segments.length; i++) {
      if (i === 0) segments[i].startTime = 0;
      if (i > 0) segments[i].startTime = segments[i - 1].endTime;
      if (i === segments.length - 1) segments[i].endTime = durationSec;
      segments[i].index = i;
      segments[i].duration = Number(Math.max(0.8, segments[i].endTime - segments[i].startTime).toFixed(2));
    }

    return { durationSec, segments };
  } finally {
    ctx.close().catch(() => {});
  }
}

/**
 * Aligns user-entered or SpeechRecognition transcript lines cleanly across
 * measured acoustic segments without inventing missing speech.
 */
export function bindTranscriptToAcousticSegments(rawTranscript = "", acousticSegments = [], totalDuration = 0) {
  const segs = Array.isArray(acousticSegments) && acousticSegments.length
    ? acousticSegments
    : [{ index: 0, startTime: 0, endTime: Math.max(2, totalDuration || 4), duration: Math.max(2, totalDuration || 4), needsReview: true }];

  const cleaned = String(rawTranscript || "").trim();
  const lines = cleaned
    ? cleaned
        .split(/\r?\n|(?<=[.؟!؛])\s+/g)
        .map((l) => l.trim())
        .filter(Boolean)
    : [];

  if (!lines.length) {
    // No spoken transcript provided yet -> create honest reviewable acoustic slots
    return segs.map((seg, i) => ({
      startTime: seg.startTime,
      endTime: seg.endTime,
      duration: seg.duration,
      text: "",
      speakerType: "narrator",
      speakerName: "",
      confidence: 0,
      needsReview: true,
      uncertainWords: [],
      placeholderLabel: `مقطع صوتي ${i + 1} (${seg.startTime.toFixed(1)}s - ${seg.endTime.toFixed(1)}s) — بانتظار التفريغ أو المراجعة`
    }));
  }

  // Match lines to acoustic segment count cleanly
  const count = Math.max(lines.length, 1);
  const fullDur = Number((segs[segs.length - 1]?.endTime || totalDuration || count * 3).toFixed(2));

  return lines.map((line, i) => {
    let startTime;
    let endTime;
    let isLowSignal = false;
    if (lines.length === segs.length) {
      startTime = segs[i].startTime;
      endTime = segs[i].endTime;
      isLowSignal = Boolean(segs[i].isLowSignal);
    } else {
      startTime = Number(((i / count) * fullDur).toFixed(2));
      endTime = Number((((i + 1) / count) * fullDur).toFixed(2));
    }
    const isDialogue = /["«»:]|قال|يقول|سأل|أجاب|همس/.test(line);
    const isSfxOnly = /^\[.*\]$|مؤثر صوتي|صوت (انفجار|ريح|خطوات)/.test(line);

    return {
      startTime,
      endTime,
      duration: Number(Math.max(0.8, endTime - startTime).toFixed(2)),
      text: line,
      speakerType: isSfxOnly ? "sfx_cue" : isDialogue ? "character" : "narrator",
      speakerName: isDialogue ? "شخصية" : "",
      confidence: isLowSignal ? 0.55 : 0.82,
      needsReview: isLowSignal,
      uncertainWords: []
    };
  });
}
