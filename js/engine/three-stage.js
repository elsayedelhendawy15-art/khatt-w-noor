import * as THREE from "https://esm.sh/three@0.169.0";
import { POSES } from "../data/poses.js";
import { getDressPalette, WARDROBE } from "../data/wardrobe.js";
import {
  PROPS_CATALOG,
  detectPropsFromText,
  hasProp
} from "../data/props.js";
import { normalizeArabicText } from "../narrative.js";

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

function getEffectivePlan(beat = {}) {
  const plan =
    beat.directorPlan && typeof beat.directorPlan === "object"
      ? beat.directorPlan
      : {};
  return {
    pose: beat.pose || plan.pose || "active_walk",
    shotType: beat.shotType || plan.shotType || "medium_shot",
    cameraMovement:
      beat.cameraMovement ||
      plan.cameraMovement ||
      (typeof beat.camera === "string" ? beat.camera : "zoom_in"),
    locationType: beat.locationType || plan.locationType || "camp_exterior",
    bg: beat.bg || plan.bg || "cream",
    transition: beat.tr || beat.transition || plan.transition || "cut",
    shake: Number(beat.shake ?? plan.shake ?? 0) || 0
  };
}

/**
 * ينشئ خامة لون وخشونة معًا ليظهر نسيج القماش أو الحجر أو الرمل تحت الإضاءة.
 */
function createSurfaceMaps({
  baseHex = "#c8ab7e",
  detailHex = "#8c6d46",
  minRough = 0.45,
  maxRough = 0.88,
  repeat = 4,
  pattern = "weave"
} = {}) {
  if (typeof document === "undefined") {
    return { colorMap: null, roughnessMap: null };
  }

  const size = 128;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext("2d");

  if (!cCtx || !rCtx) {
    return { colorMap: null, roughnessMap: null };
  }

  const midRoughByte = Math.round(((minRough + maxRough) * 0.5) * 255);
  const darkRoughByte = Math.round(maxRough * 255);
  const lightRoughByte = Math.round(minRough * 255);

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = `rgb(${midRoughByte},${midRoughByte},${midRoughByte})`;
  rCtx.fillRect(0, 0, size, size);

  if (pattern === "stone") {
    for (let i = 0; i < 24; i++) {
      const x = (i * 29) % size;
      const y = (i * 41) % size;
      const w = 14 + (i % 4) * 7;
      const h = 8 + (i % 3) * 5;
      cCtx.fillStyle = detailHex;
      cCtx.globalAlpha = 0.14;
      cCtx.fillRect(x, y, w, h);

      rCtx.fillStyle = `rgb(${darkRoughByte},${darkRoughByte},${darkRoughByte})`;
      rCtx.globalAlpha = 0.25;
      rCtx.fillRect(x, y, w, h);
    }
  } else if (pattern === "sand") {
    for (let y = 0; y < size; y += 8) {
      cCtx.strokeStyle = detailHex;
      cCtx.globalAlpha = 0.15;
      cCtx.lineWidth = 2;
      cCtx.beginPath();
      for (let x = 0; x <= size; x += 16) {
        const wy = y + Math.sin((x / size) * Math.PI * 2 + y * 0.1) * 2.5;
        if (x === 0) cCtx.moveTo(x, wy);
        else cCtx.lineTo(x, wy);
      }
      cCtx.stroke();

      rCtx.strokeStyle = `rgb(${lightRoughByte},${lightRoughByte},${lightRoughByte})`;
      rCtx.globalAlpha = 0.22;
      rCtx.lineWidth = 2;
      rCtx.stroke();
    }
  } else {
    cCtx.strokeStyle = detailHex;
    cCtx.globalAlpha = 0.16;
    cCtx.lineWidth = 1.5;
    rCtx.strokeStyle = `rgb(${darkRoughByte},${darkRoughByte},${darkRoughByte})`;
    rCtx.globalAlpha = 0.24;
    rCtx.lineWidth = 1.5;

    for (let i = 0; i < size; i += 8) {
      cCtx.beginPath();
      cCtx.moveTo(0, i);
      cCtx.lineTo(size, i);
      cCtx.moveTo(i, 0);
      cCtx.lineTo(i, size);
      cCtx.stroke();

      rCtx.beginPath();
      rCtx.moveTo(0, i);
      rCtx.lineTo(size, i);
      rCtx.stroke();
    }
  }

  for (let i = 0; i < 60; i++) {
    const x = (i * 37) % size;
    const y = (i * 61) % size;
    cCtx.fillStyle = i % 2 === 0 ? "#ffffff" : detailHex;
    cCtx.globalAlpha = 0.08;
    cCtx.fillRect(x, y, 2, 2);
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(repeat, repeat);
  colorMap.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeat, repeat);

  return { colorMap, roughnessMap };
}

function material(color, roughness = 0.68, metalness = 0.06, maps = null) {
  const hasRoughMap = Boolean(maps?.roughnessMap);
  return new THREE.MeshStandardMaterial({
    color,
    roughness: hasRoughMap ? 1.0 : roughness,
    metalness,
    map: maps?.colorMap || null,
    roughnessMap: maps?.roughnessMap || null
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
    new THREE.CapsuleGeometry(radius, Math.max(0.01, length - radius * 2), 6, 10),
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
    new THREE.SphereGeometry(radius, 22, 16),
    mat,
    parent,
    position
  );
  obj.scale.set(...scale);
  return obj;
}

function addCylinder(parent, rt, rb, height, position, mat, segments = 18) {
  return mesh(
    new THREE.CylinderGeometry(rt, rb, height, segments),
    mat,
    parent,
    position
  );
}

class SoundEffectsFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastStepTime = -10;
    this.lastBeatKey = null;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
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

  playTone({ freq = 240, endFreq = 120, duration = 0.16, type = "sine", gainVal = 0.045 }) {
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

    const duration = 0.24;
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
    filter.frequency.setValueAtTime(direction > 0 ? 340 : 920, now);
    filter.frequency.exponentialRampToValueAtTime(direction > 0 ? 920 : 340, now + duration);
    filter.Q.value = 2.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  onBeatChange(beat, beatIndex = 0) {
    if (!beat) return false;
    const plan = getEffectivePlan(beat);
    const key = `${beatIndex}_${beat.id || ""}_${beat.t || 0}_${plan.pose}`;
    if (key === this.lastBeatKey) return false;
    this.lastBeatKey = key;

    const dir = beatIndex % 2 === 0 ? 1 : -1;
    this.playSlideWhoosh(dir);

    if (plan.pose === "war_charge" || beat.hasHorse) {
      this.playTone({ freq: 185, endFreq: 85, duration: 0.2, type: "triangle", gainVal: 0.048 });
    } else if (plan.pose === "commander_rally" || plan.pose === "victory_raise") {
      this.playTone({ freq: 340, endFreq: 540, duration: 0.2, type: "sine", gainVal: 0.038 });
    } else {
      this.playTone({ freq: 270, endFreq: 185, duration: 0.12, type: "sine", gainVal: 0.026 });
    }

    return true;
  }

  onMotionStep(timeSec, activeAction, hasHorse) {
    const moving =
      hasHorse ||
      /walk|run|charge|gallop|horse_charge|war_charge|advance|exit_tent|يمشي|يجري|ينطلق/.test(
        String(activeAction || "")
      );
    if (!moving) return;
    const fast = /run|charge|gallop|horse_charge|war_charge|ينطلق|يجري/.test(
      String(activeAction || "")
    );
    const interval = hasHorse || fast ? 0.26 : 0.42;
    if (timeSec - this.lastStepTime >= interval) {
      this.lastStepTime = timeSec;
      this.playTone({
        freq: hasHorse ? 125 : 160,
        endFreq: 65,
        duration: 0.065,
        type: "triangle",
        gainVal: 0.02
      });
    }
  }

  dispose() {
    if (this.ctx && typeof this.ctx.close === "function") {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.lastBeatKey = null;
  }
}

function createCharacter3D(options = {}) {
  const root = new THREE.Group();
  root.name = options.name || "character";

  const dressKey = options.dress || "abaya";
  const palette = getDressPalette(dressKey);
  const fabricMaps = createSurfaceMaps({
    baseHex: "#ffffff",
    detailHex: "#cbd5e1",
    minRough: 0.48,
    maxRough: 0.85,
    repeat: 2,
    pattern: "weave"
  });

  const whiteBodyMat = material(0xffffff, 0.34, 0.04);
  const robeMat = material(palette.robe, 0.62, 0.08, fabricMaps);
  const trimMat = material(palette.trim, 0.42, 0.24);
  const clothMat = material(palette.cloak, 0.66, 0.06, fabricMaps);
  const metalMat = material(0x94a3b8, 0.28, 0.78);
  const leatherMat = material(palette.sash || COLORS.leather, 0.58, 0.12);
  const headwearMat = material(palette.headwear || 0xffffff, 0.45, 0.08, fabricMaps);
  const eyeMat = material(0x1e293b, 0.2, 0.05);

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
    headgearGroup: null,
    shoulderMantle: null,
    cloak: null,
    propAnchors: {
      head: null,
      right_hand: null,
      left_hand: null,
      back: null
    },
    robeMat,
    trimMat,
    clothMat,
    headwearMat,
    leatherMat,
    dressKey,
    baseY: 0,
    role: options.role || "soldier",
    phase: 0
  };

  const torso = rig.torso;

  addSphere(torso, 0.345, [0, 0.04, 0], robeMat, [0.98, 1.22, 0.62]);
  addCylinder(torso, 0.345, 0.45, 0.72, [0, -0.43, 0], robeMat, 22);
  addCylinder(torso, 0.362, 0.362, 0.058, [0, 0.39, 0], trimMat, 22);
  addCylinder(torso, 0.37, 0.37, 0.042, [0, -0.78, 0], trimMat, 22);
  addCylinder(torso, 0.375, 0.375, 0.09, [0, -0.22, 0], leatherMat, 22);
  addBox(torso, [0.11, 0.11, 0.05], [0, -0.22, 0.37], trimMat);

  rig.shoulderMantle = group(torso, [0, 0.33, 0]);
  addBox(rig.shoulderMantle, [0.86, 0.085, 0.44], [0, 0, 0], trimMat);
  addBox(rig.shoulderMantle, [0.76, 0.05, 0.38], [0, 0.05, 0], clothMat);

  rig.head = group(torso, [0, 0.65, 0]);
  addSphere(rig.head, 0.205, [0, 0.02, 0], whiteBodyMat, [0.86, 1.1, 0.86]);
  addSphere(rig.head, 0.025, [-0.075, 0.045, 0.17], eyeMat, [0.65, 0.75, 0.45]);
  addSphere(rig.head, 0.025, [0.075, 0.045, 0.17], eyeMat, [0.65, 0.75, 0.45]);
  addSphere(rig.head, 0.014, [0, -0.025, 0.187], whiteBodyMat, [0.8, 1.3, 0.8]);

  rig.headgearGroup = group(rig.head, [0, 0.12, -0.005]);
  if (options.headwear !== false) {
    addSphere(rig.headgearGroup, 0.215, [0, 0, 0], headwearMat, [1.05, 0.48, 1.02]);
    const band = mesh(
      new THREE.TorusGeometry(0.19, 0.026, 8, 24),
      trimMat,
      rig.headgearGroup,
      [0, -0.005, 0.005]
    );
    band.rotation.x = Math.PI / 2;
    addBox(rig.headgearGroup, [0.045, 0.15, 0.032], [0, 0.13, 0.14], trimMat);
  }

  rig.leftShoulder = group(torso, [-0.37, 0.27, 0]);
  rig.rightShoulder = group(torso, [0.37, 0.27, 0]);

  function makeArm(shoulder, side) {
    addSphere(shoulder, 0.118, [0, -0.06, 0], robeMat);
    capsuleBetween(
      shoulder,
      [0, -0.07, 0],
      [side * 0.035, -0.37, 0.01],
      0.075,
      whiteBodyMat
    );

    const elbow = group(shoulder, [side * 0.035, -0.37, 0.01]);
    addSphere(elbow, 0.072, [0, 0, 0], trimMat);
    capsuleBetween(
      elbow,
      [0, 0, 0],
      [side * 0.025, -0.31, 0.015],
      0.052,
      whiteBodyMat
    );
    addSphere(elbow, 0.062, [side * 0.025, -0.32, 0.015], whiteBodyMat);
    return elbow;
  }

  rig.leftElbow = makeArm(rig.leftShoulder, -1);
  rig.rightElbow = makeArm(rig.rightShoulder, 1);

  addSphere(rig.leftElbow, 0.052, [-0.025, -0.33, 0.015], whiteBodyMat);
  addSphere(rig.rightElbow, 0.052, [0.025, -0.33, 0.015], whiteBodyMat);

  rig.hips = group(root, [0, 0.79, 0]);
  addSphere(rig.hips, 0.27, [0, 0, 0], robeMat, [1.15, 0.68, 0.7]);

  rig.leftHip = group(rig.hips, [-0.16, -0.12, 0]);
  rig.rightHip = group(rig.hips, [0.16, -0.12, 0]);

  function makeLeg(hip) {
    capsuleBetween(hip, [0, 0, 0], [0, -0.36, 0], 0.095, whiteBodyMat);
    const knee = group(hip, [0, -0.36, 0]);
    addSphere(knee, 0.085, [0, 0, 0], robeMat);
    capsuleBetween(knee, [0, 0, 0], [0, -0.36, 0.015], 0.068, whiteBodyMat);
    const foot = group(knee, [0, -0.36, 0.015]);
    addBox(foot, [0.13, 0.075, 0.25], [0, -0.025, 0.075], whiteBodyMat);
    return { knee, foot };
  }

  const leftLeg = makeLeg(rig.leftHip);
  const rightLeg = makeLeg(rig.rightHip);
  rig.leftKnee = leftLeg.knee;
  rig.rightKnee = rightLeg.knee;
  rig.leftFoot = leftLeg.foot;
  rig.rightFoot = rightLeg.foot;

  const cloakGroup = group(torso, [0, -0.32, -0.27]);
  cloakGroup.rotation.x = 0.12;
  addBox(cloakGroup, [0.58, 0.85, 0.075], [0, 0, 0], clothMat);
  addBox(cloakGroup, [0.6, 0.045, 0.085], [0, -0.41, 0], trimMat);
  rig.cloak = cloakGroup;

  rig.propAnchors.head = group(rig.head, [0, 0.25, 0]);
  rig.propAnchors.right_hand = group(rig.rightElbow, [0.025, -0.34, 0.03]);
  rig.propAnchors.left_hand = group(rig.leftElbow, [-0.025, -0.34, 0.03]);
  rig.propAnchors.back = group(torso, [0, 0.1, -0.34]);

  rig.metalMat = metalMat;
  root.userData.rig = rig;
  return rig;
}

function buildProp3D(propId) {
  const meta = PROPS_CATALOG[propId] || {
    id: propId || "generic",
    color: 0xee7b30,
    category: "prop"
  };
  const g = new THREE.Group();
  g.name = `prop_${meta.id}`;
  const mainMat = material(meta.color || 0xee7b30, 0.38, 0.28);
  const accentMat = material(0xf8fafc, 0.32, 0.45);
  const woodMat = material(0x6d4c3d, 0.78, 0.06);

  if (meta.id === "sword" || meta.id === "dagger") {
    const len = meta.id === "dagger" ? 0.32 : 0.72;
    addBox(g, [0.046, len, 0.022], [0, len * 0.5, 0], accentMat);
    addBox(g, [0.2, 0.045, 0.055], [0, 0.02, 0], mainMat);
    addCylinder(g, 0.034, 0.034, 0.13, [0, -0.07, 0], woodMat, 10);
    addSphere(g, 0.042, [0, -0.145, 0], mainMat);
  } else if (meta.id === "shield") {
    addCylinder(g, 0.3, 0.3, 0.048, [0, 0, 0], mainMat, 24).rotation.x = Math.PI / 2;
    const rim = mesh(
      new THREE.TorusGeometry(0.285, 0.022, 8, 24),
      accentMat,
      g,
      [0, 0, 0.015]
    );
    rim.name = "shield_rim";
    addSphere(g, 0.07, [0, 0, 0.032], accentMat, [1, 1, 0.65]);
  } else if (meta.id === "flag") {
    addCylinder(g, 0.016, 0.016, 1.2, [0, 0.55, 0], woodMat, 10);
    addSphere(g, 0.036, [0, 1.16, 0], accentMat);
    addBox(g, [0.5, 0.3, 0.022], [0.26, 0.96, 0], mainMat);
  } else if (meta.id === "spear") {
    addCylinder(g, 0.016, 0.016, 1.5, [0, 0.45, 0], woodMat, 10);
    addCylinder(g, 0.004, 0.05, 0.24, [0, 1.28, 0], accentMat, 8);
  } else if (meta.id === "bow") {
    const arc = mesh(
      new THREE.TorusGeometry(0.3, 0.019, 8, 22, Math.PI),
      woodMat,
      g,
      [0, 0.1, 0]
    );
    arc.rotation.z = -Math.PI / 2;
    addBox(g, [0.01, 0.58, 0.01], [0.02, 0.1, 0], accentMat);
  } else if (meta.id === "helmet" || meta.id === "hat" || meta.id === "crown") {
    addSphere(g, 0.215, [0, 0.04, 0], mainMat, [1.02, 0.66, 1.02]);
    if (meta.id === "hat") {
      addCylinder(g, 0.35, 0.35, 0.026, [0, -0.02, 0], mainMat, 24);
    } else if (meta.id === "crown") {
      addCylinder(g, 0.2, 0.18, 0.12, [0, 0.1, 0], mainMat, 16);
    }
  } else if (
    meta.id === "scroll" ||
    meta.id === "paper" ||
    meta.id === "envelope" ||
    meta.id === "map" ||
    meta.id === "book"
  ) {
    addBox(g, [0.3, 0.21, 0.028], [0, 0.08, 0], mainMat);
    addCylinder(g, 0.02, 0.02, 0.22, [-0.15, 0.08, 0.01], woodMat, 8);
    addCylinder(g, 0.02, 0.02, 0.22, [0.15, 0.08, 0.01], woodMat, 8);
  } else if (
    meta.id === "clock" ||
    meta.id === "hourglass" ||
    meta.id === "compass" ||
    meta.id === "coin"
  ) {
    const disc = addCylinder(g, 0.19, 0.19, 0.045, [0, 0.12, 0], mainMat, 24);
    disc.rotation.x = Math.PI / 2;
    addBox(g, [0.022, 0.12, 0.055], [0, 0.15, 0.01], accentMat);
  } else if (
    meta.id === "lantern" ||
    meta.id === "lamp" ||
    meta.id === "torch" ||
    meta.id === "crystal" ||
    meta.id === "sun" ||
    meta.id === "star"
  ) {
    addSphere(g, 0.14, [0, 0.15, 0], mainMat, [1, 1, 1]);
    addCylinder(g, 0.055, 0.085, 0.065, [0, 0.02, 0], woodMat, 12);
    addCylinder(g, 0.02, 0.02, 0.08, [0, 0.31, 0], accentMat, 8);
  } else if (meta.id === "palm" || meta.id === "tree") {
    addCylinder(g, 0.07, 0.12, 1.35, [0, 0.65, 0], woodMat, 10);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      addBox(
        g,
        [0.55, 0.04, 0.14],
        [Math.cos(ang) * 0.22, 1.32, Math.sin(ang) * 0.22],
        mainMat,
        [0.25, ang, 0.35]
      );
    }
  } else if (meta.id === "ship" || meta.id === "boat") {
    addBox(g, [0.36, 0.18, 0.95], [0, 0.09, 0], woodMat);
    addCylinder(g, 0.015, 0.015, 0.85, [0, 0.55, 0], woodMat, 8);
    addBox(g, [0.02, 0.48, 0.52], [0, 0.62, 0.04], accentMat);
  } else {
    addBox(g, [0.23, 0.23, 0.23], [0, 0.115, 0], mainMat);
    addBox(g, [0.11, 0.065, 0.25], [0, 0.145, 0], accentMat);
  }

  return g;
}

function createHorse3D() {
  const root = new THREE.Group();
  const coatMaps = createSurfaceMaps({
    baseHex: "#ffffff",
    detailHex: "#cbd5e1",
    minRough: 0.42,
    maxRough: 0.78,
    repeat: 2,
    pattern: "weave"
  });
  const coat = material(0xffffff, 0.42, 0.05, coatMaps);
  const darkCoat = material(0xe2e8f0, 0.55, 0.05);
  const maneMat = material(0xcbd5e1, 0.7, 0.05);
  const leather = material(COLORS.leather, 0.65, 0.12);
  const metal = material(COLORS.gold, 0.42, 0.45);

  const body = group(root, [0, 1.12, 0]);
  addSphere(body, 0.46, [0, 0, 0], coat, [1.55, 0.9, 0.75]);
  addSphere(body, 0.27, [-0.55, 0.02, 0], coat, [0.85, 1.05, 0.8]);
  addSphere(body, 0.27, [0.55, 0.02, 0], coat, [0.85, 1.05, 0.8]);

  const neck = group(body, [0, 0.25, 0.28]);
  capsuleBetween(neck, [0, 0, 0], [0.02, 0.55, 0.16], 0.19, coat);
  const head = group(neck, [0.02, 0.53, 0.16]);
  addSphere(head, 0.19, [0, 0.02, 0.04], coat, [0.75, 1.15, 0.78]);
  addSphere(head, 0.12, [0, -0.12, 0.17], darkCoat, [0.8, 0.65, 0.75]);
  addSphere(head, 0.035, [-0.105, 0.04, 0.13], material(0x1e293b, 0.2), [0.7, 0.7, 0.5]);
  addSphere(head, 0.035, [0.105, 0.04, 0.13], material(0x1e293b, 0.2), [0.7, 0.7, 0.5]);

  addBox(head, [0.25, 0.03, 0.25], [0, -0.02, 0.08], leather);
  addBox(head, [0.22, 0.025, 0.03], [0, -0.1, 0.26], metal);

  capsuleBetween(head, [-0.08, 0.14, 0], [-0.12, 0.35, 0], 0.035, darkCoat);
  capsuleBetween(head, [0.08, 0.14, 0], [0.12, 0.35, 0], 0.035, darkCoat);

  for (let i = 0; i < 7; i++) {
    addSphere(
      neck,
      0.065,
      [i % 2 ? 0.035 : -0.035, 0.12 + i * 0.075, -0.12],
      maneMat,
      [0.65, 1.3, 0.6]
    );
  }

  const tail = group(body, [0, 0.13, -0.62]);
  capsuleBetween(tail, [0, 0, 0], [0.02, -0.35, -0.18], 0.07, maneMat);
  capsuleBetween(tail, [0.02, -0.35, -0.18], [0.06, -0.65, -0.3], 0.045, maneMat);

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
      addSphere(knee, 0.07, [0, -0.4, 0.02], leather, [1, 0.85, 1.15]);
      legs.push({ hip, knee, x, z });
    }
  }

  return { root, body, neck, head, tail, legs, baseY: 0 };
}

function createEnvironment(name) {
  const root = new THREE.Group();
  root.name = `environment_${name}`;

  const sandMaps = createSurfaceMaps({
    baseHex: "#cfa974",
    detailHex: "#9e7949",
    minRough: 0.72,
    maxRough: 0.94,
    repeat: 10,
    pattern: "sand"
  });
  const stoneMaps = createSurfaceMaps({
    baseHex: "#857a69",
    detailHex: "#595043",
    minRough: 0.65,
    maxRough: 0.92,
    repeat: 6,
    pattern: "stone"
  });
  const clothMaps = createSurfaceMaps({
    baseHex: "#9a5538",
    detailHex: "#6b351e",
    minRough: 0.62,
    maxRough: 0.9,
    repeat: 4,
    pattern: "weave"
  });

  const sand = material(0xcab087, 0.85, 0.04, sandMaps);
  const stone = material(0x7c7264, 0.82, 0.08, stoneMaps);
  const darkStone = material(0x2d3540, 0.86, 0.1, stoneMaps);
  const cloth = material(0x9a5538, 0.82, 0.05, clothMaps);
  const gold = material(COLORS.gold, 0.36, 0.45);
  const blue = material(0x253b56, 0.52, 0.22);
  const warm = material(0xf3b85c, 0.32, 0.18);
  const ground = material(0x9e7d56, 0.88, 0.04, sandMaps);

  if (name === "tent_interior") {
    addBox(root, [8, 0.15, 8], [0, -0.1, 0], ground);
    addBox(root, [8, 3.6, 0.16], [0, 1.65, -3.2], cloth);
    addBox(root, [0.16, 3.6, 6.4], [-3.9, 1.65, 0], cloth);
    addBox(root, [0.16, 3.6, 6.4], [3.9, 1.65, 0], cloth);
    const roof = mesh(new THREE.ConeGeometry(5.1, 2.2, 4), cloth, root, [0, 3.5, 0]);
    roof.rotation.y = Math.PI / 4;
    addCylinder(root, 0.075, 0.075, 4.8, [0, 2.2, 0], gold, 12);
    addBox(root, [3.2, 0.06, 2.4], [0, 0.01, 0.5], material(0x744d3b, 0.85, 0.05, clothMaps));
    addBox(root, [2.6, 0.03, 1.8], [0, 0.04, 0.5], blue);
    addSphere(root, 0.13, [0.8, 0.55, 0.5], warm);
  } else if (name === "camp_exterior") {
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
      const tent = mesh(new THREE.ConeGeometry(2.1, 2.6, 4), cloth, root, [
        x,
        1.2,
        -7 - (i % 2) * 2
      ]);
      tent.rotation.y = Math.PI / 4;
      addCylinder(root, 0.03, 0.03, 2.8, [x, 1.3, -7 - (i % 2) * 2], gold, 8);
    }
  } else if (name === "battlefield") {
    addBox(root, [100, 0.12, 100], [0, -0.18, 0], sand);
    for (let i = 0; i < 20; i++) {
      const x = (hash(i + 30) - 0.5) * 30;
      const z = -4 - hash(i + 60) * 22;
      const rock = addSphere(root, 0.4 + hash(i + 10) * 0.6, [x, 0, z], stone);
      rock.scale.set(1.4, 0.55, 0.8);
    }
    for (let i = 0; i < 5; i++) {
      const pole = addCylinder(
        root,
        0.035,
        0.035,
        3.2,
        [-11 + i * 5.5, 1.6, -12 - (i % 2) * 3],
        darkStone,
        8
      );
      const flag = addBox(
        root,
        [0.95, 0.6, 0.035],
        [-10.5 + i * 5.5, 2.65, -12 - (i % 2) * 3],
        i % 2 ? cloth : blue
      );
      flag.userData.flag = true;
      flag.userData.seed = i;
      pole.userData.flagPole = true;
    }
  } else if (name === "mosque") {
    addBox(root, [13, 4.2, 10], [0, 1.9, -4], stone);
    addBox(root, [13.4, 0.3, 10.4], [0, 4.1, -4], gold);
    const dome = mesh(
      new THREE.SphereGeometry(3.1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      material(0x3f787e, 0.42, 0.18),
      root,
      [0, 4.25, -4]
    );
    dome.name = "main_dome";
    addCylinder(root, 0.5, 0.72, 7, [-7, 3.5, -4], stone);
    mesh(new THREE.ConeGeometry(0.6, 1.4, 12), gold, root, [-7, 7.7, -4]);
    for (let i = -2; i <= 2; i++) {
      addBox(root, [0.8, 1.8, 0.1], [i * 2.2, 1.5, 1.05], blue);
    }
  } else if (name === "city") {
    addBox(root, [90, 0.1, 90], [0, -0.15, 0], sand);
    for (let i = 0; i < 14; i++) {
      const x = (hash(i + 90) - 0.5) * 28;
      const z = -7 - hash(i + 100) * 24;
      const h = 2.5 + hash(i + 110) * 4.5;
      const w = 1.5 + hash(i + 120) * 2;
      const house = addBox(root, [w, h, w], [x, h / 2, z], stone);
      house.rotation.y = hash(i + 130) * 0.15;
      addBox(root, [w + 0.15, 0.18, w + 0.15], [x, h + 0.05, z], darkStone);
      for (let j = 0; j < 2; j++) {
        addBox(
          root,
          [0.32, 0.55, 0.08],
          [x - 0.35 + j * 0.7, h * 0.55, z + w / 2 + 0.05],
          blue
        );
      }
    }
    addBox(root, [7, 5.2, 0.7], [0, 2.6, -17], stone);
    addBox(root, [2.5, 3.7, 0.35], [0, 1.85, -16.6], darkStone);
    addCylinder(root, 0.12, 0.12, 1.5, [0, 5.7, -17], gold);
  } else {
    addBox(root, [100, 0.1, 100], [0, -0.15, 0], sand);
    for (let i = 0; i < 16; i++) {
      const dune = addSphere(
        root,
        1,
        [(hash(i + 2) - 0.5) * 40, -0.1, -8 - hash(i + 5) * 30],
        sand,
        [5 + hash(i) * 5, 0.5, 2.5 + hash(i + 1) * 3]
      );
      dune.rotation.y = hash(i + 3);
    }
  }

  return root;
}

const ENVIRONMENTS = [
  "tent_interior",
  "camp_exterior",
  "battlefield",
  "desert",
  "mosque",
  "city"
];

export class ThreeStage {
  constructor(options = {}) {
    this.options = options;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.keyLight = null;
    this.fillLight = null;
    this.initialized = false;
    this.disposed = false;

    this.hero = null;
    this.companions = [];
    this.horse = null;
    this.environments = {};
    this.particles = [];
    this.propCache = new Map();
    this.activePropObjects = [];
    this.sfx = new SoundEffectsFX();
    this.sfx.setEnabled(options.soundEnabled !== false);

    this.lastTimeSec = null;
    this.lastBeatId = null;
    this.lastWidth = 0;
    this.lastHeight = 0;
    this.activeEnvironment = "camp_exterior";
    this.wipeProgress = 0;
    this.wipeDirection = 1;
    this.wipeColor = "#f6ebd6";
  }

  setSoundEnabled(enabled) {
    this.sfx.setEnabled(enabled);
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

      this.renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, this.options.maxPixelRatio || 1.6)
      );
      this.renderer.setSize(Math.max(1, width), Math.max(1, height), false);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;

      this.scene.add(new THREE.HemisphereLight(0xffe9cb, 0x39404c, 2.15));

      const key = new THREE.DirectionalLight(0xffe0b5, 3.1);
      key.position.set(-5, 9, 7);
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.left = -16;
      key.shadow.camera.right = 16;
      key.shadow.camera.top = 16;
      key.shadow.camera.bottom = -16;
      this.scene.add(key);
      this.keyLight = key;

      const fill = new THREE.DirectionalLight(0x9bb7dc, 1.1);
      fill.position.set(6, 4, -7);
      this.scene.add(fill);
      this.fillLight = fill;

      const rim = new THREE.DirectionalLight(0xffbd72, 1.3);
      rim.position.set(0, 5, -9);
      this.scene.add(rim);

      const floorMaps = createSurfaceMaps({
        baseHex: "#a78a64",
        detailHex: "#7a5e3c",
        minRough: 0.72,
        maxRough: 0.94,
        repeat: 14,
        pattern: "sand"
      });
      const floor = mesh(
        new THREE.PlaneGeometry(180, 180),
        material(0xa78a64, 0.88, 0.04, floorMaps),
        this.scene,
        [0, -0.12, -10]
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;

      for (const name of ENVIRONMENTS) {
        const env = createEnvironment(name);
        env.visible = name === "camp_exterior";
        this.scene.add(env);
        this.environments[name] = env;
      }

      this.hero = createCharacter3D({
        name: "hero",
        dress: "abaya",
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
    if (beat.interiorMode) return "tent_interior";
    const plan = getEffectivePlan(beat);
    const loc = String(plan.locationType || "");
    if (ENVIRONMENTS.includes(loc)) return loc;

    const text = normalizeArabicText(
      [beat.text, beat.sentence, beat.description, beat.storyAct]
        .filter(Boolean)
        .join(" ")
    );
    if (/خيم|داخل خيم|مدخل الخيم/.test(text)) return "tent_interior";
    if (/معرك|ميدان القتال|قتال/.test(text)) return "battlefield";
    if (/معسكر|جنود|صفوف/.test(text)) return "camp_exterior";
    if (/مسجد|مئذنه|محراب/.test(text)) return "mosque";
    if (/مدين|بيوت|شارع|ميكروباص/.test(text)) return "city";
    return "desert";
  }

  getActionState(beat = {}, localTime = 0, duration = 3) {
    const plan = getEffectivePlan(beat);
    const seq = Array.isArray(beat.actionSequence) ? beat.actionSequence : [];
    const fallbackAction = String(beat.actionBeat || plan.pose || "active_walk").toLowerCase();

    if (!seq.length) {
      return {
        action: fallbackAction,
        stepPhase: clamp(localTime / Math.max(0.1, duration), 0, 1),
        target: "stage_center"
      };
    }

    const totalSeq = seq.reduce(
      (sum, item) => sum + Math.max(0.05, Number(item?.duration ?? item?.d ?? 1) || 1),
      0
    );
    const scaledTime = clamp(localTime, 0, Math.max(0.05, duration));
    let cursor = (scaledTime / Math.max(0.05, duration)) * totalSeq;

    for (const item of seq) {
      const dur = Math.max(0.05, Number(item?.duration ?? item?.d ?? 1) || 1);
      if (cursor <= dur) {
        return {
          action: String(item?.type || item?.action || fallbackAction).toLowerCase(),
          stepPhase: clamp(cursor / dur, 0, 1),
          target: String(item?.target || "stage_center")
        };
      }
      cursor -= dur;
    }

    const last = seq[seq.length - 1];
    return {
      action: String(last?.type || last?.action || fallbackAction).toLowerCase(),
      stepPhase: 1,
      target: String(last?.target || "stage_center")
    };
  }

  applyDressToRig(rig, dressKey) {
    if (!rig || !dressKey || rig.dressKey === dressKey) return;
    const palette = getDressPalette(dressKey);
    const meta = WARDROBE[dressKey] || null;
    rig.robeMat.color.setHex(palette.robe);
    rig.trimMat.color.setHex(palette.trim);
    rig.clothMat.color.setHex(palette.cloak);
    rig.headwearMat.color.setHex(palette.headwear || 0xffffff);
    if (rig.leatherMat && palette.sash) {
      rig.leatherMat.color.setHex(palette.sash);
    }

    if (rig.headgearGroup) {
      const isPharaonic = meta?.culture === "pharaonic";
      const isRoman = meta?.culture === "roman";
      rig.headgearGroup.scale.set(
        isPharaonic ? 1.12 : 1,
        isPharaonic ? 1.24 : isRoman ? 1.08 : 1,
        isPharaonic ? 1.12 : 1
      );
    }

    if (rig.shoulderMantle) {
      const isRoyalOrMilitary =
        /bisht|armor|knight|centurion|king|queen/.test(dressKey);
      rig.shoulderMantle.scale.set(
        isRoyalOrMilitary ? 1.12 : 0.96,
        isRoyalOrMilitary ? 1.2 : 0.85,
        1
      );
    }

    rig.dressKey = dressKey;
    rig.root.userData.wardrobeMeta = meta;
  }

  updatePropsForBeat(beat, timeSec) {
    for (const obj of this.activePropObjects) {
      if (obj.parent) obj.parent.remove(obj);
    }
    this.activePropObjects = [];

    const plan = getEffectivePlan(beat);
    const poseSpec = POSES[plan.pose] || POSES.active_walk;
    const normText = normalizeArabicText(beat.text || "");
    const propIds =
      Array.isArray(beat.props) && beat.props.length
        ? beat.props
        : detectPropsFromText(normText, poseSpec.prop, 3);

    for (const propId of propIds) {
      if (!hasProp(propId)) continue;
      let propObj = this.propCache.get(propId);
      if (!propObj) {
        propObj = buildProp3D(propId);
        this.propCache.set(propId, propObj);
      }

      const meta = PROPS_CATALOG[propId];
      if (meta.attach === "head" && this.hero?.propAnchors?.head) {
        this.hero.propAnchors.head.add(propObj);
      } else if (meta.attach === "left_hand" && this.hero?.propAnchors?.left_hand) {
        this.hero.propAnchors.left_hand.add(propObj);
      } else if (meta.attach === "back" && this.hero?.propAnchors?.back) {
        this.hero.propAnchors.back.add(propObj);
      } else if (meta.attach === "floating") {
        propObj.position.set(1.35, 2.35 + Math.sin(timeSec * 2.2) * 0.12, -1.2);
        this.scene.add(propObj);
      } else if (meta.attach === "ground") {
        propObj.position.set(-1.35, 0, -0.4);
        this.scene.add(propObj);
      } else if (this.hero?.propAnchors?.right_hand) {
        this.hero.propAnchors.right_hand.add(propObj);
      }

      this.activePropObjects.push(propObj);
    }
  }

  updateEnvironment(beat, timeSec) {
    const type = this.detectEnvironmentType(beat);
    this.activeEnvironment = type;
    const plan = getEffectivePlan(beat);

    for (const [name, env] of Object.entries(this.environments)) {
      env.visible = name === type;
    }

    const night = /night|ليل|ظلام|ليلاً/.test(
      `${beat.timeOfDay || ""} ${beat.text || ""} ${beat.description || ""}`
    );

    const bgHex = night
      ? COLORS.night
      : COLORS[plan.bg] ??
        (type === "tent_interior"
          ? COLORS.peach
          : type === "desert" || type === "camp_exterior"
          ? COLORS.sand
          : COLORS.cream);

    this.wipeColor = `#${bgHex.toString(16).padStart(6, "0")}`;
    this.scene.background.setHex(bgHex);
    this.scene.fog.color.setHex(bgHex);
    this.scene.fog.near = night ? 9 : 18;
    this.scene.fog.far = night ? 42 : 58;

    if (this.keyLight) {
      this.keyLight.intensity = night ? 1.45 : type === "tent_interior" ? 2.45 : 3.1;
      this.keyLight.color.setHex(night ? 0x93c5fd : 0xffe0b5);
    }
    if (this.fillLight) {
      this.fillLight.intensity = night ? 1.35 : 1.1;
    }

    for (const p of this.particles) {
      const seed = p.userData.seed;
      const t = timeSec * (0.22 + hash(seed + 8) * 0.25);
      p.position.set(
        (hash(seed) - 0.5) * 15 + Math.sin(t + seed) * 0.22,
        0.4 + hash(seed + 1) * 4 + Math.sin(t * 1.5 + seed) * 0.25,
        -2 - hash(seed + 2) * 18
      );
      p.visible = night || type === "tent_interior" || type === "battlefield";
    }

    const env = this.environments[type];
    if (env) {
      env.traverse((obj) => {
        if (obj.userData.flag) {
          obj.rotation.z = Math.sin(timeSec * 2.4 + obj.userData.seed) * 0.12;
        }
      });
    }
  }

  updateHorseAndHero(beat, actionState, shotProgress, timeSec, dt) {
    const { action, stepPhase } = actionState;
    const mounted =
      Boolean(beat.hasHorse) ||
      /mount|mount_horse|mounted|gallop|horse_charge|ride|امتط|يمتط|صهوه/.test(
        action
      );
    const horseActive =
      mounted || /horse|حصان|خيل|جواد/.test(String(beat.text || ""));

    this.horse.root.visible = horseActive;

    if (!horseActive) {
      let targetX = Math.sin(timeSec * 1.3) * 0.18;
      let targetZ = 0;

      if (action === "exit_tent" || action === "walk") {
        targetX = (shotProgress - 0.5) * 1.35;
      } else if (action === "gallop" || action === "war_charge") {
        targetX = (shotProgress - 0.35) * 2.1;
        targetZ = shotProgress * 0.5;
      }

      this.hero.root.position.x = damp(this.hero.root.position.x, targetX, 10, dt);
      this.hero.root.position.z = damp(this.hero.root.position.z, targetZ, 10, dt);
      this.hero.root.rotation.x = damp(this.hero.root.rotation.x, 0, 10, dt);
      this.hero.root.rotation.z = damp(this.hero.root.rotation.z, 0, 10, dt);
      this.sfx.onMotionStep(timeSec, action, false);
      return;
    }

    const isCharging = /gallop|charge|war_charge|horse_charge|ينطلق/.test(
      action
    );
    const gait = isCharging ? 2.2 : 1.15;
    const cycle = timeSec * gait * 7.5;
    const bounce = Math.abs(Math.sin(cycle)) * (isCharging ? 0.18 : 0.055);
    const chargeX = isCharging ? (shotProgress - 0.35) * 1.6 : 1.15;

    this.horse.root.position.set(chargeX, bounce, -0.35);
    this.horse.root.rotation.y = -0.08;
    this.horse.body.rotation.z = Math.sin(cycle * 0.5) * 0.035;
    this.horse.neck.rotation.x = Math.sin(cycle) * 0.06;
    this.horse.head.rotation.x = Math.sin(cycle + 0.8) * 0.08;
    this.horse.tail.rotation.x = Math.sin(timeSec * 3.4) * 0.16;

    const offsets = [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5];
    this.horse.legs.forEach((leg, i) => {
      const p = cycle + offsets[i];
      const front = leg.z > 0;
      leg.hip.rotation.x = Math.sin(p) * (front ? 0.62 : 0.48);
      leg.knee.rotation.x = Math.max(0, Math.cos(p + 0.45)) * 0.95;
    });

    if (mounted) {
      const mountFactor =
        action === "mount" ? smooth(0.1, 0.85, stepPhase) : 1;
      this.hero.root.position.set(
        chargeX - 1.25 * mountFactor,
        1.1 * mountFactor + bounce,
        -0.15 * mountFactor
      );
      this.hero.root.rotation.x = -0.12 * mountFactor;
      this.hero.leftHip.rotation.x = -0.35 * mountFactor;
      this.hero.rightHip.rotation.x = -0.35 * mountFactor;
      this.hero.leftKnee.rotation.x = 0.85 * mountFactor;
      this.hero.rightKnee.rotation.x = 0.85 * mountFactor;
    }

    this.sfx.onMotionStep(timeSec, action, true);
  }

  applyPoseToRig(rig, beat, actionState, timeSec, dt, index = 0) {
    if (!rig) return;
    this.applyDressToRig(rig, beat.dress || "abaya");

    const plan = getEffectivePlan(beat);
    const poseSpec = POSES[plan.pose] || POSES.active_walk;
    const motion = poseSpec.motion || {};
    const { action, stepPhase } = actionState;

    const walk =
      action === "walk" ||
      action === "exit_tent" ||
      action === "advance" ||
      /walk|run|charge|gallop|horse_charge|war_charge|advance|exit_tent|يسير|يجري|ينطلق/.test(
        action
      );
    const run =
      action === "gallop" ||
      action === "horse_charge" ||
      action === "war_charge" ||
      /run|charge|gallop|horse_charge|war_charge|يجري|ينطلق/.test(action);

    const speed = Number(motion.speed) || (run ? 8.5 : walk ? 5.6 : 2.2);
    rig.phase = (rig.phase || 0) + dt * speed;
    const cycle = rig.phase + index * 1.7;

    const strideAmp = walk ? Number(motion.stride) || 0.65 : 0.05;
    const hopAmp = walk ? Number(motion.hop) || 0.07 : 0.015;
    const stride = Math.sin(cycle) * strideAmp;
    const bob = Math.abs(Math.sin(cycle * 2)) * hopAmp;

    const mounted =
      Boolean(beat.hasHorse) ||
      /mount|mount_horse|mounted|gallop|horse_charge|ride|امتط|يمتط/.test(
        action
      );

    if (!mounted) {
      const standProgress =
        action === "wake_up" || action === "stand_up"
          ? smooth(0.05, 0.9, stepPhase)
          : 1;
      const crouchOffset = (1 - standProgress) * 0.25;
      rig.root.position.y = damp(
        rig.root.position.y,
        bob - crouchOffset,
        14,
        dt
      );
    }

    const leanBase = Number(poseSpec.torsoLean) || 0;
    const tiltBase = Number(poseSpec.headTilt) || 0;

    rig.torso.rotation.x = damp(
      rig.torso.rotation.x,
      leanBase + (run ? 0.14 : walk ? 0.06 : 0),
      12,
      dt
    );
    rig.torso.rotation.z = damp(
      rig.torso.rotation.z,
      walk ? Math.sin(cycle) * 0.045 : Math.sin(timeSec * 1.5 + index) * 0.015,
      12,
      dt
    );

    if (rig.cloak) {
      rig.cloak.rotation.x =
        0.12 + (walk ? Math.abs(Math.sin(cycle)) * 0.16 : Math.sin(timeSec * 2 + index) * 0.04);
    }

    const turnHeadOffset =
      action === "turn_head" ? Math.sin(stepPhase * Math.PI) * 0.35 : 0;
    rig.head.rotation.x = damp(rig.head.rotation.x, tiltBase, 11, dt);
    rig.head.rotation.y = damp(
      rig.head.rotation.y,
      turnHeadOffset + Math.sin(timeSec * 0.7 + index) * 0.06,
      11,
      dt
    );

    if (!mounted) {
      rig.leftHip.rotation.x = damp(rig.leftHip.rotation.x, stride, 14, dt);
      rig.rightHip.rotation.x = damp(rig.rightHip.rotation.x, -stride, 14, dt);
      rig.leftKnee.rotation.x = damp(
        rig.leftKnee.rotation.x,
        Math.max(0, -stride) * (run ? 1.0 : 0.5),
        14,
        dt
      );
      rig.rightKnee.rotation.x = damp(
        rig.rightKnee.rotation.x,
        Math.max(0, stride) * (run ? 1.0 : 0.5),
        14,
        dt
      );
      rig.leftFoot.rotation.x = -rig.leftHip.rotation.x * 0.3;
      rig.rightFoot.rotation.x = -rig.rightHip.rotation.x * 0.3;
    }

    let rShX = walk ? stride * 0.65 : 0;
    let lShX = walk ? -stride * 0.65 : 0;
    let rShZ = 0;
    let lShZ = 0;
    let rElX = walk ? -0.2 : -0.15;
    let lElX = walk ? -0.2 : -0.15;

    switch (poseSpec.armMode) {
      case "up_both":
      case "raise_both":
        rShX = -2.2 + Math.sin(cycle) * 0.14;
        lShX = -2.2 - Math.sin(cycle) * 0.14;
        rElX = -0.25;
        lElX = -0.25;
        break;
      case "raise_right":
      case "sword_up":
        rShX = -2.05 + Math.sin(cycle) * 0.12;
        rShZ = -0.22;
        rElX = -0.25;
        lShX = -0.35;
        break;
      case "shield_guard":
        lShX = -1.15;
        lShZ = 0.45;
        lElX = -0.45;
        rShX = -0.75 + Math.sin(stepPhase * Math.PI) * 0.45;
        rElX = -0.6;
        break;
      case "bow_aim":
        lShX = -1.35;
        rShX = -1.1;
        lElX = -0.15;
        rElX = -0.95;
        break;
      case "charge":
        rShX = -1.45 + Math.sin(stepPhase * Math.PI) * 0.65;
        lShX = -0.95;
        rElX = -0.45;
        break;
      case "chin":
        rShX = -0.85;
        rElX = -0.95;
        break;
      case "hold_right":
        rShX = -0.85;
        rElX = -0.75;
        lShX = -0.55;
        lElX = -0.65;
        break;
      case "point_right":
        rShX = -1.15;
        rShZ = -0.25;
        rElX = -0.15;
        break;
      case "lookout":
        rShX = -1.25;
        rElX = -0.8;
        break;
      case "spear_hold":
        rShX = -0.95;
        rElX = -0.4;
        break;
      case "still":
        rShX = 0;
        lShX = 0;
        rElX = 0;
        lElX = 0;
        break;
      default:
        break;
    }

    rig.rightShoulder.rotation.x = damp(rig.rightShoulder.rotation.x, rShX, 13, dt);
    rig.leftShoulder.rotation.x = damp(rig.leftShoulder.rotation.x, lShX, 13, dt);
    rig.rightShoulder.rotation.z = damp(rig.rightShoulder.rotation.z, rShZ, 13, dt);
    rig.leftShoulder.rotation.z = damp(rig.leftShoulder.rotation.z, lShZ, 13, dt);
    rig.rightElbow.rotation.x = damp(rig.rightElbow.rotation.x, rElX, 13, dt);
    rig.leftElbow.rotation.x = damp(rig.leftElbow.rotation.x, lElX, 13, dt);
  }

  updateCast(beat, actionState, timeSec, dt) {
    const show = Boolean(
      beat.isCrowdScene ||
        beat.castRoles?.some((r) => /soldier|soldiers/.test(String(r))) ||
        /جنود|جيش|صفوف|كتيب/.test(String(beat.text || ""))
    );

    this.companions.forEach((rig, i) => {
      rig.root.visible = show;
      if (!show) return;

      const side = i % 2 ? 1 : -1;
      rig.root.position.x = side * (1.25 + Math.floor(i / 2) * 0.7);
      rig.root.position.z = -1.2 - i * 0.35;

      const companionBeat = {
        ...beat,
        pose: i === 0 ? "shield_guard" : beat.pose
      };
      this.applyPoseToRig(rig, companionBeat, actionState, timeSec, dt, i + 1);
    });
  }

  updateCamera(beat, cameraOffset, phase, timeSec, dt) {
    const plan = getEffectivePlan(beat);
    const off = cameraOffset || beat.cameraOffset || {};
    const panX = Number(off.panX) || 0;
    const panY = Number(off.panY) || 0;
    const fovOffset = Number(off.fovOffset) || 0;

    const shot = String(plan.shotType || "medium_shot").toLowerCase();
    let distance = 10.5;
    let baseFov = 38;

    if (shot === "wide_establishing" || shot === "dramatic_wide") {
      distance = 14.5;
      baseFov = 42;
    } else if (shot === "medium_close") {
      distance = 7.2;
      baseFov = 34;
    } else if (shot === "tracking_follow") {
      distance = 9.6;
      baseFov = 39;
    }

    const move = String(plan.cameraMovement || "").toLowerCase();
    const dolly = /zoom_in|punch_in/.test(move)
      ? -1.2 * phase
      : /dramatic_pull|zoom_out/.test(move)
      ? 1.3 * phase
      : 0;

    const panOffset = /pan_right/.test(move)
      ? (phase - 0.5) * 1.4
      : /pan_left/.test(move)
      ? (0.5 - phase) * 1.4
      : 0;

    const shakeAmp = Math.max(0, Number(plan.shake) || 0) * 0.008;
    const shakeX = shakeAmp ? Math.sin(timeSec * 28) * shakeAmp : 0;
    const shakeY = shakeAmp ? Math.cos(timeSec * 24) * shakeAmp : 0;

    const targetCamX = panX * 0.002 + panOffset + Math.sin(timeSec * 0.35) * 0.06 + shakeX;
    const targetCamY = 3.0 - panY * 0.002 + shakeY;
    const targetCamZ = distance + dolly;

    this.camera.position.x = damp(this.camera.position.x, targetCamX, 8, dt);
    this.camera.position.y = damp(this.camera.position.y, targetCamY, 8, dt);
    this.camera.position.z = damp(this.camera.position.z, targetCamZ, 8, dt);
    this.camera.lookAt(targetCamX * 0.4, 1.2, 0);

    const targetFov = clamp(baseFov + fovOffset, 26, 58);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = damp(this.camera.fov, targetFov, 8, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  renderFallback(ctx, beat, width, height) {
    ctx.fillStyle = beat?.background || "#d8c3a0";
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
    if (!targetCtx || !Number.isFinite(timeSec)) return false;

    width = Math.max(1, Math.floor(width));
    height = Math.max(1, Math.floor(height));

    if (!this.ensureInitialized(width, height)) {
      this.renderFallback(targetCtx, beat, width, height);
      return false;
    }

    this.resize(width, height);

    const dt =
      this.lastTimeSec === null
        ? 1 / 60
        : clamp(timeSec - this.lastTimeSec, 0, 0.1);
    this.lastTimeSec = timeSec;

    const plan = getEffectivePlan(beat);
    const changed = this.sfx.onBeatChange(beat, beatIndex);
    if (changed && plan.transition !== "cut") {
      this.wipeProgress = 1.0;
      this.wipeDirection = beatIndex % 2 === 0 ? 1 : -1;
    }
    this.wipeProgress = Math.max(0, this.wipeProgress - dt * 2.8);

    const duration = Math.max(0.5, Number(beat.d ?? beat.duration) || 3);
    const localTime = Math.max(0, timeSec - Number(beat.t || 0));
    const phase = clamp(localTime / duration, 0, 1);
    const actionState = this.getActionState(beat, localTime, duration);

    this.updateEnvironment(beat, timeSec);
    this.updatePropsForBeat(beat, timeSec);
    this.updateHorseAndHero(beat, actionState, phase, timeSec, dt);
    this.applyPoseToRig(this.hero, beat, actionState, timeSec, dt, 0);
    this.updateCast(beat, actionState, timeSec, dt);
    this.updateCamera(beat, cameraOffset, phase, timeSec, dt);

    const transition = String(plan.transition || "").toLowerCase();
    const fadeOpacity =
      transition === "fade" || transition === "dissolve"
        ? Math.min(smooth(0, 0.14, phase), 1 - smooth(0.86, 1, phase))
        : 1;

    this.renderer.setClearColor(0x000000, 0);
    this.renderer.render(this.scene, this.camera);

    targetCtx.save();
    targetCtx.clearRect(0, 0, width, height);
    targetCtx.globalAlpha = fadeOpacity;
    targetCtx.drawImage(this.renderer.domElement, 0, 0, width, height);

    // مسح جانبي نظيف بلون خلفية المشهد لمنع ظهور أي فجوة أو شريط أسود
    if (this.wipeProgress > 0.005) {
      const eased = 1 - Math.pow(1 - this.wipeProgress, 3);
      const wipeW = width * eased;
      const startX = this.wipeDirection > 0 ? width - wipeW : 0;
      targetCtx.fillStyle = this.wipeColor;
      targetCtx.fillRect(startX, 0, wipeW, height);
    }

    targetCtx.restore();

    this.lastBeatId = beat.id ?? beatIndex;
    return true;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;

    this.sfx.dispose();
    this.activePropObjects = [];
    this.propCache.clear();

    if (this.scene) {
      this.scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();

        if (obj.material) {
          const materials = Array.isArray(obj.material)
            ? obj.material
            : [obj.material];

          materials.forEach((mat) => {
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
    this.keyLight = null;
    this.fillLight = null;
    this.hero = null;
    this.horse = null;
    this.companions = [];
    this.environments = {};
    this.particles = [];
    this.initialized = false;
  }
}

export default ThreeStage;
