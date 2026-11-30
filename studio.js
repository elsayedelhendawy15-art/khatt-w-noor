// studio.js — Khatt-w-Noor v3 studio layer
const reveal = (svg, k) => k >= .999 ? svg : k <= .01 ? '' : svg.replace(/<path /g, `<path pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="${(1 - k).toFixed(3)}" `);
function spark(x, y, t, k = 1, r = 1) { const R = 10 * u * r; return glow(x, y, R * 7, .5 * k) + rays(x, y, R * 1.6, R * 2.6, 4, k, t * .2, OR, 3) + `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R)}" fill="${OR}" opacity="${k}"/>`; }
function sparkDrop(lt, to, t0 = .1, dur = .6) {
  const k = span(lt, t0, t0 + dur, easeIn), x = to[0] + wob(lt, 1.2, 26 * u) * (1 - k), y = lerp(SAFE + 20 * u, to[1], k); let s = '';
  for (let i = 4; i >= 1; i--) s += `<circle cx="${f1(x)}" cy="${f1(y - i * 16 * u * (1 - k))}" r="${f1((3.4 - i * .5) * u)}" fill="${OR}" opacity="${f1((.5 - i * .09) * (1 - k * .6) * 100) / 100}"/>`;
  return k <= 0 ? '' : s + spark(x, y, lt, 1 - span(lt, t0 + dur + .5, t0 + dur + 1.1), .8); }
const logo = (x, y, size, k = 1, ink = INK) => `<text x="${f1(x)}" y="${f1(y)}" text-anchor="middle" direction="rtl" font-family="IBM Plex Sans Arabic, DejaVu Sans, sans-serif" font-weight="700" font-size="${size * u}" opacity="${clamp(k * 2)}" transform="translate(0 ${f1((1 - easeOut(k)) * 16 * u)})"><tspan fill="${ink}">خط</tspan><tspan fill="${OR}"> ونور</tspan></text>`;

const reachTo = (rk, rest, to) => rk > .001 ? [rest[0] + (to[0] - rest[0]) * rk, rest[1] + (to[1] - rest[1]) * rk] : null;
const hand = (fx, s = .95) => [fx + 20 * u * s, GY - 155 * u * s];
const settle = (t, lt, a, b) => mixPose(walkIn(t, span(lt, 0, .5)), P.idle(t), span(lt, a, b));

const LIB = {
  mosque_dawn: o => ({ at: [CX + 110 * u, GY - 300 * u],
    back: (lt, t) => reveal(tile(430, -t * 2, x => arcade(x, 4, 107, 120, .2)) + mosque(CX + 100 * u, 1, .4), span(lt, 0, .9)),
    draw: (lt, t) => { const sk = span(lt, .2, 2.2, easeOut), sx = CX + 110 * u, sy = GY + 70 * u - sk * 370 * u, rk = span(lt, 2.5, 3.3), fx = CX - 380 * u + span(lt, 0, 2.4, ease) * 340 * u, a = reachTo(rk, hand(fx), [sx - 70 * u, sy + 55 * u]);
      return glow(sx, sy, 62 * u * (3 + rk * 1.6), .5 + .2 * rk) + rays(sx, sy, 77 * u, 100 * u, 16, 1, t) + `<circle cx="${f1(sx)}" cy="${f1(sy)}" r="${62 * u}" fill="${OR}"/>` + (rk > .6 ? rings(sx, sy, 90 * u, lt) : '') + fig({ x: fx, s: .95, dress: o.dress, pose: settle(t, lt, 2.1, 2.6), aim: a ? { F: a } : null, look: [sx, sy] }); } }),
  night_lantern: o => ({ at: [CX - 20 * u, GY - 150 * u], scroll: 70,
    back: (lt, t) => mountains(-t * 4, .22) + dunes(-t * 10, 30, 90, .28, 0) + dunes(-t * 22, 24, 52, .4, 2),
    draw: (lt, t) => { const e = enter(lt, 0, 1.1, 'right'), fx = CX - 90 * u + e.dx, h = [fx + 72 * u, GY - 178 * u]; return fig({ x: fx, s: .95, dress: o.dress, alpha: e.alpha, pose: walkIn(t, span(lt, .1, .7)), aim: { F: h } }) + lantern(h[0], h[1], span(lt, .5, 1.2), t); } }),
  city_book: o => ({ at: [CX - 130 * u, GY - 225 * u],
    back: (lt, t) => reveal(tile(386, -t * 3, x => city(x, 3, .26)), span(lt, 0, .9)),
    draw: (lt, t) => { const fx = CX + 330 * u - span(lt, 0, 2.3, ease) * 370 * u, bk = span(lt, 2.2, 3), bx = fx - 90 * u, by = GY - 225 * u, a = reachTo(bk, [fx - 20 * u, GY - 150 * u], [bx + 16 * u, by + 40 * u]);
      return fig({ x: fx, s: .95, dir: -1, dress: o.dress, pose: settle(t, lt, 1.9, 2.5), aim: a ? { F: a } : null, look: bk > .1 ? [bx, by] : null }) + book(bx, by, bk, t, .8); } }),
  nile_door: o => ({ at: [CX + 220 * u, GY - 120 * u], scroll: 20,
    back: (lt, t) => mountains(-t * 2, .22) + reveal(palm(CX - 300 * u, 250, t, .4) + palm(CX - 175 * u, 190, t + 1, .3), span(lt, 0, .9)),
    draw: (lt, t) => { const dx = CX + 220 * u, fx = CX - 360 * u + span(lt, 0, 2.2, ease) * (dx - 112 * u - CX + 360 * u), rk = span(lt, 2.3, 3), lit = span(lt, 2.8, 3.8), a = reachTo(rk, hand(fx), [dx - 50 * u, GY - 185 * u]);
      return door(dx, lit, t) + (lit > .4 ? rings(dx, GY - 120 * u, 110 * u, lt) : '') + fig({ x: fx, s: .95, dress: o.dress, pose: settle(t, lt, 1.9, 2.4), aim: a ? { F: a } : null, look: [dx, GY - 190 * u] }); } }),
  time_freeze: o => ({ at: [CX, GY - 360 * u],
    back: (lt, t) => reveal(tile(386, 0, x => city(x, 5, .22)), span(lt, 0, .8)),
    draw: (lt, t) => { const tt = Math.max(0, lt - 1.2);
      return crowd(4, { s: .55, gap: 130, cx: CX, alpha: .7 }, i => ({ pose: [P.stand(), P.walk(.1), P.ask(0), P.walk(.35)][i], dress: [o.dress, 'shirt', 'abaya', 'hoodie'][i] })) + clock(CX, GY - 360 * u, 78, tt, .8) + sparkDrop(lt, [CX, GY - 360 * u], .2, .6); } }),
  crowd_question: o => ({ at: [CX, GY - 340 * u],
    back: (lt, t) => reveal(tile(386, -t, x => city(x, 8, .22)), span(lt, 0, .8)),
    draw: (lt, t) => { const fi = 1; let s = crowd(4, { s: .62, gap: 145 }, i => ({ pose: P.ask(t + i * .23), dress: [o.dress, 'abaya', 'shirt', 'hoodie'][i] })); const h = crowd.last[fi]; return s + qmark(h.top[0], h.top[1] - 36 * u, 56, span(lt, .2, .6)); } }),
  growth_bars: o => ({ at: [CX + 100 * u + 102 * u, GY - 290 * u],
    back: (lt, t) => reveal(mountains(0, .2), span(lt, 0, .8)),
    draw: (lt, t) => { const k = span(lt, .1, 1.6, easeOut), bx = CX + 100 * u; return bars(bx, [.25, .48, .74, 1], k) + fig({ x: CX - 170 * u, s: .95, dress: o.dress, pose: seqPose(lt, [[0, P.idle(t)], [.8, P.point()]]), look: [bx, GY - 200 * u] }) + sparkDrop(lt, [bx + 102 * u, GY - 285 * u], 1.2, .5); } }),
  silence_pause: o => ({ at: [CX, GY - 165 * u],
    back: (lt, t) => reveal(tile(430, 0, x => arcade(x, 4, 107, 120, .18)), span(lt, 0, .9)),
    draw: (lt, t) => rings(CX + 150 * u, GY - 190 * u, 110 * u, t * .35, 3) + fig({ x: CX - 80 * u, s: .95, dress: o.dress, pose: seqPose(lt, [[0, P.idle(t)], [.9, P.lookUp()]]) }) }),
  army_march: o => ({ at: [CX + 100 * u, GY - 160 * u], scroll: 60,
    back: (lt, t) => mountains(-t * 3, .22) + dunes(-t * 12, 26, 60, .3, 1),
    draw: (lt, t) => sun(CX + 120 * u, .55, t) + crowd(4, { s: .6, gap: 135, cx: CX - 60 * u + wob(t, .12, 30 * u) }, i => ({ pose: walkIn(t + i * .15, span(lt, 0, .6)), dress: [o.dress, 'thobe', 'thobe', o.dress][i] })) }),
  commander_speech: o => ({ at: [CX - 200 * u, GY - 370 * u],
    back: (lt, t) => reveal(tile(430, 0, x => arcade(x, 4, 107, 120, .2)), span(lt, 0, .9)),
    draw: (lt, t) => { const f = fig({ x: CX - 200 * u, s: .95, dress: o.dress, pose: seqPose(lt, [[0, P.idle(t)], [.5, P.raise(t)]]), air: 0 }); return crowd(3, { s: .55, gap: 125, cx: CX + 150 * u }, i => ({ pose: i === 1 ? P.lookUp() : P.stand(), dress: ['thobe', 'abaya', 'shirt'][i] })) + f + arcs(fig.last.head[0] + 70 * u, fig.last.head[1] + 30 * u, 70 * u, t, 3); } }),
  deep_thinker: o => ({ at: [CX + 110 * u, GY - 270 * u],
    back: (lt, t) => reveal(tile(386, -t * 1.5, x => city(x, 6, .2)), span(lt, 0, .85)),
    draw: (lt, t) => { const k = span(lt, .2, 1.4, easeOut);
      return fig({ x: CX - 60 * u, s: .98, dress: o.dress, pose: seqPose(lt, [[0, P.idle(t)], [.6, P.think()]]) }) + qmark(CX + 90 * u, GY - 280 * u, 52, k) + rings(CX + 90 * u, GY - 240 * u, 75 * u, t * .4, 2); } }),
  exhausted_rest: o => ({ at: [CX, GY - 90 * u],
    back: (lt, t) => reveal(mountains(0, .18), span(lt, 0, .8)),
    draw: (lt, t) => { const k = span(lt, .15, 1.2, easeOut);
      return fig({ x: CX - 20 * u, s: .95, dress: o.dress, pose: seqPose(lt, [[0, P.sad()], [.7, P.lie()]]) }) + glow(CX + 120 * u, GY - 140 * u, 110 * u * k, .35) + sparkDrop(lt, [CX + 120 * u, GY - 140 * u], .4, .6); } }),
  fast_rush: o => ({ at: [CX + 140 * u, GY - 160 * u], scroll: 140,
    back: (lt, t) => mountains(-t * 7, .22) + dunes(-t * 24, 26, 56, .35, 0),
    draw: (lt, t) => { const e = enter(lt, 0, .8, 'left');
      return fig({ x: CX - 50 * u + e.dx * .4, s: .96, dress: o.dress, pose: P.run(t, 2.3) }) + arcs(CX + 90 * u, GY - 190 * u, 85 * u, t * 1.5, 3); } })
};

const LIB_BG = {
  mosque_dawn: 'peach',
  night_lantern: 'night',
  city_book: 'cream',
  nile_door: 'sand',
  time_freeze: 'sand',
  crowd_question: 'navy',
  growth_bars: 'peach',
  silence_pause: 'navy',
  army_march: 'cream',
  commander_speech: 'sand',
  deep_thinker: 'cream',
  exhausted_rest: 'night',
  fast_rush: 'sand'
};

const LIB_SFX = {
  mosque_dawn: [[.4, 'riser', -9], [2.6, 'chime', -5]],
  night_lantern: [[.3, 'step', -8], [.7, 'step', -8], [1.1, 'step', -8], [1.5, 'step', -8]],
  city_book: [[2.3, 'chime', -6]],
  nile_door: [[2.5, 'thud', -8], [3, 'chime', -5]],
  time_freeze: [[.55, 'ding', -7], [1.5, 'tick', -8], [2, 'tick', -8]],
  crowd_question: [[.3, 'pop', -8], [.5, 'pop', -8]],
  growth_bars: [[.3, 'pop', -8], [1.2, 'ding', -7]],
  silence_pause: [[.2, 'soft', -10]],
  army_march: [[.3, 'step', -8], [.8, 'step', -8], [1.3, 'step', -8]],
  commander_speech: [[.3, 'pop', -8]],
  deep_thinker: [[.3, 'pop', -8]],
  exhausted_rest: [[.2, 'soft', -9]],
  fast_rush: [[.2, 'step', -7], [.5, 'step', -7], [.8, 'step', -7]]
};

const SERIES = {
  din: { dress: ['thobe', 'abaya', 'shirt', 'hoodie'], cta: 'تابعنا *للمزيد* من النور' },
  edu: { dress: ['shirt', 'hoodie', 'abaya', 'thobe'], cta: 'تابعنا *للمزيد* من الأفكار' },
  fun: { dress: ['hoodie', 'shirt', 'abaya', 'thobe'], cta: 'تابعنا *للمزيد* من المواقف' },
};

const TEMPLATE_TO_SERIES = {
  history: 'din',
  reflection: 'din',
  question: 'edu',
  entertainment: 'fun'
};

const TEMPLATE_CTA = {
  history: 'تابعنا *للمزيد* من التاريخ والنور',
  reflection: 'تأمّل معنا *للمزيد* من الوعي',
  question: 'تابعنا *للمزيد* من الأفكار',
  entertainment: 'تابعنا *للمزيد* من المواقف'
};

const TEMPLATE_FALLBACK_SCENES = {
  history: ['mosque_dawn', 'commander_speech', 'army_march', 'night_lantern'],
  reflection: ['deep_thinker', 'silence_pause', 'time_freeze', 'night_lantern'],
  question: ['deep_thinker', 'crowd_question', 'city_book', 'growth_bars'],
  entertainment: ['army_march', 'fast_rush', 'exhausted_rest', 'commander_speech']
};

const normalizeAr = (str = '') =>
  str
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآا]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();

const INTENT_RULES = [
  { id: 'fast_rush', words: ['يجري', 'تجري', 'سريع', 'بسرعه', 'ركض', 'مستعجل', 'متاخر', 'زحمه', 'مشوار'] },
  { id: 'exhausted_rest', words: ['نايم', 'ينام', 'تعب', 'مرهق', 'ارهاق', 'نعسان', 'سقط', 'يقع', 'يتعب', 'نوم'] },
  { id: 'deep_thinker', words: ['يفكر', 'تفكير', 'محتار', 'حيره', 'يتردد', 'تردد', 'بالمعقول', 'عقله', 'فكره', 'مشكله'] },
  { id: 'army_march', words: ['ميكروباص', 'طريق', 'محطه', 'ينزل', 'ركاب', 'مسير', 'جيش', 'صفوف', 'رحله', 'ماشي', 'يمشي'] },
  { id: 'commander_speech', words: ['سواق', 'قائد', 'خطبه', 'يخطب', 'يقول', 'يرد', 'ينادي', 'قرار', 'امر'] },
  { id: 'time_freeze', words: ['ساعه', 'الساعات', 'الوقت', 'وقت', 'عمر', 'زمن', 'يعدي', 'دقيقه', 'ثانيه', 'توقيت'] },
  { id: 'silence_pause', words: ['صوت', 'سكون', 'صمت', 'واقف', 'مجمد', 'هدوء', 'ساكت', 'لحظه'] },
  { id: 'growth_bars', words: ['نصر', 'نتيجه', 'تراكم', 'ينجح', 'نجاح', 'يكبر', 'تنمو', 'مجهود', 'تزيد', 'يتقدم'] },
  { id: 'nile_door', words: ['باب', 'فرصه', 'تتغير', 'يبدا', 'تبدا', 'جديد', 'اتجاه', 'يفتح', 'مخرج'] },
  { id: 'city_book', words: ['كتاب', 'تقرا', 'يقرا', 'علم', 'معلومه', 'مدينه', 'شارع', 'مكتب', 'ورقه', 'درس'] },
  { id: 'night_lantern', words: ['ليل', 'ضلمه', 'ظلام', 'فانوس', 'نور', 'امل', 'صحيت', 'تخيل', 'حلم'] },
  { id: 'mosque_dawn', words: ['مسجد', 'فجر', 'صلاه', 'شمس', 'ساحه', 'صباح'] },
  { id: 'crowd_question', words: ['ليه', 'ازاي', '؟', '?', 'ناس', 'اغلب', 'سؤال', 'مين', 'ايه'] }
];

function analyzeLineIntent(line, i, prev, tplKey = 'history') {
  const rawPlain = line.replace(/[*{}\/]/g, ' ');
  const normPlain = normalizeAr(rawPlain);

  let bestId = null;
  let bestScore = 0;

  for (const rule of INTENT_RULES) {
    let score = 0;
    for (const w of rule.words) {
      const nw = normalizeAr(w);
      if (rawPlain.includes(w) || normPlain.includes(nw)) {
        score += nw.length >= 4 ? 3 : 2;
      }
    }
    if (rule.id === prev && score > 0) score -= 1;
    if (score > bestScore) {
      bestScore = score;
      bestId = rule.id;
    }
  }

  if (bestId && LIB[bestId]) {
    return bestId;
  }

  const tplPool = (TEMPLATE_FALLBACK_SCENES[tplKey] || Object.keys(LIB)).filter((p) => p !== prev);
  const allPool = Object.keys(LIB).filter((p) => p !== prev);
  const pool = tplPool.length ? tplPool : allPool;
  return pool[i % pool.length];
}

function pickScene(line, i, prev, tplKey = 'history') {
  return analyzeLineIntent(line, i, prev, tplKey);
}

const LIGHT = ['cream', 'peach', 'sand'], DARK = ['navy', 'night'];

function resolveSeriesKey(opt = {}) {
  if (opt.series && SERIES[opt.series]) return opt.series;
  if (opt.template && TEMPLATE_TO_SERIES[opt.template]) return TEMPLATE_TO_SERIES[opt.template];
  return 'din';
}

function buildBeats(script, opt = {}) {
  const tplKey = opt.template || 'history';
  const seriesKey = resolveSeriesKey(opt);
  const S = SERIES[seriesKey] || SERIES.din;
  const effectiveCta = opt.cta || (opt.template && TEMPLATE_CTA[opt.template]) || S.cta;
  const lines = script.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const beats = [];

  if (opt.intro !== false) {
    beats.push({
      d: 2.6, bg: 'cream', text: '', push: .05, at: [CX, GY - 300 * u],
      sfx: [[.2, 'riser', -8], [1.3, 'chime', -5]],
      draw: (lt, t) => {
        const sy = GY - span(lt, .2, 1.2, easeOut) * 300 * u, k = span(lt, 1.1, 1.8);
        return glow(CX, sy, 160 * u, .5) + spark(CX + wob(lt, 1.5, 10 * u) * (1 - k), sy, lt, 1, 1.3) + (k > 0 ? rings(CX, sy, 110 * u, lt) : '') + logo(CX, H * .34, 118, k);
      }
    });
  }

  let prev = null, prevBg = 'cream';
  lines.forEach((line, i) => {
    const forcedScene = opt.scenes?.[i] && opt.scenes[i] !== 'auto' && LIB[opt.scenes[i]] ? opt.scenes[i] : null;
    const id = forcedScene || pickScene(line, i, prev, tplKey);
    const forcedDress = opt.dresses?.[i] && opt.dresses[i] !== 'auto' ? opt.dresses[i] : S.dress[i % S.dress.length];
    const o = { dress: forcedDress };
    const sc = LIB[id](o);
    const words = line.replace(/[*{}\/]/g, ' ').trim().split(/\s+/).length;
    let bg = opt.bgs?.[i] && opt.bgs[i] !== 'auto' ? opt.bgs[i] : LIB_BG[id];
    if (!opt.bgs?.[i] && (LIGHT.includes(bg)) === (LIGHT.includes(prevBg)) && bg === prevBg) {
      bg = LIGHT.includes(bg) ? DARK[i % 2] : LIGHT[i % 3];
    }
    const flip = LIGHT.includes(bg) !== LIGHT.includes(prevBg), shot = i % 3;
    beats.push({
      d: opt.durs?.[i] ?? Math.max(1.6, .42 * words + 1),
      bg,
      text: line,
      tr: opt.trs?.[i] || (beats.length ? (flip ? 'wipe' : 'iris') : 'cut'),
      at: sc.at,
      scroll: sc.scroll || 0,
      push: shot === 2 ? .07 : .03,
      focus: shot === 2 ? sc.at : null,
      pan: shot === 1 ? [(i % 2 ? -1 : 1) * 22, -6] : null,
      sfx: LIB_SFX[id] || [],
      back: sc.back,
      draw: sc.draw,
      scene: id,
      series: seriesKey
    });
    prev = id;
    prevBg = bg;
  });

  if (opt.outro !== false) {
    beats.push({
      d: 3.2, bg: 'navy', tr: 'iris', at: [CX, GY - 300 * u], text: effectiveCta, push: .04,
      sfx: [[.2, 'swell', -8], [1.2, 'chime', -5]],
      draw: (lt, t) => {
        const k = span(lt, .1, 1, easeOut);
        return glow(CX, GY - 300 * u, 200 * u * k, .55) + spark(CX, GY - 300 * u, t, k, 1.6) + rings(CX, GY - 300 * u, 120 * u, t) + logo(CX, H * .86, 70, span(lt, .8, 1.5), INK);
      }
    });
  }

  return beats;
}

window.buildBeats = buildBeats;
window.LIB_KEYS = Object.keys(LIB);
window.TEMPLATE_TO_SERIES = TEMPLATE_TO_SERIES;
