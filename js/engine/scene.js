import { CharacterRig } from "./character.js";
import { CameraRig } from "./camera.js";
import { ParticleSystem } from "./particles.js";
import { ThreeStage } from "./three-stage.js";
import { POSES } from "../data/poses.js";

const PALETTES = {
  cream: {
    bgTop: "#FBF5EA",
    bgBottom: "#EFE2CC",
    ground: "#E3D2B6",
    ink: "#181310",
    accent: "#EE7B30",
    dark: false
  },
  peach: {
    bgTop: "#FFF2E6",
    bgBottom: "#F9D6B8",
    ground: "#EBC3A4",
    ink: "#1A1410",
    accent: "#EE7B30",
    dark: false
  },
  sand: {
    bgTop: "#F7EFE1",
    bgBottom: "#E6D4B6",
    ground: "#D4BE9A",
    ink: "#1A1511",
    accent: "#D97724",
    dark: false
  },
  navy: {
    bgTop: "#132238",
    bgBottom: "#09111E",
    ground: "#16263E",
    ink: "#F4ECE1",
    accent: "#EE7B30",
    dark: true
  },
  night: {
    bgTop: "#0D1118",
    bgBottom: "#05070B",
    ground: "#111621",
    ink: "#F5EDE2",
    accent: "#F28C38",
    dark: true
  }
};

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(x) {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 3);
}

export class SceneEngine {
  constructor(width = 1080, height = 1920) {
    this.width = width;
    this.height = height;
    this.characterRig = new CharacterRig();
    this.cameraRig = new CameraRig();
    this.particles = new ParticleSystem(36);
    this.threeStage = new ThreeStage();
    this.use3D = true;
    this.lastTimeSec = null;
    this.lastBeatIndex = null;
  }

  setViewport(width, height) {
    if (Number.isFinite(width) && width > 0) this.width = width;
    if (Number.isFinite(height) && height > 0) this.height = height;
    this.particles.seed(this.width, this.height);
    if (this.threeStage?.supported) {
      this.threeStage.resize(this.width, this.height);
    }
  }

  getUnitScale() {
    return Math.min(this.width / 720, this.height / 900);
  }

  drawBackdrop(ctx, palette) {
    const { width: W, height: H } = this;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, palette.bgTop);
    grad.addColorStop(1, palette.bgBottom);
    ctx.save();
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  drawGround(ctx, palette, timeSec, isWalking) {
    const { width: W, height: H } = this;
    const groundY = H * 0.74;
    const u = this.getUnitScale();

    ctx.save();
    ctx.fillStyle = palette.ground;
    ctx.fillRect(0, groundY, W, H - groundY);

    ctx.strokeStyle = palette.ink;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = Math.max(2, 3 * u);
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(W, groundY);
    ctx.stroke();

    const stepW = 96 * u;
    const offset = isWalking ? (((timeSec * 155 * u) % stepW) + stepW) % stepW : 0;
    ctx.globalAlpha = 0.2;
    ctx.lineWidth = Math.max(1.5, 2.2 * u);
    for (let x = -stepW - offset; x < W + stepW; x += stepW) {
      ctx.beginPath();
      ctx.moveTo(x, groundY + 28 * u);
      ctx.lineTo(x + 46 * u, groundY + 28 * u);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawTransition(ctx, beat, localTime, palette) {
    const tr = beat?.tr || "iris";
    const dur = 0.45;
    if (tr === "cut" || localTime > dur) return;

    const p = easeOutCubic(clamp01(localTime / dur));
    const rem = 1 - p;
    const { width: W, height: H } = this;
    const u = this.getUnitScale();

    ctx.save();
    if (tr === "fade") {
      ctx.globalAlpha = rem * 0.85;
      ctx.fillStyle = palette.bgTop;
      ctx.fillRect(0, 0, W, H);
    } else if (tr === "wipe") {
      ctx.fillStyle = palette.accent;
      ctx.globalAlpha = rem * 0.65;
      ctx.fillRect(W * p, 0, W * rem, H);
      ctx.fillStyle = palette.bgBottom;
      ctx.globalAlpha = rem * 0.45;
      ctx.fillRect(0, 0, W * rem * 0.35, H);
    } else {
      const maxR = Math.hypot(W, H) * 0.62;
      const curR = Math.max(18 * u, maxR * p);
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(W * 0.5, H * 0.54, curR, 0, Math.PI * 2, true);
      ctx.fillStyle = palette.bgBottom;
      ctx.globalAlpha = rem * 0.85;
      ctx.fill();

      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = Math.max(2, 4 * u);
      ctx.globalAlpha = rem * 0.7;
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 0.54, curR, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderBeat(ctx, beat, beatIndex = 0, timeSec = 0) {
    if (!ctx || !beat) return;
    const { width: W, height: H } = this;
    const palette = PALETTES[beat.bg] || PALETTES.cream;

    if (this.lastBeatIndex !== null && this.lastBeatIndex !== beatIndex) {
      this.cameraRig.reset();
    }
    this.lastBeatIndex = beatIndex;

    const localTime = Math.max(0, timeSec - Number(beat.t || 0));
    const dt =
      this.lastTimeSec === null
        ? 0.016
        : Math.max(0.001, Math.min(0.05, Math.abs(timeSec - this.lastTimeSec) || 0.016));
    this.lastTimeSec = timeSec;

    const u = this.getUnitScale();
    const cam = this.cameraRig.update(beat, localTime, timeSec, u, dt);

    ctx.save();
    ctx.filter = "none";

    const rendered3D =
      this.use3D && this.threeStage.renderToCanvas2D(ctx, beat, timeSec, cam, W, H);

    if (!rendered3D) {
      this.drawBackdrop(ctx, palette);
      ctx.save();
      ctx.translate(W * 0.5 + cam.panX, H * 0.55 + cam.panY);
      ctx.scale(cam.scale, cam.scale);
      ctx.translate(-W * 0.5, -H * 0.55);

      const isMoving = beat.pose === "active_walk" || beat.pose === "war_charge";
      this.drawGround(ctx, palette, timeSec, isMoving);

      const poseId = POSES[beat.pose] ? beat.pose : "active_walk";
      this.characterRig.render(ctx, {
        x: W * 0.5,
        y: H * 0.74,
        scale: Math.max(0.85, u * 1.45),
        poseId,
        archetype: beat.archetype || "salah_al_din",
        dressId: beat.dress || "thobe",
        time: timeSec + beatIndex * 0.7,
        isDark: palette.dark
      });
      ctx.restore();
    }

    this.particles.updateAndRender(ctx, beat, {
      width: W,
      height: H,
      timeSec,
      isDark: palette.dark,
      accent: palette.accent,
      ink: palette.ink,
      unitScale: u
    });

    this.drawTransition(ctx, beat, localTime, palette);
    ctx.restore();
  }
}
