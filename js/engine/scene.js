import { Camera } from "./camera.js";
import { CharacterRig } from "./character.js";
import { ParticlesField } from "./particles.js";

export class SceneEngine {
  constructor(canvas, subtitleEl) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.subtitleEl = subtitleEl;
    this.camera = new Camera(canvas.width, canvas.height);
    this.character = new CharacterRig();
    this.particles = new ParticlesField(24);
  }

  renderBackground() {
    const { ctx, canvas } = this;
    ctx.save();
    ctx.fillStyle = "#f6f1e7";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // إطار ورقي هادئ يبرز الطابع التحريري
    ctx.strokeStyle = "rgba(20, 20, 22, 0.14)";
    ctx.lineWidth = 4;
    ctx.strokeRect(44, 44, canvas.width - 88, canvas.height - 88);
    ctx.restore();
  }

  renderSubtitle(scene, isLastScene) {
    if (!scene) {
      this.subtitleEl.innerHTML = "";
      return;
    }

    const text = scene.text || "";
    const accent = (scene.accentWord || "").trim();

    if (!accent || !text.includes(accent)) {
      this.subtitleEl.textContent = text;
    } else {
      const safeAccent = accent.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`(${safeAccent})`, "g");
      this.subtitleEl.innerHTML = text.replace(
        regex,
        '<span class="highlight-word">$1</span>'
      );
    }

    // مساحة مريحة للنهاية لتفادي الضغط الزمني
    this.subtitleEl.style.fontSize = isLastScene
      ? "clamp(1.2rem, 2.4vw, 1.8rem)"
      : "clamp(1.1rem, 2.2vw, 1.65rem)";
  }

  renderFrame(scene, localProgress, globalTimeSec, isLastScene) {
    this.renderBackground();

    const motionStyle = scene?.motionStyle || "gentle_zoom";
    this.camera.update(localProgress, motionStyle);
    this.camera.apply(this.ctx);

    const isFrozenScene = scene?.pose === "frozen_clock";
    this.particles.draw(this.ctx, globalTimeSec, isFrozenScene);

    if (scene) {
      this.character.draw(this.ctx, scene.pose, localProgress, globalTimeSec);
    }

    this.camera.restore(this.ctx);
    this.renderSubtitle(scene, isLastScene);
  }
}
