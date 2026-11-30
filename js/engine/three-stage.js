import * as THREE from "https://esm.sh/three@0.169.0";

const BG_HEX = {
  cream: 0xf6ebd6,
  peach: 0xfbd7b6,
  sand: 0xe8d2ad,
  navy: 0x0c192c,
  night: 0x060911
};

const DRESS_COLORS = {
  thobe: { robe: 0x475569, trim: 0xee7b30 },
  abaya: { robe: 0x1e293b, trim: 0xee7b30 },
  armor: { robe: 0x526071, trim: 0xd97724 },
  shirt: { robe: 0x3b6e5c, trim: 0xee7b30 },
  hoodie: { robe: 0x334155, trim: 0xee7b30 }
};

function damp(current, target, lambda, dt) {
  const t = 1 - Math.exp(-Math.max(0.1, lambda) * Math.max(0, Math.min(0.1, dt)));
  return current + (target - current) * t;
}

class SoundEffectsFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastStepTime = -10;
    this.lastBeatKey = null;
  }

  ensureContext() {
    if (!this.enabled || typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone({ freq = 240, endFreq = 120, duration = 0.16, type = "sine", gainVal = 0.05 }) {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== "running") return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(45, endFreq), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playSlideWhoosh(direction = 1) {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== "running") return;

    const duration = 0.28;
    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < length; i++) {
      const env = Math.sin((i / length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    const now = ctx.currentTime;
    filter.frequency.setValueAtTime(direction > 0 ? 320 : 950, now);
    filter.frequency.exponentialRampToValueAtTime(direction > 0 ? 950 : 320, now + duration);
    filter.Q.value = 2.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  onBeatChange(beat, index = 0) {
    if (!beat) return false;
    const key = `${index}_${beat.id || ""}_${beat.t || 0}_${beat.pose || ""}`;
    if (key === this.lastBeatKey) return false;
    this.lastBeatKey = key;

    const dir = index % 2 === 0 ? 1 : -1;
    this.playSlideWhoosh(dir);

    if (beat.pose === "war_charge" || beat.hasHorse) {
      this.playTone({ freq: 185, endFreq: 85, duration: 0.22, type: "triangle", gainVal: 0.055 });
    } else if (beat.pose === "commander_rally" || beat.pose === "victory_raise") {
      this.playTone({ freq: 340, endFreq: 540, duration: 0.22, type: "sine", gainVal: 0.045 });
    } else {
      this.playTone({ freq: 270, endFreq: 185, duration: 0.12, type: "sine", gainVal: 0.03 });
    }

    return true;
  }

  onMotionStep(timeSec, pose, hasHorse) {
    const moving = pose === "active_walk" || pose === "war_charge" || hasHorse;
    if (!moving) return;
    const interval = pose === "war_charge" || hasHorse ? 0.26 : 0.42;
    if (timeSec - this.lastStepTime >= interval) {
      this.lastStepTime = timeSec;
      this.playTone({
        freq: hasHorse ? 125 : 160,
        endFreq: 65,
        duration: 0.07,
        type: "triangle",
        gainVal: 0.022
      });
    }
  }
}

function createCharacter3D(paletteAccent = 0xee7b30) {
  const root = new THREE.Group();

  const whiteBodyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0.04
  });
  const robeMat = new THREE.MeshStandardMaterial({
    color: 0x253449,
    roughness: 0.65,
    metalness: 0.08
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: paletteAccent,
    roughness: 0.38,
    metalness: 0.16
  });

  // 1. الجذع والرداء
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 1.02, 0);
  root.add(torsoPivot);

  const chestMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.27, 0.35, 0.72, 24),
    robeMat
  );
  chestMesh.position.set(0, 0.36, 0);
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torsoPivot.add(chestMesh);

  const skirtMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.55, 0.88, 24),
    robeMat
  );
  skirtMesh.position.set(0, -0.44, 0);
  skirtMesh.castShadow = true;
  skirtMesh.receiveShadow = true;
  torsoPivot.add(skirtMesh);

  const sashMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.37, 0.38, 0.12, 24),
    trimMat
  );
  sashMesh.position.set(0, 0.02, 0);
  torsoPivot.add(sashMesh);

  // 2. الرأس والعمامة البيضاء
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.84, 0);
  torsoPivot.add(headPivot);

  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.105, 0.15, 14),
    whiteBodyMat
  );
  neckMesh.position.set(0, 0.08, 0);
  headPivot.add(neckMesh);

  const headMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 28, 28),
    whiteBodyMat
  );
  headMesh.position.set(0, 0.24, 0);
  headMesh.castShadow = true;
  headPivot.add(headMesh);

  const turbanBase = new THREE.Mesh(
    new THREE.TorusGeometry(0.195, 0.082, 16, 32),
    whiteBodyMat
  );
  turbanBase.rotation.x = Math.PI / 2;
  turbanBase.position.set(0, 0.41, 0);
  turbanBase.castShadow = true;
  headPivot.add(turbanBase);

  const turbanTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.175, 20, 20),
    whiteBodyMat
  );
  turbanTop.scale.set(1.08, 0.54, 1.08);
  turbanTop.position.set(0, 0.46, 0);
  headPivot.add(turbanTop);

  // 3. الذراع اليمنى البيضاء
  const rShoulder = new THREE.Group();
  rShoulder.position.set(0.35, 0.62, 0);
  torsoPivot.add(rShoulder);

  const rUpperArm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.075, 0.35, 8, 14),
    whiteBodyMat
  );
  rUpperArm.position.set(0, -0.22, 0);
  rUpperArm.castShadow = true;
  rShoulder.add(rUpperArm);

  const rElbow = new THREE.Group();
  rElbow.position.set(0, -0.44, 0);
  rShoulder.add(rElbow);

  const rForearm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.065, 0.33, 8, 14),
    whiteBodyMat
  );
  rForearm.position.set(0, -0.2, 0);
  rForearm.castShadow = true;
  rElbow.add(rForearm);

  const rHand = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 14, 14),
    whiteBodyMat
  );
  rHand.position.set(0, -0.39, 0);
  rElbow.add(rHand);

  // 4. الذراع اليسرى البيضاء
  const lShoulder = new THREE.Group();
  lShoulder.position.set(-0.35, 0.62, 0);
  torsoPivot.add(lShoulder);

  const lUpperArm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.075, 0.35, 8, 14),
    whiteBodyMat
  );
  lUpperArm.position.set(0, -0.22, 0);
  lUpperArm.castShadow = true;
  lShoulder.add(lUpperArm);

  const lElbow = new THREE.Group();
  lElbow.position.set(0, -0.44, 0);
  lShoulder.add(lElbow);

  const lForearm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.065, 0.33, 8, 14),
    whiteBodyMat
  );
  lForearm.position.set(0, -0.2, 0);
  lForearm.castShadow = true;
  lElbow.add(lForearm);

  const lHand = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 14, 14),
    whiteBodyMat
  );
  lHand.position.set(0, -0.39, 0);
  lElbow.add(lHand);

  // 5. الأرجل البيضاء
  const rHip = new THREE.Group();
  rHip.position.set(0.17, 0.02, 0);
  root.add(rHip);

  const rLeg = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.095, 0.77, 8, 14),
    whiteBodyMat
  );
  rLeg.position.set(0, -0.48, 0);
  rLeg.castShadow = true;
  rHip.add(rLeg);

  const rFoot = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.065, 0.24),
    whiteBodyMat
  );
  rFoot.position.set(0, -0.9, 0.05);
  rHip.add(rFoot);

  const lHip = new THREE.Group();
  lHip.position.set(-0.17, 0.02, 0);
  root.add(lHip);

  const lLeg = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.095, 0.77, 8, 14),
    whiteBodyMat
  );
  lLeg.position.set(0, -0.48, 0);
  lLeg.castShadow = true;
  lHip.add(lLeg);

  const lFoot = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.065, 0.24),
    whiteBodyMat
  );
  lFoot.position.set(0, -0.9, 0.05);
  lHip.add(lFoot);

  // 6. الأدوات
  const swordGroup = new THREE.Group();
  swordGroup.position.set(0, -0.38, 0.07);
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.038, 0.96, 0.015),
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.75,
      roughness: 0.2
    })
  );
  blade.position.set(0, 0.48, 0);
  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.04, 0.055),
    trimMat
  );
  swordGroup.add(blade, guard);
  swordGroup.visible = false;
  rElbow.add(swordGroup);

  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(0, -0.36, 0.13);
  const shieldDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 0.055, 24),
    whiteBodyMat
  );
  shieldDisc.rotation.x = Math.PI / 2;
  const shieldRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.36, 0.032, 12, 28),
    trimMat
  );
  shieldGroup.add(shieldDisc, shieldRim);
  shieldGroup.visible = false;
  lElbow.add(shieldGroup);

  const bannerGroup = new THREE.Group();
  bannerGroup.position.set(0, -0.36, 0.06);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 1.95, 12),
    whiteBodyMat
  );
  pole.position.set(0, 0.88, 0);
  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.3, 0.024),
    trimMat
  );
  cloth.position.set(0.29, 1.62, 0);
  bannerGroup.add(pole, cloth);
  bannerGroup.visible = false;
  rElbow.add(bannerGroup);

  return {
    root,
    torsoPivot,
    headPivot,
    rShoulder,
    rElbow,
    lShoulder,
    lElbow,
    rHip,
    lHip,
    robeMat,
    trimMat,
    swordGroup,
    shieldGroup,
    bannerGroup,
    phase: 0
  };
}

function createHorse3D() {
  const root = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.48
  });
  const maneMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.7
  });
  const tackMat = new THREE.MeshStandardMaterial({
    color: 0xee7b30,
    roughness: 0.42
  });

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.32, 1.15, 8, 16),
    coatMat
  );
  body.rotation.z = Math.PI / 2;
  body.position.set(0, 1.05, 0);
  body.castShadow = true;
  root.add(body);

  const saddle = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.14, 0.68),
    tackMat
  );
  saddle.position.set(0, 1.36, 0);
  root.add(saddle);

  const neckGroup = new THREE.Group();
  neckGroup.position.set(0.58, 1.22, 0);
  root.add(neckGroup);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 0.72, 16),
    coatMat
  );
  neck.rotation.z = -0.52;
  neck.position.set(0.18, 0.28, 0);
  neck.castShadow = true;
  neckGroup.add(neck);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.22, 0.22),
    coatMat
  );
  head.rotation.z = -0.35;
  head.position.set(0.42, 0.56, 0);
  head.castShadow = true;
  neckGroup.add(head);

  const mane = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.62, 0.12),
    maneMat
  );
  mane.rotation.z = -0.52;
  mane.position.set(0.1, 0.32, 0);
  neckGroup.add(mane);

  const legGeo = new THREE.CylinderGeometry(0.065, 0.05, 0.88, 12);
  const legPositions = [
    [0.45, 0.44, 0.18],
    [0.45, 0.44, -0.18],
    [-0.45, 0.44, 0.18],
    [-0.45, 0.44, -0.18]
  ];
  const legs = legPositions.map(([lx, ly, lz]) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, 0.88, lz);
    const mesh = new THREE.Mesh(legGeo, coatMat);
    mesh.position.set(0, -ly * 0.5, 0);
    mesh.castShadow = true;
    pivot.add(mesh);
    root.add(pivot);
    return pivot;
  });

  return { root, neckGroup, legs };
}

function createAmbientParticles(scene, count = 85) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 14;
    positions[i * 3 + 1] = 0.25 + Math.random() * 4.2;
    positions[i * 3 + 2] = -6 + Math.random() * 9;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.065,
    transparent: true,
    opacity: 0.45
  });

  const points = new THREE.Points(geo, mat);
  scene.add(points);
  return { points, positions, count };
}

function buildEnvironmentSets(scene) {
  const envMat = new THREE.MeshStandardMaterial({
    color: 0xcab087,
    roughness: 0.85,
    metalness: 0.05
  });
  const wallDetailMat = new THREE.MeshStandardMaterial({
    color: 0xa68961,
    roughness: 0.88
  });
  const tentMat = new THREE.MeshStandardMaterial({
    color: 0xb89364,
    roughness: 0.85,
    side: THREE.DoubleSide
  });
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x3a2618,
    roughness: 0.8
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xee7b30,
    roughness: 0.42
  });
  const windowLitMat = new THREE.MeshStandardMaterial({
    color: 0xffd17c,
    emissive: 0xee7b30,
    emissiveIntensity: 0.95
  });
  const windowDarkMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.9
  });

  // 1. داخل الخيمة: سقف، جدران، أعمدة، سجادة وإطار زخرفي واضح
  const tentInteriorGroup = new THREE.Group();
  const tentRoof = new THREE.Mesh(
    new THREE.ConeGeometry(4.6, 2.3, 4),
    tentMat
  );
  tentRoof.rotation.y = Math.PI / 4;
  tentRoof.position.set(0, 4.15, -2.2);

  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 2.9, 0.14),
    tentMat
  );
  backWall.position.set(0, 1.45, -4.5);
  backWall.receiveShadow = true;

  const trimBand = new THREE.Mesh(
    new THREE.BoxGeometry(6.24, 0.16, 0.18),
    accentMat
  );
  trimBand.position.set(0, 2.25, -4.48);

  const leftFlap = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 2.9, 4.0),
    tentMat
  );
  leftFlap.position.set(-3.1, 1.45, -2.5);

  const rightFlap = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 2.9, 4.0),
    tentMat
  );
  rightFlap.position.set(3.1, 1.45, -2.5);

  const centerPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.075, 4.9, 12),
    poleMat
  );
  centerPole.position.set(-1.65, 2.45, -3.2);

  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 0.05, 2.6),
    accentMat
  );
  rug.position.set(0, 0.025, -1.0);
  rug.receiveShadow = true;

  tentInteriorGroup.add(
    tentRoof,
    backWall,
    trimBand,
    leftFlap,
    rightFlap,
    centerPole,
    rug
  );
  scene.add(tentInteriorGroup);

  // 2. المعسكر والصحراء والميدان: كثبان، خيمة معسكر، صخور وراية
  const campAndBattleGroup = new THREE.Group();
  const dune1 = new THREE.Mesh(
    new THREE.SphereGeometry(5.4, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    envMat
  );
  dune1.scale.set(1.75, 0.42, 0.7);
  dune1.position.set(-3.1, 0, -5.0);
  dune1.receiveShadow = true;

  const dune2 = new THREE.Mesh(
    new THREE.SphereGeometry(5.0, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    wallDetailMat
  );
  dune2.scale.set(1.65, 0.36, 0.65);
  dune2.position.set(3.2, 0, -4.7);
  dune2.receiveShadow = true;

  const campTent = new THREE.Mesh(
    new THREE.ConeGeometry(1.75, 1.65, 4),
    tentMat
  );
  campTent.rotation.y = Math.PI / 4;
  campTent.position.set(-3.3, 0.82, -3.5);
  campTent.castShadow = true;

  const battleBanner = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.46, 0.04),
    accentMat
  );
  battleBanner.position.set(3.45, 2.4, -3.8);

  const battlePole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 2.8, 12),
    poleMat
  );
  battlePole.position.set(2.98, 1.4, -3.8);

  campAndBattleGroup.add(dune1, dune2, campTent, battleBanner, battlePole);
  scene.add(campAndBattleGroup);

  // 3. المسجد: قبة، جسم، مئذنة وقاعدة واضحة
  const mosqueGroup = new THREE.Group();
  const mosqueBase = new THREE.Mesh(
    new THREE.BoxGeometry(7.6, 0.22, 2.4),
    wallDetailMat
  );
  mosqueBase.position.set(0, 0.11, -3.9);
  mosqueBase.receiveShadow = true;

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.5, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    envMat
  );
  dome.position.set(1.8, 1.5, -4.0);

  const mosqueBody = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 1.35, 1.6),
    envMat
  );
  mosqueBody.position.set(1.8, 0.82, -4.0);
  mosqueBody.castShadow = true;

  const minaret = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.3, 4.1, 16),
    envMat
  );
  minaret.position.set(3.8, 2.15, -3.8);
  minaret.castShadow = true;

  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(0.3, 0.9, 16),
    accentMat
  );
  spire.position.set(3.8, 4.65, -3.8);

  mosqueGroup.add(mosqueBase, dome, mosqueBody, minaret, spire);
  scene.add(mosqueGroup);

  // 4. المدينة والبيوت: أبنية متدرجة وأسطح ونوافذ واضحة
  const cityGroup = new THREE.Group();
  const houseSpecs = [
    { x: -3.3, y: 1.05, z: -3.8, w: 1.5, h: 2.1 },
    { x: -1.65, y: 1.4, z: -4.2, w: 1.4, h: 2.8 },
    { x: 1.85, y: 1.25, z: -4.1, w: 1.45, h: 2.5 },
    { x: 3.45, y: 1.0, z: -3.7, w: 1.5, h: 2.0 }
  ];
  const windows = [];
  houseSpecs.forEach((spec, idx) => {
    const bldg = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w, spec.h, 1.15),
      envMat
    );
    bldg.position.set(spec.x, spec.y, spec.z);
    bldg.castShadow = true;
    bldg.receiveShadow = true;
    cityGroup.add(bldg);

    const roofParapet = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w + 0.1, 0.14, 1.25),
      wallDetailMat
    );
    roofParapet.position.set(spec.x, spec.y + spec.h * 0.5 + 0.05, spec.z);
    cityGroup.add(roofParapet);

    const win = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.38, 0.1),
      idx % 2 === 0 ? windowLitMat : windowDarkMat
    );
    win.position.set(spec.x, spec.y + 0.2, spec.z + 0.6);
    cityGroup.add(win);
    windows.push(win);
  });
  scene.add(cityGroup);

  return {
    tentInteriorGroup,
    campAndBattleGroup,
    campTent,
    mosqueGroup,
    cityGroup,
    envMat,
    wallDetailMat,
    tentMat,
    battleBanner,
    windowLitMat,
    windowDarkMat,
    windows
  };
}

export class ThreeStage {
  constructor() {
    this.threeCanvas = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.ambientLight = null;
    this.keyLight = null;
    this.rimLight = null;
    this.hero = null;
    this.companionA = null;
    this.companionB = null;
    this.companionC = null;
    this.horse = null;
    this.floorMesh = null;
    this.envSets = null;
    this.particles = null;
    this.sfx = new SoundEffectsFX();
    this.lastTimeSec = null;
    this.slideProgress = 0; // 0 = مكتمل، 1 = بداية الانتقال الجانبي
    this.slideDirection = 1; // 1 من اليمين لليسار، -1 من اليسار لليمين
    this.supported = this.checkWebGLSupport();
    this.initFailed = false;
  }

  checkWebGLSupport() {
    try {
      const testCanvas = document.createElement("canvas");
      const gl =
        testCanvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
        testCanvas.getContext("webgl", { failIfMajorPerformanceCaveat: false });
      return Boolean(gl);
    } catch {
      return false;
    }
  }

  ensureInitialized(width, height) {
    if (!this.supported || this.initFailed) return false;
    if (this.renderer && this.scene && this.camera) {
      this.resize(width, height);
      return true;
    }

    try {
      this.threeCanvas = document.createElement("canvas");
      this.threeCanvas.width = Math.max(1, width);
      this.threeCanvas.height = Math.max(1, height);

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.threeCanvas,
        alpha: false,
        antialias: true,
        preserveDrawingBuffer: true
      });
      this.renderer.setSize(width, height, false);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.06;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0xf6ebd6, 0.022);

      this.camera = new THREE.PerspectiveCamera(
        42,
        width / Math.max(1, height),
        0.1,
        100
      );
      this.camera.position.set(0, 1.42, 8.6);
      this.camera.lookAt(0, 1.22, 0);

      this.ambientLight = new THREE.AmbientLight(0xffffff, 0.92);
      this.scene.add(this.ambientLight);

      this.keyLight = new THREE.DirectionalLight(0xffbe78, 1.45);
      this.keyLight.position.set(3.5, 6.8, 5.2);
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.width = 1024;
      this.keyLight.shadow.mapSize.height = 1024;
      this.scene.add(this.keyLight);

      this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
      this.rimLight.position.set(-4.2, 3.2, -3.5);
      this.scene.add(this.rimLight);

      this.floorMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(40, 40),
        new THREE.MeshStandardMaterial({ color: 0xdec8a4, roughness: 0.88 })
      );
      this.floorMesh.rotation.x = -Math.PI / 2;
      this.floorMesh.receiveShadow = true;
      this.scene.add(this.floorMesh);

      this.envSets = buildEnvironmentSets(this.scene);
      this.particles = createAmbientParticles(this.scene, 85);

      this.horse = createHorse3D();
      this.horse.root.scale.setScalar(0.8);
      this.horse.root.position.set(0.35, 0, 0.25);
      this.horse.root.visible = false;
      this.scene.add(this.horse.root);

      this.hero = createCharacter3D(0xee7b30);
      this.hero.root.scale.setScalar(0.8);
      this.scene.add(this.hero.root);

      this.companionA = createCharacter3D(0xd97724);
      this.companionA.root.scale.setScalar(0.7);
      this.companionA.root.position.set(-1.65, 0, -0.6);
      this.companionA.root.visible = false;
      this.scene.add(this.companionA.root);

      this.companionB = createCharacter3D(0xee7b30);
      this.companionB.root.scale.setScalar(0.68);
      this.companionB.root.position.set(1.7, 0, -0.7);
      this.companionB.root.visible = false;
      this.scene.add(this.companionB.root);

      this.companionC = createCharacter3D(0xd97724);
      this.companionC.root.scale.setScalar(0.66);
      this.companionC.root.position.set(0, 0, -1.2);
      this.companionC.root.visible = false;
      this.scene.add(this.companionC.root);

      return true;
    } catch (err) {
      console.error("[ThreeStage ensureInitialized]", err);
      this.initFailed = true;
      this.supported = false;
      return false;
    }
  }

  resize(width, height) {
    if (!this.renderer || !this.camera || !this.threeCanvas) return;
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    if (this.threeCanvas.width !== w || this.threeCanvas.height !== h) {
      this.threeCanvas.width = w;
      this.threeCanvas.height = h;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
  }

  detectEnvironmentType(beat) {
    const loc = String(beat?.locationType || "");
    if (beat?.interiorMode || loc === "tent_interior") return "tent";
    if (loc === "camp_exterior" || loc === "battlefield" || loc === "desert") {
      return "camp_battle";
    }
    if (loc === "mosque") return "mosque";
    if (loc === "city") return "city";

    const text = String(beat?.text || "");
    if (/خيم|داخل خيمت|مدخل الخيم/.test(text)) return "tent";
    if (/مسجد|فجر|صلاة|محراب|مئذنة/.test(text)) return "mosque";
    if (
      /بيت|بيوت|منزل|نافذة|شارع|مدينة|ليل|نور/.test(text) ||
      beat?.storyAct === "conflict_question"
    ) {
      return "city";
    }
    return "camp_battle";
  }

  updateEnvironment(beat, bgHex, isDark, timeSec, dt) {
    if (!this.envSets) return;
    const envType = this.detectEnvironmentType(beat);
    this.envSets.tentInteriorGroup.visible = envType === "tent";
    this.envSets.campAndBattleGroup.visible = envType === "camp_battle";
    this.envSets.mosqueGroup.visible = envType === "mosque";
    this.envSets.cityGroup.visible = envType === "city";

    if (this.envSets.campTent) {
      this.envSets.campTent.visible = beat?.locationType !== "battlefield";
    }

    const envColor = new THREE.Color(bgHex).offsetHSL(
      0,
      -0.02,
      isDark ? 0.14 : -0.18
    );
    this.envSets.envMat.color.copy(envColor);
    this.envSets.wallDetailMat.color
      .copy(envColor)
      .offsetHSL(0, 0.02, isDark ? 0.06 : -0.1);
    this.envSets.tentMat.color
      .setHex(bgHex)
      .offsetHSL(-0.02, 0.04, isDark ? 0.12 : -0.2);

    if (this.envSets.battleBanner) {
      this.envSets.battleBanner.rotation.y = Math.sin(timeSec * 4.5) * 0.36;
    }

    const noLightInHouses =
      Boolean(beat?.isDarkNarrative) ||
      /لا يوجد نور|بلا نور|مظلم|ظلام|مطفأ/.test(String(beat?.text || ""));
    this.envSets.windows.forEach((win) => {
      win.material =
        noLightInHouses || isDark
          ? this.envSets.windowDarkMat
          : this.envSets.windowLitMat;
    });

    if (this.particles) {
      const { positions, count, points } = this.particles;
      const windSpeed = beat?.pose === "war_charge" ? 2.4 : 0.75;
      for (let i = 0; i < count; i++) {
        positions[i * 3] += windSpeed * dt;
        positions[i * 3 + 1] += Math.sin(timeSec * 2 + i) * 0.18 * dt;
        if (positions[i * 3] > 7) {
          positions[i * 3] = -7;
        }
      }
      points.geometry.attributes.position.needsUpdate = true;
      points.material.opacity = isDark ? 0.65 : 0.45;
    }
  }

  applyPoseToRig(rig, beat, timeSec, dt, offsetPhase = 0, isMounted = false) {
    if (!rig) return;
    const pose = beat?.pose || "active_walk";
    const dress = DRESS_COLORS[beat?.dress] || DRESS_COLORS.abaya;
    rig.robeMat.color.setHex(dress.robe);
    rig.trimMat.color.setHex(dress.trim);

    const speed =
      pose === "war_charge"
        ? 7.8
        : pose === "active_walk"
        ? 5.6
        : 2.6;
    rig.phase += dt * speed;
    const p = rig.phase + offsetPhase;
    const s = Math.sin(p);
    const c = Math.cos(p);
    const breath = Math.sin(timeSec * 2.8 + offsetPhase);

    rig.swordGroup.visible = pose === "sword_salute" || pose === "war_charge";
    rig.shieldGroup.visible = pose === "shield_guard";
    rig.bannerGroup.visible =
      pose === "commander_rally" || pose === "victory_raise";

    const hopAmp =
      pose === "war_charge" ? 0.14 : pose === "active_walk" ? 0.08 : 0.025;
    const targetTorsoY =
      1.02 + breath * 0.015 + (!isMounted ? Math.abs(s) * hopAmp : 0);
    rig.torsoPivot.position.y = damp(rig.torsoPivot.position.y, targetTorsoY, 14, dt);

    const targetTorsoX =
      pose === "war_charge" ? 0.28 : pose === "active_walk" ? 0.15 : 0.05;
    rig.torsoPivot.rotation.x = damp(rig.torsoPivot.rotation.x, targetTorsoX, 12, dt);
    rig.torsoPivot.rotation.y = damp(rig.torsoPivot.rotation.y, s * 0.16, 12, dt);
    rig.torsoPivot.rotation.z = damp(rig.torsoPivot.rotation.z, c * 0.05, 12, dt);

    const targetHeadX =
      pose === "deep_question"
        ? 0.24
        : pose === "victory_raise"
        ? -0.25
        : breath * 0.04;
    rig.headPivot.rotation.x = damp(rig.headPivot.rotation.x, targetHeadX, 11, dt);
    rig.headPivot.rotation.z = damp(rig.headPivot.rotation.z, c * 0.08, 11, dt);
    rig.headPivot.rotation.y = damp(rig.headPivot.rotation.y, s * 0.18, 11, dt);

    if (!isMounted) {
      let targetLHip = 0;
      let targetRHip = 0;
      if (pose === "active_walk" || pose === "war_charge") {
        const stride = pose === "war_charge" ? 0.78 : 0.65;
        targetLHip = s * stride;
        targetRHip = -s * stride;
      } else if (pose === "commander_rally" || pose === "victory_raise") {
        targetLHip = 0.12 + s * 0.06;
        targetRHip = -0.12 - s * 0.06;
      } else {
        targetLHip = s * 0.08;
        targetRHip = -s * 0.08;
      }
      rig.lHip.rotation.x = damp(rig.lHip.rotation.x, targetLHip, 14, dt);
      rig.rHip.rotation.x = damp(rig.rHip.rotation.x, targetRHip, 14, dt);
    }

    let targetRSh = s * 0.28;
    let targetLSh = -s * 0.28;
    let targetREl = -0.45 + Math.abs(c) * 0.15;
    let targetLEl = -0.45 + Math.abs(s) * 0.15;

    if (pose === "active_walk" || pose === "war_charge") {
      const armSwing = pose === "war_charge" ? 0.72 : 0.58;
      targetRSh = s * armSwing;
      targetLSh = -s * armSwing;
      targetREl = -0.52 - Math.max(0, s) * 0.25;
      targetLEl = -0.52 - Math.max(0, -s) * 0.25;
    } else if (pose === "commander_rally" || pose === "victory_raise") {
      targetRSh = -2.4 + s * 0.18;
      targetLSh = pose === "victory_raise" ? -2.25 - c * 0.18 : -0.45 + c * 0.12;
      targetREl = -0.25;
      targetLEl = -0.45;
    } else if (pose === "sword_salute") {
      targetRSh = -1.7 + s * 0.15;
      targetLSh = -0.45 + c * 0.1;
      targetREl = -0.35;
      targetLEl = -0.5;
    } else if (pose === "shield_guard") {
      targetLSh = -1.2 + c * 0.08;
      targetRSh = -0.65 + s * 0.22;
      targetLEl = -0.35;
      targetREl = -0.7;
    } else if (pose === "deep_question") {
      targetRSh = -1.35 + s * 0.08;
      targetLSh = 0.12;
      targetREl = -1.4 + s * 0.12;
      targetLEl = -0.35;
    }

    rig.rShoulder.rotation.x = damp(rig.rShoulder.rotation.x, targetRSh, 13, dt);
    rig.lShoulder.rotation.x = damp(rig.lShoulder.rotation.x, targetLSh, 13, dt);
    rig.rElbow.rotation.x = damp(rig.rElbow.rotation.x, targetREl, 13, dt);
    rig.lElbow.rotation.x = damp(rig.lElbow.rotation.x, targetLEl, 13, dt);
  }

  updateHorseAndHero(beat, timeSec, dt, shotProgress = 0) {
    if (!this.horse || !this.hero) return;
    const mounted = Boolean(beat?.hasHorse);
    this.horse.root.visible = mounted;

    if (!mounted) {
      let targetX = Math.sin(timeSec * 1.4) * 0.22;
      let targetZ = 0;
      if (beat?.pose === "active_walk") {
        targetX = (shotProgress - 0.5) * 1.3;
      } else if (beat?.pose === "war_charge") {
        targetX = (shotProgress - 0.35) * 2.1;
        targetZ = shotProgress * 0.6;
      } else if (beat?.actionBeat === "exit_tent") {
        targetX = -0.6 + shotProgress * 1.45;
        targetZ = -0.4 + shotProgress * 0.95;
      }
      this.hero.root.position.x = damp(this.hero.root.position.x, targetX, 10, dt);
      this.hero.root.position.z = damp(this.hero.root.position.z, targetZ, 10, dt);
      this.sfx.onMotionStep(timeSec, beat?.pose, false);
      return;
    }

    const isCharging =
      beat?.actionBeat === "horse_charge" || beat?.pose === "war_charge";
    const gp = timeSec * (isCharging ? 11 : 6);
    const bounce = Math.max(0, Math.sin(gp)) * 0.13;
    const chargeX = isCharging ? (shotProgress - 0.35) * 1.8 : Math.sin(timeSec * 1.5) * 0.35;

    this.horse.root.position.set(chargeX, bounce, 0.22);
    this.horse.root.rotation.z = Math.cos(gp) * 0.07;
    this.horse.neckGroup.rotation.z = -0.08 + Math.sin(gp) * 0.18;

    this.horse.legs.forEach((leg, i) => {
      leg.rotation.x = Math.sin(gp + (i % 2 === 0 ? 0 : Math.PI)) * 0.72;
    });

    this.hero.root.position.set(chargeX - 0.03, 1.12 + bounce, 0.22);
    this.hero.lHip.rotation.x = damp(this.hero.lHip.rotation.x, -0.78, 12, dt);
    this.hero.rHip.rotation.x = damp(this.hero.rHip.rotation.x, -0.78, 12, dt);
    this.sfx.onMotionStep(timeSec, beat?.pose, true);
  }

  renderToCanvas2D(targetCtx, beat, timeSec, cam, width, height, beatIndex = 0) {
    if (!targetCtx || !this.ensureInitialized(width, height)) return false;

    try {
      const dt =
        this.lastTimeSec === null
          ? 1 / 60
          : Math.max(0, Math.min(0.1, timeSec - this.lastTimeSec));
      this.lastTimeSec = timeSec;

      const changed = this.sfx.onBeatChange(beat, beatIndex);
      if (changed) {
        this.slideProgress = 1.0;
        this.slideDirection = beatIndex % 2 === 0 ? 1 : -1;
      }
      this.slideProgress = Math.max(0, this.slideProgress - dt * 2.8);

      const bgHex = BG_HEX[beat?.bg] ?? BG_HEX.cream;
      const isDark = beat?.bg === "navy" || beat?.bg === "night";

      this.scene.background = new THREE.Color(bgHex);
      if (this.scene.fog) this.scene.fog.color.setHex(bgHex);
      if (this.floorMesh?.material?.color) {
        this.floorMesh.material.color
          .setHex(bgHex)
          .offsetHSL(0, 0, isDark ? 0.06 : -0.1);
      }
      if (this.ambientLight) {
        this.ambientLight.intensity = isDark ? 0.65 : 0.94;
      }
      if (this.keyLight) {
        this.keyLight.intensity = isDark ? 0.98 : 1.48;
      }

      const dur = Math.max(0.5, Number(beat?.d) || 3.0);
      const localElapsed = Math.max(0, timeSec - (Number(beat?.t) || 0));
      const shotProgress = Math.max(0, Math.min(1, localElapsed / dur));

      this.updateEnvironment(beat, bgHex, isDark, timeSec, dt);

      const showEnsemble =
        Boolean(beat?.isCrowdScene) ||
        beat?.locationType === "battlefield" ||
        beat?.pose === "commander_rally" ||
        beat?.pose === "war_charge" ||
        beat?.pose === "shield_guard";

      this.companionA.root.visible = showEnsemble;
      this.companionB.root.visible = showEnsemble;
      this.companionC.root.visible =
        showEnsemble && beat?.locationType === "battlefield";

      this.updateHorseAndHero(beat, timeSec, dt, shotProgress);
      this.applyPoseToRig(this.hero, beat, timeSec, dt, 0, beat?.hasHorse);

      if (showEnsemble) {
        this.applyPoseToRig(this.companionA, beat, timeSec, dt, 0.8, false);
        this.applyPoseToRig(this.companionB, beat, timeSec, dt, 1.6, false);
        if (this.companionC.root.visible) {
          this.applyPoseToRig(this.companionC, beat, timeSec, dt, 2.4, false);
        }
      }

      const targetFov = Math.max(
        30,
        Math.min(
          56,
          42 +
            (cam?.fovOffset || 0) +
            (beat?.shotType === "wide_establishing" ||
            beat?.shotType === "dramatic_wide"
              ? 4.5
              : beat?.shotType === "medium_close"
              ? -2.5
              : 0)
        )
      );
      if (Math.abs(this.camera.fov - targetFov) > 0.05) {
        this.camera.fov = damp(this.camera.fov, targetFov, 8, dt);
        this.camera.updateProjectionMatrix();
      }

      const baseCamZ =
        beat?.shotType === "wide_establishing" ||
        beat?.shotType === "dramatic_wide"
          ? 9.8
          : beat?.shotType === "medium_close"
          ? 6.8
          : 8.6;

      const shake =
        beat?.pose === "war_charge" ? Math.sin(timeSec * 28) * 0.035 : 0;

      const targetCamX =
        -(cam?.panX || 0) * 0.002 +
        (beat?.shotType === "tracking_follow"
          ? (shotProgress - 0.5) * 1.1
          : Math.sin(timeSec * 0.9) * 0.25) +
        shake;
      const targetCamY = 1.42 - (cam?.panY || 0) * 0.002 + shake * 0.7;

      this.camera.position.x = damp(this.camera.position.x, targetCamX, 8, dt);
      this.camera.position.y = damp(this.camera.position.y, targetCamY, 8, dt);
      this.camera.position.z = damp(this.camera.position.z, baseCamZ, 8, dt);
      this.camera.lookAt(this.camera.position.x * 0.35, 1.22, 0);

      this.renderer.render(this.scene, this.camera);

      // انتقال جانبي ناعم عند تغير اللقطة
      targetCtx.save();
      targetCtx.clearRect(0, 0, width, height);
      if (this.slideProgress > 0.005) {
        const eased = 1 - Math.pow(1 - this.slideProgress, 3);
        const offsetX = eased * width * this.slideDirection;
        targetCtx.translate(offsetX, 0);
      }
      targetCtx.drawImage(this.threeCanvas, 0, 0, width, height);
      targetCtx.restore();

      return true;
    } catch (e) {
      console.error("[ThreeStage renderToCanvas2D]", e);
      return false;
    }
  }

  dispose() {
    this.lastTimeSec = null;
    if (this.sfx?.ctx && typeof this.sfx.ctx.close === "function") {
      this.sfx.ctx.close().catch(() => {});
    }
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
    this.threeCanvas = null;
    this.scene = null;
    this.camera = null;
  }
}
