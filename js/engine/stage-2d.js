import { buildSceneGraphForScene } from "../core/scene-graph.js";
import { evaluateSceneGraphAtTime } from "./object-animator.js";
import {
  resolveArtPalette,
  getStrokeMetrics,
  drawInkRect,
  drawCelPath,
  drawGroundedShadow,
  drawCinematicVignette
} from "./art-direction.js";
import { computeCinematicComposition } from "./composition-engine.js";
import { drawArticulatedCharacter2D } from "./character-2d-rig.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / Math.max(0.0001, b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export class Stage2D {
  constructor(sfx = null) {
    this.mode = "2d"; // "2d" | "2.5d"
    this.sfx = sfx;
    this.wipeProgress = 0;
    this.wipeDirection = 1;
    this.wipeColor = "#F6EBD6";
    this.wipeType = "wipe";
    this.lastBeatId = null;
    this.lastTimeSec = null;
    this.liveFrameState = {
      renderMode: this.mode,
      sceneGraph: null,
      evaluatedState: null,
      spatialPlan: null,
      compositionDebug: null,
      progress: 0
    };
  }

  setRenderMode(mode = "2d") {
    this.mode = mode === "2.5d" ? "2.5d" : "2d";
  }

  getLiveFrameState() {
    return this.liveFrameState;
  }

  _drawEnvironmentBackdrop(ctx, sceneGraph, beat, w, h, comp, palette, timeSec) {
    const is25D = this.mode === "2.5d";
    const u = comp.u;
    const horizonY = comp.horizonY;
    const parallaxX = comp.panX * (is25D ? 0.55 : 0.25);
    const isNight = sceneGraph.timeOfDay === "night";
    const isDawn = sceneGraph.timeOfDay === "dawn";
    const envType = sceneGraph.environmentId || beat.locationType || "desert";
    const strokes = getStrokeMetrics(u);

    // Base atmospheric gradient
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, palette.skyTop);
    grad.addColorStop(1, palette.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // === 1. INTERIOR ARCHITECTURAL WORLDS ===
    if (sceneGraph.isInterior) {
      if (envType === "tent_interior") {
        this._drawTentInterior(ctx, w, h, horizonY, u, strokes, palette, parallaxX, timeSec);
        return;
      }
      if (envType === "throne_hall" || envType === "hidden_city" || envType === "mosque") {
        this._drawMonumentalHall(ctx, envType, w, h, horizonY, u, strokes, palette, parallaxX, timeSec);
        return;
      }
      this._drawInhabitedRoom(ctx, sceneGraph, w, h, horizonY, u, strokes, palette, parallaxX, is25D, isNight, timeSec);
      return;
    }

    // === 2. EXTERIOR WORLDS ===
    // Sky celestial bodies & twinkling night stars
    if (isNight) {
      ctx.save();
      for (let i = 0; i < 42; i++) {
        const sx = ((Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1 + 1) % 1 * w;
        const sy = (((Math.sin(i * 73.7 + 19.3) * 23451.12) % 1 + 1) % 1) * horizonY * 0.72;
        const tw = 0.35 + 0.55 * Math.sin(timeSec * 2.2 + i);
        ctx.fillStyle = `rgba(241, 230, 216, ${clamp(tw, 0.15, 0.9)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (1.1 + (i % 3) * 0.65) * u, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#FEF08A";
      ctx.beginPath();
      ctx.arc(w * 0.8 + parallaxX * 0.08, horizonY * 0.24, 30 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (isDawn || sceneGraph.weather === "clear") {
      ctx.save();
      const sunX = w * 0.79 + parallaxX * 0.1;
      const sunY = horizonY * 0.25;
      const glow = ctx.createRadialGradient(sunX, sunY, 12 * u, sunX, sunY, 115 * u);
      glow.addColorStop(0, "rgba(251, 191, 36, 0.92)");
      glow.addColorStop(0.45, "rgba(245, 158, 11, 0.35)");
      glow.addColorStop(1, "rgba(245, 158, 11, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 115 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Moving atmospheric clouds
    if (sceneGraph.weather === "rain" || sceneGraph.weather === "wind" || sceneGraph.nodes?.some((n) => n.id === "cloud")) {
      const cloudColor = sceneGraph.weather === "rain"
        ? (isNight ? "#1E293B" : "#475569")
        : "rgba(255,255,255,0.72)";
      for (let i = 0; i < 4; i++) {
        const cx = ((w * (0.18 + i * 0.27) + timeSec * (10 + i * 2.5) + parallaxX * 0.18) % (w + 220)) - 110;
        const cy = horizonY * (0.15 + (i % 2) * 0.11);
        ctx.save();
        ctx.fillStyle = cloudColor;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 74 * u, 25 * u, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - 36 * u, cy + 8 * u, 46 * u, 18 * u, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 38 * u, cy + 8 * u, 44 * u, 18 * u, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    if (
      envType === "street" ||
      envType === "city" ||
      sceneGraph.nodes?.some((n) => n.id === "street" || n.id === "car")
    ) {
      this._drawStreetExterior(ctx, sceneGraph, w, h, horizonY, u, strokes, palette, parallaxX, isNight, timeSec);
    } else if (envType === "battlefield" || envType === "camp_exterior") {
      this._drawCampOrBattlefield(ctx, envType, w, h, horizonY, u, strokes, palette, parallaxX, isNight, timeSec);
    } else if (envType === "mosque") {
      this._drawMonumentalHall(ctx, "mosque", w, h, horizonY, u, strokes, palette, parallaxX, timeSec);
    } else {
      this._drawDesertOrValley(ctx, envType, w, h, horizonY, u, strokes, palette, parallaxX, isNight, timeSec);
    }
  }

  _drawInhabitedRoom(ctx, sceneGraph, w, h, horizonY, u, strokes, palette, parallaxX, is25D, isNight, timeSec) {
    // Upper & lower wainscoting room walls
    ctx.fillStyle = palette.wallUpper;
    ctx.fillRect(0, 0, w, horizonY * 0.68);
    ctx.fillStyle = palette.wallLower;
    ctx.fillRect(0, horizonY * 0.68, w, horizonY * 0.32);

    // Side perspective bevels
    const inset = is25D ? w * 0.085 : w * 0.045;
    ctx.fillStyle = palette.wallShade;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(inset + parallaxX * 0.25, h * 0.06);
    ctx.lineTo(inset + parallaxX * 0.25, horizonY);
    ctx.lineTo(0, horizonY + 42 * u);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(w - inset + parallaxX * 0.25, h * 0.06);
    ctx.lineTo(w - inset + parallaxX * 0.25, horizonY);
    ctx.lineTo(w, horizonY + 42 * u);
    ctx.closePath();
    ctx.fill();

    // Wainscoting chair-rail & crisp baseboard
    drawInkRect(ctx, 0, horizonY * 0.68 - 4 * u, w, 7 * u, palette.trim, palette.ink, strokes.detail);
    drawInkRect(ctx, 0, horizonY - 12 * u, w, 14 * u, palette.trim, palette.ink, strokes.ink);

    // Subtle framed wall art if not blocked by clock/window
    if (!sceneGraph.nodes?.some((n) => n.id === "mirror")) {
      const fx = w * 0.20 + parallaxX * 0.12;
      const fy = horizonY * 0.34;
      drawInkRect(ctx, fx - 38 * u, fy - 28 * u, 76 * u, 56 * u, palette.trim, palette.ink, strokes.ink, 3 * u);
      drawInkRect(ctx, fx - 31 * u, fy - 21 * u, 62 * u, 42 * u, "#E7D5BA", palette.ink, strokes.subtle, 2 * u);
      // Simple landscape hills inside frame
      ctx.fillStyle = "#B47A4B";
      ctx.beginPath();
      ctx.moveTo(fx - 31 * u, fy + 21 * u);
      ctx.lineTo(fx - 8 * u, fy - 3 * u);
      ctx.lineTo(fx + 14 * u, fy + 10 * u);
      ctx.lineTo(fx + 31 * u, fy - 5 * u);
      ctx.lineTo(fx + 31 * u, fy + 21 * u);
      ctx.closePath();
      ctx.fill();
    }

    // Warm Ceiling Pendant Light + Cone
    const lampX = w * 0.50 + parallaxX * 0.14;
    const lampY = horizonY * 0.13;
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = strokes.ink;
    ctx.beginPath();
    ctx.moveTo(lampX, 0);
    ctx.lineTo(lampX, lampY);
    ctx.stroke();

    ctx.fillStyle = isNight ? "#FBBF24" : "#F59E0B";
    ctx.beginPath();
    ctx.moveTo(lampX - 24 * u, lampY + 18 * u);
    ctx.lineTo(lampX + 24 * u, lampY + 18 * u);
    ctx.lineTo(lampX + 12 * u, lampY);
    ctx.lineTo(lampX - 12 * u, lampY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Soft warm light cone across room
    const cone = ctx.createRadialGradient(lampX, lampY + 18 * u, 10 * u, lampX, horizonY * 0.55, w * 0.45);
    cone.addColorStop(0, isNight ? "rgba(251, 191, 36, 0.24)" : "rgba(254, 240, 138, 0.22)");
    cone.addColorStop(1, "rgba(254, 240, 138, 0)");
    ctx.fillStyle = cone;
    ctx.fillRect(0, 0, w, horizonY);

    // Hardwood floor + perspective plank seams
    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    floorGrad.addColorStop(0, palette.floorTop);
    floorGrad.addColorStop(1, palette.floorBot);
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    ctx.save();
    ctx.strokeStyle = isNight ? "rgba(255,255,255,0.09)" : "rgba(27,21,17,0.18)";
    ctx.lineWidth = strokes.subtle;
    for (let i = 0; i <= 8; i++) {
      const topX = (w / 8) * i + parallaxX * 0.15;
      const botX = w * 0.5 + (topX - w * 0.5) * (is25D ? 1.58 : 1.24);
      ctx.beginPath();
      ctx.moveTo(topX, horizonY);
      ctx.lineTo(botX, h);
      ctx.stroke();
    }
    ctx.restore();

    // Cozy woven geometric area rug grounding center stage
    const rugCx = w * 0.48;
    const rugCy = horizonY + (h - horizonY) * 0.26;
    const rugW = w * 0.52;
    const rugH = (h - horizonY) * 0.34;
    ctx.save();
    ctx.fillStyle = isNight ? "#334155" : "#9F4A32";
    ctx.beginPath();
    ctx.moveTo(rugCx - rugW * 0.44, rugCy - rugH * 0.5);
    ctx.lineTo(rugCx + rugW * 0.44, rugCy - rugH * 0.5);
    ctx.lineTo(rugCx + rugW * 0.52, rugCy + rugH * 0.5);
    ctx.lineTo(rugCx - rugW * 0.52, rugCy + rugH * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = strokes.detail;
    ctx.stroke();

    // Inner rug border
    ctx.strokeStyle = "#F3E6CE";
    ctx.lineWidth = strokes.detail;
    ctx.beginPath();
    ctx.moveTo(rugCx - rugW * 0.38, rugCy - rugH * 0.36);
    ctx.lineTo(rugCx + rugW * 0.38, rugCy - rugH * 0.36);
    ctx.lineTo(rugCx + rugW * 0.45, rugCy + rugH * 0.36);
    ctx.lineTo(rugCx - rugW * 0.45, rugCy + rugH * 0.36);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  _drawTentInterior(ctx, w, h, horizonY, u, strokes, palette, parallaxX, timeSec) {
    // Draped woven Bedouin tent ceiling & walls
    ctx.fillStyle = palette.wallUpper;
    ctx.fillRect(0, 0, w, horizonY);

    const ridgeX = w * 0.5 + parallaxX * 0.15;
    const ridgeY = horizonY * 0.12;
    drawCelPath(
      ctx,
      (c) => {
        c.moveTo(0, horizonY * 0.25);
        c.quadraticCurveTo(w * 0.25, ridgeY * 1.6, ridgeX, ridgeY);
        c.quadraticCurveTo(w * 0.75, ridgeY * 1.6, w, horizonY * 0.25);
        c.lineTo(w, 0);
        c.lineTo(0, 0);
        c.closePath();
      },
      { fill: "#4C251C", shade: "#361811", stroke: palette.ink, lineWidth: strokes.ink }
    );

    // Traditional Sadu geometric tent wall tapestry stripes
    const stripeCols = ["#7F1D1D", "#D97706", "#292524"];
    for (let i = 0; i < 6; i++) {
      const sx = (w / 6) * i + parallaxX * 0.2;
      ctx.fillStyle = stripeCols[i % stripeCols.length];
      ctx.globalAlpha = 0.22;
      ctx.fillRect(sx, horizonY * 0.18, 22 * u, horizonY * 0.82);
    }
    ctx.globalAlpha = 1;

    // Central wooden ridge pole
    drawInkRect(ctx, ridgeX - 10 * u, ridgeY, 20 * u, horizonY - ridgeY, "#5C3A21", palette.ink, strokes.ink);

    // Warm swaying hanging brass lantern (inspired by js/engine.js)
    const lx = w * 0.68 + parallaxX * 0.18;
    const ly = horizonY * 0.26;
    const sway = Math.sin(timeSec * 1.8) * 4 * u;
    const lanternGlow = ctx.createRadialGradient(lx + sway, ly + 40 * u, 6 * u, lx + sway, ly + 40 * u, 175 * u);
    lanternGlow.addColorStop(0, "rgba(238, 123, 48, 0.58)");
    lanternGlow.addColorStop(0.5, "rgba(245, 158, 11, 0.22)");
    lanternGlow.addColorStop(1, "rgba(238, 123, 48, 0)");
    ctx.fillStyle = lanternGlow;
    ctx.beginPath();
    ctx.arc(lx + sway, ly + 40 * u, 175 * u, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = strokes.ink;
    ctx.beginPath();
    ctx.moveTo(lx, 0);
    ctx.lineTo(lx + sway, ly);
    ctx.stroke();
    drawInkRect(ctx, lx + sway - 14 * u, ly + 10 * u, 28 * u, 40 * u, "#EE7B30", palette.ink, strokes.ink, 6 * u);

    // Woven tent sand & rug floor
    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    floorGrad.addColorStop(0, palette.floorTop);
    floorGrad.addColorStop(1, palette.floorBot);
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    drawInkRect(ctx, w * 0.12, horizonY + 26 * u, w * 0.76, (h - horizonY) * 0.44, "#8C2D19", palette.ink, strokes.ink, 10 * u);
    drawInkRect(ctx, w * 0.16, horizonY + 42 * u, w * 0.68, (h - horizonY) * 0.30, "#D97706", palette.ink, strokes.detail, 6 * u);

    // Floor cushion
    drawInkRect(ctx, w * 0.15, horizonY - 12 * u, 88 * u, 28 * u, "#B91C1C", palette.ink, strokes.ink, 12 * u);
  }

  _drawMonumentalHall(ctx, envType, w, h, horizonY, u, strokes, palette, parallaxX, timeSec) {
    ctx.fillStyle = palette.wallUpper;
    ctx.fillRect(0, 0, w, horizonY);

    // Stone arcade arches (js/engine.js architectural motif elevated with cel shading)
    const archCount = 4;
    const archW = w / archCount;
    const archTop = horizonY * 0.24;
    for (let i = 0; i < archCount; i++) {
      const ax = i * archW + parallaxX * 0.22;
      drawInkRect(ctx, ax + 10 * u, archTop + 30 * u, archW - 20 * u, horizonY - archTop - 30 * u, palette.wallShade, palette.ink, strokes.ink, 4 * u);
      ctx.fillStyle = palette.skyBot;
      ctx.beginPath();
      ctx.arc(ax + archW * 0.5, archTop + 85 * u, archW * 0.32, Math.PI, 0);
      ctx.lineTo(ax + archW * 0.82, horizonY);
      ctx.lineTo(ax + archW * 0.18, horizonY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = palette.ink;
      ctx.lineWidth = strokes.ink;
      ctx.stroke();
    }

    if (envType === "mosque") {
      // Mosque dome & minaret silhouette visible beyond arcade
      const mx = w * 0.72 + parallaxX * 0.1;
      ctx.fillStyle = palette.accent;
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(mx, horizonY * 0.42, 58 * u, Math.PI, 0);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Torch sconces casting warm pools
    for (const tx of [w * 0.25, w * 0.75]) {
      const ty = horizonY * 0.48;
      const flicker = 1 + Math.sin(timeSec * 8 + tx) * 0.08;
      const tg = ctx.createRadialGradient(tx, ty, 4 * u, tx, ty, 95 * u * flicker);
      tg.addColorStop(0, "rgba(251, 146, 60, 0.55)");
      tg.addColorStop(1, "rgba(251, 146, 60, 0)");
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.arc(tx, ty, 95 * u * flicker, 0, Math.PI * 2);
      ctx.fill();
      drawInkRect(ctx, tx - 5 * u, ty, 10 * u, 28 * u, "#451A03", palette.ink, strokes.detail);
    }

    // Carved stone floor + royal carpet runner in throne hall
    ctx.fillStyle = palette.floorTop;
    ctx.fillRect(0, horizonY, w, h - horizonY);
    if (envType === "throne_hall") {
      drawInkRect(ctx, w * 0.34, horizonY, w * 0.32, h - horizonY, "#991B1B", palette.ink, strokes.ink);
    }
  }

  _drawStreetExterior(ctx, sceneGraph, w, h, horizonY, u, strokes, palette, parallaxX, isNight, timeSec) {
    const isRain = sceneGraph.weather === "rain";
    // Far skyline layer
    const farColor = isNight ? "#0F172A" : isRain ? "#475569" : "#94A3B8";
    const nearColor = isNight ? "#1E293B" : isRain ? "#334155" : "#64748B";
    const winLit = isNight || isRain ? "#FDE047" : "#E0F2FE";

    const farSpecs = [[0.02, 0.16, 0.36], [0.17, 0.18, 0.44], [0.34, 0.15, 0.31], [0.51, 0.19, 0.48], [0.71, 0.16, 0.38], [0.86, 0.16, 0.34]];
    for (const [bxN, bwN, bhN] of farSpecs) {
      drawInkRect(ctx, bxN * w + parallaxX * 0.2, horizonY - bhN * h, bwN * w, bhN * h, farColor, palette.ink, strokes.detail);
    }

    // Midground architectural facades with awnings & glowing windows
    const nearSpecs = [[0.0, 0.24, 0.33, "#5B4B49"], [0.26, 0.22, 0.29, "#475569"], [0.54, 0.22, 0.35, "#52525B"], [0.77, 0.24, 0.30, "#3F4E63"]];
    nearSpecs.forEach(([bxN, bwN, bhN, col], idx) => {
      const bx = bxN * w + parallaxX * 0.38;
      const bw = bwN * w;
      const bh = bhN * h;
      const by = horizonY - bh;
      drawInkRect(ctx, bx, by, bw, bh, isNight ? "#1E293B" : col, palette.ink, strokes.ink);
      // Windows grid
      for (let wy = by + 20 * u; wy < horizonY - 46 * u; wy += 32 * u) {
        for (let wx = bx + 16 * u; wx < bx + bw - 26 * u; wx += 26 * u) {
          const isLit = (idx + Math.round(wx + wy)) % 2 === 0;
          drawInkRect(ctx, wx, wy, 14 * u, 20 * u, isLit ? winLit : "rgba(15,23,42,0.5)", palette.ink, strokes.subtle, 2 * u);
        }
      }
      // Shop awning near sidewalk
      drawInkRect(ctx, bx + 8 * u, horizonY - 40 * u, bw - 16 * u, 14 * u, idx % 2 === 0 ? "#B45309" : "#1D4ED8", palette.ink, strokes.detail, 3 * u);
    });

    // Sidewalk & Curb
    const sidewalkH = h * 0.085;
    drawInkRect(ctx, 0, horizonY, w, sidewalkH, isRain ? "#475569" : "#94A3B8", palette.ink, strokes.ink);
    drawInkRect(ctx, 0, horizonY + sidewalkH - 7 * u, w, 7 * u, "#334155", palette.ink, strokes.detail);

    // Illuminated Streetlamps along sidewalk with warm halo reflections
    for (const lxN of [0.16, 0.84]) {
      const lx = lxN * w + parallaxX * 0.45;
      const ly = horizonY - 195 * u;
      drawInkRect(ctx, lx - 4 * u, ly, 8 * u, 195 * u, "#1E293B", palette.ink, strokes.detail);
      drawInkRect(ctx, lx - 14 * u, ly - 10 * u, 28 * u, 14 * u, "#FDE047", palette.ink, strokes.detail, 6 * u);

      const lg = ctx.createRadialGradient(lx, ly, 6 * u, lx, ly + 40 * u, 130 * u);
      lg.addColorStop(0, "rgba(253, 224, 71, 0.42)");
      lg.addColorStop(1, "rgba(253, 224, 71, 0)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly + 25 * u, 130 * u, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wet Asphalt Road
    const roadTop = horizonY + sidewalkH;
    const roadGrad = ctx.createLinearGradient(0, roadTop, 0, h);
    roadGrad.addColorStop(0, isRain ? "#1E293B" : "#334155");
    roadGrad.addColorStop(1, "#0B1120");
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, roadTop, w, h - roadTop);

    // Street lane dashes
    ctx.save();
    ctx.strokeStyle = "rgba(248, 250, 252, 0.85)";
    ctx.lineWidth = Math.max(2.5, 4 * u);
    ctx.setLineDash([32 * u, 24 * u]);
    ctx.beginPath();
    ctx.moveTo(0, roadTop + (h - roadTop) * 0.48);
    ctx.lineTo(w, roadTop + (h - roadTop) * 0.48);
    ctx.stroke();
    ctx.restore();

    // Wet puddles & specular light shimmer on road when raining
    if (isRain) {
      for (const [pxN, pyOff, rx] of [[0.24, 0.34, 48], [0.68, 0.65, 62], [0.46, 0.82, 42]]) {
        const px = pxN * w;
        const py = roadTop + (h - roadTop) * pyOff;
        ctx.save();
        ctx.fillStyle = "rgba(125, 211, 252, 0.22)";
        ctx.beginPath();
        ctx.ellipse(px, py, rx * u, 11 * u, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  _drawCampOrBattlefield(ctx, envType, w, h, horizonY, u, strokes, palette, parallaxX, isNight, timeSec) {
    // Distant ridge silhouette
    drawCelPath(
      ctx,
      (c) => {
        c.moveTo(0, horizonY);
        c.lineTo(w * 0.18, horizonY - 85 * u);
        c.lineTo(w * 0.42, horizonY - 40 * u);
        c.lineTo(w * 0.7, horizonY - 110 * u);
        c.lineTo(w, horizonY - 35 * u);
        c.lineTo(w, horizonY);
        c.closePath();
      },
      { fill: isNight ? "#1E293B" : "#B89368", stroke: palette.ink, lineWidth: strokes.detail }
    );

    // Background war tents + fluttering banners
    for (const [txN, tw] of [[0.18, 120], [0.82, 130]]) {
      const tx = txN * w + parallaxX * 0.35;
      drawCelPath(
        ctx,
        (c) => {
          c.moveTo(tx - tw * 0.5 * u, horizonY);
          c.lineTo(tx, horizonY - 78 * u);
          c.lineTo(tx + tw * 0.5 * u, horizonY);
          c.closePath();
        },
        { fill: "#D6C09C", shade: "#B99E76", stroke: palette.ink, lineWidth: strokes.ink, bounds: { x: tx - tw * 0.5 * u, y: horizonY - 80 * u, w: tw * u, h: 80 * u } }
      );
      // Fluttering pennant
      const flagY = horizonY - 102 * u;
      const flutter = Math.sin(timeSec * 6 + txN * 5) * 6 * u;
      ctx.strokeStyle = palette.ink;
      ctx.lineWidth = strokes.detail;
      ctx.beginPath();
      ctx.moveTo(tx, horizonY - 78 * u);
      ctx.lineTo(tx, flagY);
      ctx.stroke();
      ctx.fillStyle = envType === "battlefield" ? "#DC2626" : palette.accent;
      ctx.beginPath();
      ctx.moveTo(tx, flagY);
      ctx.lineTo(tx + 34 * u, flagY + 8 * u + flutter);
      ctx.lineTo(tx, flagY + 18 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = palette.floorTop;
    ctx.fillRect(0, horizonY, w, h - horizonY);
  }

  _drawDesertOrValley(ctx, envType, w, h, horizonY, u, strokes, palette, parallaxX, isNight, timeSec) {
    // Distant mountain / canyon cliffs for valley or mountain_pass
    if (envType === "valley" || envType === "mountain_pass") {
      drawCelPath(
        ctx,
        (c) => {
          c.moveTo(0, horizonY);
          c.lineTo(w * 0.14, horizonY - 140 * u);
          c.lineTo(w * 0.32, horizonY - 58 * u);
          c.lineTo(w * 0.52, horizonY - 165 * u);
          c.lineTo(w * 0.76, horizonY - 62 * u);
          c.lineTo(w * 0.92, horizonY - 132 * u);
          c.lineTo(w, horizonY - 40 * u);
          c.lineTo(w, horizonY);
          c.closePath();
        },
        { fill: isNight ? "#1E293B" : "#9C7B58", shade: isNight ? "#0F172A" : "#7D5E3F", stroke: palette.ink, lineWidth: strokes.ink, bounds: { x: 0, y: horizonY - 170 * u, w, h: 170 * u } }
      );
    }

    // Layered rolling sand dunes
    drawCelPath(
      ctx,
      (c) => {
        c.moveTo(0, horizonY);
        c.quadraticCurveTo(w * 0.28 + parallaxX * 0.25, horizonY - 78 * u, w * 0.56 + parallaxX * 0.25, horizonY - 20 * u);
        c.quadraticCurveTo(w * 0.82 + parallaxX * 0.25, horizonY - 84 * u, w, horizonY - 14 * u);
        c.lineTo(w, horizonY);
        c.closePath();
      },
      { fill: isNight ? "#243146" : "#D4AF7A", stroke: palette.ink, lineWidth: strokes.detail }
    );

    // Date palms swaying gently in desert breeze
    for (const [pxN, ph] of [[0.14, 175], [0.88, 155]]) {
      const px = pxN * w + parallaxX * 0.35;
      const sway = Math.sin(timeSec * 1.4 + pxN * 4) * 5 * u;
      const topX = px + 14 * u + sway;
      const topY = horizonY - ph * u;
      ctx.strokeStyle = isNight ? "#334155" : "#6D4C3D";
      ctx.lineWidth = 10 * u;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(px, horizonY);
      ctx.quadraticCurveTo(px + 4 * u, horizonY - ph * 0.55 * u, topX, topY);
      ctx.stroke();

      ctx.strokeStyle = isNight ? "#14532D" : "#3F6212";
      ctx.lineWidth = 4 * u;
      for (const [sg, lx, dy] of [[-1, 56, 28], [-1, 40, -6], [1, 56, 28], [1, 40, -6]]) {
        ctx.beginPath();
        ctx.moveTo(topX, topY);
        ctx.quadraticCurveTo(topX + sg * lx * 0.55 * u, topY - 26 * u, topX + sg * lx * u + sway * 0.6, topY + dy * u);
        ctx.stroke();
      }
    }

    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    floorGrad.addColorStop(0, palette.floorTop);
    floorGrad.addColorStop(1, palette.floorBot);
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);
  }

  _drawObject(ctx, obj, w, h, comp, palette, timeSec, envIsNight, isInterior) {
    const u = comp.u;
    const horizonY = comp.horizonY;
    const ink = palette.ink;
    const lw = getStrokeMetrics(u).ink;

    const x = obj.nx * w;
    // Ground floor furniture cleanly onto horizonY in both portrait & landscape!
    let y = obj.ny * h;
    if (obj.id === "bed") y = horizonY - 12 * u;
    else if (obj.id === "wardrobe") y = horizonY - 108 * u;
    else if (obj.id === "door") y = horizonY - 115 * u;
    else if (obj.id === "table") y = horizonY - 24 * u;
    else if (obj.id === "chair") y = horizonY - 38 * u;
    else if (obj.id === "sofa") y = horizonY - 26 * u;
    else if (obj.id === "car") y = horizonY + (h - horizonY) * 0.42;

    ctx.save();
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    switch (obj.id) {
      case "bed": {
        const bw = 235 * u;
        const bh = 88 * u;
        drawGroundedShadow(ctx, x, horizonY + 5 * u, bw * 0.52, 12 * u, 0.25);
        // Wooden headboard
        drawInkRect(ctx, x - bw * 0.5, y - bh * 0.92, 24 * u, bh * 1.12, "#6D4C3D", ink, lw, 5 * u, "#52372A");
        // Mattress & crisp sheet
        drawInkRect(ctx, x - bw * 0.45, y - bh * 0.42, bw * 0.92, bh * 0.52, "#FAF6F0", ink, lw, 7 * u);
        // Warm folded blanket
        drawInkRect(ctx, x - bw * 0.22, y - bh * 0.44, bw * 0.69, bh * 0.54, obj.blanketColor || "#C89B6E", ink, lw, 7 * u, "#A97B50");
        // Soft pillow
        drawInkRect(ctx, x - bw * 0.41, y - bh * 0.62, 52 * u, 26 * u, "#FFFDF9", ink, lw, 10 * u);
        // Bed frame rail
        drawInkRect(ctx, x - bw * 0.46, y + bh * 0.08, bw * 0.95, 16 * u, "#5C3A21", ink, lw, 3 * u);
        break;
      }

      case "wall_clock": {
        const r = 38 * u;
        // Drop shadow against wall
        drawGroundedShadow(ctx, x + 3 * u, y + 6 * u, r, r, 0.16);
        // Outer brass/wood bezel
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = "#5C3A21";
        ctx.fill();
        ctx.stroke();

        // Crisp ivory dial
        ctx.beginPath();
        ctx.arc(x, y, r * 0.84, 0, Math.PI * 2);
        ctx.fillStyle = "#FAF6F0";
        ctx.fill();
        ctx.strokeStyle = obj.stopped ? "#DC2626" : "#94A3B8";
        ctx.lineWidth = Math.max(1.4, 1.8 * u);
        ctx.stroke();

        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(ang) * r * 0.62, y + Math.sin(ang) * r * 0.62);
          ctx.lineTo(x + Math.cos(ang) * r * 0.78, y + Math.sin(ang) * r * 0.78);
          ctx.strokeStyle = "#1B1511";
          ctx.lineWidth = i % 3 === 0 ? 2.6 * u : 1.4 * u;
          ctx.stroke();
        }

        const hAng = obj.hourAngle ?? (7 / 12) * Math.PI * 2 - Math.PI / 2;
        const mAng = obj.minuteAngle ?? -Math.PI / 2;
        const sAng = obj.secondAngle ?? -Math.PI / 2;

        ctx.lineWidth = Math.max(2.6, 3.6 * u);
        ctx.strokeStyle = "#1B1511";
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(hAng) * r * 0.45, y + Math.sin(hAng) * r * 0.45);
        ctx.stroke();

        ctx.lineWidth = Math.max(1.8, 2.5 * u);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(mAng) * r * 0.67, y + Math.sin(mAng) * r * 0.67);
        ctx.stroke();

        ctx.strokeStyle = "#EE7B30";
        ctx.lineWidth = Math.max(1.3, 1.8 * u);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(sAng) * r * 0.72, y + Math.sin(sAng) * r * 0.72);
        ctx.stroke();

        ctx.fillStyle = "#1B1511";
        ctx.beginPath();
        ctx.arc(x, y, 3.5 * u, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case "wardrobe": {
        const ww = 140 * u;
        const wh = 225 * u;
        const openP = clamp(obj.openProgress || 0, 0, 1);

        drawGroundedShadow(ctx, x, horizonY + 5 * u, ww * 0.56, 12 * u, 0.26);

        // Top crown cornice
        drawInkRect(ctx, x - ww * 0.53, y - wh * 0.54, ww * 1.06, 12 * u, "#6D4C3D", ink, lw, 3 * u);
        // Cabinet inner cavity
        drawInkRect(ctx, x - ww * 0.5, y - wh * 0.5, ww, wh, "#3E2718", ink, lw, 4 * u);

        // Detailed clothes & shelf visible inside when doors open
        if (openP > 0.08) {
          ctx.strokeStyle = "#CBD5E1";
          ctx.lineWidth = 2.6 * u;
          ctx.beginPath();
          ctx.moveTo(x - ww * 0.42, y - wh * 0.28);
          ctx.lineTo(x + ww * 0.42, y - wh * 0.28);
          ctx.stroke();

          // Hanging jackets/shirts inside wardrobe
          drawInkRect(ctx, x - ww * 0.36, y - wh * 0.25, 24 * u, 58 * u, "#2563EB", ink, 1.6 * u, 4 * u);
          drawInkRect(ctx, x - ww * 0.08, y - wh * 0.25, 22 * u, 55 * u, "#D97706", ink, 1.6 * u, 4 * u);
          drawInkRect(ctx, x + ww * 0.16, y - wh * 0.25, 24 * u, 58 * u, "#64748B", ink, 1.6 * u, 4 * u);

          // Lower shelf & folded clothes
          drawInkRect(ctx, x - ww * 0.44, y + wh * 0.12, ww * 0.88, 8 * u, "#6D4C3D", ink, 1.5 * u);
          drawInkRect(ctx, x - ww * 0.34, y + wh * 0.02, 34 * u, 11 * u, "#E2E8F0", ink, 1.4 * u, 2 * u);
        }

        // Hinged wooden doors swinging outward
        const leafW = ww * 0.48 * (1 - openP * 0.74);
        drawInkRect(ctx, x - ww * 0.49 - openP * 16 * u, y - wh * 0.48, leafW, wh * 0.96, "#8B5E3C", ink, lw, 3 * u, "#734B2E");
        drawInkRect(ctx, x + ww * 0.49 + openP * 16 * u - leafW, y - wh * 0.48, leafW, wh * 0.96, "#7C5234", ink, lw, 3 * u, "#654127");

        // Brass handles
        ctx.fillStyle = "#FACC15";
        ctx.beginPath();
        ctx.arc(x - ww * 0.49 - openP * 16 * u + leafW - 7 * u, y, 4.5 * u, 0, Math.PI * 2);
        ctx.arc(x + ww * 0.49 + openP * 16 * u - leafW + 7 * u, y, 4.5 * u, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case "shirt_item": {
        if (obj.wornBy || obj.heldBy) break; // Rendered directly on character or inside hand!
        const sw = 38 * u;
        const sh = 46 * u;
        const fill = obj.color || "#2563EB";
        drawCelPath(
          ctx,
          (c) => {
            c.moveTo(x - sw * 0.3, y - sh * 0.5);
            c.lineTo(x + sw * 0.3, y - sh * 0.5);
            c.lineTo(x + sw * 0.65, y - sh * 0.15);
            c.lineTo(x + sw * 0.45, y - sh * 0.05);
            c.lineTo(x + sw * 0.36, y - sh * 0.18);
            c.lineTo(x + sw * 0.36, y + sh * 0.5);
            c.lineTo(x - sw * 0.36, y + sh * 0.5);
            c.lineTo(x - sw * 0.36, y - sh * 0.18);
            c.lineTo(x - sw * 0.45, y - sh * 0.05);
            c.lineTo(x - sw * 0.65, y - sh * 0.15);
            c.closePath();
          },
          { fill, stroke: ink, lineWidth: lw }
        );
        break;
      }

      case "window": {
        const ww = 128 * u;
        const wh = 132 * u;
        const openP = clamp(obj.openProgress || 0, 0, 1);

        const skyColor = envIsNight ? "#0F172A" : openP > 0.15 ? "#7DD3FC" : "#93C5FD";
        drawInkRect(ctx, x - ww * 0.5, y - wh * 0.5, ww, wh, skyColor, ink, lw, 4 * u);

        const paneW = ww * 0.48 * (1 - openP * 0.72);
        drawInkRect(ctx, x - ww * 0.48, y - wh * 0.48, paneW, wh * 0.96, "rgba(255,255,255,0.28)", ink, 1.8 * u);
        drawInkRect(ctx, x + ww * 0.48 - paneW, y - wh * 0.48, paneW, wh * 0.96, "rgba(255,255,255,0.28)", ink, 1.8 * u);
        drawInkRect(ctx, x - ww * 0.56, y + wh * 0.48, ww * 1.12, 12 * u, "#6D4C3D", ink, lw, 2 * u);

        if (obj.sunlightBeamAlpha > 0.05) {
          ctx.save();
          const beamGrad = ctx.createLinearGradient(x, y - wh * 0.3, x - w * 0.36, horizonY + 80 * u);
          beamGrad.addColorStop(0, `rgba(253, 224, 71, ${0.46 * obj.sunlightBeamAlpha})`);
          beamGrad.addColorStop(1, "rgba(253, 224, 71, 0)");
          ctx.fillStyle = beamGrad;
          ctx.beginPath();
          ctx.moveTo(x - ww * 0.44, y - wh * 0.44);
          ctx.lineTo(x + ww * 0.44, y - wh * 0.44);
          ctx.lineTo(x - w * 0.18, horizonY + 80 * u);
          ctx.lineTo(x - w * 0.46, horizonY + 80 * u);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = `rgba(255, 251, 235, ${0.78 * obj.sunlightBeamAlpha})`;
          for (let m = 0; m < 10; m++) {
            const mt = (timeSec * 0.3 + m * 0.17) % 1;
            const mx = x - ww * 0.1 - mt * w * 0.25 + Math.sin(timeSec * 2 + m) * 14 * u;
            const my = y + mt * h * 0.32;
            ctx.beginPath();
            ctx.arc(mx, my, (1.8 + (m % 2)) * u, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        break;
      }

      case "door": {
        const dw = 104 * u;
        const dh = 232 * u;
        const openP = clamp(obj.openProgress || 0, 0, 1);

        drawInkRect(ctx, x - dw * 0.5, y - dh * 0.5, dw, dh, "#1E293B", ink, lw, 3 * u);
        if (openP > 0.05) {
          drawInkRect(ctx, x - dw * 0.45, y - dh * 0.46, dw * 0.9, dh * 0.96, "#FDE68A", null, 0);
        }
        const leafW = dw * 0.94 * (1 - openP * 0.76);
        drawInkRect(ctx, x - dw * 0.47, y - dh * 0.48, leafW, dh * 0.97, "#6D4C3D", ink, lw, 2 * u, "#52372A");

        ctx.fillStyle = "#FACC15";
        ctx.beginPath();
        ctx.arc(x - dw * 0.47 + leafW - 11 * u, y + 6 * u, 5 * u, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case "table": {
        const tw = 148 * u;
        const th = 78 * u;
        drawGroundedShadow(ctx, x, horizonY + 4 * u, tw * 0.46, 10 * u, 0.22);
        drawInkRect(ctx, x - tw * 0.42, y - th * 0.35, 11 * u, th * 0.65, "#5C3A21", ink, lw);
        drawInkRect(ctx, x + tw * 0.34, y - th * 0.35, 11 * u, th * 0.65, "#5C3A21", ink, lw);
        drawInkRect(ctx, x - tw * 0.5, y - th * 0.48, tw, 15 * u, "#8B5E3C", ink, lw, 3 * u);
        break;
      }

      case "chair": {
        const cw = 64 * u;
        const ch = 105 * u;
        const ox = (obj.offsetX || 0) * w;
        drawInkRect(ctx, x - cw * 0.45 + ox, y - ch * 0.5, 10 * u, ch * 0.85, "#6D4C3D", ink, lw);
        drawInkRect(ctx, x - cw * 0.45 + ox, y, cw * 0.82, 11 * u, "#8B5E3C", ink, lw);
        drawInkRect(ctx, x + cw * 0.25 + ox, y + 10 * u, 9 * u, ch * 0.25, "#6D4C3D", ink, lw);
        break;
      }

      case "sofa": {
        const sw = 195 * u;
        const sh = 86 * u;
        drawGroundedShadow(ctx, x, horizonY + 4 * u, sw * 0.52, 11 * u, 0.22);
        drawInkRect(ctx, x - sw * 0.5, y - sh * 0.5, sw, sh * 0.65, obj.color || "#475569", ink, lw, 10 * u);
        drawInkRect(ctx, x - sw * 0.54, y - sh * 0.2, sw * 1.08, sh * 0.45, "#64748B", ink, lw, 8 * u);
        break;
      }

      case "lamp": {
        const ly = isInterior ? horizonY - 68 * u : y;
        drawInkRect(ctx, x - 3 * u, ly - 22 * u, 6 * u, 28 * u, "#475569", ink, 1.5 * u);
        drawInkRect(ctx, x - 14 * u, ly + 4 * u, 28 * u, 7 * u, "#334155", ink, 1.5 * u, 3 * u);
        ctx.fillStyle = obj.powerOn ? "#FBBF24" : "#94A3B8";
        ctx.beginPath();
        ctx.moveTo(x - 16 * u, ly - 20 * u);
        ctx.lineTo(x + 16 * u, ly - 20 * u);
        ctx.lineTo(x + 24 * u, ly - 42 * u);
        ctx.lineTo(x - 24 * u, ly - 42 * u);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case "wristwatch": {
        if (obj.wornBy) break;
        const wy = isInterior ? horizonY - 64 * u : y;
        drawInkRect(ctx, x - 4 * u, wy - 13 * u, 8 * u, 26 * u, "#334155", ink, 1.4 * u, 2 * u);
        ctx.beginPath();
        ctx.arc(x, wy, 8 * u, 0, Math.PI * 2);
        ctx.fillStyle = "#F8FAFC";
        ctx.fill();
        ctx.stroke();
        break;
      }

      case "phone": {
        if (obj.heldBy) break;
        const py = isInterior ? horizonY - 66 * u : y;
        const px = x + (obj.vibrateOffset || 0) * w;
        drawInkRect(ctx, px - 9 * u, py - 16 * u, 18 * u, 32 * u, "#0F172A", ink, 1.8 * u, 4 * u);
        if (obj.powerOn) {
          drawInkRect(ctx, px - 7 * u, py - 13 * u, 14 * u, 24 * u, "#38BDF8", null, 0, 2 * u);
        }
        break;
      }

      case "book": {
        const by = isInterior ? horizonY - 66 * u : y;
        drawInkRect(ctx, x - 20 * u, by - 9 * u, 40 * u, 14 * u, obj.color || "#991B1B", ink, 1.8 * u, 3 * u);
        drawInkRect(ctx, x - 17 * u, by - 6 * u, 34 * u, 7 * u, "#FEF3C7", ink, 1.2 * u);
        break;
      }

      case "cup": {
        const cy = isInterior ? horizonY - 66 * u : y;
        if (obj.broken) {
          ctx.fillStyle = "#F8FAFC";
          for (let s = 0; s < 4; s++) {
            ctx.beginPath();
            ctx.moveTo(x - 16 * u + s * 9 * u, cy + 6 * u);
            ctx.lineTo(x - 10 * u + s * 9 * u, cy - 2 * u);
            ctx.lineTo(x - 5 * u + s * 9 * u, cy + 7 * u);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        } else {
          drawInkRect(ctx, x - 9 * u, cy - 16 * u, 18 * u, 22 * u, "#FAF6F0", ink, 1.8 * u, 3 * u);
          ctx.beginPath();
          ctx.arc(x + 11 * u, cy - 6 * u, 5 * u, -Math.PI * 0.5, Math.PI * 0.5);
          ctx.stroke();
        }
        break;
      }

      case "car": {
        const cw = 235 * u;
        const ch = 84 * u;
        const bodyColor = obj.color && obj.color !== "#334155" ? obj.color : "#3B5978";
        drawGroundedShadow(ctx, x, y + ch * 0.46, cw * 0.48, 12 * u, 0.34);

        drawCelPath(
          ctx,
          (c) => {
            c.moveTo(x - cw * 0.48, y + ch * 0.25);
            c.lineTo(x - cw * 0.46, y - ch * 0.08);
            c.lineTo(x - cw * 0.25, y - ch * 0.48);
            c.lineTo(x + cw * 0.22, y - ch * 0.48);
            c.lineTo(x + cw * 0.44, y - ch * 0.08);
            c.lineTo(x + cw * 0.48, y + ch * 0.25);
            c.closePath();
          },
          { fill: bodyColor, shade: "rgba(15,23,42,0.22)", stroke: ink, lineWidth: lw, bounds: { x: x - cw * 0.48, y: y - ch * 0.48, w: cw, h: ch * 0.75 } }
        );

        ctx.fillStyle = "#BAE6FD";
        ctx.beginPath();
        ctx.moveTo(x - cw * 0.22, y - ch * 0.42);
        ctx.lineTo(x + cw * 0.18, y - ch * 0.42);
        ctx.lineTo(x + cw * 0.34, y - ch * 0.1);
        ctx.lineTo(x - cw * 0.36, y - ch * 0.1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (obj.headlights !== false) {
          ctx.save();
          const hg = ctx.createLinearGradient(x - cw * 0.46, y, x - cw * 1.15, y + 18 * u);
          hg.addColorStop(0, "rgba(254, 240, 138, 0.65)");
          hg.addColorStop(1, "rgba(254, 240, 138, 0)");
          ctx.fillStyle = hg;
          ctx.beginPath();
          ctx.moveTo(x - cw * 0.46, y - 4 * u);
          ctx.lineTo(x - cw * 1.15, y - 34 * u);
          ctx.lineTo(x - cw * 1.15, y + 48 * u);
          ctx.lineTo(x - cw * 0.46, y + 14 * u);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        const wAngle = obj.wheelAngle || 0;
        for (const wx of [x - cw * 0.28, x + cw * 0.28]) {
          const wy = y + ch * 0.28;
          ctx.beginPath();
          ctx.arc(wx, wy, 20 * u, 0, Math.PI * 2);
          ctx.fillStyle = "#1E293B";
          ctx.fill();
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(wx, wy, 9 * u, 0, Math.PI * 2);
          ctx.fillStyle = "#CBD5E1";
          ctx.fill();

          for (let sp = 0; sp < 4; sp++) {
            const a = wAngle + (sp * Math.PI) / 2;
            ctx.beginPath();
            ctx.moveTo(wx, wy);
            ctx.lineTo(wx + Math.cos(a) * 16 * u, wy + Math.sin(a) * 16 * u);
            ctx.stroke();
          }
        }
        break;
      }

      case "tree": {
        const ty = horizonY;
        const sway = (obj.swayAngle || 0) * 42 * u;
        drawGroundedShadow(ctx, x, ty + 4 * u, 34 * u, 9 * u, 0.22);
        drawInkRect(ctx, x - 9 * u, ty - 75 * u, 18 * u, 75 * u, "#6D4C3D", ink, lw);
        ctx.fillStyle = "#15803D";
        ctx.beginPath();
        ctx.arc(x + sway, ty - 104 * u, 46 * u, 0, Math.PI * 2);
        ctx.arc(x - 28 * u + sway * 0.8, ty - 84 * u, 34 * u, 0, Math.PI * 2);
        ctx.arc(x + 28 * u + sway * 0.8, ty - 84 * u, 34 * u, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case "fan": {
        ctx.beginPath();
        ctx.arc(x, y, 8 * u, 0, Math.PI * 2);
        ctx.fillStyle = "#94A3B8";
        ctx.fill();
        ctx.stroke();
        for (let b = 0; b < 3; b++) {
          const ang = (obj.rotorAngle || 0) + (b * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + Math.cos(ang) * 34 * u, y + Math.sin(ang) * 10 * u);
          ctx.lineWidth = 6 * u;
          ctx.stroke();
        }
        break;
      }

      case "rain":
      case "snow":
      case "sun":
      case "moon":
      case "cloud":
      case "street":
      case "house":
        // Rendered seamlessly by atmospheric/environment builders
        break;

      default: {
        const bw = (obj.visualSpec?.width || 48) * u;
        const bh = (obj.visualSpec?.height || 44) * u;
        drawInkRect(ctx, x - bw * 0.5, horizonY - bh, bw, bh, obj.color || "#64748B", ink, lw, 8 * u);
        ctx.fillStyle = "#F8FAFC";
        ctx.font = `600 ${Math.round(12 * u)}px "IBM Plex Sans Arabic", sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(String(obj.label || obj.id).slice(0, 12), x, horizonY - bh * 0.45);
        break;
      }
    }

    ctx.restore();
  }

  _drawAtmosphereAndWeather(ctx, sceneGraph, w, h, comp, palette, timeSec) {
    const u = comp.u;
    const horizonY = comp.horizonY;

    if (sceneGraph.weather === "rain") {
      ctx.save();
      ctx.strokeStyle = "rgba(186, 230, 253, 0.62)";
      ctx.lineWidth = Math.max(1.3, 1.9 * u);
      for (let i = 0; i < 80; i++) {
        const seedX = ((i * 73) % 100) / 100;
        const speed = 620 + (i % 5) * 95;
        const rx = ((seedX * w - timeSec * 125 + w * 2) % w);
        const ry = ((i * 37 + timeSec * speed) % (h + 60)) - 30;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 10 * u, ry + 28 * u);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(186, 230, 253, 0.52)";
      for (let p = 0; p < 10; p++) {
        const cycle = (timeSec * 1.5 + p * 0.31) % 1;
        const px = w * (0.08 + ((p * 19) % 84) / 100);
        const py = horizonY + (h - horizonY) * (0.14 + ((p * 13) % 72) / 100);
        ctx.beginPath();
        ctx.ellipse(px, py, (6 + cycle * 20) * u, (2 + cycle * 6) * u, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (sceneGraph.weather === "snow") {
      ctx.save();
      ctx.fillStyle = "rgba(248, 250, 252, 0.85)";
      for (let i = 0; i < 48; i++) {
        const sx = ((i * 53 + Math.sin(timeSec + i) * 28 + w) % w);
        const sy = ((i * 41 + timeSec * 90) % h);
        ctx.beginPath();
        ctx.arc(sx, sy, (2 + (i % 3)) * u, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Subtle floating ambient dust motes (matching js/engine.js particles_foreground)
    ctx.save();
    const moteColor = palette.dark ? "rgba(241, 230, 216, 0.38)" : "rgba(180, 140, 100, 0.28)";
    ctx.fillStyle = moteColor;
    for (let i = 0; i < 14; i++) {
      const mx = ((i * 89 + timeSec * (14 + (i % 4) * 5)) % (w + 40)) - 20;
      const my = ((i * 113 + Math.sin(timeSec * 1.1 + i) * 18) % h + h) % h;
      ctx.beginPath();
      ctx.arc(mx, my, (1.4 + (i % 3) * 0.8) * u, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderToCanvas2D(
    ctx,
    beat = {},
    timeSec = 0,
    cameraOffset = {},
    width = 1080,
    height = 1920,
    beatIndex = 0,
    isPlaying = false
  ) {
    if (!ctx || !Number.isFinite(timeSec)) return false;

    const duration = Math.max(0.5, Number(beat.d ?? beat.duration) || 3);
    const localTime = Math.max(0, timeSec - Number(beat.t || 0));
    const phase = clamp(localTime / duration, 0, 1);

    this.sfx?.onTimelineTick?.(beat, localTime, beatIndex, isPlaying);

    const dt =
      this.lastTimeSec === null
        ? 1 / 60
        : clamp(Math.abs(timeSec - this.lastTimeSec), 0.001, 0.1);
    this.lastTimeSec = timeSec;

    const transition = String(beat.tr || beat.transition || "cut").toLowerCase();
    if ((this.lastBeatId ?? null) !== (beat.id ?? beatIndex) && transition !== "cut") {
      this.wipeProgress = 1.0;
      this.wipeDirection = beatIndex % 2 === 0 ? 1 : -1;
      this.wipeType = transition;
    }
    this.wipeProgress = Math.max(0, this.wipeProgress - dt * 2.6);

    const sceneGraph =
      beat.sceneGraph ||
      buildSceneGraphForScene({
        scene: { ...beat, narrationText: beat.text || beat.narrationText },
        characters: []
      });

    const evalState = evaluateSceneGraphAtTime(sceneGraph, phase, timeSec);
    const palette = resolveArtPalette(beat.bg || "cream", beat.lightingMood || "golden_dawn");
    this.wipeColor = palette.wallUpper;

    const comp = computeCinematicComposition({
      width,
      height,
      beat,
      sceneGraph,
      evalState,
      phase,
      timeSec,
      cameraOffset
    });
    const u = comp.u;

    ctx.save();
    ctx.clearRect(0, 0, width, height);

    // Apply focus-aware camera framing
    ctx.translate(comp.focusX + comp.panX, comp.focusY + comp.panY);
    ctx.scale(comp.zoom, comp.zoom);
    ctx.translate(-comp.focusX, -comp.focusY);

    this._drawEnvironmentBackdrop(ctx, sceneGraph, beat, width, height, comp, palette, timeSec);

    // Depth-ordered drawing of physical Scene Graph objects
    const objects = Object.values(evalState.objects || {});
    const wallObjects = objects.filter((o) => ["wall", "wall_floor", "ceiling", "sky", "far_bg"].includes(o.layer));
    const furnitureObjects = objects.filter((o) => ["mid_bg", "midground", "ground"].includes(o.layer));
    const tabletopObjects = objects.filter((o) => ["tabletop", "inside_furniture"].includes(o.layer));
    const roadObjects = objects.filter((o) => o.layer === "foreground_road");

    const isNight = sceneGraph.timeOfDay === "night";

    for (const obj of wallObjects) {
      this._drawObject(ctx, obj, width, height, comp, palette, timeSec, isNight, sceneGraph.isInterior);
    }
    for (const obj of furnitureObjects) {
      this._drawObject(ctx, obj, width, height, comp, palette, timeSec, isNight, sceneGraph.isInterior);
    }
    for (const obj of tabletopObjects) {
      this._drawObject(ctx, obj, width, height, comp, palette, timeSec, isNight, sceneGraph.isInterior);
    }

    // Characters anchored cleanly onto ground / horizonY
    const charBoxes = [];
    for (const ch of Object.values(evalState.characters || {})) {
      const anchoredChar = {
        ...ch,
        ny: ch.ny ? clamp(ch.ny, comp.horizonY / height - 0.04, comp.horizonY / height + 0.05) : comp.horizonY / height
      };
      const box = drawArticulatedCharacter2D(
        ctx,
        anchoredChar,
        evalState.objects,
        width,
        height,
        u,
        comp.charScale,
        palette,
        timeSec,
        comp.horizonY
      );
      if (box) charBoxes.push({ id: ch.id, ...box });
    }

    for (const obj of roadObjects) {
      this._drawObject(ctx, obj, width, height, comp, palette, timeSec, isNight, sceneGraph.isInterior);
    }

    this._drawAtmosphereAndWeather(ctx, sceneGraph, width, height, comp, palette, timeSec);

    ctx.restore();

    // Cinema vignette outside zoom transform
    drawCinematicVignette(ctx, width, height, palette, u);

    // Subtle multi-step action indicator chip
    if (evalState.activeStep && (sceneGraph.interactionSteps?.length || 0) > 1) {
      ctx.save();
      const badgeW = Math.min(width * 0.72, 420 * u);
      const badgeX = (width - badgeW) * 0.5;
      const badgeY = 18 * u;
      drawInkRect(ctx, badgeX, badgeY, badgeW, 34 * u, "rgba(15, 23, 42, 0.76)", palette.accent, 1.8 * u, 9 * u);
      ctx.fillStyle = "#F8FAFC";
      ctx.font = `600 ${Math.round(13.5 * u)}px "IBM Plex Sans Arabic", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const label = `${evalState.activeStepIndex + 1}/${sceneGraph.interactionSteps.length}: ${evalState.activeStep.label}`.slice(0, 52);
      ctx.fillText(label, width * 0.5, badgeY + 17 * u);
      ctx.restore();
    }

    // Scene transitions (iris / wipe / fade matching reference js/engine.js)
    const fadeOpacity =
      transition === "fade" || transition === "dissolve"
        ? Math.min(smooth(0, 0.14, phase), 1 - smooth(0.86, 1, phase))
        : 1;
    if (fadeOpacity < 0.99) {
      ctx.save();
      ctx.fillStyle = `rgba(9, 15, 29, ${clamp(1 - fadeOpacity, 0, 0.92)})`;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    if (this.wipeProgress > 0.005) {
      const revealP = 1 - Math.pow(this.wipeProgress, 2.2);
      if (this.wipeType === "iris") {
        const cx = comp.focusX;
        const cy = comp.focusY;
        const maxR = Math.hypot(width, height);
        const curR = Math.max(8 * u, maxR * revealP);
        ctx.save();
        ctx.strokeStyle = palette.accent;
        ctx.lineWidth = 4 * u;
        ctx.beginPath();
        ctx.arc(cx, cy, curR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        const wipeW = width * (1 - revealP);
        const startX = this.wipeDirection > 0 ? width - wipeW : 0;
        ctx.save();
        ctx.fillStyle = this.wipeColor;
        ctx.fillRect(startX, 0, wipeW, height);
        ctx.fillStyle = palette.accent;
        ctx.fillRect(this.wipeDirection > 0 ? startX - 4 * u : wipeW, 0, 4 * u, height);
        ctx.restore();
      }
    }

    this.liveFrameState = {
      renderMode: this.mode,
      sceneGraph,
      evaluatedState: evalState,
      spatialPlan: beat.spatialPlan || null,
      compositionDebug: {
        environmentId: sceneGraph.environmentId,
        isInterior: sceneGraph.isInterior,
        horizonY: comp.horizonY,
        charScale: comp.charScale,
        zoom: comp.zoom,
        charBoxes,
        objectCount: objects.length
      },
      progress: phase
    };

    this.lastBeatId = beat.id ?? beatIndex;
    return true;
  }

  dispose() {
    this.liveFrameState = null;
  }
}

export default Stage2D;
