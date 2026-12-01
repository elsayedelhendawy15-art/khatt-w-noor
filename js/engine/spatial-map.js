const MIN_ACTOR_SEPARATION = 1.45;
const WORLD_BOUNDS = { minX: -12, maxX: 12, minZ: -16, maxZ: 4.5 };

export function clampWorld(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/**
 * Exact heightfield matching the 3D terrain meshes in ThreeStage.
 */
export function terrainHeightAt(x = 0, z = 0, locationType = "desert") {
  if (locationType === "tent_interior" || locationType === "mosque") {
    return 0.02;
  }
  if (locationType === "throne_hall") {
    // Raised throne dais at z <= -4.7
    if (z <= -4.7 && Math.abs(x) <= 2.35) return 0.38;
    return -0.02;
  }
  if (locationType === "desert" || locationType === "camp_exterior") {
    if (z < -4) {
      return Math.max(0, Math.sin(x * 0.35 + z * 0.25) * 0.22);
    }
    return 0;
  }
  if (locationType === "valley" || locationType === "mountain_pass") {
    const bank = Math.max(0, (Math.abs(x) - 3.6) * 0.32);
    return clampWorld(bank, 0, 1.4);
  }
  return 0;
}

/**
 * Static and destructible obstacle colliders aligned to exact 3D scene geometry.
 */
export function getLocationObstacles(
  locationType = "desert",
  { gateOpen = false, destroyedObstacles = [] } = {}
) {
  const destroyedSet = new Set(destroyedObstacles || []);
  const obstacles = [];

  if (locationType === "tent_interior") {
    obstacles.push(
      { id: "tent_pole", label: "عمود الخيمة", x: 0, z: 0, radius: 0.35, kind: "pillar", destructible: false },
      { id: "tent_brazier", label: "موقد الإضاءة", x: 0.85, z: 0.5, radius: 0.4, kind: "brazier", destructible: false },
      { id: "tent_wall_back", label: "جدار الخيمة الخلفي", x: 0, z: -3.2, radius: 1.4, kind: "wall", destructible: false }
    );
  } else if (locationType === "mountain_pass") {
    obstacles.push(
      { id: "pass_cliff_left", label: "جرف صخري أيسر", x: -4.1, z: -3.5, radius: 2.1, kind: "cliff", destructible: false },
      { id: "pass_cliff_right", label: "جرف صخري أيمن", x: 4.1, z: -3.5, radius: 2.1, kind: "cliff", destructible: false },
      { id: "pass_blockade", label: "انهيار صخري", x: 0, z: -6.8, radius: 1.5, kind: "wall", destructible: true }
    );
  } else if (locationType === "hidden_city") {
    obstacles.push(
      { id: "hall_col_l", label: "عمود أثري أيسر", x: -2.1, z: -5.5, radius: 0.65, kind: "pillar", destructible: false },
      { id: "hall_col_r", label: "عمود أثري أيمن", x: 2.1, z: -5.5, radius: 0.65, kind: "pillar", destructible: false }
    );
    if (!gateOpen) {
      obstacles.push({
        id: "hidden_gate",
        label: "البوابة الصخرية المغلقة",
        x: 0,
        z: -7.1,
        radius: 1.75,
        kind: "gate",
        destructible: false
      });
    }
  } else if (locationType === "throne_hall") {
    obstacles.push(
      { id: "throne_seat", label: "منصة العرش", x: 0, z: -6.8, radius: 1.25, kind: "throne", destructible: false },
      { id: "throne_col_l", label: "عمود القاعة الأيسر", x: -4.2, z: -2, radius: 0.65, kind: "pillar", destructible: false },
      { id: "throne_col_r", label: "عمود القاعة الأيمن", x: 4.2, z: -2, radius: 0.65, kind: "pillar", destructible: false }
    );
  } else if (locationType === "battlefield") {
    obstacles.push(
      { id: "battle_barricade_c", label: "متراس المعركة", x: 0.1, z: -2.8, radius: 1.05, kind: "wall", destructible: true },
      { id: "battle_rock_l", label: "صخور الميمنة", x: -3.6, z: -3.8, radius: 1.1, kind: "rock", destructible: false },
      { id: "battle_rock_r", label: "صخور الميسرة", x: 3.6, z: -3.8, radius: 1.1, kind: "rock", destructible: false }
    );
  } else if (locationType === "valley") {
    obstacles.push(
      { id: "valley_boulder_l", label: "صخرة الوادي", x: -3.4, z: -2.5, radius: 1.1, kind: "rock", destructible: false },
      { id: "valley_boulder_r", label: "صخرة الوادي", x: 3.5, z: -3.5, radius: 1.1, kind: "rock", destructible: false }
    );
  } else if (locationType === "city") {
    obstacles.push(
      { id: "city_wall_seg", label: "سور قديم", x: 0, z: -6.2, radius: 1.4, kind: "wall", destructible: true }
    );
  }

  return obstacles.map((obs) => ({
    ...obs,
    destroyed: destroyedSet.has(obs.id)
  }));
}

/**
 * Steers a waypoint around active solid obstacles so paths remain collision-free.
 */
function avoidObstacles(x, z, obstacles = [], clearance = 0.75) {
  let outX = clampWorld(x, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
  let outZ = clampWorld(z, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);

  for (const obs of obstacles) {
    if (obs.destroyed) continue;
    const minDist = obs.radius + clearance;
    const dx = outX - obs.x;
    const dz = outZ - obs.z;
    const dist = Math.hypot(dx, dz) || 0.001;
    if (dist < minDist) {
      const push = minDist - dist;
      outX += (dx / dist) * push;
      outZ += (dz / dist) * push;
    }
  }

  return {
    x: Number(clampWorld(outX, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX).toFixed(2)),
    z: Number(clampWorld(outZ, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ).toFixed(2))
  };
}

function blockingToCoords(blocking = "center", role = "protagonist", index = 0) {
  if (blocking === "left") return { x: -1.35, z: 0.1 };
  if (blocking === "right") return { x: 1.35, z: -0.25 };
  if (blocking === "background") return { x: (index % 2 ? 1 : -1) * 1.1, z: -2.2 };
  if (role === "antagonist" || role === "guard") return { x: 1.4, z: -0.45 };
  if (role === "mentor") return { x: 1.3, z: -0.25 };
  return { x: 0, z: 0.1 };
}

/**
 * Resolves overlap between actors in the 3D scene while respecting terrain obstacles.
 */
export function resolveActorSeparations(positions = [], obstacles = []) {
  const result = positions.map((p) => ({ ...p }));

  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < result.length; i++) {
      for (let j = i + 1; j < result.length; j++) {
        const a = result[i];
        const b = result[j];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz) || 0.001;
        if (dist < MIN_ACTOR_SEPARATION) {
          const halfPush = (MIN_ACTOR_SEPARATION - dist) * 0.52;
          const nx = dx / dist;
          const nz = dz / dist;
          a.x -= nx * halfPush;
          a.z -= nz * halfPush;
          b.x += nx * halfPush;
          b.z += nz * halfPush;
        }
      }
      const steered = avoidObstacles(result[i].x, result[i].z, obstacles, 0.55);
      result[i].x = steered.x;
      result[i].z = steered.z;
    }
  }
  return result;
}

/**
 * Generates an integrated 3D Spatial Plan OR Battlefield Tactical Map bound to world coordinates.
 */
export function computeSceneSpatialPlan({
  scene = {},
  sceneIndex = 0,
  characters = [],
  prevMemory = null
} = {}) {
  const locationType = scene.locationType || "desert";
  const destroyedObstacles = [...(prevMemory?.destroyedObstacles || [])];
  const obstacles = getLocationObstacles(locationType, {
    gateOpen: Boolean(scene.gateOpen),
    destroyedObstacles
  });

  // Detect destruction events in this scene
  const textNorm = String(scene.narrationText || "").replace(/[*/{}]/g, " ");
  const hasDestruction =
    /تدمير|تحطم|انفجار|انهيار|تنهار|يسقط الجدار|تحطيم/.test(textNorm) ||
    (scene.vfx || []).some((v) => /explosion|debris/.test(String(v)));

  if (hasDestruction) {
    const firstDestructible = obstacles.find((o) => o.destructible && !o.destroyed);
    if (firstDestructible) {
      firstDestructible.destroyed = true;
      if (!destroyedObstacles.includes(firstDestructible.id)) {
        destroyedObstacles.push(firstDestructible.id);
      }
    }
  }

  const isCalmAftermath =
    /بعد هدوء|يستريح|يلتقط انفاسه|يتامل الفجر|نهايه المعرك/.test(textNorm) ||
    scene.emotionCategory === "sadness" ||
    scene.emotionCategory === "awakening" ||
    scene.characterStates?.some((st) => st.pose === "sit_rest");

  const isBattle =
    !isCalmAftermath &&
    (locationType === "battlefield" ||
      (scene.emotionCategory === "confrontation" &&
        (/معركة|قتال|هجوم|جيش|حراس|مواجهة|اشتباك|قصف|انفجار/.test(textNorm) ||
          (scene.characterStates?.length || 0) >= 2)));

  const entryPoint =
    locationType === "tent_interior"
      ? { x: -2.4, z: 1.4, label: "مدخل الخيمة" }
      : locationType === "mountain_pass"
      ? { x: -0.4, z: 3.4, label: "مدخل الممر" }
      : locationType === "hidden_city"
      ? { x: 0, z: 2.8, label: "عتبة البوابة" }
      : { x: -3.2, z: 1.6, label: "نقطة الدخول" };

  const exitPoint =
    locationType === "hidden_city"
      ? { x: 0, z: -7.5, label: "بوابة المدينة" }
      : locationType === "throne_hall"
      ? { x: 0, z: -5.4, label: "منصة العرش" }
      : { x: 3.4, z: -2.8, label: "مسار الخروج" };

  const states = Array.isArray(scene.characterStates) ? scene.characterStates : [];
  const rawActors = states.map((st, idx) => {
    const charMeta = characters.find((c) => c.id === st.characterId) || {};
    const prevActorPos = prevMemory?.actorPositions?.[st.characterId];
    const base = blockingToCoords(st.blocking, charMeta.role, idx);

    let startX = base.x;
    let startZ = base.z;
    let endX = base.x;
    let endZ = base.z;

    if (isBattle) {
      const isHostile = charMeta.role === "antagonist" || charMeta.role === "guard" || idx > 0;
      startX = isHostile ? 2.1 + (idx - 1) * 0.8 : -2.2;
      startZ = isHostile ? -0.9 - (idx - 1) * 0.5 : 0.4;
      endX = isHostile ? 1.05 : -1.05;
      endZ = isHostile ? -0.35 : -0.15;
    } else if (/active_walk|run_sprint|war_charge|jump_leap/.test(st.pose || "")) {
      startX = prevActorPos && prevMemory?.locationType === locationType ? prevActorPos.x : base.x - 1.35;
      startZ = base.z + 0.6;
      endX = base.x + 1.15;
      endZ = base.z - 0.5;
    } else if (st.pose === "dodge_evade") {
      startX = base.x;
      startZ = base.z;
      endX = base.x - 1.25;
      endZ = base.z + 0.45;
    } else if (st.pose === "interact_object") {
      startX = base.x;
      startZ = base.z + 0.4;
      endX = 0.35;
      endZ = locationType === "hidden_city" ? -2.8 : -0.65;
    } else if (prevActorPos && prevMemory?.locationType === locationType) {
      startX = prevActorPos.x;
      startZ = prevActorPos.z;
    }

    const startSteered = avoidObstacles(startX, startZ, obstacles);
    const endSteered = avoidObstacles(endX, endZ, obstacles);
    const midSteered = avoidObstacles(
      (startSteered.x + endSteered.x) * 0.5,
      (startSteered.z + endSteered.z) * 0.5,
      obstacles
    );

    const team =
      charMeta.role === "antagonist" || charMeta.role === "guard" ? "teamB" : "teamA";

    return {
      characterId: st.characterId,
      name: st.name || charMeta.name || st.characterId,
      role: charMeta.role || (idx === 0 ? "protagonist" : "companion"),
      team,
      pose: st.pose,
      x: startSteered.x,
      z: startSteered.z,
      y: terrainHeightAt(startSteered.x, startSteered.z, locationType),
      waypoints: [
        { ...startSteered, y: terrainHeightAt(startSteered.x, startSteered.z, locationType) },
        { ...midSteered, y: terrainHeightAt(midSteered.x, midSteered.z, locationType) },
        { ...endSteered, y: terrainHeightAt(endSteered.x, endSteered.z, locationType) }
      ]
    };
  });

  // Resolve end-point actor overlaps
  const separatedEnds = resolveActorSeparations(
    rawActors.map((a) => ({
      characterId: a.characterId,
      x: a.waypoints[2].x,
      z: a.waypoints[2].z
    })),
    obstacles
  );
  rawActors.forEach((actor, idx) => {
    const end = separatedEnds[idx];
    if (end) {
      actor.waypoints[2] = {
        x: end.x,
        z: end.z,
        y: terrainHeightAt(end.x, end.z, locationType)
      };
    }
  });

  // Optional Battlefield Tactical Overlay data
  let battleMap = null;
  if (isBattle) {
    const units = [
      ...rawActors.map((a) => ({
        id: a.characterId,
        label: a.name,
        team: a.team,
        role: a.role === "antagonist" ? "commander" : "hero",
        x: a.waypoints[0].x,
        z: a.waypoints[0].z,
        targetX: a.waypoints[2].x,
        targetZ: a.waypoints[2].z
      })),
      {
        id: "guard_unit_1",
        label: "حارس 1",
        team: "teamB",
        role: "soldier",
        x: 2.3,
        z: -1.65,
        targetX: 1.55,
        targetZ: -1.1
      },
      {
        id: "guard_unit_2",
        label: "حارس 2",
        team: "teamB",
        role: "soldier",
        x: 2.75,
        z: -2.25,
        targetX: 1.95,
        targetZ: -1.65
      },
      {
        id: "guard_unit_3",
        label: "رماة الحراسة",
        team: "teamB",
        role: "archer",
        x: 3.1,
        z: -2.9,
        targetX: 2.6,
        targetZ: -2.5
      }
    ];

    battleMap = {
      active: true,
      sceneIndex,
      teamA: { name: "البطل والفريق", color: "#3b82f6", flank: "left" },
      teamB: { name: "الخصوم والحراس", color: "#ef4444", flank: "right" },
      units,
      clashPoints: [{ x: 0.0, z: -0.35, label: "نقطة الاشتباك الرئيسية" }],
      attackVectors: [
        { from: { x: -2.2, z: 0.4 }, to: { x: 0.0, z: -0.35 }, team: "teamA" }
      ],
      defenseVectors: [
        { from: { x: 2.3, z: -1.6 }, to: { x: 0.5, z: -0.5 }, team: "teamB" }
      ]
    };
  }

  return {
    sceneId: scene.sceneId,
    locationType,
    isBattle,
    entryPoint,
    exitPoint,
    obstacles,
    destroyedObstacles,
    actorTracks: rawActors,
    battleMap
  };
}

/**
 * Interactive 2D top-down tactical visualizer driven by exact 3D world (X, Z) coordinates.
 */
export function renderSpatialMapCanvas(canvas, spatialPlan, liveBodies = [], progress = 0) {
  if (!canvas || !spatialPlan) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const w = canvas.width || 420;
  const h = canvas.height || 260;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#070b14";
  ctx.fillRect(0, 0, w, h);

  // World coordinate transform (X: [-7..7], Z: [-10..5])
  const mapX = (wx) => ((wx + 7) / 14) * (w - 36) + 18;
  const mapY = (wz) => ((wz + 10) / 15) * (h - 36) + 18;

  // Draw coordinate grid
  ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
  ctx.lineWidth = 1;
  for (let gx = -6; gx <= 6; gx += 2) {
    ctx.beginPath();
    ctx.moveTo(mapX(gx), 12);
    ctx.lineTo(mapX(gx), h - 12);
    ctx.stroke();
  }
  for (let gz = -10; gz <= 4; gz += 2) {
    ctx.beginPath();
    ctx.moveTo(12, mapY(gz));
    ctx.lineTo(w - 12, mapY(gz));
    ctx.stroke();
  }

  // Draw obstacles
  for (const obs of spatialPlan.obstacles || []) {
    const ox = mapX(obs.x);
    const oy = mapY(obs.z);
    const r = Math.max(7, obs.radius * 12);
    ctx.save();
    ctx.fillStyle = obs.destroyed ? "rgba(239, 68, 68, 0.18)" : "rgba(148, 163, 184, 0.35)";
    ctx.strokeStyle = obs.destroyed ? "#ef4444" : "#cbd5e1";
    ctx.setLineDash(obs.destroyed ? [3, 3] : []);
    ctx.beginPath();
    ctx.arc(ox, oy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#94a3b8";
    ctx.font = '10px "IBM Plex Sans Arabic", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(obs.destroyed ? `${obs.label} (مهدّم)` : obs.label, ox, oy + r + 11);
    ctx.restore();
  }

  // Draw entry / exit markers
  if (spatialPlan.entryPoint) {
    const ex = mapX(spatialPlan.entryPoint.x);
    const ey = mapY(spatialPlan.entryPoint.z);
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(ex - 4, ey - 4, 8, 8);
    ctx.font = '10px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText("دخول", ex, ey - 8);
  }
  if (spatialPlan.exitPoint) {
    const xx = mapX(spatialPlan.exitPoint.x);
    const xy = mapY(spatialPlan.exitPoint.z);
    ctx.fillStyle = "#eab308";
    ctx.fillRect(xx - 4, xy - 4, 8, 8);
    ctx.font = '10px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText("خروج", xx, xy - 8);
  }

  // Draw battle vectors & clash points if tactical battle map is active
  if (spatialPlan.battleMap?.active) {
    const bm = spatialPlan.battleMap;
    for (const vec of [...(bm.attackVectors || []), ...(bm.defenseVectors || [])]) {
      ctx.save();
      ctx.strokeStyle = vec.team === "teamA" ? "#3b82f6" : "#ef4444";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(mapX(vec.from.x), mapY(vec.from.z));
      ctx.lineTo(mapX(vec.to.x), mapY(vec.to.z));
      ctx.stroke();
      ctx.restore();
    }

    for (const cp of bm.clashPoints || []) {
      const cx = mapX(cp.x);
      const cy = mapY(cp.z);
      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#fdba74";
      ctx.font = '10px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText("اشتباك", cx, cy - 14);
    }

    for (const unit of bm.units || []) {
      const ux = mapX(unit.x + (unit.targetX - unit.x) * progress);
      const uy = mapY(unit.z + (unit.targetZ - unit.z) * progress);
      ctx.fillStyle = unit.team === "teamA" ? "#3b82f6" : "#ef4444";
      ctx.beginPath();
      ctx.arc(ux, uy, unit.role === "hero" || unit.role === "commander" ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Draw actor waypoint tracks & live 3D coordinates
  for (const track of spatialPlan.actorTracks || []) {
    const pts = track.waypoints || [];
    if (pts.length >= 2) {
      ctx.save();
      ctx.strokeStyle = track.team === "teamB" ? "#f87171" : "#fb923c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      pts.forEach((p, i) => {
        const px = mapX(p.x);
        const py = mapY(p.z);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    }

    const cur =
      pts.length >= 3
        ? {
            x: pts[0].x + (pts[2].x - pts[0].x) * progress,
            z: pts[0].z + (pts[2].z - pts[0].z) * progress
          }
        : { x: track.x, z: track.z };

    const px = mapX(cur.x);
    const py = mapY(cur.z);
    ctx.fillStyle = track.team === "teamB" ? "#ef4444" : "#ee7b30";
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.font = '600 10px "IBM Plex Sans Arabic", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(track.name || track.characterId, px, py - 10);
  }

  // Draw live physics debris / interactive bodies
  for (const body of liveBodies || []) {
    if (!body.active) continue;
    const bx = mapX(body.x);
    const bz = mapY(body.z);
    ctx.fillStyle = body.kind === "debris" ? "#facc15" : "#38bdf8";
    ctx.fillRect(bx - 3, bz - 3, 6, 6);
  }
}
