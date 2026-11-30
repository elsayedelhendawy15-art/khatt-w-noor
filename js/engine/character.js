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

function solveTwoBoneJoint(ax, ay, bx, by, len1, len2, bendDir = 1) {
  const dx = bx - ax;
  const dy = by - ay;
  const maxReach = Math.max(1, (len1 + len2) * 0.992);
  const minReach = Math.abs(len1 - len2) + 0.5;
  const dist = Math.max(minReach, Math.min(maxReach, Math.hypot(dx, dy)));
  const baseAngle = Math.atan2(dy, dx);

  const cosAngle = clamp01((len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist));
  const offsetAngle = Math.acos(cosAngle) * bendDir;
  const jointAngle = baseAngle + offsetAngle;

  return {
    jx: ax + Math.cos(jointAngle) * len1,
    jy: ay + Math.sin(jointAngle) * len1,
    ex: ax + Math.cos(baseAngle) * dist,
    ey: ay + Math.sin(baseAngle) * dist
  };
}

export class CharacterRig {
  constructor() {
    this.primaryColor = "#181310";
    this.accentColor = "#E07A22";
    this.softColor = "#6A5D52";
    this.prevPoseId = null;
    this.poseBlend = 1;
    this.smoothState = {
      bob: 0,
      lean: 0,
      headTilt: 0,
      lHandX: 0,
      lHandY: 0,
      rHandX: 0,
      rHandY: 0,
      lFootX: 0,
      lFootY: 0,
      rFootX: 0,
      rFootY: 0
    };
  }

  drawStrokeLine(ctx, x1, y1, x2, y2, width, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  drawArticulatedLimb(ctx, ax, ay, bx, by, len1, len2, bendDir, thickness, color, alpha = 1) {
    const solved = solveTwoBoneJoint(ax, ay, bx, by, len1, len2, bendDir);
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(solved.jx, solved.jy);
    ctx.lineTo(solved.ex, solved.ey);
    ctx.stroke();

    // مفصل صغير ناعم لإعطاء مظهر رسم خطي متقن
    ctx.beginPath();
    ctx.arc(solved.jx, solved.jy, thickness * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();

    return solved;
  }

  drawGarment(ctx, dressId, hipX, hipY, shoulderX, shoulderY, stride, u, isDark) {
    const ink = isDark ? "#F3E8DA" : this.primaryColor;
    const accent = this.accentColor;
    const sway = stride * 8 * u;

    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    if (dressId === "thobe") {
      // ثوب وقور ممتد بانسيابية مع خط أزرار وياقة قائمة
      const hemY = hipY + 84 * u;
      const topL = shoulderX - 18 * u;
      const topR = shoulderX + 18 * u;
      const botL = hipX - 27 * u + sway * 0.6;
      const botR = hipX + 27 * u + sway * 0.6;

      ctx.beginPath();
      ctx.moveTo(topL, shoulderY + 4 * u);
      ctx.lineTo(topR, shoulderY + 4 * u);
      ctx.quadraticCurveTo(hipX + 24 * u, (shoulderY + hemY) * 0.52, botR, hemY);
      ctx.lineTo(botL, hemY);
      ctx.quadraticCurveTo(hipX - 24 * u, (shoulderY + hemY) * 0.52, topL, shoulderY + 4 * u);
      ctx.closePath();

      ctx.fillStyle = isDark ? "rgba(243, 232, 218, 0.16)" : "rgba(255, 253, 249, 0.92)";
      ctx.fill();
      ctx.lineWidth = Math.max(2.4, 3 * u);
      ctx.strokeStyle = ink;
      ctx.stroke();

      // شريط أمامي وتفصيل ياقة
      this.drawStrokeLine(
        ctx,
        (topL + topR) * 0.5,
        shoulderY + 5 * u,
        (botL + botR) * 0.5,
        hemY - 8 * u,
        2 * u,
        accent,
        0.85
      );
      this.drawStrokeLine(
        ctx,
        shoulderX - 8 * u,
        shoulderY + 3 * u,
        shoulderX + 8 * u,
        shoulderY + 3 * u,
        2.6 * u,
        ink,
        0.9
      );
    } else if (dressId === "abaya") {
      // عباءة واسعة انسيابية بحواف متموجة
      const hemY = hipY + 86 * u;
      const topL = shoulderX - 20 * u;
      const topR = shoulderX + 20 * u;
      const botL = hipX - 38 * u + sway;
      const botR = hipX + 38 * u + sway;

      ctx.beginPath();
      ctx.moveTo(topL, shoulderY + 3 * u);
      ctx.lineTo(topR, shoulderY + 3 * u);
      ctx.bezierCurveTo(
        shoulderX + 34 * u,
        shoulderY + 35 * u,
        hipX + 42 * u,
        hemY - 22 * u,
        botR,
        hemY
      );
      ctx.lineTo(botL, hemY);
      ctx.bezierCurveTo(
        hipX - 42 * u,
        hemY - 22 * u,
        shoulderX - 34 * u,
        shoulderY + 35 * u,
        topL,
        shoulderY + 3 * u
      );
      ctx.closePath();

      ctx.fillStyle = isDark ? "rgba(224, 122, 34, 0.22)" : "rgba(24, 19, 16, 0.11)";
      ctx.fill();
      ctx.lineWidth = Math.max(2.4, 3 * u);
      ctx.strokeStyle = ink;
      ctx.stroke();

      // خط زخرفي خفيف على الحافة السفلية
      this.drawStrokeLine(ctx, botL + 6 * u, hemY - 6 * u, botR - 6 * u, hemY - 6 * u, 2 * u, accent, 0.75);
    } else if (dressId === "hoodie") {
      // هودي عصري بقبعة خلفية وجيب أمامي
      const waistY = hipY + 18 * u;
      const topL = shoulderX - 21 * u;
      const topR = shoulderX + 21 * u;
      const botL = hipX - 24 * u + sway * 0.4;
      const botR = hipX + 24 * u + sway * 0.4;

      // القبعة الخلفية
      ctx.beginPath();
      ctx.arc(shoulderX - 8 * u, shoulderY - 6 * u, 15 * u, Math.PI * 0.65, Math.PI * 1.9);
      ctx.fillStyle = isDark ? "rgba(224, 122, 34, 0.25)" : "rgba(224, 122, 34, 0.2)";
      ctx.fill();
      ctx.lineWidth = Math.max(2.2, 2.8 * u);
      ctx.strokeStyle = ink;
      ctx.stroke();

      // جسم الهودي
      ctx.beginPath();
      ctx.moveTo(topL, shoulderY + 3 * u);
      ctx.lineTo(topR, shoulderY + 3 * u);
      ctx.lineTo(botR, waistY);
      ctx.lineTo(botL, waistY);
      ctx.closePath();
      ctx.fillStyle = isDark ? "rgba(224, 122, 34, 0.28)" : "rgba(224, 122, 34, 0.22)";
      ctx.fill();
      ctx.stroke();

      // جيب أمامي صغير
      const pocketTop = hipY - 4 * u;
      const pocketBot = waistY - 3 * u;
      ctx.beginPath();
      ctx.moveTo(hipX - 12 * u, pocketTop);
      ctx.lineTo(hipX + 12 * u, pocketTop);
      ctx.lineTo(hipX + 14 * u, pocketBot);
      ctx.lineTo(hipX - 14 * u, pocketBot);
      ctx.closePath();
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(1.8, 2.2 * u);
      ctx.stroke();
    } else {
      // قميص عملي بياقة وأزرار واضحة
      const waistY = hipY + 14 * u;
      const topL = shoulderX - 19 * u;
      const topR = shoulderX + 19 * u;
      const botL = hipX - 20 * u + sway * 0.35;
      const botR = hipX + 20 * u + sway * 0.35;

      ctx.beginPath();
      ctx.moveTo(topL, shoulderY + 3 * u);
      ctx.lineTo(topR, shoulderY + 3 * u);
      ctx.lineTo(botR, waistY);
      ctx.lineTo(botL, waistY);
      ctx.closePath();
      ctx.fillStyle = isDark ? "rgba(243, 232, 218, 0.14)" : "rgba(227, 210, 182, 0.65)";
      ctx.fill();
      ctx.lineWidth = Math.max(2.2, 2.8 * u);
      ctx.strokeStyle = ink;
      ctx.stroke();

      // طية الصدر والأزرار
      const midX = (shoulderX + hipX) * 0.5;
      this.drawStrokeLine(ctx, midX, shoulderY + 4 * u, midX, waistY - 2 * u, 2 * u, ink, 0.75);
      for (let k = 1; k <= 3; k++) {
        const by = shoulderY + (waistY - shoulderY) * (k * 0.22);
        ctx.beginPath();
        ctx.arc(midX + 3.5 * u, by, Math.max(1.6, 2 * u), 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
      }
    }

    ctx.restore();
  }

  drawHeadAndExpression(ctx, headX, headY, headTilt, poseId, time, u, isDark) {
    const ink = isDark ? "#F3E8DA" : this.primaryColor;
    const accent = this.accentColor;
    const r = 25 * u;

    ctx.save();
    ctx.translate(headX, headY);
    ctx.rotate(headTilt * 0.035);

    // الرأس
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? "#192538" : "#FBF5EC";
    ctx.fill();
    ctx.lineWidth = Math.max(2.8, 3.6 * u);
    ctx.strokeStyle = ink;
    ctx.stroke();

    // خصلة شعر علوية بسيطة لإعطاء اتجاه واضح للرأس
    ctx.beginPath();
    ctx.arc(2 * u, -r * 0.85, 7 * u, Math.PI * 0.9, Math.PI * 1.95);
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(2.2, 2.8 * u);
    ctx.stroke();

    // رمشة عين طبيعية متكررة كل بضع ثوانٍ
    const blinkPhase = (time % 3.6);
    const isBlinking = blinkPhase > 3.44;
    const eyeY = -2 * u;
    const leftEyeX = -8 * u;
    const rightEyeX = 8 * u;

    // الحواجب
    let browLift = 0;
    let browAngle = 0;
    if (poseId === "deep_question") {
      browLift = -3.5 * u;
      browAngle = -0.18;
    } else if (poseId === "wake_surprise") {
      browLift = -5 * u;
      browAngle = -0.22;
    } else if (poseId === "awakening_light") {
      browLift = -2 * u;
      browAngle = 0.08;
    }

    this.drawStrokeLine(
      ctx,
      leftEyeX - 5 * u,
      eyeY - 7 * u + browLift - browAngle * 8 * u,
      leftEyeX + 5 * u,
      eyeY - 7 * u + browLift + browAngle * 8 * u,
      2.2 * u,
      ink
    );
    this.drawStrokeLine(
      ctx,
      rightEyeX - 5 * u,
      eyeY - 7 * u + browLift + browAngle * 8 * u,
      rightEyeX + 5 * u,
      eyeY - 7 * u + browLift - browAngle * 8 * u,
      2.2 * u,
      ink
    );

    // العيون
    if (isBlinking) {
      this.drawStrokeLine(ctx, leftEyeX - 4 * u, eyeY, leftEyeX + 4 * u, eyeY, 2.2 * u, ink);
      this.drawStrokeLine(ctx, rightEyeX - 4 * u, eyeY, rightEyeX + 4 * u, eyeY, 2.2 * u, ink);
    } else {
      const lookShiftX = Math.sin(time * 1.7) * 2 * u;
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(leftEyeX + lookShiftX, eyeY, Math.max(2.4, 3.2 * u), 0, Math.PI * 2);
      ctx.arc(rightEyeX + lookShiftX, eyeY, Math.max(2.4, 3.2 * u), 0, Math.PI * 2);
      ctx.fill();
    }

    // الفم / التعبير
    const mouthY = 9 * u;
    if (poseId === "wake_surprise") {
      ctx.beginPath();
      ctx.ellipse(2 * u, mouthY, 4.5 * u, 6 * u, 0, 0, Math.PI * 2);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.3 * u;
      ctx.stroke();
    } else if (poseId === "deep_question") {
      ctx.beginPath();
      ctx.arc(0, mouthY + 2 * u, 5 * u, Math.PI * 1.1, Math.PI * 1.85);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.3 * u;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(1 * u, mouthY - 2 * u, 7 * u, Math.PI * 0.15, Math.PI * 0.85);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.3 * u;
      ctx.stroke();
    }

    ctx.restore();
  }

  drawProp(ctx, poseId, cx, cy, u, t, isDark) {
    const lineInk = isDark ? "#F3E8DA" : this.primaryColor;
    const accent = this.accentColor;

    ctx.save();
    ctx.lineWidth = Math.max(2.4, 3.2 * u);
    ctx.strokeStyle = lineInk;

    if (poseId === "frozen_time") {
      const rx = cx + 118 * u;
      const ry = cy - 178 * u + Math.sin(t * 1.5) * 3 * u;
      const r = 46 * u;
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? "rgba(243,232,218,0.1)" : "rgba(255,255,255,0.85)";
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx, ry - r * 0.62);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + r * 0.45, ry - r * 0.15);
      ctx.stroke();
    } else if (poseId === "awakening_light") {
      const sx = cx + 122 * u;
      const sy = cy - 212 * u;
      const pulse = 1 + Math.sin(t * 2.8) * 0.08;
      ctx.beginPath();
      ctx.arc(sx, sy, 28 * u * pulse, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();

      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4 + t * 0.25;
        const x1 = sx + Math.cos(ang) * 38 * u;
        const y1 = sy + Math.sin(ang) * 38 * u;
        const x2 = sx + Math.cos(ang) * 58 * u;
        const y2 = sy + Math.sin(ang) * 58 * u;
        this.drawStrokeLine(ctx, x1, y1, x2, y2, 2.6 * u, accent);
      }
    } else if (poseId === "message_note") {
      const mx = cx + 84 * u;
      const my = cy - 96 * u + Math.sin(t * 2.4) * 4.5 * u;
      const w = 54 * u;
      const h = 36 * u;
      ctx.fillStyle = isDark ? "#243248" : "#FFFDF9";
      ctx.fillRect(mx - w / 2, my - h / 2, w, h);
      ctx.strokeRect(mx - w / 2, my - h / 2, w, h);

      ctx.beginPath();
      ctx.moveTo(mx - w / 2, my - h / 2);
      ctx.lineTo(mx, my + 2 * u);
      ctx.lineTo(mx + w / 2, my - h / 2);
      ctx.stroke();
    } else if (poseId === "deep_question") {
      const qx = cx + 88 * u;
      const qy = cy - 192 * u + Math.sin(t * 2.2) * 5.5 * u;
      ctx.font = `700 ${Math.round(46 * u)}px "IBM Plex Sans Arabic", sans-serif`;
      ctx.fillStyle = accent;
      ctx.textAlign = "center";
      ctx.fillText("؟", qx, qy);
    } else if (poseId === "wake_surprise") {
      for (let r = 1; r <= 3; r++) {
        const rad = (20 + r * 14 + ((t * 22) % 16)) * u;
        ctx.beginPath();
        ctx.arc(cx + 76 * u, cy - 166 * u, rad, -0.6, 0.6);
        ctx.strokeStyle = accent;
        ctx.globalAlpha = Math.max(0.15, 0.85 - r * 0.22);
        ctx.stroke();
      }
    } else if (poseId === "active_walk") {
      for (let i = 0; i < 3; i++) {
        const lx = cx - (96 + i * 24) * u;
        const ly = cy - (76 + i * 32) * u;
        this.drawStrokeLine(ctx, lx, ly, lx - 38 * u, ly, 2.3 * u, lineInk, 0.7);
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
      this.poseBlend = Math.min(1, this.poseBlend + 0.09);
    }

    const blend = smoothstep(0, 1, this.poseBlend);
    const poseDef = POSES[poseId] || POSES.active_walk || {};
    const u = Math.max(0.4, scale);
    const ink = isDark ? "#F3E8DA" : this.primaryColor;

    const walkCycle = time * 6.5;
    const breathCycle = time * 2.5;

    const stride =
      poseId === "active_walk"
        ? Math.sin(walkCycle)
        : Math.sin(breathCycle) * 0.14;

    const targetBob =
      poseId === "active_walk"
        ? -Math.abs(Math.cos(walkCycle)) * 12 * u
        : poseId === "wake_surprise"
        ? -Math.abs(Math.sin(time * 4.5)) * 11 * u
        : Math.sin(breathCycle) * 4 * u;

    const targetLean = (poseDef.torsoLean || 0) * 18 * u + Math.sin(breathCycle) * 1.6 * u;
    const targetTilt = (poseDef.headTilt || 0) * 16 * u + Math.cos(breathCycle) * 2.2 * u;

    const legSwing =
      poseId === "frozen_time"
        ? 0.07
        : poseId === "active_walk"
        ? stride * 0.72
        : stride * 0.24;

    const hipX = x;
    const hipY = y - 96 * u + targetBob;
    const shoulderX = hipX + targetLean;
    const shoulderY = hipY - 78 * u;
    const headX = shoulderX + targetTilt;
    const headY = shoulderY - 40 * u;

    const targetLFootX = hipX - Math.sin(legSwing) * 68 * u;
    const targetLFootY =
      poseId === "active_walk"
        ? y - Math.max(0, Math.cos(walkCycle)) * 16 * u
        : y;
    const targetRFootX = hipX + Math.sin(legSwing) * 68 * u;
    const targetRFootY =
      poseId === "active_walk"
        ? y - Math.max(0, -Math.cos(walkCycle)) * 16 * u
        : y;

    const armSwing = poseId === "active_walk" ? -stride * 36 * u : Math.cos(breathCycle) * 5.5 * u;
    let targetLHandX = shoulderX - 30 * u + armSwing * 0.5;
    let targetLHandY = shoulderY + 48 * u + armSwing;
    let targetRHandX = shoulderX + 36 * u - armSwing * 0.5;
    let targetRHandY = shoulderY + 44 * u - armSwing;

    if (poseId === "wake_surprise") {
      targetLHandY = shoulderY - 26 * u + Math.sin(time * 8) * 3 * u;
      targetRHandY = shoulderY - 30 * u + Math.cos(time * 8) * 3 * u;
    } else if (poseId === "deep_question") {
      targetRHandX = headX + 18 * u + Math.sin(time * 3) * 2.5 * u;
      targetRHandY = headY + 9 * u;
    } else if (poseId === "awakening_light") {
      targetRHandX = shoulderX + 54 * u;
      targetRHandY = shoulderY - 36 * u + Math.sin(time * 3.5) * 4 * u;
    } else if (poseId === "message_note") {
      targetRHandX = shoulderX + 48 * u;
      targetRHandY = shoulderY + 14 * u + Math.sin(time * 2.5) * 3 * u;
    }

    const rate = 0.26 * (0.4 + 0.6 * blend);
    this.smoothState.lFootX =
      this.smoothState.lFootX === 0 ? targetLFootX : lerp(this.smoothState.lFootX, targetLFootX, rate);
    this.smoothState.lFootY =
      this.smoothState.lFootY === 0 ? targetLFootY : lerp(this.smoothState.lFootY, targetLFootY, rate);
    this.smoothState.rFootX =
      this.smoothState.rFootX === 0 ? targetRFootX : lerp(this.smoothState.rFootX, targetRFootX, rate);
    this.smoothState.rFootY =
      this.smoothState.rFootY === 0 ? targetRFootY : lerp(this.smoothState.rFootY, targetRFootY, rate);

    this.smoothState.lHandX =
      this.smoothState.lHandX === 0 ? targetLHandX : lerp(this.smoothState.lHandX, targetLHandX, rate);
    this.smoothState.lHandY =
      this.smoothState.lHandY === 0 ? targetLHandY : lerp(this.smoothState.lHandY, targetLHandY, rate);
    this.smoothState.rHandX =
      this.smoothState.rHandX === 0 ? targetRHandX : lerp(this.smoothState.rHandX, targetRHandX, rate);
    this.smoothState.rHandY =
      this.smoothState.rHandY === 0 ? targetRHandY : lerp(this.smoothState.rHandY, targetRHandY, rate);

    ctx.save();

    // ظل أرضي متفاعل مع ارتفاع القفزة/المشي
    const liftFactor = clamp01((y - Math.max(this.smoothState.lFootY, this.smoothState.rFootY)) / (18 * u));
    ctx.beginPath();
    ctx.ellipse(
      x,
      y + 6 * u,
      (56 - liftFactor * 10) * u,
      (11 - liftFactor * 2) * u,
      0,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = isDark ? "rgba(0,0,0,0.38)" : "rgba(24,19,16,0.16)";
    ctx.fill();

    // الساقان بمفصل ركبة طبيعي
    const legLen = 48 * u;
    this.drawArticulatedLimb(
      ctx,
      hipX - 6 * u,
      hipY,
      this.smoothState.lFootX,
      this.smoothState.lFootY,
      legLen,
      legLen,
      1,
      8.5 * u,
      ink
    );
    this.drawArticulatedLimb(
      ctx,
      hipX + 6 * u,
      hipY,
      this.smoothState.rFootX,
      this.smoothState.rFootY,
      legLen,
      legLen,
      1,
      8.5 * u,
      ink
    );

    // الجذع والملابس الذكية
    this.drawStrokeLine(ctx, hipX, hipY, shoulderX, shoulderY, 11 * u, ink);
    this.drawGarment(ctx, dressId, hipX, hipY, shoulderX, shoulderY, stride, u, isDark);

    // الذراعان بمفصل كوع طبيعي
    const armLen = 34 * u;
    this.drawArticulatedLimb(
      ctx,
      shoulderX - 15 * u,
      shoulderY + 5 * u,
      this.smoothState.lHandX,
      this.smoothState.lHandY,
      armLen,
      armLen,
      -0.75,
      7 * u,
      ink
    );
    this.drawArticulatedLimb(
      ctx,
      shoulderX + 15 * u,
      shoulderY + 5 * u,
      this.smoothState.rHandX,
      this.smoothState.rHandY,
      armLen,
      armLen,
      0.75,
      7 * u,
      ink
    );

    // الرأس والتعابير
    this.drawHeadAndExpression(ctx, headX, headY, targetTilt, poseId, time, u, isDark);

    // الأداة المصاحبة
    this.drawProp(ctx, poseId, x, y, u, time, isDark);

    ctx.restore();
  }
}
