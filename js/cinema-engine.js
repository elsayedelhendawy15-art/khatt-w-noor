import { POSES, POSE_SEQUENCE } from "./data/poses.js";
import { ThreeStage } from "./engine/three-stage.js";

const VALID_BACKGROUNDS = ["cream", "peach", "sand", "navy", "night"];

const VALID_SHOT_TYPES = [
  "wide_establishing",
  "dramatic_wide",
  "medium_shot",
  "medium_close",
  "tracking_follow"
];

const VALID_LOCATIONS = [
  "tent_interior",
  "camp_exterior",
  "battlefield",
  "desert",
  "mosque",
  "city"
];

/**
 * تحويل ناتج محلل القصة إلى صيغة موحدة يفهمها ThreeStage
 * مع الحفاظ على وضع الكاميرا (نص/حركة) وإزاحتها الرقمية.
 */
export function normalizeCinematicBeat(beat, index = 0) {
  const safeBeat = beat && typeof beat === "object" ? beat : {};

  const pose = POSES[safeBeat.pose] ? safeBeat.pose : "active_walk";

  const duration = Math.max(
    0.5,
    Number(safeBeat.d ?? safeBeat.duration) || 3
  );

  const bg = VALID_BACKGROUNDS.includes(safeBeat.bg)
    ? safeBeat.bg
    : "cream";

  const shotType = VALID_SHOT_TYPES.includes(safeBeat.shotType)
    ? safeBeat.shotType
    : "medium_shot";

  const locationType = VALID_LOCATIONS.includes(safeBeat.locationType)
    ? safeBeat.locationType
    : "camp_exterior";

  const rawCam = safeBeat.camera;
  const cameraMovement =
    typeof rawCam === "string"
      ? rawCam
      : safeBeat.cameraMovement || safeBeat.cameraPlan?.movement || "zoom_in";

  const camOffsetSource =
    rawCam && typeof rawCam === "object"
      ? rawCam
      : safeBeat.cameraOffset || safeBeat.cam || {};

  return {
    ...safeBeat,
    id: safeBeat.id || `shot_${String(index + 1).padStart(3, "0")}`,
    pose,
    dress: safeBeat.dress || "abaya",
    bg,
    d: duration,
    t: Math.max(0, Number(safeBeat.t) || 0),
    shotType,
    locationType,
    cameraMovement,
    cameraOffset: {
      fovOffset: Number(camOffsetSource.fovOffset) || 0,
      panX: Number(camOffsetSource.panX) || 0,
      panY: Number(camOffsetSource.panY) || 0
    },
    hasHorse: Boolean(safeBeat.hasHorse),
    actionSequence: Array.isArray(safeBeat.actionSequence)
      ? safeBeat.actionSequence
      : [],
    castRoles: Array.isArray(safeBeat.castRoles)
      ? safeBeat.castRoles
      : [],
    continuity: {
      ...(safeBeat.continuity || {})
    }
  };
}

/**
 * ضبط التوقيت المتصل للقطات لمنع التداخل أو الفجوات.
 */
export function buildContinuousTimeline(beats = []) {
  if (!Array.isArray(beats)) return [];
  let cursor = 0;

  return beats.map((rawBeat, index) => {
    const beat = normalizeCinematicBeat(rawBeat, index);
    const normalized = {
      ...beat,
      t: Number(cursor.toFixed(3))
    };
    cursor = Number((cursor + normalized.d).toFixed(3));
    return normalized;
  });
}

/**
 * فحص توافق وضعيات المشروع مع المحرك الثلاثي الأبعاد.
 */
export function validatePoseCompatibility() {
  const rendererPoses = new Set([
    "active_walk",
    "wake_surprise",
    "frozen_time",
    "deep_question",
    "commander_rally",
    "sword_salute",
    "shield_guard",
    "war_charge",
    "victory_raise",
    "message_note",
    "awakening_light",
    "archer_aim",
    "siege_watch",
    "scholar_scroll",
    "strategist_plan",
    "sentinel_stand"
  ]);

  return POSE_SEQUENCE.map((pose) => ({
    pose,
    existsInData: Boolean(POSES[pose]),
    existsInRenderer: rendererPoses.has(pose),
    compatible: Boolean(POSES[pose]) && rendererPoses.has(pose)
  }));
}

export class CinemaEngine {
  constructor({
    canvas,
    buildNarrativeBeats,
    stage = null,
    onBeatChange = null,
    onError = null
  }) {
    if (!canvas) {
      throw new Error("CinemaEngine requires a canvas element.");
    }

    if (typeof buildNarrativeBeats !== "function") {
      throw new Error("CinemaEngine requires buildNarrativeBeats.");
    }

    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");

    if (!this.ctx) {
      throw new Error("Unable to create 2D canvas context.");
    }

    this.stage = stage || new ThreeStage();
    this.buildNarrativeBeats = buildNarrativeBeats;

    this.onBeatChange = onBeatChange;
    this.onError = onError;

    this.beats = [];
    this.currentIndex = -1;

    this.duration = 0;
    this.elapsed = 0;

    this.playing = false;
    this.destroyed = false;

    this.rafId = null;
    this.lastFrameTime = 0;
    this.playbackRate = 1;

    this._tick = this._tick.bind(this);
  }

  async loadStory(story, options = {}) {
    if (this.destroyed) return null;
    this.pause();
    this.elapsed = 0;
    this.currentIndex = -1;

    try {
      const result = await this.buildNarrativeBeats(story, options);
      const rawBeats = Array.isArray(result)
        ? result
        : result?.beatsMeta || result?.beats || [];

      if (!rawBeats.length) {
        throw new Error("The story analyzer returned no cinematic beats.");
      }

      this.beats = buildContinuousTimeline(rawBeats);
      this.duration = Number(
        this.beats.reduce((total, beat) => total + beat.d, 0).toFixed(3)
      );
      this.elapsed = 0;
      this.currentIndex = -1;

      this.renderAt(0);

      return {
        success: true,
        count: this.beats.length,
        duration: this.duration,
        beats: this.beats,
        analysis: Array.isArray(result) ? null : result?.summary || null
      };
    } catch (error) {
      this._reportError(error);
      throw error;
    }
  }

  play() {
    if (this.destroyed || !this.beats.length) return false;
    if (this.playing) return true;

    if (this.elapsed >= this.duration) {
      this.elapsed = 0;
    }

    this.playing = true;
    this.lastFrameTime = 0;
    this.rafId = requestAnimationFrame(this._tick);
    return true;
  }

  pause() {
    this.playing = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  stop() {
    this.pause();
    this.elapsed = 0;
    this.currentIndex = -1;

    if (this.beats.length && !this.destroyed) {
      this.renderAt(0);
    }
  }

  setPlaybackRate(rate) {
    const value = Number(rate);
    if (!Number.isFinite(value)) return;
    this.playbackRate = Math.max(0.25, Math.min(3, value));
  }

  seek(seconds) {
    if (!this.beats.length || this.destroyed) return;
    this.elapsed = Math.max(0, Math.min(this.duration, Number(seconds) || 0));
    this.renderAt(this.elapsed);
  }

  seekToBeat(index) {
    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= this.beats.length
    ) {
      return false;
    }
    this.seek(this.beats[index].t);
    return true;
  }

  getBeatAt(seconds) {
    if (!this.beats.length) return null;
    const time = Math.max(0, Math.min(Number(seconds) || 0, this.duration));

    for (let i = 0; i < this.beats.length; i++) {
      const beat = this.beats[i];
      const endTime = beat.t + beat.d;
      if (time < endTime || i === this.beats.length - 1) {
        return {
          beat,
          index: i,
          progress: Math.max(0, Math.min(1, (time - beat.t) / beat.d))
        };
      }
    }
    return null;
  }

  renderAt(seconds) {
    if (!this.beats.length || this.destroyed || !this.stage) return false;

    const active = this.getBeatAt(seconds);
    if (!active) return false;

    const { beat, index } = active;

    if (this.currentIndex !== index) {
      this.currentIndex = index;
      if (typeof this.onBeatChange === "function") {
        this.onBeatChange(beat, index);
      }
    }

    const width = Math.max(1, this.canvas.width || this.canvas.clientWidth);
    const height = Math.max(1, this.canvas.height || this.canvas.clientHeight);

    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }

    const rendered = this.stage.renderToCanvas2D(
      this.ctx,
      beat,
      seconds,
      beat.cameraOffset || {},
      width,
      height
    );

    return Boolean(rendered);
  }

  _tick(timestamp) {
    if (!this.playing || this.destroyed) return;

    if (!this.lastFrameTime) {
      this.lastFrameTime = timestamp;
    }

    const delta = Math.max(
      0,
      (timestamp - this.lastFrameTime) / 1000
    );
    this.lastFrameTime = timestamp;
    this.elapsed += delta * this.playbackRate;

    if (this.elapsed >= this.duration) {
      this.elapsed = this.duration;
      this.renderAt(this.elapsed);
      this.pause();
      return;
    }

    this.renderAt(this.elapsed);
    this.rafId = requestAnimationFrame(this._tick);
  }

  async rebuild(story, options = {}) {
    return this.loadStory(story, options);
  }

  _reportError(error) {
    if (typeof this.onError === "function") {
      this.onError(error);
    } else {
      console.error("[CinemaEngine]", error);
    }
  }

  destroy() {
    this.pause();
    this.beats = [];
    this.duration = 0;
    this.elapsed = 0;
    this.currentIndex = -1;
    this.destroyed = true;
    this.stage = null;
    this.ctx = null;
    this.canvas = null;
  }
}
