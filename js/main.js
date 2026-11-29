const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

let animationFrameId;

// دالة التشغيل
async function startAnalysis() {
    const style = document.getElementById('style-select').value;
    const statusDiv = document.getElementById('status');

    statusDiv.innerText = "🎬 جاري تجهيز المشهد...";

    // 1. تغيير الخلفية
    if (typeof changeScene === 'function') {
        changeScene(style === 'war' ? 'city' : style);
    }

    // 2. تغيير ملابس الشخصيات
    if (typeof charA !== 'undefined') {
        charA.setStyle(style);
        charB.setStyle(style);
    }

    // 3. تشغيل الحركة
    playAnimation(style);
}

function playAnimation(style) {
    const statusDiv = document.getElementById('status');
    statusDiv.innerText = "🎬 جاري التشغيل...";

    // اختيار حركة مناسبة للستايل
    let charState = 'idle';
    if (style === 'war') charState = 'point';
    else if (style === 'desert') charState = 'idle';
    else if (style === 'city') charState = 'happy';

    character.setState(charState);
    document.getElementById('render-btn').style.display = 'block';

    if(animationFrameId) cancelAnimationFrame(animationFrameId);
    
    function loop() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        camera.update();
        camera.apply(ctx, canvas);
        
        drawEnvironment(ctx, canvas);
        updateParticles(ctx);
        
        charA.update(); charA.draw(ctx);
        charB.update(); charB.draw(ctx);
        
        ctx.restore();
        
        animationFrameId = requestAnimationFrame(loop);
    }
    loop();
}

// دالة التسجيل
function startRender() {
    const stream = canvas.captureStream(60);
    const mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    let recordedChunks = [];

    mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'khatt-w-noor-video.webm';
        a.click();
        document.getElementById('status').innerText = "✅ تم تسجيل الفيديو!";
    };

    mediaRecorder.start();
    document.getElementById('status').innerText = "🔴 جاري التسجيل...";
    
    setTimeout(() => { mediaRecorder.stop(); }, 5000);
}

window.startAnalysis = startAnalysis;
window.startRender = startRender;

function init() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawEnvironment(ctx, canvas);
    charA.draw(ctx);
    charB.draw(ctx);
}
init();
