import { CharacterRig } from "./character.js";
import { POSES } from "../data/poses.js";

const PALETTES = {
  cream: {
    bgTop: "#FBF5EA",
    bgBottom: "#EFE2CC",
    ground: "#E3D2B6",
    ink: "#1B1511",
    accent: "#D97724",
    dark: false
  },
  peach: {
    bgTop: "#FFF1E6",
    bgBottom: "#F9D8BE",
    ground: "#EBC3A4",
    ink: "#1E1612",
    accent: "#E06A1B",
    dark: false
  },
  sand: {
    bgTop: "#F6EFE2",
    bgBottom: "#E5D6BE",
    ground: "#D2BF9F",
    ink: "#1D1712",
    accent: "#B86B27",
    dark: false
  },
  navy: {
    bgTop: "#132238",
    bgBottom: "#0B1424",
    ground: "#182A46",
    ink: "#F1E6D8",
    accent: "#F29938",
    dark: true
  },
  night: {
    bgTop: "#0D1017",
    bgBottom: "#06080C",
    ground: "#121722",
    ink: "#F3EAE0",
    accent: "#F59E0B",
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
  }

  setViewport(width, height) {
    if (Number.isFinite(width) && width > 0) this.width = width;
    if (Number.isFinite(height) && height > 0) this.height = height;
  }

  getUnitScale() {
    return Math.min(this.width / 720, this.height / 900);
  }

  computeCamera(beat, localTime, globalTime) {
    const dur = Math.max(0.5, Number(beat?.d || 2.5));
    const p = easeOutCubic(localTime / dur);
    const camType = beat?.camera || "zoom_in";

    let scale = 1.0;
    let panX = 0;
    let panY = 0;

    if (camType === "zoom_in") {
      scale = 1.0 + 0.08 * p;
    } else if (camType === "punch_in") {
      scale = 1.02 + 0.14 * easeOutCubic(clamp01(localTime / Math.min(0.9, dur * 0.45)));
    } else if (camType === "pan_left") {
      scale = 1.05;
      panX = -48 * this.getUnitScale() * (p - 0.5);
    } else if (camType === "pan_right") {
      scale = 1.05;
      panX = 48 * this.getUnitScale() * (p - 0.5);
    } else if (camType === "dramatic_pull") {
      scale = 1.1 - 0.09 * p;
      panY = -14 * this.getUnitScale() * p;
    }

    const shakeAmp = Number(beat?.shake || 0);
    const shakeX = shakeAmp > 0 ? Math.sin(globalTime * 34) * shakeAmp * (1 - p * 0.6) : 0;
    const shakeY = shakeAmp > 0 ? Math.cos(globalTime * 29) * shakeAmp * 0.7 * (1 - p * 0.6) : 0;

    return {
      scale,
      panX: panX + shakeX,
      panY: panY + shakeY
    };
  }

  drawBackdrop(ctx, palette, timeSec) {
    const { width: W, height: H } = this;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, palette.bgTop);
    grad.addColorStop(1, palette.bgBottom);

    ctx.save();
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    if (palette.dark) {
      ctx.fillStyle = palette.ink;
      for (let i = 0; i < 24; i++) {
        const sx = (((i * 197 + 73) % 100) / 100) * W;
        const sy = (((i * 311 + 41) % 65) / 100) * H;
        const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(timeSec * 2.2 + i));
        ctx.globalAlpha = twinkle;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1.2, 2.2 * this.getUnitScale()), 0, Math.PI * 2);
        ctx.fill();
      }
    }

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
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = Math.max(2, 3 * u);
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(W, groundY);
    ctx.stroke();

    const offset = isWalking ? (timeSec * 140 * u) % (90 * u) : 0;
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = Math.max(1.5, 2 * u);
    for (let x = -offset; x < W + 90 * u; x += 90 * u) {
      ctx.beginPath();
      ctx.moveTo(x, groundY + 26 * u);
      ctx.lineTo(x + 42 * u, groundY + 26 * u);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawVignette(ctx, palette) {
    const { width: W, height: H } = this;
    const outerR = Math.max(W, H) * 0.72;
    const innerR = Math.min(W, H) * 0.28;
    const grad = ctx.createRadialGradient(W * 0.5, H * 0.5, innerR, W * 0.5, H * 0.5, outerR);
    grad.addColorStop(0, "rgba(0, 0, 0, 0)");
    grad.addColorStop(1, palette.dark ? "rgba(0, 0, 0, 0.36)" : "rgba(0, 0, 0, 0.22)");

    ctx.save();
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  drawTransition(ctx, beat, localTime, palette) {
    const tr = beat?.tr || "cut";
    if (tr === "cut" || localTime > 0.35) return;

    const p = clamp01(localTime / 0.35);
    const { width: W, height: H } = this;

    ctx.save();
    if (tr === "fade") {
      ctx.globalAlpha = 1 - p;
      ctx.fillStyle = palette.bgTop;
      ctx.fillRect(0, 0, W, H);
    } else if (tr === "wipe") {
      ctx.fillStyle = palette.accent;
      ctx.globalAlpha = (1 - p) * 0.45;
      ctx.fillRect(W * p, 0, W * (1 - p), H);
    } else if (tr === "iris") {
      const maxR = Math.hypot(W, H) * 0.6;
      const curR = Math.max(12, maxR * p);
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(W * 0.5, H * 0.52, curR, 0, Math.PI * 2, true);
      ctx.fillStyle = palette.bgBottom;
      ctx.globalAlpha = 0.75 * (1 - p);
      ctx.fill();
    }
    ctx.restore();
  }

  renderBeat(ctx, beat, beatIndex = 0, timeSec = 0) {
    if (!ctx || !beat) return;
    const { width: W, height: H } = this;
    const palette = PALETTES[beat.bg] || PALETTES.cream;
    const localTime = Math.max(0, timeSec - Number(beat.t || 0));
    const cam = this.computeCamera(beat, localTime, timeSec);
    const u = this.getUnitScale();

    ctx.save();
    ctx.filter = "none";

    this.drawBackdrop(ctx, palette, timeSec);

    ctx.save();
    ctx.translate(W * 0.5 + cam.panX, H * 0.55 + cam.panY);
    ctx.scale(cam.scale, cam.scale);
    ctx.translate(-W * 0.5, -H * 0.55);

    this.drawGround(
      ctx,
      palette,
      timeSec,
      beat.pose === "active_walk" || beat.pose === "war_charge"
    );

    const poseId = POSES[beat.pose] ? beat.pose : "active_walk";
    const charX = W * 0.5;
    const charY = H * 0.74;
    const charScale = Math.max(0.85, u * 1.45);

    this.characterRig.render(ctx, {
      x: charX,
      y: charY,
      scale: charScale,
      poseId,
      archetype: beat.archetype || "salah_al_din",
      dressId: beat.dress || "thobe",
      time: timeSec + beatIndex * 0.7,
      isDark: palette.dark
    });

    ctx.restore();

    this.drawVignette(ctx, palette);
    this.drawTransition(ctx, beat, localTime, palette);

    ctx.restore();
  }
}
