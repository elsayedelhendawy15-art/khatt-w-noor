import { solveTwoBoneIK } from "./physics.js";
import { getDressPalette } from "../data/wardrobe.js";
import { drawCelPath, drawGroundedShadow, drawInkRect } from "./art-direction.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);

function hexFromInt(num, fallback = "#334155") {
  if (typeof num === "string") return num;
  if (typeof num === "number" && Number.isFinite(num)) {
    return `#${num.toString(16).padStart(6, "0")}`;
  }
  return fallback;
}

function darkenHex(hex, amount = 0.24) {
  if (!hex || !hex.startsWith("#") || hex.length < 7) return "#1E293B";
  const r = Math.round(parseInt(hex.slice(1, 3), 16) * (1 - amount));
  const g = Math.round(parseInt(hex.slice(3, 5), 16) * (1 - amount));
  const b = Math.round(parseInt(hex.slice(5, 7), 16) * (1 - amount));
  return `#${clamp(r, 0, 255).toString(16).padStart(2, "0")}${clamp(g, 0, 255).toString(16).padStart(2, "0")}${clamp(b, 0, 255).toString(16).padStart(2, "0")}`;
}

function getProportionsByCharacter(charState) {
  const dress = String(charState.dress || "");
  const subType = String(charState.subType || "");
  const label = String(charState.label || "");

  const isFemale = /female|abaya/.test(dress) || /امراه|فتاه|بنت/.test(label);
  const isElder = /elder|sage|al_khwarizmi/.test(subType) || /elder|sage/.test(dress) || /شيخ|حكيم/.test(label);
  const isChild = /child|kid/.test(subType) || /طفل/.test(label);
  const isRobot = subType === "robot";

  const heightMult = isChild ? 0.74 : isFemale ? 0.96 : 1.0;
  const shoulderW = isChild ? 20 : isFemale ? 21 : isElder ? 24 : 26;
  const hipW = isFemale ? 24 : 20;

  return {
    isFemale,
    isElder,
    isChild,
    isRobot,
    heightMult,
    headR: isChild ? 27 : 24,
    neckLen: isChild ? 8 : 11,
    torsoLen: 88 * heightMult,
    thighLen: 64 * heightMult,
    shinLen: 64 * heightMult,
    upperArmLen: 46 * heightMult,
    forearmLen: 44 * heightMult,
    shoulderW,
    hipW
  };
}

function drawLimbTube(ctx, x1, y1, x2, y2, thickness, fill, stroke, inkW) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Ink outer silhouette
  ctx.strokeStyle = stroke;
  ctx.lineWidth = thickness + inkW * 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Inner garment/skin fill
  ctx.strokeStyle = fill;
  ctx.lineWidth = thickness;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawShoe(ctx, x, y, dir, angle, scale, fill, stroke, inkW) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle * 0.35);
  ctx.beginPath();
  if (dir >= 0) {
    ctx.moveTo(-8 * scale, -4 * scale);
    ctx.lineTo(18 * scale, -2 * scale);
    ctx.quadraticCurveTo(24 * scale, 4 * scale, 18 * scale, 8 * scale);
    ctx.lineTo(-10 * scale, 8 * scale);
    ctx.closePath();
  } else {
    ctx.moveTo(8 * scale, -4 * scale);
    ctx.lineTo(-18 * scale, -2 * scale);
    ctx.quadraticCurveTo(-24 * scale, 4 * scale, -18 * scale, 8 * scale);
    ctx.lineTo(10 * scale, 8 * scale);
    ctx.closePath();
  }
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = inkW;
  ctx.stroke();
  ctx.restore();
}

/**
 * Renders a full articulated 2D skeletal actor with 2-bone IK limbs,
 * expressive facial rig, wardrobe silhouette, cloth motion, and interactive held props.
 * Returns bounding box in canvas pixels for framing/QA verification.
 */
export function drawArticulatedCharacter2D(
  ctx,
  charState,
  objectsMap = {},
  width = 1080,
  height = 1920,
  u = 1,
  charScale = 1.4,
  palette = {},
  timeSec = 0,
  horizonY = height * 0.74
) {
  if (!charState || charState.opacity <= 0.02) return null;

  const s = u * charScale;
  const props = getProportionsByCharacter(charState);
  const dressPalette = getDressPalette(charState.dress || "modern_casual_male");
  const ink = palette.ink || "#1B1511";
  const inkW = Math.max(1.8, 2.2 * s * 0.82);

  // World position anchored to ground (or bed elevation when lying/sitting)
  const dir = charState.facing >= 0 ? 1 : -1;
  const pose = String(charState.pose || "active_walk");
  const baseX = charState.nx * width;
  const footGroundY = charState.ny ? charState.ny * height : horizonY;

  // Dynamic wardrobe resolution (live color change when hero equips e.g. blue shirt!)
  const torsoColor = charState.wornShirtColor || hexFromInt(dressPalette.robe, "#3B5978");
  const torsoShade = darkenHex(torsoColor, 0.2);
  const cloakColor = hexFromInt(dressPalette.cloak, "#1E293B");
  const trimColor = hexFromInt(dressPalette.trim, "#EE7B30");
  const pantsColor = charState.wornShirtColor
    ? "#334155"
    : /navy|night/.test(palette.name)
    ? "#475569"
    : "#2B3648";
  const isRobe =
    !charState.wornShirtColor &&
    !/modern|hoodie|shirt/.test(charState.dress || "");

  // Procedural motion parameters
  const isLie = pose === "lie_wake" && (charState.wakeBlend ?? 0) < 0.45;
  const wakeUpBlend = pose === "lie_wake" ? clamp(charState.wakeBlend ?? 0, 0, 1) : 1;
  const isSit = pose === "sit_rest" || (pose === "lie_wake" && wakeUpBlend >= 0.45 && wakeUpBlend < 0.85);
  const isFall = pose === "fall_impact";
  const isRun = pose === "run_sprint" || pose === "war_charge";
  const isWalk =
    pose === "active_walk" ||
    pose === "exit_door" ||
    isRun ||
    Boolean(charState.isMoving);
  const isJump = pose === "jump_leap";

  const cycleFreq = isRun ? 11.5 : 6.4;
  const phase = timeSec * cycleFreq + (charState.nx || 0) * 8;
  const sinP = isWalk ? Math.sin(phase) : 0;
  const cosP = isWalk ? Math.cos(phase) : 0;
  const idleBreath = Math.sin(timeSec * 2.3) * 2.2 * s;

  // Hip & torso posture offsets
  let spineAngle = 0; // radians (0 = upright, positive = lean right)
  let hipX = baseX;
  let hipY = footGroundY - (props.thighLen + props.shinLen) * s * 0.94;
  let headTilt = 0;

  if (isLie) {
    // Lying horizontally on bed
    const bedObj = objectsMap.bed;
    const bedY = bedObj ? bedObj.ny * height - 18 * u : footGroundY - 38 * s;
    hipX = baseX - 24 * dir * s;
    hipY = bedY;
    spineAngle = -dir * 1.42 * (1 - wakeUpBlend * 1.4);
    headTilt = dir * 0.25;
  } else if (isSit) {
    hipY = footGroundY - props.shinLen * s * 0.86;
    spineAngle = dir * 0.08;
    headTilt = dir * 0.04;
  } else if (isFall) {
    hipY = footGroundY - 22 * s;
    spineAngle = -dir * 1.15;
    headTilt = dir * 0.2;
  } else {
    const bob = isWalk ? Math.abs(cosP) * (isRun ? 9 : 4.5) * s : idleBreath * 0.35;
    const jumpArc = isJump ? Math.abs(Math.sin(timeSec * 4.2)) * 46 * s : 0;
    hipY = footGroundY - (props.thighLen + props.shinLen) * s * 0.94 - bob - jumpArc;
    const leanFactor =
      isRun ? 0.24 :
      pose === "sad_slump" ? 0.26 :
      pose === "interact_object" || pose === "discover_inspect" ? 0.14 :
      pose === "fear_cower" ? -0.14 :
      isWalk ? 0.09 : 0.02;
    spineAngle = dir * leanFactor;
    if (props.isElder && !isRun) spineAngle += dir * 0.08;
    headTilt =
      pose === "sad_slump" ? dir * 0.26 :
      pose === "awakening_light" || pose === "victory_raise" ? -dir * 0.14 :
      pose === "deep_question" ? dir * 0.15 : 0;
  }

  const shoulderX = hipX + Math.sin(spineAngle) * props.torsoLen * s;
  const shoulderY = hipY - Math.cos(spineAngle) * props.torsoLen * s + (isWalk ? 0 : idleBreath * 0.4);
  const neckX = shoulderX + Math.sin(spineAngle * 0.7) * props.neckLen * s;
  const neckY = shoulderY - Math.cos(spineAngle * 0.7) * props.neckLen * s;
  const headX = neckX + Math.sin(spineAngle * 0.4 + headTilt) * (props.headR + 3) * s;
  const headY = neckY - Math.cos(spineAngle * 0.4 + headTilt) * (props.headR + 3) * s;

  // Foot targets solved via 2-bone IK so feet cleanly plant & lift!
  let lFootTarget = { x: hipX - 11 * dir * s, y: footGroundY - 6 * s };
  let rFootTarget = { x: hipX + 12 * dir * s, y: footGroundY - 6 * s };

  if (isLie) {
    lFootTarget = { x: hipX - 96 * dir * s, y: hipY + 4 * s };
    rFootTarget = { x: hipX - 92 * dir * s, y: hipY + 10 * s };
  } else if (isSit) {
    lFootTarget = { x: hipX + 42 * dir * s, y: footGroundY - 6 * s };
    rFootTarget = { x: hipX + 54 * dir * s, y: footGroundY - 6 * s };
  } else if (isFall) {
    lFootTarget = { x: hipX - 68 * dir * s, y: footGroundY - 8 * s };
    rFootTarget = { x: hipX - 44 * dir * s, y: footGroundY - 14 * s };
  } else if (isWalk) {
    const stride = (isRun ? 52 : 34) * s;
    const lift = (isRun ? 28 : 16) * s;
    lFootTarget = {
      x: hipX - sinP * stride,
      y: footGroundY - 6 * s - Math.max(0, cosP) * lift
    };
    rFootTarget = {
      x: hipX + sinP * stride,
      y: footGroundY - 6 * s - Math.max(0, -cosP) * lift
    };
  }

  const kneeBend = dir >= 0 ? -1 : 1; // knees bend forward along facing direction
  const lLegIK = solveTwoBoneIK(
    hipX - 6 * dir * s,
    hipY,
    lFootTarget.x,
    lFootTarget.y,
    props.thighLen * s,
    props.shinLen * s,
    kneeBend
  );
  const rLegIK = solveTwoBoneIK(
    hipX + 6 * dir * s,
    hipY,
    rFootTarget.x,
    rFootTarget.y,
    props.thighLen * s,
    props.shinLen * s,
    kneeBend
  );

  // Hand targets with analytical 2-bone IK + object reach
  let bHandTarget = {
    x: shoulderX - 18 * dir * s - sinP * 24 * s,
    y: shoulderY + 70 * s - Math.abs(cosP) * 8 * s
  };
  let fHandTarget = {
    x: shoulderX + 20 * dir * s + sinP * 24 * s,
    y: shoulderY + 68 * s - Math.abs(cosP) * 8 * s
  };

  if (isLie) {
    bHandTarget = { x: shoulderX - 10 * dir * s, y: shoulderY + 28 * s };
    fHandTarget = { x: shoulderX + 18 * dir * s, y: shoulderY + 18 * s };
  } else if (isSit) {
    bHandTarget = { x: hipX + 22 * dir * s, y: hipY + 8 * s };
    fHandTarget = { x: hipX + 34 * dir * s, y: hipY + 6 * s };
  } else if (pose === "victory_raise" || pose === "awakening_light") {
    fHandTarget = { x: shoulderX + 32 * dir * s, y: shoulderY - 68 * s };
    bHandTarget = { x: shoulderX - 28 * dir * s, y: shoulderY - 58 * s };
  } else if (pose === "wake_surprise") {
    fHandTarget = { x: shoulderX + 44 * dir * s, y: shoulderY - 22 * s };
    bHandTarget = { x: shoulderX - 36 * dir * s, y: shoulderY - 18 * s };
  } else if (pose === "deep_question" || pose === "dialogue_listen") {
    fHandTarget = { x: headX + 12 * dir * s, y: headY + props.headR * 0.85 * s };
  } else if (pose === "dialogue_speak") {
    const gesture = Math.sin(timeSec * 5.2) * 14 * s;
    fHandTarget = { x: shoulderX + 54 * dir * s, y: shoulderY + 16 * s + gesture };
  } else if (pose === "shield_guard" || pose === "fear_cower") {
    fHandTarget = { x: shoulderX + 46 * dir * s, y: shoulderY + 8 * s };
    bHandTarget = { x: shoulderX + 24 * dir * s, y: shoulderY + 18 * s };
  } else if (pose === "combat_strike" || pose === "sword_salute" || pose === "commander_rally") {
    fHandTarget = { x: shoulderX + 62 * dir * s, y: shoulderY - 38 * s };
  } else if (isRun) {
    fHandTarget = { x: shoulderX + (26 + sinP * 32) * dir * s, y: shoulderY + 26 * s };
    bHandTarget = { x: shoulderX - (18 + sinP * 32) * dir * s, y: shoulderY + 28 * s };
  }

  // Override front hand with precise object reach IK or held phone
  if (charState.reachX !== null && charState.reachY !== null && Number.isFinite(charState.reachX)) {
    const targetPxX = charState.reachX * width;
    const targetPxY = charState.reachY * height;
    const dx = targetPxX - shoulderX;
    const dy = targetPxY - shoulderY;
    const maxArm = (props.upperArmLen + props.forearmLen) * s * 0.96;
    const dist = Math.hypot(dx, dy) || 1;
    const clampDist = Math.min(dist, maxArm);
    fHandTarget = {
      x: shoulderX + (dx / dist) * clampDist,
      y: shoulderY + (dy / dist) * clampDist
    };
  } else if (charState.heldItem === "phone") {
    fHandTarget = {
      x: shoulderX + 46 * dir * s,
      y: shoulderY + 10 * s + Math.sin(timeSec * 2.5) * 2 * s
    };
  }

  const elbowBend = dir >= 0 ? 1 : -1;
  const bArmIK = solveTwoBoneIK(
    shoulderX - 6 * dir * s,
    shoulderY + 8 * s,
    bHandTarget.x,
    bHandTarget.y,
    props.upperArmLen * s,
    props.forearmLen * s,
    elbowBend
  );
  const fArmIK = solveTwoBoneIK(
    shoulderX + 6 * dir * s,
    shoulderY + 8 * s,
    fHandTarget.x,
    fHandTarget.y,
    props.upperArmLen * s,
    props.forearmLen * s,
    elbowBend
  );

  ctx.save();
  ctx.globalAlpha = clamp(charState.opacity, 0, 1);

  // 1. Grounded elliptical contact shadow
  if (!isLie) {
    drawGroundedShadow(ctx, baseX, footGroundY + 4 * s, 36 * s, 9 * s, 0.25);
  }

  // 2. Back leg (slightly shaded for clear 2D depth separation)
  const legW = 14 * s;
  const armW = 11 * s;
  const backPants = darkenHex(pantsColor, 0.22);
  const backSleeve = darkenHex(torsoColor, 0.25);
  const skinColor = palette.skin || "#E6BC98";
  const skinShade = palette.skinShade || "#CFA07A";

  if (!isRobe || isSit || isLie) {
    drawLimbTube(ctx, hipX - 6 * dir * s, hipY, lLegIK.jointX, lLegIK.jointY, legW, backPants, ink, inkW * 0.85);
    drawLimbTube(ctx, lLegIK.jointX, lLegIK.jointY, lLegIK.endX, lLegIK.endY, legW * 0.88, backPants, ink, inkW * 0.85);
    drawShoe(ctx, lLegIK.endX, lLegIK.endY, dir, isWalk ? sinP * 0.25 : 0, s, "#1E293B", ink, inkW * 0.85);
  } else {
    drawLimbTube(ctx, lLegIK.jointX, lLegIK.jointY + 12 * s, lLegIK.endX, lLegIK.endY, legW * 0.72, backPants, ink, inkW * 0.8);
    drawShoe(ctx, lLegIK.endX, lLegIK.endY, dir, isWalk ? sinP * 0.2 : 0, s, "#3E2718", ink, inkW * 0.85);
  }

  // 3. Back arm + hand
  drawLimbTube(ctx, shoulderX - 6 * dir * s, shoulderY + 8 * s, bArmIK.jointX, bArmIK.jointY, armW, backSleeve, ink, inkW * 0.85);
  drawLimbTube(ctx, bArmIK.jointX, bArmIK.jointY, bArmIK.endX, bArmIK.endY, armW * 0.85, backSleeve, ink, inkW * 0.85);
  ctx.beginPath();
  ctx.arc(bArmIK.endX, bArmIK.endY, 6.5 * s, 0, Math.PI * 2);
  ctx.fillStyle = skinShade;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = inkW * 0.8;
  ctx.stroke();

  // 4. Secondary cloth/cloak/scarf tail trailing smoothly behind shoulders
  if (!isRobe && /hoodie|bedouin|armor|bisht/.test(charState.dress || "")) {
    const sway = Math.sin(timeSec * 3.8 + baseX * 0.01) * (isRun ? 14 : 6) * s - dir * (isRun ? 22 : 10) * s;
    drawCelPath(
      ctx,
      (c) => {
        c.moveTo(shoulderX - 10 * dir * s, shoulderY + 4 * s);
        c.quadraticCurveTo(shoulderX - 24 * dir * s + sway * 0.5, hipY - 12 * s, hipX - 26 * dir * s + sway, hipY + 34 * s);
        c.lineTo(hipX - 6 * dir * s, hipY + 26 * s);
        c.closePath();
      },
      { fill: cloakColor, stroke: ink, lineWidth: inkW * 0.85 }
    );
  }

  // 5. Front leg (when wearing trousers/modern clothes, drawn behind lower coat hem or cleanly jointed)
  if (!isRobe || isSit || isLie) {
    drawLimbTube(ctx, hipX + 6 * dir * s, hipY, rLegIK.jointX, rLegIK.jointY, legW, pantsColor, ink, inkW * 0.9);
    drawLimbTube(ctx, rLegIK.jointX, rLegIK.jointY, rLegIK.endX, rLegIK.endY, legW * 0.9, pantsColor, ink, inkW * 0.9);
    drawShoe(ctx, rLegIK.endX, rLegIK.endY, dir, isWalk ? -sinP * 0.25 : 0, s, "#0F172A", ink, inkW * 0.9);
  }

  // 6. Articulated Torso / Garment silhouette
  const shW = props.shoulderW * s;
  const hpW = props.hipW * s;
  const perpX = Math.cos(spineAngle);
  const perpY = Math.sin(spineAngle);

  if (isRobe) {
    const robeBotY = isSit ? hipY + 24 * s : isLie ? hipY + 10 * s : footGroundY - 18 * s;
    const hemSpread = (isWalk ? 36 + Math.abs(sinP) * 12 : 34) * s;
    drawCelPath(
      ctx,
      (c) => {
        c.moveTo(shoulderX - perpX * shW, shoulderY - perpY * shW);
        c.lineTo(shoulderX + perpX * shW, shoulderY + perpY * shW);
        c.quadraticCurveTo(hipX + perpX * (hpW + 6 * s), hipY, baseX + hemSpread, robeBotY);
        c.lineTo(baseX - hemSpread, robeBotY);
        c.quadraticCurveTo(hipX - perpX * (hpW + 6 * s), hipY, shoulderX - perpX * shW, shoulderY - perpY * shW);
        c.closePath();
      },
      {
        fill: torsoColor,
        shade: torsoShade,
        stroke: ink,
        lineWidth: inkW,
        bounds: { x: shoulderX - shW - 14 * s, y: shoulderY, w: (shW + 18 * s) * 2, h: robeBotY - shoulderY }
      }
    );
    // Decorative robe sash / trim band
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(hipX - perpX * hpW * 0.92, hipY - 2 * s);
    ctx.lineTo(hipX + perpX * hpW * 0.92, hipY + 2 * s);
    ctx.stroke();

    // Visible front sandal/foot emerging under robe hem
    if (!isSit && !isLie) {
      drawShoe(ctx, rLegIK.endX, rLegIK.endY, dir, isWalk ? -sinP * 0.2 : 0, s, "#4A2E1B", ink, inkW * 0.85);
    }
  } else {
    // Modern tailored shirt/jacket torso with waist taper & crisp collar + belt
    drawCelPath(
      ctx,
      (c) => {
        c.moveTo(shoulderX - perpX * shW, shoulderY - perpY * shW);
        c.lineTo(shoulderX + perpX * shW, shoulderY + perpY * shW);
        c.lineTo(hipX + perpX * hpW, hipY + 12 * s);
        c.lineTo(hipX - perpX * hpW, hipY + 12 * s);
        c.closePath();
      },
      {
        fill: torsoColor,
        shade: torsoShade,
        stroke: ink,
        lineWidth: inkW,
        bounds: { x: shoulderX - shW, y: shoulderY, w: shW * 2, h: hipY - shoulderY + 12 * s }
      }
    );
    // Crisp shirt collar & button placket
    ctx.strokeStyle = "#F8FAFC";
    ctx.lineWidth = Math.max(1.5, 2.2 * s);
    ctx.beginPath();
    ctx.moveTo(shoulderX - 9 * s, shoulderY + 2 * s);
    ctx.lineTo(shoulderX + 2 * dir * s, shoulderY + 15 * s);
    ctx.lineTo(shoulderX + 10 * s, shoulderY + 2 * s);
    ctx.stroke();

    // Belt line
    drawInkRect(
      ctx,
      hipX - hpW * 0.96,
      hipY + 2 * s,
      hpW * 1.92,
      7 * s,
      "#1E293B",
      ink,
      inkW * 0.7,
      2 * s
    );
  }

  // 7. Neck + Articulated Head + Expressive Facial Rig
  drawLimbTube(ctx, shoulderX, shoulderY + 2 * s, neckX, neckY, 12 * s, skinShade, ink, inkW * 0.75);

  const r = props.headR * s;
  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(spineAngle * 0.35 + headTilt);

  if (props.isRobot) {
    drawInkRect(ctx, -r, -r, r * 2, r * 1.9, "#64748B", ink, inkW, 8 * s, "#475569");
    drawInkRect(ctx, -r * 0.65, -r * 0.35, r * 1.3, r * 0.55, "#0F172A", ink, inkW * 0.7, 4 * s);
    drawInkRect(ctx, -r * 0.5, -r * 0.22, r * 1.0, r * 0.28, "#38BDF8", null, 0, 2 * s);
  } else {
    // Back hijab/hair silhouette if female or hooded
    if (charState.dress === "abaya" || /hijab|arab_.*_female/.test(charState.dress || "")) {
      ctx.beginPath();
      ctx.arc(-2 * dir * s, 2 * s, r * 1.28, 0, Math.PI * 2);
      ctx.fillStyle = cloakColor;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = inkW;
      ctx.stroke();
    }

    // Face oval with cel-shaded cheek tone
    drawCelPath(
      ctx,
      (c) => {
        c.ellipse(0, 0, r * 0.96, r * 1.04, 0, 0, Math.PI * 2);
      },
      {
        fill: skinColor,
        shade: skinShade,
        stroke: ink,
        lineWidth: inkW,
        bounds: { x: -r, y: -r * 1.05, w: r * 2, h: r * 2.1 }
      }
    );

    // Subtle ear on back profile side
    ctx.beginPath();
    ctx.arc(-dir * r * 0.9, 2 * s, 4.5 * s, 0, Math.PI * 2);
    ctx.fillStyle = skinShade;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = inkW * 0.7;
    ctx.stroke();

    // Gaze offset toward active world object (normalized within face)
    let gazeX = 5.5 * dir * s;
    let gazeY = 0;
    if (charState.gazeTargetX !== null && charState.gazeTargetY !== null && Number.isFinite(charState.gazeTargetX)) {
      const dx = charState.gazeTargetX * width - headX;
      const dy = charState.gazeTargetY * height - headY;
      const d = Math.hypot(dx, dy) || 1;
      gazeX = clamp((dx / d) * 7.5 * s, -7.5 * s, 7.5 * s);
      gazeY = clamp((dy / d) * 5.0 * s, -5.0 * s, 5.0 * s);
    }

    // Ambient blue phone light reflection on face when holding glowing smartphone!
    if (charState.heldItem === "phone") {
      const phoneGlow = ctx.createRadialGradient(gazeX * 1.1, 4 * s, 2 * s, gazeX, 4 * s, r * 1.1);
      phoneGlow.addColorStop(0, "rgba(56, 189, 248, 0.36)");
      phoneGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = phoneGlow;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eyes (3/4 profile two eyes for natural animated character readability)
    const exp = String(charState.expression || "neutral");
    const blink = timeSec % 3.8 > 3.64 || isLie;
    const eyeY = -2 * s + gazeY * 0.55;
    const nearEyeX = gazeX * 0.85 + 4 * dir * s;
    const farEyeX = gazeX * 0.85 - 5.5 * dir * s;

    for (const ex of [farEyeX, nearEyeX]) {
      const isNear = ex === nearEyeX;
      const ew = (isNear ? 4.4 : 3.6) * s;
      const eh = (exp === "surprise" || exp === "fear" ? 5.6 : 4.2) * s;
      if (blink) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = Math.max(1.6, 2.2 * s);
        ctx.beginPath();
        ctx.moveTo(ex - ew, eyeY);
        ctx.quadraticCurveTo(ex, eyeY + 2 * s, ex + ew, eyeY);
        ctx.stroke();
      } else {
        // Sclera
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, ew, eh, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = Math.max(1.1, 1.3 * s);
        ctx.stroke();
        // Iris + pupil tracking gaze
        ctx.fillStyle = "#18120F";
        ctx.beginPath();
        ctx.arc(ex + gazeX * 0.18, eyeY + gazeY * 0.2, ew * 0.56, 0, Math.PI * 2);
        ctx.fill();
        // Catchlight glint
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(ex + gazeX * 0.18 + 1.1 * s, eyeY + gazeY * 0.2 - 1.2 * s, 1.2 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      // Expressive Eyebrows
      const browTilt =
        exp === "angry" || exp === "determined" ? (ex === nearEyeX ? -0.32 : 0.22) * dir :
        exp === "sad" || exp === "fear" ? (ex === nearEyeX ? 0.28 : -0.22) * dir :
        exp === "surprise" ? -0.15 : 0;
      const browLift = exp === "surprise" ? -9 * s : exp === "angry" ? -6 * s : -7.5 * s;
      ctx.strokeStyle = props.isElder ? "#CBD5E1" : "#1B1511";
      ctx.lineWidth = Math.max(1.6, 2.4 * s);
      ctx.beginPath();
      ctx.moveTo(ex - ew, eyeY + browLift - browTilt * 4 * s);
      ctx.lineTo(ex + ew, eyeY + browLift + browTilt * 4 * s);
      ctx.stroke();
    }

    // Subtle nose bridge
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1.2, 1.6 * s);
    ctx.beginPath();
    ctx.moveTo(gazeX * 0.7 + 2 * dir * s, -1 * s);
    ctx.lineTo(gazeX * 0.7 + 5 * dir * s, 5 * s);
    ctx.lineTo(gazeX * 0.7 + 1.5 * dir * s, 6 * s);
    ctx.stroke();

    // Expressive Mouth & Animated Speech
    const mouthX = gazeX * 0.55 + 1 * dir * s;
    const mouthY = 11.5 * s;
    ctx.strokeStyle = "#7C2D12";
    ctx.lineWidth = Math.max(1.4, 2.0 * s);
    if (pose === "dialogue_speak") {
      const openH = (2.5 + Math.abs(Math.sin(timeSec * 12)) * 3.8) * s;
      ctx.fillStyle = "#991B1B";
      ctx.beginPath();
      ctx.ellipse(mouthX, mouthY, 4.5 * s, openH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (exp === "surprise" || exp === "fear") {
      ctx.fillStyle = "#7F1D1D";
      ctx.beginPath();
      ctx.ellipse(mouthX, mouthY + 1 * s, 3.6 * s, 4.4 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (exp === "joy") {
      ctx.beginPath();
      ctx.arc(mouthX, mouthY - 2 * s, 5.5 * s, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (exp === "sad") {
      ctx.beginPath();
      ctx.arc(mouthX, mouthY + 5 * s, 5 * s, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(mouthX - 4 * s, mouthY);
      ctx.quadraticCurveTo(mouthX, mouthY + 1.5 * s, mouthX + 4.5 * s, mouthY - 0.5 * s);
      ctx.stroke();
    }

    // Elder beard
    if (props.isElder) {
      ctx.fillStyle = "#E2E8F0";
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, r * 0.45);
      ctx.quadraticCurveTo(dir * r * 0.2, r * 1.45, dir * r * 0.68, r * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = inkW * 0.7;
      ctx.stroke();
    }

    // Hair or Cultural Headgear
    if (charState.dress === "armor") {
      // War helmet with nasal guard
      ctx.fillStyle = "#94A3B8";
      ctx.beginPath();
      ctx.arc(0, -4 * s, r * 1.08, Math.PI * 0.92, Math.PI * 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = inkW;
      ctx.stroke();
    } else if (props.isElder || /classical|bedouin|bisht|sage/.test(charState.dress || "")) {
      // Traditional turban / keffiyeh wrap + agal
      ctx.fillStyle = props.isElder ? "#F8FAFC" : "#FAF6F0";
      ctx.beginPath();
      ctx.ellipse(-1 * dir * s, -r * 0.58, r * 1.14, r * 0.58, -0.08 * dir, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = inkW * 0.85;
      ctx.stroke();
      if (!props.isElder) {
        // Black agal band
        ctx.strokeStyle = "#18120F";
        ctx.lineWidth = 4.2 * s;
        ctx.beginPath();
        ctx.moveTo(-r * 0.95, -r * 0.62);
        ctx.lineTo(r * 0.95, -r * 0.54);
        ctx.stroke();
      }
    } else if (!props.isFemale) {
      // Modern clean sculpted hair
      ctx.fillStyle = "#1E293B";
      ctx.beginPath();
      ctx.arc(0, -r * 0.25, r * 1.03, Math.PI * 0.98, Math.PI * 2.02);
      ctx.quadraticCurveTo(r * 0.3 * dir, -r * 0.52, -r * 0.85 * dir, -r * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = inkW * 0.75;
      ctx.stroke();
    }
  }
  ctx.restore();

  // 8. Front Interactive Arm + Wristwatch + Held Phone / Sword / Shirt
  drawLimbTube(ctx, shoulderX + 6 * dir * s, shoulderY + 8 * s, fArmIK.jointX, fArmIK.jointY, armW, torsoColor, ink, inkW * 0.9);
  drawLimbTube(ctx, fArmIK.jointX, fArmIK.jointY, fArmIK.endX, fArmIK.endY, armW * 0.86, torsoColor, ink, inkW * 0.9);

  // Visible Wristwatch on front wrist once equipped!
  if (charState.hasWristwatch) {
    const wx = lerp(fArmIK.jointX, fArmIK.endX, 0.82);
    const wy = lerp(fArmIK.jointY, fArmIK.endY, 0.82);
    drawInkRect(ctx, wx - 5 * s, wy - 5 * s, 10 * s, 10 * s, "#FACC15", ink, inkW * 0.7, 3 * s);
  }

  // Front articulated hand
  ctx.beginPath();
  ctx.arc(fArmIK.endX, fArmIK.endY, 7 * s, 0, Math.PI * 2);
  ctx.fillStyle = skinColor;
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = inkW * 0.85;
  ctx.stroke();

  // Handheld Smartphone with crisp screen + cyan glow
  if (charState.heldItem === "phone") {
    const vib = objectsMap.phone?.vibrateOffset ? objectsMap.phone.vibrateOffset * width : 0;
    const px = fArmIK.endX + 4 * dir * s + vib;
    const py = fArmIK.endY - 12 * s;
    const screenGlow = ctx.createRadialGradient(px, py, 2 * s, px, py, 44 * s);
    screenGlow.addColorStop(0, "rgba(56, 189, 248, 0.45)");
    screenGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = screenGlow;
    ctx.beginPath();
    ctx.arc(px, py, 44 * s, 0, Math.PI * 2);
    ctx.fill();

    drawInkRect(ctx, px - 8 * s, py - 15 * s, 16 * s, 28 * s, "#0F172A", ink, inkW * 0.75, 3 * s);
    drawInkRect(ctx, px - 6 * s, py - 12 * s, 12 * s, 21 * s, "#38BDF8", null, 0, 2 * s);
    // UI lines on lit screen
    ctx.fillStyle = "#E0F2FE";
    ctx.fillRect(px - 4 * s, py - 8 * s, 8 * s, 2.5 * s);
    ctx.fillRect(px - 4 * s, py - 3 * s, 6 * s, 2.5 * s);
  } else if (charState.heldItem === "shirt_item") {
    const gx = fArmIK.endX + 4 * dir * s;
    const gy = fArmIK.endY + 12 * s;
    const garmentCol = objectsMap.shirt_item?.color || "#2563EB";
    drawCelPath(
      ctx,
      (c) => {
        c.moveTo(gx - 12 * s, gy - 14 * s);
        c.lineTo(gx + 12 * s, gy - 14 * s);
        c.lineTo(gx + 22 * s, gy - 4 * s);
        c.lineTo(gx + 16 * s, gy + 4 * s);
        c.lineTo(gx + 13 * s, gy - 2 * s);
        c.lineTo(gx + 14 * s, gy + 24 * s);
        c.lineTo(gx - 14 * s, gy + 24 * s);
        c.lineTo(gx - 13 * s, gy - 2 * s);
        c.lineTo(gx - 16 * s, gy + 4 * s);
        c.lineTo(gx - 22 * s, gy - 4 * s);
        c.closePath();
      },
      { fill: garmentCol, shade: darkenHex(garmentCol, 0.2), stroke: ink, lineWidth: inkW * 0.8 }
    );
  }

  ctx.restore();

  const topY = headY - r * 1.2;
  const botY = footGroundY;
  const boxH = Math.max(10, botY - topY);
  return {
    x: baseX - 42 * s,
    y: topY,
    w: 84 * s,
    h: boxH,
    heightRatio: boxH / Math.max(1, height),
    head: { x: headX, y: headY },
    hand: { x: fArmIK.endX, y: fArmIK.endY }
  };
}
