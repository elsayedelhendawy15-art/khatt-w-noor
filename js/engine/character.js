import { POSES } from "../data/poses.js";

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function lerp(a, b, t) {
  return a + (b - a) * clamp01(t);
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export class CharacterRig {
  constructor() {
    this.primaryColor = "#1B1511";
    this.accentColor = "#D97724";
    this.softColor = "#6E6259";
    this.prevPoseId = null;
    this.poseBlend = 1;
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

  drawGarment(ctx, dressId, hipX, hipY, shoulderX, shoulderY, u, isDark) {
    const ink = isDark ? "#F1E6D8" : this.primaryColor;
    const accent = this.accentColor;

    ctx.save();
    ctx.lineWidth = Math.max(2.2, 2.8 * u);
    ctx.strokeStyle = ink;

    if (dressId === "thobe") {
      // ثوب طويل وقور من الكتف إلى قرب الكاحل مع ياقة بسيطة
      const hemY = hipY + 76 * u;
      ctx.beginPath();
      ctx.moveTo(shoulderX - 16 * u, shoulderY + 6 * u);
      ctx.lineTo(shoulderX + 16 * u, shoulderY + 6 * u);
      ctx.lineTo(hipX + 24 * u, hemY);
      ctx.lineTo(hipX - 24 * u, hemY);
      ctx.closePath();
      ctx.fillStyle = isDark ? "rgba(241, 230, 216, 0.14)" : "rgba(255, 253, 249, 0.85)";
      ctx.fill();
      ctx.stroke();

      // خط أمامي خفيف للثوب
      this.drawLimb(
        ctx,
        (shoulderX + hipX) * 0.5,
        shoulderY + 8 * u,
        hipX,
        hemY - 6 * u,
        1.8 * u,
        accent
      );
    } else if (dressId === "abaya") {
      // عباءة انسيابية هادئة
      const hemY = hipY + 78 * u;
      ctx.beginPath();
      ctx.moveTo(shoulderX - 18 * u, shoulderY + 5 * u);
      ctx.lineTo(shoulderX + 18 * u, shoulderY + 5 * u);
      ctx.lineTo(hipX + 34 * u, hemY);
      ctx.lineTo(hipX - 34 * u, hemY);
      ctx.closePath();
      ctx.fillStyle = isDark ? "rgba(217, 119, 36, 0.18)" : "rgba(27, 21, 17, 0.08)";
      ctx.fill();
      ctx.stroke();
    } else if (dressId === "hoodie") {
      // هودي شبابي بقبعة خلف الرقبة وجيب أمامي
      const waistY = hipY + 14 * u;
      ctx.beginPath();
      ctx.moveTo(shoulderX - 18 * u, shoulderY + 4 * u);
      ctx.lineTo(shoulderX + 18 * u, shoulderY + 4 * u);
      ctx.lineTo(hipX + 20 * u, waistY);
      ctx.lineTo(hipX - 20 * u, waistY);
      ctx.closePath();
      ctx.fillStyle = isDark ? "rgba(242, 153, 56, 0.22)" : "rgba(217, 119, 36, 0.18)";
      ctx.fill();
      ctx.stroke();

      // القبعة الخلفية
      ctx.beginPath();
      ctx.arc(shoulderX - 6 * u, shoulderY - 6 * u, 13 * u, Math.PI * 0.7, Math.PI * 1.85);
      ctx.stroke();
    } else {
      // قميص عملي بياقة وأزرار خفيفة
      const waistY = hipY + 10 * u;
      ctx.beginPath();
      ctx.moveTo(shoulderX - 16 * u, shoulderY + 4 * u);
      ctx.lineTo(shoulderX + 16 * u, shoulderY + 4 * u);
      ctx.lineTo(hipX + 17 * u, waistY);
      ctx.lineTo(hipX - 17 * u, waistY);
      ctx.closePath();
      ctx.fillStyle = isDark ? "rgba(241, 230, 216, 0.1)" : "rgba(227, 210, 182, 0.45)";
      ctx.fill();
      ctx.stroke();
    }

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
      const ry = cy - 175 * u + Math.sin(t * 1.4) * 2.5 * u;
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
      const pulse = 1 + Math.sin(t * 2.6) * 0.06;
      ctx.beginPath();
      ctx.arc(sx, sy, 28 * u * pulse, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();

      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4 + t * 0.22;
        const x1 = sx + Math.cos(ang) * 38 * u;
        const y1 = sy + Math.sin(ang) * 38 * u;
        const x2 = sx + Math.cos(ang) * 56 * u;
        const y2 = sy + Math.sin(ang) * 56 * u;
        this.drawLimb(ctx, x1, y1, x2, y2, 2.5 * u, accent);
      }
    } else if (poseId === "message_note") {
      const mx = cx + 82 * u;
      const my = cy - 95 * u + Math.sin(t * 2.2) * 4 * u;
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
      const qy = cy - 190 * u + Math.sin(t * 2.0) * 5 * u;
      ctx.font = `700 ${Math.round(44 * u)}px "IBM Plex Sans Arabic", sans-serif`;
      ctx.fillStyle = accent;
      ctx.textAlign = "center";
      ctx.fillText("؟", qx, qy);
    } else if (poseId === "wake_surprise") {
      for (let r = 1; r <= 3; r++) {
        const rad = (20 + r * 14 + ((t * 20) % 16)) * u;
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
      dressId = "shirt",
      time = 0,
      isDark = false
    } = options;

    if (this.prevPoseId !== poseId) {
      this.prevPoseId = poseId;
      this.poseBlend = 0;
    } else {
      this.poseBlend = Math.min(1, this.poseBlend + 0.08);
    }

    const blend = smoothstep(0, 1, this.poseBlend);
    const poseDef = POSES[poseId] || POSES.active_walk || {};
    const u = Math.max(0.4, scale);
    const ink = isDark ? "#F1E6D8" : this.primaryColor;

    const walkCycle = time * 6.2;
    const breathCycle = time * 2.4;

    const stride =
      poseId === "active_walk"
        ? Math.sin(walkCycle)
        : Math.sin(breathCycle) * 0.16;

    const targetBob =
      poseId === "active_walk"
        ? -Math.abs(Math.cos(walkCycle)) * 11 * u
        : poseId === "wake_surprise"
        ? -Math.abs(Math.sin(time * 4.2)) * 10 * u
        : Math.sin(breathCycle) * 3.5 * u;

    const bob = lerp(0, targetBob, blend);

    const hipX = x;
    const hipY = y - 95 * u + bob;
    const targetLean = (poseDef.torsoLean || 0) * 18 * u + Math.sin(breathCycle) * 1.5 * u;
    const shoulderX = hipX + lerp(0, targetLean, blend);
    const shoulderY = hipY - 78 * u;

    const targetTilt = (poseDef.headTilt || 0) * 16 * u + Math.cos(breathCycle) * 2 * u;
    const headX = shoulderX + lerp(0, targetTilt, blend);
    const headY = shoulderY - 38 * u;

    ctx.save();

    // الظل الأرضي
    ctx.beginPath();
    ctx.ellipse(x, y + 6 * u, 54 * u, 11 * u, 0, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? "rgba(0,0,0,0.35)" : "rgba(27,21,17,0.14)";
    ctx.fill();

    // الرجلان بحركة مشي سلسة
    const legSwing =
      poseId === "frozen_time"
        ? 0.08
        : poseId === "active_walk"
        ? stride * 0.68
        : stride * 0.25;

    const leftFootX = hipX - Math.sin(legSwing) * 68 * u;
    const leftFootY =
      poseId === "active_walk"
        ? y - Math.max(0, Math.cos(walkCycle)) * 14 * u
        : y;
    const rightFootX = hipX + Math.sin(legSwing) * 68 * u;
    const rightFootY =
      poseId === "active_walk"
        ? y - Math.max(0, -Math.cos(walkCycle)) * 14 * u
        : y;

    this.drawLimb(ctx, hipX, hipY, leftFootX, leftFootY, 9 * u, ink);
    this.drawLimb(ctx, hipX, hipY, rightFootX, rightFootY, 9 * u, ink);

    // الجذع والملابس الذكية
    this.drawLimb(ctx, hipX, hipY, shoulderX, shoulderY, 12 * u, ink);
    this.drawGarment(ctx, dressId, hipX, hipY, shoulderX, shoulderY, u, isDark);

    // الذراعان مع حركة مقابلة لحركة الساقين في المشي
    const armSwing = poseId === "active_walk" ? -stride * 34 * u : Math.cos(breathCycle) * 5 * u;
    let leftHandX = shoulderX - 28 * u + armSwing * 0.5;
    let leftHandY = shoulderY + 46 * u + armSwing;
    let rightHandX = shoulderX + 34 * u - armSwing * 0.5;
    let rightHandY = shoulderY + 42 * u - armSwing;

    if (poseId === "wake_surprise") {
      leftHandY = lerp(leftHandY, shoulderY - 24 * u, blend);
      rightHandY = lerp(rightHandY, shoulderY - 28 * u, blend);
    } else if (poseId === "deep_question") {
      rightHandX = lerp(rightHandX, headX + 18 * u, blend);
      rightHandY = lerp(rightHandY, headY + 8 * u, blend);
    } else if (poseId === "awakening_light") {
      rightHandX = lerp(rightHandX, shoulderX + 52 * u, blend);
      rightHandY = lerp(rightHandY, shoulderY - 34 * u, blend);
    } else if (poseId === "message_note") {
      rightHandX = lerp(rightHandX, shoulderX + 46 * u, blend);
      rightHandY = lerp(rightHandY, shoulderY + 12 * u, blend);
    }

    this.drawLimb(ctx, shoulderX, shoulderY, leftHandX, leftHandY, 7.5 * u, ink);
    this.drawLimb(ctx, shoulderX, shoulderY, rightHandX, rightHandY, 7.5 * u, ink);

    // الرأس
    ctx.beginPath();
    ctx.arc(headX, headY, 24 * u, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? "#182232" : "#F7EFE4";
    ctx.fill();
    ctx.lineWidth = 3.5 * u;
    ctx.strokeStyle = ink;
    ctx.stroke();

    // الأداة المصاحبة للوضعية
    this.drawProp(ctx, poseId, x, y, u, time, isDark);

    ctx.restore();
  }
}
