class Character {
    constructor(id, x, y, color) {
        this.id = id;
        this.x = x; this.y = y;
        this.targetX = x; this.targetY = y;
        this.color = color;
        this.state = 'idle';
        this.currentPose = { ...POSES.idle };
        this.targetPose = { ...POSES.idle };
    }

    setState(newState) {
        this.state = newState;
        this.targetPose = POSES[newState] || POSES.idle;
        
        if (newState === 'jump') { 
            this.targetY = this.y - 300; 
            spawnParticles(this.x, this.y, '#888', 15); 
        }
        else if (newState === 'happy') { 
            spawnParticles(this.x, this.y - 150, '#EE7B30', 30); 
        }
        else { 
            // العودة لمكان الوقوف الأصلي
            this.targetY = this.y + (this.targetY - this.y); // مجرد إعادة تعيين
        }
    }

    update() {
        this.x += (this.targetX - this.x) * 0.1;
        this.y += (this.targetY - this.y) * 0.1;
        
        for (let key in this.targetPose) {
            this.currentPose[key] += (this.targetPose[key] - this.currentPose[key]) * 0.1;
        }
        
        // إرجاع الشخصية لمكانها لو مش بتقفز
        if (this.state !== 'jump' && this.state !== 'fall') {
            this.targetY += (this.baseY - this.targetY) * 0.05;
        }
    }

    draw(ctx) {
        // ظل
        ctx.beginPath();
        ctx.ellipse(this.x, 1330, 60, 15, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0, 0.1)';
        ctx.fill();

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.strokeStyle = '#1B1511';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const p = this.currentPose;
        
        // الرأس
        ctx.beginPath();
        ctx.arc(0, -150, 30, 0, Math.PI * 2);
        ctx.fillStyle = this.state === 'happy' ? this.color : '#FEF6DA';
        ctx.fill();
        ctx.stroke();

        // الجسم
        ctx.beginPath(); ctx.moveTo(0, -120); ctx.lineTo(0, 0); ctx.stroke();

        // الذراعين
        ctx.beginPath(); ctx.moveTo(0, -100); ctx.lineTo(p.armL * 50, -50 + p.armL * 20); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -100); ctx.lineTo(-p.armR * 50, -50 + p.armR * 20); ctx.stroke();

        // الأرجل
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p.legL * 30, 50); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-p.legR * 30, 50); ctx.stroke();

        ctx.restore();
    }
}

// إنشاء شخصيتين
const charA = new Character('A', 350, 1300, '#EE7B30');
const charB = new Character('B', 750, 1300, '#EE7B30');
charA.baseY = 1300;
charB.baseY = 1300;
