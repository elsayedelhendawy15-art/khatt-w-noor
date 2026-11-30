import { CharacterRig } from "./character.js";
import { POSES } from "../data/poses.js";

const PALETTES = {
  cream: {
    bgTop: "#FBF5EA",
    bgBottom: "#EFE2CC",
    farLayer: "#E6D5B8",
    midLayer: "#D8C29E",
    ground: "#E3D2B6",
    ink: "#181310",
    accent: "#EE7B30",
    dark: false
  },
  peach: {
    bgTop: "#FFF2E6",
    bgBottom: "#F9D6B8",
    farLayer: "#F2C39B",
    midLayer: "#E7AE80",
    ground: "#EBC3A4",
    ink: "#1A1410",
    accent: "#EE7B30",
    dark: false
  },
  sand: {
    bgTop: "#F7EFE1",
    bgBottom: "#E6D4B6",
    farLayer: "#D9C19B",
    midLayer: "#C9AC7E",
    ground: "#D4BE9A",
    ink: "#1A1511",
    accent: "#D97724",
    dark: false
  },
  navy: {
    bgTop: "#132238",
    bgBottom: "#09111E",
    farLayer: "#182B47",
    midLayer: "#1E3557",
    ground: "#16263E",
    ink: "#F4ECE1",
    accent: "#EE7B30",
    dark: true
  },
  night: {
    bgTop: "#0D1118",
    bgBottom: "#05070B",
    farLayer: "#151C28",
    midLayer: "#1C2536",
    ground: "#111621",
    ink: "#F5EDE2",
    accent: "#F28C38",
    dark: true
  }
};

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeInOutCubic(x) {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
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
    const p = easeInOutCubic(localTime / dur);
    const camType = beat?.camera || "zoom_in";
    const u = this.getUnitScale();

    let scale = 1.0;
    let panX = 0;
    let panY = 0;

    if (camType === "zoom_in") {
      scale = 1.0 + 0.09 * p;
      panY = -12 * u * p;
    } else if (camType === "punch_in") {
      const k = easeOutCubic(clamp01(localTime / Math.min(0.85, dur * 0.42)));
      scale = 1.0 + 0.16 * k;
    } else if (camType === "pan_left") {
      scale = 1.06;
      panX = -64 * u * (p - 0.5);
    } else if (camType === "pan_right") {
      scale = 1.06;
      panX = 64 * u * (p - 0.5);
    } else if (camType === "dramatic_pull") {
      scale = 1.12 - 0.1 * p;
      panY = -16 * u * p;
    }

    const shakeAmp = Number(beat?.shake || 0);
    const decay = Math.max(0, 1 - localTime / Math.max(0.6, dur * 0.65));
    const shakeX = shakeAmp > 0 ? Math.sin(globalTime * 36) * shakeAmp * decay : 0;
    const shakeY = shakeAmp > 0 ? Math.cos(globalTime * 31) * shakeAmp * 0.65 * decay : 0;

    return {
      scale,
      panX: panX + shakeX,
      panY: panY + shakeY
    };
  }

  drawSunAndRays(ctx, palette, timeSec, cx, cy, radius) {
    const u = this.getUnitScale();
    ctx.save();

    // هالة ناعمة خلف الشمس
    const halo = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius * 3.2);
    halo.addColorStop(0, "rgba(238, 123, 48, 0.34)");
    halo.addColorStop(1, "rgba(238, 123, 48, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 3.2, 0, Math.PI * 2);
    ctx.fill();

    // أشعة خطية تدور ببطء
    const rayCount = 12;
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = Math.max(2, 2.6 * u);
    ctx.lineCap = "round";
    ctx.globalAlpha = 0.45;
    for (let i = 0; i < rayCount; i++) {
      const ang = (i * Math.PI * 2) / rayCount + timeSec * 0.18;
      const r1 = radius * 1.25;
      const r2 = radius * (1.65 + 0.12 * Math.sin(timeSec * 2.4 + i));
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
      ctx.stroke();
    }

    // قرص الشمس
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = palette.accent;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawEnvironmentLayer(ctx, beat, palette, timeSec, cam) {
    const { width: W, height: H } = this;
    const u = this.getUnitScale();
    const groundY = H * 0.74;
    const text = String(beat?.text || "");
    const isMoving = beat?.pose === "active_walk" || beat?.pose === "war_charge";
    const scroll = isMoving ? timeSec * 65 * u : Math.sin(timeSec * 0.7) * 10 * u;

    const envType = /مسجد|فجر|صلاة|صفوف|منبر/.test(text)
      ? "mosque"
      : /صحراء|رمال|قائد|جيش|معركة|نصر|سيف|درع/.test(text)
      ? "desert"
      : /مدينة|شارع|ساعة|الوقت|زمن|ناس/.test(text)
      ? "city"
      : palette.dark
      ? "night_sky"
      : "dawn";

    ctx.save();
    ctx.translate(cam.panX * 0.35, cam.panY * 0.25);

    if (envType === "mosque") {
      // قبة ومئذنة وأقواس معمارية واضحة في الخلفية
      const mx = W * 0.72;
      const baseY = groundY;
      ctx.fillStyle = palette.farLayer;
      ctx.strokeStyle = palette.ink;
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = Math.max(2, 2.5 * u);

      // مئذنة
      const mw = 26 * u;
      const mh = 210 * u;
      ctx.fillRect(mx + 68 * u, baseY - mh, mw, mh);
      ctx.strokeRect(mx + 68 * u, baseY - mh, mw, mh);

      ctx.beginPath();
      ctx.moveTo(mx + 64 * u, baseY - mh);
      ctx.lineTo(mx + 68 * u + mw * 0.5, baseY - mh - 46 * u);
      ctx.lineTo(mx + 72 * u + mw, baseY - mh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // قبة المسجد
      ctx.beginPath();
      ctx.arc(mx, baseY - 52 * u, 68 * u, Math.PI, 0);
      ctx.lineTo(mx + 68 * u, baseY);
      ctx.lineTo(mx - 68 * u, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // صف أقواس خلفية
      const archW = 92 * u;
      const offset = ((scroll * 0.5) % archW + archW) % archW;
      for (let x = -archW - offset; x < W + archW; x += archW) {
        ctx.beginPath();
        ctx.moveTo(x, baseY);
        ctx.lineTo(x, baseY - 68 * u);
        ctx.arc(x + archW * 0.5, baseY - 68 * u, archW * 0.32, Math.PI, 0);
        ctx.lineTo(x + archW * 0.82, baseY);
        ctx.strokeStyle = palette.ink;
        ctx.globalAlpha = 0.22;
        ctx.stroke();
      }
    } else if (envType === "desert") {
      // جبال وكثبان رملية بطبقات عمق
      const mShift = ((scroll * 0.35) % (360 * u) + 360 * u) % (360 * u);
      ctx.fillStyle = palette.farLayer;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(-400 * u, groundY);
      for (let x = -400 * u - mShift; x <= W + 400 * u; x += 180 * u) {
        ctx.lineTo(x + 90 * u, groundY - 145 * u);
        ctx.lineTo(x + 180 * u, groundY - 45 * u);
      }
      ctx.lineTo(W + 400 * u, groundY);
      ctx.closePath();
      ctx.fill();

      const dShift = ((scroll * 0.8) % (280 * u) + 280 * u) % (280 * u);
      ctx.fillStyle = palette.midLayer;
      ctx.beginPath();
      ctx.moveTo(-300 * u, groundY);
      for (let x = -300 * u - dShift; x <= W + 300 * u; x += 140 * u) {
        ctx.quadraticCurveTo(x + 70 * u, groundY - 58 * u, x + 140 * u, groundY - 12 * u);
      }
      ctx.lineTo(W + 300 * u, groundY);
      ctx.closePath();
      ctx.fill();
    } else if (envType === "city") {
      // أفق مباني وأبراج بخطوط نظيفة
      const bWidth = 96 * u;
      const bShift = ((scroll * 0.6) % bWidth + bWidth) % bWidth;
      const heights = [120, 185, 95, 220, 145, 170];
      ctx.strokeStyle = palette.ink;
      ctx.lineWidth = Math.max(1.8, 2.2 * u);

      let idx = 0;
      for (let x = -bWidth - bShift; x < W + bWidth; x += bWidth) {
        const bh = heights[idx % heights.length] * u;
        ctx.fillStyle = idx % 2 === 0 ? palette.farLayer : palette.midLayer;
        ctx.globalAlpha = 0.72;
        ctx.fillRect(x + 8 * u, groundY - bh, bWidth - 16 * u, bh);
        ctx.globalAlpha = 0.35;
        ctx.strokeRect(x + 8 * u, groundY - bh, bWidth - 16 * u, bh);
        idx++;
      }
    }

    // شمس وأشعة في مشاهد النور/الفجر أو الإشراقة
    if (
      beat?.pose === "awakening_light" ||
      beat?.pose === "victory_raise" ||
      envType === "mosque" ||
      envType === "dawn"
    ) {
      this.drawSunAndRays(ctx, palette, timeSec, W * 0.76, H * 0.24, 42 * u);
    }

    ctx.restore();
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
      for (let i = 0; i < 28; i++) {
        const sx = (((i * 197 + 73) % 100) / 100) * W;
        const sy = (((i * 311 + 41) % 62) / 100) * H;
        const twinkle = 0.22 + 0.58 * (0.5 + 0.5 * Math.sin(timeSec * 2.1 + i));
        ctx.globalAlpha = twinkle;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1.3, 2.3 * this.getUnitScale()), 0, Math.PI * 2);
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
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = Math.max(2, 3 * u);
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(W, groundY);
    ctx.stroke();

    const stepW = 96 * u;
    const offset = isWalking ? ((timeSec * 155 * u) % stepW + stepW) % stepW : 0;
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

  drawVignette(ctx, palette) {
    const { width: W, height: H } = this;
    const outerR = Math.max(W, H) * 0.74;
    const innerR = Math.min(W, H) * 0.3;
    const grad = ctx.createRadialGradient(W * 0.5, H * 0.5, innerR, W * 0.5, H * 0.5, outerR);
    grad.addColorStop(0, "rgba(0, 0, 0, 0)");
    grad.addColorStop(1, palette.dark ? "rgba(0, 0, 0, 0.38)" : "rgba(0, 0, 0, 0.2)");

    ctx.save();
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  drawTransition(ctx, beat, localTime, palette) {
    const tr = beat?.tr || "cut";
    if (tr === "cut" || localTime > 0.38) return;

    const p = easeOutCubic(clamp01(localTime / 0.38));
    const { width: W, height: H } = this;

    ctx.save();
    if (tr === "fade") {
      ctx.globalAlpha = 1 - p;
      ctx.fillStyle = palette.bgTop;
      ctx.fillRect(0, 0, W, H);
    } else if (tr === "wipe") {
      ctx.fillStyle = palette.accent;
      ctx.globalAlpha = (1 - p) * 0.5;
      ctx.fillRect(W * p, 0, W * (1 - p), H);
    } else if (tr === "iris") {
      const maxR = Math.hypot(W, H) * 0.62;
      const curR = Math.max(14, maxR * p);
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(W * 0.5, H * 0.54, curR, 0, Math.PI * 2, true);
      ctx.fillStyle = palette.bgBottom;
      ctx.globalAlpha = 0.78 * (1 - p);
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
    this.drawEnvironmentLayer(ctx, beat, palette, timeSec, cam);

    ctx.save();
    ctx.translate(W * 0.5 + cam.panX, H * 0.55 + cam.panY);
    ctx.scale(cam.scale, cam.scale);
    ctx.translate(-W * 0.5, -H * 0.55);

    const isMoving = beat.pose === "active_walk" || beat.pose === "war_charge";
    this.drawGround(ctx, palette, timeSec, isMoving);

    const poseId = POSES[beat.pose] ? beat.pose : "active_walk";
    const charX = W * 0.5;
    const charY = H * 0.74;
    const charScale = Math.max(0.85, u * 1.45);

    // رسم شخصيات مساندة/صفوف في مشاهد القيادة والحشد والتساؤل والجموع
    const showEnsemble =
      beat.pose === "commander_rally" ||
      beat.pose === "war_charge" ||
      beat.pose === "shield_guard" ||
      beat.pose === "deep_question" ||
      /صفوف|ناس|جيش|كتيبة|معركة/.test(String(beat.text || ""));

    if (showEnsemble) {
      const companions = [
        {
          x: charX - 155 * u,
          y: charY + 12 * u,
          scale: charScale * 0.78,
          poseId: beat.pose === "deep_question" ? "deep_question" : "sentinel_stand",
          archetype: "armored_knight",
          dressId: beat.dress === "hoodie" ? "shirt" : "armor",
          time: timeSec + beatIndex * 0.7 + 0.35,
          isDark: palette.dark
        },
        {
          x: charX + 160 * u,
          y: charY + 14 * u,
          scale: charScale * 0.76,
          poseId: beat.pose === "war_charge" ? "war_charge" : "active_walk",
          archetype: "ibn_battuta",
          dressId: beat.dress === "armor" ? "thobe" : "shirt",
          time: timeSec + beatIndex * 0.7 + 0.7,
          isDark: palette.dark
        }
      ];

      companions.forEach((comp) => {
        this.characterRig.render(ctx, comp);
      });
    }

    // الشخصية الرئيسية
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
