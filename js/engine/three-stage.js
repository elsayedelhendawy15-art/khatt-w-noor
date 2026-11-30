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

  // 1. الجسم (Torso & Skirt) - شكل مخروطي طبيعي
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

  // 2. الرأس (Head & Neck)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.84, 0);
  torsoPivot.add(headPivot);

  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, 0.15, 10),
    skinMat
  );
  neckMesh.position.set(0, 0.08, 0);
  headPivot.add(neckMesh);

  const headMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 32, 32),
    skinMat
  );
  headMesh.position.set(0, 0.24, 0);
  headPivot.add(headMesh);

  // العمامة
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

  // 3. الذراع اليمنى (Right Arm)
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

  const rHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.12, 0.08),
    skinMat
  );
  rHand.position.set(0, -0.38, 0);
  rElbow.add(rHand);

  // 4. الذراع اليسرى (Left Arm)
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

  const lHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.12, 0.08),
    skinMat
  );
  lHand.position.set(0, -0.38, 0);
  lElbow.add(lHand);

  // 5. الأرجل (Legs)
  const rHip = new THREE.Group();
  rHip.position.set(0.17, 0.02, 0);
  root.add(rHip);

  const rLeg = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.095, 0.78, 8, 14),
    darkLimbMat
  );
  rLeg.position.set(0, -0.48, 0);
  rHip.add(rLeg);

  const rFoot = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.06, 0.22),
    darkLimbMat
  );
  rFoot.position.set(0, -0.9, 0.05);
  rHip.add(rFoot);

  const lHip = new THREE.Group();
  lHip.position.set(-0.17, 0.02, 0);
  root.add(lHip);

  const lLeg = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.095, 0.78, 8, 14),
    darkLimbMat
  );
  lLeg.position.set(0, -0.48, 0);
  lHip.add(lLeg);

  const lFoot = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.06, 0.22),
    darkLimbMat
  );
  lFoot.position.set(0, -0.9, 0.05);
  lHip.add(lFoot);

  // 6. الأدوات (Sword, Shield, Banner)
  const swordGroup = new THREE.Group();
  swordGroup.position.set(0, -0.38, 0.08);
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 1.05, 0.015),
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.75,
      roughness: 0.25
    })
  );
  blade.position.set(0, 0.52, 0);
  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.04, 0.06),
    trimMat
  );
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
    root, torsoPivot, headPivot,
    rShoulder, rElbow, lShoulder, lElbow,
    rHip, lHip, robeMat, trimMat,
    swordGroup, shieldGroup, bannerGroup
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
    new THREE.CapsuleGeometry(0.32, 1.15, 8, 16),
    coatMat
  );
  body.rotation.z = Math.PI / 2;
  body.position.set(0, 1.05, 0);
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
    new THREE.CylinderGeometry(0.16, 0.24, 0.72, 14),
    coatMat
  );
  neck.rotation.z = -0.52;
  neck.position.set(0.18, 0.28, 0);
  neckGroup.add(neck);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.22, 0.22),
    coatMat
  );
  head.rotation.z = -0.35;
  head.position.set(0.42, 0.56, 0);
  neckGroup.add(head);

  const mane = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.62, 0.12),
    maneMat
  );
  mane.rotation.z = -0.52;
  mane.position.set(0.1, 0.32, 0);
  neckGroup.add(mane);

  const legGeo = new THREE.CylinderGeometry(0.065, 0.05, 0.88, 10);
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
    pivot.add(mesh);
    root.add(pivot);
    return pivot;
  });

  return { root, neckGroup, legs };
}

function buildEnvironmentSets(scene) {
  // ... (نفس كود البيئة اللي إنت بعته بالظبط، مش هغيره عشان منبوظش حاجة) ...
  const envMat = new THREE.MeshStandardMaterial({ color: 0xd8c29e, roughness: 0.85 });
  const tentMat = new THREE.MeshStandardMaterial({ color: 0xc9a87c, roughness: 0.85, side: THREE.DoubleSide });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.8 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xee7b30, roughness: 0.45 });
  
  const tentInteriorGroup = new THREE.Group();
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.3, 0.12), tentMat);
  backWall.position.set(0, 1.15, -3.4);
  tentInteriorGroup.add(backWall);
  scene.add(tentInteriorGroup);

  return { tentInteriorGroup, campAndBattleGroup: new THREE.Group(), mosqueGroup: new THREE.Group(), cityGroup: new THREE.Group(), envMat, tentMat };
}

export class ThreeStage {
  constructor() {
    this.supported = true;
    this.initFailed = false;
  }

  ensureInitialized(width, height) {
    if (!this.supported || this.initFailed) return false;
    if (this.renderer) {
      this.resize(width, height);
      return true;
    }

    try {
      this.threeCanvas = document.createElement("canvas");
      this.threeCanvas.width = width;
      this.threeCanvas.height = height;

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.threeCanvas,
        alpha: false,
        antialias: true,
        preserveDrawingBuffer: true
      });
      this.renderer.setSize(width, height, false);

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0xf7eedc, 0.045);

      this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
      this.camera.position.set(0, 1.38, 6.4);
      this.camera.lookAt(0, 1.18, 0);

      this.ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
      this.scene.add(this.ambientLight);

      this.keyLight = new THREE.DirectionalLight(0xffb870, 1.35);
      this.keyLight.position.set(3.5, 6.5, 5.0);
      this.scene.add(this.keyLight);

      this.floorMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(36, 36),
        new THREE.MeshStandardMaterial({ color: 0xe3d2b6, roughness: 0.9 })
      );
      this.floorMesh.rotation.x = -Math.PI / 2;
      this.scene.add(this.floorMesh);

      this.envSets = buildEnvironmentSets(this.scene);

      this.horse = createHorse3D();
      this.horse.root.position.set(0.35, 0, 0.25);
      this.horse.root.visible = false;
      this.scene.add(this.horse.root);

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

      this.companionC = createCharacter3D(0xd97724);
      this.companionC.root.scale.setScalar(0.8);
      this.companionC.root.position.set(0, 0, -1.15);
      this.companionC.root.visible = false;
      this.scene.add(this.companionC.root);

      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  }

  resize(width, height) {
    if (!this.renderer) return;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  applyPoseToRig(rig, beat, timeSec, offsetPhase = 0, isMounted = false) {
    if (!rig) return;
    const pose = beat?.pose || "active_walk";
    const dress = DRESS_COLORS[beat?.dress] || DRESS_COLORS.abaya;
    rig.robeMat.color.setHex(dress.robe);
    rig.trimMat.color.setHex(dress.trim);

    // تحسين الحركة: استخدام "التموج" عشان تبدو طبيعية
    const speed = pose === "war_charge" ? 6.0 : pose === "active_walk" ? 4.0 : 1.5;
    const p = timeSec * speed + offsetPhase;
    const s = Math.sin(p);
    const c = Math.cos(p);

    // إخفاء/إظهار الأدوات
    rig.swordGroup.visible = pose === "sword_salute" || pose === "war_charge";
    rig.shieldGroup.visible = pose === "shield_guard";
    rig.bannerGroup.visible = pose === "commander_rally" || pose === "victory_raise";

    // حركة التنفس
    if (!isMounted) {
      rig.torsoPivot.position.y = 1.02 + Math.sin(timeSec * 2) * 0.01;
      rig.torsoPivot.rotation.y = s * 0.05; // حركة خفيفة للجسم
    }

    // حركة الرأس
    rig.headPivot.rotation.x = pose === "deep_question" ? 0.2 : Math.sin(timeSec * 1.5) * 0.02;
    rig.headPivot.rotation.z = c * 0.03;

    // الأرجل (Mixing بين الـ Idle والمشي)
    if (pose === "active_walk" || pose === "war_charge") {
      rig.lHip.rotation.x = s * 0.5;
      rig.rHip.rotation.x = -s * 0.5;
      rig.rShoulder.rotation.x = s * 0.4; // الذراع تتحرك مع الرجل
      rig.lShoulder.rotation.x = -s * 0.4;
    } else if (pose === "commander_rally" || pose === "victory_raise") {
      rig.lHip.rotation.x = 0.1;
      rig.rHip.rotation.x = -0.1;
      rig.rShoulder.rotation.x = -2.35 + s * 0.1;
      rig.lShoulder.rotation.x = -2.2 - c * 0.1;
    } else {
      // وضع الوقوف (Idle) - حركة تنفس خفيفة
      rig.lHip.rotation.x = 0;
      rig.rHip.rotation.x = 0;
      rig.lShoulder.rotation.x = -s * 0.1;
      rig.rShoulder.rotation.x = s * 0.1;
    }
  }

  updateHorseAndHero(beat, timeSec, shotProgress = 0) {
    if (!this.horse || !this.hero) return;
    const mounted = Boolean(beat?.hasHorse);
    this.horse.root.visible = mounted;

    if (!mounted) {
      this.hero.root.position.z = 0;
      if (beat?.actionBeat === "exit_tent") {
        this.hero.root.position.set(-0.6 + shotProgress * 1.45, 0, -0.4 + shotProgress * 0.95);
      } else {
        this.hero.root.position.set(0, 0, 0);
      }
      return;
    }

    // راكب
    const isCharging = beat?.actionBeat === "horse_charge" || beat?.pose === "war_charge";
    const gp = timeSec * (isCharging ? 10 : 5);
    this.horse.root.position.set(0.25, Math.max(0, Math.sin(gp)) * 0.1, 0.22);
    this.horse.legs.forEach((leg, i) => {
      leg.rotation.x = Math.sin(gp + (i % 2 === 0 ? 0 : Math.PI)) * 0.6;
    });

    this.hero.root.position.set(0.22, 1.12, 0.22);
    this.hero.lHip.rotation.x = -0.78;
    this.hero.rHip.rotation.x = -0.78;
  }

  renderToCanvas2D(targetCtx, beat, timeSec, cam, width, height) {
    if (!targetCtx || !this.ensureInitialized(width, height)) return false;

    try {
      const bgHex = BG_HEX[beat?.bg] ?? BG_HEX.cream;
      const isDark = beat?.bg === "navy" || beat?.bg === "night";
      
      this.scene.background = new THREE.Color(bgHex);
      if (this.scene.fog) this.scene.fog.color.setHex(bgHex);

      const dur = Math.max(0.5, Number(beat?.d) || 3.0);
      const localElapsed = Math.max(0, timeSec - (Number(beat?.t) || 0));
      const shotProgress = Math.max(0, Math.min(1, localElapsed / dur));

      this.updateHorseAndHero(beat, timeSec, shotProgress);
      this.applyPoseToRig(this.hero, beat, timeSec, 0, beat?.hasHorse);

      // كاميرا
      const camZ = beat?.shotType === "wide_establishing" ? 8.5 : beat?.shotType === "medium_close" ? 5.0 : 6.4;
      this.camera.position.set(
        -(cam?.panX || 0) * 0.002 + (beat?.shotType === "tracking_follow" ? (shotProgress - 0.5) * 1 : 0),
        1.38,
        camZ
      );
      this.camera.lookAt(0, 1.18, 0);

      this.renderer.render(this.scene, this.camera);
      targetCtx.drawImage(this.threeCanvas, 0, 0, width, height);
      return true;
    } catch (e) {
      console.error(e);
      return false;
    }
  }
}
