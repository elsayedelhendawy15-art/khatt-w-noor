// narrative.js — محرك السرد
(function() {
  function analyzeText(text) {
    const paragraphs = text.split(/\n+/).map(p => p.trim()).filter(Boolean);
    const sentences = [];
    paragraphs.forEach(p => {
      const parts = p.split(/(?<=[.!?])\s+|(?<=[،؛])\s+/).map(s => s.trim()).filter(Boolean);
      parts.forEach(s => sentences.push(s));
    });
    return sentences;
  }

  function extractElements(sentence) {
    const norm = sentence.replace(/[\u064B-\u065F\u0670]/g, '').replace(/[أإآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
    const el = { time: null, place: null, character: null, action: null, emotion: null };
    if (norm.match(/(شتاء|صيف|ليل|نهار|فجر|1942|سنة|عام|حرب)/)) el.time = 'war';
    if (norm.match(/(قرية|مدينة|شارع|بيت|منزل|جبهة|معركة|صحراء|مزرعة)/)) el.place = 'village';
    if (norm.match(/(جندي|قائد|طفل|أم|رجل|امرأة|شاب)/)) el.character = 'soldier';
    if (norm.match(/(يقاتل|يمشي|يبكي|يسمع|يحمل|يساعد|يعود|ينتظر)/)) el.action = 'helping';
    if (norm.match(/(حزن|فرح|خوف|أمل|حب|وحدة|حنين|شجاعة|يأس)/)) el.emotion = 'sad';
    return el;
  }

  function pickScene(el, index) {
    if (el.place === 'village' && el.action === 'helping') return 'helping';
    if (el.place === 'village' && el.time === 'war') return 'village';
    if (el.character === 'soldier' && el.time === 'war') return 'battlefield';
    if (el.action === 'helping') return 'helping';
    if (el.emotion === 'sad') return 'child_crying';
    
    const pool = ['battlefield', 'village', 'soldier_walking', 'helping', 'abandoned_house', 'battle'];
    return pool[index % pool.length];
  }

  function buildNarrativeBeats(text, opt = {}) {
    const sentences = analyzeText(text);
    const beats = [];
    let curT = 0;

    sentences.forEach((sentence, idx) => {
      const el = extractElements(sentence);
      const sceneId = pickScene(el, idx);
      const dur = Math.max(2.5, sentence.split(/\s+/).length * 0.35); // وقت أطول شوية للسرد
      
      const sceneBuilder = window.LIB[sceneId];
      if (sceneBuilder) {
        const scene = sceneBuilder({ dress: 'shirt' });
        beats.push({
          t: curT,
          d: dur,
          scene: sceneId,
          text: sentence,
          bg: window.LIB_BG[sceneId] || 'cream',
          back: scene.back,
          draw: scene.draw,
          tr: idx === 0 ? 'cut' : 'fade',
          at: scene.at,
          sfx: window.LIB_SFX[sceneId] || []
        });
      }
      curT += dur;
    });

    window.DUR = curT;
    return beats;
  }

  window.buildNarrativeBeats = buildNarrativeBeats;
  console.log("✅ Narrative Engine Loaded");
})();
