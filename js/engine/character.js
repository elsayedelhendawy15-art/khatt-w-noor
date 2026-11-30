import { POSES } from "../data/poses.js";
import { easeInOutCubic } from "./camera.js";

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export class CharacterRig {
  constructor() {
    this.ink = "#141416";
    this.paper = "#f6f1e7";
    this.accent = "#ea580c";
    this.softInk = "rgba(20, 20, 22, 0.22)";
  }

  drawSegment(ctx, x1, y1, length, angle, width, color = this.ink) {
    const x2 = x1 + Math.sin(angle) * length;
    const y2 = y1 + Math.cos(angle) * length;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();

    return { x: x2, y: y2 };
  }

  drawJoint(ctx, x, y, radius = 8, color = this.ink) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawFace(ctx, x, y, angle, expression) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // هالة خفيفة حول الرأس لإبراز التباين
    ctx.fillStyle = this.paper;
    ctx.strokeStyle = this.ink;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(0, 0, 76, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // العينان
    ctx.fillStyle = this.ink;
    const eyeY = expression === "surprised" ? -10 : -4;
    const eyeRadius = expression === "surprised" ? 10 : 7.5;
    ctx.beginPath();
    ctx.arc(-24, eyeY, eyeRadius, 0, Math.PI * 2);
    ctx.arc(24, eyeY, eyeRadius, 0, Math.PI * 2);
    ctx.fill();

    // الحواجب حسب الحالة الشعورية
    ctx.strokeStyle = this.ink;
    ctx.lineWidth = 8;
    ctx.lineCap = "round";

    if (expression === "surprised") {
      ctx.beginPath();
      ctx.arc(-24, -24, 14, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(24, -24, 14, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (expression === "focused" || expression === "thinking") {
      ctx.strokeStyle = this.accent;
      ctx.beginPath();
      ctx.moveTo(-36, -24);
      ctx.lineTo(-10, -18);
      ctx.moveTo(36, -24);
      ctx.lineTo(10, -18);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-35, -22);
      ctx.lineTo(-12, -25);
      ctx.moveTo(35, -22);
      ctx.lineTo(12, -25);
      ctx.stroke();
    }

    // الفم
    ctx.strokeStyle = this.ink;
    ctx.lineWidth = 7;
    if (expression === "surprised") {
      ctx.fillStyle = this.accent;
      ctx.beginPath();
      ctx.ellipse(0, 26, 11, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (expression === "awake") {
      ctx.strokeStyle = this.accent;
      ctx.beginPath();
      ctx.arc(0, 16, 22, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-16, 26);
      ctx.quadraticCurveTo(0, 22, 16, 26);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawProp(ctx, propType, hipX, hipY, shoulderX, shoulderY, progress, timeSec) {
    const e = easeInOutCubic(progress);
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (propType === "sound_waves") {
      // موجات سكون تتلاشى تدريجيًا لتعبر عن الصمت المفاجئ
      const waveAlpha = Math.max(0.12, 0.65 - e * 0.45);
      for (let i = 1; i <= 3; i++) {
        const r = 75 + i * 52 + Math.sin(timeSec * 2 + i) * 6;
        ctx.strokeStyle = i === 1 ? `rgba(234, 88, 12, ${waveAlpha})` : `rgba(20, 20, 22, ${waveAlpha * 0.5})`;
        ctx.lineWidth = i === 1 ? 7 : 4;
        ctx.beginPath();
        ctx.arc(shoulderX + 160, shoulderY - 40, r, -Math.PI * 0.35, Math.PI * 0.35);
        ctx.stroke();
      }
    } else if (propType === "giant_clock") {
      // ساعة حائط كبيرة بعقارب متجمدة
      const cx = 770;
      const cy = 560;
      const radius = 128;

      ctx.fillStyle = "rgba(246, 241, 231, 0.9)";
      ctx.strokeStyle = this.ink;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // علامات الساعات الـ 12
      for (let h = 0; h < 12; h++) {
        const a = (h / 12) * Math.PI * 2;
        const inner = h % 3 === 0 ? radius - 24 : radius - 14;
        ctx.strokeStyle = h % 3 === 0 ? this.accent : this.ink;
        ctx.lineWidth = h % 3 === 0 ? 7 : 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(cx + Math.cos(a) * (radius - 6), cy + Math.sin(a) * (radius - 6));
        ctx.stroke();
      }

      // عقرب الساعات والدقائق متوقفان
      ctx.strokeStyle = this.ink;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - 48, cy - 45);
      ctx.stroke();

      ctx.strokeStyle = this.accent;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + 68, cy - 52);
      ctx.stroke();

      this.drawJoint(ctx, cx, cy, 11, this.accent);
    } else if (propType === "motion_trail") {
      // خطوط حركة ديناميكية خلف الشخصية أثناء السير
      for (let i = 0; i < 4; i++) {
        const yOff = 930 + i * 95;
        const len = 130 + (i % 2) * 65 + Math.sin(timeSec * 4 + i) * 18;
        const xStart = hipX - 240 - i * 22;
        ctx.strokeStyle = i === 1 ? this.accent : "rgba(20, 20, 22, 0.25)";
        ctx.lineWidth = i === 1 ? 8 : 5;
        ctx.beginPath();
        ctx.moveTo(xStart, yOff);
        ctx.lineTo(xStart + len, yOff);
        ctx.stroke();
      }
    } else if (propType === "hourglass") {
      // ساعة رملية تعبر عن مرور العمر والاختيار
      const hx = 270;
      const hy = 620;
      ctx.strokeStyle = this.ink;
      ctx.lineWidth = 9;

      // القاعدة العلوية والسفلية
      ctx.beginPath();
      ctx.moveTo(hx - 65, hy - 85);
      ctx.lineTo(hx + 65, hy - 85);
      ctx.moveTo(hx - 65, hy + 85);
      ctx.lineTo(hx + 65, hy + 85);
      ctx.stroke();

      // جسم الساعة الرملية
      ctx.beginPath();
      ctx.moveTo(hx - 50, hy - 85);
      ctx.lineTo(hx + 50, hy - 85);
      ctx.lineTo(hx + 8, hy);
      ctx.lineTo(hx + 50, hy + 85);
      ctx.lineTo(hx - 50, hy + 85);
      ctx.lineTo(hx - 8, hy);
      ctx.closePath();
      ctx.stroke();

      // الرمل البرتقالي المتساقط
      ctx.fillStyle = this.accent;
      ctx.beginPath();
      ctx.moveTo(hx - 42, hy + 78);
      ctx.lineTo(hx + 42, hy + 78);
      ctx.lineTo(hx + 16, hy + 78 - e * 52);
      ctx.lineTo(hx - 16, hy + 78 - e * 52);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.fillRect(hx - 3, hy, 6, 75);
    } else if (propType === "sunrise_halo") {
      // إشراقة الوعي والصحوة في المشهد الختامي
      const cx = 540;
      const cy = 470;
      const pulse = 1 + Math.sin(timeSec * 2.5) * 0.08;

      const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 290 * pulse);
      grad.addColorStop(0, "rgba(234, 88, 12, 0.36)");
      grad.addColorStop(0.55, "rgba(234, 88, 12, 0.11)");
      grad.addColorStop(1, "rgba(234, 88, 12, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, 290 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // أشعة خطية حول الشمس
      ctx.strokeStyle = this.accent;
      ctx.lineWidth = 7;
      for (let r = 0; r < 8; r++) {
        const ang = (r / 8) * Math.PI * 2 + timeSec * 0.25;
        const innerR = 72;
        const outerR = 104 + (r % 2) * 16;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * innerR, cy + Math.sin(ang) * innerR);
        ctx.lineTo(cx + Math.cos(ang) * outerR, cy + Math.sin(ang) * outerR);
        ctx.stroke();
      }

      ctx.fillStyle = this.accent;
      ctx.beginPath();
      ctx.arc(cx, cy, 52, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  draw(ctx, poseKey, progress, timeSec) {
    const pose = POSES[poseKey] || POSES.wake_surprise;
    const e = easeInOutCubic(progress);
    const breath = Math.sin(timeSec * 2.6);
    const walkCycle = pose.walkSpeed ? Math.sin(timeSec * 6.5) : 0;

    // حركة انتقال داخل المشهد لعدم الجمود
    const driftX = pose.walkSpeed
      ? lerp(-110, 110, e)
      : Math.sin(timeSec * 1.4) * 14;

    const hipX = 540 + driftX;
    const hipY = 1140 + (pose.walkSpeed ? Math.abs(walkCycle) * 18 : breath * 4);

    const torsoAngle = pose.torsoAngle + breath * 0.025 + walkCycle * 0.04;
    const headAngle = pose.headAngle + Math.cos(timeSec * 1.8) * 0.05;

    const lShoulderAng = pose.lShoulder + walkCycle * 0.35;
    const lElbowAng = lShoulderAng + pose.lElbow;

    const rShoulderAng = pose.rShoulder - walkCycle * 0.35;
    const rElbowAng = rShoulderAng + pose.rElbow;

    const lHipAng = pose.lHip + walkCycle * 0.45;
    const lKneeAng = lHipAng + Math.max(0.05, pose.lKnee + Math.max(0, -walkCycle) * 0.55);

    const rHipAng = pose.rHip - walkCycle * 0.45;
    const rKneeAng = rHipAng + Math.max(0.05, pose.rKnee + Math.max(0, walkCycle) * 0.55);

    ctx.save();

    // خط الأرضية والظل
    ctx.strokeStyle = this.softInk;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(140, 1385);
    ctx.lineTo(940, 1385);
    ctx.stroke();

    ctx.fillStyle = "rgba(20, 20, 22, 0.16)";
    ctx.beginPath();
    ctx.ellipse(hipX, 1385, 135 - Math.abs(walkCycle) * 20, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // الجذع
    const shoulder = this.drawSegment(ctx, hipX, hipY, 235, torsoAngle, 22, this.ink);
    this.drawJoint(ctx, hipX, hipY, 13, this.ink);

    // العنصر البصري للمشهد
    this.drawProp(ctx, pose.prop, hipX, hipY, shoulder.x, shoulder.y, progress, timeSec);

    // الذراع الخلفية (يسرى)
    const lElbow = this.drawSegment(ctx, shoulder.x - 14, shoulder.y + 12, 125, lShoulderAng, 15, this.softInk);
    this.drawJoint(ctx, lElbow.x, lElbow.y, 8, this.softInk);
    this.drawSegment(ctx, lElbow.x, lElbow.y, 115, lElbowAng, 13, this.softInk);

    // الرجل الخلفية (يسرى)
    const lKnee = this.drawSegment(ctx, hipX - 18, hipY + 6, 130, lHipAng, 18, this.softInk);
    this.drawJoint(ctx, lKnee.x, lKnee.y, 9, this.softInk);
    this.drawSegment(ctx, lKnee.x, lKnee.y, 125, lKneeAng, 16, this.softInk);

    // الرجل الأمامية (يمنى)
    const rKnee = this.drawSegment(ctx, hipX + 18, hipY + 6, 130, rHipAng, 20, this.ink);
    this.drawJoint(ctx, rKnee.x, rKnee.y, 10, this.ink);
    this.drawSegment(ctx, rKnee.x, rKnee.y, 125, rKneeAng, 17, this.ink);

    // الذراع الأمامية (يمنى) مع لمسة برتقالية في المعصم
    const rElbow = this.drawSegment(ctx, shoulder.x + 14, shoulder.y + 12, 125, rShoulderAng, 16, this.ink);
    this.drawJoint(ctx, rElbow.x, rElbow.y, 9, this.ink);
    const rHand = this.drawSegment(ctx, rElbow.x, rElbow.y, 115, rElbowAng, 14, this.ink);
    this.drawJoint(ctx, rHand.x, rHand.y, 10, this.accent);

    // الرقبة والرأس
    const neck = this.drawSegment(ctx, shoulder.x, shoulder.y, 45, torsoAngle * 0.5, 16, this.ink);
    const headCenterX = neck.x + Math.sin(headAngle) * 68;
    const headCenterY = neck.y - Math.cos(headAngle) * 68;
    this.drawFace(ctx, headCenterX, headCenterY, headAngle, pose.expression);

    ctx.restore();
  }
}
