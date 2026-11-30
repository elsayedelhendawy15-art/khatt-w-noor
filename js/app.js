function buildBeatsFromLines(lines, targetDur = null, speechSegments = null, tplKey = currentTemplate) {
  const cleanLines = lines.map((l) => l.trim()).filter(Boolean);
  const items = cleanLines.length ? cleanLines : ["مرحباً بك في *خط ونور*"];

  // ========== استخدام محرك السرد للنصوص الطويلة ==========
  // لو النص أطول من 5 سطور، ومحرك السرد موجود، نستخدمه
  if (items.length > 5 && typeof window.buildNarrativeBeats === "function") {
    console.log('🎬 Using Narrative Engine for', items.length, 'lines');
    const fullText = items.join('\n');
    const narrativeBeats = window.buildNarrativeBeats(fullText, { template: tplKey });

    // تنسيق المشاهد عشان تتوافق مع المحرك (ضبط التوقيت)
    let curT = 0;
    const formattedBeats = narrativeBeats.map((b) => {
      const beat = {
        ...b,
        t: Number(curT.toFixed(2)),
        d: Number(b.d.toFixed(2))
      };
      curT += beat.d;
      return beat;
    });

    window.DUR = curT;
    return formattedBeats;
  }
  // ========================================================

  // الكود القديم (للنصوص القصيرة)
  const durs = computeDurations(items, targetDur, speechSegments);
  buildAudioCues(items, durs, targetDur);

  const seriesMap = window.TEMPLATE_TO_SERIES || {
    history: "din",
    reflection: "din",
    question: "edu",
    entertainment: "fun"
  };
  const resolvedSeries = seriesMap[tplKey] || "din";

  const scenes = items.map((_, idx) => beatsConfig[idx]?.archetype || "auto");
  const dresses = items.map((_, idx) => beatsConfig[idx]?.dress || "auto");
  const bgs = items.map((_, idx) => beatsConfig[idx]?.bg || null);
  const trs = items.map((_, idx) => (idx === 0 ? "cut" : (beatsConfig[idx]?.tr || null)));

  if (typeof window.buildBeats === "function") {
    try {
      const studioBeats = window.buildBeats(items.join("\n"), {
        series: resolvedSeries,
        template: tplKey,
        durs,
        scenes,
        dresses,
        bgs,
        trs,
        intro: true,
        outro: true
      });
      if (Array.isArray(studioBeats) && studioBeats.length) {
        let curT = 0;
        return studioBeats.map((sb, idx) => {
          const isContentBeat = idx > 0 && idx <= items.length;
          const contentIdx = isContentBeat ? idx - 1 : -1;
          const prev = contentIdx >= 0 ? beatsConfig[contentIdx] : null;
          const dur = prev?.d ?? sb.d ?? 2.2;
          const b = {
            ...sb,
            t: Number(curT.toFixed(2)),
            d: dur,
            archetype: contentIdx >= 0 ? (prev?.archetype || sb.scene || "auto") : (sb.scene || "auto"),
            dress: contentIdx >= 0 ? (prev?.dress || "auto") : "auto",
            bg: contentIdx >= 0 ? (prev?.bg || sb.bg || "cream") : (sb.bg || "cream"),
            tr: idx === 0 ? "cut" : (contentIdx >= 0 ? (prev?.tr || sb.tr || "iris") : (sb.tr || "iris"))
          };
          curT += b.d;
          return b;
        });
      }
    } catch (err) {
      console.error("studio.buildBeats error:", err);
      setStatus(`تنبيه في studio.js: ${err.message}`);
    }
  }

  let cursor = 0;
  return items.map((text, idx) => {
    const prev = beatsConfig[idx];
    const d = prev?.d ?? durs[idx];
    const b = {
      t: Number(cursor.toFixed(2)),
      d,
      archetype: prev?.archetype || "auto",
      dress: prev?.dress || "auto",
      bg: prev?.bg || "cream",
      text,
      tr: idx === 0 ? "cut" : (prev?.tr || "iris"),
      draw: () => ""
    };
    cursor += d;
    return b;
  });
}
