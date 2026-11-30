export class ParticlesField {
  constructor(count = 34) {
    this.items = Array.from({ length: count }, (_, idx) => ({
      x: ((idx * 197) % 920) + 80,
      y: ((idx * 311) % 1350) + 160,
      size: idx % 4 === 0 ? 11 : idx % 2 === 0 ? 7 : 4.5,
      accent: idx % 6 === 0,
      ring: idx % 9 === 0,
      phase: idx * 0.65
    }));
  }

  draw(ctx, timeSec, frozen = false) {
    ctx.save();
    for (const p of this.items) {
      const speed = frozen ? 0.15 : 1.15;
      const ampX = frozen ? 3 : 22;
      const ampY = frozen ? 3 : 16;

      const x = p.x + Math.sin(timeSec * speed + p.phase) * ampX;
      const y = p.y + Math.cos(timeSec * (speed * 0.85) + p.phase) * ampY;

      if (p.ring) {
        ctx.strokeStyle = p.accent ? "rgba(234, 88, 12, 0.45)" : "rgba(20, 20, 22, 0.16)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, p.size * 1.3, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.accent ? "rgba(234, 88, 12, 0.5)" : "rgba(20, 20, 22, 0.16)";
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
