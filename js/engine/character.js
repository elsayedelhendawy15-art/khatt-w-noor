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

    if (dressId === "armor") {
      // درع حربي تاريخي بألواح كتف وصدر وحزام
      const waistY = hipY + 24 * u;
      const topL = shoulderX - 20 * u;
      const topR = shoulderX + 20 * u;
      const botL = hipX - 21 * u + strideShift * 0.35;
      const botR = hipX + 21 * u + strideShift * 0.35;

      ctx.beginPath();
      ctx.moveTo(topL, shoulderY + 2 * u);
      ctx.lineTo(topR, shoulderY + 2 * u);
      ctx.lineTo(botR, waistY);
      ctx.lineTo(botL, waistY);
      ctx.closePath();
      ctx.fillStyle = isDark ? "#334155" : "#8D99AE";
      ctx.fill();
      ctx.stroke();

      // لوحا كتف بارزان وحزام ذهبي/برتقالي
      ctx.beginPath();
      ctx.arc(topL - 2 * u, shoulderY + 6 * u, 9 * u, Math.PI * 0.7, Math.PI * 1.65);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(topR + 2 * u, shoulderY + 6 * u, 9 * u, Math.PI * 1.35, Math.PI * 2.3);
      ctx.stroke();

      this.strokeSeg(ctx, botL, waistY - 4 * u, botR, waistY - 4 * u, 3.2 * u, accent);
    } else if (dressId === "abaya") {
      // عباءة قيادة طويلة ذات طابع تاريخي مهيب
      const hemY = hipY + 84 * u;
      const topL = shoulderX - 19 * u;
      const topR = shoulderX + 19 * u;
      const botL = hipX - 32 * u + strideShift * 0.65;
      const botR = hipX + 32 * u + strideShift * 0.65;

      ctx.beginPath();
      ctx.moveTo(topL, shoulderY + 2 * u);
      ctx.lineTo(topR, shoulderY + 2 * u);
      ctx.lineTo(botR, hemY);
      ctx.lineTo(botL, hemY);
      ctx.closePath();

      ctx.fillStyle = isDark ? "#233249" : "#253449";
      ctx.fill();
      ctx.stroke();

      this.strokeSeg(ctx, botL + 4 * u, hemY - 5 * u, botR - 4 * u, hemY - 5 * u, 2 * u, accent, 0.85);
    } else if (dressId === "hoodie") {
      const waistY = hipY + 16 * u;
      const topL = shoulderX - 17 * u;
      const topR = shoulderX + 17 * u;
      const botL = hipX - 18 * u + strideShift * 0.3;
      const botR = hipX + 18 * u + strideShift * 0.3;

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
    } else if (dressId === "shirt") {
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
    } else {
      // ثوب طويل أنيق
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

      ctx.beginPath();
      ctx.rect(hipX - 6 * u, hipY + 14 * u, 14 * u, 18 * u);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawHeadAndArchetype(ctx, headX, headY, headTilt, archetype, poseId, time, u, isDark) {
    const ink = isDark ? "#F3E8DA" : this.primaryColor;
    const accent = this.accentColor;
    const r = 22 * u;

    ctx.save();
    ctx.translate(headX, headY);
    ctx.rotate(headTilt * 0.03);

    // الرأس الأساسي
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? "#151D2B" : "#1B1714";
    ctx.fill();
    ctx.lineWidth = Math.max(2, 2.4 * u);
    ctx.strokeStyle = ink;
    ctx.stroke();

    // إضافات هوية الشخصيات التاريخية والرمزية المعروفة
    if (
      archetype === "salah_al_din" ||
      archetype === "khalid_bn_waleed" ||
      archetype === "tariq_bn_ziyad" ||
      archetype === "qutuz"
    ) {
      // عمامة تاريخية ملفوفة بلمسة لون مميزة
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.72, r * 1.18, r * 0.48, -0.06, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? "#F3E8DA" : "#FAF6F0";
      ctx.fill();
      ctx.stroke();

      this.strokeSeg(
        ctx,
        -r * 0.9,
        -r * 0.72,
        r * 0.9,
        -r * 0.72,
        2.2 * u,
        archetype === "khalid_bn_waleed" ? accent : ink
      );
    } else if (archetype === "roman_commander" || archetype === "armored_knight") {
      // خوذة حربية وعرف علوي
      ctx.beginPath();
      ctx.arc(0, -r * 0.12, r * 1.06, Math.PI * 1.02, Math.PI * 1.98);
      ctx.fillStyle = isDark ? "#475569" : "#94A3B8";
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(-2 * u, -r * 1.15, 10 * u, Math.PI * 0.85, Math.PI * 1.95);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.2 * u;
      ctx.stroke();
    } else if (archetype === "pharaoh_sage") {
      // غطاء رأس مصري قديم بسيط بخطوط أفقية
      ctx.beginPath();
      ctx.moveTo(-r * 1.05, -r * 0.25);
      ctx.lineTo(0, -r * 1.18);
      ctx.lineTo(r * 1.05, -r * 0.25);
      ctx.lineTo(r * 1.15, r * 0.65);
      ctx.lineTo(-r * 1.15, r * 0.65);
      ctx.closePath();
      ctx.fillStyle = isDark ? "#1E3A5F" : "#2B5B84";
      ctx.fill();
      ctx.stroke();

      this.strokeSeg(ctx, -r * 0.8, r * 0.1, r * 0.8, r * 0.1, 2 * u, accent);
      this.strokeSeg(ctx, -r * 0.8, r * 0.35, r * 0.8, r * 0.35, 2 * u, accent);
    } else if (archetype === "ibn_battuta") {
      // غطاء رحالة مع طرف قماش خلفي
      ctx.beginPath();
      ctx.arc(0, -r * 0.55, r * 0.95, Math.PI * 1.0, Math.PI * 2.0);
      ctx.fillStyle = isDark ? "#E2E8F0" : "#F5EFE6";
      ctx.fill();
      ctx.stroke();

      this.strokeSeg(ctx, -r * 0.9, -r * 0.45, -r * 1.45, r * 0.35, 3 * u, accent);
    } else {
      // غطاء علوي فاتح بسيط
      ctx.beginPath();
      ctx.arc(0, -r * 0.35, r * 0.72, Math.PI * 1.05, Math.PI * 1.95);
      ctx.fillStyle = isDark ? "#F3E8DA" : "#FAF6F0";
      ctx.fill();
      ctx.stroke();
    }

    // العين
    const blink = time % 3.8 > 3.64;
    const eyeX = poseId === "deep_question" ? 6 * u : 9 * u;
    const eyeY = 0;

    if (blink) {
      this.strokeSeg(ctx, eyeX - 3 * u, eyeY, eyeX + 3 * u, eyeY, 2 * u, accent);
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

    if (poseId === "commander_rally" || poseId === "victory_raise") {
      // راية تاريخية مرفوعة بتموج ناعم
      const poleX = cx + 66 * u;
      const topY = cy - 245 * u + Math.sin(t * 2.5) * 3 * u;
      const botY = cy - 65 * u;
      this.strokeSeg(ctx, poleX, botY, poleX, topY, 3.2 * u, ink);

      const wave = Math.sin(t * 5) * 6 * u;
      ctx.beginPath();
      ctx.moveTo(poleX, topY);
      ctx.quadraticCurveTo(poleX + 38 * u, topY - 10 * u + wave, poleX + 76 * u, topY + 12 * u + wave);
      ctx.lineTo(poleX + 70 * u, topY + 46 * u + wave);
      ctx.quadraticCurveTo(poleX + 36 * u, topY + 34 * u + wave, poleX, topY + 42 * u);
      ctx.closePath();
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.stroke();
    } else if (poseId === "sword_salute") {
      // سيف خطي مستقيم بحافة لامعة
      const x1 = cx + 56 * u;
      const y1 = cy - 115 * u;
      const x2 = cx + 112 * u;
      const y2 = cy - 235 * u + Math.sin(t * 3) * 4 * u;
      this.strokeSeg(ctx, x1, y1, x2, y2, 3.6 * u, ink);
      this.strokeSeg(ctx, x1 - 12 * u, y1 - 6 * u, x1 + 14 * u, y1 + 6 * u, 3 * u, accent);
    } else if (poseId === "shield_guard") {
      // ترس حربي أمامي
      const sx = cx + 68 * u;
      const sy = cy - 112 * u + Math.sin(t * 2.6) * 3 * u;
      ctx.beginPath();
      ctx.arc(sx, sy, 34 * u, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? "#24344D" : "#E2E8F0";
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(sx, sy, 14 * u, 0, Math.PI * 2);
      ctx.strokeStyle = accent;
      ctx.stroke();
    } else if (poseId === "archer_aim") {
      // قوس وسهم مصوّب
      const bx = cx + 64 * u;
      const by = cy - 125 * u;
      ctx.beginPath();
      ctx.arc(bx, by, 38 * u, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.4 * u;
      ctx.stroke();

      this.strokeSeg(ctx, bx - 18 * u, by, bx + 48 * u, by, 2.4 * u, ink);
    } else if (poseId === "war_charge") {
      // خطوط اندفاع وحركة سريعة
      for (let i = 0; i < 4; i++) {
        const lx = cx - (95 + i * 26) * u;
        const ly = cy - (65 + i * 34) * u;
        this.strokeSeg(ctx, lx, ly, lx - 48 * u, ly, 2.6 * u, i % 2 === 0 ? accent : ink, 0.8);
      }
    } else if (poseId === "siege_watch") {
      // برج مراقبة / أفق
      const wx = cx + 125 * u;
      const wy = cy - 140 * u;
      ctx.strokeRect(wx - 16 * u, wy - 45 * u, 32 * u, 45 * u);
      this.strokeSeg(ctx, wx, wy - 45 * u, wx, wy - 85 * u, 2.5 * u, ink);
      this.strokeSeg(ctx, wx, wy - 85 * u, wx + 28 * u, wy - 72 * u, 2.5 * u, accent);
    } else if (poseId === "scholar_scroll" || poseId === "strategist_plan") {
      // مخطوطة أو خريطة مفتوحة
      const mx = cx + 82 * u;
      const my = cy - 105 * u + Math.sin(t * 2) * 3 * u;
      ctx.fillStyle = isDark ? "#233044" : "#FFFDF9";
      ctx.fillRect(mx - 26 * u, my - 18 * u, 52 * u, 36 * u);
      ctx.strokeRect(mx - 26 * u, my - 18 * u, 52 * u, 36 * u);
      this.strokeSeg(ctx, mx - 16 * u, my - 6 * u, mx + 16 * u, my - 6 * u, 1.8 * u, accent);
      this.strokeSeg(ctx, mx - 16 * u, my + 5 * u, mx + 10 * u, my + 5 * u, 1.8 * u, ink);
    } else if (poseId === "sentinel_stand") {
      // رمح طويل ثابت
      const sx = cx + 58 * u;
      this.strokeSeg(ctx, sx, cy, sx, cy - 235 * u, 3 * u, ink);
      ctx.beginPath();
      ctx.moveTo(sx - 7 * u, cy - 235 * u);
      ctx.lineTo(sx, cy - 260 * u);
      ctx.lineTo(sx + 7 * u, cy - 235 * u);
      ctx.closePath();
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.stroke();
    } else if (poseId === "frozen_time") {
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
      ctx.fillStyle = isDark ? "#1E293B" : "#FFFDF9";
      ctx.fillRect(mx - 24 * u, my - 16 * u, 48 * u, 32 * u);
      ctx.strokeRect(mx - 24 * u, my - 16 * u, 48 * u, 32 * u);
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
    } else if (poseId === "active_walk") {
      for (let i = 0; i < 3; i++) {
        const lx = cx - (96 + i * 24) * u;
        const ly = cy - (76 + i * 32) * u;
        this.strokeSeg(ctx, lx, ly, lx - 38 * u, ly, 2.3 * u, ink, 0.7);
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
      archetype = "salah_al_din",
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

    const isWalking = poseId === "active_walk" || poseId === "war_charge";
    const walkFreq = poseId === "war_charge" ? 8.5 : isWalking ? 6.2 : 2.2;
    const cycle = time * walkFreq;

    const bob = isWalking
      ? -Math.abs(Math.sin(cycle)) * (poseId === "war_charge" ? 13 : 9) * u
      : Math.sin(cycle) * 3 * u;

    const lean = ((poseDef.torsoLean || 0) + (isWalking ? 0.12 : 0)) * 16 * u;
    const tilt = ((poseDef.headTilt || 0) + Math.sin(cycle * 0.8) * 0.08) * 14 * u;

    const hipX = x;
    const hipY = y - 92 * u + bob;
    const shoulderX = hipX + lean;
    const shoulderY = hipY - 72 * u;
    const headX = shoulderX + tilt;
    const headY = shoulderY - 34 * u;

    const swingAmp = poseId === "war_charge" ? 52 * u : isWalking ? 42 * u : 8 * u;
    const liftAmp = isWalking ? 18 * u : 0;

    const targetLFootX = hipX - Math.sin(cycle) * swingAmp;
    const targetLFootY = isWalking ? y - Math.max(0, Math.cos(cycle)) * liftAmp : y;
    const targetRFootX = hipX + Math.sin(cycle) * swingAmp;
    const targetRFootY = isWalking ? y - Math.max(0, -Math.cos(cycle)) * liftAmp : y;

    const armSwing = isWalking ? -Math.sin(cycle) * 24 * u : Math.sin(time * 2.4) * 4 * u;
    let targetLHandX = shoulderX + 28 * u + armSwing * 0.4;
    let targetLHandY = shoulderY + 46 * u + armSwing * 0.5;
    let targetRHandX = shoulderX + 36 * u - armSwing * 0.4;
    let targetRHandY = shoulderY + 50 * u - armSwing * 0.5;

    if (poseId === "commander_rally" || poseId === "victory_raise") {
      targetRHandX = shoulderX + 54 * u;
      targetRHandY = shoulderY - 48 * u + Math.sin(time * 4) * 3 * u;
      if (poseId === "victory_raise") {
        targetLHandX = shoulderX - 46 * u;
        targetLHandY = shoulderY - 44 * u;
      }
    } else if (poseId === "sword_salute") {
      targetRHandX = shoulderX + 52 * u;
      targetRHandY = shoulderY - 36 * u;
    } else if (poseId === "shield_guard") {
      targetLHandX = shoulderX + 56 * u;
      targetLHandY = shoulderY + 12 * u;
    } else if (poseId === "archer_aim") {
      targetLHandX = shoulderX + 54 * u;
      targetLHandY = shoulderY - 12 * u;
      targetRHandX = shoulderX + 18 * u;
      targetRHandY = shoulderY - 12 * u;
    } else if (poseId === "wake_surprise") {
      targetLHandY = shoulderY - 22 * u + Math.sin(time * 7) * 3 * u;
      targetRHandY = shoulderY - 26 * u + Math.cos(time * 7) * 3 * u;
    } else if (poseId === "deep_question") {
      targetRHandX = headX + 16 * u;
      targetRHandY = headY + 10 * u;
    } else if (poseId === "awakening_light") {
      targetRHandX = shoulderX + 48 * u;
      targetRHandY = shoulderY - 32 * u;
    } else if (poseId === "message_note" || poseId === "scholar_scroll") {
      targetRHandX = shoulderX + 44 * u;
      targetRHandY = shoulderY + 14 * u;
    } else if (poseId === "strategist_plan") {
      targetRHandX = shoulderX + 58 * u;
      targetRHandY = shoulderY - 4 * u;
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

    this.strokeSeg(
      ctx,
      hipX + 4 * u,
      hipY + 35 * u,
      this.state.rFootX,
      this.state.rFootY,
      legThick,
      isDark ? "#CBD5E1" : "#2D2622"
    );
    this.strokeSeg(
      ctx,
      this.state.rFootX - 6 * u,
      this.state.rFootY,
      this.state.rFootX + 12 * u,
      this.state.rFootY,
      legThick,
      isDark ? "#CBD5E1" : "#2D2622"
    );

    const armThick = Math.max(3.5, 5.5 * u);
    const elbowLX = (shoulderX - 10 * u + this.state.lHandX) * 0.5 - 6 * u;
    const elbowLY = (shoulderY + 8 * u + this.state.lHandY) * 0.5 + 4 * u;
    this.strokeSeg(ctx, shoulderX - 10 * u, shoulderY + 8 * u, elbowLX, elbowLY, armThick, ink);
    this.strokeSeg(ctx, elbowLX, elbowLY, this.state.lHandX, this.state.lHandY, armThick, ink);

    const elbowRX = (shoulderX + 12 * u + this.state.rHandX) * 0.5 + 4 * u;
    const elbowRY = (shoulderY + 8 * u + this.state.rHandY) * 0.5 + 4 * u;
    this.strokeSeg(ctx, shoulderX + 12 * u, shoulderY + 8 * u, elbowRX, elbowRY, armThick, ink);
    this.strokeSeg(ctx, elbowRX, elbowRY, this.state.rHandX, this.state.rHandY, armThick, ink);

    this.drawGarment(ctx, dressId, hipX, hipY, shoulderX, shoulderY, cycle, u, isDark);
    this.drawHeadAndArchetype(ctx, headX, headY, tilt, archetype, poseId, time, u, isDark);
    this.drawProp(ctx, poseId, x, y, u, time, isDark);

    ctx.restore();
  }
}
