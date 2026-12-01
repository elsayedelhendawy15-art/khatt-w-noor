import * as THREE from "https://esm.sh/three@0.169.0";

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const QUALITY_MULTIPLIERS = {
  low: 0.35,
  medium: 0.7,
  high: 1.0
};

/**
 * 12-effect 3D VFX system synchronized to story events, world coordinates, and timeline phase:
 * fire, smoke, explosion, sparks, dust, sand, water, energy, debris, impact, fog, volumetric_light.
 */
export class VFXSystem3D {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = "vfx_system_root";
    this.scene.add(this.root);

    this.quality = "high";
    this.particlePools = {};
    this.debrisMeshes = [];
    this.shockwaveMesh = null;
    this.fireballMesh = null;
    this.volumetricBeams = [];
    this.fogLayers = [];

    this._initPools();
  }

  setQuality(level = "high") {
    this.quality = QUALITY_MULTIPLIERS[level] ? level : "high";
  }

  _initPools() {
    // Pooled particle spheres/chips per visual role
    const specs = [
      { key: "fire", count: 28, color: 0xff6b1a, opacity: 0.85, size: 0.14 },
      { key: "smoke", count: 30, color: 0x64748b, opacity: 0.34, size: 0.32 },
      { key: "sparks", count: 36, color: 0xfacc15, opacity: 0.92, size: 0.04 },
      { key: "dust", count: 36, color: 0xc2b29b, opacity: 0.36, size: 0.12 },
      { key: "sand", count: 40, color: 0xd9b382, opacity: 0.45, size: 0.05 },
      { key: "water", count: 34, color: 0x7dd3fc, opacity: 0.72, size: 0.055 },
      { key: "energy", count: 28, color: 0xfde047, opacity: 0.85, size: 0.075 }
    ];

    for (const spec of specs) {
      const geo =
        spec.key === "sand"
          ? new THREE.BoxGeometry(spec.size * 2.5, spec.size * 0.45, spec.size * 0.45)
          : new THREE.SphereGeometry(spec.size, 6, 5);
      const mat = new THREE.MeshBasicMaterial({
        color: spec.color,
        transparent: true,
        opacity: spec.opacity,
        depthWrite: false,
        blending:
          spec.key === "fire" || spec.key === "sparks" || spec.key === "energy"
            ? THREE.AdditiveBlending
            : THREE.NormalBlending
      });

      const items = [];
      for (let i = 0; i < spec.count; i++) {
        const m = new THREE.Mesh(geo, mat);
        m.visible = false;
        m.castShadow = false;
        m.receiveShadow = false;
        this.root.add(m);
        items.push(m);
      }
      this.particlePools[spec.key] = { items, mat, geo };
    }

    // Explosion fireball + shockwave ring
    const fireballGeo = new THREE.SphereGeometry(0.65, 14, 12);
    const fireballMat = new THREE.MeshBasicMaterial({
      color: 0xff7a1a,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.fireballMesh = new THREE.Mesh(fireballGeo, fireballMat);
    this.fireballMesh.visible = false;
    this.root.add(this.fireballMesh);

    const shockGeo = new THREE.RingGeometry(0.45, 0.72, 28);
    const shockMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.shockwaveMesh = new THREE.Mesh(shockGeo, shockMat);
    this.shockwaveMesh.rotation.x = -Math.PI / 2;
    this.shockwaveMesh.visible = false;
    this.root.add(this.shockwaveMesh);

    // Pooled physics debris chunks
    const debGeo = new THREE.DodecahedronGeometry(0.5, 0);
    const debMat = new THREE.MeshStandardMaterial({
      color: 0x6b6359,
      roughness: 0.88,
      metalness: 0.08
    });
    for (let i = 0; i < 20; i++) {
      const d = new THREE.Mesh(debGeo, debMat);
      d.visible = false;
      d.castShadow = true;
      d.receiveShadow = true;
      this.root.add(d);
      this.debrisMeshes.push(d);
    }

    // Volumetric light cones (sunbeam shafts)
    const beamGeo = new THREE.CylinderGeometry(0.35, 1.9, 9.5, 14, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffdfa8,
      transparent: true,
      opacity: 0.09,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(beamGeo, beamMat);
      b.position.set(-1.6 + i * 1.6, 3.8, -3.5 - i * 1.4);
      b.rotation.z = -0.22;
      b.rotation.x = 0.14;
      b.visible = false;
      this.root.add(b);
      this.volumetricBeams.push(b);
    }

    // Ground low-fog planes
    const fogGeo = new THREE.PlaneGeometry(24, 10);
    const fogMat = new THREE.MeshBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    for (let i = 0; i < 3; i++) {
      const f = new THREE.Mesh(fogGeo, fogMat);
      f.rotation.x = -Math.PI / 2;
      f.position.set(0, 0.12 + i * 0.18, -2 - i * 4.5);
      f.visible = false;
      this.root.add(f);
      this.fogLayers.push(f);
    }
  }

  _resolveRequestedEffects(beat = {}, physicsState = {}) {
    const raw = new Set((Array.isArray(beat.vfx) ? beat.vfx : []).map((x) => String(x).toLowerCase()));
    const text = String(beat.text || "").replace(/[*/{}]/g, " ");
    const loc = beat.locationType || "desert";

    const enabled = new Set();
    if (raw.has("fire") || raw.has("embers") || /نار|اشتعل|حريق|لهب/.test(text)) enabled.add("fire");
    if (raw.has("smoke") || /دخان|رماد|حريق/.test(text)) enabled.add("smoke");
    if (raw.has("explosion") || /انفجار|قصف/.test(text)) enabled.add("explosion");
    if (raw.has("sparks") || raw.has("golden_sparks") || raw.has("embers") || /شرار|معرك|سيف|فجر|نور/.test(text)) enabled.add("sparks");
    if (raw.has("dust") || raw.has("falling_dust") || raw.has("night_dust") || raw.has("ambient_dust") || /غبار|انهيار/.test(text)) enabled.add("dust");
    if (raw.has("sand") || raw.has("sand_drift") || loc === "desert" || loc === "camp_exterior") enabled.add("sand");
    if (raw.has("water") || /ماء|مطر|رذاذ|نهر|بحر/.test(text)) enabled.add("water");
    if (raw.has("energy") || /طاقة|بلورة|خريطة|سحر|تاج|أمانة/.test(text) || beat.gateOpen) enabled.add("energy");
    if (physicsState?.blastTriggered) {
      enabled.add("debris");
      enabled.add("impact");
      enabled.add("dust");
    }
    if (raw.has("fog") || beat.timeOfDay === "night" || loc === "valley" || loc === "mountain_pass") enabled.add("fog");
    if (raw.has("volumetric_light") || beat.timeOfDay === "dawn" || beat.gateOpen || loc === "throne_hall" || loc === "tent_interior") {
      enabled.add("volumetric_light");
    }

    return enabled;
  }

  update(beat = {}, localTime = 0, timeSec = 0, physicsState = {}, clashPos = null) {
    const mult = QUALITY_MULTIPLIERS[this.quality] || 1;
    const enabled = this._resolveRequestedEffects(beat, physicsState);
    const center = physicsState?.blastCenter || clashPos || { x: 0, y: 0.9, z: -0.6 };

    const updatePool = (key, updater) => {
      const pool = this.particlePools[key];
      if (!pool) return;
      const isOn = enabled.has(key);
      const maxActive = isOn ? Math.max(1, Math.round(pool.items.length * mult)) : 0;
      pool.items.forEach((m, i) => {
        if (!isOn || i >= maxActive) {
          m.visible = false;
          return;
        }
        m.visible = true;
        updater(m, i, maxActive);
      });
    };

    updatePool("fire", (m, i) => {
      const life = ((timeSec * 1.8 + hash(i + 1)) % 1);
      m.position.set(
        center.x + (hash(i + 2) - 0.5) * 1.6 + Math.sin(timeSec * 6 + i) * 0.14,
        0.18 + life * 1.7,
        center.z + (hash(i + 3) - 0.5) * 1.2
      );
      const s = (1 - life) * (0.7 + hash(i + 7) * 0.8);
      m.scale.setScalar(Math.max(0.1, s));
    });

    updatePool("smoke", (m, i) => {
      const life = ((timeSec * 0.42 + hash(i + 11)) % 1);
      m.position.set(
        center.x + (hash(i + 12) - 0.5) * 2.4 + Math.sin(timeSec * 1.1 + i) * 0.35,
        0.7 + life * 4.4,
        center.z - 0.4 + (hash(i + 13) - 0.5) * 2.0
      );
      m.scale.setScalar(0.6 + life * 1.6);
    });

    updatePool("sparks", (m, i) => {
      const life = ((timeSec * 1.45 + hash(i + 21)) % 1);
      const ang = hash(i + 22) * Math.PI * 2;
      const rad = 0.25 + life * 2.4;
      m.position.set(
        center.x + Math.cos(ang) * rad,
        0.55 + Math.sin(life * Math.PI) * 1.8 + hash(i) * 0.6,
        center.z + Math.sin(ang) * rad
      );
      m.scale.setScalar(Math.max(0.2, 1.1 - life));
    });

    updatePool("dust", (m, i) => {
      const drift = timeSec * (0.35 + hash(i + 31) * 0.4);
      m.position.set(
        (hash(i + 32) - 0.5) * 10 + Math.sin(drift + i) * 0.6,
        0.2 + hash(i + 33) * 2.6 + Math.cos(drift + i) * 0.2,
        -0.5 - hash(i + 34) * 9
      );
      m.scale.setScalar(0.75 + Math.sin(timeSec * 2 + i) * 0.2);
    });

    updatePool("sand", (m, i) => {
      const span = 18;
      const vx = ((timeSec * (4.5 + hash(i + 41) * 3.5) + hash(i) * span) % span) - 9;
      m.position.set(
        vx,
        0.15 + hash(i + 42) * 2.1 + Math.sin(timeSec * 3 + i) * 0.15,
        -hash(i + 43) * 10 + 1.5
      );
    });

    updatePool("water", (m, i) => {
      const fall = ((timeSec * (1.8 + hash(i + 51) * 0.9) + hash(i)) % 1);
      m.position.set(
        (hash(i + 52) - 0.5) * 10,
        5.2 - fall * 5.2,
        (hash(i + 53) - 0.5) * 8 - 1.5
      );
    });

    updatePool("energy", (m, i, total) => {
      const ang = timeSec * 1.6 + (i / total) * Math.PI * 2;
      const rad = 0.85 + Math.sin(timeSec * 2.5 + i) * 0.25;
      m.position.set(
        Math.cos(ang) * rad,
        0.7 + ((timeSec * 0.65 + i * 0.12) % 1.8),
        -0.2 + Math.sin(ang) * rad
      );
    });

    // Explosion fireball + shockwave / collision impact ring
    if (this.fireballMesh && this.shockwaveMesh) {
      const blastT = physicsState?.blastTime ?? -1;
      const isExplosion = enabled.has("explosion") && physicsState?.blastTriggered && blastT <= 1.6;
      const isImpact = enabled.has("impact") && physicsState?.blastTriggered && blastT <= 1.25;

      if (isExplosion) {
        const k = Math.min(1, blastT / 1.4);
        this.fireballMesh.visible = true;
        this.fireballMesh.position.set(center.x, center.y, center.z);
        this.fireballMesh.scale.setScalar(0.8 + Math.sin(k * Math.PI) * 3.4);
        this.fireballMesh.material.opacity = Math.max(0, (1 - k) * 0.88);
      } else {
        this.fireballMesh.visible = false;
      }

      if (isExplosion || isImpact) {
        const k = Math.min(1, blastT / 1.15);
        this.shockwaveMesh.visible = true;
        this.shockwaveMesh.position.set(center.x, 0.08, center.z);
        this.shockwaveMesh.scale.setScalar(0.5 + k * 7.5);
        this.shockwaveMesh.material.opacity = Math.max(0, (1 - k) * 0.72);
      } else {
        this.shockwaveMesh.visible = false;
      }
    }

    // Physics debris bodies
    const bodies = physicsState?.bodies || [];
    this.debrisMeshes.forEach((meshObj, i) => {
      const body = bodies[i];
      if (!body || !body.active || !enabled.has("debris")) {
        meshObj.visible = false;
        return;
      }
      meshObj.visible = true;
      meshObj.position.set(body.x, body.y, body.z);
      meshObj.rotation.set(body.rx, body.ry, 0);
      meshObj.scale.set(body.scale[0], body.scale[1], body.scale[2]);
    });

    // Fog layers
    const showFog = enabled.has("fog") && this.quality !== "low";
    this.fogLayers.forEach((f, i) => {
      f.visible = showFog;
      if (showFog) {
        f.position.x = Math.sin(timeSec * 0.25 + i) * 1.4;
      }
    });

    // Volumetric light shafts
    const showBeams = enabled.has("volumetric_light");
    this.volumetricBeams.forEach((b, i) => {
      b.visible = showBeams;
      if (showBeams) {
        b.material.opacity = 0.065 + Math.sin(timeSec * 0.9 + i) * 0.025;
      }
    });
  }

  dispose() {
    const disposed = new Set();
    this.root.traverse((obj) => {
      if (obj.geometry && !disposed.has(obj.geometry)) {
        disposed.add(obj.geometry);
        obj.geometry.dispose();
      }
      if (obj.material && !disposed.has(obj.material)) {
        disposed.add(obj.material);
        obj.material.dispose();
      }
    });
    if (this.root.parent) this.root.parent.remove(this.root);
  }
}
