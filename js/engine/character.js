import { POSES } from "../data/poses.js";
import { easeInOutCubic } from "./camera.js";

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export class CharacterRig {
  constructor(width = 1080, height = 1920) {
    this.width = width;
    this.height = height;
    this.unit = Math.min(width / 720, height / 900);
    this.ink = "#141416";
    this.paper = "#f6f1e7";
    this.accent = "#ea580c";
    this.softInk = "rgba(20, 20, 22, 0.22)";
  }

  setViewport(width, height) {
    this.width = width;
    this.height = height;
    this.unit = Math.min(width / 720, height / 900);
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
    const u = this.unit;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.fillStyle = this.paper;
    ctx.strokeStyle = this.ink;
    ctx.lineWidth = 11 * u;
    ctx.beginPath();
    ctx.arc(0, 0, 52 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = this.ink;
    const eyeY = expression === "surprised" ? -7 * u : -3 * u;
    const eyeRadius = (expression === "surprised" ? 7 : 5.2) * u;
    ctx.beginPath();
    ctx.arc(-16.5 * u, eyeY, eyeRadius, 0, Math.PI * 2);
    ctx.arc(16.5 * u, eyeY, eyeRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = this.ink;
    ctx.lineWidth = 5.5 * u;
    ctx.lineCap = "round";

    if (expression === "surprised") {
      ctx.beginPath();
      ctx.arc(-16.5 * u, -16.5 * u, 9.5 * u, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(16.5 * u, -16.5 * u, 9.5 * u, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (expression === "focused" || expression === "thinking") {
      ctx.strokeStyle = this.accent;
      ctx.beginPath();
      ctx.moveTo(-25 * u, -16.5 * u);
      ctx.lineTo(-7 * u, -12.5 * u);
      ctx.moveTo(25 * u, -16.5 * u);
      ctx.lineTo(7 * u, -12.5 * u);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-24 * u, -15 * u);
      ctx.lineTo(-8 * u, -17 * u);
      ctx.moveTo(24 * u, -15 * u);
      ctx.lineTo(8 * u, -17 * u);
      ctx.stroke();
    }

    ctx.strokeStyle = this.ink;
    ctx.lineWidth = 4.8 * u;
    if (expression === "surprised") {
      ctx.fillStyle = this.accent;
      ctx.beginPath();
      ctx.ellipse(0, 18 * u, 7.5 * u, 10.5 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (expression === "awake") {
      ctx.strokeStyle = this.accent;
      ctx.beginPath();
      ctx.arc(0, 11 * u, 15 * u, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-11 * u, 18 * u);
      ctx.quadraticCurveTo(0, 15 * u, 11 * u, 18 * u);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawProp(ctx, propType, hipX, hipY, shoulderX, shoulderY, progress, timeSec) {
    const e = easeInOutCubic(progress);
    const u = this.unit;
    const cx = this.width / 2;
    const groundY = this.height * 0.72;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (propType === "sound_waves") {
      const waveAlpha = Math.max(0.12, 0.65 - e * 0.45);
      for (let i = 1; i <= 3; i++) {
        const r = (52 + i * 36 + Math.sin(timeSec * 2 + i) * 4) * u;
        ctx.strokeStyle =
          i === 1
            ? `rgba(234, 88, 12, ${waveAlpha})`
            : `rgba(20, 20, 22, ${waveAlpha * 0.5})`;
        ctx.lineWidth = (i === 1 ? 4.8 : 2.8) * u;
        ctx.beginPath();
        ctx.arc(shoulderX + 110 * u, shoulderY - 28 * u, r, -Math.PI * 0.35, Math.PI * 0.35);
        ctx.stroke();
      }
    } else if (propType === "giant_clock") {
      const clkX = cx + 160 * u;
      const clkY = groundY - 540 * u;
      const radius = 88 * u;

      ctx.fillStyle = "rgba(246, 241, 231, 0.92)";
      ctx.strokeStyle = this.ink;
      ctx.lineWidth = 7.5 * u;
      ctx.beginPath();
      ctx.arc(clkX, clkY, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      for (let h = 0; h < 12; h++) {
        const a = (h / 12) * Math.PI * 2;
        const inner = h % 3 === 0 ? radius - 16 * u : radius - 10 * u;
        ctx.strokeStyle = h % 3 === 0 ? this.accent : this.ink;
        ctx.lineWidth = (h % 3 === 0 ? 4.8 : 2.8) * u;
        ctx.beginPath();
        ctx.moveTo(clkX + Math.cos(a) * inner, clkY + Math.sin(a) * inner);
        ctx.lineTo(clkX + Math.cos(a) * (radius - 4 * u), clkY + Math.sin(a) * (radius - 4 * u));
        ctx.stroke();
      }

      ctx.strokeStyle = this.ink;
      ctx.lineWidth = 7 * u;
      ctx.beginPath();
      ctx.moveTo(clkX, clkY);
      ctx.lineTo(clkX - 33 * u, clkY - 31 * u);
      ctx.stroke();

      ctx.strokeStyle = this.accent;
      ctx.lineWidth = 5.5 * u;
      ctx.beginPath();
      ctx.moveTo(clkX, clkY);
      ctx.lineTo(clkX + 47 * u, clkY - 36 * u);
      ctx.stroke();

      this.drawJoint(ctx, clkX, clkY, 7.5 * u, this.accent);
    } else if (propType === "motion_trail") {
      for (let i = 0; i < 4; i++) {
        const yOff = groundY - 220 * u + i * 65 * u;
        const len = (90 + (i % 2) * 45 + Math.sin(timeSec * 4 + i) * 12) * u;
        const xStart = hipX - 165 * u - i * 15 * u;
        ctx.strokeStyle = i === 1 ? this.accent : "rgba(20, 20, 22, 0.25)";
        ctx.lineWidth = (i === 1 ? 5.5 : 3.5) * u;
        ctx.beginPath();
        ctx.moveTo(xStart, yOff);
        ctx.lineTo(xStart + len, yOff);
        ctx.stroke();
      }
    } else if (propType === "hourglass") {
      const hx = cx - 185 * u;
      const hy = groundY - 500 * u;
      ctx.strokeStyle = this.ink;
      ctx.lineWidth = 6.2 * u;

      ctx.beginPath();
      ctx.moveTo(hx - 45 * u, hy - 58 * u);
      ctx.lineTo(hx + 45 * u, hy - 58 * u);
      ctx.moveTo(hx - 45 * u, hy + 58 * u);
      ctx.lineTo(hx + 45 * u, hy + 58 * u);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(hx - 35 * u, hy - 58 * u);
      ctx.lineTo(hx + 35 * u, hy - 58 * u);
      ctx.lineTo(hx + 5.5 * u, hy);
      ctx.lineTo(hx + 35 * u, hy + 58 * u);
      ctx.lineTo(hx - 35 * u, hy + 58 * u);
      ctx.lineTo(hx - 5.5 * u, hy);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = this.accent;
      ctx.beginPath();
      ctx.moveTo(hx - 29 * u, hy + 53 * u);
      ctx.lineTo(hx + 29 * u, hy + 53 * u);
      ctx.lineTo(hx + 11 * u, hy + 53 * u - e * 36 * u);
      ctx.lineTo(hx - 11 * u, hy + 53 * u - e * 36 * u);
      ctx.closePath();
      ctx.fill();

      ctx.fillRect(hx - 2 * u, hy, 4 * u, 52 * u);
    } else if (propType === "letter_note") {
      const lx = hipX + 135 * u;
      const ly = shoulderY + 30 * u + Math.sin(timeSec * 2.5) * 6 * u;
      const w = 86 * u;
      const h = 58 * u;

      ctx.fillStyle = this.paper;
      ctx.strokeStyle = this.ink;
      ctx.lineWidth = 5 * u;
      ctx.beginPath();
      ctx.rect(lx - w / 2, ly - h / 2, w, h);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = this.accent;
      ctx.lineWidth = 4 * u;
      ctx.beginPath();
      ctx.moveTo(lx - w / 2, ly - h / 2);
      ctx.lineTo(lx, ly + 4 * u);
      ctx.lineTo(lx + w / 2, ly - h / 2);
      ctx.stroke();
    } else if (propType === "sunrise_halo") {
      const sunX = cx;
      const sunY = groundY - 620 * u;
      const pulse = 1 + Math.sin(timeSec * 2.5) * 0.08;

      const grad = ctx.createRadialGradient(sunX, sunY, 14 * u, sunX, sunY, 200 * u * pulse);
      grad.addColorStop(0, "rgba(234, 88, 12, 0.36)");
      grad.addColorStop(0.55, "rgba(234, 88, 12, 0.11)");
      grad.addColorStop(1, "rgba(234, 88, 12, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 200 * u * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = this.accent;
      ctx.lineWidth = 4.8 * u;
      for (let r = 0; r < 8; r++) {
        const ang = (r / 8) * Math.PI * 2 + timeSec * 0.25;
        const innerR = 50 * u;
        const outerR = (72 + (r % 2) * 11) * u;
        ctx.beginPath();
        ctx.moveTo(sunX + Math.cos(ang) * innerR, sunY + Math.sin(ang) * innerR);
        ctx.lineTo(sunX + Math.cos(ang) * outerR, sunY + Math.sin(ang) * outerR);
        ctx.stroke();
      }

      ctx.fillStyle = this.accent;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 36 * u, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  draw(ctx, poseKey, progress, timeSec) {
    const pose = POSES[poseKey] || POSES.wake_surprise;
    const e = easeInOutCubic(progress);
    const u = this.unit;
    const cx = this.width / 2;
    const groundY = this.height * 0.72;

    const breath = Math.sin(timeSec * 2.6);
    const walkCycle = pose.walkSpeed ? Math.sin(timeSec * 6.5) : 0;

    const driftX = pose.walkSpeed
      ? lerp(-75 * u, 75 * u, e)
      : Math.sin(timeSec * 1.4) * 10 * u;

    const hipX = cx + driftX;
    const hipY = groundY - 165 * u + (pose.walkSpeed ? Math.abs(walkCycle) * 12 * u : breath * 3 * u);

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

    ctx.strokeStyle = this.softInk;
    ctx.lineWidth = 3.5 * u;
    ctx.beginPath();
    ctx.moveTo(cx - 275 * u, groundY);
    ctx.lineTo(cx + 275 * u, groundY);
    ctx.stroke();

    ctx.fillStyle = "rgba(20, 20, 22, 0.16)";
    ctx.beginPath();
    ctx.ellipse(hipX, groundY, (95 - Math.abs(walkCycle) * 14) * u, 15 * u, 0, 0, Math.PI * 2);
    ctx.fill();

    const shoulder = this.drawSegment(ctx, hipX, hipY, 162 * u, torsoAngle, 15 * u, this.ink);
    this.drawJoint(ctx, hipX, hipY, 9 * u, this.ink);

    this.drawProp(ctx, pose.prop, hipX, hipY, shoulder.x, shoulder.y, progress, timeSec);

    const lElbow = this.drawSegment(ctx, shoulder.x - 10 * u, shoulder.y + 8 * u, 86 * u, lShoulderAng, 10.5 * u, this.softInk);
    this.drawJoint(ctx, lElbow.x, lElbow.y, 5.5 * u, this.softInk);
    this.drawSegment(ctx, lElbow.x, lElbow.y, 80 * u, lElbowAng, 9 * u, this.softInk);

    const lKnee = this.drawSegment(ctx, hipX - 12 * u, hipY + 4 * u, 90 * u, lHipAng, 12.5 * u, this.softInk);
    this.drawJoint(ctx, lKnee.x, lKnee.y, 6.2 * u, this.softInk);
    this.drawSegment(ctx, lKnee.x, lKnee.y, 86 * u, lKneeAng, 11 * u, this.softInk);

    const rKnee = this.drawSegment(ctx, hipX + 12 * u, hipY + 4 * u, 90 * u, rHipAng, 14 * u, this.ink);
    this.drawJoint(ctx, rKnee.x, rKnee.y, 7 * u, this.ink);
    this.drawSegment(ctx, rKnee.x, rKnee.y, 86 * u, rKneeAng, 12 * u, this.ink);

    const rElbow = this.drawSegment(ctx, shoulder.x + 10 * u, shoulder.y + 8 * u, 86 * u, rShoulderAng, 11 * u, this.ink);
    this.drawJoint(ctx, rElbow.x, rElbow.y, 6.2 * u, this.ink);
    const rHand = this.drawSegment(ctx, rElbow.x, rElbow.y, 80 * u, rElbowAng, 9.5 * u, this.ink);
    this.drawJoint(ctx, rHand.x, rHand.y, 7 * u, this.accent);

    const neck = this.drawSegment(ctx, shoulder.x, shoulder.y, 31 * u, torsoAngle * 0.5, 11 * u, this.ink);
    const headCenterX = neck.x + Math.sin(headAngle) * 47 * u;
    const headCenterY = neck.y - Math.cos(headAngle) * 47 * u;
    this.drawFace(ctx, headCenterX, headCenterY, headAngle, pose.expression);

    ctx.restore();
  }
}
