import * as THREE from "https://esm.sh/three@0.169.0";
import { RoomEnvironment } from "https://esm.sh/three@0.169.0/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "https://esm.sh/three@0.169.0/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "https://esm.sh/three@0.169.0/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "https://esm.sh/three@0.169.0/examples/jsm/postprocessing/UnrealBloomPass.js";
import { POSES } from "../data/poses.js";
import { getDressPalette, WARDROBE } from "../data/wardrobe.js";
import {
  PROPS_CATALOG,
  detectPropsFromText,
  hasProp
} from "../data/props.js";
import { normalizeArabicText } from "../narrative.js";
import { terrainHeightAt, computeSceneSpatialPlan } from "./spatial-map.js";
import { WorldPhysics3D } from "./world-physics.js";
import { VFXSystem3D } from "./vfx-system.js";
import { SoundEffectsFX } from "./sfx-engine.js";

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

// Pre-allocated math helpers (zero GC churn in render loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _colorA = new THREE.Color();

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const damp = (a, b, lambda, dt) =>
  THREE.MathUtils.damp(a, b, lambda, Math.max(0.001, dt));

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function detectSoftwareWebGL() {
  if (typeof document === "undefined") return false;
  try {
    const probeCanvas = document.createElement("canvas");
    const gl = probeCanvas.getContext("webgl2") || probeCanvas.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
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
      (typeof beat.camera === "string" ? beat.camera : "dolly_in"),
    cameraAngle: beat.cameraAngle || plan.cameraAngle || "eye_level",
    locationType: beat.locationType || plan.locationType || "desert",
    bg: beat.bg || plan.bg || "cream",
    transition: beat.tr || beat.transition || plan.transition || "cut",
    lightingMood: beat.lightingMood || plan.lightingMood || "golden_dawn",
    shake: Number(beat.shake ?? plan.shake ?? 0) || 0
  };
}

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
      cCtx.globalAlpha = 0.16;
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

  const whiteBodyMat = material(0xfaf5ef, 0.38, 0.04);
  const robeMat = material(palette.robe, 0.62, 0.08, fabricMaps);
  const trimMat = material(palette.trim, 0.35, 0.45);
  const clothMat = material(palette.cloak, 0.66, 0.06, fabricMaps);
  const metalMat = material(0x94a3b8, 0.25, 0.85);
  const leatherMat = material(palette.sash || COLORS.leather, 0.58, 0.12);
  const headwearMat = material(palette.headwear || 0xffffff, 0.45, 0.08, fabricMaps);
  const eyeMat = material(0x1e293b, 0.18, 0.05);
  const browMat = material(0x1e293b, 0.5, 0.05);

  const rig = {
    root,
    torso: group(root, [0, 1.18, 0]),
    head: null,
    hips: null,
    leftShoulder: null,
    rightShoulder: null,
    leftElbow: null,
    rightElbow: null,
    leftWrist: null,
    rightWrist: null,
    leftHip: null,
    rightHip: null,
    leftKnee: null,
    rightKnee: null,
    leftFoot: null,
    rightFoot: null,
    headgearGroup: null,
    shoulderMantle: null,
    cloak: null,
    leftBrow: null,
    rightBrow: null,
    leftIris: null,
    rightIris: null,
    leftEyelid: null,
    rightEyelid: null,
    mouth: null,
    contactShadow: null,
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
    expression: "neutral"
  };

  // Contact shadow disc grounded under actor feet
  const shadowMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 18),
    new THREE.MeshBasicMaterial({
      color: 0x050811,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(0, 0.015, 0);
  root.add(shadowMesh);
  rig.contactShadow = shadowMesh;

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
  // Eye sclera + irises + blinking eyelids
  const scleraMat = material(0xf8fafc, 0.25, 0.02);
  addSphere(rig.head, 0.029, [-0.072, 0.045, 0.166], scleraMat, [0.85, 0.9, 0.45]);
  addSphere(rig.head, 0.029, [0.072, 0.045, 0.166], scleraMat, [0.85, 0.9, 0.45]);
  rig.leftIris = addSphere(rig.head, 0.017, [-0.072, 0.045, 0.178], eyeMat, [0.8, 0.9, 0.55]);
  rig.rightIris = addSphere(rig.head, 0.017, [0.072, 0.045, 0.178], eyeMat, [0.8, 0.9, 0.55]);
  rig.leftEyelid = addBox(rig.head, [0.054, 0.016, 0.02], [-0.072, 0.068, 0.174], whiteBodyMat);
  rig.rightEyelid = addBox(rig.head, [0.054, 0.016, 0.02], [0.072, 0.068, 0.174], whiteBodyMat);
  addSphere(rig.head, 0.014, [0, -0.018, 0.187], whiteBodyMat, [0.8, 1.3, 0.8]);

  // Facial expression rig (eyebrows + mouth)
  rig.leftBrow = addBox(rig.head, [0.055, 0.014, 0.016], [-0.072, 0.088, 0.175], browMat);
  rig.rightBrow = addBox(rig.head, [0.055, 0.014, 0.016], [0.072, 0.088, 0.175], browMat);
  rig.mouth = addBox(rig.head, [0.06, 0.014, 0.015], [0, -0.072, 0.176], eyeMat);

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
      [side * 0.025, -0.29, 0.015],
      0.052,
      whiteBodyMat
    );
    const wrist = group(elbow, [side * 0.025, -0.30, 0.015]);
    addSphere(wrist, 0.05, [0, 0, 0], trimMat);
    // Articulated hand palm + thumb + finger mitt
    addBox(wrist, [0.058, 0.078, 0.044], [0, -0.045, 0], whiteBodyMat);
    addBox(wrist, [0.024, 0.045, 0.024], [-side * 0.034, -0.025, 0.014], whiteBodyMat, [0, 0, side * 0.35]);
    addBox(wrist, [0.048, 0.045, 0.032], [0, -0.088, 0.006], whiteBodyMat);
    return { elbow, wrist };
  }

  const leftArm = makeArm(rig.leftShoulder, -1);
  const rightArm = makeArm(rig.rightShoulder, 1);
  rig.leftElbow = leftArm.elbow;
  rig.rightElbow = rightArm.elbow;
  rig.leftWrist = leftArm.wrist;
  rig.rightWrist = rightArm.wrist;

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
  rig.propAnchors.right_hand = group(rig.rightWrist, [0, -0.055, 0.02]);
  rig.propAnchors.left_hand = group(rig.leftWrist, [0, -0.055, 0.02]);
  rig.propAnchors.back = group(torso, [0, 0.1, -0.34]);

  rig.metalMat = metalMat;
  root.userData.rig = rig;
  return rig;
}

function applyFacialExpression(rig, expression = "neutral", gazeTarget = "horizon", timeSec = 0) {
  if (!rig?.leftBrow || !rig?.rightBrow || !rig?.mouth) return;
  let lBrowRot = 0;
  let rBrowRot = 0;
  let browY = 0.088;
  let mouthScaleX = 1.0;
  let mouthScaleY = 1.0;
  let lidScaleY = 0.7;

  switch (expression) {
    case "fear":
    case "surprise":
      browY = 0.106;
      lBrowRot = 0.22;
      rBrowRot = -0.22;
      mouthScaleX = 0.72;
      mouthScaleY = 2.4;
      lidScaleY = 0.35;
      break;
    case "angry":
    case "determined":
      browY = 0.078;
      lBrowRot = -0.28;
      rBrowRot = 0.28;
      mouthScaleX = 1.1;
      mouthScaleY = 0.85;
      lidScaleY = 1.15;
      break;
    case "sad":
      browY = 0.082;
      lBrowRot = 0.24;
      rBrowRot = -0.24;
      mouthScaleX = 0.85;
      mouthScaleY = 0.8;
      lidScaleY = 1.25;
      break;
    case "joy":
      browY = 0.095;
      mouthScaleX = 1.38;
      mouthScaleY = 1.45;
      lidScaleY = 0.75;
      break;
    case "thoughtful":
      browY = 0.092;
      lBrowRot = -0.1;
      rBrowRot = 0.14;
      mouthScaleX = 0.75;
      lidScaleY = 0.95;
      break;
    default:
      break;
  }

  // Deterministic eye blink ~every 4.3s
  const blinkPhase = (timeSec * 1.45) % 6.2;
  const isBlinking = blinkPhase > 6.02;
  const finalLidScale = isBlinking ? 2.8 : lidScaleY;

  if (rig.leftEyelid && rig.rightEyelid) {
    rig.leftEyelid.scale.y = finalLidScale;
    rig.rightEyelid.scale.y = finalLidScale;
    rig.leftEyelid.position.y = isBlinking ? 0.048 : 0.068;
    rig.rightEyelid.position.y = isBlinking ? 0.048 : 0.068;
  }

  // Eye iris gaze tracking
  if (rig.leftIris && rig.rightIris) {
    let gx = 0;
    let gy = 0;
    if (gazeTarget === "companion") gx = 0.012;
    else if (gazeTarget === "up") gy = 0.01;
    else if (gazeTarget === "down" || gazeTarget === "prop") gy = -0.01;
    else if (gazeTarget === "threat") gx = -0.011;
    rig.leftIris.position.set(-0.072 + gx, 0.045 + gy, 0.178);
    rig.rightIris.position.set(0.072 + gx, 0.045 + gy, 0.178);
  }

  rig.leftBrow.position.y = browY;
  rig.rightBrow.position.y = browY;
  rig.leftBrow.rotation.z = lBrowRot;
  rig.rightBrow.rotation.z = rBrowRot;
  rig.mouth.scale.set(mouthScaleX, mouthScaleY, 1);
}

function buildProp3D(propId) {
  const meta = PROPS_CATALOG[propId] || {
    id: propId || "generic",
    color: 0xee7b30,
    category: "prop"
  };
  const g = new THREE.Group();
  g.name = `prop_${meta.id}`;
  const mainMat = material(meta.color || 0xee7b30, 0.38, 0.35);
  const accentMat = material(0xf8fafc, 0.28, 0.65);
  const woodMat = material(0x6d4c3d, 0.78, 0.06);
  const goldMat = material(0xeab308, 0.22, 0.88);

  if (meta.id === "sword" || meta.id === "dagger") {
    const len = meta.id === "dagger" ? 0.32 : 0.72;
    addBox(g, [0.046, len, 0.022], [0, len * 0.5, 0], accentMat);
    addBox(g, [0.2, 0.045, 0.055], [0, 0.02, 0], goldMat);
    addCylinder(g, 0.034, 0.034, 0.13, [0, -0.07, 0], woodMat, 10);
    addSphere(g, 0.042, [0, -0.145, 0], goldMat);
  } else if (meta.id === "shield") {
    addCylinder(g, 0.3, 0.3, 0.048, [0, 0, 0], mainMat, 24).rotation.x = Math.PI / 2;
    mesh(new THREE.TorusGeometry(0.285, 0.022, 8, 24), goldMat, g, [0, 0, 0.015]);
    addSphere(g, 0.07, [0, 0, 0.032], goldMat, [1, 1, 0.65]);
  } else if (meta.id === "flag") {
    addCylinder(g, 0.016, 0.016, 1.2, [0, 0.55, 0], woodMat, 10);
    addSphere(g, 0.036, [0, 1.16, 0], goldMat);
    addBox(g, [0.5, 0.3, 0.022], [0.26, 0.96, 0], mainMat);
  } else if (meta.id === "spear") {
    addCylinder(g, 0.016, 0.016, 1.5, [0, 0.45, 0], woodMat, 10);
    addCylinder(g, 0.004, 0.05, 0.24, [0, 1.28, 0], accentMat, 8);
  } else if (meta.id === "bow") {
    const arc = mesh(new THREE.TorusGeometry(0.3, 0.019, 8, 22, Math.PI), woodMat, g, [0, 0.1, 0]);
    arc.rotation.z = -Math.PI / 2;
    addBox(g, [0.01, 0.58, 0.01], [0.02, 0.1, 0], accentMat);
  } else if (meta.id === "crown") {
    addCylinder(g, 0.22, 0.19, 0.13, [0, 0.1, 0], goldMat, 16);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      addSphere(g, 0.028, [Math.cos(ang) * 0.19, 0.19, Math.sin(ang) * 0.19], mainMat);
    }
  } else if (meta.id === "helmet" || meta.id === "hat") {
    addSphere(g, 0.215, [0, 0.04, 0], mainMat, [1.02, 0.66, 1.02]);
    if (meta.id === "hat") {
      addCylinder(g, 0.35, 0.35, 0.026, [0, -0.02, 0], mainMat, 24);
    }
  } else if (["scroll", "paper", "envelope", "map", "book"].includes(meta.id)) {
    addBox(g, [0.34, 0.24, 0.028], [0, 0.1, 0], mainMat);
    addCylinder(g, 0.022, 0.022, 0.25, [-0.17, 0.1, 0.01], woodMat, 8);
    addCylinder(g, 0.022, 0.022, 0.25, [0.17, 0.1, 0.01], woodMat, 8);
  } else if (["clock", "hourglass", "compass", "coin"].includes(meta.id)) {
    const disc = addCylinder(g, 0.19, 0.19, 0.045, [0, 0.12, 0], goldMat, 24);
    disc.rotation.x = Math.PI / 2;
    addBox(g, [0.022, 0.12, 0.055], [0, 0.15, 0.01], accentMat);
  } else if (["lantern", "lamp", "torch", "crystal", "sun", "star"].includes(meta.id)) {
    const glowMat = new THREE.MeshStandardMaterial({
      color: meta.color || 0xfbbf24,
      emissive: meta.color || 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.25
    });
    addSphere(g, 0.14, [0, 0.15, 0], glowMat, [1, 1, 1]);
    addCylinder(g, 0.055, 0.085, 0.065, [0, 0.02, 0], woodMat, 12);
    addCylinder(g, 0.02, 0.02, 0.08, [0, 0.31, 0], accentMat, 8);
  } else if (meta.id === "throne") {
    addBox(g, [0.95, 0.55, 0.75], [0, 0.275, 0], woodMat);
    addBox(g, [0.95, 1.35, 0.16], [0, 0.95, -0.32], goldMat);
    addBox(g, [0.14, 0.45, 0.72], [-0.42, 0.65, 0], goldMat);
    addBox(g, [0.14, 0.45, 0.72], [0.42, 0.65, 0], goldMat);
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
  const coat = material(0xf5efe6, 0.42, 0.05, coatMaps);
  const darkCoat = material(0xcbd5e1, 0.55, 0.05);
  const maneMat = material(0x475569, 0.7, 0.05);
  const leather = material(COLORS.leather, 0.65, 0.12);
  const metal = material(COLORS.gold, 0.35, 0.65);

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
    addSphere(neck, 0.065, [i % 2 ? 0.035 : -0.035, 0.12 + i * 0.075, -0.12], maneMat, [0.65, 1.3, 0.6]);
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
  const gold = material(COLORS.gold, 0.28, 0.78);
  const blue = material(0x253b56, 0.52, 0.22);
  const warm = new THREE.MeshStandardMaterial({
    color: 0xf3b85c,
    emissive: 0xe68a2e,
    emissiveIntensity: 0.75,
    roughness: 0.3
  });
  const ground = material(0x9e7d56, 0.88, 0.04, sandMaps);

  if (name === "tent_interior") {
    addBox(root, [8, 0.15, 8], [0, -0.08, 0], ground);
    addBox(root, [8, 3.6, 0.16], [0, 1.65, -3.2], cloth);
    addBox(root, [0.16, 3.6, 6.4], [-3.9, 1.65, 0], cloth);
    addBox(root, [0.16, 3.6, 6.4], [3.9, 1.65, 0], cloth);
    const roof = mesh(new THREE.ConeGeometry(5.1, 2.2, 4), cloth, root, [0, 3.5, 0]);
    roof.rotation.y = Math.PI / 4;
    addCylinder(root, 0.075, 0.075, 4.8, [0, 2.2, 0], gold, 12);
    addBox(root, [3.2, 0.06, 2.4], [0, 0.02, 0.5], material(0x744d3b, 0.85, 0.05, clothMaps));
    addBox(root, [2.6, 0.03, 1.8], [0, 0.05, 0.5], blue);
    addSphere(root, 0.13, [0.85, 0.55, 0.5], warm);
  } else if (name === "camp_exterior") {
    addBox(root, [80, 0.1, 80], [0, -0.18, 0], sand);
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
      const tent = mesh(new THREE.ConeGeometry(2.1, 2.6, 4), cloth, root, [x, 1.2, -7 - (i % 2) * 2]);
      tent.rotation.y = Math.PI / 4;
      addCylinder(root, 0.03, 0.03, 2.8, [x, 1.3, -7 - (i % 2) * 2], gold, 8);
    }
  } else if (name === "battlefield") {
    addBox(root, [100, 0.12, 100], [0, -0.18, 0], sand);
    const barricade = group(root, [0.1, 0, -2.8]);
    barricade.name = "battle_barricade_c";
    addBox(barricade, [2.1, 1.05, 0.52], [0, 0.52, 0], stone);
    addBox(barricade, [2.2, 0.2, 0.6], [0, 1.08, 0], darkStone);
    for (let i = 0; i < 20; i++) {
      const x = (hash(i + 30) - 0.5) * 30;
      const z = -4 - hash(i + 60) * 22;
      const rock = addSphere(root, 0.4 + hash(i + 10) * 0.6, [x, 0, z], stone);
      rock.scale.set(1.4, 0.55, 0.8);
    }
    for (let i = 0; i < 5; i++) {
      addCylinder(root, 0.035, 0.035, 3.2, [-11 + i * 5.5, 1.6, -12 - (i % 2) * 3], darkStone, 8);
      const flag = addBox(
        root,
        [0.95, 0.6, 0.035],
        [-10.5 + i * 5.5, 2.65, -12 - (i % 2) * 3],
        i % 2 ? cloth : blue
      );
      flag.userData.flag = true;
      flag.userData.seed = i;
    }
  } else if (name === "mosque") {
    addBox(root, [13, 4.2, 10], [0, 1.9, -6], stone);
    addBox(root, [13.4, 0.3, 10.4], [0, 4.1, -6], gold);
    mesh(
      new THREE.SphereGeometry(3.1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      material(0x3f787e, 0.42, 0.18),
      root,
      [0, 4.25, -6]
    );
    addCylinder(root, 0.5, 0.72, 7, [-7, 3.5, -6], stone);
    mesh(new THREE.ConeGeometry(0.6, 1.4, 12), gold, root, [-7, 7.7, -6]);
    for (let i = -2; i <= 2; i++) {
      addBox(root, [0.8, 1.8, 0.1], [i * 2.2, 1.5, -0.9], blue);
    }
  } else if (name === "city") {
    addBox(root, [90, 0.1, 90], [0, -0.15, 0], sand);
    const wallSeg = group(root, [0, 0, -6.2]);
    wallSeg.name = "city_wall_seg";
    addBox(wallSeg, [3.2, 2.2, 0.75], [0, 1.1, 0], stone);
    addBox(wallSeg, [3.4, 0.25, 0.85], [0, 2.25, 0], darkStone);
    for (let i = 0; i < 14; i++) {
      const x = (hash(i + 90) - 0.5) * 28;
      const z = -7 - hash(i + 100) * 24;
      const h = 2.5 + hash(i + 110) * 4.5;
      const w = 1.5 + hash(i + 120) * 2;
      const house = addBox(root, [w, h, w], [x, h / 2, z], stone);
      house.rotation.y = hash(i + 130) * 0.15;
      addBox(root, [w + 0.15, 0.18, w + 0.15], [x, h + 0.05, z], darkStone);
    }
  } else if (name === "valley") {
    addBox(root, [100, 0.12, 100], [0, -0.16, 0], sand);
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -5 - i * 3.2;
      const h = 4.5 + hash(i + 20) * 4.0;
      addBox(root, [5.5, h, 4.5], [side * (5.5 + hash(i) * 2.5), h / 2 - 0.2, z], stone, [0, hash(i) * 0.3, 0]);
    }
    for (let i = 0; i < 10; i++) {
      addSphere(root, 0.6 + hash(i + 4) * 0.6, [(hash(i + 7) - 0.5) * 14, 0.15, -3 - hash(i + 9) * 18], darkStone, [1.3, 0.7, 1.1]);
    }
  } else if (name === "mountain_pass") {
    addBox(root, [90, 0.12, 90], [0, -0.16, 0], darkStone);
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = -2 - Math.floor(i / 2) * 3.4;
      addBox(root, [4.2, 6.5, 3.8], [side * 4.1, 3.1, z], stone, [0, side * 0.12, 0]);
    }
    // Fallen boulders / destructible pass blockade
    const blockade = group(root, [0, 0, 0]);
    blockade.name = "pass_blockade";
    for (let i = 0; i < 6; i++) {
      addSphere(blockade, 0.65 + hash(i) * 0.45, [(hash(i + 3) - 0.5) * 4.5, 0.35, -6.5 - hash(i + 8) * 1.8], stone, [1.2, 0.9, 1.1]);
    }
  } else if (name === "hidden_city") {
    addBox(root, [90, 0.12, 90], [0, -0.15, 0], stone);
    // Grand ancient columns flanking the hall
    for (let i = -3; i <= 3; i += 2) {
      if (i === 0) continue;
      addCylinder(root, 0.42, 0.48, 5.2, [i * 2.1, 2.5, -5.5], stone, 16);
      addCylinder(root, 0.56, 0.44, 0.4, [i * 2.1, 5.2, -5.5], gold, 16);
    }
    // Grand arched portal frame
    addBox(root, [1.2, 5.4, 1.1], [-2.1, 2.6, -7.2], stone);
    addBox(root, [1.2, 5.4, 1.1], [2.1, 2.6, -7.2], stone);
    addBox(root, [5.6, 1.0, 1.3], [0, 5.4, -7.2], gold);
    // Animated double stone gate doors
    const leftDoor = addBox(root, [1.5, 4.7, 0.28], [-0.78, 2.35, -7.1], darkStone);
    const rightDoor = addBox(root, [1.5, 4.7, 0.28], [0.78, 2.35, -7.1], darkStone);
    leftDoor.name = "hidden_gate_left";
    rightDoor.name = "hidden_gate_right";
    // Golden inner glow behind gate
    addBox(root, [2.8, 4.4, 0.2], [0, 2.3, -8.2], warm);
  } else if (name === "throne_hall") {
    addBox(root, [30, 0.14, 30], [0, -0.12, -4], darkStone);
    addBox(root, [3.2, 0.04, 12], [0, -0.02, -3], cloth);
    addBox(root, [4.6, 0.45, 3.6], [0, 0.16, -6.5], stone);
    // Throne
    addBox(root, [1.2, 0.7, 0.9], [0, 0.72, -6.8], stone);
    addBox(root, [1.2, 1.8, 0.2], [0, 1.6, -7.2], gold);
    // Columns
    for (const x of [-4.2, 4.2]) {
      for (const z of [-2, -5.5, -9]) {
        addCylinder(root, 0.4, 0.45, 6, [x, 2.9, z], stone, 16);
        addCylinder(root, 0.52, 0.42, 0.35, [x, 5.9, z], gold, 16);
      }
    }
  } else {
    // Desert default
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
  "city",
  "valley",
  "mountain_pass",
  "hidden_city",
  "throne_hall"
];

export class ThreeStage {
  constructor(options = {}) {
    this.options = options;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.keyLight = null;
    this.fillLight = null;
    this.hemiLight = null;
    this.rimLight = null;
    this.torchLight = null;
    this.envRT = null;
    this.initialized = false;
    this.disposed = false;
    this.isSoftwareGl = false;

    this.hero = null;
    this.secondaryActor = null;
    this.companions = [];
    this.horse = null;
    this.environments = {};
    this.particles = [];
    this.propCache = new Map();
    this.activePropObjects = [];
    this.worldPhysics = new WorldPhysics3D();
    this.vfxSystem = null;
    this.composer = null;
    this.bloomPass = null;
    this.quality = ["low", "medium", "high"].includes(options.quality) ? options.quality : "medium";
    this.liveFrameState = {
      spatialPlan: null,
      physicsState: null,
      actors: [],
      progress: 0
    };
    this.sfx = new SoundEffectsFX();
    this.sfx.setEnabled(options.soundEnabled !== false);

    this.lastTimeSec = null;
    this.lastBeatId = null;
    this.lastWidth = 0;
    this.lastHeight = 0;
    this.activeEnvironment = "desert";
    this.wipeProgress = 0;
    this.wipeDirection = 1;
    this.wipeColor = "#f6ebd6";
    this.cameraLookTarget = new THREE.Vector3(0, 1.2, 0);
  }

  setSoundEnabled(enabled) {
    this.sfx.setEnabled(enabled);
  }

  setQuality(level = "medium") {
    const next = ["low", "medium", "high"].includes(level) ? level : "medium";
    this.quality = next;
    if (this.vfxSystem) {
      this.vfxSystem.setQuality(next);
    }
    if (this.renderer) {
      const targetRatio =
        this.isSoftwareGl || next === "low"
          ? 1
          : next === "medium"
          ? Math.min(window.devicePixelRatio || 1, 1.25)
          : Math.min(window.devicePixelRatio || 1, 1.75);
      this.renderer.setPixelRatio(targetRatio);
      this.renderer.shadowMap.enabled = !this.isSoftwareGl && next !== "low";
      if (this.keyLight) {
        this.keyLight.castShadow = !this.isSoftwareGl && next !== "low";
      }
      if (this.bloomPass) {
        this.bloomPass.enabled = !this.isSoftwareGl && next === "high";
      }
      if (this.composer && this.lastWidth > 0 && this.lastHeight > 0) {
        this.composer.setSize(this.lastWidth, this.lastHeight);
      }
    }
  }

  getLiveFrameState() {
    return this.liveFrameState;
  }

  ensureInitialized(width, height) {
    if (this.initialized) return true;
    if (this.disposed) return false;

    try {
      this.isSoftwareGl = detectSoftwareWebGL();
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(COLORS.cream);
      this.scene.fog = new THREE.Fog(COLORS.cream, 18, 58);

      this.camera = new THREE.PerspectiveCamera(
        38,
        Math.max(1, width) / Math.max(1, height),
        0.1,
        180
      );
      this.camera.position.set(0, 3.0, 10.5);
      this.camera.lookAt(0, 1.2, 0);

      this.renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !this.isSoftwareGl,
        powerPreference: "high-performance",
        preserveDrawingBuffer: true
      });

      this.renderer.setPixelRatio(
        this.isSoftwareGl
          ? 1
          : Math.min(window.devicePixelRatio || 1, this.options.maxPixelRatio || 1.75)
      );
      this.renderer.setSize(Math.max(1, width), Math.max(1, height), false);
      this.renderer.shadowMap.enabled = !this.isSoftwareGl;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.12;

      // Studio environment reflections (Three.js skill)
      const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      this.envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      this.scene.environment = this.envRT.texture;
      pmremGenerator.dispose();

      // 3-point lighting + warm/cool contrast
      this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3b2f24, 1.65);
      this.scene.add(this.hemiLight);

      const key = new THREE.DirectionalLight(0xffe0b5, 3.0);
      key.position.set(-5, 9, 7);
      key.castShadow = !this.isSoftwareGl;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.camera.left = -14;
      key.shadow.camera.right = 14;
      key.shadow.camera.top = 14;
      key.shadow.camera.bottom = -14;
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.02;
      this.scene.add(key);
      this.keyLight = key;

      const fill = new THREE.DirectionalLight(0x9bb7dc, 1.05);
      fill.position.set(6, 4, -7);
      this.scene.add(fill);
      this.fillLight = fill;

      const rim = new THREE.DirectionalLight(0xffbd72, 1.25);
      rim.position.set(0, 5, -9);
      this.scene.add(rim);
      this.rimLight = rim;

      this.torchLight = new THREE.PointLight(0xff9f43, 0, 14, 1.6);
      this.torchLight.position.set(0, 2.6, 1.2);
      this.scene.add(this.torchLight);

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
        [0, -0.14, -10]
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
        dress: "arab_bedouin_male",
        role: "hero"
      });
      this.hero.root.position.set(0, 0, 0);
      this.scene.add(this.hero.root);

      this.secondaryActor = createCharacter3D({
        name: "secondary",
        dress: "ancient_sage_male",
        role: "mentor"
      });
      this.secondaryActor.root.position.set(1.65, 0, -0.35);
      this.secondaryActor.root.visible = false;
      this.scene.add(this.secondaryActor.root);

      const companionDresses = ["armor", "thobe", "armor"];
      for (let i = 0; i < 3; i++) {
        const c = createCharacter3D({
          name: `companion_${i}`,
          dress: companionDresses[i],
          role: "soldier"
        });
        c.root.scale.setScalar(0.9 + i * 0.03);
        c.root.position.set((i - 1) * 1.3, 0, -1.6 - (i % 2) * 0.4);
        c.root.visible = false;
        this.scene.add(c.root);
        this.companions.push(c);
      }

      this.horse = createHorse3D();
      this.horse.root.position.set(1.6, 0, -0.8);
      this.horse.root.visible = false;
      this.scene.add(this.horse.root);

      this.vfxSystem = new VFXSystem3D(this.scene);
      this.vfxSystem.setQuality(this.quality);

      // Optional GPU-only EffectComposer + subtle UnrealBloomPass for high quality
      if (!this.isSoftwareGl) {
        try {
          this.composer = new EffectComposer(this.renderer);
          this.composer.addPass(new RenderPass(this.scene, this.camera));
          this.bloomPass = new UnrealBloomPass(
            new THREE.Vector2(Math.max(1, width), Math.max(1, height)),
            0.22,
            0.45,
            0.88
          );
          this.bloomPass.enabled = this.quality === "high";
          this.composer.addPass(this.bloomPass);
        } catch {
          this.composer = null;
          this.bloomPass = null;
        }
      }

      this.createParticles();
      this.initialized = true;
      this.lastWidth = width;
      this.lastHeight = height;
      this.setQuality(this.quality);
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
      opacity: 0.46
    });

    for (let i = 0; i < 42; i++) {
      const p = mesh(
        new THREE.SphereGeometry(0.02 + hash(i) * 0.025, 6, 5),
        mat,
        this.scene
      );
      p.castShadow = false;
      p.receiveShadow = false;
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
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.lastWidth = width;
    this.lastHeight = height;
  }

  detectEnvironmentType(beat = {}) {
    if (beat.locationType && ENVIRONMENTS.includes(beat.locationType)) {
      return beat.locationType;
    }
    const plan = getEffectivePlan(beat);
    if (ENVIRONMENTS.includes(plan.locationType)) return plan.locationType;
    if (beat.interiorMode) return "tent_interior";

    const text = normalizeArabicText(
      [beat.text, beat.sentence, beat.description, beat.storyAct].filter(Boolean).join(" ")
    );
    if (/خيم|داخل خيم/.test(text)) return "tent_interior";
    if (/عرش|تاج/.test(text)) return "throne_hall";
    if (/مدينه مخفيه|تحت الرمال|قاعه/.test(text)) return "hidden_city";
    if (/ممر|جبل/.test(text)) return "mountain_pass";
    if (/وادي/.test(text)) return "valley";
    if (/معرك|قتال/.test(text)) return "battlefield";
    if (/معسكر|جنود/.test(text)) return "camp_exterior";
    if (/مسجد/.test(text)) return "mosque";
    if (/مدين|شارع/.test(text)) return "city";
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
      const isRoyalOrMilitary = /bisht|armor|knight|centurion|king|queen/.test(dressKey);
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
        propObj.position.set(0, 0, 0);
        this.hero.propAnchors.head.add(propObj);
      } else if (meta.attach === "left_hand" && this.hero?.propAnchors?.left_hand) {
        propObj.position.set(0, 0, 0);
        this.hero.propAnchors.left_hand.add(propObj);
      } else if (meta.attach === "back" && this.hero?.propAnchors?.back) {
        propObj.position.set(0, 0, 0);
        this.hero.propAnchors.back.add(propObj);
      } else if (meta.attach === "floating") {
        propObj.position.set(1.25, 2.25 + Math.sin(timeSec * 2.2) * 0.12, -1.1);
        this.scene.add(propObj);
      } else if (meta.attach === "ground") {
        propObj.position.set(0.95, 0.02, -0.5);
        this.scene.add(propObj);
      } else if (this.hero?.propAnchors?.right_hand) {
        propObj.position.set(0, 0, 0);
        this.hero.propAnchors.right_hand.add(propObj);
      }

      this.activePropObjects.push(propObj);
    }
  }

  updateEnvironment(beat, timeSec, phase, spatialPlan = null, physicsState = null) {
    const type = this.detectEnvironmentType(beat);
    this.activeEnvironment = type;
    const plan = getEffectivePlan(beat);

    for (const [name, env] of Object.entries(this.environments)) {
      env.visible = name === type;
    }

    // Persistent destructible obstacle visibility across scenes
    const destroyedList = Array.isArray(spatialPlan?.destroyedObstacles)
      ? spatialPlan.destroyedObstacles
      : Array.isArray(beat.destroyedObstacles)
      ? beat.destroyedObstacles
      : [];
    const activeEnv = this.environments[type];
    if (activeEnv) {
      for (const obsId of ["pass_blockade", "battle_barricade_c", "city_wall_seg"]) {
        const obj = activeEnv.getObjectByName(obsId);
        if (obj) {
          const isDestroyed = destroyedList.includes(obsId);
          // Hide/collapse after blastTriggerOffset if triggered in current scene, or right away if destroyed previously
          const blastReady = !physicsState?.blastTriggered && destroyedList.includes(obsId)
            ? phase > 0.25
            : Boolean(physicsState?.blastTriggered);
          obj.visible = !(isDestroyed && blastReady);
        }
      }
    }

    // Animate hidden city gate opening if gateOpen is true
    if (type === "hidden_city" && this.environments.hidden_city) {
      const leftDoor = this.environments.hidden_city.getObjectByName("hidden_gate_left");
      const rightDoor = this.environments.hidden_city.getObjectByName("hidden_gate_right");
      const openFactor = beat.gateOpen ? smooth(0.15, 0.85, phase) : 0;
      if (leftDoor) leftDoor.position.x = -0.78 - openFactor * 1.15;
      if (rightDoor) rightDoor.position.x = 0.78 + openFactor * 1.15;
    }

    const timeOfDay = beat.timeOfDay || (/ليل|ظلام|ليلاً/.test(beat.text || "") ? "night" : "day");
    const night = timeOfDay === "night";
    const dawn = timeOfDay === "dawn";
    const dusk = timeOfDay === "dusk";

    const bgHex = night
      ? COLORS.night
      : dawn
      ? COLORS.peach
      : dusk
      ? 0xd69f7e
      : COLORS[plan.bg] ??
        (type === "tent_interior"
          ? COLORS.peach
          : type === "desert" || type === "camp_exterior" || type === "valley"
          ? COLORS.sand
          : COLORS.cream);

    this.wipeColor = `#${bgHex.toString(16).padStart(6, "0")}`;
    _colorA.setHex(bgHex);
    this.scene.background.lerp(_colorA, 0.35);
    this.scene.fog.color.copy(this.scene.background);
    this.scene.fog.near = night ? 8 : 16;
    this.scene.fog.far = night ? 40 : 58;

    const mood = plan.lightingMood;
    if (this.keyLight) {
      if (mood === "low_key" || night) {
        this.keyLight.intensity = 1.45;
        this.keyLight.color.setHex(0x93c5fd);
      } else if (mood === "golden_dawn" || dawn) {
        this.keyLight.intensity = 2.85;
        this.keyLight.color.setHex(0xffcb80);
      } else if (mood === "dramatic_contrast") {
        this.keyLight.intensity = 3.35;
        this.keyLight.color.setHex(0xffe0b5);
      } else {
        this.keyLight.intensity = 3.0;
        this.keyLight.color.setHex(0xffe7c4);
      }
    }

    if (this.fillLight) {
      this.fillLight.intensity = night || mood === "low_key" ? 0.75 : 1.15;
    }

    if (this.torchLight) {
      const blastFlash =
        physicsState?.blastTriggered && physicsState.blastTime < 0.75
          ? (1 - physicsState.blastTime / 0.75) * 6.5
          : 0;
      const torchActive = night || type === "tent_interior" || type === "hidden_city" || type === "throne_hall";
      this.torchLight.intensity = (torchActive ? 3.2 + Math.sin(timeSec * 9.5) * 0.45 : 0) + blastFlash;
    }

    const vfxList = Array.isArray(beat.vfx) ? beat.vfx : [];
    const showParticles =
      night ||
      type === "tent_interior" ||
      type === "battlefield" ||
      type === "mountain_pass" ||
      type === "desert" ||
      vfxList.length > 0;

    for (const p of this.particles) {
      const seed = p.userData.seed;
      const t = timeSec * (0.25 + hash(seed + 8) * 0.32);
      p.position.set(
        (hash(seed) - 0.5) * 15 + Math.sin(t + seed) * 0.35,
        0.4 + hash(seed + 1) * 4.2 + Math.sin(t * 1.5 + seed) * 0.28,
        -1.5 - hash(seed + 2) * 16
      );
      p.visible = showParticles;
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

  _sampleWaypoints(waypoints = [], progress = 0) {
    if (!Array.isArray(waypoints) || !waypoints.length) return null;
    if (waypoints.length === 1) return waypoints[0];
    if (waypoints.length === 2 || progress <= 0.5) {
      const t = waypoints.length === 2 ? progress : clamp(progress * 2, 0, 1);
      const a = waypoints[0];
      const b = waypoints[1];
      return {
        x: a.x + (b.x - a.x) * t,
        z: a.z + (b.z - a.z) * t
      };
    }
    const t = clamp((progress - 0.5) * 2, 0, 1);
    const a = waypoints[1];
    const b = waypoints[2];
    return {
      x: a.x + (b.x - a.x) * t,
      z: a.z + (b.z - a.z) * t
    };
  }

  updateHorseAndHero(beat, actionState, shotProgress, timeSec, dt, spatialPlan = null, physicsState = null) {
    const { action, stepPhase } = actionState;
    const mounted =
      Boolean(beat.hasHorse) ||
      /mount|mount_horse|mounted|gallop|horse_charge|ride|امتط|يمتط|صهوه/.test(action);
    const horseActive =
      mounted || /horse|حصان|خيل|جواد/.test(String(beat.text || ""));

    this.horse.root.visible = horseActive;

    const heroTrack =
      spatialPlan?.actorTracks?.find((a) => a.characterId === "hero" || a.role === "protagonist") ||
      spatialPlan?.actorTracks?.[0] ||
      null;
    const sampled = heroTrack ? this._sampleWaypoints(heroTrack.waypoints, shotProgress) : null;

    let blockX = 0;
    if (beat.blocking === "left") blockX = -0.95;
    else if (beat.blocking === "right") blockX = 0.95;

    if (!horseActive) {
      let targetX = sampled ? sampled.x : blockX + Math.sin(timeSec * 1.1) * 0.08;
      let targetZ = sampled ? sampled.z : 0;

      if (!sampled) {
        if (action === "exit_tent" || action === "walk" || beat.pose === "active_walk") {
          targetX = blockX + (shotProgress - 0.5) * 1.35;
        } else if (action === "gallop" || action === "war_charge" || beat.pose === "run_sprint") {
          targetX = blockX + (shotProgress - 0.35) * 2.3;
          targetZ = shotProgress * 0.45;
        }
      }

      // Blast shockwave knockback
      if (physicsState?.blastTriggered && physicsState.blastCenter) {
        const dx = targetX - physicsState.blastCenter.x;
        const dz = targetZ - physicsState.blastCenter.z;
        const dist = Math.hypot(dx, dz) || 1;
        if (dist < 4.8) {
          const impulse = smooth(0, 0.35, physicsState.blastTime) * (1 - dist / 4.8) * 0.85;
          targetX += (dx / dist) * impulse;
          targetZ += (dz / dist) * impulse;
        }
      }

      this.hero.root.position.x = damp(this.hero.root.position.x, targetX, 12, dt);
      this.hero.root.position.z = damp(this.hero.root.position.z, targetZ, 12, dt);

      if (beat.pose !== "fall_impact") {
        this.hero.root.rotation.x = damp(this.hero.root.rotation.x, 0, 10, dt);
        this.hero.root.rotation.z = damp(this.hero.root.rotation.z, 0, 10, dt);
      }

      let faceYaw = 0;
      if (beat.gazeTarget === "companion") {
        faceYaw = targetX <= 0 ? 0.62 : -0.62;
      } else if (beat.gazeTarget === "prop") {
        faceYaw = 0.25;
      } else if (heroTrack?.waypoints?.length >= 3) {
        const dx = heroTrack.waypoints[2].x - heroTrack.waypoints[0].x;
        const dz = heroTrack.waypoints[2].z - heroTrack.waypoints[0].z;
        if (Math.hypot(dx, dz) > 0.35) {
          faceYaw = clamp(Math.atan2(dx, Math.max(0.25, Math.abs(dz))), -1.1, 1.1);
        }
      }
      this.hero.root.rotation.y = damp(this.hero.root.rotation.y, faceYaw, 10, dt);
      return;
    }

    const isCharging = /gallop|charge|war_charge|horse_charge|ينطلق/.test(action) || beat.pose === "war_charge";
    const gait = isCharging ? 2.2 : 1.15;
    const cycle = timeSec * gait * 7.5;
    const bounce = Math.abs(Math.sin(cycle)) * (isCharging ? 0.18 : 0.055);
    const chargeX = sampled ? sampled.x : isCharging ? (shotProgress - 0.35) * 1.8 : 0.85;
    const chargeZ = sampled ? sampled.z : -0.35;

    this.horse.root.position.set(chargeX, bounce + terrainHeightAt(chargeX, chargeZ, this.activeEnvironment), chargeZ);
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
      const mountFactor = action === "mount" ? smooth(0.1, 0.85, stepPhase) : 1;
      const groundH = terrainHeightAt(chargeX, chargeZ, this.activeEnvironment);
      this.hero.root.position.set(
        chargeX - 1.25 * mountFactor,
        groundH + 1.1 * mountFactor + bounce,
        chargeZ + 0.2 * mountFactor
      );
      this.hero.root.rotation.x = -0.12 * mountFactor;
      this.hero.leftHip.rotation.x = -0.35 * mountFactor;
      this.hero.rightHip.rotation.x = -0.35 * mountFactor;
      this.hero.leftKnee.rotation.x = 0.85 * mountFactor;
      this.hero.rightKnee.rotation.x = 0.85 * mountFactor;
    }
  }

  applyPoseToRig(rig, beat, actionState, timeSec, dt, index = 0, shotProgress = 0.5, groundY = 0) {
    if (!rig) return;
    this.applyDressToRig(rig, beat.dress || "arab_classical_male");
    applyFacialExpression(rig, beat.facialExpression || "neutral", beat.gazeTarget || "horizon", timeSec);

    const plan = getEffectivePlan(beat);
    const poseKey = beat.pose || plan.pose || "active_walk";
    const poseSpec = POSES[poseKey] || POSES.active_walk;
    const motion = poseSpec.motion || {};
    const { action, stepPhase } = actionState;

    const isSprint = poseKey === "run_sprint" || /sprint|run_sprint/.test(action);
    const isJump = poseKey === "jump_leap" || /jump|leap/.test(action);
    const isSit = poseKey === "sit_rest" || /sit|rest/.test(action);
    const isFall = poseKey === "fall_impact" || /fall_impact/.test(action);
    const isDodge = poseKey === "dodge_evade" || /dodge|evade/.test(action);
    const isInteract = poseKey === "interact_object" || /interact_object/.test(action);
    const isStrike = poseKey === "combat_strike" || /combat_strike|strike/.test(action);

    const walk =
      poseKey === "active_walk" ||
      poseKey === "war_charge" ||
      isSprint ||
      /walk|run|charge|gallop|horse_charge|war_charge|advance|exit_tent/.test(action);
    const run =
      poseKey === "war_charge" ||
      isSprint ||
      /run|charge|gallop|horse_charge|war_charge/.test(action);

    const speed = Number(motion.speed) || (isSprint ? 11.4 : run ? 8.6 : walk ? 5.6 : 2.2);
    const cycle = timeSec * speed + index * 1.7;

    const strideAmp = walk ? Number(motion.stride) || (isSprint ? 0.92 : 0.65) : 0.05;
    const hopAmp = walk ? Number(motion.hop) || (isSprint ? 0.11 : 0.07) : 0.015;
    const stride = Math.sin(cycle) * strideAmp;
    const bob = Math.abs(Math.sin(cycle * 2)) * hopAmp;

    const mounted =
      Boolean(beat.hasHorse) ||
      /mount|mount_horse|mounted|gallop|horse_charge|ride/.test(action);

    let rootPitch = 0;
    let rootRoll = 0;
    let jumpArc = 0;

    if (!mounted) {
      let crouchOffset = 0;
      if (poseKey === "lie_wake" || action === "wake_up") {
        const wakeProg = smooth(0.08, 0.72, shotProgress);
        crouchOffset = (1 - wakeProg) * 0.52;
      } else if (poseKey === "fear_cower") {
        crouchOffset = 0.18;
      } else if (isSit) {
        crouchOffset = 0.52;
      } else if (isJump) {
        jumpArc = Math.sin(clamp(shotProgress, 0, 1) * Math.PI) * 0.92;
      } else if (isFall) {
        const fallT = smooth(0.08, 0.52, shotProgress);
        crouchOffset = fallT * 0.42;
        rootPitch = -1.28 * fallT;
        rootRoll = 0.28 * fallT;
      } else if (isDodge) {
        crouchOffset = Math.sin(shotProgress * Math.PI) * 0.24;
        rootRoll = Math.sin(shotProgress * Math.PI) * 0.22;
      } else if (beat.physicalState === "injured" || beat.physicalState === "fatigued") {
        crouchOffset = 0.08;
      }

      const targetY = groundY + bob + jumpArc - crouchOffset;
      rig.root.position.y = damp(rig.root.position.y, targetY, 14, dt);
      if (isFall || isDodge) {
        rig.root.rotation.x = damp(rig.root.rotation.x, rootPitch, 12, dt);
        rig.root.rotation.z = damp(rig.root.rotation.z, rootRoll, 12, dt);
      }

      if (rig.contactShadow) {
        const heightAboveFloor = Math.max(0, rig.root.position.y - groundY);
        rig.contactShadow.position.y = 0.015 - heightAboveFloor;
        const s = clamp(1 - heightAboveFloor * 0.35, 0.45, 1.05);
        rig.contactShadow.scale.set(s, s, 1);
      }
    }

    const leanBase = Number(poseSpec.torsoLean) || 0;
    const tiltBase = Number(poseSpec.headTilt) || 0;

    rig.torso.rotation.x = damp(
      rig.torso.rotation.x,
      leanBase + (isSprint ? 0.22 : run ? 0.14 : walk ? 0.06 : isInteract ? 0.26 : 0),
      12,
      dt
    );
    rig.torso.rotation.z = damp(
      rig.torso.rotation.z,
      walk
        ? Math.sin(cycle) * 0.048
        : poseKey === "fear_cower"
        ? Math.sin(timeSec * 14) * 0.025
        : isStrike
        ? Math.sin(stepPhase * Math.PI) * 0.16
        : Math.sin(timeSec * 1.5 + index) * 0.015,
      12,
      dt
    );

    if (rig.cloak) {
      rig.cloak.rotation.x =
        0.12 + (walk ? Math.abs(Math.sin(cycle)) * (isSprint ? 0.28 : 0.16) : Math.sin(timeSec * 2 + index) * 0.04);
    }

    const turnHeadOffset =
      action === "turn_head" ? Math.sin(stepPhase * Math.PI) * 0.35 : 0;
    rig.head.rotation.x = damp(rig.head.rotation.x, tiltBase, 11, dt);
    rig.head.rotation.y = damp(
      rig.head.rotation.y,
      turnHeadOffset + Math.sin(timeSec * 0.8 + index) * 0.08,
      11,
      dt
    );

    if (!mounted) {
      let lHipX = stride;
      let rHipX = -stride;
      let lKneeX = Math.max(0, -stride) * (run ? 1.05 : 0.5);
      let rKneeX = Math.max(0, stride) * (run ? 1.05 : 0.5);

      if (isSit) {
        lHipX = -1.32;
        rHipX = -1.32;
        lKneeX = 1.32;
        rKneeX = 1.32;
      } else if (isJump) {
        const apex = Math.sin(clamp(shotProgress, 0, 1) * Math.PI);
        lHipX = -0.75 * apex;
        rHipX = 0.35 * apex;
        lKneeX = 1.05 * apex;
        rKneeX = 0.65 * apex;
      } else if (isFall) {
        lHipX = 0.25;
        rHipX = -0.35;
        lKneeX = 0.45;
        rKneeX = 0.7;
      }

      rig.leftHip.rotation.x = damp(rig.leftHip.rotation.x, lHipX, 14, dt);
      rig.rightHip.rotation.x = damp(rig.rightHip.rotation.x, rHipX, 14, dt);
      rig.leftKnee.rotation.x = damp(rig.leftKnee.rotation.x, lKneeX, 14, dt);
      rig.rightKnee.rotation.x = damp(rig.rightKnee.rotation.x, rKneeX, 14, dt);
      rig.leftFoot.rotation.x = -rig.leftHip.rotation.x * 0.3;
      rig.rightFoot.rotation.x = -rig.rightHip.rotation.x * 0.3;
    }

    let rShX = walk ? stride * 0.65 : 0;
    let lShX = walk ? -stride * 0.65 : 0;
    let rShZ = 0;
    let lShZ = 0;
    let rElX = walk ? -0.25 : -0.15;
    let lElX = walk ? -0.25 : -0.15;
    let rWrX = 0;
    let lWrX = 0;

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
        rWrX = -0.25;
        break;
      case "shield_guard":
        lShX = -1.15;
        lShZ = 0.45;
        lElX = -0.45;
        rShX = -0.75 + Math.sin(stepPhase * Math.PI) * 0.45;
        rElX = -0.6;
        break;
      case "combat_strike": {
        const swing = Math.sin(clamp(shotProgress * 1.4, 0, 1) * Math.PI);
        rShX = -1.75 + swing * 1.25;
        rShZ = -0.32 + swing * 0.4;
        rElX = -0.3;
        rWrX = 0.35 * swing;
        lShX = -1.1;
        lShZ = 0.4;
        lElX = -0.5;
        break;
      }
      case "sprint":
        rShX = stride * 0.95;
        lShX = -stride * 0.95;
        rElX = -1.05;
        lElX = -1.05;
        rWrX = 0.2;
        lWrX = 0.2;
        break;
      case "jump": {
        const apex = Math.sin(clamp(shotProgress, 0, 1) * Math.PI);
        rShX = -1.45 * apex - 0.3;
        lShX = -1.35 * apex - 0.3;
        rElX = -0.35;
        lElX = -0.35;
        break;
      }
      case "dodge":
        rShX = -0.85;
        lShX = -1.05;
        rShZ = -0.35;
        lShZ = 0.35;
        rElX = -0.8;
        lElX = -0.8;
        break;
      case "fall":
        rShX = -1.35;
        lShX = -1.35;
        rShZ = -0.45;
        lShZ = 0.45;
        rElX = -0.4;
        lElX = -0.4;
        break;
      case "interact":
        rShX = -1.15 + Math.sin(timeSec * 3) * 0.08;
        lShX = -0.75;
        rElX = -0.32;
        lElX = -0.45;
        rWrX = -0.35;
        break;
      case "sit":
        rShX = -0.55;
        lShX = -0.55;
        rElX = -0.75;
        lElX = -0.75;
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
        rShX = -1.15 + Math.sin(cycle * 0.8) * 0.15;
        rShZ = -0.25;
        rElX = -0.2;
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
        rShX = 0.08;
        lShX = 0.08;
        rElX = -0.05;
        lElX = -0.05;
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
    if (rig.rightWrist && rig.leftWrist) {
      rig.rightWrist.rotation.x = damp(rig.rightWrist.rotation.x, rWrX, 13, dt);
      rig.leftWrist.rotation.x = damp(rig.leftWrist.rotation.x, lWrX, 13, dt);
    }
  }

  updateCast(beat, actionState, timeSec, dt, shotProgress, spatialPlan = null) {
    const sec = beat.secondaryActor || null;
    const secTrack =
      sec && spatialPlan?.actorTracks?.find((a) => a.characterId === sec.id);
    const secSampled = secTrack ? this._sampleWaypoints(secTrack.waypoints, shotProgress) : null;

    if (this.secondaryActor) {
      this.secondaryActor.root.visible = Boolean(sec);
      if (sec) {
        const secX = secSampled
          ? secSampled.x
          : sec.blocking === "left"
          ? -1.1
          : sec.blocking === "center"
          ? 0
          : 1.25;
        const secZ = secSampled ? secSampled.z : -0.35;
        this.secondaryActor.root.position.x = damp(this.secondaryActor.root.position.x, secX, 10, dt);
        this.secondaryActor.root.position.z = damp(this.secondaryActor.root.position.z, secZ, 10, dt);

        const dxHero = (this.hero?.root?.position?.x || 0) - secX;
        this.secondaryActor.root.rotation.y = damp(
          this.secondaryActor.root.rotation.y,
          dxHero < 0 ? -0.68 : 0.68,
          10,
          dt
        );
      }
    }

    const battleUnits = (spatialPlan?.battleMap?.units || []).filter(
      (u) => u.id !== "hero" && (!sec || u.id !== sec.id)
    );
    const showCrowd = Boolean(
      spatialPlan?.battleMap?.active ||
        beat.isCrowdScene ||
        beat.castRoles?.some((r) => /soldier|soldiers|guard/.test(String(r))) ||
        /جنود|جيش|صفوف|كتيب|حراس/.test(String(beat.text || ""))
    );

    this.companions.forEach((rig, i) => {
      rig.root.visible = showCrowd;
      if (!showCrowd) return;

      const unit = battleUnits[i];
      if (unit) {
        const ux = unit.x + (unit.targetX - unit.x) * shotProgress;
        const uz = unit.z + (unit.targetZ - unit.z) * shotProgress;
        rig.root.position.x = damp(rig.root.position.x, ux, 10, dt);
        rig.root.position.z = damp(rig.root.position.z, uz, 10, dt);
        rig.root.rotation.y = damp(rig.root.rotation.y, unit.team === "teamB" ? -0.6 : 0.6, 10, dt);
      } else {
        const side = i % 2 ? 1 : -1;
        rig.root.position.x = side * (1.35 + Math.floor(i / 2) * 0.75);
        rig.root.position.z = -1.65 - i * 0.35;
      }
    });

    // Enforce global non-overlapping collision separation & terrain grounding
    const activeActors = [];
    if (this.hero?.root && !beat.hasHorse) {
      activeActors.push({
        id: "hero",
        x: this.hero.root.position.x,
        z: this.hero.root.position.z,
        groundY: 0,
        rig: this.hero
      });
    }
    if (this.secondaryActor?.root?.visible) {
      activeActors.push({
        id: sec?.id || "secondary",
        x: this.secondaryActor.root.position.x,
        z: this.secondaryActor.root.position.z,
        groundY: 0,
        rig: this.secondaryActor
      });
    }
    this.companions.forEach((rig, i) => {
      if (rig.root.visible) {
        activeActors.push({
          id: `companion_${i}`,
          x: rig.root.position.x,
          z: rig.root.position.z,
          groundY: 0,
          rig
        });
      }
    });

    this.worldPhysics.groundAndSeparateActors(activeActors, spatialPlan);
    for (const actor of activeActors) {
      actor.rig.root.position.x = actor.x;
      actor.rig.root.position.z = actor.z;
    }

    const heroGround = activeActors.find((a) => a.id === "hero")?.groundY ?? 0;
    this.applyPoseToRig(this.hero, beat, actionState, timeSec, dt, 0, shotProgress, heroGround);

    if (sec && this.secondaryActor?.root?.visible) {
      const secGround = activeActors.find((a) => a.id !== "hero")?.groundY ?? 0;
      this.applyPoseToRig(
        this.secondaryActor,
        {
          ...beat,
          dress: sec.dress || "ancient_sage_male",
          pose: sec.pose || "dialogue_speak",
          facialExpression: sec.facialExpression || "thoughtful",
          gazeTarget: sec.gazeTarget || "hero",
          hasHorse: false
        },
        actionState,
        timeSec,
        dt,
        5,
        shotProgress,
        secGround
      );
    }

    this.companions.forEach((rig, i) => {
      if (!rig.root.visible) return;
      const compGround = activeActors.find((a) => a.id === `companion_${i}`)?.groundY ?? 0;
      const companionBeat = {
        ...beat,
        pose: i === 0 ? "sentinel_stand" : i === 2 && spatialPlan?.battleMap?.active ? "archer_aim" : "shield_guard",
        dress: "armor",
        hasHorse: false
      };
      this.applyPoseToRig(rig, companionBeat, actionState, timeSec, dt, i + 1, shotProgress, compGround);
    });
  }

  updateCamera(beat, cameraOffset, phase, timeSec, dt, physicsState = null, spatialPlan = null) {
    const plan = getEffectivePlan(beat);
    const off = cameraOffset || beat.cameraOffset || {};
    const panX = Number(off.panX) || 0;
    const panY = Number(off.panY) || 0;
    const fovOffset = Number(off.fovOffset) || 0;

    const shot = String(plan.shotType || "medium_shot").toLowerCase();
    const angle = String(plan.cameraAngle || "eye_level").toLowerCase();

    let distance = 9.8;
    let baseFov = 38;
    let camY = 2.75;
    let lookY = 1.25;
    let sideOffset = 0;

    if (shot === "establishing_shot" || shot === "wide_shot" || shot === "wide_establishing" || shot === "dramatic_wide") {
      distance = spatialPlan?.battleMap?.active ? 15.8 : 14.5;
      baseFov = 44;
      camY = spatialPlan?.battleMap?.active ? 4.2 : 3.4;
      lookY = 1.3;
    } else if (shot === "close_up" || shot === "extreme_close_up") {
      distance = shot === "extreme_close_up" ? 4.4 : 5.6;
      baseFov = 31;
      camY = 2.05;
      lookY = 1.72;
    } else if (shot === "medium_close") {
      distance = 6.9;
      baseFov = 34;
      camY = 2.25;
      lookY = 1.5;
    } else if (shot === "over_the_shoulder") {
      distance = 6.8;
      baseFov = 35;
      camY = 2.2;
      lookY = 1.45;
      // 180-degree rule consistency: keep camera on consistent hero-shoulder side
      sideOffset = -1.45;
    } else if (shot === "low_angle" || angle === "low_angle") {
      distance = 8.4;
      baseFov = 40;
      camY = 1.15;
      lookY = 1.75;
    } else if (shot === "high_angle" || angle === "high_angle") {
      distance = 10.6;
      baseFov = 40;
      camY = 5.1;
      lookY = 1.05;
    } else if (shot === "tracking_shot" || shot === "tracking_follow") {
      distance = 9.2;
      baseFov = 39;
    }

    const move = String(plan.cameraMovement || "").toLowerCase();
    const dolly = /dolly_in|zoom_in|punch_in/.test(move)
      ? -1.35 * phase
      : /dolly_out|dramatic_pull|zoom_out/.test(move)
      ? 1.45 * phase
      : 0;

    const panOffset = /pan_right/.test(move)
      ? (phase - 0.5) * 1.6
      : /pan_left/.test(move)
      ? (0.5 - phase) * 1.6
      : 0;

    const tiltOffset = /tilt_up/.test(move)
      ? (phase - 0.5) * 0.9
      : /tilt_down/.test(move)
      ? (0.5 - phase) * 0.9
      : 0;

    const blastShake =
      physicsState?.blastTriggered && physicsState.blastTime < 0.75
        ? (1 - physicsState.blastTime / 0.75) * 4.5
        : 0;
    const shakeAmp = (Math.max(0, Number(plan.shake) || 0) + blastShake) * 0.0085;
    const shakeX = shakeAmp ? Math.sin(timeSec * 28) * shakeAmp : 0;
    const shakeY = shakeAmp ? Math.cos(timeSec * 24) * shakeAmp : 0;

    const heroX = this.hero?.root?.position?.x || 0;
    const heroZ = this.hero?.root?.position?.z || 0;
    const targetCamX = heroX * 0.45 + sideOffset + panX * 0.002 + panOffset + Math.sin(timeSec * 0.35) * 0.05 + shakeX;
    const targetCamY = camY - panY * 0.002 + shakeY;
    const targetCamZ = Math.max(3.2, distance + heroZ * 0.35 + dolly);

    this.camera.position.x = damp(this.camera.position.x, targetCamX, 8, dt);
    this.camera.position.y = damp(this.camera.position.y, targetCamY, 8, dt);
    this.camera.position.z = damp(this.camera.position.z, targetCamZ, 8, dt);

    _vec3A.set(heroX * 0.55 + panOffset * 0.35, lookY + tiltOffset, heroZ * 0.35);
    this.cameraLookTarget.lerp(_vec3A, 1 - Math.exp(-8 * Math.max(0.001, dt)));
    this.camera.lookAt(this.cameraLookTarget);

    const targetFov = clamp(baseFov + fovOffset, 24, 58);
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
    beatIndex = 0,
    isPlaying = false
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
        : clamp(Math.abs(timeSec - this.lastTimeSec), 0.001, 0.1);
    this.lastTimeSec = timeSec;

    const plan = getEffectivePlan(beat);
    const duration = Math.max(0.5, Number(beat.d ?? beat.duration) || 3);
    const localTime = Math.max(0, timeSec - Number(beat.t || 0));
    const phase = clamp(localTime / duration, 0, 1);

    this.sfx.onTimelineTick(beat, localTime, beatIndex, isPlaying);

    if ((this.lastBeatId ?? null) !== (beat.id ?? beatIndex) && plan.transition !== "cut") {
      this.wipeProgress = 1.0;
      this.wipeDirection = beatIndex % 2 === 0 ? 1 : -1;
    }
    this.wipeProgress = Math.max(0, this.wipeProgress - dt * 2.8);

    const actionState = this.getActionState(beat, localTime, duration);
    const spatialPlan =
      beat.spatialPlan ||
      computeSceneSpatialPlan({ scene: beat, sceneIndex: beatIndex });
    const physicsState = this.worldPhysics.evaluateAt(beat, localTime, spatialPlan);

    this.updateEnvironment(beat, timeSec, phase, spatialPlan, physicsState);
    this.updatePropsForBeat(beat, timeSec);
    this.updateHorseAndHero(beat, actionState, phase, timeSec, dt, spatialPlan, physicsState);
    this.updateCast(beat, actionState, timeSec, dt, phase, spatialPlan);

    const clashPos = spatialPlan?.battleMap?.clashPoints?.[0]
      ? { x: spatialPlan.battleMap.clashPoints[0].x, y: 0.9, z: spatialPlan.battleMap.clashPoints[0].z }
      : { x: this.hero?.root?.position?.x || 0, y: 0.9, z: this.hero?.root?.position?.z || -0.6 };
    if (this.vfxSystem) {
      this.vfxSystem.update(beat, localTime, timeSec, physicsState, clashPos);
    }

    this.updateCamera(beat, cameraOffset, phase, timeSec, dt, physicsState, spatialPlan);

    this.liveFrameState = {
      spatialPlan,
      physicsState,
      actors: [
        {
          id: "hero",
          x: this.hero?.root?.position?.x || 0,
          z: this.hero?.root?.position?.z || 0
        }
      ],
      progress: phase
    };

    const transition = String(plan.transition || "").toLowerCase();
    const fadeOpacity =
      transition === "fade" || transition === "dissolve"
        ? Math.min(smooth(0, 0.14, phase), 1 - smooth(0.86, 1, phase))
        : 1;

    this.renderer.setClearColor(0x000000, 0);
    if (this.composer && this.quality === "high" && !this.isSoftwareGl) {
      try {
        this.composer.render();
      } catch {
        this.renderer.render(this.scene, this.camera);
      }
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    targetCtx.save();
    targetCtx.clearRect(0, 0, width, height);
    targetCtx.globalAlpha = fadeOpacity;
    targetCtx.drawImage(this.renderer.domElement, 0, 0, width, height);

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
    if (this.vfxSystem) {
      this.vfxSystem.dispose();
      this.vfxSystem = null;
    }
    if (this.composer) {
      this.composer.dispose?.();
      this.composer = null;
      this.bloomPass = null;
    }
    this.activePropObjects = [];
    this.propCache.clear();

    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }

    if (this.scene) {
      this.scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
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
    this.hemiLight = null;
    this.rimLight = null;
    this.torchLight = null;
    this.hero = null;
    this.secondaryActor = null;
    this.horse = null;
    this.companions = [];
    this.environments = {};
    this.particles = [];
    this.initialized = false;
  }
}

export default ThreeStage;
