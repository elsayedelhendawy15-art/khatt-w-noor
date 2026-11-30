function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

export class ParticleSystem {
  constructor(maxParticles = 42) {
    this.maxParticles = maxParticles;
    this.particles = [];
    this.lastTime = null;
    this.seed(1080, 1920);
  }

  seed(width = 1080, height = 1920) {
    this.particles = Array.from({ length: this.maxParticles }, (_, i) => ({
      x: (((i * 173 + 59) % 100) / 100) * width,
      y: (((i * 293 + 83) % 100) / 100) * height,
      r: 1.8 + (i % 4) * 1.1,
      vx: -25 - (i % 5) * 14,
      vy: -12 + (i % 7) * 5,
      phase: i * 0.65,
      alpha: 0.25 + (i % 5) * 0.1
    }));
  }

  getMode(beat, isDark) {
    const pose = beat?.pose || "active_walk";
    const text = String(beat?.text || "");
    if (pose === "war_charge" || pose === "sword_salute" || /هجوم|سيف|معركة|نار/.test(text)) {
      return "embers";
    }
    if (pose === "awakening_light" || pose === "victory_raise" || /نور|فجر|نصر|أمل/.test(text)) {
      return "sparks";
    }
    if (/صحراء|رمال|قائد|جيش/.test(text)) {
      return "sand_drift";
    }
    return isDark ? "star_motes" : "ambient_dust";
  }

  updateAndRender(ctx, beat, options = {}) {
    if (!ctx) return;
    const {
      width = 1080,
      height = 1920,
      timeSec = 0,
      isDark = false,
      accent = "#EE7B30",
      ink = "#181310",
      unitScale = 1
    } = options;

    if (!this.particles.length) {
      this.seed(width, height);
    }

    const dt =
      this.lastTime === null
        ? 0.016
        : Math.max(0.001, Math.min(0.05, Math.abs(timeSec - this.lastTime) || 0.016));
    this.lastTime = timeSec;

    const mode = this.getMode(beat, isDark);
    const u = Math.max(0.4, unitScale);

    ctx.save();
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      let speedX = p.vx;
      let speedY = p.vy;

      if (mode === "embers") {
        speedX = -130 - (i % 4) * 35;
        speedY = -55 + Math.sin(timeSec * 4 + p.phase) * 28;
      } else if (mode === "sparks") {
        speedX = -22 + Math.cos(timeSec * 2.2 + p.phase) * 24;
        speedY = -48 - (i % 3) * 14;
      } else if (mode === "sand_drift") {
        speedX = -95 - (i % 5) * 22;
        speedY = 8 + Math.sin(timeSec * 2 + p.phase) * 10;
      } else if (mode === "star_motes") {
        speedX = -10;
        speedY = -6 + Math.cos(timeSec * 1.5 + p.phase) * 6;
      } else {
        speedX = -24;
        speedY = -10 + Math.sin(timeSec * 1.8 + p.phase) * 8;
      }

      p.x += speedX * dt * u;
      p.y += speedY * dt * u;

      if (p.x < -20 * u) p.x = width + 20 * u;
      if (p.x > width + 20 * u) p.x = -20 * u;
      if (p.y < -20 * u) p.y = height + 20 * u;
      if (p.y > height + 20 * u) p.y = -20 * u;

      const pulse = 0.55 + 0.45 * Math.sin(timeSec * 3.2 + p.phase);
      ctx.globalAlpha = clamp01(p.alpha * pulse * (mode === "embers" || mode === "sparks" ? 1.15 : 0.75));

      if (mode === "embers" || mode === "sparks") {
        ctx.fillStyle = accent;
      } else if (mode === "sand_drift") {
        ctx.fillStyle = isDark ? "#D9B382" : "#B98B52";
      } else {
        ctx.fillStyle = isDark ? "#F3E8DA" : ink;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.2, p.r * u), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
