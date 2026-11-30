export class ParticlesField {
  constructor(count = 24) {
    this.items = Array.from({ length: count }, (_, idx) => ({
      x: ((idx * 173) % 940) + 70,
      y: ((idx * 293) % 1400) + 180,
      r: (idx % 3 === 0) ? 7 : 4.5,
      accent: idx % 7 === 0,
      phase: idx * 0.7
    }));
  }

  draw(ctx, timeSec, frozen = false) {
    ctx.save();
    for (const p of this.items) {
      const driftX = frozen ? Math.sin(p.phase) * 4 : Math.sin(timeSec * 1.1 + p.phase) * 18;
      const driftY = frozen ? Math.cos(p.phase) * 4 : Math.cos(timeSec * 0.9 + p.phase) * 14;

      ctx.fillStyle = p.accent ? "rgba(234, 88, 12, 0.45)" : "rgba(20, 20, 22, 0.14)";
      ctx.beginPath();
      ctx.arc(p.x + driftX, p.y + driftY, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
