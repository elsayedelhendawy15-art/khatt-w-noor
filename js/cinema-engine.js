import { POSES, POSE_SEQUENCE } from "./data/poses.js";
import { hasDress } from "./data/wardrobe.js";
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

const VALID_GENDERS = ["male", "female", "unisex"];

const clamp = (value, min, max) =>
  Math.min(max, Math.max(min, value));

function safeNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function normalizeCameraOffset(source = {}) {
  const camera = source && typeof source === "object" ? source : {};

  return {
    fovOffset: safeNumber(camera.fovOffset),
    panX: safeNumber(camera.panX),
    panY: safeNumber(camera.panY)
  };
}

/**
 * توحيد بيانات اللقطة مع الاحتفاظ بالحقول الإضافية وخطة الإخراج الموحدة.
 */
export function normalizeCinematicBeat(beat, index = 0) {
  const safeBeat = beat && typeof beat === "object" ? beat : {};
  const plan =
    safeBeat.directorPlan && typeof safeBeat.directorPlan === "object"
      ? safeBeat.directorPlan
      : {};

  const pose = POSES[safeBeat.pose || plan.pose]
    ? safeBeat.pose || plan.pose
    : "active_walk";

  const duration = Math.max(
    0.5,
    safeNumber(safeBeat.d ?? safeBeat.duration ?? plan.duration, 3)
  );

  const bg = VALID_BACKGROUNDS.includes(safeBeat.bg || plan.bg)
    ? safeBeat.bg || plan.bg
    : "cream";

  const shotType = VALID_SHOT_TYPES.includes(safeBeat.shotType || plan.shotType)
    ? safeBeat.shotType || plan.shotType
    : "medium_shot";

  const locationType = VALID_LOCATIONS.includes(
    safeBeat.locationType || plan.locationType
  )
    ? safeBeat.locationType || plan.locationType
    : "camp_exterior";

  const gender = VALID_GENDERS.includes(safeBeat.gender)
    ? safeBeat.gender
    : "unisex";

  const dress = hasDress(safeBeat.dress) ? safeBeat.dress : "abaya";

  const rawCamera = safeBeat.camera;

  const cameraMovement =
    typeof rawCamera === "string"
      ? rawCamera
      : safeBeat.cameraMovement ||
        plan.cameraMovement ||
        safeBeat.cameraPlan?.movement ||
        "zoom_in";

  const cameraSource =
    rawCamera && typeof rawCamera === "object"
      ? rawCamera
      : safeBeat.cameraOffset || safeBeat.cam || {};

  const actionSequence = Array.isArray(safeBeat.actionSequence)
    ? safeBeat.actionSequence.map((action) => {
        if (!action || typeof action !== "object") return action;

        return {
          ...action,
          type: action.type || pose,
          target: action.target || "stage_center",
          duration: Math.max(0.1, safeNumber(action.duration, 1.0))
        };
      })
    : [];

  const transition =
    typeof safeBeat.tr === "string" && safeBeat.tr
      ? safeBeat.tr
      : typeof plan.transition === "string" && plan.transition
      ? plan.transition
      : "cut";

  const shake = Math.max(
    0,
    safeNumber(safeBeat.shake ?? plan.shake, 0)
  );

  return {
    ...safeBeat,

    id: safeBeat.id || `shot_${String(index + 1).padStart(3, "0")}`,

    pose,
    gender,
    dress,
    bg,
    d: duration,
    duration,
    t: Math.max(0, safeNumber(safeBeat.t)),
    shotType,
    locationType,

    cameraMovement,
    cameraOffset: normalizeCameraOffset(cameraSource),

    hasHorse: Boolean(safeBeat.hasHorse),
    interiorMode: Boolean(
      safeBeat.interiorMode ?? locationType === "tent_interior"
    ),

    shake,
    tr: transition,

    directorPlan: {
      ...plan,
      pose,
      shotType,
      cameraMovement,
      locationType,
      bg,
      transition,
      duration,
      shake
    },

    actionSequence,

    castRoles: Array.isArray(safeBeat.castRoles)
      ? safeBeat.castRoles.map((role) =>
          role && typeof role === "object" ? { ...role } : role
        )
      : ["leader"],

    continuity: {
      ...(safeBeat.continuity || {})
    }
  };
}

/**
 * بناء خط زمني متصل دون فجوات أو تداخلات.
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
 * التأكد من توافق الوضعيات بين بيانات المشروع والمحرك.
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
    onProgress = null,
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
    this.onProgress = onProgress;
    this.onError = onError;

    this.beats = [];
    this.currentIndex = -1;

    this.duration = 0;
    this.elapsed = 0;

    this.playing = false;
    this.destroyed = false;
    this.loading = false;

    this.rafId = null;
    this.lastFrameTime = 0;
    this.playbackRate = 1;

    this._loadToken = 0;

    this._tick = this._tick.bind(this);
  }

  async loadStory(story, options = {}) {
    if (this.destroyed) return null;

    if (typeof story !== "string" || !story.trim()) {
      throw new Error("Story text cannot be empty.");
    }

    const token = ++this._loadToken;

    this.pause();
    this.loading = true;

    try {
      const result = await this.buildNarrativeBeats(story, options);

      if (this.destroyed || token !== this._loadToken) {
        return null;
      }

      const rawBeats = Array.isArray(result)
        ? result
        : result?.beatsMeta || result?.beats || [];

      if (!Array.isArray(rawBeats) || rawBeats.length === 0) {
        throw new Error("The story analyzer returned no cinematic beats.");
      }

      const nextBeats = buildContinuousTimeline(rawBeats);

      if (!nextBeats.length) {
        throw new Error("No valid cinematic beats were generated.");
      }

      this.beats = nextBeats;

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
        analysis: Array.isArray(result)
          ? null
          : result?.summary || null
      };
    } catch (error) {
      if (token === this._loadToken && !this.destroyed) {
        this._reportError(error);
      }

      throw error;
    } finally {
      if (token === this._loadToken) {
        this.loading = false;
      }
    }
  }

  play() {
    if (
      this.destroyed ||
      this.loading ||
      !this.beats.length
    ) {
      return false;
    }

    if (this.playing) return true;

    if (this.elapsed >= this.duration) {
      this.elapsed = 0;
      this.currentIndex = -1;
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

    this.playbackRate = clamp(value, 0.25, 3);
  }

  seek(seconds) {
    if (!this.beats.length || this.destroyed) return;

    this.elapsed = clamp(
      safeNumber(seconds),
      0,
      this.duration
    );

    this.renderAt(this.elapsed);
    this._notifyProgress();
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

    const time = clamp(
      safeNumber(seconds),
      0,
      this.duration
    );

    for (let i = 0; i < this.beats.length; i++) {
      const beat = this.beats[i];
      const beatDur = Math.max(0.001, safeNumber(beat.d, 1));
      const endTime = beat.t + beatDur;

      if (time < endTime || i === this.beats.length - 1) {
        return {
          beat,
          index: i,
          progress: clamp(
            (time - beat.t) / beatDur,
            0,
            1
          )
        };
      }
    }

    return null;
  }

  renderAt(seconds) {
    if (
      !this.beats.length ||
      this.destroyed ||
      !this.stage ||
      !this.ctx ||
      !this.canvas
    ) {
      return false;
    }

    const time = clamp(
      safeNumber(seconds),
      0,
      this.duration
    );

    const active = this.getBeatAt(time);

    if (!active) return false;

    const { beat, index, progress } = active;

    if (this.currentIndex !== index) {
      this.currentIndex = index;

      if (typeof this.onBeatChange === "function") {
        this.onBeatChange(beat, index);
      }
    }

    const width = Math.max(
      1,
      this.canvas.width || this.canvas.clientWidth || 1
    );

    const height = Math.max(
      1,
      this.canvas.height || this.canvas.clientHeight || 1
    );

    if (
      this.canvas.width !== width ||
      this.canvas.height !== height
    ) {
      this.canvas.width = width;
      this.canvas.height = height;
    }

    const rendered = this.stage.renderToCanvas2D(
      this.ctx,
      beat,
      time,
      beat.cameraOffset || {},
      width,
      height,
      index
    );

    this._notifyProgress({
      beat,
      index,
      progress,
      time
    });

    return Boolean(rendered);
  }

  _notifyProgress(extra = {}) {
    if (typeof this.onProgress !== "function") return;

    const active = this.getBeatAt(this.elapsed);

    this.onProgress({
      elapsed: this.elapsed,
      duration: this.duration,
      ratio: this.duration > 0
        ? clamp(this.elapsed / this.duration, 0, 1)
        : 0,
      index: active?.index ?? this.currentIndex,
      beat: active?.beat ?? null,
      ...extra
    });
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

    this.elapsed = Math.min(
      this.duration,
      this.elapsed + delta * this.playbackRate
    );

    this.renderAt(this.elapsed);

    if (this.elapsed >= this.duration) {
      this.pause();
      this._notifyProgress();
      return;
    }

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
    if (this.destroyed) return;

    this._loadToken++;
    this.pause();

    this.loading = false;

    if (this.stage && typeof this.stage.dispose === "function") {
      try {
        this.stage.dispose();
      } catch (error) {
        console.warn("[CinemaEngine] Stage disposal failed:", error);
      }
    }

    this.beats = [];
    this.duration = 0;
    this.elapsed = 0;
    this.currentIndex = -1;

    this.destroyed = true;

    this.stage = null;
    this.ctx = null;
    this.canvas = null;

    this.onBeatChange = null;
    this.onProgress = null;
    this.onError = null;
    this.buildNarrativeBeats = null;
  }
}
