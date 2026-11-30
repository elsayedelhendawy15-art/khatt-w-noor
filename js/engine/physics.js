function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * clamp(t, 0, 1);
}

export class Spring2D {
  constructor(options = {}) {
    this.x = options.x ?? 0;
    this.y = options.y ?? 0;
    this.vx = options.vx ?? 0;
    this.vy = options.vy ?? 0;
    this.targetX = this.x;
    this.targetY = this.y;
    this.stiffness = options.stiffness ?? 170;
    this.damping = options.damping ?? 18;
    this.mass = options.mass ?? 1;
    this.initialized = false;
  }

  setTarget(tx, ty, snapIfFirst = true) {
    this.targetX = tx;
    this.targetY = ty;
    if (!this.initialized && snapIfFirst) {
      this.x = tx;
      this.y = ty;
      this.vx = 0;
      this.vy = 0;
      this.initialized = true;
    }
  }

  step(dt, externalForceX = 0, externalForceY = 0) {
    const safeDt = clamp(dt, 0.001, 0.05);
    const subSteps = 3;
    const h = safeDt / subSteps;
    const invMass = 1 / Math.max(0.15, this.mass);

    for (let s = 0; s < subSteps; s++) {
      const fx = (this.targetX - this.x) * this.stiffness - this.vx * this.damping + externalForceX;
      const fy = (this.targetY - this.y) * this.stiffness - this.vy * this.damping + externalForceY;

      this.vx += fx * invMass * h;
      this.vy += fy * invMass * h;

      this.x += this.vx * h;
      this.y += this.vy * h;
    }

    return { x: this.x, y: this.y, vx: this.vx, vy: this.vy };
  }
}

export class PendulumChain {
  constructor(segments = 3, length = 18, options = {}) {
    this.length = length;
    this.gravity = options.gravity ?? 420;
    this.damping = options.damping ?? 0.92;
    this.nodes = Array.from({ length: segments + 1 }, (_, i) => ({
      x: 0,
      y: i * length,
      oldX: 0,
      oldY: i * length
    }));
  }

  update(anchorX, anchorY, dt, windX = 0, windY = 0) {
    const safeDt = clamp(dt, 0.001, 0.04);
    const root = this.nodes[0];
    root.x = anchorX;
    root.y = anchorY;
    root.oldX = anchorX;
    root.oldY = anchorY;

    for (let i = 1; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      const vx = (n.x - n.oldX) * this.damping;
      const vy = (n.y - n.oldY) * this.damping;

      n.oldX = n.x;
      n.oldY = n.y;

      n.x += vx + windX * safeDt * safeDt;
      n.y += vy + (this.gravity + windY) * safeDt * safeDt;
    }

    const iterations = 4;
    for (let iter = 0; iter < iterations; iter++) {
      this.nodes[0].x = anchorX;
      this.nodes[0].y = anchorY;

      for (let i = 0; i < this.nodes.length - 1; i++) {
        const a = this.nodes[i];
        const b = this.nodes[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        const diff = (dist - this.length) / dist;

        if (i === 0) {
          b.x -= dx * diff;
          b.y -= dy * diff;
        } else {
          a.x += dx * diff * 0.4;
          a.y += dy * diff * 0.4;
          b.x -= dx * diff * 0.6;
          b.y -= dy * diff * 0.6;
        }
      }
    }

    return this.nodes;
  }
}

export function solveTwoBoneIK(ax, ay, bx, by, len1, len2, bendSign = 1) {
  const dx = bx - ax;
  const dy = by - ay;
  const rawDist = Math.hypot(dx, dy) || 0.0001;
  const maxReach = Math.max(2, (len1 + len2) * 0.99);
  const minReach = Math.abs(len1 - len2) + 0.5;
  const dist = clamp(rawDist, minReach, maxReach);

  const dirX = dx / rawDist;
  const dirY = dy / rawDist;
  const endX = ax + dirX * dist;
  const endY = ay + dirY * dist;

  const cosA = clamp((len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  const perpX = -dirY * bendSign;
  const perpY = dirX * bendSign;

  const jointX = ax + (dirX * cosA + perpX * sinA) * len1;
  const jointY = ay + (dirY * cosA + perpY * sinA) * len1;

  return {
    jointX,
    jointY,
    endX,
    endY
  };
}

export class PhysicsSystem {
  constructor() {
    this.phase = 0;
    this.lastTime = null;
    this.intensity = 1.0;

    this.hipSpring = new Spring2D({ stiffness: 210, damping: 20, mass: 1.25 });
    this.torsoSpring = new Spring2D({ stiffness: 165, damping: 16, mass: 1.1 });
    this.headSpring = new Spring2D({ stiffness: 195, damping: 15, mass: 0.75 });

    this.lFootSpring = new Spring2D({ stiffness: 260, damping: 19, mass: 0.85 });
    this.rFootSpring = new Spring2D({ stiffness: 260, damping: 19, mass: 0.85 });

    this.lHandSpring = new Spring2D({ stiffness: 185, damping: 15, mass: 0.7 });
    this.rHandSpring = new Spring2D({ stiffness: 185, damping: 15, mass: 0.7 });

    this.bannerChain = new PendulumChain(4, 16, { gravity: 240, damping: 0.91 });
    this.clothChain = new PendulumChain(3, 18, { gravity: 480, damping: 0.9 });
  }

  setIntensity(value) {
    this.intensity = clamp(Number(value ?? 1), 0.2, 2.0);
  }

  getMotionProfile(poseId) {
    switch (poseId) {
      case "war_charge":
        return {
          mode: "charge",
          speed: 9.2,
          strideX: 56,
          liftY: 24,
          bobY: 14,
          leanX: 24,
          headTilt: 7,
          windX: -260
        };
      case "active_walk":
        return {
          mode: "walk",
          speed: 6.4,
          strideX: 44,
          liftY: 18,
          bobY: 9,
          leanX: 12,
          headTilt: 4,
          windX: -110
        };
      case "sword_salute":
        return {
          mode: "combat_stance",
          speed: 2.6,
          strideX: 18,
          liftY: 4,
          bobY: 4,
          leanX: 10,
          headTilt: -3,
          windX: -50
        };
      case "shield_guard":
        return {
          mode: "guard_brace",
          speed: 2.2,
          strideX: 16,
          liftY: 2,
          bobY: 3,
          leanX: 14,
          headTilt: 0,
          windX: -40
        };
      case "archer_aim":
        return {
          mode: "aim_steady",
          speed: 1.8,
          strideX: 14,
          liftY: 0,
          bobY: 2,
          leanX: 11,
          headTilt: 2,
          windX: -35
        };
      case "commander_rally":
      case "victory_raise":
        return {
          mode: "rally",
          speed: 3.4,
          strideX: 12,
          liftY: 5,
          bobY: 5,
          leanX: 6,
          headTilt: -6,
          windX: -140
        };
      case "frozen_time":
        return {
          mode: "freeze",
          speed: 0.45,
          strideX: 4,
          liftY: 0,
          bobY: 1,
          leanX: 0,
          headTilt: 2,
          windX: -5
        };
      case "wake_surprise":
        return {
          mode: "recoil",
          speed: 7.5,
          strideX: 10,
          liftY: 12,
          bobY: 11,
          leanX: -12,
          headTilt: -9,
          windX: -70
        };
      case "deep_question":
        return {
          mode: "contemplate",
          speed: 2.0,
          strideX: 6,
          liftY: 0,
          bobY: 2.5,
          leanX: 8,
          headTilt: 10,
          windX: -30
        };
      default:
        return {
          mode: "idle_flow",
          speed: 2.4,
          strideX: 10,
          liftY: 2,
          bobY: 3.5,
          leanX: 6,
          headTilt: 3,
          windX: -65
        };
    }
  }

  step(options = {}) {
    const {
      x = 540,
      y = 1320,
      scale = 1,
      poseId = "active_walk",
      time = 0
    } = options;

    const dt =
      this.lastTime === null
        ? 0.016
        : clamp(Math.abs(time - this.lastTime) || 0.016, 0.001, 0.05);
    this.lastTime = time;

    const u = Math.max(0.4, scale);
    const prof = this.getMotionProfile(poseId);
    const k = this.intensity;

    this.phase += dt * prof.speed * (0.65 + 0.35 * k);

    const sinP = Math.sin(this.phase);
    const cosP = Math.cos(this.phase);

    const impactPulse = Math.abs(sinP);
    const bobOffset = -impactPulse * prof.bobY * u * k;

    const targetHipX = x + sinP * 4 * u * k;
    const targetHipY = y - 92 * u + bobOffset;

    const targetShoulderX = targetHipX + (prof.leanX + cosP * 2.5 * k) * u;
    const targetShoulderY = targetHipY - 72 * u + Math.sin(this.phase * 2) * 1.5 * u;

    const targetHeadX = targetShoulderX + (prof.headTilt + sinP * 2.2 * k) * u;
    const targetHeadY = targetShoulderY - 34 * u + cosP * 1.4 * u;

    const swingX = prof.strideX * u * k;
    const liftAmp = prof.liftY * u * k;

    const lLift = Math.max(0, cosP) * liftAmp;
    const rLift = Math.max(0, -cosP) * liftAmp;

    const targetLFootX = x - sinP * swingX;
    const targetLFootY = y - lLift;

    const targetRFootX = x + sinP * swingX;
    const targetRFootY = y - rLift;

    let targetLHandX = targetShoulderX - 24 * u + cosP * 14 * u * k;
    let targetLHandY = targetShoulderY + 46 * u - sinP * 10 * u * k;
    let targetRHandX = targetShoulderX + 32 * u - cosP * 16 * u * k;
    let targetRHandY = targetShoulderY + 48 * u + sinP * 10 * u * k;

    if (poseId === "commander_rally" || poseId === "victory_raise") {
      targetRHandX = targetShoulderX + 54 * u + sinP * 5 * u;
      targetRHandY = targetShoulderY - 48 * u + cosP * 5 * u;
      if (poseId === "victory_raise") {
        targetLHandX = targetShoulderX - 48 * u - sinP * 4 * u;
        targetLHandY = targetShoulderY - 44 * u + cosP * 4 * u;
      }
    } else if (poseId === "sword_salute") {
      targetRHandX = targetShoulderX + 52 * u;
      targetRHandY = targetShoulderY - 34 * u + sinP * 4 * u;
    } else if (poseId === "shield_guard") {
      targetLHandX = targetShoulderX + 54 * u;
      targetLHandY = targetShoulderY + 10 * u + cosP * 3 * u;
    } else if (poseId === "archer_aim") {
      targetLHandX = targetShoulderX + 56 * u;
      targetLHandY = targetShoulderY - 10 * u;
      targetRHandX = targetShoulderX + 16 * u + sinP * 2 * u;
      targetRHandY = targetShoulderY - 10 * u;
    } else if (poseId === "deep_question") {
      targetRHandX = targetHeadX + 14 * u + sinP * 2.5 * u;
      targetRHandY = targetHeadY + 12 * u;
    } else if (poseId === "wake_surprise") {
      targetLHandX = targetShoulderX - 36 * u;
      targetLHandY = targetShoulderY - 24 * u + sinP * 6 * u;
      targetRHandX = targetShoulderX + 38 * u;
      targetRHandY = targetShoulderY - 28 * u - sinP * 6 * u;
    } else if (poseId === "awakening_light") {
      targetRHandX = targetShoulderX + 48 * u;
      targetRHandY = targetShoulderY - 32 * u + sinP * 4 * u;
    } else if (poseId === "strategist_plan") {
      targetRHandX = targetShoulderX + 58 * u + sinP * 4 * u;
      targetRHandY = targetShoulderY - 2 * u;
    }

    this.hipSpring.setTarget(targetHipX, targetHipY);
    this.torsoSpring.setTarget(targetShoulderX, targetShoulderY);
    this.headSpring.setTarget(targetHeadX, targetHeadY);

    this.lFootSpring.setTarget(targetLFootX, targetLFootY);
    this.rFootSpring.setTarget(targetRFootX, targetRFootY);

    this.lHandSpring.setTarget(targetLHandX, targetLHandY);
    this.rHandSpring.setTarget(targetRHandX, targetRHandY);

    const windForceX = prof.windX * u * k + Math.sin(time * 3.1) * 45 * u;
    const windForceY = Math.cos(time * 2.3) * 20 * u;

    const hip = this.hipSpring.step(dt, windForceX * 0.12, windForceY * 0.12);
    const shoulder = this.torsoSpring.step(dt, windForceX * 0.25, windForceY * 0.2);
    const head = this.headSpring.step(dt, windForceX * 0.3, windForceY * 0.25);

    const lFoot = this.lFootSpring.step(dt);
    const rFoot = this.rFootSpring.step(dt);

    const lHand = this.lHandSpring.step(dt, windForceX * 0.2, windForceY * 0.15);
    const rHand = this.rHandSpring.step(dt, windForceX * 0.2, windForceY * 0.15);

    const flagAnchorX = x + 66 * u;
    const flagAnchorY = y - 242 * u + (shoulder.y - targetShoulderY);
    this.bannerChain.length = 17 * u;
    const bannerNodes = this.bannerChain.update(
      flagAnchorX,
      flagAnchorY,
      dt,
      windForceX * 14,
      Math.sin(time * 5.5) * 90 * u
    );

    const clothAnchorX = hip.x;
    const clothAnchorY = hip.y + 12 * u;
    this.clothChain.length = 18 * u;
    const clothNodes = this.clothChain.update(
      clothAnchorX,
      clothAnchorY,
      dt,
      windForceX * 9,
      0
    );

    const hipJointY = hip.y + 28 * u;
    const legUpper = 34 * u;
    const legLower = 34 * u;

    const lLegIK = solveTwoBoneIK(
      hip.x - 5 * u,
      hipJointY,
      lFoot.x,
      lFoot.y,
      legUpper,
      legLower,
      1
    );
    const rLegIK = solveTwoBoneIK(
      hip.x + 5 * u,
      hipJointY,
      rFoot.x,
      rFoot.y,
      legUpper,
      legLower,
      1
    );

    const armUpper = 26 * u;
    const armLower = 26 * u;

    const lArmIK = solveTwoBoneIK(
      shoulder.x - 12 * u,
      shoulder.y + 8 * u,
      lHand.x,
      lHand.y,
      armUpper,
      armLower,
      -1
    );
    const rArmIK = solveTwoBoneIK(
      shoulder.x + 12 * u,
      shoulder.y + 8 * u,
      rHand.x,
      rHand.y,
      armUpper,
      armLower,
      1
    );

    const headTiltRad = lerp(0, (head.x - shoulder.x) * 0.008 + prof.headTilt * 0.025, 0.85);

    return {
      u,
      phase: this.phase,
      sinP,
      cosP,
      hip,
      hipJointY,
      shoulder,
      head,
      headTiltRad,
      lFoot,
      rFoot,
      lHand,
      rHand,
      lLegIK,
      rLegIK,
      lArmIK,
      rArmIK,
      bannerNodes,
      clothNodes
    };
  }
}
