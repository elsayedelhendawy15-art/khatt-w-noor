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
    new THREE.CylinderGeometry(0.28, 0.36, 0.72, 20),
    robeMat
  );
  chestMesh.position.set(0, 0.36, 0);
  torsoPivot.add(chestMesh);

  const skirtMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.56, 0.88, 20),
    robeMat
  );
  skirtMesh.position.set(0, -0.44, 0);
  torsoPivot.add(skirtMesh);

  const sashMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.39, 0.12, 20),
    trimMat
  );
  sashMesh.position.set(0, 0.02, 0);
  torsoPivot.add(sashMesh);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.84, 0);
  torsoPivot.add(headPivot);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 24), skinMat);
  headMesh.position.set(0, 0.24, 0);
  headPivot.add(headMesh);

  const turbanBase = new THREE.Mesh(
    new THREE.TorusGeometry(0.2, 0.085, 14, 28),
    trimMat
  );
  turbanBase.rotation.x = Math.PI / 2;
  turbanBase.position.set(0, 0.42, 0);
  headPivot.add(turbanBase);

  const turbanTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 18, 18),
    trimMat
  );
  turbanTop.scale.set(1.1, 0.55, 1.1);
  turbanTop.position.set(0, 0.48, 0);
  headPivot.add(turbanTop);

  const rShoulder = new THREE.Group();
  rShoulder.position.set(0.36, 0.62, 0);
  torsoPivot.add(rShoulder);

  const rUpperArm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.075, 0.36, 8, 14),
    darkLimbMat
  );
  rUpperArm.position.set(0, -0.22, 0);
  rShoulder.add(rUpperArm);

  const rElbow = new THREE.Group();
  rElbow.position.set(0, -0.44, 0);
  rShoulder.add(rElbow);

  const rForearm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.065, 0.34, 8, 14),
    skinMat
  );
  rForearm.position.set(0, -0.2, 0);
  rElbow.add(rForearm);

  const lShoulder = new THREE.Group();
  lShoulder.position.set(-0.36, 0.62, 0);
  torsoPivot.add(lShoulder);

  const lUpperArm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.075, 0.36, 8, 14),
    darkLimbMat
  );
  lUpperArm.position.set(0, -0.22, 0);
  lShoulder.add(lUpperArm);

  const lElbow = new THREE.Group();
  lElbow.position.set(0, -0.44, 0);
  lShoulder.add(lElbow);

  const lForearm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.065, 0.34, 8, 14),
    skinMat
  );
  lForearm.position.set(0, -0.2, 0);
  lElbow.add(lForearm);

  const rHip = new THREE.Group();
  rHip.position.set(0.17, 0.02, 0);
  root.add(rHip);

  const rLeg = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.095, 0.78, 8, 14),
    darkLimbMat
  );
  rLeg.position.set(0, -0.48, 0);
  rHip.add(rLeg);

  const lHip = new THREE.Group();
  lHip.position.set(-0.17, 0.02, 0);
  root.add(lHip);

  const lLeg = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.095, 0.78, 8, 14),
    darkLimbMat
  );
  lLeg.position.set(0, -0.48, 0);
  lHip.add(lLeg);

  const swordGroup = new THREE.Group();
  swordGroup.position.set(0, -0.38, 0.08);
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 1.05, 0.015),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.25 })
  );
  blade.position.set(0, 0.52, 0);
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.06), trimMat);
  swordGroup.add(blade, guard);
  swordGroup.visible = false;
  rElbow.add(swordGroup);

  const shieldGroup = new THREE.Group();
  shieldGroup.position.set(0, -0.35, 0.14);
  const shieldDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.06, 24),
    robeMat
  );
  shieldDisc.rotation.x = Math.PI / 2;
  const shieldRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.4, 0.035, 10, 24),
    trimMat
  );
  shieldGroup.add(shieldDisc, shieldRim);
  shieldGroup.visible = false;
  lElbow.add(shieldGroup);

  const bannerGroup = new THREE.Group();
  bannerGroup.position.set(0, -0.36, 0.08);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 2.5, 10),
    darkLimbMat
  );
  pole.position.set(0, 1.1, 0);
  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.42, 0.03),
    trimMat
  );
  cloth.position.set(0.38, 2.05, 0);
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

function buildEnvironmentSets(scene) {
  const envMat = new THREE.MeshStandardMaterial({
    color: 0xd8c29e,
    roughness: 0.85,
    metalness: 0.05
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

  const mosqueGroup = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1.35, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    envMat
  );
  dome.position.set(2.3, 1.2, -3.4);
  const mosqueBody = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.2, 1.4), envMat);
  mosqueBody.position.set(2.3, 0.6, -3.4);
  const minaret = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 3.8, 16), envMat);
  minaret.position.set(3.85, 1.9, -3.2);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.85, 16), accentMat);
  spire.position.set(3.85, 4.22, -3.2);
  mosqueGroup.add(dome, mosqueBody, minaret, spire);
  scene.add(mosqueGroup);

  const desertGroup = new THREE.Group();
  const dune1 = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    envMat
  );
  dune1.scale.set(1.5, 0.34, 0.65);
  dune1.position.set(-2.2, 0, -4.2);
  const dune2 = new THREE.Mesh(
    new THREE.SphereGeometry(3.8, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    envMat
  );
  dune2.scale.set(1.4, 0.28, 0.6);
  dune2.position.set(2.5, 0, -3.6);
  desertGroup.add(dune1, dune2);
  scene.add(desertGroup);

  const cityGroup = new THREE.Group();
  const houseSpecs = [
    { x: -2.9, y: 0.9, z: -3.2, w: 1.35, h: 1.8 },
    { x: -1.45, y: 1.25, z: -3.6, w: 1.25, h: 2.5 },
    { x: 1.65, y: 1.1, z: -3.5, w: 1.3, h: 2.2 },
    { x: 3.1, y: 0.85, z: -3.1, w: 1.35, h: 1.7 }
  ];
  const windows = [];
  houseSpecs.forEach((spec, idx) => {
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(spec.w, spec.h, 1.1), envMat);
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
    mosqueGroup,
    desertGroup,
    cityGroup,
    envMat,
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
        antialias: true,
        preserveDrawingBuffer: true,
        powerPreference: "default"
      });
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(width, height, false);

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0xf7eedc, 0.045);

      this.camera = new THREE.PerspectiveCamera(40, width / Math.max(1, height), 0.1, 100);
      this.camera.position.set(0, 1.38, 6.4);
      this.camera.lookAt(0, 1.18, 0);

      this.ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
      this.scene.add(this.ambientLight);

      this.keyLight = new THREE.DirectionalLight(0xffb870, 1.35);
      this.keyLight.position.set(3.5, 6.5, 5.0);
      this.scene.add(this.keyLight);

      const rimLight = new THREE.DirectionalLight(0x88aaff, 0.45);
      rimLight.position.set(-4.0, 3.0, -3.5);
      this.scene.add(rimLight);

      this.floorMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(36, 36),
        new THREE.MeshStandardMaterial({ color: 0xe3d2b6, roughness: 0.9 })
      );
      this.floorMesh.rotation.x = -Math.PI / 2;
      this.scene.add(this.floorMesh);

      this.envSets = buildEnvironmentSets(this.scene);

      this.hero = createCharacter3D(0xee7b30);
      this.scene.add(this.hero.root);

      this.companionA = createCharacter3D(0xd97724);
      this.companionA.root.scale.setScalar(0.84);
      this.companionA.root.position.set(-1.55, 0, -0.55);
      this.companionA.root.visible = false;
      this.scene.add(this.companionA.root);

      this.companionB = createCharacter3D(0xee7b30);
      this.companionB.root.scale.setScalar(0.82);
      this.companionB.root.position.set(1.6, 0, -0.65);
      this.companionB.root.visible = false;
      this.scene.add(this.companionB.root);

      return true;
    } catch {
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
    const text = String(beat?.text || "");
    const pose = String(beat?.pose || "");
    if (/مسجد|فجر|صلاة|محراب|مئذنة/.test(text)) return "mosque";
    if (
      /صحراء|رمال|قائد|جيش|معركة|نصر|سيف|درع|راية/.test(text) ||
      pose === "war_charge" ||
      pose === "commander_rally"
    ) {
      return "desert";
    }
    if (/بيت|بيوت|منزل|نافذة|شارع|مدينة|ليل|نور/.test(text) || beat?.storyAct === "conflict_question") {
      return "city";
    }
    return "desert";
  }

  updateEnvironment(beat, bgHex, isDark) {
    if (!this.envSets) return;
    const envType = this.detectEnvironmentType(beat);
    this.envSets.mosqueGroup.visible = envType === "mosque";
    this.envSets.desertGroup.visible = envType === "desert";
    this.envSets.cityGroup.visible = envType === "city";

    const envColor = new THREE.Color(bgHex).offsetHSL(0, -0.04, isDark ? 0.08 : -0.12);
    this.envSets.envMat.color.copy(envColor);

    const noLightInHouses =
      Boolean(beat?.isDarkNarrative) ||
      /لا يوجد نور|بلا نور|مظلم|ظلام|مطفأ/.test(String(beat?.text || ""));
    this.envSets.windows.forEach((win) => {
      win.material = noLightInHouses || isDark ? this.envSets.windowDarkMat : this.envSets.windowLitMat;
    });
  }

  applyPoseToRig(rig, beat, timeSec, offsetPhase = 0) {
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

    rig.swordGroup.visible = pose === "sword_salute";
    rig.shieldGroup.visible = pose === "shield_guard";
    rig.bannerGroup.visible = pose === "commander_rally" || pose === "victory_raise";

    rig.root.position.y =
      Math.abs(s) * (pose === "war_charge" ? 0.14 : pose === "active_walk" ? 0.08 : 0.02);
    rig.torsoPivot.rotation.x =
      pose === "war_charge"
        ? 0.24
        : pose === "active_walk"
        ? 0.12
        : pose === "deep_question"
        ? 0.08
        : 0.04;
    rig.torsoPivot.rotation.y = s * 0.14;

    rig.headPivot.rotation.x =
      pose === "deep_question" ? 0.22 : pose === "victory_raise" ? -0.22 : 0;
    rig.headPivot.rotation.z = c * 0.08;
    rig.headPivot.rotation.y = s * 0.15;

    if (pose === "active_walk" || pose === "war_charge") {
      rig.lHip.rotation.x = s * 0.65;
      rig.rHip.rotation.x = -s * 0.65;
      rig.lShoulder.rotation.x = -s * 0.55;
      rig.rShoulder.rotation.x = s * 0.55;
      rig.lElbow.rotation.x = -0.45;
      rig.rElbow.rotation.x = -0.45;
    } else if (pose === "commander_rally" || pose === "victory_raise") {
      rig.lHip.rotation.x = 0.12;
      rig.rHip.rotation.x = -0.14;
      rig.rShoulder.rotation.x = -2.35 + s * 0.14;
      rig.rElbow.rotation.x = -0.2;
      rig.lShoulder.rotation.x = pose === "victory_raise" ? -2.2 - c * 0.14 : -0.35;
      rig.lElbow.rotation.x = -0.5;
    } else if (pose === "sword_salute") {
      rig.lHip.rotation.x = 0.18;
      rig.rHip.rotation.x = -0.18;
      rig.rShoulder.rotation.x = -1.65 + s * 0.1;
      rig.rElbow.rotation.x = -0.4;
      rig.lShoulder.rotation.x = -0.35;
      rig.lElbow.rotation.x = -0.55;
    } else if (pose === "shield_guard") {
      rig.lHip.rotation.x = 0.2;
      rig.rHip.rotation.x = -0.2;
      rig.lShoulder.rotation.x = -1.15;
      rig.lElbow.rotation.x = -0.35;
      rig.rShoulder.rotation.x = -0.55;
      rig.rElbow.rotation.x = -0.7;
    } else if (pose === "deep_question") {
      rig.lHip.rotation.x = 0.05;
      rig.rHip.rotation.x = -0.05;
      rig.rShoulder.rotation.x = -1.35;
      rig.rElbow.rotation.x = -1.45 + s * 0.08;
      rig.lShoulder.rotation.x = 0.12;
      rig.lElbow.rotation.x = -0.35;
    } else {
      rig.lHip.rotation.x = s * 0.12;
      rig.rHip.rotation.x = -s * 0.12;
      rig.lShoulder.rotation.x = -s * 0.2;
      rig.rShoulder.rotation.x = s * 0.2;
      rig.lElbow.rotation.x = -0.45;
      rig.rElbow.rotation.x = -0.45;
    }
  }

  renderToCanvas2D(targetCtx, beat, timeSec, cam, width, height) {
    if (!targetCtx || !this.ensureInitialized(width, height)) return false;

    try {
      const bgHex = BG_HEX[beat?.bg] ?? BG_HEX.cream;
      const isDark = beat?.bg === "navy" || beat?.bg === "night";

      this.scene.background = new THREE.Color(bgHex);
      if (this.scene.fog) {
        this.scene.fog.color.setHex(bgHex);
      }
      if (this.floorMesh?.material?.color) {
        this.floorMesh.material.color.setHex(bgHex).offsetHSL(0, 0, isDark ? 0.03 : -0.06);
      }

      if (this.ambientLight) {
        this.ambientLight.intensity = isDark ? 0.55 : 0.92;
      }
      if (this.keyLight) {
        this.keyLight.intensity = isDark ? 0.85 : 1.35;
      }

      this.updateEnvironment(beat, bgHex, isDark);

      const showEnsemble =
        Boolean(beat?.isCrowdScene) ||
        beat?.pose === "commander_rally" ||
        beat?.pose === "war_charge" ||
        beat?.pose === "shield_guard" ||
        /صفوف|ناس|جيش|كتيبة|معركة/.test(String(beat?.text || ""));

      this.companionA.root.visible = showEnsemble;
      this.companionB.root.visible = showEnsemble;

      this.applyPoseToRig(this.hero, beat, timeSec, 0);
      if (showEnsemble) {
        this.applyPoseToRig(this.companionA, beat, timeSec, 0.8);
        this.applyPoseToRig(this.companionB, beat, timeSec, 1.6);
      }

      const actBoost = beat?.storyAct === "climax_resolution" ? -2.0 : 0;
      const baseFov = 40;
      const nextFov = Math.max(26, Math.min(56, baseFov + (cam?.fovOffset || 0) + actBoost));
      if (Math.abs(this.camera.fov - nextFov) > 0.05) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }

      this.camera.position.x = -(cam?.panX || 0) * 0.0022;
      this.camera.position.y = 1.38 - (cam?.panY || 0) * 0.0022;
      this.camera.lookAt(0, 1.18, 0);

      this.renderer.render(this.scene, this.camera);
      targetCtx.drawImage(this.threeCanvas, 0, 0, width, height);
      return true;
    } catch {
      return false;
    }
  }
}
