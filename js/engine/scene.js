const BEATS = [
  {
    d: 3.0,
    bg: 'night',
    text: 'في ليلة برد وريح / ينهض *سليم* من نومه',
    sfx: [[0.2, 'tick', -8], [0.7, 'pop', -6]],
    draw: (lt) => {
      const k = span(lt, 0.25, 1.35, easeOut);
      return halo(CX, GY - 150 * u, 120 * u, span(lt, 0.2, 1.0), lt, OR) +
        fig({ x: CX, hl: 1, pose: mixPose(P.lie(), P.stand(), k) });
    }
  },
  {
    d: 2.8,
    bg: 'sand',
    text: 'يركب حصانه / وينطلق وسط *الرمال*',
    tr: 'wipe',
    scroll: 55,
    sfx: [[0.25, 'step', -8], [0.65, 'step', -8], [1.05, 'step', -8], [1.45, 'step', -8], [1.85, 'step', -8]],
    draw: (lt) =>
      glow(CX + 150 * u, GY - 130 * u, 130 * u, 0.28, OR2) +
      fig({ x: CX - 80 * u + span(lt, 0, 2.5, lin) * 90 * u, pose: P.run(lt, 1.6) })
  },
  {
    d: 2.8,
    bg: 'cream',
    text: 'عند الوادي يظهر شيخ / ومعه *خريطة* قديمة',
    tr: 'iris',
    at: [CX + 130 * u, GY - 120 * u],
    sfx: [[0.4, 'pop', -6]],
    draw: (lt) =>
      block(CX + 130 * u, 95, 42) +
      mark(CX + 130 * u, GY - 110 * u, span(lt, 0.25, 0.9), OR) +
      fig({ x: CX - 105 * u, pose: P.point() })
  },
  {
    d: 3.0,
    bg: 'peach',
    text: 'البوابة لن تُفتح / إلا قبل *شروق* الشمس',
    tr: 'iris',
    at: [CX + 130 * u, GY - 110 * u],
    sfx: [[0.5, 'chime', -6]],
    draw: (lt) =>
      door(CX - 90 * u, 0.2, lt, 95, 195) +
      sun(CX + 135 * u, span(lt, 0.2, 2.4, easeOut), lt, 46)
  },
  {
    d: 3.0,
    bg: 'navy',
    text: 'يدخل ممر الجبل / وفجأة يُغلق *الطريق* خلفه',
    tr: 'wipe',
    sfx: [[0.9, 'thud', -3], [1.4, 'pop', -6]],
    draw: (lt) => {
      const k = span(lt, 0.85, 1.6, easeOut);
      return scribble(CX + 130 * u, GY - 390 * u, 28 * u, span(lt, 0.2, 1.0), lt, OR2) +
        cross(CX + 130 * u, GY - 150 * u, 28, k, OR) +
        fig({ x: CX - 95 * u, dir: -1, pose: P.shock() });
    }
  },
  {
    d: 3.2,
    bg: 'cream',
    text: 'يضع الخريطة أمام البوابة / فتنفتح على *مدينة* مخفية',
    tr: 'iris',
    at: [CX + 130 * u, GY - 150 * u],
    sfx: [[0.5, 'chime', -4], [1.3, 'sparkle', -6]],
    draw: (lt) =>
      door(CX + 115 * u, span(lt, 0.2, 1.6), lt, 115, 225) +
      rings(CX + 115 * u, GY - 135 * u, 130 * u, lt, 3, OR) +
      fig({ x: CX - 115 * u + span(lt, 0.4, 2.4, easeOut) * 45 * u, pose: P.walk(lt) })
  },
  {
    d: 3.0,
    bg: 'navy',
    text: 'يظهر حراس المدينة / وتشتعل *المواجهة* في القاعة',
    tr: 'wipe',
    sfx: [[0.25, 'pop', -6], [0.4, 'pop', -6], [0.55, 'pop', -6], [1.1, 'thud', -4]],
    draw: (lt) =>
      crowd(3, { x: CX + 135 * u, s: 0.62, gap: 110, dir: -1 }, () => ({ pose: P.bow() })) +
      crowd.last.map((h, i) => mark(h.top[0], h.top[1] - 22 * u, span(lt, 0.2 + i * 0.12, 0.55 + i * 0.12))).join('') +
      fig({ x: CX - 130 * u, hl: 1, pose: P.point() })
  },
  {
    d: 2.8,
    bg: 'peach',
    text: 'يرفع سليم الخريطة / فيتوقف القائد *مندهشًا*',
    tr: 'wipe',
    sfx: [[0.4, 'ding', -5]],
    draw: (lt) =>
      halo(CX + 125 * u, GY - 150 * u, 110 * u, span(lt, 0.3, 1.1), lt, OR) +
      fig({ x: CX + 125 * u, dir: -1, pose: P.shock() }) +
      fig({ x: CX - 115 * u, hl: 1, pose: P.raise(lt) })
  },
  {
    d: 3.0,
    bg: 'night',
    text: 'عند العرش يجد تاجًا / ورسالة من *أبيه*',
    tr: 'iris',
    at: [CX + 125 * u, GY - 150 * u],
    sfx: [[0.45, 'chime', -5]],
    draw: (lt) =>
      book(CX + 125 * u, GY - 150 * u, span(lt, 0.2, 1.1, easeOut), lt, 0.95) +
      fig({ x: CX - 105 * u, pose: P.think() })
  },
  {
    d: 2.8,
    bg: 'cream',
    text: 'ليست لعنةً أخفتها / بل حمايةً لمن *يستحق*',
    tr: 'wipe',
    sfx: [[0.4, 'ding', -5]],
    draw: (lt) =>
      check(CX + 130 * u, GY - 165 * u, 36, span(lt, 0.25, 1.0, easeOut), OR) +
      fig({ x: CX - 105 * u, hl: 1, pose: P.stand() })
  },
  {
    d: 3.2,
    bg: 'peach',
    text: 'أول خيوط الفجر تشرق / والمدينة *تضيء* من جديد',
    tr: 'iris',
    at: [CX + 130 * u, GY - 165 * u],
    sfx: [[0.4, 'chime', -4], [1.2, 'sparkle', -5]],
    draw: (lt) =>
      sun(CX + 120 * u, span(lt, 0.15, 2.2, easeOut), lt, 50) +
      arcs(CX - 95 * u, GY - 120 * u, 125 * u, lt, 3, OR) +
      fig({ x: CX - 95 * u, hl: 1, pose: P.raise(lt) })
  }
];
