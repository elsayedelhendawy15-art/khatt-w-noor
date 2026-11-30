import { Camera, easeInOutCubic } from "./camera.js";
import { CharacterRig } from "./character.js";
import { ParticlesField } from "./particles.js";

export class SceneEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.camera = new Camera(canvas.width, canvas.height);
    this.character = new CharacterRig();
    this.particles = new ParticlesField(34);
  }

  drawPaperBackground(timeSec, isLastScene) {
    const { ctx, canvas } = this;
    ctx.save();

    // تدرج ورقي دافئ مع إضاءة أدفأ في المشهد الأخير
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    if (isLastScene) {
      grad.addColorStop(0, "#fbf4e6");
      grad.addColorStop(0.55, "#f6ebd6");
      grad.addColorStop(1, "#efe0c4");
    } else {
      grad.addColorStop(0, "#f8f3e9");
      grad.addColorStop(1, "#ede4d3");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // خطوط شبكية خفيفة جدًا تعطي ملمس دفاتر الرسم
    ctx.strokeStyle = "rgba(20, 20, 22, 0.04)";
    ctx.lineWidth = 2;
    const step = 90;
    const shift = (timeSec * 8) % step;
    for (let x = shift; x < canvas.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }

    // إطار مزدوج نظيف
    ctx.strokeStyle = "rgba(20, 20, 22, 0.22)";
    ctx.lineWidth = 5;
    ctx.strokeRect(42, 42, canvas.width - 84, canvas.height - 84);

    ctx.strokeStyle = "rgba(234, 88, 12, 0.28)";
    ctx.lineWidth = 2;
    ctx.strokeRect(56, 56, canvas.width - 112, canvas.height - 112);

    ctx.restore();
  }

  wrapArabicText(ctx, text, maxWidth) {
    const words = text.trim().split(/\s+/).filter(Boolean);
    const lines = [];
    let currentLine = "";

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(testLine).width <= maxWidth || !currentLine) {
        currentLine = testLine;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) lines.push(currentLine);
    return lines;
  }

  drawSubtitleCard(scene, localProgress, isLastScene) {
    if (!scene?.text) return;

    const { ctx, canvas } = this;
    const text = scene.text.trim();
    const accent = (scene.accentWord || "").trim();

    // دخول ناعم في أول 12% من المشهد ثم ثبات كامل حتى النهاية لتفادي التقطيع
    const enterT = Math.min(1, localProgress / 0.12);
    const slideY = (1 - easeInOutCubic(enterT)) * 28;

    const boxX = 76;
    const boxWidth = canvas.width - 152;
    const boxHeight = isLastScene ? 270 : 235;
    const boxY = canvas.height - boxHeight - 135 + slideY;

    ctx.save();
    ctx.direction = "rtl";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    // ظل بطاقة النص
    ctx.fillStyle = "rgba(20, 20, 22, 0.14)";
    ctx.beginPath();
    ctx.roundRect(boxX + 6, boxY + 10, boxWidth, boxHeight, 28);
    ctx.fill();

    // خلفية بطاقة النص
    ctx.fillStyle = isLastScene ? "#fffaf0" : "#f8f3e8";
    ctx.strokeStyle = isLastScene ? "#ea580c" : "#141416";
    ctx.lineWidth = isLastScene ? 5 : 4;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxWidth, boxHeight, 28);
    ctx.fill();
    ctx.stroke();

    const fontSize = isLastScene ? 54 : 48;
    ctx.font = `700 ${fontSize}px system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif`;

    const wrappedLines = this.wrapArabicText(ctx, text, boxWidth - 76);
    const lineHeight = fontSize * 1.45;
    const totalTextHeight = wrappedLines.length * lineHeight;
    let startY = boxY + boxHeight / 2 - totalTextHeight / 2 + lineHeight / 2;

    for (const line of wrappedLines) {
      const tokens = line.split(" ");
      let cursorX = boxX + boxWidth - 38;

      for (const token of tokens) {
        const cleanToken = token.replace(/[؟!،.:"'()]/g, "");
        const isAccent = accent && cleanToken === accent;
        const tokenWidth = ctx.measureText(token).width;

        if (isAccent) {
          ctx.fillStyle = "rgba(234, 88, 12, 0.16)";
          ctx.beginPath();
          ctx.roundRect(
            cursorX - tokenWidth - 8,
            startY - fontSize * 0.58,
            tokenWidth + 16,
            fontSize * 1.15,
            12
          );
          ctx.fill();
          ctx.fillStyle = "#ea580c";
        } else {
          ctx.fillStyle = "#141416";
        }

        ctx.fillText(token, cursorX, startY);
        cursorX -= tokenWidth + ctx.measureText(" ").width;
      }

      startY += lineHeight;
    }

    ctx.restore();
  }

  renderSceneContent(scene, localProgress, globalTimeSec, isLastScene, offsetX = 0, scaleFactor = 1) {
    const { ctx, canvas } = this;
    ctx.save();
    ctx.translate(offsetX + canvas.width / 2, canvas.height / 2);
    ctx.scale(scaleFactor, scaleFactor);
    ctx.translate(-canvas.width / 2, -canvas.height / 2);

    this.drawPaperBackground(globalTimeSec, isLastScene);

    const camStyle = scene?.motionStyle || "zoom_in";
    this.camera.update(localProgress, camStyle);
    this.camera.apply(ctx);

    const isFrozen = scene?.pose === "frozen_time";
    this.particles.draw(ctx, globalTimeSec, isFrozen);

    if (scene) {
      this.character.draw(ctx, scene.pose, localProgress, globalTimeSec);
    }

    this.camera.restore(ctx);
    this.drawSubtitleCard(scene, localProgress, isLastScene);

    ctx.restore();
  }

  renderFrame({ currentScene, prevScene, localProgress, transitionProgress, transitionMode, globalTimeSec, isLastScene }) {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const hasTransition = prevScene && transitionProgress < 1;

    if (!hasTransition) {
      this.renderSceneContent(currentScene, localProgress, globalTimeSec, isLastScene, 0, 1);
      return;
    }

    const t = easeInOutCubic(transitionProgress);
    const activeMode =
      transitionMode === "mixed"
        ? ["fade", "slide", "zoom"][(currentScene?.id || 0) % 3]
        : transitionMode;

    if (activeMode === "slide") {
      this.renderSceneContent(prevScene, 1, globalTimeSec, false, t * canvas.width, 1);
      this.renderSceneContent(currentScene, localProgress, globalTimeSec, isLastScene, -(1 - t) * canvas.width, 1);
    } else if (activeMode === "zoom") {
      ctx.save();
      ctx.globalAlpha = 1 - t;
      this.renderSceneContent(prevScene, 1, globalTimeSec, false, 0, 1 + t * 0.14);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = t;
      this.renderSceneContent(currentScene, localProgress, globalTimeSec, isLastScene, 0, 0.9 + t * 0.1);
      ctx.restore();
    } else {
      // Crossfade ناعم
      ctx.save();
      ctx.globalAlpha = 1 - t;
      this.renderSceneContent(prevScene, 1, globalTimeSec, false, 0, 1);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = t;
      this.renderSceneContent(currentScene, localProgress, globalTimeSec, isLastScene, 0, 1);
      ctx.restore();
    }
  }
}
