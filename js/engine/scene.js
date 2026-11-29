let currentSceneType = 'desert';

function changeScene(type) {
    if (SCENE_COLORS[type]) {
        currentSceneType = type;
    }
}

function drawEnvironment(ctx, canvas) {
    const colors = SCENE_COLORS[currentSceneType];

    // خلفية متدرجة
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, colors.sky1);
    grad.addColorStop(1, colors.sky2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // الشمس / مصدر الضوء
    ctx.beginPath();
    ctx.arc(canvas.width * 0.7, canvas.height * 0.2, 100, 0, Math.PI * 2);
    ctx.fillStyle = colors.sun + '33'; // شفافية
    ctx.fill();
    ctx.beginPath();
    ctx.arc(canvas.width * 0.7, canvas.height * 0.2, 50, 0, Math.PI * 2);
    ctx.fillStyle = colors.sun;
    ctx.fill();

    // الأرض
    ctx.strokeStyle = 'rgba(0,0,0, 0.3)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, canvas.height * 0.75);
    ctx.lineTo(canvas.width, canvas.height * 0.75);
    ctx.stroke();

    // خط متقطع للعمق
    ctx.setLineDash([20, 20]);
    ctx.beginPath();
    ctx.moveTo(0, canvas.height * 0.78);
    ctx.lineTo(canvas.width, canvas.height * 0.78);
    ctx.stroke();
    ctx.setLineDash([]);

    // ملامح المدينة
    if (currentSceneType === 'city') {
        ctx.fillStyle = '#0F3460';
        ctx.fillRect(canvas.width * 0.1, canvas.height * 0.5, 100, canvas.height * 0.25);
        ctx.fillRect(canvas.width * 0.8, canvas.height * 0.4, 120, canvas.height * 0.35);
    }
}
