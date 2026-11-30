import * as THREE from "https://esm.sh/three@0.169.0";

const BG_HEX = {
  cream: 0xf7eedc,
  peach: 0xfce1c7,
  sand: 0xf0dfc2,
  navy: 0x0e1a2b,
  night: 0x070a10
};

export class ThreeStage {
  constructor() {
    this.threeCanvas = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.heroGroup = null;
    this.headMesh = null;
    this.torsoMesh = null;
    this.leftArmMesh = null;
    this.rightArmMesh = null;
    this.leftLegMesh = null;
    this.rightLegMesh = null;
    this.bannerMesh = null;
    this.landmarks = [];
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
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
        powerPreference: "default"
      });
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(width, height, false);

      this.scene = new THREE.Scene();

      this.camera = new THREE.PerspectiveCamera(42, width / Math.max(1, height), 0.1, 100);
      this.camera.position.set(0, 1.35, 6.2);
      this.camera.lookAt(0, 1.25, 0);

      const ambient = new THREE.AmbientLight(0xffffff, 0.85);
      this.scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0xffb36b, 1.35);
      keyLight.position.set(3.5, 6.0, 4.5);
      this.scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x7aa2f7, 0.55);
      rimLight.position.set(-4.0, 3.0, -3.5);
      this.scene.add(rimLight);

      const floorGeo = new THREE.PlaneGeometry(24, 24);
      const floorMat = new THREE.MeshStandardMaterial({
        color: 0xd8c29e,
        roughness: 0.9,
        metalness: 0.05
      });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      this.scene.add(floor);
      this.floorMesh = floor;

      // مجسمات معمارية وصحراوية ثلاثية الأبعاد في الخلفية
      const pillarGeo = new THREE.BoxGeometry(0.42, 3.2, 0.42);
      const pillarMat = new THREE.MeshStandardMaterial({ color: 0xc9ac7e, roughness: 0.8 });
      const positions = [-3.2, -1.6, 1.6, 3.2];
      this.landmarks = positions.map((px, idx) => {
        const mesh = new THREE.Mesh(pillarGeo, pillarMat);
        const hScale = 0.75 + (idx % 2) * 0.35;
        mesh.scale.set(1, hScale, 1);
        mesh.position.set(px, (3.2 * hScale) / 2, -2.6 - (idx % 2) * 0.9);
        this.scene.add(mesh);
        return mesh;
      });

      // شخصية ثلاثية الأبعاد مفصلية (3D Character Rig)
      this.heroGroup = new THREE.Group();

      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x253449, roughness: 0.65 });
      const skinMat = new THREE.MeshStandardMaterial({ color: 0x1b1714, roughness: 0.5 });
      const limbMat = new THREE.MeshStandardMaterial({ color: 0x14110f, roughness: 0.7 });
      const accentMat = new THREE.MeshStandardMaterial({ color: 0xee7b30, roughness: 0.45 });

      this.torsoMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.15, 16), bodyMat);
      this.torsoMesh.position.set(0, 1.25, 0);
      this.heroGroup.add(this.torsoMesh);

      this.headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 20), skinMat);
      this.headMesh.position.set(0, 2.08, 0);
      this.heroGroup.add(this.headMesh);

      const turbanMesh = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 12, 24), accentMat);
      turbanMesh.rotation.x = Math.PI / 2;
      turbanMesh.position.set(0, 2.24, 0);
      this.headMesh.add(turbanMesh);

      const armGeo = new THREE.CapsuleGeometry(0.085, 0.52, 6, 12);
      this.leftArmMesh = new THREE.Mesh(armGeo, limbMat);
      this.leftArmMesh.position.set(-0.46, 1.38, 0);
      this.heroGroup.add(this.leftArmMesh);

      this.rightArmMesh = new THREE.Mesh(armGeo, limbMat);
      this.rightArmMesh.position.set(0.46, 1.38, 0);
      this.heroGroup.add(this.rightArmMesh);

      const legGeo = new THREE.CapsuleGeometry(0.1, 0.62, 6, 12);
      this.leftLegMesh = new THREE.Mesh(legGeo, limbMat);
      this.leftLegMesh.position.set(-0.18, 0.42, 0);
      this.heroGroup.add(this.leftLegMesh);

      this.rightLegMesh = new THREE.Mesh(legGeo, limbMat);
      this.rightLegMesh.position.set(0.18, 0.42, 0);
      this.heroGroup.add(this.rightLegMesh);

      this.bannerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.36, 0.04), accentMat);
      this.bannerMesh.position.set(0.85, 2.15, 0);
      this.heroGroup.add(this.bannerMesh);

      this.scene.add(this.heroGroup);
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

  renderToCanvas2D(targetCtx, beat, timeSec, cam, width, height) {
    if (!targetCtx || !this.ensureInitialized(width, height)) return false;

    try {
      const bgHex = BG_HEX[beat?.bg] ?? BG_HEX.cream;
      this.scene.background = new THREE.Color(bgHex);
      if (this.floorMesh?.material?.color) {
        this.floorMesh.material.color.setHex(bgHex).offsetHSL(0, 0, -0.06);
      }

      const speed =
        beat?.pose === "war_charge"
          ? 9.2
          : beat?.pose === "active_walk"
          ? 6.4
          : beat?.pose === "frozen_time"
          ? 0.5
          : 2.8;

      const phase = timeSec * speed;
      const sinP = Math.sin(phase);
      const cosP = Math.cos(phase);

      if (this.heroGroup) {
        const isCharge = beat?.pose === "war_charge";
        this.heroGroup.position.y = Math.abs(sinP) * (isCharge ? 0.14 : 0.06);
        this.heroGroup.rotation.x = isCharge ? 0.22 : beat?.pose === "active_walk" ? 0.1 : 0;
        this.heroGroup.rotation.y = sinP * 0.16;
      }

      if (this.leftLegMesh && this.rightLegMesh) {
        this.leftLegMesh.rotation.x = sinP * 0.65;
        this.rightLegMesh.rotation.x = -sinP * 0.65;
      }

      if (this.leftArmMesh && this.rightArmMesh) {
        if (beat?.pose === "commander_rally" || beat?.pose === "victory_raise" || beat?.pose === "sword_salute") {
          this.rightArmMesh.rotation.x = -2.2 + sinP * 0.15;
          this.leftArmMesh.rotation.x = -cosP * 0.35;
        } else {
          this.leftArmMesh.rotation.x = -sinP * 0.55;
          this.rightArmMesh.rotation.x = sinP * 0.55;
        }
      }

      if (this.headMesh) {
        this.headMesh.rotation.z = cosP * 0.08;
        this.headMesh.rotation.y = sinP * 0.14;
      }

      if (this.bannerMesh) {
        this.bannerMesh.rotation.y = sinP * 0.35;
        this.bannerMesh.position.y = 2.15 + cosP * 0.05;
      }

      const baseFov = 42;
      const nextFov = Math.max(28, Math.min(58, baseFov + (cam?.fovOffset || 0)));
      if (Math.abs(this.camera.fov - nextFov) > 0.05) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }

      this.camera.position.x = -(cam?.panX || 0) * 0.002;
      this.camera.position.y = 1.35 - (cam?.panY || 0) * 0.002;
      this.camera.lookAt(0, 1.25, 0);

      this.renderer.render(this.scene, this.camera);

      targetCtx.save();
      targetCtx.globalAlpha = 0.92;
      targetCtx.drawImage(this.threeCanvas, 0, 0, width, height);
      targetCtx.restore();
      return true;
    } catch {
      return false;
    }
  }
}
