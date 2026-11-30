export class ParticlesField {
  constructor(count = 34, width = 1080, height = 1920) {
    this.width = width;
    this.height = height;
    this.unit = Math.min(width / 720, height / 900);
    this.count = count;
    this.rebuild(count);
  }

  rebuild(count = this.count) {
    this.count = count;
    this.items = Array.from({ length: count }, (_, idx) => {
      const rx = ((idx * 197 + 73) % 1000) / 1000;
      const ry = ((idx * 311 + 137) % 1000) / 1000;
      return {
        rx,
        ry,
        size: idx % 4 === 0 ? 11 : idx % 2 === 0 ? 7 : 4.5,
        accent: idx % 6 === 0,
        ring: idx % 9 === 0,
        phase: idx * 0.65
      };
    });
  }

  setViewport(width, height) {
    this.width = width;
    this.height = height;
    this.unit = Math.min(width / 720, height / 900);
  }

  draw(ctx, timeSec, frozen = false, options = {}) {
    const u = this.unit;
    const isDark = Boolean(options.dark);
    const baseStroke = isDark ? "rgba(241, 230, 216, 0.22)" : "rgba(20, 20, 22, 0.16)";
    const baseFill = isDark ? "rgba(241, 230, 216, 0.2)" : "rgba(20, 20, 22, 0.16)";
    const accentStroke = "rgba(234, 88, 12, 0.45)";
    const accentFill = "rgba(234, 88, 12, 0.5)";

    ctx.save();
    for (const p of this.items) {
      const speed = frozen ? 0.15 : 1.15;
      const ampX = (frozen ? 3 : 22) * u;
      const ampY = (frozen ? 3 : 16) * u;

      const baseX = this.width * (0.07 + p.rx * 0.86);
      const baseY = this.height * (0.08 + p.ry * 0.76);

      const x = baseX + Math.sin(timeSec * speed + p.phase) * ampX;
      const y = baseY + Math.cos(timeSec * (speed * 0.85) + p.phase) * ampY;
      const r = p.size * u;

      if (p.ring) {
        ctx.strokeStyle = p.accent ? accentStroke : baseStroke;
        ctx.lineWidth = 2.4 * u;
        ctx.beginPath();
        ctx.arc(x, y, r * 1.3, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.accent ? accentFill : baseFill;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
