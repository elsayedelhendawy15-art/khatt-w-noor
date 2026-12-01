const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / Math.max(0.0001, b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);

/**
 * Deterministic timeline evaluator for Scene Graph nodes + Character-Object Interaction Choreography.
 * Zero DOM/WebGL side effects so both 2D Stage and automated Node E2E tests execute identically.
 */
export function evaluateSceneGraphAtTime(sceneGraph, progress = 0, timeSec = 0) {
  if (!sceneGraph) {
    return {
      activeStep: null,
      activeStepIndex: -1,
      objects: {},
      characters: {},
      relations: []
    };
  }

  const p = clamp(progress, 0, 1);
  const steps = Array.isArray(sceneGraph.interactionSteps) ? sceneGraph.interactionSteps : [];
  const nodeMap = new Map();
  for (const n of sceneGraph.nodes || []) {
    nodeMap.set(n.id, n);
  }

  // Initialize mutable animated states for every object from base scene graph
  const objectStates = {};
  for (const node of sceneGraph.nodes || []) {
    if (node.category === "character") continue;
    objectStates[node.id] = {
      id: node.id,
      label: node.label,
      category: node.category,
      subType: node.subType,
      assetStatus: node.assetStatus,
      color: node.color,
      nx: node.nx,
      ny: node.ny,
      layer: node.layer,
      surface: node.surface,
      parentId: node.parentId,
      visualSpec: node.visualSpec,
      ...(node.state || {}),
      // Animated continuous properties
      openProgress: Number(node.state?.openProgress ?? 0),
      sunlightBeamAlpha: node.state?.sunlightEntering ? 0.85 : 0,
      wheelAngle: node.state?.parked ? 0 : timeSec * 7.5,
      swayAngle: Math.sin(timeSec * 1.9 + node.nx * 5) * 0.06,
      rotorAngle: timeSec * 14,
      vibrateOffset: node.state?.vibrating || node.state?.ringing ? Math.sin(timeSec * 36) * 0.004 : 0
    };
  }

  // Animate clocks cleanly: ticking vs stopped
  for (const clockId of ["wall_clock", "wristwatch"]) {
    const c = objectStates[clockId];
    if (!c) continue;
    const baseHour = Number(c.hour ?? 7);
    const baseMin = Number(c.minute ?? 0);
    const extraSec = c.stopped ? 0 : timeSec;
    c.minuteAngle = ((baseMin + extraSec * 0.08) / 60) * Math.PI * 2 - Math.PI / 2;
    c.hourAngle = (((baseHour % 12) + baseMin / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    c.secondAngle = c.stopped ? -Math.PI / 2 : (timeSec * (Math.PI * 2)) / 60 - Math.PI / 2;
  }

  // Character baseline evaluation
  const charNodes = (sceneGraph.nodes || []).filter((n) => n.category === "character");
  const heroNode = charNodes[0] || {
    id: "hero",
    nx: sceneGraph.isInterior ? 0.24 : 0.38,
    ny: sceneGraph.isInterior ? 0.69 : 0.76,
    facing: 1,
    dress: "arab_classical_male",
    state: {}
  };

  const charStates = {};
  for (const ch of charNodes) {
    charStates[ch.id] = {
      id: ch.id,
      label: ch.label,
      subType: ch.subType,
      nx: ch.nx,
      ny: ch.ny,
      facing: ch.facing || 1,
      pose: ch.state?.pose || "active_walk",
      expression: ch.state?.expression || "neutral",
      dress: ch.dress,
      wornShirtColor: ch.state?.wornShirtColor || null,
      hasWristwatch: Boolean(ch.state?.hasWristwatch),
      heldItem: ch.state?.heldItem || null,
      gazeTargetX: null,
      gazeTargetY: null,
      reachX: null,
      reachY: null,
      opacity: 1.0,
      stepLocalPhase: p
    };
  }

  if (!charStates[heroNode.id]) {
    charStates[heroNode.id] = {
      id: heroNode.id,
      label: heroNode.label || "البطل",
      subType: heroNode.subType || "human",
      nx: heroNode.nx,
      ny: heroNode.ny,
      facing: 1,
      pose: "active_walk",
      expression: "neutral",
      dress: heroNode.dress || "modern_casual_male",
      wornShirtColor: null,
      hasWristwatch: false,
      heldItem: null,
      gazeTargetX: null,
      gazeTargetY: null,
      reachX: null,
      reachY: null,
      opacity: 1.0,
      stepLocalPhase: p
    };
  }

  // Apply cumulative mutations up to current progress p + determine active step
  let activeStep = null;
  let activeStepIndex = -1;
  let prevAnchorX = heroNode.nx;
  let prevAnchorY = heroNode.ny;

  const targetAnchorFor = (step) => {
    const tObj = objectStates[step.target];
    if (tObj) {
      if (step.target === "bed") return { x: tObj.nx + 0.03, y: tObj.ny - 0.01 };
      if (step.target === "wall_clock") return { x: prevAnchorX, y: prevAnchorY };
      if (step.target === "wardrobe") return { x: tObj.nx - 0.08, y: 0.69 };
      if (step.target === "shirt_item") return { x: (objectStates.wardrobe?.nx ?? 0.54) - 0.08, y: 0.69 };
      if (step.target === "wristwatch") return { x: (objectStates.table?.nx ?? 0.37) + 0.05, y: 0.69 };
      if (step.target === "window") return { x: tObj.nx - 0.07, y: 0.69 };
      if (step.target === "door") return { x: tObj.nx - 0.07, y: 0.69 };
      if (step.target === "chair" || step.target === "sofa" || step.target === "cup") return { x: tObj.nx, y: 0.70 };
      if (step.target === "car") return { x: 0.35, y: 0.75 };
      return { x: clamp(tObj.nx - 0.06, 0.14, 0.86), y: charStates[heroNode.id]?.ny ?? 0.70 };
    }
    return { x: heroNode.nx, y: heroNode.ny };
  };

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const start = Number(step.startNorm ?? 0);
    const end = Number(step.endNorm ?? 1);
    const actor = charStates[step.actorId || heroNode.id] || charStates[heroNode.id];
    const dest = targetAnchorFor(step);

    if (p >= end) {
      // Completed step: apply permanent end state within scene
      prevAnchorX = dest.x;
      prevAnchorY = dest.y;
      if (step.mutation?.targetId && objectStates[step.mutation.targetId]) {
        Object.assign(objectStates[step.mutation.targetId], step.mutation.patch);
      }
      if (step.type === "wear_garment") {
        actor.wornShirtColor = objectStates.shirt_item?.color || "#2563EB";
        if (objectStates.shirt_item) objectStates.shirt_item.wornBy = actor.id;
      }
      if (step.type === "equip_wrist") {
        actor.hasWristwatch = true;
        if (objectStates.wristwatch) objectStates.wristwatch.wornBy = actor.id;
      }
      if (step.type === "open_window_sunlight" && objectStates.window) {
        objectStates.window.openProgress = 1;
        objectStates.window.sunlightEntering = true;
      }
      if (step.type === "exit_door") {
        actor.nx = objectStates.door ? objectStates.door.nx + 0.01 : dest.x;
        actor.opacity = 0.08;
      }
      if (step.type === "close_door" && objectStates.door) {
        objectStates.door.openProgress = 0;
        actor.opacity = 0;
      }
    } else if (p >= start && p <= end) {
      activeStep = step;
      activeStepIndex = i;
      const localP = clamp((p - start) / Math.max(0.001, end - start), 0, 1);
      const moveP = smooth(0, 0.45, localP);
      const actionP = smooth(0.35, 0.95, localP);

      actor.stepLocalPhase = localP;
      actor.pose = step.pose || actor.pose;
      actor.wakeBlend = step.type === "wake_up" ? localP : 1;
      actor.isMoving = false;

      // Move smoothly from previous anchor to target anchor
      if (step.type === "look_at_object") {
        actor.nx = prevAnchorX;
        actor.ny = prevAnchorY;
      } else if (step.type === "exit_door") {
        actor.nx = lerp(prevAnchorX, dest.x + 0.07, smooth(0, 0.85, localP));
        actor.ny = lerp(prevAnchorY, dest.y, moveP);
        actor.isMoving = localP < 0.85;
        actor.opacity = localP > 0.55 ? lerp(1, 0.06, (localP - 0.55) / 0.45) : 1;
        if (objectStates.door) {
          objectStates.door.openProgress = smooth(0.05, 0.5, localP);
        }
      } else if (step.type === "close_door") {
        actor.opacity = 0.05;
        if (objectStates.door) {
          objectStates.door.openProgress = 1 - smooth(0.1, 0.85, localP);
        }
      } else {
        actor.nx = lerp(prevAnchorX, dest.x, moveP);
        actor.ny = lerp(prevAnchorY, dest.y, moveP);
        if (Math.abs(dest.x - prevAnchorX) > 0.03 && moveP > 0.02 && moveP < 0.96) {
          actor.isMoving = true;
          actor.pose = "active_walk";
        }
      }

      if (Math.abs(dest.x - prevAnchorX) > 0.02) {
        actor.facing = dest.x >= prevAnchorX ? 1 : -1;
      }

      const targetObj = objectStates[step.target];
      if (targetObj) {
        actor.gazeTargetX = targetObj.nx;
        actor.gazeTargetY = targetObj.ny;
        if (targetObj.nx > actor.nx + 0.02) actor.facing = 1;
        else if (targetObj.nx < actor.nx - 0.02) actor.facing = -1;

        if (/open|extract|equip|wear|close|break|drink|use_phone/.test(step.type)) {
          actor.reachX = targetObj.nx;
          actor.reachY = targetObj.ny;
        }
      }

      // Continuous object state interpolation during active step
      if (step.type === "walk_and_open" && objectStates.wardrobe) {
        objectStates.wardrobe.openProgress = actionP;
      } else if (step.type === "extract_item" && objectStates.shirt_item) {
        const startX = objectStates.wardrobe?.nx ?? 0.54;
        objectStates.shirt_item.takenOut = true;
        objectStates.shirt_item.nx = lerp(startX, actor.nx + 0.03 * actor.facing, actionP);
        objectStates.shirt_item.ny = lerp(0.50, actor.ny - 0.12, actionP);
        actor.heldItem = "shirt_item";
      } else if (step.type === "wear_garment" && objectStates.shirt_item) {
        objectStates.shirt_item.takenOut = true;
        objectStates.shirt_item.nx = lerp(actor.nx + 0.03 * actor.facing, actor.nx, actionP);
        objectStates.shirt_item.ny = lerp(actor.ny - 0.12, actor.ny - 0.14, actionP);
        if (actionP > 0.55) {
          actor.wornShirtColor = objectStates.shirt_item.color || "#2563EB";
          objectStates.shirt_item.wornBy = actor.id;
          actor.heldItem = null;
        }
      } else if (step.type === "equip_wrist" && objectStates.wristwatch) {
        const tableX = objectStates.wristwatch.nx;
        const tableY = objectStates.wristwatch.ny;
        objectStates.wristwatch.nx = lerp(tableX, actor.nx + 0.04 * actor.facing, actionP);
        objectStates.wristwatch.ny = lerp(tableY, actor.ny - 0.08, actionP);
        if (actionP > 0.65) {
          actor.hasWristwatch = true;
          objectStates.wristwatch.wornBy = actor.id;
        }
      } else if (step.type === "open_window_sunlight" && objectStates.window) {
        objectStates.window.openProgress = actionP;
        objectStates.window.sunlightEntering = actionP > 0.15;
      } else if (step.type === "open_door" && objectStates.door) {
        objectStates.door.openProgress = actionP;
      } else if (step.type === "stop_object" && targetObj) {
        targetObj.stopped = localP > 0.35;
      } else if (step.type === "break_object" && targetObj) {
        targetObj.broken = localP > 0.4;
      } else if (step.type === "use_phone" && objectStates.phone) {
        actor.heldItem = "phone";
        objectStates.phone.powerOn = true;
        objectStates.phone.heldBy = actor.id;
        objectStates.phone.nx = actor.nx + 0.035 * actor.facing;
        objectStates.phone.ny = actor.ny - 0.12;
      }
      break;
    }
  }

  // Sunlight beam continuous intensity driven by window openProgress or outdoor dawn
  if (objectStates.window) {
    const beam = objectStates.window.sunlightEntering
      ? clamp(objectStates.window.openProgress, 0, 1) * 0.9
      : 0;
    objectStates.window.sunlightBeamAlpha = beam;
    if (objectStates.sun) {
      objectStates.sun.beamAlpha = beam;
    }
  }

  // Vehicle animation (moving across street smoothly over scene duration unless parked)
  if (objectStates.car && !objectStates.car.parked) {
    const span = ((timeSec * 0.22) % 1.35);
    objectStates.car.nx = 1.15 - span; // drives right-to-left seamlessly along road
  }
  if (objectStates.airplane) {
    objectStates.airplane.nx = ((timeSec * 0.12) % 1.3) - 0.15;
  }

  return {
    activeStep,
    activeStepIndex,
    objects: objectStates,
    characters: charStates,
    relations: sceneGraph.relations || []
  };
}
