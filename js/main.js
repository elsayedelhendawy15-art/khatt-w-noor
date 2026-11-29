import { GoogleGenAI } from "@google/genai";

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

let animationFrameId;

// دالة تحويل الملف الصوتي لـ Base64
function fileToGenerativePart(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64Data = reader.result.split(',')[1];
            resolve({
                inlineData: {
                    data: base64Data,
                    mimeType: file.type || "audio/wav"
                }
            });
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

async function startAnalysis() {
    const apiKey = document.getElementById('api-key').value;
    const audioFile = document.getElementById('audio-file').files[0];
    const statusDiv = document.getElementById('status');

    if (!apiKey || !audioFile) {
        alert('الرجاء إدخال مفتاح Gemini واختيار ملف صوتي');
        return;
    }

    statusDiv.innerText = "🧠 جاري إرسال الصوت لجوجل للتحليل... (استنى شوية)";

    try {
        const ai = new GoogleGenAI({ apiKey: apiKey });
        
        const audioPart = await fileToGenerativePart(audioFile);

        const prompt = `
            أنت مخرج سينمائي محترف. اسمع هذا الصوت وحلل المشهد.
            اختر كلمة واحدة فقط من التالي تناسب جو الصوت:
            [war, peace, sad, happy, city, desert, room]
            لا تكتب أي شيء آخر، فقط الكلمة.
        `;

        // الموديل الرسمي الجديد اللي بيدعم الصوت
        const response = await ai.models.generateContent({
            model: 'gemini-3.8-flash',
            contents: [
                { role: 'user', parts: [{ text: prompt }, audioPart] }
            ]
        });

        const mood = response.text.trim().toLowerCase();

        statusDiv.innerText = `✅ تم التحليل! المشهد: ${mood}`;

        if (typeof changeScene === 'function') {
            if (mood.includes('war') || mood.includes('city')) changeScene('city');
            else if (mood.includes('sad') || mood.includes('room')) changeScene('room');
            else changeScene('desert');
        }

        playAnimation(mood);

    } catch (error) {
        console.error(error);
        
        // لو الخطأ 503 (ضغط عالي)، نستنى ونجرب تاني
        if (error.message && error.message.includes('503')) {
            statusDiv.innerText = "⚠️ السيرفر مشغول، جاري إعادة المحاولة بعد 3 ثواني...";
            setTimeout(startAnalysis, 3000);
        } else {
            statusDiv.innerText = "❌ حصل خطأ في التحليل. تأكد من المفتاح والإنترنت.";
            alert("خطأ: " + error.message);
        }
    }
}

function playAnimation(mood) {
    const statusDiv = document.getElementById('status');
    statusDiv.innerText = "🎬 جاري تشغيل المشهد...";

    let charState = 'idle';
    if (mood.includes('war')) charState = 'point';
    else if (mood.includes('happy')) charState = 'happy';
    else if (mood.includes('sad')) charState = 'sad';

    if (typeof character !== 'undefined') {
        character.setState(charState);
    }
    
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
