import { Stage2D } from "./stage-2d.js";
import { SoundEffectsFX } from "./sfx-engine.js";

const VALID_MODES = new Set(["2d", "2.5d", "3d"]);

export class UniversalStage {
  constructor() {
    this.sfx = new SoundEffectsFX();
    this.stage2d = new Stage2D(this.sfx);
    this.stage3d = null;
    this._stage3dPromise = null;
    this.renderMode = "2d";
    this.quality = "medium";
    this.soundEnabled = true;
    this.lastRenderedFrame = null;
  }

  setRenderMode(mode = "2d") {
    const clean = VALID_MODES.has(mode) ? mode : "2d";
    this.renderMode = clean;
    if (clean === "2d" || clean === "2.5d") {
      this.stage2d.setRenderMode(clean);
    } else if (clean === "3d") {
      this._ensureThreeStage();
    }
    return this.renderMode;
  }

  getRenderMode() {
    return this.renderMode;
  }

  setSoundEnabled(enabled) {
    this.soundEnabled = Boolean(enabled);
    this.sfx.setEnabled(this.soundEnabled);
    if (this.stage3d?.setSoundEnabled) {
      this.stage3d.setSoundEnabled(this.soundEnabled);
    }
  }

  setQuality(level = "medium") {
    this.quality = level || "medium";
    if (this.stage3d?.setQuality) {
      this.stage3d.setQuality(this.quality);
    }
  }

  _ensureThreeStage() {
    if (this.stage3d) return Promise.resolve(this.stage3d);
    if (!this._stage3dPromise) {
      this._stage3dPromise = import("./three-stage.js")
        .then((mod) => {
          const ThreeStageClass = mod.ThreeStage || mod.default;
          const instance = new ThreeStageClass();
          instance.setSoundEnabled?.(this.soundEnabled);
          instance.setQuality?.(this.quality);
          this.stage3d = instance;
          return instance;
        })
        .catch((err) => {
          console.warn("[UniversalStage] Falling back to 2D/2.5D while 3D loader failed:", err);
          this._stage3dPromise = null;
          return null;
        });
    }
    return this._stage3dPromise;
  }

  getLiveFrameState() {
    if (this.renderMode === "3d" && this.stage3d) {
      const state3d = this.stage3d.getLiveFrameState?.() || {};
      const state2d = this.stage2d.getLiveFrameState?.() || {};
      return {
        ...state2d,
        ...state3d,
        renderMode: "3d"
      };
    }
    return {
      ...(this.stage2d.getLiveFrameState?.() || {}),
      renderMode: this.renderMode
    };
  }

  renderToCanvas2D(
    ctx,
    beat,
    timeSec,
    cameraOffset = {},
    width = 1080,
    height = 1920,
    beatIndex = 0,
    isPlaying = false
  ) {
    const mode = this.renderMode;
    if (mode === "3d") {
      if (this.stage3d) {
        // Keep evaluated SceneGraph metadata fresh for inspector panels
        this.stage2d.setRenderMode("2.5d");
        const sg = beat?.sceneGraph || null;
        const ok = this.stage3d.renderToCanvas2D(
          ctx,
          beat,
          timeSec,
          cameraOffset,
          width,
          height,
          beatIndex,
          isPlaying
        );
        this.stage2d.liveFrameState = {
          ...(this.stage2d.liveFrameState || {}),
          renderMode: "3d",
          sceneGraph: sg,
          spatialPlan: beat?.spatialPlan || null
        };
        return ok;
      }
      // Smooth fallback to 2.5D while 3D chunk finishes lazy-loading
      this._ensureThreeStage();
      this.stage2d.setRenderMode("2.5d");
      return this.stage2d.renderToCanvas2D(
        ctx,
        beat,
        timeSec,
        cameraOffset,
        width,
        height,
        beatIndex,
        isPlaying
      );
    }

    this.stage2d.setRenderMode(mode === "2.5d" ? "2.5d" : "2d");
    return this.stage2d.renderToCanvas2D(
      ctx,
      beat,
      timeSec,
      cameraOffset,
      width,
      height,
      beatIndex,
      isPlaying
    );
  }

  dispose() {
    if (this.stage3d && typeof this.stage3d.dispose === "function") {
      try {
        this.stage3d.dispose();
      } catch {}
      this.stage3d = null;
    }
    if (this.sfx && typeof this.sfx.dispose === "function") {
      this.sfx.dispose();
    }
  }
}

export default UniversalStage;
