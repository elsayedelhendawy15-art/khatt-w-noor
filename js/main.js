const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

// متغيرات التحكم
let isRendering = false;
let mediaRecorder;
let recordedChunks = [];

// بدء التحليل
async function startAnalysis() {
    const apiKey = document.getElementById('api-key').value;
    const audioFile = document.getElementById('audio-file').files[0];
    const statusDiv = document.getElementById('status');

    if (!apiKey || !audioFile) {
        alert('الرجاء إدخال مفتاح Gemini واختيار ملف صوتي');
        return;
    }

    statusDiv.innerText = "جاري تحليل الصوت بالذكاء الاصطناعي...";
    
    // (هنا هنبعت الصوت لـ Gemini، ونستلم المشاهد)
    // بس دلوقتي هنعمل محاكاة عشان نتأكد إن الواجهة شغالة
    setTimeout(() => {
        statusDiv.innerText = "تم التحليل بنجاح! جاري تحضير المشهد...";
        document.getElementById('render-btn').style.display = 'block';
        
        // تشغيل المشهد التجريبي
        character.setState('happy');
        spawnParticles(character.x, character.y - 100, '#EE7B30', 50);
    }, 2000);
}

// بدء التسجيل (الرندر)
function startRender() {
    const stream = canvas.captureStream(60);
    mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm' });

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
        document.getElementById('status').innerText = "تم التسجيل!";
    };

    recordedChunks = [];
    mediaRecorder.start();
    document.getElementById('status').innerText = "جاري التسجيل... (5 ثواني)";
    
    setTimeout(() => {
        mediaRecorder.stop();
    }, 5000); // نسجل 5 ثواني للتجربة
}

// دالة الرسم الرئيسية
function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    ctx.save();
    camera.update();
    camera.apply(ctx, canvas);
    
    drawEnvironment(ctx, canvas);
    updateParticles(ctx);
    
    charA.update(); charA.draw(ctx);
    charB.update(); charB.draw(ctx);
    
    ctx.restore();
    requestAnimationFrame(animate);
}

// إتاحة الدوال للأزرار
window.startAnalysis = startAnalysis;
window.startRender = startRender;

// بدء التشغيل
animate();
