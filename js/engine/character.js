import { POSES } from "../data/poses.js";

export class CharacterRig {
  constructor() {
    this.primaryColor = "#1B1511";
    this.accentColor = "#D97724";
    this.softColor = "#6E6259";
  }

  drawLimb(ctx, x1, y1, x2, y2, width, color, cap = "round") {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = cap;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  drawProp(ctx, poseId, cx, cy, u, t, isDark) {
    const lineInk = isDark ? "#F1E6D8" : this.primaryColor;
    const accent = this.accentColor;

    ctx.save();
    ctx.lineWidth = Math.max(2.2, 3.2 * u);
    ctx.strokeStyle = lineInk;

    if (poseId === "frozen_time") {
      const rx = cx + 115 * u;
      const ry = cy - 175 * u;
      const r = 46 * u;
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? "rgba(241,230,216,0.08)" : "rgba(255,255,255,0.75)";
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx, ry - r * 0.62);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + r * 0.45, ry - r * 0.15);
      ctx.stroke();
    } else if (poseId === "awakening_light") {
      const sx = cx + 120 * u;
      const sy = cy - 210 * u;
      const pulse = 1 + Math.sin(t * 3) * 0.08;
      ctx.beginPath();
      ctx.arc(sx, sy, 28 * u * pulse, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();

      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4 + t * 0.25;
        const x1 = sx + Math.cos(ang) * 38 * u;
        const y1 = sy + Math.sin(ang) * 38 * u;
        const x2 = sx + Math.cos(ang) * 56 * u;
        const y2 = sy + Math.sin(ang) * 56 * u;
        this.drawLimb(ctx, x1, y1, x2, y2, 2.5 * u, accent);
      }
    } else if (poseId === "message_note") {
      const mx = cx + 82 * u;
      const my = cy - 95 * u + Math.sin(t * 2.5) * 4 * u;
      const w = 52 * u;
      const h = 34 * u;
      ctx.fillStyle = isDark ? "#243044" : "#FFFDF9";
      ctx.fillRect(mx - w / 2, my - h / 2, w, h);
      ctx.strokeRect(mx - w / 2, my - h / 2, w, h);

      ctx.beginPath();
      ctx.moveTo(mx - w / 2, my - h / 2);
      ctx.lineTo(mx, my + 2 * u);
      ctx.lineTo(mx + w / 2, my - h / 2);
      ctx.stroke();
    } else if (poseId === "deep_question") {
      const qx = cx + 85 * u;
      const qy = cy - 190 * u + Math.sin(t * 2.2) * 5 * u;
      ctx.font = `700 ${Math.round(44 * u)}px "IBM Plex Sans Arabic", sans-serif`;
      ctx.fillStyle = accent;
      ctx.textAlign = "center";
      ctx.fillText("؟", qx, qy);
    } else if (poseId === "wake_surprise") {
      for (let r = 1; r <= 3; r++) {
        const rad = (20 + r * 14 + ((t * 24) % 16)) * u;
        ctx.beginPath();
        ctx.arc(cx + 75 * u, cy - 165 * u, rad, -0.6, 0.6);
        ctx.strokeStyle = accent;
        ctx.globalAlpha = Math.max(0.15, 0.85 - r * 0.22);
        ctx.stroke();
      }
    } else if (poseId === "active_walk") {
      for (let i = 0; i < 3; i++) {
        const lx = cx - (95 + i * 24) * u;
        const ly = cy - (75 + i * 32) * u;
        this.drawLimb(ctx, lx, ly, lx - 36 * u, ly, 2.2 * u, lineInk);
      }
    }

    ctx.restore();
  }

  render(ctx, options = {}) {
    const {
      x = 540,
      y = 1320,
      scale = 1,
      poseId = "active_walk",
      time = 0,
      isDark = false
    } = options;

    const poseDef = POSES[poseId] || POSES.active_walk || {};
    const u = Math.max(0.4, scale);
    const ink = isDark ? "#F1E6D8" : this.primaryColor;

    const stride = poseId === "active_walk" ? Math.sin(time * 7) : Math.sin(time * 2) * 0.25;
    const bob =
      poseId === "active_walk"
        ? Math.abs(Math.cos(time * 7)) * -10 * u
        : poseId === "wake_surprise"
        ? -Math.abs(Math.sin(time * 5)) * 12 * u
        : Math.sin(time * 2.2) * 4 * u;

    const hipX = x;
    const hipY = y - 95 * u + bob;
    const shoulderX = hipX + (poseDef.torsoLean || 0) * 18 * u;
    const shoulderY = hipY - 78 * u;
    const headX = shoulderX + (poseDef.headTilt || 0) * 16 * u;
    const headY = shoulderY - 38 * u;

    ctx.save();

    ctx.beginPath();
    ctx.ellipse(x, y + 6 * u, 54 * u, 11 * u, 0, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? "rgba(0,0,0,0.35)" : "rgba(27,21,17,0.14)";
    ctx.fill();

    const legSwing = poseId === "frozen_time" ? 0.12 : stride * 0.65;
    const leftFootX = hipX - Math.sin(legSwing) * 68 * u;
    const leftFootY = y;
    const rightFootX = hipX + Math.sin(legSwing) * 68 * u;
    const rightFootY = y;

    this.drawLimb(ctx, hipX, hipY, leftFootX, leftFootY, 9 * u, ink);
    this.drawLimb(ctx, hipX, hipY, rightFootX, rightFootY, 9 * u, ink);
    this.drawLimb(ctx, hipX, hipY, shoulderX, shoulderY, 12 * u, ink);

    let leftHandX = shoulderX - 28 * u;
    let leftHandY = shoulderY + 46 * u + Math.cos(time * 3) * 6 * u;
    let rightHandX = shoulderX + 34 * u;
    let rightHandY = shoulderY + 42 * u - Math.cos(time * 3) * 6 * u;

    if (poseId === "wake_surprise") {
      leftHandY = shoulderY - 24 * u;
      rightHandY = shoulderY - 28 * u;
    } else if (poseId === "deep_question") {
      rightHandX = headX + 18 * u;
      rightHandY = headY + 8 * u;
    } else if (poseId === "awakening_light") {
      rightHandX = shoulderX + 52 * u;
      rightHandY = shoulderY - 34 * u;
    } else if (poseId === "message_note") {
      rightHandX = shoulderX + 46 * u;
      rightHandY = shoulderY + 12 * u;
    }

    this.drawLimb(ctx, shoulderX, shoulderY, leftHandX, leftHandY, 7.5 * u, ink);
    this.drawLimb(ctx, shoulderX, shoulderY, rightHandX, rightHandY, 7.5 * u, ink);

    ctx.beginPath();
    ctx.arc(headX, headY, 24 * u, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? "#182232" : "#F7EFE4";
    ctx.fill();
    ctx.lineWidth = 3.5 * u;
    ctx.strokeStyle = ink;
    ctx.stroke();

    this.drawProp(ctx, poseId, x, y, u, time, isDark);

    ctx.restore();
  }
}
