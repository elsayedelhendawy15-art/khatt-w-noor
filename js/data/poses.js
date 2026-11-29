const POSES = {
    idle:  { head: 0,   armL: 0,    armR: 0,    legL: 0,   legR: 0 },
    jump:  { head: -5,  armL: -2.5, armR: -2.5, legL: -0.5, legR: 0.5 },
    fall:  { head: 5,   armL: 2.5,  armR: 2.5,  legL: 0.5,  legR: -0.5 },
    happy: { head: -10, armL: -3,   armR: -3,   legL: 0.2,  legR: -0.2 },
    sad:   { head: 15,  armL: 0.5,  armR: 0.5,  legL: 0,    legR: 0 },
    point: { head: -5,  armL: -1.5, armR: 0,    legL: 0.2,  legR: 0 }
};

const SCENE_COLORS = {
    desert: { sky1: '#FEF6DA', sky2: '#FDE1C0', ground: '#E6C89C', sun: '#EE7B30' },
    city:   { sky1: '#1A1A2E', sky2: '#16213E', ground: '#0F3460', sun: '#E94560' },
    room:   { sky1: '#E0E0E0', sky2: '#BDBDBD', ground: '#8D6E63', sun: '#FFCA28' }
};

// بيانات الملابس لكل ستايل
const OUTFITS = {
    desert: { headgear: 'turban', color: '#FFFFFF' }, // عمامة بيضاء
    city:   { headgear: 'none',   color: '#000000' }, // بدون غطاء رأس
    war:    { headgear: 'helmet', color: '#4A5D23' }, // خوذة عسكرية
    room:   { headgear: 'none',   color: '#000000' }
};
