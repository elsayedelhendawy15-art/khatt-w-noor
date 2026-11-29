const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

let isPlaying = false;
let audioContext, audioSource, analyser;
let audioDataArray;
let animationFrameId;

// دالة التشغيل والتحليل
async function startAnalysis() {
    const apiKey = document.getElementById('api-key').value;
    const audioFile = document.getElementById('audio-file').files[0];
    const statusDiv = document.getElementById('status');

    if (!audioFile) {
        alert('الرجاء اختيار ملف صوتي أولاً');
        return;
    }

    statusDiv.innerText = "جاري قراءة الصوت وتجهيز المشهد...";

    // 1. تحليل الصوت باستخدام Gemini (هنا بنبعت اسم الملف كمحاكاة، أو ممكن نطورها بعدين)
    // في المرحلة دي هنخليها تختار خلفية عشوائية عشان نشوف التغيير
    let mood = "war"; // ممكن تتغير بناءً على رد Gemini
    
    // 2. تشغيل الصوت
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

    // تغيير الخلفية بناءً على التحليل (هنخليها تجربة)
    if (typeof changeScene === 'function') {
        changeScene('city'); // تغيير الخلفية للمدينة كمحاكاة لتحليل "حرب"
    }

    audio.play();
    statusDiv.innerText = "جاري التشغيل...";
    document.getElementById('render-btn').style.display = 'block';

    // بدء حلقة الرسم
    if(animationFrameId) cancelAnimationFrame(animationFrameId);
    animateAudio(audio);
}

// حلقة الرسم التفاعلية مع الصوت
function animateAudio(audio) {
    if (audio.paused || audio.ended) {
        document.getElementById('status').innerText = "انتهى الصوت!";
        character.setState('idle');
        return;
    }

    analyser.getByteFrequencyData(audioDataArray);
    
    // حساب متوسط الصوت (مستوى الصوت الحالي)
    let sum = 0;
    for (let i = 0; i < audioDataArray.length; i++) {
        sum += audioDataArray[i];
    }
    let average = sum / audioDataArray.length;

    // تحريك الشخصية بناءً على مستوى الصوت
    if (average > 30) { // لو الصوت عالي
        // تغيير وضعية الشخصية بشكل عشوائي بين الحركات
        if (Math.random() > 0.9) {
            const states = ['happy', 'point', 'sad'];
            const randomState = states[Math.floor(Math.random() * states.length)];
            character.setState(randomState);
        }
        // إضافة جزيئات لو الصوت عالي جداً
        if (average > 60 && Math.random() > 0.8) {
            spawnParticles(character.x, character.y - 100, '#EE7B30', 5);
        }
    } else {
        // لو الصوت واطي، ارجع للوقوف
        if (Math.random() > 0.95) {
            character.setState('idle');
        }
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
    // (نفس الكود القديم للتسجيل)
    const stream = canvas.captureStream(60);
    mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    // ... باقي كود التسجيل
}

// إتاحة الدوال
window.startAnalysis = startAnalysis;
window.startRender = startRender;

// رسم ابتدائي
animate();
