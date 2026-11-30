function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function lerp(a, b, t) {
  return a + (b - a) * clamp01(t);
}

function easeInOutCubic(x) {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(x) {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 3);
}

export class CameraRig {
  constructor() {
    this.current = {
      scale: 1,
      panX: 0,
      panY: 0,
      shakeX: 0,
      shakeY: 0,
      fovOffset: 0
    };
    this.initialized = false;
  }

  reset() {
    this.current.scale = 1;
    this.current.panX = 0;
    this.current.panY = 0;
    this.current.shakeX = 0;
    this.current.shakeY = 0;
    this.current.fovOffset = 0;
    this.initialized = false;
  }

  update(beat, localTime, globalTime, unitScale = 1, dt = 0.016) {
    const dur = Math.max(0.5, Number(beat?.d || 2.5));
    const p = easeInOutCubic(localTime / dur);
    const camType = beat?.camera || "zoom_in";
    const u = Math.max(0.4, unitScale);

    let targetScale = 1.0;
    let targetPanX = 0;
    let targetPanY = 0;
    let targetFovOffset = 0;

    if (camType === "zoom_in") {
      targetScale = 1.0 + 0.09 * p;
      targetPanY = -12 * u * p;
      targetFovOffset = -2.5 * p;
    } else if (camType === "punch_in") {
      const k = easeOutCubic(clamp01(localTime / Math.min(0.85, dur * 0.42)));
      targetScale = 1.0 + 0.16 * k;
      targetFovOffset = -4.5 * k;
    } else if (camType === "pan_left") {
      targetScale = 1.06;
      targetPanX = -64 * u * (p - 0.5);
    } else if (camType === "pan_right") {
      targetScale = 1.06;
      targetPanX = 64 * u * (p - 0.5);
    } else if (camType === "dramatic_pull") {
      targetScale = 1.12 - 0.1 * p;
      targetPanY = -16 * u * p;
      targetFovOffset = 3.5 * p;
    }

    const shakeAmp = Number(beat?.shake || 0);
    const decay = Math.max(0, 1 - localTime / Math.max(0.6, dur * 0.65));
    const shakeX = shakeAmp > 0 ? Math.sin(globalTime * 36) * shakeAmp * decay : 0;
    const shakeY = shakeAmp > 0 ? Math.cos(globalTime * 31) * shakeAmp * 0.65 * decay : 0;

    const smooth = 1 - Math.exp(-Math.max(0.001, Math.min(0.05, dt)) * 12);

    if (!this.initialized) {
      this.current.scale = targetScale;
      this.current.panX = targetPanX;
      this.current.panY = targetPanY;
      this.current.fovOffset = targetFovOffset;
      this.initialized = true;
    } else {
      this.current.scale = lerp(this.current.scale, targetScale, smooth);
      this.current.panX = lerp(this.current.panX, targetPanX, smooth);
      this.current.panY = lerp(this.current.panY, targetPanY, smooth);
      this.current.fovOffset = lerp(this.current.fovOffset, targetFovOffset, smooth);
    }

    this.current.shakeX = shakeX;
    this.current.shakeY = shakeY;

    return {
      scale: this.current.scale,
      panX: this.current.panX + shakeX,
      panY: this.current.panY + shakeY,
      fovOffset: this.current.fovOffset
    };
  }
}
