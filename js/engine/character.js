import { POSES } from "../data/poses.js";

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function lerp(a, b, t) {
  return a + (b - a) * clamp01(t);
}

export class CharacterRig {
  constructor() {
    this.primaryColor = "#14110F";
    this.accentColor = "#EE7B30";
    this.prevPoseId = null;
    this.poseBlend = 1;
    this.state = {
      lFootX: null,
      lFootY: null,
      rFootX: null,
      rFootY: null,
      lHandX: null,
      lHandY: null,
      rHandX: null,
      rHandY: null
    };
  }

  strokeSeg(ctx, x1, y1, x2, y2, w, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  drawGarment(ctx, dressId, hipX, hipY, shoulderX, shoulderY, legCycle, u, isDark) {
    const ink = isDark ? "#F3E8DA" : this.primaryColor;
    const accent = this.accentColor;
    const strideShift = Math.sin(legCycle) * 7 * u;

    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(2, 2.5 * u);
    ctx.strokeStyle = ink;

    if (dressId === "thobe") {
      // ثوب أبيض طويل أنيق كما في مشاهد المسجد والسير
      const hemY = hipY + 78 * u;
      const topL = shoulderX - 16 * u;
      const topR = shoulderX + 16 * u;
      const botL = hipX - 24 * u + strideShift * 0.45;
      const botR = hipX + 24 * u + strideShift * 0.45;

      ctx.beginPath();
      ctx.moveTo(topL, shoulderY + 2 * u);
      ctx.lineTo(topR, shoulderY + 2 * u);
      ctx.lineTo(botR, hemY);
      ctx.lineTo(botL, hemY);
      ctx.closePath();

      ctx.fillStyle = isDark ? "#E9E2D8" : "#FAF6F0";
      ctx.fill();
      ctx.stroke();

      // ياقة دائرية وفتحة صدر بسيطة
      ctx.beginPath();
      ctx.arc(shoulderX + 6 * u, shoulderY + 2 * u, 9 * u, 0, Math.PI * 0.85);
      ctx.stroke();

      // جيب جانبي خفيف
      ctx.beginPath();
      ctx.rect(hipX - 6 * u, hipY + 14 * u, 14 * u, 18 * u);
      ctx.stroke();
    } else if (dressId === "abaya") {
      // عباءة داكنة طويلة بوقار وانسيابية
      const hemY = hipY + 82 * u;
      const topL = shoulderX - 18 * u;
      const topR = shoulderX + 18 * u;
      const botL = hipX - 30 * u + strideShift * 0.65;
      const botR = hipX + 30 * u + strideShift * 0.65;

      ctx.beginPath();
      ctx.moveTo(topL, shoulderY + 2 * u);
      ctx.lineTo(topR, shoulderY + 2 * u);
      ctx.lineTo(botR, hemY);
      ctx.lineTo(botL, hemY);
      ctx.closePath();

      ctx.fillStyle = isDark ? "#233249" : "#253449";
      ctx.fill();
      ctx.stroke();

      // شريط خفيف عند الحافة
      this.strokeSeg(ctx, botL + 4 * u, hemY - 5 * u, botR - 4 * u, hemY - 5 * u, 1.8 * u, accent, 0.8);
    } else if (dressId === "hoodie") {
      // هودي بقبعة دائرية واضحة وجسم متوسط
      const waistY = hipY + 16 * u;
      const topL = shoulderX - 17 * u;
      const topR = shoulderX + 17 * u;
      const botL = hipX - 18 * u + strideShift * 0.3;
      const botR = hipX + 18 * u + strideShift * 0.3;

      // القبعة الخلفية
      ctx.beginPath();
      ctx.arc(shoulderX - 10 * u, shoulderY - 12 * u, 16 * u, Math.PI * 0.45, Math.PI * 1.75);
      ctx.fillStyle = isDark ? "#2B3A52" : "#37475E";
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(topL, shoulderY + 2 * u);
      ctx.lineTo(topR, shoulderY + 2 * u);
      ctx.lineTo(botR, waistY);
      ctx.lineTo(botL, waistY);
      ctx.closePath();

      ctx.fillStyle = isDark ? "#2B3A52" : "#37475E";
      ctx.fill();
      ctx.stroke();
    } else {
      // قميص عملي خفيف
      const waistY = hipY + 12 * u;
      const topL = shoulderX - 16 * u;
      const topR = shoulderX + 16 * u;
      const botL = hipX - 17 * u + strideShift * 0.25;
      const botR = hipX + 17 * u + strideShift * 0.25;

      ctx.beginPath();
      ctx.moveTo(topL, shoulderY + 2 * u);
      ctx.lineTo(topR, shoulderY + 2 * u);
      ctx.lineTo(botR, waistY);
      ctx.lineTo(botL, waistY);
      ctx.closePath();

      ctx.fillStyle = isDark ? "#334155" : "#6E9E8B";
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  drawHead(ctx, headX, headY, headTilt, poseId, time, u, isDark) {
    const ink = isDark ? "#F3E8DA" : this.primaryColor;
    const r = 22 * u;

    ctx.save();
    ctx.translate(headX, headY);
    ctx.rotate(headTilt * 0.03);

    // رأس خطي ناعم بلمسة تعبيرية واضحة
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? "#151D2B" : "#1B1714";
    ctx.fill();
    ctx.lineWidth = Math.max(2, 2.4 * u);
    ctx.strokeStyle = ink;
    ctx.stroke();

    // طاقية / غطاء علوي فاتح كما في الشخصية الرئيسية
    ctx.beginPath();
    ctx.arc(0, -r * 0.35, r * 0.72, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fillStyle = isDark ? "#F3E8DA" : "#FAF6F0";
    ctx.fill();
    ctx.stroke();

    // عين جانبية / أمامية خفيفة حسب الوضعية
    const blink = time % 3.8 > 3.64;
    const eyeX = poseId === "deep_question" ? 6 * u : 9 * u;
    const eyeY = -1 * u;

    if (blink) {
      this.strokeSeg(ctx, eyeX - 3 * u, eyeY, eyeX + 3 * u, eyeY, 2 * u, this.accentColor);
    } else {
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, Math.max(2, 2.6 * u), 0, Math.PI * 2);
      ctx.fillStyle = isDark ? "#151D2B" : "#FAF6F0";
      ctx.fill();
    }

    ctx.restore();
  }

  drawProp(ctx, poseId, cx, cy, u, t, isDark) {
    const ink = isDark ? "#F3E8DA" : this.primaryColor;
    const accent = this.accentColor;

    ctx.save();
    ctx.lineWidth = Math.max(2, 2.5 * u);
    ctx.strokeStyle = ink;

    if (poseId === "frozen_time") {
      const rx = cx + 115 * u;
      const ry = cy - 175 * u + Math.sin(t * 1.4) * 3 * u;
      const r = 42 * u;
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, Math.PI * 2);
      ctx.strokeStyle = accent;
      ctx.stroke();

      this.strokeSeg(ctx, rx, ry, rx, ry - r * 0.6, 2.4 * u, accent);
      this.strokeSeg(ctx, rx, ry, rx + r * 0.45, ry - r * 0.15, 2.4 * u, ink);
    } else if (poseId === "awakening_light") {
      const sx = cx + 125 * u;
      const sy = cy - 205 * u;
      ctx.beginPath();
      ctx.arc(sx, sy, 26 * u, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();

      for (let i = 0; i < 3; i++) {
        const rad = (38 + i * 22 + ((t * 28) % 22)) * u;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.strokeStyle = accent;
        ctx.globalAlpha = Math.max(0.1, 0.7 - i * 0.2);
        ctx.stroke();
      }
    } else if (poseId === "message_note") {
      const mx = cx + 78 * u;
      const my = cy - 92 * u + Math.sin(t * 2.2) * 4 * u;
      const w = 48 * u;
      const h = 32 * u;
      ctx.fillStyle = isDark ? "#1E293B" : "#FFFDF9";
      ctx.fillRect(mx - w / 2, my - h / 2, w, h);
      ctx.strokeRect(mx - w / 2, my - h / 2, w, h);

      ctx.beginPath();
      ctx.moveTo(mx - w / 2, my - h / 2);
      ctx.lineTo(mx, my + 2 * u);
      ctx.lineTo(mx + w / 2, my - h / 2);
      ctx.stroke();
    } else if (poseId === "deep_question") {
      const qx = cx + 82 * u;
      const qy = cy - 185 * u + Math.sin(t * 2) * 5 * u;
      ctx.font = `700 ${Math.round(42 * u)}px "IBM Plex Sans Arabic", sans-serif`;
      ctx.fillStyle = accent;
      ctx.textAlign = "center";
      ctx.fillText("؟", qx, qy);
    } else if (poseId === "wake_surprise") {
      for (let i = 0; i < 3; i++) {
        const rad = (22 + i * 16 + ((t * 24) % 16)) * u;
        ctx.beginPath();
        ctx.arc(cx + 72 * u, cy - 160 * u, rad, -0.55, 0.55);
        ctx.strokeStyle = accent;
        ctx.globalAlpha = Math.max(0.15, 0.85 - i * 0.22);
        ctx.stroke();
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
      dressId = "thobe",
      time = 0,
      isDark = false
    } = options;

    if (this.prevPoseId !== poseId) {
      this.prevPoseId = poseId;
      this.poseBlend = 0;
    } else {
      this.poseBlend = Math.min(1, this.poseBlend + 0.1);
    }

    const poseDef = POSES[poseId] || POSES.active_walk || {};
    const u = Math.max(0.4, scale);
    const ink = isDark ? "#F3E8DA" : this.primaryColor;

    const isWalking = poseId === "active_walk";
    const walkFreq = isWalking ? 6.2 : 2.2;
    const cycle = time * walkFreq;

    const bob = isWalking
      ? -Math.abs(Math.sin(cycle)) * 9 * u
      : Math.sin(cycle) * 3 * u;

    const lean = ((poseDef.torsoLean || 0) + (isWalking ? 0.12 : 0)) * 16 * u;
    const tilt = ((poseDef.headTilt || 0) + Math.sin(cycle * 0.8) * 0.08) * 14 * u;

    const hipX = x;
    const hipY = y - 92 * u + bob;
    const shoulderX = hipX + lean;
    const shoulderY = hipY - 72 * u;
    const headX = shoulderX + tilt;
    const headY = shoulderY - 34 * u;

    // حركة الساقين والقدمين (رفع القدم أثناء المشي كما في المقطع)
    const swingAmp = isWalking ? 42 * u : 8 * u;
    const liftAmp = isWalking ? 18 * u : 0;

    const targetLFootX = hipX - Math.sin(cycle) * swingAmp;
    const targetLFootY = isWalking ? y - Math.max(0, Math.cos(cycle)) * liftAmp : y;
    const targetRFootX = hipX + Math.sin(cycle) * swingAmp;
    const targetRFootY = isWalking ? y - Math.max(0, -Math.cos(cycle)) * liftAmp : y;

    // حركة الذراعين
    const armSwing = isWalking ? -Math.sin(cycle) * 24 * u : Math.sin(time * 2.4) * 4 * u;
    let targetLHandX = shoulderX + 28 * u + armSwing * 0.4;
    let targetLHandY = shoulderY + 46 * u + armSwing * 0.5;
    let targetRHandX = shoulderX + 36 * u - armSwing * 0.4;
    let targetRHandY = shoulderY + 50 * u - armSwing * 0.5;

    if (poseId === "wake_surprise") {
      targetLHandY = shoulderY - 22 * u + Math.sin(time * 7) * 3 * u;
      targetRHandY = shoulderY - 26 * u + Math.cos(time * 7) * 3 * u;
    } else if (poseId === "deep_question") {
      targetRHandX = headX + 16 * u;
      targetRHandY = headY + 10 * u;
    } else if (poseId === "awakening_light") {
      targetRHandX = shoulderX + 48 * u;
      targetRHandY = shoulderY - 32 * u;
    } else if (poseId === "message_note") {
      targetRHandX = shoulderX + 44 * u;
      targetRHandY = shoulderY + 14 * u;
    }

    const rate = 0.28;
    this.state.lFootX = this.state.lFootX === null ? targetLFootX : lerp(this.state.lFootX, targetLFootX, rate);
    this.state.lFootY = this.state.lFootY === null ? targetLFootY : lerp(this.state.lFootY, targetLFootY, rate);
    this.state.rFootX = this.state.rFootX === null ? targetRFootX : lerp(this.state.rFootX, targetRFootX, rate);
    this.state.rFootY = this.state.rFootY === null ? targetRFootY : lerp(this.state.rFootY, targetRFootY, rate);

    this.state.lHandX = this.state.lHandX === null ? targetLHandX : lerp(this.state.lHandX, targetLHandX, rate);
    this.state.lHandY = this.state.lHandY === null ? targetLHandY : lerp(this.state.lHandY, targetLHandY, rate);
    this.state.rHandX = this.state.rHandX === null ? targetRHandX : lerp(this.state.rHandX, targetRHandX, rate);
    this.state.rHandY = this.state.rHandY === null ? targetRHandY : lerp(this.state.rHandY, targetRHandY, rate);

    ctx.save();

    // الساقان والقدمان بخطوط واضحة
    const legThick = Math.max(4, 6.5 * u);
    this.strokeSeg(ctx, hipX - 4 * u, hipY + 35 * u, this.state.lFootX, this.state.lFootY, legThick, ink);
    this.strokeSeg(
      ctx,
      this.state.lFootX - 6 * u,
      this.state.lFootY,
      this.state.lFootX + 12 * u,
      this.state.lFootY,
      legThick,
      ink
    );

    this.strokeSeg(ctx, hipX + 4 * u, hipY + 35 * u, this.state.rFootX, this.state.rFootY, legThick, isDark ? "#CBD5E1" : "#2D2622");
    this.strokeSeg(
      ctx,
      this.state.rFootX - 6 * u,
      this.state.rFootY,
      this.state.rFootX + 12 * u,
      this.state.rFootY,
      legThick,
      isDark ? "#CBD5E1" : "#2D2622"
    );

    // الذراعان
    const armThick = Math.max(3.5, 5.5 * u);
    const elbowLX = (shoulderX - 10 * u + this.state.lHandX) * 0.5 - 6 * u;
    const elbowLY = (shoulderY + 8 * u + this.state.lHandY) * 0.5 + 4 * u;
    this.strokeSeg(ctx, shoulderX - 10 * u, shoulderY + 8 * u, elbowLX, elbowLY, armThick, ink);
    this.strokeSeg(ctx, elbowLX, elbowLY, this.state.lHandX, this.state.lHandY, armThick, ink);

    const elbowRX = (shoulderX + 12 * u + this.state.rHandX) * 0.5 + 4 * u;
    const elbowRY = (shoulderY + 8 * u + this.state.rHandY) * 0.5 + 4 * u;
    this.strokeSeg(ctx, shoulderX + 12 * u, shoulderY + 8 * u, elbowRX, elbowRY, armThick, ink);
    this.strokeSeg(ctx, elbowRX, elbowRY, this.state.rHandX, this.state.rHandY, armThick, ink);

    // الزيّ المختار (ثوب / عباءة / هودي / قميص)
    this.drawGarment(ctx, dressId, hipX, hipY, shoulderX, shoulderY, cycle, u, isDark);

    // الرأس
    this.drawHead(ctx, headX, headY, tilt, poseId, time, u, isDark);

    // الأداة المصاحبة
    this.drawProp(ctx, poseId, x, y, u, time, isDark);

    ctx.restore();
  }
}
