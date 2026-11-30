import { PhysicsSystem } from "./physics.js";

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export class CharacterRig {
  constructor() {
    this.primaryColor = "#14110F";
    this.accentColor = "#EE7B30";
    this.physics = new PhysicsSystem();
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

  drawGarment(ctx, dressId, phys, u, isDark) {
    const ink = isDark ? "#F3E8DA" : this.primaryColor;
    const accent = this.accentColor;
    const hipX = phys.hip.x;
    const hipY = phys.hip.y;
    const shoulderX = phys.shoulder.x;
    const shoulderY = phys.shoulder.y;
    const sway = phys.sinP * 7 * u;

    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(2, 2.5 * u);
    ctx.strokeStyle = ink;

    if (dressId === "armor") {
      const waistY = hipY + 24 * u;
      const topL = shoulderX - 20 * u;
      const topR = shoulderX + 20 * u;
      const botL = hipX - 21 * u + sway * 0.35;
      const botR = hipX + 21 * u + sway * 0.35;

      ctx.beginPath();
      ctx.moveTo(topL, shoulderY + 2 * u);
      ctx.lineTo(topR, shoulderY + 2 * u);
      ctx.lineTo(botR, waistY);
      ctx.lineTo(botL, waistY);
      ctx.closePath();
      ctx.fillStyle = isDark ? "#334155" : "#8D99AE";
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(topL - 2 * u, shoulderY + 6 * u, 9 * u, Math.PI * 0.7, Math.PI * 1.65);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(topR + 2 * u, shoulderY + 6 * u, 9 * u, Math.PI * 1.35, Math.PI * 2.3);
      ctx.stroke();

      this.strokeSeg(ctx, botL, waistY - 4 * u, botR, waistY - 4 * u, 3.2 * u, accent);
    } else if (dressId === "abaya") {
      const hemY = hipY + 84 * u;
      const topL = shoulderX - 19 * u;
      const topR = shoulderX + 19 * u;
      const tailNode = phys.clothNodes[phys.clothNodes.length - 1] || { x: hipX, y: hemY };
      const botL = hipX - 32 * u + (tailNode.x - hipX) * 0.55;
      const botR = hipX + 32 * u + (tailNode.x - hipX) * 0.55;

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
      const botL = hipX - 18 * u + sway * 0.3;
      const botR = hipX + 18 * u + sway * 0.3;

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
      const botL = hipX - 17 * u + sway * 0.25;
      const botR = hipX + 17 * u + sway * 0.25;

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
      const hemY = hipY + 78 * u;
      const topL = shoulderX - 16 * u;
      const topR = shoulderX + 16 * u;
      const botL = hipX - 24 * u + sway * 0.45;
      const botR = hipX + 24 * u + sway * 0.45;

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

  drawHeadAndArchetype(ctx, phys, archetype, poseId, time, u, isDark) {
    const ink = isDark ? "#F3E8DA" : this.primaryColor;
    const accent = this.accentColor;
    const r = 22 * u;

    ctx.save();
    ctx.translate(phys.head.x, phys.head.y);
    ctx.rotate(phys.headTiltRad);

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? "#151D2B" : "#1B1714";
    ctx.fill();
    ctx.lineWidth = Math.max(2, 2.4 * u);
    ctx.strokeStyle = ink;
    ctx.stroke();

    if (
      archetype === "salah_al_din" ||
      archetype === "khalid_bn_waleed" ||
      archetype === "tariq_bn_ziyad" ||
      archetype === "qutuz"
    ) {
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
      ctx.beginPath();
      ctx.arc(0, -r * 0.55, r * 0.95, Math.PI * 1.0, Math.PI * 2.0);
      ctx.fillStyle = isDark ? "#E2E8F0" : "#F5EFE6";
      ctx.fill();
      ctx.stroke();

      this.strokeSeg(ctx, -r * 0.9, -r * 0.45, -r * 1.45, r * 0.35, 3 * u, accent);
    } else {
      ctx.beginPath();
      ctx.arc(0, -r * 0.35, r * 0.72, Math.PI * 1.05, Math.PI * 1.95);
      ctx.fillStyle = isDark ? "#F3E8DA" : "#FAF6F0";
      ctx.fill();
      ctx.stroke();
    }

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

  drawProp(ctx, poseId, cx, cy, phys, u, t, isDark) {
    const ink = isDark ? "#F3E8DA" : this.primaryColor;
    const accent = this.accentColor;

    ctx.save();
    ctx.lineWidth = Math.max(2, 2.5 * u);
    ctx.strokeStyle = ink;

    if (poseId === "commander_rally" || poseId === "victory_raise") {
      const poleX = cx + 66 * u;
      const topY = cy - 242 * u + (phys.shoulder.y - (cy - 164 * u));
      const botY = cy - 65 * u;
      this.strokeSeg(ctx, poleX, botY, poleX, topY, 3.2 * u, ink);

      const n1 = phys.bannerNodes[1] || { x: poleX + 22 * u, y: topY + 6 * u };
      const n2 = phys.bannerNodes[2] || { x: poleX + 46 * u, y: topY + 12 * u };
      const n3 = phys.bannerNodes[3] || { x: poleX + 70 * u, y: topY + 18 * u };

      ctx.beginPath();
      ctx.moveTo(poleX, topY);
      ctx.quadraticCurveTo(n1.x, n1.y - 8 * u, n3.x, n3.y + 8 * u);
      ctx.lineTo(n3.x - 6 * u, n3.y + 42 * u);
      ctx.quadraticCurveTo(n2.x, n2.y + 34 * u, poleX, topY + 42 * u);
      ctx.closePath();
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.stroke();
    } else if (poseId === "sword_salute") {
      const x1 = phys.rHand.x;
      const y1 = phys.rHand.y;
      const x2 = x1 + 52 * u;
      const y2 = y1 - 115 * u;
      this.strokeSeg(ctx, x1, y1, x2, y2, 3.6 * u, ink);
      this.strokeSeg(ctx, x1 - 12 * u, y1 - 6 * u, x1 + 14 * u, y1 + 6 * u, 3 * u, accent);
    } else if (poseId === "shield_guard") {
      const sx = phys.lHand.x + 12 * u;
      const sy = phys.lHand.y;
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
      const bx = phys.lHand.x + 8 * u;
      const by = phys.lHand.y;
      ctx.beginPath();
      ctx.arc(bx, by, 38 * u, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.4 * u;
      ctx.stroke();

      this.strokeSeg(ctx, phys.rHand.x, phys.rHand.y, bx + 48 * u, by, 2.4 * u, ink);
    } else if (poseId === "war_charge") {
      for (let i = 0; i < 4; i++) {
        const lx = cx - (95 + i * 26) * u;
        const ly = cy - (65 + i * 34) * u;
        this.strokeSeg(ctx, lx, ly, lx - 48 * u, ly, 2.6 * u, i % 2 === 0 ? accent : ink, 0.8);
      }
    } else if (poseId === "siege_watch") {
      const wx = cx + 125 * u;
      const wy = cy - 140 * u;
      ctx.strokeRect(wx - 16 * u, wy - 45 * u, 32 * u, 45 * u);
      this.strokeSeg(ctx, wx, wy - 45 * u, wx, wy - 85 * u, 2.5 * u, ink);
      this.strokeSeg(ctx, wx, wy - 85 * u, wx + 28 * u, wy - 72 * u, 2.5 * u, accent);
    } else if (poseId === "scholar_scroll" || poseId === "strategist_plan") {
      const mx = phys.rHand.x + 22 * u;
      const my = phys.rHand.y - 6 * u;
      ctx.fillStyle = isDark ? "#233044" : "#FFFDF9";
      ctx.fillRect(mx - 26 * u, my - 18 * u, 52 * u, 36 * u);
      ctx.strokeRect(mx - 26 * u, my - 18 * u, 52 * u, 36 * u);
      this.strokeSeg(ctx, mx - 16 * u, my - 6 * u, mx + 16 * u, my - 6 * u, 1.8 * u, accent);
      this.strokeSeg(ctx, mx - 16 * u, my + 5 * u, mx + 10 * u, my + 5 * u, 1.8 * u, ink);
    } else if (poseId === "sentinel_stand") {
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
      const mx = phys.rHand.x + 22 * u;
      const my = phys.rHand.y - 4 * u;
      ctx.fillStyle = isDark ? "#1E293B" : "#FFFDF9";
      ctx.fillRect(mx - 24 * u, my - 16 * u, 48 * u, 32 * u);
      ctx.strokeRect(mx - 24 * u, my - 16 * u, 48 * u, 32 * u);
    } else if (poseId === "deep_question") {
      const qx = phys.head.x + 68 * u;
      const qy = phys.head.y - 36 * u + phys.sinP * 5 * u;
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

    const phys = this.physics.step({ x, y, scale, poseId, time });
    const u = phys.u;
    const ink = isDark ? "#F3E8DA" : this.primaryColor;

    ctx.save();

    const legThick = Math.max(4, 6.5 * u);
    this.strokeSeg(ctx, phys.hip.x - 5 * u, phys.hipJointY, phys.lLegIK.jointX, phys.lLegIK.jointY, legThick, ink);
    this.strokeSeg(ctx, phys.lLegIK.jointX, phys.lLegIK.jointY, phys.lLegIK.endX, phys.lLegIK.endY, legThick, ink);
    this.strokeSeg(
      ctx,
      phys.lLegIK.endX - 6 * u,
      phys.lLegIK.endY,
      phys.lLegIK.endX + 12 * u,
      phys.lLegIK.endY,
      legThick,
      ink
    );

    const backLegInk = isDark ? "#CBD5E1" : "#2D2622";
    this.strokeSeg(ctx, phys.hip.x + 5 * u, phys.hipJointY, phys.rLegIK.jointX, phys.rLegIK.jointY, legThick, backLegInk);
    this.strokeSeg(ctx, phys.rLegIK.jointX, phys.rLegIK.jointY, phys.rLegIK.endX, phys.rLegIK.endY, legThick, backLegInk);
    this.strokeSeg(
      ctx,
      phys.rLegIK.endX - 6 * u,
      phys.rLegIK.endY,
      phys.rLegIK.endX + 12 * u,
      phys.rLegIK.endY,
      legThick,
      backLegInk
    );

    const armThick = Math.max(3.5, 5.5 * u);
    this.strokeSeg(
      ctx,
      phys.shoulder.x - 12 * u,
      phys.shoulder.y + 8 * u,
      phys.lArmIK.jointX,
      phys.lArmIK.jointY,
      armThick,
      ink
    );
    this.strokeSeg(ctx, phys.lArmIK.jointX, phys.lArmIK.jointY, phys.lArmIK.endX, phys.lArmIK.endY, armThick, ink);

    this.strokeSeg(
      ctx,
      phys.shoulder.x + 12 * u,
      phys.shoulder.y + 8 * u,
      phys.rArmIK.jointX,
      phys.rArmIK.jointY,
      armThick,
      ink
    );
    this.strokeSeg(ctx, phys.rArmIK.jointX, phys.rArmIK.jointY, phys.rArmIK.endX, phys.rArmIK.endY, armThick, ink);

    this.drawGarment(ctx, dressId, phys, u, isDark);
    this.drawHeadAndArchetype(ctx, phys, archetype, poseId, time, u, isDark);
    this.drawProp(ctx, poseId, x, y, phys, u, time, isDark);

    ctx.restore();
  }
}
