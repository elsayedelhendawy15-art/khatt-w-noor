export function easeInOutCubic(t) {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutBack(t) {
  const x = Math.max(0, Math.min(1, t));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export class Camera {
  constructor(width = 1080, height = 1920) {
    this.width = width;
    this.height = height;
    this.unit = Math.min(width / 720, height / 900);
    this.reset();
  }

  setViewport(width, height) {
    this.width = width;
    this.height = height;
    this.unit = Math.min(width / 720, height / 900);
  }

  reset() {
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.tilt = 0;
    this.shakeX = 0;
    this.shakeY = 0;
  }

  update(progress, style = "zoom_in", options = {}) {
    const p = Math.max(0, Math.min(1, progress));
    const e = easeInOutCubic(p);
    const u = this.unit;
    const shakeAmp = (options.shake || 0) * u;

    switch (style) {
      case "zoom_in":
        this.zoom = 1 + e * 0.14;
        this.panX = 0;
        this.panY = -e * 28 * u;
        this.tilt = Math.sin(e * Math.PI) * 0.008;
        break;
      case "pan_left":
        this.zoom = 1.08;
        this.panX = (0.5 - e) * 75 * u;
        this.panY = -12 * u;
        this.tilt = -0.006;
        break;
      case "pan_right":
        this.zoom = 1.08;
        this.panX = (e - 0.5) * 75 * u;
        this.panY = -12 * u;
        this.tilt = 0.006;
        break;
      case "dramatic_pull":
        this.zoom = 1.18 - e * 0.14;
        this.panX = 0;
        this.panY = (e - 0.5) * 24 * u;
        this.tilt = 0;
        break;
      case "punch_in": {
        const pop = easeOutBack(Math.min(1, p * 1.35));
        this.zoom = 1 + pop * 0.16;
        this.panX = (options.offsetX || 0) * pop * u;
        this.panY = (options.offsetY || -18) * pop * u;
        this.tilt = Math.sin(p * Math.PI * 2) * 0.005;
        break;
      }
      default:
        this.zoom = 1.02 + Math.sin(e * Math.PI) * 0.06;
        this.panX = Math.sin(e * Math.PI * 2) * 14 * u;
        this.panY = 0;
        this.tilt = 0;
        break;
    }

    if (shakeAmp > 0) {
      const decay = 1 - p * 0.7;
      this.shakeX = Math.sin(p * Math.PI * 14) * shakeAmp * decay;
      this.shakeY = Math.cos(p * Math.PI * 11) * shakeAmp * 0.65 * decay;
    } else {
      this.shakeX = 0;
      this.shakeY = 0;
    }
  }

  apply(ctx) {
    const cx = this.width / 2;
    const cy = this.height / 2;
    ctx.save();
    ctx.translate(cx + this.panX + this.shakeX, cy + this.panY + this.shakeY);
    ctx.rotate(this.tilt);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-cx, -cy);
  }

  restore(ctx) {
    ctx.restore();
  }
}
