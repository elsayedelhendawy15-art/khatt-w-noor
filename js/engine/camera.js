export class Camera {
  constructor(width = 1080, height = 1920) {
    this.width = width;
    this.height = height;
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
  }

  update(progress, motionStyle = "gentle_zoom") {
    const t = Math.max(0, Math.min(1, progress));
    const smooth = t * t * (3 - 2 * t);

    switch (motionStyle) {
      case "zoom_in":
        this.zoom = 1 + smooth * 0.12;
        this.panX = 0;
        this.panY = -smooth * 24;
        break;
      case "pan_right":
        this.zoom = 1.05;
        this.panX = (smooth - 0.5) * 70;
        this.panY = 0;
        break;
      case "slow_pull":
        this.zoom = 1.12 - smooth * 0.09;
        this.panX = 0;
        this.panY = (0.5 - smooth) * 20;
        break;
      default:
        this.zoom = 1 + Math.sin(smooth * Math.PI) * 0.05;
        this.panX = Math.sin(smooth * Math.PI * 2) * 12;
        this.panY = 0;
        break;
    }
  }

  apply(ctx) {
    ctx.save();
    ctx.translate(this.width / 2 + this.panX, this.height / 2 + this.panY);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.width / 2, -this.height / 2);
  }

  restore(ctx) {
    ctx.restore();
  }
}
