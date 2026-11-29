const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

const characters = [charA, charB];

// دوال التحكم
window.changeScene = function(type) {
    changeScene(type);
};

window.setCharState = function(charId, state) {
    const char = characters.find(c => c.id === charId);
    if (char) char.setState(state);
};

window.interact = function() {
    // تفاعل بسيط: الشخصية أ تبص للشخصية ب والعكس
    charA.targetX = 450; // تقرب
    charB.targetX = 650; // تقرب
    setTimeout(() => {
        charA.setState('happy');
        charB.setState('happy');
    }, 500);
};

window.toggleCamera = function() {
    camera.targetZoom = camera.targetZoom === 1 ? 1.5 : 1;
    camera.targetX = camera.targetZoom === 1.5 ? 300 : 0;
};

// الحلقة الرئيسية
function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    ctx.save();
    camera.update();
    camera.apply(ctx, canvas);
    
    drawEnvironment(ctx, canvas);
    updateParticles(ctx);
    
    characters.forEach(char => {
        char.update();
        char.draw(ctx);
    });
    
    ctx.restore();
    requestAnimationFrame(animate);
}

// بدء التشغيل
animate();
