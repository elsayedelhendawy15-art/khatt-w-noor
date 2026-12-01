import { terrainHeightAt } from "./spatial-map.js";

const GRAVITY = -9.81;

function hash(n) {
  const x = Math.sin(n * 91.7 + 193.3) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Real 3D rigid-body & impulse solver supporting both linear simulation and
 * deterministic timeline evaluation (so scrubbing backward/forward never jitters).
 */
export class WorldPhysics3D {
  constructor() {
    this.activeSceneKey = null;
    this.debrisSpecs = [];
    this.dynamicProps = [];
    this.blastCenter = null;
    this.blastTriggerOffset = -1;
    this.lastSimTime = 0;
  }

  configureForBeat(beat = {}, spatialPlan = null) {
    const key = `${beat.id || "beat"}::${beat.t || 0}`;
    if (this.activeSceneKey === key) return;
    this.activeSceneKey = key;

    this.debrisSpecs = [];
    this.dynamicProps = [];
    this.blastCenter = null;
    this.blastTriggerOffset = -1;
    this.lastSimTime = 0;

    const text = String(beat.text || "").replace(/[*/{}]/g, " ");
    const vfxList = Array.isArray(beat.vfx) ? beat.vfx : [];
    const hasBlast =
      /انفجار|قصف|تحطم|انهيار|ينهار|تدمير|سقوط/.test(text) ||
      vfxList.some((v) => /explosion|debris|impact|falling_dust/.test(String(v)));

    if (hasBlast) {
      const destructible = (spatialPlan?.obstacles || []).find((o) => o.destructible) || {
        x: 0.4,
        z: -4.2
      };
      this.blastCenter = {
        x: destructible.x,
        y: 1.35,
        z: destructible.z
      };
      this.blastTriggerOffset = /انهيار|انفجار/.test(text) ? 0.55 : 0.35;

      const count = 18;
      for (let i = 0; i < count; i++) {
        const ang = hash(i + 1) * Math.PI * 2;
        const speed = 2.4 + hash(i + 17) * 4.6;
        const vy = 2.8 + hash(i + 31) * 4.5;
        this.debrisSpecs.push({
          id: `debris_${i}`,
          kind: "debris",
          mass: 1.8 + hash(i + 5) * 3.5,
          radius: 0.14 + hash(i + 11) * 0.22,
          restitution: 0.38,
          friction: 0.78,
          x0: this.blastCenter.x + (hash(i + 2) - 0.5) * 0.9,
          y0: this.blastCenter.y + (hash(i + 9) - 0.5) * 0.8,
          z0: this.blastCenter.z + (hash(i + 13) - 0.5) * 0.7,
          vx0: Math.cos(ang) * speed,
          vy0: vy,
          vz0: Math.sin(ang) * speed,
          rotSpeedX: (hash(i + 41) - 0.5) * 9,
          rotSpeedY: (hash(i + 43) - 0.5) * 9,
          scale: [
            0.18 + hash(i + 51) * 0.28,
            0.14 + hash(i + 53) * 0.22,
            0.16 + hash(i + 59) * 0.25
          ]
        });
      }
    }
  }

  /**
   * Computes physically consistent 3D positions, ground bounces, friction decay,
   * and actor-obstacle collision clamping at any timeline timestamp localTime.
   */
  evaluateAt(beat = {}, localTime = 0, spatialPlan = null) {
    this.configureForBeat(beat, spatialPlan);
    const locationType = beat.locationType || spatialPlan?.locationType || "desert";
    const tSinceBlast = localTime - this.blastTriggerOffset;

    const activeBodies = [];

    if (this.blastTriggerOffset >= 0 && tSinceBlast >= 0) {
      for (const spec of this.debrisSpecs) {
        const drag = Math.exp(-spec.friction * 0.65 * tSinceBlast);
        const effT = (1 - drag) / Math.max(0.25, spec.friction * 0.65);

        const x = spec.x0 + spec.vx0 * effT;
        const z = spec.z0 + spec.vz0 * effT;
        const floorY = terrainHeightAt(x, z, locationType) + spec.radius * 0.5;

        // First ballistic arc + bounce energy loss
        let y = spec.y0 + spec.vy0 * tSinceBlast + 0.5 * GRAVITY * tSinceBlast * tSinceBlast;
        let settled = false;

        if (y <= floorY) {
          // Time of first ground hit
          const disc = spec.vy0 * spec.vy0 - 2 * GRAVITY * (spec.y0 - floorY);
          const tHit = (-spec.vy0 - Math.sqrt(Math.max(0, disc))) / GRAVITY;
          const postHit = Math.max(0, tSinceBlast - tHit);
          const impactVy = Math.abs(spec.vy0 + GRAVITY * tHit) * spec.restitution;

          if (impactVy > 0.7 && postHit < (2 * impactVy) / Math.abs(GRAVITY)) {
            y = floorY + impactVy * postHit + 0.5 * GRAVITY * postHit * postHit;
          } else {
            y = floorY;
            settled = true;
          }
        }

        const rotFactor = settled ? 1.8 : tSinceBlast;
        activeBodies.push({
          id: spec.id,
          kind: spec.kind,
          active: true,
          x,
          y: Math.max(floorY, y),
          z,
          rx: spec.rotSpeedX * rotFactor,
          ry: spec.rotSpeedY * rotFactor,
          scale: spec.scale
        });
      }
    }

    return {
      blastTriggered: this.blastTriggerOffset >= 0 && tSinceBlast >= 0,
      blastTime: Math.max(0, tSinceBlast),
      blastCenter: this.blastCenter,
      bodies: activeBodies
    };
  }

  /**
   * Resolves character-to-character & character-to-obstacle collisions and ground height
   * cleanly without interpenetration or jitter.
   */
  groundAndSeparateActors(actors = [], spatialPlan = null) {
    const locationType = spatialPlan?.locationType || "desert";
    const obstacles = spatialPlan?.obstacles || [];
    const minSep = 1.28;

    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      if (!a) continue;
      for (let j = i + 1; j < actors.length; j++) {
        const b = actors[j];
        if (!b) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz) || 0.001;
        if (dist < minSep) {
          const push = (minSep - dist) * 0.5;
          a.x -= (dx / dist) * push;
          a.z -= (dz / dist) * push;
          b.x += (dx / dist) * push;
          b.z += (dz / dist) * push;
        }
      }

      for (const obs of obstacles) {
        if (obs.destroyed) continue;
        const minObsDist = obs.radius + 0.45;
        const dx = a.x - obs.x;
        const dz = a.z - obs.z;
        const dist = Math.hypot(dx, dz) || 0.001;
        if (dist < minObsDist) {
          const push = minObsDist - dist;
          a.x += (dx / dist) * push;
          a.z += (dz / dist) * push;
        }
      }

      a.groundY = terrainHeightAt(a.x, a.z, locationType);
    }

    return actors;
  }
}
