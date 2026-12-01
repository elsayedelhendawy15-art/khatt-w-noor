import { normalizeAr } from "./normalize-ar.js";
import { extractUniversalEntitiesFromText } from "../data/universal-objects.js";

/**
 * Spatial layout slots in normalized canvas space (nx: 0..1, ny: 0..1)
 * Guarantees coherent physical placement instead of random scatter.
 */
const INTERIOR_SLOTS = {
  bed: { nx: 0.21, ny: 0.68, layer: "midground", surface: "floor" },
  sofa: { nx: 0.24, ny: 0.69, layer: "midground", surface: "floor" },
  wall_clock: { nx: 0.36, ny: 0.24, layer: "wall", surface: "wall", parentId: "room_wall" },
  mirror: { nx: 0.24, ny: 0.34, layer: "wall", surface: "wall", parentId: "room_wall" },
  shelf: { nx: 0.22, ny: 0.30, layer: "wall", surface: "wall", parentId: "room_wall" },
  wardrobe: { nx: 0.54, ny: 0.55, layer: "wall_floor", surface: "floor_back" },
  table: { nx: 0.37, ny: 0.71, layer: "midground", surface: "floor" },
  chair: { nx: 0.44, ny: 0.72, layer: "midground", surface: "floor" },
  window: { nx: 0.71, ny: 0.35, layer: "wall", surface: "wall", parentId: "room_wall" },
  curtain: { nx: 0.71, ny: 0.35, layer: "wall_front", surface: "wall", parentId: "window" },
  door: { nx: 0.87, ny: 0.56, layer: "wall_floor", surface: "wall_floor" },
  fan: { nx: 0.52, ny: 0.11, layer: "ceiling", surface: "ceiling" },
  lamp: { nx: 0.37, ny: 0.61, layer: "tabletop", surface: "on_table", parentId: "table" },
  plant: { nx: 0.78, ny: 0.67, layer: "midground", surface: "floor" }
};

const EXTERIOR_SLOTS = {
  sun: { nx: 0.80, ny: 0.18, layer: "sky", surface: "sky" },
  moon: { nx: 0.80, ny: 0.18, layer: "sky", surface: "sky" },
  cloud: { nx: 0.38, ny: 0.19, layer: "sky", surface: "sky" },
  star: { nx: 0.50, ny: 0.14, layer: "sky", surface: "sky" },
  airplane: { nx: 0.25, ny: 0.16, layer: "sky", surface: "sky" },
  helicopter: { nx: 0.72, ny: 0.22, layer: "sky", surface: "sky" },
  mountain: { nx: 0.50, ny: 0.48, layer: "far_bg", surface: "horizon" },
  house: { nx: 0.20, ny: 0.53, layer: "far_bg", surface: "horizon" },
  school: { nx: 0.24, ny: 0.53, layer: "far_bg", surface: "horizon" },
  hospital: { nx: 0.76, ny: 0.52, layer: "far_bg", surface: "horizon" },
  station: { nx: 0.50, ny: 0.53, layer: "far_bg", surface: "horizon" },
  factory: { nx: 0.78, ny: 0.52, layer: "far_bg", surface: "horizon" },
  tower: { nx: 0.82, ny: 0.46, layer: "far_bg", surface: "horizon" },
  bridge: { nx: 0.50, ny: 0.62, layer: "mid_bg", surface: "horizon" },
  tunnel: { nx: 0.50, ny: 0.56, layer: "mid_bg", surface: "horizon" },
  tree: { nx: 0.14, ny: 0.63, layer: "mid_bg", surface: "sidewalk" },
  car: { nx: 0.72, ny: 0.84, layer: "foreground_road", surface: "road" },
  bicycle: { nx: 0.25, ny: 0.80, layer: "foreground_road", surface: "road" },
  train: { nx: 0.50, ny: 0.78, layer: "mid_bg", surface: "rail" },
  ship: { nx: 0.55, ny: 0.74, layer: "midground", surface: "water" },
  street: { nx: 0.50, ny: 0.82, layer: "ground", surface: "ground" },
  rain: { nx: 0.50, ny: 0.50, layer: "atmosphere", surface: "atmosphere" },
  snow: { nx: 0.50, ny: 0.50, layer: "atmosphere", surface: "atmosphere" }
};

function splitOrderedClauses(rawText = "") {
  const cleaned = String(rawText || "").replace(/[*/{}]/g, " ").trim();
  if (!cleaned) return [];

  // Split by sentence punctuation, Arabic comma, and sequential conjunctions "ثم" or "و" before verbs (past & present)
  return cleaned
    .split(/(?:[،.!؟؛]+|\s+ثم\s+|\s+(?=ف?وجدها|ف?[يا]?فتح|ف?[يا]?غلق|ف?[يت]?نهض|ف?[يا]?دخل|ف?اخرج|و?يخرج|و?اخرج|و?ارتداه|و?يرتديه|و?امسك|و?يمسك|و?وضعها|و?يضعها|و?غادر|و?نظر|و?ينظر|و?[يت]?حدث|و?توقفت))/g)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
}

/**
 * Extracts ordered chronological actions & distinguishes perception ("saw/looked")
 * from state-changing actions ("opened", "stopped", "wore", "closed", "broke").
 */
export function extractOrderedInteractions(rawText = "", entities = [], characters = [], options = {}) {
  const clauses = splitOrderedClauses(rawText);
  const entityIds = new Set(entities.map((e) => e.id));
  const isInterior = Boolean(options.isInterior);
  const heroId = characters?.[0]?.id || "hero";
  const companionId = characters?.[1]?.id || null;
  const steps = [];

  for (const clause of clauses) {
    const norm = normalizeAr(clause);

    // 1. Wake up
    if (/استيقظ|صحا|افاق/.test(norm)) {
      steps.push({
        type: "wake_up",
        pose: "lie_wake",
        target: entityIds.has("bed") ? "bed" : "stage_center",
        actorId: heroId,
        label: clause,
        mutation: null,
        weight: 1.0
      });
    }

    // 2. Look at wall clock or read time (perception only unless stopped!)
    if (/نظر.*ساع|شاهد.*ساع|فوجدها تشير|تشير الي/.test(norm) && entityIds.has("wall_clock")) {
      steps.push({
        type: "look_at_object",
        pose: "discover_inspect",
        target: "wall_clock",
        actorId: heroId,
        label: clause,
        mutation: null,
        weight: 0.9
      });
      continue;
    }

    // 3. Explicit clock stop mutation
    if (/توقفت الساع|تعطلت الساع/.test(norm)) {
      const target = entityIds.has("wristwatch") && !entityIds.has("wall_clock") ? "wristwatch" : "wall_clock";
      steps.push({
        type: "stop_object",
        pose: "wake_surprise",
        target,
        actorId: heroId,
        label: clause,
        mutation: { targetId: target, patch: { stopped: true } },
        weight: 1.0
      });
      continue;
    }

    // 4. Get out of bed / stand up
    if (/نهض من السرير|قام من السرير|نهض من فراش/.test(norm)) {
      steps.push({
        type: "stand_up",
        pose: "active_walk",
        target: "bed",
        actorId: heroId,
        label: clause,
        mutation: { targetId: "bed", patch: { occupied: false } },
        weight: 0.9
      });
      continue;
    }

    // 5. Open wardrobe
    if (/فتح.*دولاب|فتح.*خزان/.test(norm)) {
      steps.push({
        type: "walk_and_open",
        pose: "interact_object",
        target: "wardrobe",
        actorId: heroId,
        label: clause,
        mutation: { targetId: "wardrobe", patch: { openProgress: 1 } },
        weight: 1.15
      });
      continue;
    }

    // 6. Take out clothes/shirt/coat & wear it
    if (/(?:اخرج|يخرج).*(قميص|معطف|ثوب|ملابس|ستره|جاكيت)/.test(norm)) {
      steps.push({
        type: "extract_item",
        pose: "interact_object",
        target: "shirt_item",
        fromParentId: "wardrobe",
        actorId: heroId,
        label: clause,
        mutation: { targetId: "shirt_item", patch: { takenOut: true, heldBy: heroId } },
        weight: 0.95
      });
      if (/ارتداه|لبسه|ارتدي|يرتدي|يلبس/.test(norm)) {
        steps.push({
          type: "wear_garment",
          pose: "interact_object",
          target: "shirt_item",
          actorId: heroId,
          label: "ارتداء الملابس",
          mutation: { targetId: "shirt_item", patch: { wornBy: heroId, takenOut: true } },
          weight: 0.9
        });
      }
      continue;
    }

    if (/ارتداه|(?:ارتدي|يرتدي|يلبس).*(قميص|معطف|ثوب|ملابس)/.test(norm)) {
      steps.push({
        type: "wear_garment",
        pose: "interact_object",
        target: "shirt_item",
        actorId: heroId,
        label: clause,
        mutation: { targetId: "shirt_item", patch: { wornBy: heroId, takenOut: true } },
        weight: 0.9
      });
      continue;
    }

    // 7. Pick up wristwatch & put on wrist
    if (/امسك.*ساعه يد|التقط.*ساعه|وضعها في معصم|ارتدي ساعه/.test(norm)) {
      steps.push({
        type: "equip_wrist",
        pose: "interact_object",
        target: "wristwatch",
        actorId: heroId,
        label: clause,
        mutation: { targetId: "wristwatch", patch: { wornBy: heroId } },
        weight: 1.05
      });
      continue;
    }

    // 8. Open window + sunlight enters
    if (/فتح.*نافذ|فتح.*شباك|دخل ضوء الشمس/.test(norm)) {
      steps.push({
        type: "open_window_sunlight",
        pose: "interact_object",
        target: "window",
        actorId: heroId,
        label: clause,
        mutation: { targetId: "window", patch: { openProgress: 1, sunlightEntering: true } },
        weight: 1.25
      });
      continue;
    }

    // 9. Leave room / open or close door (only in interior or explicit door reference; exterior street arrival keeps character visible)
    if ((isInterior || entityIds.has("door")) && !/ملابس|قميص|ثوب|معطف/.test(norm) && (/غادر|خرج/.test(norm) || /اغلق الباب|فتح الباب/.test(norm))) {
      const closing = /اغلق الباب/.test(norm);
      if (/غادر|خرج/.test(norm)) {
        steps.push({
          type: "exit_door",
          pose: "active_walk",
          target: "door",
          actorId: heroId,
          label: clause,
          mutation: { targetId: "door", patch: { openProgress: 1 } },
          weight: 1.0
        });
      }
      if (closing) {
        steps.push({
          type: "close_door",
          pose: "interact_object",
          target: "door",
          actorId: heroId,
          label: "إغلاق الباب",
          mutation: { targetId: "door", patch: { openProgress: 0 } },
          weight: 0.9
        });
      } else if (/فتح الباب/.test(norm)) {
        steps.push({
          type: "open_door",
          pose: "interact_object",
          target: "door",
          actorId: heroId,
          label: clause,
          mutation: { targetId: "door", patch: { openProgress: 1 } },
          weight: 0.9
        });
      }
      continue;
    } else if (!isInterior && /(?:يخرج|خرج).*الي الشارع|خرج للشارع|وصل الي/.test(norm)) {
      steps.push({
        type: "enter_exterior",
        pose: "active_walk",
        target: entityIds.has("street") ? "street" : "stage_center",
        actorId: heroId,
        label: clause,
        mutation: null,
        weight: 0.95
      });
      continue;
    }

    // 10. Phone interaction (hold, call, screen glow)
    if (/هاتف|موبايل|جوال|اتصل|رد علي/.test(norm) && entityIds.has("phone")) {
      steps.push({
        type: "use_phone",
        pose: /تحدث|اتصل|مكالم/.test(norm) ? "dialogue_speak" : "discover_inspect",
        target: "phone",
        actorId: heroId,
        label: clause,
        mutation: { targetId: "phone", patch: { powerOn: true, heldBy: heroId, ringing: /رن|اتصال/.test(norm) } },
        weight: 1.1
      });
      continue;
    }

    // 11. Car driving / stopping / arrival
    if (/سيار|تاكسي|مركبه|ميكروباص/.test(norm) && entityIds.has("car")) {
      const parked = /توقف|وقفت/.test(norm);
      steps.push({
        type: parked ? "car_stop" : "car_drive",
        pose: companionId ? "dialogue_listen" : "active_walk",
        target: "car",
        actorId: heroId,
        label: clause,
        mutation: { targetId: "car", patch: { parked, speed: parked ? 0 : 1 } },
        weight: 1.15
      });
      continue;
    }

    // 12. Sit on chair / sofa / rest
    if (/سحب كرسي|جلس علي|يجلس/.test(norm)) {
      const seatTarget = entityIds.has("chair") ? "chair" : entityIds.has("sofa") ? "sofa" : "stage_center";
      steps.push({
        type: "sit_on_object",
        pose: "sit_rest",
        target: seatTarget,
        actorId: heroId,
        label: clause,
        mutation: seatTarget !== "stage_center" ? { targetId: seatTarget, patch: { occupied: true, offsetX: -0.02 } } : null,
        weight: 1.0
      });
      continue;
    }

    // 13. Cup lift & drink OR break
    if (/كوب|فنجان|كاس/.test(norm) && entityIds.has("cup")) {
      const broke = /كسر|انكسر|سقط/.test(norm);
      steps.push({
        type: broke ? "break_object" : "drink_cup",
        pose: broke ? "wake_surprise" : "interact_object",
        target: "cup",
        actorId: heroId,
        label: clause,
        mutation: { targetId: "cup", patch: broke ? { broken: true } : { heldBy: heroId } },
        weight: 1.0
      });
      continue;
    }

    // 14. Two-character dialogue
    if (/تحدث|قال|سال|تحاور|التقي|ناقش|اجاب/.test(norm) && companionId) {
      steps.push({
        type: "dialogue_exchange",
        pose: "dialogue_speak",
        target: companionId,
        actorId: heroId,
        label: clause,
        mutation: null,
        weight: 1.0
      });
    }
  }

  // Merge consecutive duplicate step types targeting the same object (e.g. "أمسك ساعة يده" + "ووضعها في معصمه")
  const mergedSteps = [];
  for (const st of steps) {
    const prev = mergedSteps[mergedSteps.length - 1];
    if (prev && prev.type === st.type && prev.target === st.target && prev.actorId === st.actorId) {
      prev.label = `${prev.label} ${st.label}`.trim();
      prev.mutation = st.mutation || prev.mutation;
      prev.weight = Math.max(prev.weight || 1, st.weight || 1);
    } else {
      mergedSteps.push({ ...st });
    }
  }

  // Fallback step if single abstract narrative beat
  if (!mergedSteps.length) {
    mergedSteps.push({
      type: "scene_action",
      pose: "active_walk",
      target: entities[0]?.id || "stage_center",
      actorId: heroId,
      label: rawText.slice(0, 60),
      mutation: null,
      weight: 1.0
    });
  }

  const totalWeight = mergedSteps.reduce((s, st) => s + (st.weight || 1), 0) || 1;
  let cursor = 0;
  return mergedSteps.map((st, idx) => {
    const share = (st.weight || 1) / totalWeight;
    const startNorm = Number(cursor.toFixed(4));
    cursor += share;
    const endNorm = idx === mergedSteps.length - 1 ? 1 : Number(cursor.toFixed(4));
    return {
      stepIndex: idx,
      ...st,
      startNorm,
      endNorm
    };
  });
}

/**
 * Infers rich structured Scene Graph containing nodes, spatial layout, relations, and interaction steps.
 */
export function buildSceneGraphForScene({
  scene = {},
  characters = [],
  prevWorldObjects = null
} = {}) {
  const rawText = scene.narrationText || scene.title || "";
  const norm = normalizeAr(rawText);
  const extracted = extractUniversalEntitiesFromText(rawText);

  const locationType = scene.locationType || "desert";
  const isInterior =
    ["tent_interior", "throne_hall", "room", "kitchen", "office", "mosque"].includes(locationType) ||
    extracted.some((e) => ["bed", "wardrobe", "wall_clock", "sofa", "kitchen", "office"].includes(e.id));

  const environmentId = extracted.find((e) => e.category === "architecture" && ["room", "kitchen", "office", "street", "house", "school", "hospital"].includes(e.id))?.id
    || (isInterior ? "room" : locationType);

  const nodes = [];
  const relations = [];

  // 1. Add Characters to Scene Graph
  const charStates = Array.isArray(scene.characterStates) ? scene.characterStates : [];
  charStates.forEach((st, idx) => {
    const meta = characters.find((c) => c.id === st.characterId) || {};
    const prevObj = prevWorldObjects?.[st.characterId];
    nodes.push({
      id: st.characterId,
      label: st.name || meta.name || st.characterId,
      category: "character",
      subType: meta.archetype || "human",
      assetStatus: "library_ready",
      nx: isInterior ? (idx === 0 ? 0.24 : 0.65) : (idx === 0 ? 0.36 : 0.60),
      ny: isInterior ? 0.69 : 0.76,
      layer: "characters",
      surface: "floor",
      facing: idx === 0 ? 1 : -1,
      scale: 1,
      dress: st.dress || meta.dress || "arab_classical_male",
      state: {
        pose: st.pose || "active_walk",
        expression: st.facialExpression || "neutral",
        wornShirtColor: prevObj?.state?.wornShirtColor || null,
        hasWristwatch: Boolean(prevObj?.state?.hasWristwatch),
        heldItem: prevObj?.state?.heldItem || null
      },
      behaviors: ["walk", "run", "sit", "reach", "grasp", "look_at", "speak"]
    });
  });

  // Ensure bed exists if character wakes up in an interior room
  if (isInterior && /استيقظ|صحا|افاق|نوم/.test(norm) && !extracted.some((e) => e.id === "bed")) {
    extracted.push({
      id: "bed",
      label: "سرير النوم",
      category: "furniture",
      subType: "bed",
      assetStatus: "library_ready",
      color: "#C89B6E",
      visualSpec: { shape: "bed_frame", width: 220, height: 90, placementRule: "floor" },
      behaviors: ["occupiable"],
      state: { occupied: true, inferredSupport: true }
    });
  }

  // Ensure table exists if tabletop props (cup, book, lamp, pen, plate, bottle, key) appear inside a room
  const hasTabletopProp = extracted.some((e) =>
    ["book", "cup", "bottle", "plate", "lamp", "pen", "glasses", "key"].includes(e.id) ||
    (e.id === "wristwatch" && isInterior)
  );
  if (isInterior && hasTabletopProp && !extracted.some((e) => e.id === "table")) {
    extracted.push({
      id: "table",
      label: "طاولة جانبية",
      category: "furniture",
      subType: "surface",
      assetStatus: "library_ready",
      color: "#6D4C3D",
      visualSpec: { shape: "table_surface", width: 145, height: 82, placementRule: "floor" },
      behaviors: ["hold_items"],
      state: { inferredSupport: true }
    });
  }

  // Ensure sun / light shaft enters if window is opened with sunlight mention
  if (/ضوء الشمس|اشعه الشمس|شمس/.test(norm) && !extracted.some((e) => e.id === "sun")) {
    extracted.push({
      id: "sun",
      label: "ضوء الشمس",
      category: "nature",
      subType: "celestial",
      assetStatus: "library_ready",
      color: "#F59E0B",
      visualSpec: { shape: "sun_and_rays", width: 95, height: 95, placementRule: "sky" },
      behaviors: ["beam_through_window"],
      state: { intensity: 1 }
    });
  }

  // 2. Add Physical Objects, Furniture, Vehicles, Nature, Architecture
  let tabletopIndex = 0;
  let proceduralIndex = 0;

  for (const ent of extracted) {
    if (ent.category === "character") continue; // characters handled above

    const prevSaved = prevWorldObjects?.[ent.id];
    const slot = isInterior
      ? (INTERIOR_SLOTS[ent.id] || EXTERIOR_SLOTS[ent.id])
      : (EXTERIOR_SLOTS[ent.id] || INTERIOR_SLOTS[ent.id]);

    let nx = slot?.nx ?? 0.5;
    let ny = slot?.ny ?? 0.68;
    let layer = slot?.layer ?? "midground";
    let surface = slot?.surface ?? ent.visualSpec?.placementRule ?? "floor";
    let parentId = slot?.parentId ?? environmentId;

    if (surface === "tabletop" || (ent.id === "wristwatch" && isInterior) || (ent.id === "phone" && isInterior)) {
      nx = 0.34 + tabletopIndex * 0.045;
      ny = 0.62;
      layer = "tabletop";
      surface = "on_top_of";
      parentId = "table";
      tabletopIndex += 1;
    } else if (ent.id === "shirt_item") {
      nx = 0.54;
      ny = 0.52;
      layer = "inside_furniture";
      surface = "inside";
      parentId = "wardrobe";
    } else if (ent.assetStatus === "procedural") {
      nx = 0.28 + (proceduralIndex % 4) * 0.16;
      ny = surface === "sky" ? 0.22 : 0.64;
      proceduralIndex += 1;
    }

    const mergedState = {
      ...(ent.state || {}),
      ...(prevSaved?.state || {})
    };

    const node = {
      id: ent.id,
      label: ent.label,
      category: ent.category,
      subType: ent.subType,
      assetStatus: ent.assetStatus,
      color: prevSaved?.color || ent.color,
      visualSpec: ent.visualSpec,
      nx,
      ny,
      layer,
      surface,
      parentId,
      state: mergedState,
      behaviors: ent.behaviors || []
    };
    nodes.push(node);

    // Explicit semantic relation
    if (surface === "wall") {
      relations.push({ subject: ent.id, relation: "mounted_on", object: parentId });
    } else if (surface === "on_top_of") {
      relations.push({ subject: ent.id, relation: "on_top_of", object: parentId });
    } else if (surface === "inside") {
      relations.push({ subject: ent.id, relation: "inside", object: parentId });
    } else if (ent.id === "sun" && extracted.some((o) => o.id === "window")) {
      relations.push({ subject: "sun", relation: "enters_through", object: "window" });
    } else if (ent.id === "car" && extracted.some((o) => o.id === "street")) {
      relations.push({ subject: "car", relation: "drives_on", object: "street" });
    } else {
      relations.push({ subject: ent.id, relation: "located_in", object: environmentId });
    }
  }

  // 3. Ordered action steps bound to exact objects
  const interactionSteps = extractOrderedInteractions(rawText, nodes, characters, { isInterior });

  return {
    environmentId,
    isInterior,
    timeOfDay: scene.timeOfDay || (/صباح|فجر|شمس/.test(norm) ? "dawn" : /ليل|مساء/.test(norm) ? "night" : "day"),
    weather: extracted.some((e) => e.id === "rain") ? "rain" : extracted.some((e) => e.id === "snow") ? "snow" : (scene.weather || "clear"),
    nodes,
    relations,
    interactionSteps
  };
}

/**
 * Applies final state mutations from scene N's interaction steps to build persistent
 * world state carried into scene N+1 (broken cups remain broken, worn shirt stays on, etc.).
 */
export function computeEndWorldObjects(sceneGraph, prevWorldObjects = {}) {
  const nextMap = { ...(prevWorldObjects || {}) };
  if (!sceneGraph) return nextMap;

  for (const node of sceneGraph.nodes || []) {
    nextMap[node.id] = {
      id: node.id,
      color: node.color,
      state: { ...(node.state || {}) }
    };
  }

  for (const step of sceneGraph.interactionSteps || []) {
    if (step.mutation && step.mutation.targetId) {
      const tid = step.mutation.targetId;
      const existing = nextMap[tid] || { id: tid, state: {} };
      existing.state = { ...existing.state, ...step.mutation.patch };
      nextMap[tid] = existing;

      // Cross-object state binding (e.g. wearing blue shirt updates hero state)
      if (tid === "shirt_item" && step.mutation.patch.wornBy) {
        const heroKey = step.mutation.patch.wornBy;
        const heroEntry = nextMap[heroKey] || { id: heroKey, state: {} };
        heroEntry.state = {
          ...heroEntry.state,
          wornShirtColor: existing.color || "#2563EB"
        };
        nextMap[heroKey] = heroEntry;
      }
      if (tid === "wristwatch" && step.mutation.patch.wornBy) {
        const heroKey = step.mutation.patch.wornBy;
        const heroEntry = nextMap[heroKey] || { id: heroKey, state: {} };
        heroEntry.state = {
          ...heroEntry.state,
          hasWristwatch: true
        };
        nextMap[heroKey] = heroEntry;
      }
    }
  }

  return nextMap;
}
