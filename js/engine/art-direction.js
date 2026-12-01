const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const ART_PALETTES = {
  cream: {
    name: "cream",
    dark: false,
    skyTop: "#F6EBD6",
    skyBot: "#E8CFA8",
    wallUpper: "#F5E9D3",
    wallLower: "#E8D3B4",
    wallShade: "#D7BEA0",
    trim: "#6F4E37",
    floorTop: "#BA8E62",
    floorBot: "#8E6542",
    ink: "#1B1511",
    inkMuted: "rgba(27, 21, 17, 0.35)",
    skin: "#E6BC98",
    skinShade: "#CFA07A",
    accent: "#EE7B30",
    accentSoft: "#F6A35F",
    shadow: "rgba(27, 21, 17, 0.22)",
    rimLight: "rgba(255, 248, 225, 0.55)"
  },
  peach: {
    name: "peach",
    dark: false,
    skyTop: "#FCE0C2",
    skyBot: "#F2B582",
    wallUpper: "#F8E1C6",
    wallLower: "#EBC8A4",
    wallShade: "#D8AD83",
    trim: "#734B36",
    floorTop: "#B38057",
    floorBot: "#855A39",
    ink: "#1B1511",
    inkMuted: "rgba(27, 21, 17, 0.35)",
    skin: "#E8BE9A",
    skinShade: "#CE9D75",
    accent: "#EE7B30",
    accentSoft: "#FDBA74",
    shadow: "rgba(42, 23, 12, 0.24)",
    rimLight: "rgba(255, 237, 213, 0.6)"
  },
  sand: {
    name: "sand",
    dark: false,
    skyTop: "#EFE0C1",
    skyBot: "#D9B987",
    wallUpper: "#ECD7B3",
    wallLower: "#DEC297",
    wallShade: "#C6A87B",
    trim: "#684932",
    floorTop: "#C69D6B",
    floorBot: "#9C7346",
    ink: "#1B1511",
    inkMuted: "rgba(27, 21, 17, 0.32)",
    skin: "#E2B590",
    skinShade: "#C7956D",
    accent: "#EA580C",
    accentSoft: "#FB923C",
    shadow: "rgba(27, 21, 17, 0.22)",
    rimLight: "rgba(254, 243, 199, 0.5)"
  },
  navy: {
    name: "navy",
    dark: true,
    skyTop: "#152338",
    skyBot: "#243B55",
    wallUpper: "#1D2C45",
    wallLower: "#152236",
    wallShade: "#0F1929",
    trim: "#334155",
    floorTop: "#2B3A4E",
    floorBot: "#172130",
    ink: "#F1E6D8",
    inkMuted: "rgba(241, 230, 216, 0.28)",
    skin: "#DDAFA0",
    skinShade: "#BC8C7B",
    accent: "#F59E0B",
    accentSoft: "#FBBF24",
    shadow: "rgba(5, 10, 20, 0.42)",
    rimLight: "rgba(186, 230, 253, 0.35)"
  },
  night: {
    name: "night",
    dark: true,
    skyTop: "#0B1120",
    skyBot: "#17243D",
    wallUpper: "#141D30",
    wallLower: "#0E1626",
    wallShade: "#090E1A",
    trim: "#1E293B",
    floorTop: "#1F293D",
    floorBot: "#101726",
    ink: "#F1E6D8",
    inkMuted: "rgba(241, 230, 216, 0.25)",
    skin: "#D6A891",
    skinShade: "#B3846E",
    accent: "#F59E0B",
    accentSoft: "#FDE047",
    shadow: "rgba(2, 6, 15, 0.5)",
    rimLight: "rgba(147, 197, 253, 0.32)"
  }
};

export function resolveArtPalette(bg = "cream", lightingMood = "golden_dawn") {
  const base = ART_PALETTES[bg] || ART_PALETTES.cream;
  return {
    ...base,
    lightingMood,
    isWarm: lightingMood === "golden_dawn" || lightingMood === "warm_torch",
    isDramatic: lightingMood === "dramatic_contrast" || lightingMood === "low_key"
  };
}

export function getStrokeMetrics(u = 1) {
  return {
    ink: Math.max(1.8, 2.5 * u),
    bold: Math.max(2.4, 3.4 * u),
    detail: Math.max(1.1, 1.5 * u),
    subtle: Math.max(0.8, 1.1 * u)
  };
}

/**
 * Draws a crisp, rounded, ink-outlined rectangle matching the unified 2D art direction.
 */
export function drawInkRect(ctx, x, y, w, h, fill, stroke, lw = 2.4, radius = 0, shadeFill = null) {
  ctx.save();
  ctx.beginPath();
  if (radius > 0 && ctx.roundRect) {
    ctx.roundRect(x, y, w, h, radius);
  } else {
    ctx.rect(x, y, w, h);
  }
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (shadeFill) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = shadeFill;
    ctx.fillRect(x + w * 0.68, y, w * 0.34, h);
    ctx.restore();
  }
  if (stroke && lw > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Cel-shaded custom shape helper: base fill + right-edge shadow band + clean ink stroke.
 */
export function drawCelPath(ctx, buildPath, options = {}) {
  const {
    fill = "#94A3B8",
    shade = null,
    highlight = null,
    stroke = "#1B1511",
    lineWidth = 2.4,
    bounds = null
  } = options;

  ctx.save();
  ctx.beginPath();
  buildPath(ctx);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if ((shade || highlight) && bounds) {
    ctx.save();
    ctx.clip();
    if (shade) {
      ctx.fillStyle = shade;
      ctx.fillRect(bounds.x + bounds.w * 0.64, bounds.y, bounds.w * 0.38, bounds.h + 2);
    }
    if (highlight) {
      ctx.fillStyle = highlight;
      ctx.fillRect(bounds.x, bounds.y, bounds.w * 0.22, bounds.h + 2);
    }
    ctx.restore();
  }
  if (stroke && lineWidth > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGroundedShadow(ctx, cx, cy, rx, ry, alpha = 0.24) {
  ctx.save();
  ctx.fillStyle = `rgba(15, 20, 32, ${clamp(alpha, 0.05, 0.65)})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(4, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCinematicVignette(ctx, w, h, palette, u = 1) {
  ctx.save();
  const cx = w * 0.5;
  const cy = h * 0.48;
  const outerR = Math.hypot(w, h) * 0.64;
  const grad = ctx.createRadialGradient(cx, cy, outerR * 0.42, cx, cy, outerR);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, palette.dark ? "rgba(2, 6, 16, 0.44)" : "rgba(27, 21, 17, 0.16)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle top/bottom cinema framing edge
  if (palette.isDramatic) {
    const barH = Math.round(14 * u);
    ctx.fillStyle = "rgba(10, 14, 24, 0.28)";
    ctx.fillRect(0, 0, w, barH);
    ctx.fillRect(0, h - barH, w, barH);
  }
  ctx.restore();
}
