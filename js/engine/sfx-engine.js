const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class SoundEffectsFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastBeatKey = null;
    this.firedCueKeys = new Set();
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  resetCues() {
    this.firedCueKeys.clear();
    this.lastBeatKey = null;
  }

  ensureContext() {
    if (!this.enabled || typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  dbToGain(db = -6, base = 0.08) {
    const lin = Math.pow(10, clamp(db, -30, 6) / 20);
    return clamp(base * lin, 0.002, 0.25);
  }

  playTone({ freq = 240, endFreq = 120, duration = 0.16, type = "sine", gainVal = 0.045, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== "running") return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNoiseBurst({ duration = 0.25, fStart = 400, fEnd = 900, q = 2.0, gainVal = 0.05 }) {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== "running") return;

    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i++) {
      const env = Math.sin((i / length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    const now = ctx.currentTime;
    filter.frequency.setValueAtTime(fStart, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, fEnd), now + duration);
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  triggerSfxType(rawType, gainDb = -6) {
    if (!this.enabled) return;
    const type = String(rawType || "whoosh").toLowerCase();
    const g = this.dbToGain(gainDb, 0.09);

    switch (type) {
      case "silence":
        return;
      case "footstep":
      case "step":
        this.playNoiseBurst({ duration: 0.09, fStart: 220, fEnd: 120, q: 1.4, gainVal: g * 0.65 });
        this.playTone({ freq: 135, endFreq: 60, duration: 0.07, type: "triangle", gainVal: g * 0.4 });
        break;
      case "hoof":
      case "gallop":
        this.playTone({ freq: 145, endFreq: 65, duration: 0.07, type: "triangle", gainVal: g * 0.65, delay: 0 });
        this.playTone({ freq: 165, endFreq: 75, duration: 0.06, type: "triangle", gainVal: g * 0.5, delay: 0.11 });
        break;
      case "door":
      case "gate":
        this.playNoiseBurst({ duration: 0.55, fStart: 180, fEnd: 95, q: 3.2, gainVal: g * 0.85 });
        this.playTone({ freq: 110, endFreq: 55, duration: 0.45, type: "sawtooth", gainVal: g * 0.35 });
        break;
      case "wind":
        this.playNoiseBurst({ duration: 0.7, fStart: 260, fEnd: 520, q: 2.5, gainVal: g * 0.45 });
        break;
      case "water":
        this.playNoiseBurst({ duration: 0.48, fStart: 950, fEnd: 600, q: 1.8, gainVal: g * 0.38 });
        break;
      case "impact":
      case "thud":
        this.playTone({ freq: 120, endFreq: 42, duration: 0.24, type: "triangle", gainVal: g * 0.9 });
        this.playNoiseBurst({ duration: 0.18, fStart: 320, fEnd: 100, q: 1.1, gainVal: g * 0.7 });
        break;
      case "chime":
      case "ding":
      case "discover":
        this.playTone({ freq: 523.25, endFreq: 523.25, duration: 0.38, type: "sine", gainVal: g * 0.5 });
        this.playTone({ freq: 659.25, endFreq: 659.25, duration: 0.35, type: "sine", gainVal: g * 0.4, delay: 0.08 });
        break;
      case "sparkle":
        this.playTone({ freq: 660, endFreq: 880, duration: 0.22, type: "sine", gainVal: g * 0.4, delay: 0 });
        this.playTone({ freq: 880, endFreq: 1174, duration: 0.25, type: "sine", gainVal: g * 0.38, delay: 0.1 });
        break;
      case "tension":
        this.playTone({ freq: 92, endFreq: 78, duration: 0.55, type: "sawtooth", gainVal: g * 0.28 });
        break;
      case "whoosh":
      default:
        this.playNoiseBurst({ duration: 0.24, fStart: 340, fEnd: 920, q: 2.2, gainVal: g * 0.55 });
        break;
    }
  }

  onTimelineTick(beat, localTime, beatIndex = 0, isPlaying = false) {
    if (!beat || !this.enabled || !isPlaying) return;
    const key = `${beatIndex}_${beat.id || ""}`;
    if (key !== this.lastBeatKey) {
      this.lastBeatKey = key;
      this.triggerSfxType("whoosh", -10);
    }

    const sfxList = Array.isArray(beat.sfx) ? beat.sfx : [];
    sfxList.forEach((cue, idx) => {
      const tOff = Number(cue?.timeOffset ?? cue?.[0] ?? 0.2);
      const type = cue?.type ?? cue?.[1] ?? "whoosh";
      const gainDb = Number(cue?.gainDb ?? cue?.[2] ?? -6);
      const cueKey = `${key}_${idx}`;
      if (localTime >= tOff && localTime <= tOff + 0.22 && !this.firedCueKeys.has(cueKey)) {
        this.firedCueKeys.add(cueKey);
        this.triggerSfxType(type, gainDb);
      }
    });
  }

  dispose() {
    if (this.ctx && typeof this.ctx.close === "function") {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.lastBeatKey = null;
    this.firedCueKeys.clear();
  }
}

export default SoundEffectsFX;
