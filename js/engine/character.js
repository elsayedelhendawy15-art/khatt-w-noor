class Character {
    constructor(id, x, y, color) {
        this.id = id;
        this.x = x; this.y = y;
        this.baseY = y;
        this.targetX = x; this.targetY = y;
        this.color = color;
        this.state = 'idle';
        this.currentPose = { ...POSES.idle };
        this.targetPose = { ...POSES.idle };
        this.currentStyle = 'desert'; // الستايل الافتراضي
    }

    setStyle(style) {
        this.currentStyle = style;
    }

    setState(newState) {
        this.state = newState;
        this.targetPose = POSES[newState] || POSES.idle;
        
        if (newState === 'jump') { 
            this.targetY = this.baseY - 200; 
        } else {
            this.targetY = this.baseY;
        }
    }

    update() {
        this.x += (this.targetX - this.x) * 0.1;
        this.y += (this.targetY - this.y) * 0.1;
        
        for (let key in this.targetPose) {
            this.currentPose[key] += (this.targetPose[key] - this.currentPose[key]) * 0.1;
        }
    }

    draw(ctx) {
        // ظل
        ctx.beginPath();
        ctx.ellipse(this.x, this.baseY + 30, 30, 8, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0, 0.1)';
        ctx.fill();

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.strokeStyle = '#1B1511';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const p = this.currentPose;
        const outfit = OUTFITS[this.currentStyle] || OUTFITS.desert;
        
        // الرأس
        ctx.beginPath();
        ctx.arc(0, -100, 20, 0, Math.PI * 2);
        ctx.fillStyle = this.state === 'happy' ? this.color : '#FEF6DA';
        ctx.fill();
        ctx.stroke();

        // رسم غطاء الرأس (لو موجود)
        if (outfit.headgear === 'helmet') {
            // خوذة عسكرية
            ctx.beginPath();
            ctx.arc(0, -105, 22, Math.PI, 0); // نصف دايرة
            ctx.fillStyle = outfit.color;
            ctx.fill();
            ctx.stroke();
            // حرف الخوذة
            ctx.beginPath(); ctx.moveTo(-22, -105); ctx.lineTo(22, -105); ctx.stroke();
        } else if (outfit.headgear === 'turban') {
            // عمامة
            ctx.beginPath();
            ctx.arc(0, -110, 18, Math.PI, 0);
            ctx.fillStyle = outfit.color;
            ctx.fill();
            ctx.stroke();
        }

        // الجسم
        ctx.beginPath(); ctx.moveTo(0, -80); ctx.lineTo(0, 0); ctx.stroke();

        // الأذرع
        ctx.beginPath(); ctx.moveTo(0, -60); ctx.lineTo(p.armL * 30, -30 + p.armL * 10); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -60); ctx.lineTo(-p.armR * 30, -30 + p.armR * 10); ctx.stroke();

        // الأرجل
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p.legL * 20, 40); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-p.legR * 20, 40); ctx.stroke();

        ctx.restore();
    }
}

// إنشاء شخصيتين
const charA = new Character('A', 300, 800, '#EE7B30');
const charB = new Character('B', 700, 800, '#EE7B30');
const character = charA;
