import * as THREE from "https://esm.sh/three@0.169.0";

const BG_HEX = {
  cream: 0xf7eedc,
  peach: 0xfce1c7,
  sand: 0xf0dfc2,
  navy: 0x0e1a2b,
  night: 0x070a10
};

const DRESS_COLORS = {
  thobe: { robe: 0xfaf6f0, trim: 0xee7b30 },
  abaya: { robe: 0x253449, trim: 0xee7b30 },
  armor: { robe: 0x7c8b9e, trim: 0xd97724 },
  shirt: { robe: 0x5f8f7c, trim: 0xfaf6f0 },
  hoodie: { robe: 0x37475e, trim: 0xee7b30 }
};

function createCharacter3D(paletteAccent = 0xee7b30) {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x2a211b,
    roughness: 0.45,
    metalness: 0.05
  });
  const robeMat = new THREE.MeshStandardMaterial({
    color: 0x253449,
    roughness: 0.65,
    metalness: 0.08
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: paletteAccent,
    roughness: 0.4,
    metalness: 0.15
  });
  const darkLimbMat = new THREE.MeshStandardMaterial({
    color: 0x161311,
    roughness: 0.7,
    metalness: 0.1
  });

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 1.02, 0);
  root.add(torsoPivot);

  const chestMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.34, 0.7, 20),
    robeMat
  );
  chestMesh.position.set(0, 0.35, 0);
  torsoPivot.add(chestMesh);

  const skirtMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.52, 0.86, 20),
    robeMat
  );
  skirtMesh.position.set(0, -0.43, 0);
  torsoPivot.add(skirtMesh);

  const sashMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.37, 0.11, 20),
    trimMat
  );
  sashMesh.position.set(0, 0.02, 0);
  torsoPivot.add(sashMesh);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.82, 0);
  torsoPivot.add(headPivot);

  const headMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 24, 24),
    skinMat
  );
  headMesh.position.set(0, 0.23, 0);
  headPivot.add(headMesh);

  const turbanBase = new THREE.Mesh(
    new THREE.TorusGeometry(0.19, 0.075, 14, 28),
    trimMat
  );
  turbanBase.rotation.x = Math.PI / 2;
  turbanBase.position.set(0, 0.4, 0);
  headPivot.add(turbanBase);

  const turbanTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 18, 18),
    trimMat
  );
  turbanTop.scale.set(1.08, 0.52, 1.08);
  turbanTop.position.set(0, 0.45, 0);
  headPivot.add(turbanTop);

  const rShoulder = new THREE.Group();
  rShoulder.position.set(0.34, 0.6, 0);
  torsoPivot.add(rShoulder);

  const rUpperArm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.07, 0.34, 8, 14),
    darkLimbMat
  );
  rUpperArm.position.set(0, -0.21, 0);
  rShoulder.add(rUpperArm);

  const rElbow = new THREE.Group();
  rElbow.position.set(0, -0.42, 0);
  rShoulder.add(rElbow);

  const rForearm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.06, 0.32, 8, 14),
    skinMat
  );
  rForearm.position.set(0, -0.19, 0);
  rElbow.add(rForearm);

  const lShoulder = new THREE.Group();
  lShoulder.position.set(-0.34, 0.6, 0);
  torsoPivot.add(lShoulder);

  const lUpperArm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.07, 0.34, 8, 14),
    darkLimbMat
  );
  lUpperArm.position.set(0, -0.21, 0);
  lShoulder.add(lUpperArm);

  const lElbow = new THREE.Group();
  lElbow.position.set(0, -0.42, 0);
  lShoulder.add(lElbow);

  const lForearm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.06, 0.32, 8, 14),
    skinMat
  );
  lForearm.position.set(0, -0.19, 0);
  lElbow.add(lForearm);

  const rHip = new THREE.Group();
  rHip.position.set(0.16, 0.02, 0);
  root.add(rHip);

  const rLeg = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.09, 0.76, 8, 14),
    darkLimbMat
  );
  rLeg.position.set(0, -0.47, 0);
  rHip.add(rLeg);

  const lHip = new THREE.Group();
  lHip.position.set(-0.16, 0.02, 0);
  root.add(lHip);

  const lLeg = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.09, 0.76, 8, 14),
    darkLimbMat
  );
  lLeg.position.set(0, -0.47, 0);
  lHip.add(lLeg);

  const swordGroup = new THREE.Group();
  swordGroup.position.set(0, -0.34, 0.06);
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.85, 0.012),
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.75,
      roughness: 0.25
    })
  );
  blade.position.set(0, 0.42, 0);
  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.035, 0.05),
    trimMat
  );
  swordGroup.add(blade, guard);
  swordGroup.visible = false;
  rElbow.add(swordGroup);

  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(0, -0.32, 0.12);
  const shieldDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.05, 24),
    robeMat
  );
  shieldDisc.rotation.x = Math.PI / 2;
  const shieldRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.03, 10, 24),
    trimMat
  );
  shieldGroup.add(shieldDisc, shieldRim);
  shieldGroup.visible = false;
  lElbow.add(shieldGroup);

  const bannerGroup = new THREE.Group();
  bannerGroup.position.set(0, -0.34, 0.05);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 1.85, 10),
    darkLimbMat
  );
  pole.position.set(0, 0.85, 0);
  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.28, 0.025),
    trimMat
  );
  cloth.position.set(0.28, 1.55, 0);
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
    bannerGroup
  };
}

function createHorse3D() {
  const root = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0x4a3121,
    roughness: 0.7
  });
  const maneMat = new THREE.MeshStandardMaterial({
    color: 0x181310,
    roughness: 0.85
  });
  const tackMat = new THREE.MeshStandardMaterial({
    color: 0xee7b30,
    roughness: 0.45
  });

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.3, 1.1, 8, 16),
    coatMat
  );
  body.rotation.z = Math.PI / 2;
  body.position.set(0, 1.02, 0);
  root.add(body);

  const saddle = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.13, 0.64),
    tackMat
  );
  saddle.position.set(0, 1.31, 0);
  root.add(saddle);

  const neckGroup = new THREE.Group();
  neckGroup.position.set(0.55, 1.18, 0);
  root.add(neckGroup);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.22, 0.68, 14),
    coatMat
  );
  neck.rotation.z = -0.52;
  neck.position.set(0.17, 0.26, 0);
  neckGroup.add(neck);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.2, 0.2),
    coatMat
  );
  head.rotation.z = -0.35;
  head.position.set(0.4, 0.52, 0);
  neckGroup.add(head);

  const mane = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.58, 0.11),
    maneMat
  );
  mane.rotation.z = -0.52;
  mane.position.set(0.1, 0.3, 0);
  neckGroup.add(mane);

  const legGeo = new THREE.CylinderGeometry(0.06, 0.048, 0.85, 10);
  const legPositions = [
    [0.42, 0.42, 0.17],
    [0.42, 0.42, -0.17],
    [-0.42, 0.42, 0.17],
    [-0.42, 0.42, -0.17]
  ];
  const legs = legPositions.map(([lx, ly, lz]) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, 0.85, lz);
    const mesh = new THREE.Mesh(legGeo, coatMat);
    mesh.position.set(0, -ly * 0.5, 0);
    pivot.add(mesh);
    root.add(pivot);
    return pivot;
  });

  return { root, neckGroup, legs };
}

function buildEnvironmentSets(scene) {
  const envMat = new THREE.MeshStandardMaterial({
    color: 0xd8c29e,
    roughness: 0.85,
    metalness: 0.05
  });
  const tentMat = new THREE.MeshStandardMaterial({
    color: 0xc9a87c,
    roughness: 0.85,
    side: THREE.DoubleSide
  });
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x3b281c,
    roughness: 0.8
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xee7b30,
    roughness: 0.45
  });
  const windowLitMat = new THREE.MeshStandardMaterial({
    color: 0xffc870,
    emissive: 0xee7b30,
    emissiveIntensity: 0.85
  });
  const windowDarkMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.9
  });

  const tentInteriorGroup = new THREE.Group();
  const tentRoof = new THREE.Mesh(
    new THREE.ConeGeometry(4.4, 2.4, 4),
    tentMat
  );
  tentRoof.rotation.y = Math.PI / 4;
  tentRoof.position.set(0, 4.1, -2.2);
  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(5.8, 2.8, 0.12),
    tentMat
  );
  backWall.position.set(0, 1.4, -4.4);
  const leftFlap = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 2.8, 3.8),
    tentMat
  );
  leftFlap.position.set(-2.9, 1.4, -2.5);
  const rightFlap = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 2.8, 3.8),
    tentMat
  );
  rightFlap.position.set(2.9, 1.4, -2.5);
  const centerPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.07, 4.8, 12),
    poleMat
  );
  centerPole.position.set(-1.6, 2.4, -3.2);
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.04, 2.5),
    accentMat
  );
  rug.position.set(0, 0.02, -1.0);
  tentInteriorGroup.add(
    tentRoof,
    backWall,
    leftFlap,
    rightFlap,
    centerPole,
    rug
  );
  scene.add(tentInteriorGroup);

  const campAndBattleGroup = new THREE.Group();
  const dune1 = new THREE.Mesh(
    new THREE.SphereGeometry(5.2, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    envMat
  );
  dune1.scale.set(1.7, 0.36, 0.65);
  dune1.position.set(-3.0, 0, -5.2);

  const dune2 = new THREE.Mesh(
    new THREE.SphereGeometry(4.8, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    envMat
  );
  dune2.scale.set(1.6, 0.3, 0.6);
  dune2.position.set(3.2, 0, -4.8);

  const campTent = new THREE.Mesh(
    new THREE.ConeGeometry(1.7, 1.55, 4),
    tentMat
  );
  campTent.rotation.y = Math.PI / 4;
  campTent.position.set(-3.4, 0.77, -3.5);

  const battleBanner = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.44, 0.04),
    accentMat
  );
  battleBanner.position.set(3.5, 2.35, -3.8);
  const battlePole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 2.7, 10),
    poleMat
  );
  battlePole.position.set(3.05, 1.35, -3.8);

  campAndBattleGroup.add(dune1, dune2, campTent, battleBanner, battlePole);
  scene.add(campAndBattleGroup);

  const mosqueGroup = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    envMat
  );
  dome.position.set(2.5, 1.3, -4.0);
  const mosqueBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 1.3, 1.5),
    envMat
  );
  mosqueBody.position.set(2.5, 0.65, -4.0);
  const minaret = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.28, 4.0, 16),
    envMat
  );
  minaret.position.set(4.1, 2.0, -3.8);
  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.85, 16),
    accentMat
  );
  spire.position.set(4.1, 4.42, -3.8);
  mosqueGroup.add(dome, mosqueBody, minaret, spire);
  scene.add(mosqueGroup);

  const cityGroup = new THREE.Group();
  const houseSpecs = [
    { x: -3.2, y: 0.95, z: -3.8, w: 1.45, h: 1.9 },
    { x: -1.65, y: 1.3, z: -4.2, w: 1.35, h: 2.6 },
    { x: 1.85, y: 1.15, z: -4.1, w: 1.4, h: 2.3 },
    { x: 3.4, y: 0.9, z: -3.7, w: 1.45, h: 1.8 }
  ];
  const windows = [];
  houseSpecs.forEach((spec, idx) => {
    const bldg = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w, spec.h, 1.1),
      envMat
    );
    bldg.position.set(spec.x, spec.y, spec.z);
    cityGroup.add(bldg);

    const win = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.34, 0.08),
      idx % 2 === 0 ? windowLitMat : windowDarkMat
    );
    win.position.set(spec.x, spec.y + 0.2, spec.z + 0.58);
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
    this.hero = null;
    this.companionA = null;
    this.companionB = null;
    this.companionC = null;
    this.horse = null;
    this.floorMesh = null;
    this.envSets = null;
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
        antialias: false,
        preserveDrawingBuffer: true,
        powerPreference: "default"
      });
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(width, height, false);

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0xf7eedc, 0.032);

      this.camera = new THREE.PerspectiveCamera(
        42,
        width / Math.max(1, height),
        0.1,
        100
      );
      this.camera.position.set(0, 1.45, 8.6);
      this.camera.lookAt(0, 1.25, 0);

      this.ambientLight = new THREE.AmbientLight(0xffffff, 0.92);
      this.scene.add(this.ambientLight);

      this.keyLight = new THREE.DirectionalLight(0xffb870, 1.35);
      this.keyLight.position.set(3.5, 6.5, 5.0);
      this.scene.add(this.keyLight);

      const rimLight = new THREE.DirectionalLight(0x88aaff, 0.45);
      rimLight.position.set(-4.0, 3.0, -3.5);
      this.scene.add(rimLight);

      this.floorMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(40, 40),
        new THREE.MeshStandardMaterial({ color: 0xe3d2b6, roughness: 0.9 })
      );
      this.floorMesh.rotation.x = -Math.PI / 2;
      this.scene.add(this.floorMesh);

      this.envSets = buildEnvironmentSets(this.scene);

      this.horse = createHorse3D();
      this.horse.root.scale.setScalar(0.76);
      this.horse.root.position.set(0.35, 0, 0.15);
      this.horse.root.visible = false;
      this.scene.add(this.horse.root);

      this.hero = createCharacter3D(0xee7b30);
      this.hero.root.scale.setScalar(0.74);
      this.scene.add(this.hero.root);

      this.companionA = createCharacter3D(0xd97724);
      this.companionA.root.scale.setScalar(0.64);
      this.companionA.root.position.set(-1.75, 0, -0.65);
      this.companionA.root.visible = false;
      this.scene.add(this.companionA.root);

      this.companionB = createCharacter3D(0xee7b30);
      this.companionB.root.scale.setScalar(0.62);
      this.companionB.root.position.set(1.8, 0, -0.75);
      this.companionB.root.visible = false;
      this.scene.add(this.companionB.root);

      this.companionC = createCharacter3D(0xd97724);
      this.companionC.root.scale.setScalar(0.6);
      this.companionC.root.position.set(0, 0, -1.25);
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

  getActiveAction(beat, shotProgress) {
    const seq = Array.isArray(beat?.actionSequence) ? beat.actionSequence : [];
    if (!seq.length) return null;

    const totalDur = seq.reduce(
      (sum, act) => sum + Math.max(0.1, Number(act?.duration) || 1),
      0
    );
    let cursor = 0;
    const elapsedInSeq = shotProgress * totalDur;

    for (const act of seq) {
      const dur = Math.max(0.1, Number(act?.duration) || 1);
      if (elapsedInSeq <= cursor + dur) {
        return {
          action: act,
          stepProgress: Math.max(0, Math.min(1, (elapsedInSeq - cursor) / dur))
        };
      }
      cursor += dur;
    }

    return { action: seq[seq.length - 1], stepProgress: 1 };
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

  updateEnvironment(beat, bgHex, isDark, timeSec) {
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
      -0.04,
      isDark ? 0.08 : -0.12
    );
    this.envSets.envMat.color.copy(envColor);
    this.envSets.tentMat.color
      .setHex(bgHex)
      .offsetHSL(-0.02, 0.05, isDark ? 0.06 : -0.16);

    if (this.envSets.battleBanner) {
      this.envSets.battleBanner.rotation.y = Math.sin(timeSec * 4.5) * 0.35;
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
  }

  updateHorseAndHero(beat, timeSec, shotProgress = 0) {
    if (!this.horse || !this.hero) return;
    const mounted = Boolean(beat?.hasHorse);
    this.horse.root.visible = mounted;

    const currentStep = this.getActiveAction(beat, shotProgress);
    const activeType = currentStep?.action?.type || "";

    if (!mounted) {
      this.hero.root.position.z = 0;
      if (beat?.actionBeat === "wake_in_tent") {
        const rise = activeType === "stand_up" ? currentStep.stepProgress : 0;
        this.hero.root.position.set(-0.5 + rise * 0.2, 0, -0.35);
      } else if (beat?.actionBeat === "exit_tent") {
        this.hero.root.position.set(
          -0.5 + shotProgress * 1.1,
          0,
          -0.35 + shotProgress * 0.7
        );
      } else {
        this.hero.root.position.set(0, 0, 0);
      }
      return;
    }

    const isCharging =
      beat?.actionBeat === "horse_charge" ||
      beat?.pose === "war_charge" ||
      activeType === "gallop";
    const gallopSpeed = isCharging ? 12.0 : 5.5;
    const gp = timeSec * gallopSpeed;
    const gs = Math.sin(gp);
    const gc = Math.cos(gp);

    const chargeOffsetX = isCharging ? (shotProgress - 0.35) * 2.0 : 0.2;
    const chargeOffsetZ = isCharging ? 0.1 + shotProgress * 0.65 : 0.15;

    this.horse.root.position.set(
      chargeOffsetX,
      Math.max(0, gs) * 0.11,
      chargeOffsetZ
    );
    this.horse.root.rotation.z = gc * 0.06;
    this.horse.neckGroup.rotation.z = -0.08 + gs * 0.14;

    this.horse.legs.forEach((legPivot, idx) => {
      const phaseOffset = idx % 2 === 0 ? 0 : Math.PI * 0.65;
      legPivot.rotation.x = Math.sin(gp + phaseOffset) * 0.68;
    });

    const mountLift =
      beat?.actionBeat === "mount_horse"
        ? Math.min(1, shotProgress * 1.35)
        : 1;

    this.hero.root.position.set(
      chargeOffsetX - 0.02,
      0.86 * mountLift + Math.max(0, gs) * 0.11,
      chargeOffsetZ
    );
    this.hero.torsoPivot.rotation.x = isCharging ? 0.28 : 0.12;
    this.hero.lHip.rotation.x = -0.78 * mountLift;
    this.hero.rHip.rotation.x = -0.78 * mountLift;
  }

  applyPoseToRig(rig, beat, timeSec, offsetPhase = 0, isMountedHero = false) {
    if (!rig) return;
    const pose = beat?.pose || "active_walk";
    const dress = DRESS_COLORS[beat?.dress] || DRESS_COLORS.abaya;
    rig.robeMat.color.setHex(dress.robe);
    rig.trimMat.color.setHex(dress.trim);

    const speed =
      pose === "war_charge"
        ? 9.0
        : pose === "active_walk"
        ? 6.2
        : pose === "frozen_time"
        ? 0.4
        : 2.6;

    const p = timeSec * speed + offsetPhase;
    const s = Math.sin(p);
    const c = Math.cos(p);

    rig.swordGroup.visible = pose === "sword_salute" || pose === "war_charge";
    rig.shieldGroup.visible = pose === "shield_guard";
    rig.bannerGroup.visible =
      pose === "commander_rally" || pose === "victory_raise";

    if (!isMountedHero) {
      rig.root.position.y =
        Math.abs(s) *
        (pose === "war_charge" ? 0.11 : pose === "active_walk" ? 0.06 : 0.015);
      rig.torsoPivot.rotation.x =
        pose === "war_charge"
          ? 0.24
          : pose === "active_walk"
          ? 0.12
          : pose === "deep_question"
          ? 0.08
          : 0.04;
    }
    rig.torsoPivot.rotation.y = s * 0.14;

    rig.headPivot.rotation.x =
      pose === "deep_question" ? 0.22 : pose === "victory_raise" ? -0.22 : 0;
    rig.headPivot.rotation.z = c * 0.08;
    rig.headPivot.rotation.y = s * 0.15;

    if (!isMountedHero) {
      if (pose === "active_walk" || pose === "war_charge") {
        rig.lHip.rotation.x = s * 0.65;
        rig.rHip.rotation.x = -s * 0.65;
      } else if (pose === "commander_rally" || pose === "victory_raise") {
        rig.lHip.rotation.x = 0.12;
        rig.rHip.rotation.x = -0.14;
      } else if (pose === "sword_salute" || pose === "shield_guard") {
        rig.lHip.rotation.x = 0.2;
        rig.rHip.rotation.x = -0.2;
      } else {
        rig.lHip.rotation.x = s * 0.12;
        rig.rHip.rotation.x = -s * 0.12;
      }
    }

    if (pose === "commander_rally" || pose === "victory_raise") {
      rig.rShoulder.rotation.x = -2.35 + s * 0.14;
      rig.rElbow.rotation.x = -0.2;
      rig.lShoulder.rotation.x =
        pose === "victory_raise" ? -2.2 - c * 0.14 : -0.35;
      rig.lElbow.rotation.x = -0.5;
    } else if (pose === "sword_salute" || pose === "war_charge") {
      rig.rShoulder.rotation.x = -1.65 + s * 0.12;
      rig.rElbow.rotation.x = -0.4;
      rig.lShoulder.rotation.x = -0.45;
      rig.lElbow.rotation.x = -0.55;
    } else if (pose === "shield_guard") {
      rig.lShoulder.rotation.x = -1.15;
      rig.lElbow.rotation.x = -0.35;
      rig.rShoulder.rotation.x = -0.65 + s * 0.15;
      rig.rElbow.rotation.x = -0.7;
    } else if (pose === "deep_question") {
      rig.rShoulder.rotation.x = -1.35;
      rig.rElbow.rotation.x = -1.45 + s * 0.08;
      rig.lShoulder.rotation.x = 0.12;
      rig.lElbow.rotation.x = -0.35;
    } else {
      rig.lShoulder.rotation.x = -s * 0.25;
      rig.rShoulder.rotation.x = s * 0.25;
      rig.lElbow.rotation.x = -0.45;
      rig.rElbow.rotation.x = -0.45;
    }
  }

  renderToCanvas2D(targetCtx, beat, timeSec, cam, width, height) {
    if (!targetCtx || !this.ensureInitialized(width, height)) return false;

    try {
      const bgHex = BG_HEX[beat?.bg] ?? BG_HEX.cream;
      const isDark = beat?.bg === "navy" || beat?.bg === "night";
      const dur = Math.max(0.5, Number(beat?.d) || 3.0);
      const localElapsed = Math.max(0, timeSec - (Number(beat?.t) || 0));
      const shotProgress = Math.max(0, Math.min(1, localElapsed / dur));

      this.scene.background = new THREE.Color(bgHex);
      if (this.scene.fog) {
        this.scene.fog.color.setHex(bgHex);
      }
      if (this.floorMesh?.material?.color) {
        this.floorMesh.material.color
          .setHex(bgHex)
          .offsetHSL(0, 0, isDark ? 0.03 : -0.06);
      }

      if (this.ambientLight) {
        this.ambientLight.intensity = isDark ? 0.55 : 0.92;
      }
      if (this.keyLight) {
        this.keyLight.intensity = isDark ? 0.85 : 1.35;
      }

      this.updateEnvironment(beat, bgHex, isDark, timeSec);

      const isSoldiersOnlyShot = beat?.actionBeat === "soldiers_prepare";
      const isBattleShot =
        beat?.actionBeat === "battlefield_wide" ||
        beat?.locationType === "battlefield";
      const showEnsemble =
        isSoldiersOnlyShot ||
        isBattleShot ||
        Boolean(beat?.isCrowdScene) ||
        (Array.isArray(beat?.castRoles) && beat.castRoles.includes("soldiers")) ||
        beat?.pose === "commander_rally" ||
        beat?.pose === "war_charge" ||
        beat?.pose === "shield_guard" ||
        /صفوف|ناس|جيش|كتيبة|معركة|جنود/.test(String(beat?.text || ""));

      this.hero.root.visible = !isSoldiersOnlyShot;
      this.companionA.root.visible = showEnsemble;
      this.companionB.root.visible = showEnsemble;
      this.companionC.root.visible =
        showEnsemble && (isSoldiersOnlyShot || isBattleShot);

      if (isSoldiersOnlyShot) {
        this.companionA.root.position.set(-1.5, 0, -0.2);
        this.companionB.root.position.set(1.5, 0, -0.2);
        this.companionC.root.position.set(0, 0, -0.95);
      } else if (isBattleShot) {
        this.companionA.root.position.set(-1.95, 0, -0.55);
        this.companionB.root.position.set(1.95, 0, -0.55);
        this.companionC.root.position.set(-1.0, 0, -1.3);
      } else {
        this.companionA.root.position.set(-1.75, 0, -0.65);
        this.companionB.root.position.set(1.8, 0, -0.75);
      }

      const isMountedHero = Boolean(beat?.hasHorse);
      this.updateHorseAndHero(beat, timeSec, shotProgress);
      this.applyPoseToRig(this.hero, beat, timeSec, 0, isMountedHero);

      if (showEnsemble) {
        const soldierPose = isSoldiersOnlyShot
          ? "shield_guard"
          : isBattleShot
          ? "war_charge"
          : beat?.pose;
        const soldierDress = beat?.continuity?.sameClothing
          ? beat?.dress || "armor"
          : "armor";
        const soldierBeat = { ...beat, pose: soldierPose, dress: soldierDress };
        this.applyPoseToRig(this.companionA, soldierBeat, timeSec, 0.8, false);
        this.applyPoseToRig(this.companionB, soldierBeat, timeSec, 1.6, false);
        if (this.companionC.root.visible) {
          this.applyPoseToRig(this.companionC, soldierBeat, timeSec, 2.4, false);
        }
      }

      const shotFovAdjust =
        beat?.shotType === "wide_establishing" ||
        beat?.shotType === "dramatic_wide"
          ? 6.0
          : beat?.shotType === "medium_close"
          ? -3.5
          : 0;
      const actBoost = beat?.storyAct === "climax_resolution" ? -1.0 : 0;
      const baseFov = 42;
      const nextFov = Math.max(
        28,
        Math.min(58, baseFov + (cam?.fovOffset || 0) + shotFovAdjust + actBoost)
      );
      if (Math.abs(this.camera.fov - nextFov) > 0.05) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }

      const camZ =
        beat?.shotType === "wide_establishing" ||
        beat?.shotType === "dramatic_wide"
          ? 10.2
          : beat?.shotType === "medium_close"
          ? 7.2
          : 8.6;

      const trackingX =
        beat?.shotType === "tracking_follow" ? (shotProgress - 0.5) * 0.9 : 0;

      this.camera.position.x = -(cam?.panX || 0) * 0.0022 + trackingX;
      this.camera.position.y = 1.45 - (cam?.panY || 0) * 0.0022;
      this.camera.position.z = camZ;
      this.camera.lookAt(trackingX * 0.5, 1.25, 0);

      this.renderer.render(this.scene, this.camera);
      targetCtx.drawImage(this.threeCanvas, 0, 0, width, height);
      return true;
    } catch (err) {
      console.error("[ThreeStage renderToCanvas2D]", err);
      return false;
    }
  }
}
