import * as THREE from "https://esm.sh/three@0.169.0";

const COLORS = {
  cream: 0xf6ebd6,
  peach: 0xfbd7b6,
  sand: 0xe8d2ad,
  navy: 0x0c192c,
  night: 0x060911,
  gold: 0xc99a50,
  leather: 0x493324,
  steel: 0x8995a3
};

const DRESS = {
  thobe:  { robe: 0x475569, trim: 0xe6b66c },
  abaya:  { robe: 0x172333, trim: 0xc99a50 },
  armor:  { robe: 0x526071, trim: 0xd2a15b },
  shirt:  { robe: 0x3b6e5c, trim: 0xd7b06b },
  hoodie: { robe: 0x334155, trim: 0xb9a17b }
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const damp = (a, b, lambda, dt) =>
  THREE.MathUtils.damp(a, b, lambda, Math.max(0, dt));

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function material(color, roughness = 0.82, metalness = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness
  });
}

function mesh(geometry, mat, parent, position = [0, 0, 0]) {
  const obj = new THREE.Mesh(geometry, mat);
  obj.position.set(...position);
  obj.castShadow = true;
  obj.receiveShadow = true;
  parent.add(obj);
  return obj;
}

function group(parent, position = [0, 0, 0]) {
  const g = new THREE.Group();
  g.position.set(...position);
  parent.add(g);
  return g;
}

function capsuleBetween(parent, a, b, radius, mat) {
  const start = new THREE.Vector3(...a);
  const end = new THREE.Vector3(...b);
  const direction = new THREE.Vector3().subVectors(end, start);
  const length = direction.length();

  const obj = mesh(
    new THREE.CapsuleGeometry(radius, Math.max(0.01, length - radius * 2), 5, 9),
    mat,
    parent
  );

  obj.position.copy(start).add(end).multiplyScalar(0.5);
  obj.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.normalize()
  );

  return obj;
}

function addBox(parent, size, position, mat, rotation = [0, 0, 0]) {
  const obj = mesh(
    new THREE.BoxGeometry(...size),
    mat,
    parent,
    position
  );
  obj.rotation.set(...rotation);
  return obj;
}

function addSphere(parent, radius, position, mat, scale = [1, 1, 1]) {
  const obj = mesh(
    new THREE.SphereGeometry(radius, 20, 14),
    mat,
    parent,
    position
  );
  obj.scale.set(...scale);
  return obj;
}

function addCylinder(parent, rt, rb, height, position, mat, segments = 16) {
  return mesh(
    new THREE.CylinderGeometry(rt, rb, height, segments),
    mat,
    parent,
    position
  );
}

function createCharacter3D(options = {}) {
  const root = new THREE.Group();
  root.name = options.name || "character";

  const dressKey = options.dress || "thobe";
  const colors = DRESS[dressKey] || DRESS.thobe;

  const skinMat = material(options.skinColor || 0xb98260);
  const robeMat = material(colors.robe);
  const trimMat = material(colors.trim, 0.58, 0.12);
  const darkMat = material(0x202b38);
  const clothMat = material(options.cloakColor || colors.robe);
  const metalMat = material(0x84909c, 0.32, 0.72);
  const leatherMat = material(0x493324);
  const whiteMat = material(0xe8e1d3);
  const blackMat = material(0x151515, 0.25);
  const eyeMat = material(0x211914, 0.2);

  const rig = {
    root,
    torso: group(root, [0, 1.18, 0]),
    head: null,
    hips: null,
    leftShoulder: null,
    rightShoulder: null,
    leftElbow: null,
    rightElbow: null,
    leftHip: null,
    rightHip: null,
    leftKnee: null,
    rightKnee: null,
    leftFoot: null,
    rightFoot: null,
    sword: null,
    shield: null,
    banner: null,
    robeMat,
    clothMat,
    dressKey,
    baseY: 0,
    role: options.role || "soldier"
  };

  const torso = rig.torso;

  // الجذع والملابس
  addSphere(torso, 0.34, [0, 0.02, 0], robeMat, [0.95, 1.22, 0.58]);
  addCylinder(torso, 0.34, 0.43, 0.68, [0, -0.43, 0], robeMat, 18);
  addCylinder(torso, 0.355, 0.355, 0.055, [0, 0.39, 0], trimMat, 18);
  addCylinder(torso, 0.36, 0.36, 0.035, [0, -0.77, 0], trimMat, 18);

  // حزام
  addCylinder(torso, 0.365, 0.365, 0.085, [0, -0.22, 0], leatherMat, 18);

  // الرأس
  rig.head = group(torso, [0, 0.65, 0]);
  addSphere(rig.head, 0.205, [0, 0.02, 0], skinMat, [0.86, 1.1, 0.86]);

  // ملامح الوجه
  addSphere(rig.head, 0.026, [-0.075, 0.045, 0.17], eyeMat, [0.65, 0.75, 0.45]);
  addSphere(rig.head, 0.026, [0.075, 0.045, 0.17], eyeMat, [0.65, 0.75, 0.45]);
  addSphere(rig.head, 0.014, [0, -0.025, 0.187], skinMat, [0.8, 1.3, 0.8]);

  // غطاء الرأس
  if (options.headwear !== false) {
    addSphere(rig.head, 0.215, [0, 0.12, -0.005], whiteMat, [1.05, 0.48, 1.02]);
    const band = mesh(
      new THREE.TorusGeometry(0.19, 0.025, 7, 24),
      trimMat,
      rig.head,
      [0, 0.115, 0]
    );
    band.rotation.x = Math.PI / 2;
  }

  // كتفان وذراعان بمفاصل
  rig.leftShoulder = group(torso, [-0.37, 0.27, 0]);
  rig.rightShoulder = group(torso, [0.37, 0.27, 0]);

  function makeArm(shoulder, side) {
    addSphere(shoulder, 0.115, [0, -0.06, 0], robeMat);
    capsuleBetween(shoulder, [0, -0.07, 0], [side * 0.035, -0.37, 0.01], 0.075, robeMat);

    const elbow = group(shoulder, [side * 0.035, -0.37, 0.01]);
    addSphere(elbow, 0.071, [0, 0, 0], trimMat);
    capsuleBetween(elbow, [0, 0, 0], [side * 0.025, -0.31, 0.015], 0.052, skinMat);
    addSphere(elbow, 0.06, [side * 0.025, -0.32, 0.015], skinMat);
    return elbow;
  }

  rig.leftElbow = makeArm(rig.leftShoulder, -1);
  rig.rightElbow = makeArm(rig.rightShoulder, 1);

  // اليدان
  addSphere(rig.leftElbow, 0.052, [-0.025, -0.33, 0.015], skinMat);
  addSphere(rig.rightElbow, 0.052, [0.025, -0.33, 0.015], skinMat);

  // الحوض والساقان
  rig.hips = group(root, [0, 0.79, 0]);
  addSphere(rig.hips, 0.27, [0, 0, 0], robeMat, [1.15, 0.68, 0.7]);

  rig.leftHip = group(rig.hips, [-0.16, -0.12, 0]);
  rig.rightHip = group(rig.hips, [0.16, -0.12, 0]);

  function makeLeg(hip) {
    capsuleBetween(hip, [0, 0, 0], [0, -0.36, 0], 0.095, darkMat);
    const knee = group(hip, [0, -0.36, 0]);
    addSphere(knee, 0.085, [0, 0, 0], robeMat);
    capsuleBetween(knee, [0, 0, 0], [0, -0.36, 0.015], 0.068, darkMat);
    const foot = group(knee, [0, -0.36, 0.015]);
    addBox(foot, [0.13, 0.075, 0.25], [0, -0.025, 0.075], leatherMat);
    return { knee, foot };
  }

  const leftLeg = makeLeg(rig.leftHip);
  const rightLeg = makeLeg(rig.rightHip);
  rig.leftKnee = leftLeg.knee;
  rig.rightKnee = rightLeg.knee;
  rig.leftFoot = leftLeg.foot;
  rig.rightFoot = rightLeg.foot;

  // عباءة خلفية
  const cloak = addBox(
    torso,
    [0.57, 0.83, 0.07],
    [0, -0.32, -0.27],
    clothMat,
    [0.12, 0, 0]
  );
  cloak.name = "cloak";

  // السيف
  rig.sword = group(rig.rightElbow, [0.025, -0.34, 0.02]);
  addBox(rig.sword, [0.045, 0.54, 0.025], [0, 0.28, 0], metalMat);
  addBox(rig.sword, [0.18, 0.045, 0.055], [0, 0.03, 0], trimMat);
  addCylinder(rig.sword, 0.035, 0.035, 0.13, [0, -0.08, 0], leatherMat, 8);
  rig.sword.visible = false;

  // الدرع
  rig.shield = group(rig.leftElbow, [-0.03, -0.31, 0.05]);
  addSphere(rig.shield, 0.19, [0, 0, 0], metalMat, [0.82, 1.12, 0.28]);
  addSphere(rig.shield, 0.045, [0, 0, 0.055], trimMat, [1, 1, 0.5]);
  rig.shield.visible = false;

  // راية صغيرة
  rig.banner = group(torso, [0.31, 0.47, -0.08]);
  addCylinder(rig.banner, 0.012, 0.012, 0.9, [0, 0.42, 0], leatherMat, 7);
  addBox(rig.banner, [0.34, 0.22, 0.018], [0.16, 0.72, 0], trimMat);
  rig.banner.visible = false;

  root.userData.rig = rig;
  return rig;
}

function createHorse3D() {
  const root = new THREE.Group();
  const coat = material(0x70452f);
  const darkCoat = material(0x42291f);
  const maneMat = material(0x211914);
  const leather = material(0x3b2418);
  const metal = material(0xa58a5b, 0.45, 0.35);

  const body = group(root, [0, 1.12, 0]);
  addSphere(body, 0.46, [0, 0, 0], coat, [1.55, 0.9, 0.75]);
  addSphere(body, 0.27, [-0.55, 0.02, 0], coat, [0.85, 1.05, 0.8]);
  addSphere(body, 0.27, [0.55, 0.02, 0], coat, [0.85, 1.05, 0.8]);

  const neck = group(body, [0, 0.25, 0.28]);
  capsuleBetween(neck, [0, 0, 0], [0.02, 0.55, 0.16], 0.19, coat);
  const head = group(neck, [0.02, 0.53, 0.16]);
  addSphere(head, 0.19, [0, 0.02, 0.04], coat, [0.75, 1.15, 0.78]);
  addSphere(head, 0.12, [0, -0.12, 0.17], darkCoat, [0.8, 0.65, 0.75]);
  addSphere(head, 0.035, [-0.105, 0.04, 0.13], material(0x100d0b), [0.7, 0.7, 0.5]);
  addSphere(head, 0.035, [0.105, 0.04, 0.13], material(0x100d0b), [0.7, 0.7, 0.5]);

  // الأذنان
  capsuleBetween(head, [-0.08, 0.14, 0], [-0.12, 0.35, 0], 0.035, darkCoat);
  capsuleBetween(head, [0.08, 0.14, 0], [0.12, 0.35, 0], 0.035, darkCoat);

  // العرف
  for (let i = 0; i < 7; i++) {
    addSphere(neck, 0.065, [
      (i % 2 ? 0.035 : -0.035),
      0.12 + i * 0.075,
      -0.12
    ], maneMat, [0.65, 1.3, 0.6]);
  }

  // الذيل
  const tail = group(body, [0, 0.13, -0.62]);
  capsuleBetween(tail, [0, 0, 0], [0.02, -0.35, -0.18], 0.07, maneMat);
  capsuleBetween(tail, [0.02, -0.35, -0.18], [0.06, -0.65, -0.3], 0.045, maneMat);

  // السرج واللجام
  addBox(body, [0.48, 0.12, 0.55], [0, 0.38, 0], leather);
  addBox(body, [0.43, 0.045, 0.48], [0, 0.46, 0], metal);

  const legs = [];
  for (const x of [-0.3, 0.3]) {
    for (const z of [-0.36, 0.38]) {
      const hip = group(body, [x, -0.12, z]);
      capsuleBetween(hip, [0, 0, 0], [0, -0.38, 0], 0.085, coat);
      const knee = group(hip, [0, -0.38, 0]);
      addSphere(knee, 0.07, [0, 0, 0], darkCoat);
      capsuleBetween(knee, [0, 0, 0], [0, -0.39, 0.015], 0.052, darkCoat);
      addSphere(knee, [0.07, 0.06, 0.08], [0, -0.4, 0.02], leather);
      legs.push({ hip, knee, x, z });
    }
  }

  return {
    root,
    body,
    neck,
    head,
    tail,
    legs,
    baseY: 0
  };
}

function createEnvironment(name) {
  const root = new THREE.Group();
  root.name = `environment_${name}`;

  const sand = material(0xc6a16d);
  const stone = material(0x827767);
  const darkStone = material(0x353b40);
  const cloth = material(0x8b4e35);
  const gold = material(COLORS.gold, 0.45, 0.3);
  const blue = material(0x263b54, 0.55, 0.2);
  const warm = material(0xf3b85c, 0.4, 0.1);
  const ground = material(0x9a7952);

  if (name === "tent_interior") {
    addBox(root, [8, 0.15, 8], [0, -0.1, 0], ground);
    addBox(root, [8, 3.6, 0.16], [0, 1.65, -3.2], cloth);
    addBox(root, [0.16, 3.6, 6.4], [-3.9, 1.65, 0], cloth);
    addBox(root, [0.16, 3.6, 6.4], [3.9, 1.65, 0], cloth);

    const roof = mesh(
      new THREE.ConeGeometry(5.1, 2.2, 4),
      cloth,
      root,
      [0, 3.5, 0]
    );
    roof.rotation.y = Math.PI / 4;

    addCylinder(root, 0.075, 0.075, 4.8, [0, 2.2, 0], gold, 10);
    addBox(root, [3.2, 0.06, 2.4], [0, 0.01, 0.5], material(0x744d3b));
    addSphere(root, 0.12, [0.8, 0.5, 0.5], warm);
  }

  if (name === "camp_exterior") {
    addBox(root, [80, 0.1, 80], [0, -0.2, 0], sand);

    for (let i = 0; i < 9; i++) {
      const x = (hash(i + 4) - 0.5) * 24;
      const z = -7 - hash(i + 13) * 22;
      const dune = addSphere(root, 1, [x, -0.05, z], sand, [
        4 + hash(i) * 4,
        0.5 + hash(i + 2) * 0.4,
        2 + hash(i + 3) * 3
      ]);
      dune.rotation.y = hash(i + 5) * 2;
    }

    for (let i = 0; i < 4; i++) {
      const x = -7 + i * 4.5;
      const tent = mesh(
        new THREE.ConeGeometry(2.1, 2.6, 4),
        cloth,
        root,
        [x, 1.2, -7 - (i % 2) * 2]
      );
      tent.rotation.y = Math.PI / 4;
    }
  }

  if (name === "battlefield") {
    addBox(root, [100, 0.12, 100], [0, -0.18, 0], sand);

    for (let i = 0; i < 22; i++) {
      const x = (hash(i + 30) - 0.5) * 30;
      const z = -4 - hash(i + 60) * 22;
      const rock = addSphere(root, 0.4 + hash(i + 10) * 0.6, [x, 0, z], stone);
      rock.scale.set(1.4, 0.55, 0.8);
    }

    for (let i = 0; i < 5; i++) {
      const pole = addCylinder(root, 0.035, 0.035, 3.2, [
        -11 + i * 5.5, 1.6, -12 - (i % 2) * 3
      ], darkStone, 8);

      const flag = addBox(root, [0.95, 0.6, 0.035], [
        -10.5 + i * 5.5, 2.65, -12 - (i % 2) * 3
      ], i % 2 ? cloth : blue);
      flag.userData.flag = true;
      flag.userData.seed = i;
      pole.userData.flagPole = true;
    }
  }

  if (name === "desert") {
    addBox(root, [100, 0.1, 100], [0, -0.15, 0], sand);
    for (let i = 0; i < 16; i++) {
      const dune = addSphere(root, 1, [
        (hash(i + 2) - 0.5) * 40,
        -0.1,
        -8 - hash(i + 5) * 30
      ], sand, [5 + hash(i) * 5, 0.5, 2.5 + hash(i + 1) * 3]);
      dune.rotation.y = hash(i + 3);
    }
  }

  if (name === "cave" || name === "passage") {
    addBox(root, [10, 0.2, 40], [0, -0.15, -8], darkStone);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        addBox(root, [1.1, 4 + hash(i) * 1.4, 5.8], [
          side * 4.5, 1.7, -i * 5.4
        ], stone);
      }
    }
    for (let i = 0; i < 7; i++) {
      const arch = mesh(
        new THREE.TorusGeometry(4.2, 0.42, 8, 18, Math.PI),
        stone,
        root,
        [0, 3.1, -i * 5.4]
      );
      arch.rotation.z = Math.PI;
    }
    for (let i = 0; i < 5; i++) {
      addSphere(root, 0.13, [
        (hash(i) - 0.5) * 6,
        1.2 + hash(i + 4) * 1.8,
        -i * 7
      ], warm);
    }
  }

  if (name === "hall" || name === "ancient_city" || name === "castle") {
    addBox(root, [18, 0.2, 18], [0, -0.12, -3], stone);

    for (let x = -1; x <= 1; x += 2) {
      for (let z = -1; z <= 1; z += 2) {
        addCylinder(root, 0.32, 0.42, 5.4, [x * 7.2, 2.7, -3 + z * 7.2], stone);
        addCylinder(root, 0.48, 0.48, 0.16, [x * 7.2, 5.45, -3 + z * 7.2], gold);
      }
    }

    addBox(root, [8, 5.5, 0.6], [0, 2.75, -11], darkStone);
    addBox(root, [2.6, 3.8, 0.3], [0, 1.9, -10.65], gold);
    addBox(root, [1.8, 3.1, 0.2], [0, 1.55, -10.45], darkStone);

    for (let i = 0; i < 4; i++) {
      const lamp = addSphere(root, 0.16, [
        -5 + i * 3.3, 3.9, -5
      ], warm);
      lamp.userData.glow = true;
    }
  }

  if (name === "mosque") {
    addBox(root, [13, 4.2, 10], [0, 1.9, -4], stone);
    addBox(root, [13.4, 0.3, 10.4], [0, 4.1, -4], gold);

    const dome = mesh(
      new THREE.SphereGeometry(3.1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      material(0x477b80, 0.4, 0.15),
      root,
      [0, 4.25, -4]
    );

    addCylinder(root, 0.5, 0.72, 7, [-7, 3.5, -4], stone);
    mesh(
      new THREE.ConeGeometry(0.6, 1.4, 12),
      gold,
      root,
      [-7, 7.7, -4]
    );

    for (let i = -2; i <= 2; i++) {
      addBox(root, [0.8, 1.8, 0.1], [i * 2.2, 1.5, 1.05], blue);
    }
    dome.name = "main_dome";
  }

  if (name === "city") {
    addBox(root, [90, 0.1, 90], [0, -0.15, 0], sand);

    for (let i = 0; i < 15; i++) {
      const x = (hash(i + 90) - 0.5) * 28;
      const z = -7 - hash(i + 100) * 24;
      const h = 2.5 + hash(i + 110) * 4.5;
      const w = 1.5 + hash(i + 120) * 2;

      const house = addBox(root, [w, h, w], [x, h / 2, z], stone);
      house.rotation.y = hash(i + 130) * 0.15;

      addBox(root, [w + 0.15, 0.18, w + 0.15], [
        x, h + 0.05, z
      ], darkStone);

      for (let j = 0; j < 2; j++) {
        addBox(root, [0.32, 0.55, 0.08], [
          x - 0.35 + j * 0.7, h * 0.55, z + w / 2 + 0.05
        ], blue);
      }
    }

    // بوابة المدينة
    addBox(root, [7, 5.2, 0.7], [0, 2.6, -17], stone);
    addBox(root, [2.5, 3.7, 0.35], [0, 1.85, -16.6], darkStone);
    addCylinder(root, 0.12, 0.12, 1.5, [0, 5.7, -17], gold);
  }

  return root;
}

const ENVIRONMENTS = [
  "tent_interior",
  "camp_exterior",
  "battlefield",
  "desert",
  "mosque",
  "city",
  "cave",
  "passage",
  "hall",
  "ancient_city",
  "castle"
];

export class ThreeStage {
  constructor(options = {}) {
    this.options = options;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.initialized = false;
    this.disposed = false;

    this.hero = null;
    this.companions = [];
    this.horse = null;
    this.environments = {};
    this.particles = [];

    this.lastTimeSec = null;
    this.lastBeatId = null;
    this.lastWidth = 0;
    this.lastHeight = 0;
    this.activeEnvironment = "desert";

    this._scratch = new THREE.Vector3();
    this._target = new THREE.Vector3();
  }

  ensureInitialized(width, height) {
    if (this.initialized) return true;
    if (this.disposed) return false;

    try {
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(COLORS.cream);
      this.scene.fog = new THREE.Fog(COLORS.cream, 18, 58);

      this.camera = new THREE.PerspectiveCamera(
        38,
        Math.max(1, width) / Math.max(1, height),
        0.1,
        180
      );
      this.camera.position.set(0, 3.1, 10.5);
      this.camera.lookAt(0, 1.2, 0);

      this.renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
        preserveDrawingBuffer: true
      });

      this.renderer.setPixelRatio(Math.min(
        window.devicePixelRatio || 1,
        this.options.maxPixelRatio || 1.6
      ));
      this.renderer.setSize(Math.max(1, width), Math.max(1, height), false);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;

      this.scene.add(new THREE.HemisphereLight(0xffe9cb, 0x39404c, 2.1));

      const key = new THREE.DirectionalLight(0xffe0b5, 3.0);
      key.position.set(-5, 9, 7);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.left = -16;
      key.shadow.camera.right = 16;
      key.shadow.camera.top = 16;
      key.shadow.camera.bottom = -16;
      this.scene.add(key);

      const fill = new THREE.DirectionalLight(0x9bb7dc, 1.05);
      fill.position.set(6, 4, -7);
      this.scene.add(fill);

      const rim = new THREE.DirectionalLight(0xffbd72, 1.25);
      rim.position.set(0, 5, -9);
      this.scene.add(rim);

      const floor = mesh(
        new THREE.PlaneGeometry(180, 180),
        material(0xa78a64),
        this.scene,
        [0, -0.12, -10]
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;

      for (const name of ENVIRONMENTS) {
        const env = createEnvironment(name);
        env.visible = name === "desert";
        this.scene.add(env);
        this.environments[name] = env;
      }

      this.hero = createCharacter3D({
        name: "hero",
        dress: "armor",
        role: "hero"
      });
      this.hero.root.position.set(0, 0, 0);
      this.scene.add(this.hero.root);

      const companionDresses = ["thobe", "shirt", "armor"];
      for (let i = 0; i < 3; i++) {
        const c = createCharacter3D({
          name: `companion_${i}`,
          dress: companionDresses[i],
          role: "soldier"
        });
        c.root.scale.setScalar(0.88 + i * 0.035);
        c.root.position.set((i - 1) * 1.25, 0, -1.2 - (i % 2) * 0.4);
        this.scene.add(c.root);
        this.companions.push(c);
      }

      this.horse = createHorse3D();
      this.horse.root.position.set(1.6, 0, -0.8);
      this.horse.root.visible = false;
      this.scene.add(this.horse.root);

      this.createParticles();
      this.initialized = true;
      this.lastWidth = width;
      this.lastHeight = height;
      return true;
    } catch (error) {
      console.error("ThreeStage initialization failed:", error);
      this.dispose();
      return false;
    }
  }

  createParticles() {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xf3d5a3,
      transparent: true,
      opacity: 0.42
    });

    for (let i = 0; i < 42; i++) {
      const p = mesh(
        new THREE.SphereGeometry(0.018 + hash(i) * 0.025, 6, 5),
        mat,
        this.scene
      );
      p.userData.seed = i;
      this.particles.push(p);
    }
  }

  resize(width, height) {
    if (!this.renderer || !this.camera) return;
    width = Math.max(1, Math.floor(width));
    height = Math.max(1, Math.floor(height));

    if (width === this.lastWidth && height === this.lastHeight) return;

    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.lastWidth = width;
    this.lastHeight = height;
  }

  detectEnvironmentType(beat = {}) {
    const explicit = String(
      beat.locationType || beat.environment || beat.location || ""
    ).toLowerCase();

    const text = [
      beat.text,
      beat.sentence,
      beat.description,
      beat.visualDescription,
      beat.action,
      beat.storyAct
    ].filter(Boolean).join(" ").toLowerCase();

    const value = `${explicit} ${text}`;

    if (/tent_interior|داخل الخيمة|داخل المخيم|الخيمة من الداخل/.test(value)) {
      return "tent_interior";
    }
    if (/mosque|مسجد|مئذنة|محراب/.test(value)) return "mosque";
    if (/cave|كهف|مغارة|كهف مظلم/.test(value)) return "cave";
    if (/passage|corridor|ممر|دهليز|نفق/.test(value)) return "passage";
    if (/ancient_city|المدينة القديمة|مدينة أثرية|مدينة مهجورة/.test(value)) {
      return "ancient_city";
    }
    if (/castle|قلعة|حصن|قصر محصن/.test(value)) return "castle";
    if (/hall|قاعة|عرش|قاعة العرش|معبد/.test(value)) return "hall";
    if (/battlefield|battle|معركة|قتال|ساحة الحرب/.test(value)) {
      return "battlefield";
    }
    if (/camp_exterior|معسكر|مخيم|خيام الجنود/.test(value)) {
      return "camp_exterior";
    }
    if (/city|مدينة|سوق|بيوت|أزقة/.test(value)) return "city";
    if (/desert|صحراء|رمال|كثبان/.test(value)) return "desert";

    const act = this.getActiveAction(beat, 0);
    if (act && /battle|charge|attack|war|fight/.test(act)) return "battlefield";

    return "desert";
  }

  getActiveAction(beat = {}, shotProgress = 0) {
    const sequence = Array.isArray(beat.actionSequence)
      ? beat.actionSequence
      : [];

    if (!sequence.length) {
      return String(
        beat.actionBeat ||
        beat.action ||
        beat.pose ||
        "idle"
      ).toLowerCase();
    }

    const total = sequence.reduce((sum, item) => {
      const d = Number(
        item?.duration ?? item?.d ?? item?.seconds ?? item?.length ?? 1
      );
      return sum + Math.max(0.05, Number.isFinite(d) ? d : 1);
    }, 0);

    let cursor = clamp(shotProgress, 0, 0.9999) * total;

    for (const item of sequence) {
      const duration = Math.max(
        0.05,
        Number(item?.duration ?? item?.d ?? item?.seconds ?? item?.length ?? 1)
      );

      if (cursor <= duration) {
        return String(
          item?.type || item?.action || item?.id || item?.name || "idle"
        ).toLowerCase();
      }
      cursor -= duration;
    }

    const last = sequence[sequence.length - 1];
    return String(last?.type || last?.action || last?.id || "idle").toLowerCase();
  }

  updateEnvironment(beat, timeSec) {
    const type = this.detectEnvironmentType(beat);
    this.activeEnvironment = type;

    for (const [name, env] of Object.entries(this.environments)) {
      env.visible = name === type;
    }

    const night = /night|ليل|ظلام|ليلاً/.test(
      `${beat.timeOfDay || ""} ${beat.text || ""} ${beat.description || ""}`
    );

    const bg = night
      ? COLORS.night
      : type === "tent_interior" || type === "hall"
        ? COLORS.peach
        : type === "desert" || type === "camp_exterior"
          ? COLORS.sand
          : COLORS.cream;

    this.scene.background.setHex(bg);
    this.scene.fog.color.setHex(bg);
    this.scene.fog.near = night ? 9 : 18;
    this.scene.fog.far = night ? 42 : 58;

    for (const p of this.particles) {
      const seed = p.userData.seed;
      const t = timeSec * (0.22 + hash(seed + 8) * 0.25);
      p.position.set(
        (hash(seed) - 0.5) * 15 + Math.sin(t + seed) * 0.22,
        0.4 + hash(seed + 1) * 4 + Math.sin(t * 1.5 + seed) * 0.25,
        -2 - hash(seed + 2) * 18
      );
      p.visible = night || type === "tent_interior" ||
        type === "cave" || type === "passage";
    }

    const env = this.environments[type];
    if (env) {
      env.traverse(obj => {
        if (obj.userData.flag) {
          obj.rotation.z = Math.sin(timeSec * 2.2 + obj.userData.seed) * 0.09;
        }
      });
    }
  }

  updateHorseAndHero(beat, action, phase, timeSec) {
    const mounted = Boolean(beat.hasHorse) ||
      /mount_horse|mounted|gallop|horse_charge|ride|امتطاء|يمتطي|على ظهر الحصان/.test(action);

    const horseActive = mounted ||
      /horse|حصان|خيل|جواد/.test(String(beat.text || ""));

    this.horse.root.visible = horseActive;

    if (!horseActive) {
      this.hero.root.position.set(0, 0, 0);
      this.hero.root.rotation.z = 0;
      return;
    }

    const gait = /gallop|charge|war_charge|horse_charge|عدو|ينطلق/.test(action)
      ? 2.2
      : 1.15;

    const cycle = timeSec * gait * 7.5;
    const bounce = Math.abs(Math.sin(cycle)) * (gait > 2 ? 0.18 : 0.055);

    this.horse.root.position.set(
      1.15,
      bounce,
      -0.35
    );
    this.horse.root.rotation.y = -0.08;
    this.horse.body.rotation.z = Math.sin(cycle * 0.5) * 0.035;
    this.horse.neck.rotation.x = Math.sin(cycle) * 0.06;
    this.horse.head.rotation.x = Math.sin(cycle + 0.8) * 0.08;
    this.horse.tail.rotation.x = Math.sin(timeSec * 3.4) * 0.16;

    const offsets = [
      0,
      Math.PI,
      Math.PI * 0.5,
      Math.PI * 1.5
    ];

    this.horse.legs.forEach((leg, i) => {
      const p = cycle + offsets[i];
      const front = leg.z > 0;
      leg.hip.rotation.x = Math.sin(p) * (front ? 0.62 : 0.48);
      leg.knee.rotation.x = Math.max(0, Math.cos(p + 0.45)) * 0.95;
    });

    if (mounted) {
      this.hero.root.position.set(-0.1, 1.1 + bounce, -0.15);
      this.hero.root.rotation.x = -0.12;
      this.hero.leftHip.rotation.x = -0.35;
      this.hero.rightHip.rotation.x = -0.35;
      this.hero.leftKnee.rotation.x = 0.85;
      this.hero.rightKnee.rotation.x = 0.85;
      this.hero.leftShoulder.rotation.x = -0.35;
      this.hero.rightShoulder.rotation.x = -0.35;
    }
  }

  applyPoseToRig(rig, beat, action, phase, timeSec, index = 0) {
    const pose = String(beat.pose || "sentinel_stand").toLowerCase();
    const walk = /walk|run|charge|advance|retreat|exit_tent|دخول|خروج|يسير|يجري/.test(action);
    const run = /run|charge|gallop|horse_charge|war_charge|يجري|ينطلق/.test(action);
    const attack = /attack|strike|slash|sword|ضرب|هجوم|يهاجم|سيف/.test(action);
    const defend = /defend|guard|shield|protect|دفاع|يحمي|درع/.test(action);
    const victory = /victory|celebrate|raise|triumph|انتصار|يرفع/.test(action);
    const wake = /wake|awak|surprise|صحوة|يستيقظ|ينهض/.test(action);
    const point = /point|command|rally|يشير|يأمر|ينادي/.test(action);
    const mounted = Boolean(beat.hasHorse) ||
      /mount_horse|mounted|gallop|horse_charge|ride|يمتطي/.test(action);

    const cycle = timeSec * (run ? 9.2 : 5.2) + index * 1.7;
    const stride = walk ? Math.sin(cycle) : 0;
    const bob = walk ? Math.abs(Math.sin(cycle * 2)) * (run ? 0.075 : 0.025) : 0;

    rig.root.position.y = mounted ? rig.root.position.y : bob;
    rig.root.rotation.y = index === 0 ? 0 : Math.sin(timeSec * 0.6 + index) * 0.025;
    rig.root.rotation.z = walk ? Math.sin(cycle) * (run ? 0.055 : 0.025) : 0;

    rig.torso.rotation.x = walk ? (run ? -0.17 : -0.07) : 0;
    rig.torso.rotation.z = walk ? Math.sin(cycle) * 0.045 : 0;
    rig.head.rotation.x = wake ? -0.18 + Math.sin(phase * Math.PI) * 0.12 : 0;
    rig.head.rotation.y = point ? -0.12 : Math.sin(timeSec * 0.35 + index) * 0.025;

    if (!mounted) {
      rig.leftHip.rotation.x = stride;
      rig.rightHip.rotation.x = -stride;
      rig.leftKnee.rotation.x = Math.max(0, -stride) * (run ? 1.0 : 0.5);
      rig.rightKnee.rotation.x = Math.max(0, stride) * (run ? 1.0 : 0.5);
      rig.leftFoot.rotation.x = -rig.leftHip.rotation.x * 0.3;
      rig.rightFoot.rotation.x = -rig.rightHip.rotation.x * 0.3;
    }

    // الذراعان يتحركان عكس الساقين أثناء المشي
    rig.leftShoulder.rotation.x = walk ? -stride * 0.62 : 0;
    rig.rightShoulder.rotation.x = walk ? stride * 0.62 : 0;
    rig.leftElbow.rotation.x = walk ? -0.12 : 0;
    rig.rightElbow.rotation.x = walk ? -0.12 : 0;

    // أفعال الاستيقاظ والنهوض
    if (wake || /stand_up|ينهض|يقف/.test(action)) {
      const rise = smooth(0.05, 0.9, phase);
      rig.torso.rotation.x = -0.35 * (1 - rise);
      rig.root.position.y = 0.08 * (1 - rise);
      rig.leftShoulder.rotation.x = -0.25 * (1 - rise);
      rig.rightShoulder.rotation.x = -0.25 * (1 - rise);
    }

    // الهجوم بالسيف
    rig.sword.visible = attack ||
      /sword_salute|تحية بالسيف/.test(pose);

    if (attack) {
      const swing = Math.sin(phase * Math.PI);
      rig.rightShoulder.rotation.x = -1.5 + swing * 0.75;
      rig.rightShoulder.rotation.z = -0.5 - swing * 0.8;
      rig.rightElbow.rotation.x = -0.6 + swing * 0.5;
      rig.torso.rotation.y = -0.22 + swing * 0.55;
    } else if (/sword_salute/.test(pose)) {
      rig.rightShoulder.rotation.x = -1.85;
      rig.rightShoulder.rotation.z = -0.3;
      rig.rightElbow.rotation.x = -0.25;
    }

    // الدفاع بالدرع
    rig.shield.visible = defend || /shield_guard/.test(pose);
    if (defend) {
      rig.leftShoulder.rotation.x = -0.8;
      rig.leftShoulder.rotation.z = 0.55;
      rig.leftElbow.rotation.x = -0.3;
      rig.torso.rotation.x = -0.12;
    }

    // رفع السلاح أو الراية في النصر
    if (victory || /victory_raise|commander_rally/.test(pose)) {
      rig.rightShoulder.rotation.x = -2.4;
      rig.rightShoulder.rotation.z = -0.18;
      rig.rightElbow.rotation.x = -0.25;
      rig.banner.visible = victory;
    } else {
      rig.banner.visible = /banner|flag|راية/.test(action);
    }

    // توجيه الجنود
    if (point || /commander_rally|strategist_plan/.test(pose)) {
      rig.rightShoulder.rotation.x = -1.15;
      rig.rightShoulder.rotation.z = -0.25;
      rig.rightElbow.rotation.x = -0.2;
      rig.head.rotation.y = -0.16;
    }

    if (/deep_question/.test(pose)) {
      rig.rightShoulder.rotation.x = -0.8;
      rig.rightElbow.rotation.x = -0.7;
      rig.head.rotation.x = 0.18;
    }

    if (/scholar_scroll|message_note/.test(pose)) {
      rig.leftShoulder.rotation.x = -0.65;
      rig.rightShoulder.rotation.x = -0.65;
      rig.leftElbow.rotation.x = -0.75;
      rig.rightElbow.rotation.x = -0.75;
    }

    if (/archer_aim/.test(pose) || /archer|aim|قوس|سهم/.test(action)) {
      rig.leftShoulder.rotation.x = -1.35;
      rig.rightShoulder.rotation.x = -1.1;
      rig.leftElbow.rotation.x = -0.2;
      rig.rightElbow.rotation.x = -0.9;
      rig.torso.rotation.y = 0.18;
    }

    if (/frozen_time/.test(pose)) {
      rig.root.rotation.y = 0;
      rig.torso.rotation.x = -0.04;
    }

    if (/awakening_light/.test(pose) || /activate_orb|نور|كرة الضوء/.test(action)) {
      rig.leftShoulder.rotation.x = -1.25;
      rig.rightShoulder.rotation.x = -1.25;
      rig.leftElbow.rotation.x = -0.45;
      rig.rightElbow.rotation.x = -0.45;
      rig.head.rotation.x = -0.12;
    }

    // اختلاف بسيط بين الشخصيات المساعدة
    if (index > 0) {
      const variation = index * 0.13;
      rig.torso.rotation.z += Math.sin(timeSec * 0.8 + index) * 0.018;
      rig.head.rotation.y += variation * 0.12;
    }
  }

  updateCast(beat, action, phase, timeSec) {
    const show = Boolean(
      beat.showEnsemble ||
      beat.castRoles?.length ||
      /army|soldier|companions|جنود|جيش|رفاق/.test(
        `${action} ${beat.text || ""}`
      )
    );

    this.companions.forEach((rig, i) => {
      rig.root.visible = show;
      if (!show) return;

      const side = i % 2 ? 1 : -1;
      rig.root.position.x = side * (1.25 + Math.floor(i / 2) * 0.7);
      rig.root.position.z = -1.2 - i * 0.35;

      const role = beat.castRoles?.[i];
      const roleText = typeof role === "string"
        ? role
        : role?.role || role?.name || "";

      const companionBeat = {
        ...beat,
        pose: /commander|قائد/.test(roleText)
          ? "commander_rally"
          : /archer|رامي/.test(roleText)
            ? "archer_aim"
            : beat.pose
      };

      const companionAction = /battle|charge|attack|war|قتال|معركة/.test(action)
        ? (i === 0 ? "advance" : "defend")
        : action;

      this.applyPoseToRig(
        rig,
        companionBeat,
        companionAction,
        phase,
        timeSec,
        i + 1
      );
    });
  }

  updateCamera(beat, phase, timeSec, width, height) {
    const camera = beat.cameraOffset || {};
    const targetX = Number(camera.x ?? 0);
    const targetY = Number(camera.y ?? 1.15);
    const targetZ = Number(camera.z ?? 0);

    const shot = String(beat.shotType || beat.cameraShot || "").toLowerCase();
    let distance = 10.5;
    if (/close|closeup|portrait|قريب/.test(shot)) distance = 6.8;
    if (/wide|establishing|واسع/.test(shot)) distance = 15.5;
    if (/extreme/.test(shot)) distance = 5.3;

    const cameraMovement = String(beat.cameraMovement || "").toLowerCase();
    const move = /push|zoom_in|dolly_in|اقتراب/.test(cameraMovement)
      ? -1.4 * phase
      : /pull|zoom_out|dolly_out|ابتعاد/.test(cameraMovement)
        ? 1.5 * phase
        : 0;

    const finalDistance = distance + move;
    this.camera.position.set(
      targetX + Math.sin(timeSec * 0.13) * 0.04,
      targetY + 2.0,
      finalDistance + targetZ
    );
    this.camera.lookAt(targetX, targetY, targetZ);

    if (/pan_left|pan_right|orbit|دوران/.test(cameraMovement)) {
      this.camera.position.x += Math.sin(phase * Math.PI) * 1.15;
    }

    this.camera.fov = /close|portrait|قريب/.test(shot) ? 34 : 38;
    this.camera.updateProjectionMatrix();
  }

  renderFallback(ctx, beat, width, height) {
    const bg = beat?.background || "#d8c3a0";
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "rgba(25,30,38,.22)";
    ctx.fillRect(0, height * 0.7, width, height * 0.3);
  }

  renderToCanvas2D(
    targetCtx,
    beat = {},
    timeSec = 0,
    cameraOffset = {},
    width = 1,
    height = 1,
    beatIndex = 0
  ) {
    if (!targetCtx || !Number.isFinite(timeSec)) return;

    width = Math.max(1, Math.floor(width));
    height = Math.max(1, Math.floor(height));

    if (!this.ensureInitialized(width, height)) {
      this.renderFallback(targetCtx, beat, width, height);
      return;
    }

    this.resize(width, height);

    const duration = Math.max(0.1, Number(beat.duration || 4));
    const localTime = Math.max(0, timeSec - Number(beat.t || 0));
    const phase = clamp(localTime / duration, 0, 1);
    const action = this.getActiveAction(beat, phase);

    this.updateEnvironment(beat, timeSec);
    this.updateHorseAndHero(beat, action, phase, timeSec);
    this.applyPoseToRig(this.hero, beat, action, phase, timeSec, 0);
    this.updateCast(beat, action, phase, timeSec);
    this.updateCamera(beat, phase, timeSec, width, height);

    // انتقال ناعم لا يزيح الصورة خارج إطار الرسم
    const transition = String(beat.transition || "").toLowerCase();
    const fadeIn = smooth(0, 0.16, phase);
    const fadeOut = 1 - smooth(0.84, 1, phase);
    const opacity = transition === "fade" || transition === "dissolve"
      ? Math.min(fadeIn, fadeOut)
      : 1;

    this.renderer.setClearColor(0x000000, 0);
    this.renderer.render(this.scene, this.camera);

    targetCtx.save();
    targetCtx.clearRect(0, 0, width, height);
    targetCtx.globalAlpha = opacity;
    targetCtx.drawImage(
      this.renderer.domElement,
      0,
      0,
      width,
      height
    );
    targetCtx.restore();

    this.lastTimeSec = timeSec;
    this.lastBeatId = beat.id ?? beatIndex;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;

    if (this.scene) {
      this.scene.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();

        if (obj.material) {
          const materials = Array.isArray(obj.material)
            ? obj.material
            : [obj.material];

          materials.forEach(mat => {
            for (const value of Object.values(mat)) {
              if (value && value.isTexture) value.dispose();
            }
            mat.dispose();
          });
        }
      });
    }

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss();
      this.renderer.domElement.width = 1;
      this.renderer.domElement.height = 1;
    }

    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.hero = null;
    this.horse = null;
    this.companions = [];
    this.environments = {};
    this.particles = [];
    this.initialized = false;
  }
}

export default ThreeStage;
