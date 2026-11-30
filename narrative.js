// narrative.js — محرك السرد (Narrative Engine) لتحويل النصوص الطويلة إلى مشاهد
// يعمل مع buildBeats في studio.js، ويوفر دالة buildNarrativeBeats للنصوص القصصية

(function() {
  // ========== 1. تحليل النص وتقسيمه ==========
  function analyzeText(text) {
    // تقسيم النص إلى فقرات (بناءً على النقطة أو السطر الجديد)
    const paragraphs = text.split(/\n+/).map(p => p.trim()).filter(Boolean);
    const sentences = [];
    
    paragraphs.forEach(p => {
      // تقسيم الفقرة إلى جمل (بناءً على النقطة، الفاصلة، علامة الاستفهام)
      const parts = p.split(/(?<=[.!?])\s+|(?<=[،؛])\s+/).map(s => s.trim()).filter(Boolean);
      parts.forEach(s => sentences.push(s));
    });
    
    return sentences;
  }

  // ========== 2. استخراج العناصر السردية من الجملة ==========
  function extractNarrativeElements(sentence) {
    const elements = {
      time: null,     // الزمان
      place: null,    // المكان
      character: null,// الشخصية
      action: null,   // الفعل
      emotion: null   // المشاعر
    };
    
    const plain = sentence.replace(/[*{}\/]/g, ' ');
    const norm = normalizeAr(plain);
    
    // كلمات الزمان
    const timeWords = ['شتاء', 'صيف', 'ربيع', 'خريف', 'ليل', 'نهار', 'فجر', 'صباح', 'مساء', 'عام', 'سنة', '1942', '1945', 'قرن', 'عصر', 'حرب'];
    for (const w of timeWords) {
      if (norm.includes(normalizeAr(w))) {
        elements.time = w;
        break;
      }
    }
    
    // كلمات المكان
    const placeWords = ['قرية', 'مدينة', 'شارع', 'بيت', 'منزل', 'قصر', 'مبنى', 'مسجد', 'كنيسة', 'جبهة', 'معركة', 'صحراء', 'جبل', 'نهر', 'بحر', 'غابة', 'مزرعة', 'أرض'];
    for (const w of placeWords) {
      if (norm.includes(normalizeAr(w))) {
        elements.place = w;
        break;
      }
    }
    
    // كلمات الشخصيات
    const charWords = ['جندي', 'قائد', 'طفل', 'أم', 'أب', 'رجل', 'امرأة', 'شاب', 'فتاة', 'ملك', 'رئيس', 'عالم', 'فنان', 'توماس', 'معلم', 'طبيب'];
    for (const w of charWords) {
      if (norm.includes(normalizeAr(w))) {
        elements.character = w;
        break;
      }
    }
    
    // الأفعال
    const actionWords = ['يقاتل', 'يمشي', 'يسير', 'يجري', 'يبكي', 'يسمع', 'يقترب', 'يخلع', 'يحمل', 'يساعد', 'يجلس', 'ينظر', 'يفكر', 'يتذكر', 'يعود', 'ينتظر'];
    for (const w of actionWords) {
      if (norm.includes(normalizeAr(w))) {
        elements.action = w;
        break;
      }
    }
    
    // المشاعر
    const emotionWords = ['حزن', 'فرح', 'خوف', 'أمل', 'حب', 'وحدة', 'حنين', 'شجاعة', 'يأس', 'رضا', 'قلق', 'طمأنينة'];
    for (const w of emotionWords) {
      if (norm.includes(normalizeAr(w))) {
        elements.emotion = w;
        break;
      }
    }
    
    return elements;
  }

  // ========== 3. اختيار المشهد المناسب بناءً على العناصر السردية ==========
  function pickSceneFromElements(elements, index, prevScene) {
    // هنا نستخدم العناصر السردية لاختيار مشهد من المكتبة
    // يمكن إضافة منطق أكثر تعقيداً هنا
    
    if (elements.place === 'جبهة' || elements.place === 'معركة') return 'battlefield';
    if (elements.place === 'قرية' || elements.place === 'مزرعة') return 'village';
    if (elements.place === 'بيت' || elements.place === 'منزل') return 'abandoned_house';
    if (elements.character === 'جندي') return 'soldier';
    if (elements.action === 'يبكي') return 'child_crying';
    if (elements.action === 'يحمل' || elements.action === 'يساعد') return 'helping';
    
    // لو مفيش تطابق، نختار من المشاهد العامة
    const fallbackScenes = ['silence_pause', 'deep_thinker', 'night_lantern'];
    return fallbackScenes[index % fallbackScenes.length];
  }

  // ========== 4. توليد المشاهد من النص ==========
  function buildNarrativeBeats(text, options = {}) {
    const sentences = analyzeText(text);
    const beats = [];
    let currentTime = 0;
    let prevScene = null;
    
    sentences.forEach((sentence, index) => {
      const elements = extractNarrativeElements(sentence);
      const sceneId = pickSceneFromElements(elements, index, prevScene);
      const duration = Math.max(1.8, sentence.split(/\s+/).length * 0.3);
      
      // استخدام دالة من studio.js لإنشاء المشهد إذا كانت متاحة
      let beat = null;
      if (typeof window.LIB !== 'undefined' && window.LIB[sceneId]) {
        // استخدام مكتبة المشاهد من studio.js
        const sceneBuilder = window.LIB[sceneId];
        const scene = sceneBuilder({ dress: 'auto' });
        beat = {
          t: Number(currentTime.toFixed(2)),
          d: duration,
          scene: sceneId,
          text: sentence,
          bg: window.LIB_BG?.[sceneId] || 'cream',
          back: scene.back,
          draw: scene.draw,
          tr: index === 0 ? 'cut' : 'fade',
          at: scene.at,
          sfx: window.LIB_SFX?.[sceneId] || []
        };
      } else {
        // مشهد احتياطي
        beat = {
          t: Number(currentTime.toFixed(2)),
          d: duration,
          scene: 'silence_pause',
          text: sentence,
          bg: 'cream',
          draw: () => `<text x="${window.CX || 540}" y="${window.GY || 1400}" text-anchor="middle" font-size="40" fill="#EE7B30">${sentence.slice(0, 50)}</text>`,
          tr: index === 0 ? 'cut' : 'fade'
        };
      }
      
      beats.push(beat);
      currentTime += duration;
      prevScene = sceneId;
    });
    
    // إضافة مشهد النهاية
    beats.push({
      t: Number(currentTime.toFixed(2)),
      d: 3.0,
      bg: 'navy',
      text: 'تابعنا للمزيد',
      tr: 'fade',
      draw: (lt, t) => {
        const k = Math.min(1, lt / 1.5);
        return `<text x="${window.CX || 540}" y="${window.H * 0.5 || 960}" text-anchor="middle" font-family="IBM Plex Sans Arabic" font-size="60" fill="#F1E6D8" opacity="${k}">خط ونور</text>`;
      }
    });
    
    window.DUR = currentTime + 3.0;
    return beats;
  }

  // ========== 5. تصدير الدوال ==========
  window.buildNarrativeBeats = buildNarrativeBeats;
  window.analyzeText = analyzeText;
  window.extractNarrativeElements = extractNarrativeElements;
  
  console.log('✅ Narrative Engine loaded successfully');
})();
