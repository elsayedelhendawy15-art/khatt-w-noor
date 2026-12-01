const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);

/**
 * Computes cinematic camera & stage composition:
 * - Adapts hero scale so characters command 34%–52% of frame height (never tiny stick dots!)
 * - Computes balanced horizon/groundY for 9:16 portrait, 16:9 landscape, 1:1 square
 * - Tracks active actor + target object for smooth focal framing and rule-of-thirds blocking
 */
export function computeCinematicComposition({
  width = 1080,
  height = 1920,
  beat = {},
  sceneGraph = {},
  evalState = {},
  phase = 0,
  timeSec = 0,
  cameraOffset = {}
} = {}) {
  const isPortrait = height > width;
  const shot = String(beat.shotType || "medium_shot").toLowerCase();
  const move = String(beat.cameraMovement || "dolly_in").toLowerCase();
  const angle = String(beat.cameraAngle || "eye_level").toLowerCase();

  // Unified anatomical visual unit (aligned with reference proportions)
  const u = Math.min(width / 720, height / (isPortrait ? 1040 : 820));

  // Ground line Y tuned to aspect ratio so interior rooms & streetscapes never feel cramped
  const groundRatio = sceneGraph.isInterior
    ? isPortrait ? 0.72 : 0.76
    : isPortrait ? 0.745 : 0.79;
  const horizonY = height * groundRatio;

  // Target character screen-presence multiplier by shot type:
  // A medium shot places the protagonist cleanly at ~37%–46% of viewport height
  let charScale = isPortrait ? 1.72 : 1.26;
  let zoomBase = 1.0;

  if (shot === "extreme_close_up") {
    charScale *= 1.32;
    zoomBase = 1.36;
  } else if (shot === "close_up" || shot === "medium_close") {
    charScale *= 1.16;
    zoomBase = 1.18;
  } else if (shot === "over_the_shoulder") {
    charScale *= 1.08;
    zoomBase = 1.10;
  } else if (shot === "wide_shot" || shot === "wide_establishing" || shot === "establishing_shot" || shot === "dramatic_wide") {
    charScale *= 0.88;
    zoomBase = 0.94;
  } else if (shot === "tracking_shot" || shot === "tracking_follow") {
    charScale *= 1.02;
    zoomBase = 1.04;
  }

  // Dynamic camera movement
  const dollyDelta =
    /dolly_in|zoom_in|punch_in/.test(move)
      ? 0.08 * phase
      : /dolly_out|dramatic_pull/.test(move)
      ? -0.06 * phase
      : 0;
  const zoom = clamp(zoomBase + dollyDelta + (Number(cameraOffset?.fovOffset) || 0) * 0.015, 0.86, 1.42);

  // Focal point follows protagonist & active interaction object smoothly (instead of rigid center zoom!)
  const chars = Object.values(evalState.characters || {});
  const hero = chars[0];
  const activeStep = evalState.activeStep;
  const activeTarget = activeStep?.target ? evalState.objects?.[activeStep.target] : null;

  let targetFocusX = width * 0.5;
  let targetFocusY = horizonY - 140 * u;

  if (hero) {
    const heroPxX = hero.nx * width;
    const heroPxY = hero.ny * height - 120 * u;
    if (activeTarget && Number.isFinite(activeTarget.nx)) {
      const objPxX = activeTarget.nx * width;
      const objPxY = activeTarget.ny * height;
      targetFocusX = lerp(heroPxX, objPxX, 0.32);
      targetFocusY = lerp(heroPxY, objPxY, 0.25);
    } else {
      targetFocusX = lerp(width * 0.5, heroPxX, 0.52);
      targetFocusY = heroPxY;
    }
  }

  // Clamp camera focus so walls/edges don't clip excessively past frame boundaries when zoomed
  const maxPanMarginX = width * 0.14;
  const focusX = clamp(targetFocusX, width * 0.5 - maxPanMarginX, width * 0.5 + maxPanMarginX);
  const focusY = clamp(targetFocusY, height * 0.36, height * 0.68);

  const panDirection =
    /pan_right/.test(move)
      ? (0.5 - phase) * 52 * u
      : /pan_left/.test(move)
      ? (phase - 0.5) * 52 * u
      : 0;

  const angleY =
    angle === "low_angle"
      ? 18 * u
      : angle === "high_angle"
      ? -18 * u
      : 0;

  const isActionShake = beat.pose === "fall_impact" || beat.pose === "war_charge" || /thunder|explosion|impact/.test(String(beat.vfx || ""));
  const shakeAmp = isActionShake ? 3.5 * u : 1.1 * u;
  const shakeX = Math.sin(timeSec * (isActionShake ? 19 : 2.1)) * shakeAmp;
  const shakeY = Math.cos(timeSec * (isActionShake ? 23 : 2.7)) * shakeAmp * 0.7;

  const panX = panDirection + (Number(cameraOffset?.panX) || 0) + shakeX;
  const panY = angleY + (Number(cameraOffset?.panY) || 0) + shakeY;

  return {
    u,
    isPortrait,
    horizonY,
    charScale,
    zoom,
    focusX,
    focusY,
    panX,
    panY,
    shotType: shot,
    cameraAngle: angle
  };
}
