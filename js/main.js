const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

let audioContext, audioSource, analyser;
let audioDataArray;
let animationFrameId;

async function startAnalysis() {
    const style = document.getElementById('style-select').value;
    const audioFile = document.getElementById('audio-file').files[0];
    const statusDiv = document.getElementById('status');

    if (!audioFile) {
        alert('الرجاء اختيار ملف صوتي أولاً');
        return;
    }

    statusDiv.innerText = "🎬 جاري تجهيز المشهد...";

    // 1. تجهيز الخلفية والملابس
    if (typeof changeScene === 'function') changeScene(style === 'war' ? 'city' : style);
    if (typeof charA !== 'undefined') { charA.setStyle(style); charB.setStyle(style); }

    // 2. تشغيل الصوت وتحليله
    const audioUrl = URL.createObjectURL(audioFile);
    const audio = new Audio(audioUrl);
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    audioSource = audioContext.createMediaElementSource(audio);
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    
    audioSource.connect(analyser);
    analyser.connect(audioContext.destination);
    
    audioDataArray = new Uint8Array(analyser.frequencyBinCount);

    audio.play();
    statusDiv.innerText = "🔊 جاري التشغيل والتحريك...";
    document.getElementById('render-btn').style.display = 'block';

    if(animationFrameId) cancelAnimationFrame(animationFrameId);
    animateAudio(audio);
}

function animateAudio(audio) {
    if (audio.paused || audio.ended) {
        document.getElementById('status').innerText = "✅ انتهى الصوت!";
        character.setState('idle');
        return;
    }

    // قراءة مستوى الصوت
    analyser.getByteFrequencyData(audioDataArray);
    let sum = 0;
    for (let i = 0; i < audioDataArray.length; i++) sum += audioDataArray[i];
    let average = sum / audioDataArray.length;

    // تحريك الشخصية بناءً على الصوت
    if (average > 20) { // لو فيه صوت
        // نغير الوقفة كل شوية عشان تبان حية
        if (Math.random() > 0.95) {
            const states = ['point', 'happy', 'sad'];
            character.setState(states[Math.floor(Math.random() * states.length)]);
        }
    } else { // لو سكت
        character.setState('idle');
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

function startRender() {
    const stream = canvas.captureStream(60);
    const mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    let recordedChunks = [];
    mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) recordedChunks.push(e.data); };
    mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'khatt-w-noor-video.webm'; a.click();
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
    charA.draw(ctx); charB.draw(ctx);
}
init();
