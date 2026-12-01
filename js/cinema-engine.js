import { POSES, POSE_SEQUENCE } from "./data/poses.js";
import { hasDress } from "./data/wardrobe.js";
import { UniversalStage } from "./engine/universal-stage.js";

const VALID_BACKGROUNDS = ["cream", "peach", "sand", "navy", "night"];

const VALID_SHOT_TYPES = [
  "establishing_shot",
  "wide_shot",
  "medium_shot",
  "close_up",
  "extreme_close_up",
  "over_the_shoulder",
  "low_angle",
  "high_angle",
  "tracking_shot",
  "wide_establishing",
  "dramatic_wide",
  "medium_close",
  "tracking_follow"
];

const VALID_LOCATIONS = [
  "tent_interior",
  "camp_exterior",
  "battlefield",
  "desert",
  "mosque",
  "city",
  "valley",
  "mountain_pass",
  "hidden_city",
  "throne_hall",
  "room",
  "kitchen",
  "office",
  "street",
  "house",
  "school",
  "hospital",
  "station"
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
    gateOpen: Boolean(safeBeat.gateOpen),
    sceneGraph: safeBeat.sceneGraph || null,
    entities: Array.isArray(safeBeat.entities) ? safeBeat.entities : [],
    worldObjects: safeBeat.worldObjects || {},
    recommendedRenderMode: safeBeat.recommendedRenderMode || "2d",
    spatialPlan: safeBeat.spatialPlan || null,
    destroyedObstacles: Array.isArray(safeBeat.destroyedObstacles) ? safeBeat.destroyedObstacles : [],
    physicalState: safeBeat.physicalState || "healthy",
    audioCue: safeBeat.audioCue || null,
    interiorMode: Boolean(
      safeBeat.interiorMode ??
        ["tent_interior", "throne_hall", "room", "kitchen", "office"].includes(locationType)
    ),

    shake,
    tr: transition,
    lightingMood: safeBeat.lightingMood || plan.lightingMood || "golden_dawn",
    cameraAngle: safeBeat.cameraAngle || plan.cameraAngle || "eye_level",

    directorPlan: {
      ...plan,
      pose,
      shotType,
      cameraMovement,
      cameraAngle: safeBeat.cameraAngle || plan.cameraAngle || "eye_level",
      locationType,
      bg,
      transition,
      lightingMood: safeBeat.lightingMood || plan.lightingMood || "golden_dawn",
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
    "sentinel_stand",
    "fear_cower",
    "sad_slump",
    "dialogue_speak",
    "dialogue_listen",
    "discover_inspect",
    "lie_wake",
    "run_sprint",
    "jump_leap",
    "sit_rest",
    "fall_impact",
    "dodge_evade",
    "interact_object",
    "combat_strike"
  ]);

  return POSE_SEQUENCE.map((pose) => ({
    pose,
    existsInData: Boolean(POSES[pose]),
    existsInRenderer: rendererPoses.has(pose),
    compatible: Boolean(POSES[pose]) && rendererPoses.has(pose)
  }));
}

export function renderCaptionsOverlayOnCanvas(ctx, beat, localTime = 0, width = 1080, height = 1920) {
  if (!ctx || !beat) return;
  const raw = String(beat.text || beat.title || "").trim();
  if (!raw) return;

  const parts = raw.split("/").map((p) => p.trim()).filter(Boolean);
  const duration = Math.max(0.5, Number(beat.d ?? beat.duration) || 3);
  const ratio = clamp(localTime / duration, 0, 1);
  const partIdx = parts.length > 1 ? Math.min(parts.length - 1, Math.floor(ratio * parts.length)) : 0;
  const segment = (parts[partIdx] || raw).replace(/\*/g, "");
  if (!segment) return;

  const fontSize = Math.max(22, Math.round(Math.min(width, height) * 0.036));
  const paddingX = Math.round(fontSize * 0.9);
  const paddingY = Math.round(fontSize * 0.55);
  const maxTextW = Math.round(width * 0.84);

  ctx.save();
  ctx.font = `700 ${fontSize}px "IBM Plex Sans Arabic", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.direction = "rtl";

  // Word wrap cleanly
  const words = segment.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (ctx.measureText(candidate).width > maxTextW && line) {
      lines.push(line);
      line = w;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);

  const lineH = fontSize * 1.45;
  const boxH = lines.length * lineH + paddingY * 2;
  const boxW = Math.min(
    width - 32,
    Math.max(...lines.map((l) => ctx.measureText(l).width)) + paddingX * 2
  );
  const boxX = (width - boxW) / 2;
  const boxY = height - boxH - Math.round(height * 0.055);

  ctx.fillStyle = "rgba(8, 12, 22, 0.72)";
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 14);
  ctx.fill();

  ctx.strokeStyle = "rgba(238, 123, 48, 0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  lines.forEach((l, i) => {
    const y = boxY + paddingY + lineH * (i + 0.5);
    ctx.fillText(l, width / 2, y);
  });
  ctx.restore();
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

    this.stage = stage || new UniversalStage();
    this.buildNarrativeBeats = buildNarrativeBeats;

    this.onBeatChange = onBeatChange;
    this.onProgress = onProgress;
    this.onError = onError;

    this.beats = [];
    this.productionPlan = null;
    this.currentIndex = -1;

    this.duration = 0;
    this.elapsed = 0;

    this.playing = false;
    this.destroyed = false;
    this.loading = false;
    this.renderCaptionsToCanvas = false;

    this.rafId = null;
    this.lastFrameTime = 0;
    this.playbackRate = 1;

    this._loadToken = 0;

    this._tick = this._tick.bind(this);
  }

  setProductionPlan(plan, { seekTo = 0 } = {}) {
    if (this.destroyed || !plan) return null;
    const rawBeats = plan.beats || [];
    const nextBeats = buildContinuousTimeline(rawBeats);
    if (!nextBeats.length) return null;

    this.productionPlan = plan;
    this.beats = nextBeats;
    this.duration = Number(
      this.beats.reduce((total, beat) => total + beat.d, 0).toFixed(3)
    );
    this.elapsed = clamp(safeNumber(seekTo, this.elapsed), 0, this.duration);
    this.currentIndex = -1;
    this.stage?.sfx?.resetCues?.();
    this.renderAt(this.elapsed);
    this._notifyProgress();

    return {
      success: true,
      count: this.beats.length,
      duration: this.duration,
      beats: this.beats,
      plan: this.productionPlan
    };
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

      this.productionPlan = Array.isArray(result) ? null : result?.plan || null;
      this.beats = nextBeats;

      this.duration = Number(
        this.beats.reduce((total, beat) => total + beat.d, 0).toFixed(3)
      );

      this.elapsed = 0;
      this.currentIndex = -1;
      this.stage?.sfx?.resetCues?.();

      this.renderAt(0);
      this._notifyProgress();

      return {
        success: true,
        count: this.beats.length,
        duration: this.duration,
        beats: this.beats,
        plan: this.productionPlan,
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
      this.stage?.sfx?.resetCues?.();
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
    this.stage?.sfx?.resetCues?.();

    if (this.beats.length && !this.destroyed) {
      this.renderAt(0);
      this._notifyProgress();
    }
  }

  setPlaybackRate(rate) {
    const value = Number(rate);

    if (!Number.isFinite(value)) return;

    this.playbackRate = clamp(value, 0.25, 3);
  }

  setRenderMode(mode = "2d") {
    if (this.stage && typeof this.stage.setRenderMode === "function") {
      const next = this.stage.setRenderMode(mode);
      if (this.beats.length && !this.destroyed) {
        this.renderAt(this.elapsed || 0);
      }
      return next;
    }
    return "2d";
  }

  seek(seconds) {
    if (!this.beats.length || this.destroyed) return;

    this.elapsed = clamp(
      safeNumber(seconds),
      0,
      this.duration
    );
    this.stage?.sfx?.resetCues?.();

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
      index,
      this.playing
    );

    if (this.renderCaptionsToCanvas) {
      const localTime = Math.max(0, time - safeNumber(beat.t, 0));
      renderCaptionsOverlayOnCanvas(this.ctx, beat, localTime, width, height);
    }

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
