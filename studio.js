// studio.js — Khatt-w-Noor v3 studio layer (safe & modular)

const hasFn = (name) => typeof globalThis[name] === "function";
const callFn = (name, ...args) => (hasFn(name) ? globalThis[name](...args) : "");

const W = typeof globalThis.W === "number" ? globalThis.W : 1080;
const H = typeof globalThis.H === "number" ? globalThis.H : 1920;
const CX = typeof globalThis.CX === "number" ? globalThis.CX : W * 0.5;
const GY = typeof globalThis.GY === "number" ? globalThis.GY : H * 0.74;
const SAFE = typeof globalThis.SAFE === "number" ? globalThis.SAFE : H * 0.12;
const u = typeof globalThis.u === "number" ? globalThis.u : Math.min(W / 720, H / 900);
const INK = typeof globalThis.INK === "string" ? globalThis.INK : "#1B1511";
const OR = typeof globalThis.OR === "string" ? globalThis.OR : "#EE7B30";

const clamp = hasFn("clamp")
  ? globalThis.clamp
  : (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

const lerp = hasFn("lerp")
  ? globalThis.lerp
  : (a, b, t) => a + (b - a) * t;

const ease = hasFn("ease")
  ? globalThis.ease
  : (t) => {
      const x = clamp(t, 0, 1);
      return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    };

const easeIn = hasFn("easeIn")
  ? globalThis.easeIn
  : (t) => {
      const x = clamp(t, 0, 1);
      return x * x;
    };

const easeOut = hasFn("easeOut")
  ? globalThis.easeOut
  : (t) => {
      const x = clamp(t, 0, 1);
      return 1 - Math.pow(1 - x, 3);
    };

const span = hasFn("span")
  ? globalThis.span
  : (lt, a, b, fn = (x) => x) => {
      if (b <= a) return lt >= b ? 1 : 0;
      return fn(clamp((lt - a) / (b - a), 0, 1));
    };

const wob = hasFn("wob")
  ? globalThis.wob
  : (t, freq = 1, amp = 1, phase = 0) => Math.sin(t * freq * Math.PI * 2 + phase) * amp;

const f1 = hasFn("f1")
  ? globalThis.f1
  : (n) => Number(n || 0).toFixed(1);

const glow = (x, y, r, op = 0.4) =>
  hasFn("glow")
    ? callFn("glow", x, y, r, op)
    : `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${OR}" opacity="${clamp(op)}"/>`;

const rays = (x, y, r1, r2, count, k, rot, color, sw) =>
  hasFn("rays")
    ? callFn("rays", x, y, r1, r2, count, k, rot, color, sw)
    : "";

const rings = (x, y, r, t, count = 2) =>
  hasFn("rings") ? callFn("rings", x, y, r, t, count) : "";

const arcade = (x, n, w, h, op) =>
  hasFn("arcade") ? callFn("arcade", x, n, w, h, op) : "";

const mosque = (x, s, op) =>
  hasFn("mosque") ? callFn("mosque", x, s, op) : "";

const mountains = (dx, op) =>
  hasFn("mountains") ? callFn("mountains", dx, op) : "";

const dunes = (dx, h1, h2, op, seed) =>
  hasFn("dunes") ? callFn("dunes", dx, h1, h2, op, seed) : "";

const city = (x, n, op) =>
  hasFn("city") ? callFn("city", x, n, op) : "";

const palm = (x, h, t, op) =>
  hasFn("palm") ? callFn("palm", x, h, t, op) : "";

const door = (x, lit, t) =>
  hasFn("door") ? callFn("door", x, lit, t) : "";

const clock = (x, y, r, tt, s) =>
  hasFn("clock") ? callFn("clock", x, y, r, tt, s) : "";

const qmark = (x, y, size, k) =>
  hasFn("qmark") ? callFn("qmark", x, y, size, k) : "";

const bars = (x, vals, k) =>
  hasFn("bars") ? callFn("bars", x, vals, k) : "";

const sun = (x, s, t) =>
  hasFn("sun") ? callFn("sun", x, s, t) : "";

const arcs = (x, y, r, t, count) =>
  hasFn("arcs") ? callFn("arcs", x, y, r, t, count) : "";

const book = (x, y, k, t, s) =>
  hasFn("book") ? callFn("book", x, y, k, t, s) : "";

const lantern = (x, y, k, t) =>
  hasFn("lantern") ? callFn("lantern", x, y, k, t) : "";

const fig = (opts) =>
  hasFn("fig") ? callFn("fig", opts) : "";

const crowd = (count, opts, cb) =>
  hasFn("crowd") ? callFn("crowd", count, opts, cb) : "";

const P = typeof globalThis.P === "object" && globalThis.P !== null
  ? globalThis.P
  : {
      idle: () => ({}),
      stand: () => ({}),
      walk: () => ({}),
      ask: () => ({}),
      point: () => ({}),
      lookUp: () => ({}),
      raise: () => ({})
    };

const walkIn = (t, k) => (hasFn("walkIn") ? callFn("walkIn", t, k) : P.idle(t));
const mixPose = (a, b, k) => (hasFn("mixPose") ? callFn("mixPose", a, b, k) : b || a);
const seqPose = (lt, list) => {
  if (hasFn("seqPose")) return callFn("seqPose", lt, list);
  let cur = list[0]?.[1];
  for (const [tAt, pose] of list) {
    if (lt >= tAt) cur = pose;
  }
  return cur;
};
const enter = (lt, a, b, dir) =>
  hasFn("enter")
    ? callFn("enter", lt, a, b, dir)
    : { dx: 0, alpha: span(lt, a, b, easeOut) };

const tile = (stepW, offsetX, drawTile) => {
  if (hasFn("tile")) return callFn("tile", stepW, offsetX, drawTile);
  const w = Math.max(80, stepW * u);
  const shift = ((offsetX * u) % w + w) % w;
  let out = "";
  for (let x = -w - shift; x < W + w; x += w) {
    out += drawTile(x);
  }
  return out;
};

const reveal = (svg, k) =>
  k >= 0.999
    ? svg
    : k <= 0.01
    ? ""
    : svg.replace(
        /<path /g,
        `<path pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="${(1 - k).toFixed(3)}" `
      );

function spark(x, y, t, k = 1, r = 1) {
  const R = 10 * u * r;
  return (
    glow(x, y, R * 7, 0.5 * k) +
    rays(x, y, R * 1.6, R * 2.6, 4, k, t * 0.2, OR, 3) +
    `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R)}" fill="${OR}" opacity="${k}"/>`
  );
}

function sparkDrop(lt, to, t0 = 0.1, dur = 0.6) {
  const k = span(lt, t0, t0 + dur, easeIn);
  const x = to[0] + wob(lt, 1.2, 26 * u) * (1 - k);
  const y = lerp(SAFE + 20 * u, to[1], k);
  let s = "";
  for (let i = 4; i >= 1; i--) {
    s += `<circle cx="${f1(x)}" cy="${f1(y - i * 16 * u * (1 - k))}" r="${f1(
      (3.4 - i * 0.5) * u
    )}" fill="${OR}" opacity="${f1((0.5 - i * 0.09) * (1 - k * 0.6) * 100) / 100}"/>`;
  }
  return k <= 0
    ? ""
    : s + spark(x, y, lt, 1 - span(lt, t0 + dur + 0.5, t0 + dur + 1.1), 0.8);
}

const logo = (x, y, size, k = 1, ink = INK) =>
  `<text x="${f1(x)}" y="${f1(
    y
  )}" text-anchor="middle" direction="rtl" font-family="IBM Plex Sans Arabic, DejaVu Sans, sans-serif" font-weight="700" font-size="${
    size * u
  }" opacity="${clamp(k * 2)}" transform="translate(0 ${f1(
    (1 - easeOut(k)) * 16 * u
  )})"><tspan fill="${ink}">خط</tspan><tspan fill="${OR}"> ونور</tspan></text>`;

const reachTo = (rk, rest, to) =>
  rk > 0.001
    ? [rest[0] + (to[0] - rest[0]) * rk, rest[1] + (to[1] - rest[1]) * rk]
    : null;

const hand = (fx, s = 0.95) => [fx + 20 * u * s, GY - 155 * u * s];
const settle = (t, lt, a, b) =>
  mixPose(walkIn(t, span(lt, 0, 0.5)), P.idle(t), span(lt, a, b));

export const LIB = {
  mosque_dawn: (o) => ({
    at: [CX + 110 * u, GY - 300 * u],
    back: (lt, t) =>
      reveal(
        tile(430, -t * 2, (x) => arcade(x, 4, 107, 120, 0.2)) +
          mosque(CX + 100 * u, 1, 0.4),
        span(lt, 0, 0.9)
      ),
    draw: (lt, t) => {
      const sk = span(lt, 0.2, 2.2, easeOut);
      const sx = CX + 110 * u;
      const sy = GY + 70 * u - sk * 370 * u;
      const rk = span(lt, 2.5, 3.3);
      const fx = CX - 380 * u + span(lt, 0, 2.4, ease) * 340 * u;
      const a = reachTo(rk, hand(fx), [sx - 70 * u, sy + 55 * u]);
      return (
        glow(sx, sy, 62 * u * (3 + rk * 1.6), 0.5 + 0.2 * rk) +
        rays(sx, sy, 77 * u, 100 * u, 16, 1, t, OR, 2) +
        `<circle cx="${f1(sx)}" cy="${f1(sy)}" r="${f1(62 * u)}" fill="${OR}"/>` +
        (rk > 0.6 ? rings(sx, sy, 90 * u, lt) : "") +
        fig({
          x: fx,
          s: 0.95,
          dress: o.dress,
          pose: settle(t, lt, 2.1, 2.6),
          aim: a ? { F: a } : null,
          look: [sx, sy]
        })
      );
    }
  }),
  night_lantern: (o) => ({
    at: [CX - 20 * u, GY - 150 * u],
    scroll: 70,
    back: (lt, t) =>
      mountains(-t * 4, 0.22) +
      dunes(-t * 10, 30, 90, 0.28, 0) +
      dunes(-t * 22, 24, 52, 0.4, 2),
    draw: (lt, t) => {
      const e = enter(lt, 0, 1.1, "right");
      const fx = CX - 90 * u + e.dx;
      const h = [fx + 72 * u, GY - 178 * u];
      return (
        fig({
          x: fx,
          s: 0.95,
          dress: o.dress,
          alpha: e.alpha,
          pose: walkIn(t, span(lt, 0.1, 0.7)),
          aim: { F: h }
        }) + lantern(h[0], h[1], span(lt, 0.5, 1.2), t)
      );
    }
  }),
  city_book: (o) => ({
    at: [CX - 130 * u, GY - 225 * u],
    back: (lt, t) => reveal(tile(386, -t * 3, (x) => city(x, 3, 0.26)), span(lt, 0, 0.9)),
    draw: (lt, t) => {
      const fx = CX + 330 * u - span(lt, 0, 2.3, ease) * 370 * u;
      const bk = span(lt, 2.2, 3);
      const bx = fx - 90 * u;
      const by = GY - 225 * u;
      const a = reachTo(bk, [fx - 20 * u, GY - 150 * u], [bx + 16 * u, by + 40 * u]);
      return (
        fig({
          x: fx,
          s: 0.95,
          dir: -1,
          dress: o.dress,
          pose: settle(t, lt, 1.9, 2.5),
          aim: a ? { F: a } : null,
          look: bk > 0.1 ? [bx, by] : null
        }) + book(bx, by, bk, t, 0.8)
      );
    }
  }),
  nile_door: (o) => ({
    at: [CX + 220 * u, GY - 120 * u],
    scroll: 20,
    back: (lt, t) =>
      mountains(-t * 2, 0.22) +
      reveal(
        palm(CX - 300 * u, 250, t, 0.4) + palm(CX - 175 * u, 190, t + 1, 0.3),
        span(lt, 0, 0.9)
      ),
    draw: (lt, t) => {
      const dx = CX + 220 * u;
      const fx = CX - 360 * u + span(lt, 0, 2.2, ease) * (dx - 112 * u - CX + 360 * u);
      const rk = span(lt, 2.3, 3);
      const lit = span(lt, 2.8, 3.8);
      const a = reachTo(rk, hand(fx), [dx - 50 * u, GY - 185 * u]);
      return (
        door(dx, lit, t) +
        (lit > 0.4 ? rings(dx, GY - 120 * u, 110 * u, lt) : "") +
        fig({
          x: fx,
          s: 0.95,
          dress: o.dress,
          pose: settle(t, lt, 1.9, 2.4),
          aim: a ? { F: a } : null,
          look: [dx, GY - 190 * u]
        })
      );
    }
  }),
  time_freeze: (o) => ({
    at: [CX, GY - 360 * u],
    back: (lt) => reveal(tile(386, 0, (x) => city(x, 5, 0.22)), span(lt, 0, 0.8)),
    draw: (lt) => {
      const tt = Math.max(0, lt - 1.2);
      return (
        crowd(4, { s: 0.55, gap: 130, cx: CX, alpha: 0.7 }, (i) => ({
          pose: [P.stand(), P.walk(0.1), P.ask(0), P.walk(0.35)][i],
          dress: [o.dress, "shirt", "abaya", "hoodie"][i]
        })) +
        clock(CX, GY - 360 * u, 78, tt, 0.8) +
        sparkDrop(lt, [CX, GY - 360 * u], 0.2, 0.6)
      );
    }
  }),
  crowd_question: (o) => ({
    at: [CX, GY - 340 * u],
    back: (lt, t) => reveal(tile(386, -t, (x) => city(x, 8, 0.22)), span(lt, 0, 0.8)),
    draw: (lt, t) => {
      const fi = 1;
      const s = crowd(4, { s: 0.62, gap: 145 }, (i) => ({
        pose: P.ask(t + i * 0.23),
        dress: [o.dress, "abaya", "shirt", "hoodie"][i]
      }));
      const h = crowd.last?.[fi] || { top: [CX, GY - 220 * u] };
      return s + qmark(h.top[0], h.top[1] - 36 * u, 56, span(lt, 0.2, 0.6));
    }
  }),
  growth_bars: (o) => ({
    at: [CX + 100 * u + 102 * u, GY - 290 * u],
    back: (lt) => reveal(mountains(0, 0.2), span(lt, 0, 0.8)),
    draw: (lt, t) => {
      const k = span(lt, 0.1, 1.6, easeOut);
      const bx = CX + 100 * u;
      return (
        bars(bx, [0.25, 0.48, 0.74, 1], k) +
        fig({
          x: CX - 170 * u,
          s: 0.95,
          dress: o.dress,
          pose: seqPose(lt, [
            [0, P.idle(t)],
            [0.8, P.point()]
          ]),
          look: [bx, GY - 200 * u]
        }) +
        sparkDrop(lt, [bx + 102 * u, GY - 285 * u], 1.2, 0.5)
      );
    }
  }),
  silence_pause: (o) => ({
    at: [CX, GY - 165 * u],
    back: (lt) => reveal(tile(430, 0, (x) => arcade(x, 4, 107, 120, 0.18)), span(lt, 0, 0.9)),
    draw: (lt, t) =>
      rings(CX + 150 * u, GY - 190 * u, 110 * u, t * 0.35, 3) +
      fig({
        x: CX - 80 * u,
        s: 0.95,
        dress: o.dress,
        pose: seqPose(lt, [
          [0, P.idle(t)],
          [0.9, P.lookUp()]
        ])
      })
  }),
  army_march: (o) => ({
    at: [CX + 100 * u, GY - 160 * u],
    scroll: 60,
    back: (lt, t) =>
      mountains(-t * 3, 0.22) + dunes(-t * 12, 26, 60, 0.3, 1),
    draw: (lt, t) =>
      sun(CX + 120 * u, 0.55, t) +
      crowd(
        4,
        { s: 0.6, gap: 135, cx: CX - 60 * u + wob(t, 0.12, 30 * u) },
        (i) => ({
          pose: walkIn(t + i * 0.15, span(lt, 0, 0.6)),
          dress: [o.dress, "thobe", "thobe", o.dress][i]
        })
      )
  }),
  commander_speech: (o) => ({
    at: [CX - 200 * u, GY - 370 * u],
    back: (lt) => reveal(tile(430, 0, (x) => arcade(x, 4, 107, 120, 0.2)), span(lt, 0, 0.9)),
    draw: (lt, t) => {
      const f = fig({
        x: CX - 200 * u,
        s: 0.95,
        dress: o.dress,
        pose: seqPose(lt, [
          [0, P.idle(t)],
          [0.5, P.raise(t)]
        ]),
        air: 0
      });
      const head = fig.last?.head || [CX - 200 * u, GY - 220 * u];
      return (
        crowd(3, { s: 0.55, gap: 125, cx: CX + 150 * u }, (i) => ({
          pose: i === 1 ? P.lookUp() : P.stand(),
          dress: ["thobe", "abaya", "shirt"][i]
        })) +
        f +
        arcs(head[0] + 70 * u, head[1] + 30 * u, 70 * u, t, 3)
      );
    }
  })
};

export const LIB_BG = {
  mosque_dawn: "peach",
  night_lantern: "night",
  city_book: "cream",
  nile_door: "sand",
  time_freeze: "sand",
  crowd_question: "navy",
  growth_bars: "peach",
  silence_pause: "navy",
  army_march: "cream",
  commander_speech: "sand"
};

export const LIB_SFX = {
  mosque_dawn: [
    [0.4, "riser", -9],
    [2.6, "chime", -5]
  ],
  night_lantern: [
    [0.3, "step", -8],
    [0.7, "step", -8],
    [1.1, "step", -8],
    [1.5, "step", -8]
  ],
  city_book: [[2.3, "chime", -6]],
  nile_door: [
    [2.5, "thud", -8],
    [3, "chime", -5]
  ],
  time_freeze: [
    [0.55, "ding", -7],
    [1.5, "tick", -8],
    [2, "tick", -8]
  ],
  crowd_question: [
    [0.3, "pop", -8],
    [0.5, "pop", -8]
  ],
  growth_bars: [
    [0.3, "pop", -8],
    [1.2, "ding", -7]
  ],
  silence_pause: [[0.2, "soft", -10]],
  army_march: [
    [0.3, "step", -8],
    [0.8, "step", -8],
    [1.3, "step", -8]
  ],
  commander_speech: [[0.3, "pop", -8]]
};

const SERIES = {
  din: { dress: ["thobe", "abaya", "shirt", "hoodie"], cta: "تابعنا *للمزيد* من النور" },
  edu: { dress: ["shirt", "hoodie", "abaya", "thobe"], cta: "تابعنا *للمزيد* من الأفكار" },
  fun: { dress: ["hoodie", "shirt", "abaya", "thobe"], cta: "تابعنا *للمزيد* من المواقف" }
};

export const TEMPLATE_TO_SERIES = {
  history: "din",
  reflection: "din",
  question: "edu",
  entertainment: "fun"
};

const TEMPLATE_CTA = {
  history: "تابعنا *للمزيد* من التاريخ والنور",
  reflection: "تأمّل معنا *للمزيد* من الوعي",
  question: "تابعنا *للمزيد* من الأفكار",
  entertainment: "تابعنا *للمزيد* من المواقف"
};

const TEMPLATE_FALLBACK_SCENES = {
  history: ["mosque_dawn", "commander_speech", "army_march", "night_lantern"],
  reflection: ["silence_pause", "time_freeze", "night_lantern", "nile_door"],
  question: ["crowd_question", "city_book", "growth_bars", "nile_door"],
  entertainment: ["army_march", "silence_pause", "commander_speech", "crowd_question"]
};

const normalizeAr = (str = "") =>
  str
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآا]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();

const KEYS = [
  ["mosque_dawn", ["مسجد", "فجر", "صلاه", "شمس", "ساحه", "صباح"]],
  ["commander_speech", ["قائد", "خطبه", "قرار", "يخطب", "سواق", "يوجه", "يتكلم"]],
  ["army_march", ["مسير", "جيش", "صفوف", "رحله", "ميكروباص", "طريق", "محطه", "ينزل", "زحمه", "متاخر", "ركاب"]],
  ["time_freeze", ["ساعه", "الساعات", "الوقت", "وقت", "عمر", "زمن", "يعدي", "توقيت", "مرت"]],
  ["silence_pause", ["صوت", "سكون", "صمت", "واقف", "مجمد", "هدوء", "نايم", "ينام", "جنبه", "ساكت"]],
  ["growth_bars", ["نصر", "نتيجه", "تراكم", "ينجح", "نجاح", "يكبر", "تنمو", "مجهود", "تزيد"]],
  ["nile_door", ["باب", "فرصه", "تتغير", "يبدا", "تبدا", "جديد", "اتجاه", "يفتح"]],
  ["city_book", ["كتاب", "تقرا", "يقرا", "فكره", "علم", "معلومه", "مدينه", "شارع"]],
  ["night_lantern", ["ليل", "ضلمه", "ظلام", "فانوس", "نور", "امل", "صحيت", "تخيل"]],
  ["crowd_question", ["ليه", "ازاي", "؟", "?", "ناس", "اغلب", "حيره", "سؤال", "مين"]]
];

let RUN = 0;

function pickScene(line, i, prev, tplKey = "history") {
  const rawPlain = line.replace(/[*{}\/]/g, " ");
  const normPlain = normalizeAr(rawPlain);

  const scored = KEYS.map(([id, ks]) => {
    let score = 0;
    for (const k of ks) {
      const nk = normalizeAr(k);
      if (rawPlain.includes(k) || normPlain.includes(nk)) {
        score += nk.length >= 4 ? 3 : 2;
      }
    }
    return { id, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  const hit = scored.map((s) => s.id);
  const tplPool = (TEMPLATE_FALLBACK_SCENES[tplKey] || Object.keys(LIB)).filter((p) => p !== prev);
  const allPool = Object.keys(LIB).filter((p) => p !== "crowd_question" && p !== prev);
  const pool = tplPool.length ? tplPool : allPool;

  let id = hit.find((h) => h !== prev);
  if (!id && hit[0] && RUN < 1) {
    id = hit[0];
  }
  if (!id) {
    id = pool[i % pool.length];
  }

  RUN = id === prev ? RUN + 1 : 0;
  return id;
}

const LIGHT = ["cream", "peach", "sand"];
const DARK = ["navy", "night"];

function resolveSeriesKey(opt = {}) {
  if (opt.series && SERIES[opt.series]) return opt.series;
  if (opt.template && TEMPLATE_TO_SERIES[opt.template]) return TEMPLATE_TO_SERIES[opt.template];
  return "din";
}

export function buildBeats(script, opt = {}) {
  RUN = 0;
  const tplKey = opt.template || "history";
  const seriesKey = resolveSeriesKey(opt);
  const S = SERIES[seriesKey] || SERIES.din;
  const effectiveCta = opt.cta || (opt.template && TEMPLATE_CTA[opt.template]) || S.cta;
  const lines = String(script || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const beats = [];

  if (opt.intro !== false) {
    beats.push({
      d: 2.6,
      bg: "cream",
      text: "",
      push: 0.05,
      at: [CX, GY - 300 * u],
      sfx: [
        [0.2, "riser", -8],
        [1.3, "chime", -5]
      ],
      draw: (lt, t) => {
        const sy = GY - span(lt, 0.2, 1.2, easeOut) * 300 * u;
        const k = span(lt, 1.1, 1.8);
        return (
          glow(CX, sy, 160 * u, 0.5) +
          spark(CX + wob(lt, 1.5, 10 * u) * (1 - k), sy, lt, 1, 1.3) +
          (k > 0 ? rings(CX, sy, 110 * u, lt) : "") +
          logo(CX, H * 0.34, 118, k)
        );
      }
    });
  }

  let prev = null;
  let prevBg = "cream";
  lines.forEach((line, i) => {
    const forcedScene =
      opt.scenes?.[i] && opt.scenes[i] !== "auto" && LIB[opt.scenes[i]] ? opt.scenes[i] : null;
    const id = forcedScene || pickScene(line, i, prev, tplKey);
    const forcedDress =
      opt.dresses?.[i] && opt.dresses[i] !== "auto"
        ? opt.dresses[i]
        : S.dress[i % S.dress.length];
    const o = { dress: forcedDress };
    const sc = LIB[id](o);
    const words = line.replace(/[*{}\/]/g, " ").trim().split(/\s+/).filter(Boolean).length;
    let bg = opt.bgs?.[i] && opt.bgs[i] !== "auto" ? opt.bgs[i] : LIB_BG[id];
    if (!opt.bgs?.[i] && LIGHT.includes(bg) === LIGHT.includes(prevBg) && bg === prevBg) {
      bg = LIGHT.includes(bg) ? DARK[i % 2] : LIGHT[i % 3];
    }
    const flip = LIGHT.includes(bg) !== LIGHT.includes(prevBg);
    const shot = i % 3;
    beats.push({
      d: opt.durs?.[i] ?? Math.max(1.6, 0.42 * words + 1),
      bg,
      text: line,
      tr: opt.trs?.[i] || (beats.length ? (flip ? "wipe" : "iris") : "cut"),
      at: sc.at,
      scroll: sc.scroll || 0,
      push: shot === 2 ? 0.07 : 0.03,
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
      d: 3.2,
      bg: "navy",
      tr: "iris",
      at: [CX, GY - 300 * u],
      text: effectiveCta,
      push: 0.04,
      sfx: [
        [0.2, "swell", -8],
        [1.2, "chime", -5]
      ],
      draw: (lt, t) => {
        const k = span(lt, 0.1, 1, easeOut);
        return (
          glow(CX, GY - 300 * u, 200 * u * k, 0.55) +
          spark(CX, GY - 300 * u, t, k, 1.6) +
          rings(CX, GY - 300 * u, 120 * u, t) +
          logo(CX, H * 0.86, 70, span(lt, 0.8, 1.5), INK)
        );
      }
    });
  }

  return beats;
}

globalThis.buildBeats = buildBeats;
globalThis.LIB_KEYS = Object.keys(LIB);
globalThis.TEMPLATE_TO_SERIES = TEMPLATE_TO_SERIES;
