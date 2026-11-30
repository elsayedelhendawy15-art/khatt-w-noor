import { POSES } from "../data/poses.js";

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export class CharacterRig {
  constructor() {
    this.ink = "#141416";
    this.paper = "#f6f1e7";
    this.accent = "#ea580c";
  }

  draw(ctx, poseKey, progress, timeSec) {
    const pose = POSES[poseKey] || POSES.wake_look;
    const breath = Math.sin(timeSec * 2.4) * 4;
    const stepCycle = Math.sin(progress * Math.PI * 2);

    const torsoTilt = pose.torsoTilt + breath * 0.004;
    const headTilt = pose.headTilt + Math.cos(timeSec * 1.7) * 0.04;
    const leftArm = pose.leftArmAngle + stepCycle * 0.08;
    const rightArm = pose.rightArmAngle - stepCycle * 0.08;
    const leftLeg = pose.leftLegAngle + stepCycle * 0.14;
    const rightLeg = pose.rightLegAngle - stepCycle * 0.14;

    const hipX = 540 + (pose.id === "step_forward" ? (progress - 0.5) * 90 : 0);
    const hipY = 1120 + Math.abs(stepCycle) * (pose.id === "step_forward" ? 14 : 3);
    const shoulderX = hipX + Math.sin(torsoTilt) * 230;
    const shoulderY = hipY - Math.cos(torsoTilt) * 230;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // ظل أرضي خفيف يثبت الشخصية على الأرضية
    ctx.fillStyle = "rgba(20, 20, 22, 0.14)";
    ctx.beginPath();
    ctx.ellipse(hipX, 1365, 130, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // عنصر بصري داعم مختلف حسب الوضعية لتجنب التكرار
    this.drawProp(ctx, pose.prop, hipX, hipY, shoulderX, shoulderY, progress, timeSec);

    // الرجل اليسرى واليمنى
    this.drawLimb(ctx, hipX - 24, hipY, 220, leftLeg, 18);
    this.drawLimb(ctx, hipX + 24, hipY, 220, rightLeg, 18);

    // الجذع
    ctx.strokeStyle = this.ink;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(shoulderX, shoulderY);
    ctx.stroke();

    // الذراع اليسرى واليمنى
    this.drawLimb(ctx, shoulderX - 18, shoulderY + 12, 175, leftArm, 15);
    this.drawLimb(ctx, shoulderX + 18, shoulderY + 12, 175, rightArm, 15);

    // الرأس
    const headX = shoulderX + Math.sin(headTilt) * 85;
    const headY = shoulderY - Math.cos(headTilt) * 85;

    ctx.save();
    ctx.translate(headX, headY);
    ctx.rotate(headTilt);

    ctx.fillStyle = this.paper;
    ctx.strokeStyle = this.ink;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // العينان
    ctx.fillStyle = this.ink;
    ctx.beginPath();
    ctx.arc(-22, -6, 8, 0, Math.PI * 2);
    ctx.arc(24, -6, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  drawLimb(ctx, startX, startY, length, angle, width) {
    const endX = startX + Math.sin(angle) * length;
    const endY = startY + Math.cos(angle) * length;

    ctx.strokeStyle = this.ink;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
  }

  drawProp(ctx, propType, hipX, hipY, shoulderX, shoulderY, progress, timeSec) {
    ctx.save();
    ctx.strokeStyle = this.ink;
    ctx.fillStyle = this.accent;
    ctx.lineWidth = 10;

    if (propType === "clock") {
      const cx = 780;
      const cy = 620;
      ctx.beginPath();
      ctx.arc(cx, cy, 110, 0, Math.PI * 2);
      ctx.stroke();

      // عقرب ثابت مجمد وعقرب يؤكد باللون البرتقالي
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, cy - 68);
      ctx.stroke();

      ctx.strokeStyle = this.accent;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + 55, cy - 20);
      ctx.stroke();
    } else if (propType === "ripple") {
      for (let i = 1; i <= 3; i++) {
        const radius = 55 * i + ((timeSec * 30) % 45);
        ctx.strokeStyle = i === 2 ? this.accent : "rgba(20, 20, 22, 0.28)";
        ctx.beginPath();
        ctx.ellipse(hipX, 1365, radius * 2.2, radius * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (propType === "hourglass") {
      const hx = shoulderX + 190;
      const hy = shoulderY - 60;
      ctx.beginPath();
      ctx.moveTo(hx - 45, hy - 65);
      ctx.lineTo(hx + 45, hy - 65);
      ctx.lineTo(hx, hy);
      ctx.lineTo(hx + 45, hy + 65);
      ctx.lineTo(hx - 45, hy + 65);
      ctx.lineTo(hx, hy);
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(hx, hy + 34, 14 + lerp(0, 12, progress), 0, Math.PI * 2);
      ctx.fill();
    } else if (propType === "sun_beam") {
      const glowRadius = 110 + Math.sin(timeSec * 2) * 14;
      const grad = ctx.createRadialGradient(540, 520, 15, 540, 520, glowRadius * 2.4);
      grad.addColorStop(0, "rgba(234, 88, 12, 0.35)");
      grad.addColorStop(1, "rgba(234, 88, 12, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(540, 520, glowRadius * 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = this.accent;
      ctx.beginPath();
      ctx.arc(540, 520, 44, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
