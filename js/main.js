const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

let isPlaying = false;
let audioContext, audioSource, analyser;
let audioDataArray;
let animationFrameId;
let mediaRecorder;
let recordedChunks = [];

// دالة التشغيل والتحليل
async function startAnalysis() {
    const audioFile = document.getElementById('audio-file').files[0];
    const statusDiv = document.getElementById('status');

    if (!audioFile) {
        alert('الرجاء اختيار ملف صوتي أولاً');
        return;
    }

    statusDiv.innerText = "جاري قراءة الصوت وتجهيز المشهد...";

    // تشغيل الصوت
    const audioUrl = URL.createObjectURL(audioFile);
    const audio = new Audio(audioUrl);
    
    // إعداد Web Audio API لتحليل الموجة
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    audioSource = audioContext.createMediaElementSource(audio);
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    
    audioSource.connect(analyser);
    analyser.connect(audioContext.destination);
    
    const bufferLength = analyser.frequencyBinCount;
    audioDataArray = new Uint8Array(bufferLength);

    // تغيير الخلفية (كمحاكاة للتحليل)
    if (typeof changeScene === 'function') {
        changeScene('city'); 
    }

    audio.play();
    statusDiv.innerText = "جاري التشغيل...";
    document.getElementById('render-btn').style.display = 'block';

    // بدء حلقة الرسم
    if(animationFrameId) cancelAnimationFrame(animationFrameId);
    animateAudio(audio);
}

// حلقة الرسم التفاعلية
function animateAudio(audio) {
    if (audio.paused || audio.ended) {
        document.getElementById('status').innerText = "انتهى الصوت!";
        character.setState('idle');
        return;
    }

    // تحليل الصوت
    analyser.getByteFrequencyData(audioDataArray);
    let sum = 0;
    for (let i = 0; i < audioDataArray.length; i++) {
        sum += audioDataArray[i];
    }
    let average = sum / audioDataArray.length;

    // --- تحريك الشخصية (مستمر للتجربة عشان نتأكد إن الرسم شغال) ---
    if (Math.random() > 0.95) {
        const states = ['happy', 'point', 'sad', 'jump', 'idle'];
        const randomState = states[Math.floor(Math.random() * states.length)];
        character.setState(randomState);
    }

    // رسم المشهد
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    camera.update();
    camera.apply(ctx, canvas);
    
    drawEnvironment(ctx, canvas);
    updateParticles(ctx);
    
    charA.update(); charA.draw(ctx);
    charB.update(); charB.draw(ctx);
    
    ctx.restore();

    animationFrameId = requestAnimationFrame(() => animateAudio(audio));
}

// تسجيل الفيديو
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
    document.getElementById('status').innerText = "جاري التسجيل...";
    
    setTimeout(() => {
        mediaRecorder.stop();
    }, 5000); // 5 ثواني تسجيل للتجربة
}

// دالة الرسم الابتدائي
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
