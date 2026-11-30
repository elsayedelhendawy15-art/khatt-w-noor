// engine.js v3 — Khatt-w-Noor (خط ونور) Cinematic Engine
// Added: Parallax, DoF (Depth of Field), Vignette, Camera Shake, Foreground Particles.
const CFG = window.CFG || { W: 1080, H: 1920 };
const W = CFG.W, H = CFG.H, PORT = H > W;
const u = Math.min(W / 720, H / 900);
const GY = H * (PORT ? 0.745 : 0.84);
const CX = W / 2;
const MID = GY - 150 * u;
const SAFE = H * (PORT ? .37 : .36);
const OR = '#EE7B30', OR2 = '#F6A35F';
const PAL = {
  cream: { bg: '#EFE6DA', ink: '#1B1511', dark: 0 },
  peach: { bg: '#F6DEC6', ink: '#1B1511', dark: 0 },
  sand:  { bg: '#E9DFD0', ink: '#1B1511', dark: 0 },
  navy:  { bg: '#1D2131', ink: '#F1E6D8', dark: 1 },
  night: { bg: '#111915', ink: '#F1E6D8', dark: 1, stars: 1 },
};
let INK = '#1B1511', BG = PAL.cream;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => (k = clamp(k), k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const easeOut = k => 1 - Math.pow(1 - clamp(k), 3);
const easeIn = k => Math.pow(clamp(k), 2.2);
const back = k => { k = clamp(k); const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const lin = k => clamp(k);
const span = (t, a, b, f = ease) => f(clamp((t - a) / (b - a)));
const wob = (t, f = 1, a = 1, ph = 0) => Math.sin((t * f + ph) * Math.PI * 2) * a;
const rad = d => d * Math.PI / 180;
const pt = (x, y, ang, len) => [x + Math.sin(rad(ang)) * len, y + Math.cos(rad(ang)) * len];
const rnd = s => { s = Math.sin(s * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
let GID = 0; const gid = () => 'k' + (GID++);
const f1 = n => Math.round(n * 10) / 10;

// ---------------- background + ground ----------------
function backdrop(p, lt = 0, scroll = 0) {
  let s = `<rect x="-10" y="-10" width="${W + 20}" height="${H + 20}" fill="${p.bg}"/>`;
  if (p.stars) for (let i = 0; i < 46; i++) {
    const x = rnd(i) * W, y = rnd(i + 99) * GY * .95, tw = .25 + .5 * (.5 + .5 * Math.sin(lt * 2 + i));
    s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1((1 + rnd(i + 7) * 1.4) * u)}" fill="#F1E6D8" opacity="${f1(tw * 10) / 10}"/>`;
  }
  return s;
}
function ground(p, lt = 0, scroll = 0) {
  const o = -(lt * scroll * u) % (40 * u);
  return `<line x1="-50" y1="${GY}" x2="${W + 50}" y2="${GY}" stroke="${p.ink}" stroke-opacity=".55" stroke-width="${2 * u}"/>
  <line x1="-50" y1="${GY + 20 * u}" x2="${W + 50}" y2="${GY + 20 * u}" stroke="${p.ink}" stroke-opacity=".22" stroke-width="${1.6 * u}" stroke-dasharray="${18 * u} ${22 * u}" stroke-dashoffset="${o}"/>
  <line x1="-50" y1="${GY + 42 * u}" x2="${W + 50}" y2="${GY + 42 * u}" stroke="${p.ink}" stroke-opacity=".12" stroke-width="${1.4 * u}" stroke-dasharray="${10 * u} ${30 * u}" stroke-dashoffset="${o * 1.6}"/>`;
}

// ---------------- the stickman ----------------
const SK = { r: 28, torso: 118, ua: 58, la: 56, th: 84, sh: 82, lw: 10.5 };
const P = {
  stand: () => ({ lean: 0, head: 0, aF: [8, 6], aB: [-8, -4], lF: [4, 0], lB: [-4, 0] }),
  walk: (t, sp = 1.25) => { const k = Math.sin(t * sp * Math.PI * 2); return { lean: 3, head: 2, aF: [-24 * k, 16], aB: [24 * k, 16], lF: [26 * k, -Math.max(0, -38 * k) - 4], lB: [-26 * k, -Math.max(0, 38 * k) - 4], bob: Math.abs(Math.cos(t * sp * Math.PI * 2)) * 5 }; },
  run: (t, sp = 2.2) => { const k = Math.sin(t * sp * Math.PI * 2); return { lean: 14, head: 0, aF: [-50 * k, 85], aB: [50 * k, 85], lF: [44 * k, -Math.max(18, -80 * k)], lB: [-44 * k, -Math.max(18, 80 * k)], bob: Math.abs(Math.cos(t * sp * Math.PI * 2)) * 14 }; },
  lie: () => ({ rot: 90, lean: 0, head: -6, aF: [10, 0], aB: [4, 0], lF: [2, 0], lB: [-2, 0] }),
  kneel: () => ({ lean: 6, head: 6, aF: [20, 10], aB: [10, 10], lF: [4, -92], lB: [-2, -88] }),
  sad: () => ({ lean: 24, head: 22, aF: [6, 0], aB: [-2, 0], lF: [4, 0], lB: [-4, 0] }),
  raise: (t = 0) => ({ lean: -3, head: -10, aF: [168 + wob(t, .7, 4), 4], aB: [154 + wob(t, .7, 4, .3), 8], lF: [5, 0], lB: [-5, 0] }),
  dua: () => ({ lean: 2, head: -8, aF: [40, 112], aB: [30, 118], lF: [4, 0], lB: [-4, 0] }),
  kneelDua: () => ({ lean: 8, head: -6, aF: [40, 112], aB: [30, 118], lF: [4, -92], lB: [-2, -88] }),
  ask: (t = 0) => ({ lean: 0, head: -6, aF: [150 + wob(t, 1.2, 6), 22], aB: [-6, -4], lF: [5, 0], lB: [-5, 0] }),
  point: () => ({ lean: 2, head: 0, aF: [92, 0], aB: [-8, -4], lF: [6, 0], lB: [-6, 0] }),
  think: () => ({ lean: 0, head: 10, aF: [24, 148], aB: [30, 70], lF: [4, 0], lB: [-4, 0] }),
  shrug: () => ({ lean: 0, head: -4, aF: [48, 96], aB: [38, 96], lF: [6, 0], lB: [-6, 0] }),
  cheer: (t = 0) => ({ lean: -4, head: -12, aF: [150, 40 + wob(t, 2, 15)], aB: [140, 40 - wob(t, 2, 15)], lF: [10, -6], lB: [-10, -6], bob: Math.abs(wob(t, 2, 14)) }),
  sit: () => ({ lean: -6, head: 2, aF: [40, 40], aB: [-30, 10], lF: [92, -4], lB: [86, -2] }),
  bow: () => ({ lean: 62, head: 12, aF: [62, 8], aB: [56, 8], lF: [4, 0], lB: [-4, 0] }),
  lookUp: () => ({ lean: -4, head: -26, aF: [6, 4], aB: [-8, -4], lF: [4, 0], lB: [-4, 0] }),
  shock: () => ({ lean: -12, head: -8, aF: [120, 40], aB: [110, 40], lF: [10, 0], lB: [-12, 0] }),
};
const mixPose = (a, b, k) => { const o = {}; for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) { const va = a[key] ?? (Array.isArray(b[key]) ? [0, 0] : 0), vb = b[key] ?? (Array.isArray(a[key]) ? [0, 0] : 0); o[key] = Array.isArray(va) ? va.map((v, i) => lerp(v, vb[i], k)) : lerp(va, vb, k); } return o; };

const mx = (a, b, k) => { const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
function outfit(name) { const d = BG.dark; return ({
  thobe:  { kind: 'robe', top: d ? '#E9E1D4' : '#FAF5EC', hem: .72, head: 'cap', headCol: d ? '#CFC5B4' : '#FAF5EC' },
  abaya:  { kind: 'robe', top: d ? '#8E99B0' : '#3A4A5E', hem: .92, head: 'hijab', headCol: d ? '#8E99B0' : '#3A4A5E' },
  hoodie: { kind: 'pants', top: d ? '#7F8CA6' : '#6F7F94', bot: d ? '#4C566C' : '#3D4557', tw: 3.2, head: 'hood', headCol: d ? '#7F8CA6' : '#6F7F94' },
  shirt:  { kind: 'pants', top: d ? '#B8CBB8' : '#8DAE99', bot: d ? '#5A647A' : '#4B5264', tw: 2.7 },
})[name] || null; }
function ik(sh, tg, L1, L2) { const dx = tg[0] - sh[0], dy = tg[1] - sh[1], d = Math.min(Math.hypot(dx, dy), L1 + L2 - .5) || 1, th = Math.atan2(dx, dy) * 180 / Math.PI,
  A = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)) * 180 / Math.PI, B = Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)) * 180 / Math.PI; return [th - A, 180 - B]; }

function fig(o) {
  const { x = CX, g = GY, s = 1, dir = 1, pose = P.stand(), col = INK, alpha = 1, hl = 0, air = 0, dress = null, aim = null, look = null } = o;
  const p = { ...pose }, k = s * u, lean = p.lean || 0, of = dress ? outfit(dress) : null;
  const neck = pt(0, 0, 180 - lean, SK.torso), sh = pt(0, 0, 180 - lean, SK.torso - 10);
  const limb = (o2, a, L1, L2) => { const e = pt(...o2, a[0], L1); return [o2, e, pt(...e, a[0] + a[1], L2)]; };
  const rot = rad(p.rot || 0), cr = Math.cos(rot), sr = Math.sin(rot), R = ([a, b]) => [a * cr - b * sr, a * sr + b * cr];
  const LF = limb([0, 0], p.lF || [4, 0], SK.th, SK.sh), LB = limb([0, 0], p.lB || [-4, 0], SK.th, SK.sh);
  const A0 = [limb(sh, p.aF || [8, 6], SK.ua, SK.la), limb(sh, p.aB || [-8, -4], SK.ua, SK.la)], hc0 = pt(...neck, 180 - lean - (p.head || 0), SK.r + 4);
  const maxY = Math.max(...[...A0[0], ...A0[1], ...LF, ...LB, neck].map(R).map(q => q[1]), R(hc0)[1] + SK.r);
  const oy = g - (maxY + (of && of.kind === 'pants' ? 13.5 : SK.lw / 2)) * k - air * u - (p.bob || 0) * k;
  const loc = w => [(w[0] - x) / (k * dir), (w[1] - oy) / k];
  if (aim) for (const side in aim) p['a' + side] = ik(sh, loc(aim[side]), SK.ua, SK.la);
  if (look) { const t = loc(look); p.head = clamp((180 - lean - Math.atan2(t[0] - neck[0], t[1] - neck[1]) * 180 / Math.PI) * .5, -28, 28); }
  const AF = limb(sh, p.aF || [8, 6], SK.ua, SK.la), AB = limb(sh, p.aB || [-8, -4], SK.ua, SK.la), hc = pt(...neck, 180 - lean - (p.head || 0), SK.r + 4);
  const W2 = q => [x + q[0] * k * dir, oy + q[1] * k], Wp = q => W2(R(q)), path = pts => 'M' + pts.map(q => Wp(q).map(f1).join(' ')).join(' L');
  const c = hl ? OR : col, lw = SK.lw * k, ol = 2.2 * k, hw = Wp(hc), r = SK.r * k, bgc = BG.bg;
  const ink = (d, op = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f1(lw)}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="${op}"/>`;
  const sk = (d, w, cc) => `<path d="${d}" fill="none" stroke="${cc}" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const band = (d, w, cl, back) => sk(d, w + 2 * ol, back ? mx(c, bgc, .45) : c) + sk(d, w, back ? mx(cl, bgc, .3) : cl);
  const sleeve = (A, back) => { const w = [A[2][0] * .8 + A[1][0] * .2, A[2][1] * .8 + A[1][1] * .2]; return band(path([A[0], A[1], w]), lw * 1.9, of.top, back) + sk(path([w, A[2]]), lw, back ? mx(c, bgc, .45) : c); };
  const shoe = (L, back) => sk(path([L[2], [L[2][0] + 17, L[2][1] + 1]]), lw * 1.05, back ? mx(c, bgc, .45) : c);
  let svg = '';
  if (!of) svg = ink(path(LB), .5) + ink(path(AB), .5) + ink(path([[0, 0], neck])) + ink(path(LF)) + ink(path(AF));
  else if (of.kind === 'robe') {
    const kn = [(LF[1][0] + LB[1][0]) / 2, (LF[1][1] + LB[1][1]) / 2], an = [(LF[2][0] + LB[2][0]) / 2, (LF[2][1] + LB[2][1]) / 2], ay = Math.max(LF[2][1], LB[2][1]), hem = [lerp(kn[0], an[0], .8), ay - (1 - of.hem) * SK.sh];
    const vx = hem[0] - sh[0], vy = hem[1] - sh[1], L = Math.hypot(vx, vy) || 1, nx = -vy / L, ny = vx / L, wt = 25, wb = 44;
    const poly = [[sh[0] + nx * wt, sh[1] + ny * wt], [sh[0] - nx * wt, sh[1] - ny * wt], [hem[0] - nx * wb, hem[1] - ny * wb], [hem[0] + nx * wb, hem[1] + ny * wb]];
    const below = (L, back) => sk(path([[lerp(L[1][0], L[2][0], of.hem), lerp(L[1][1], L[2][1], of.hem)], L[2]]), lw, back ? mx(c, bgc, .5) : c) + shoe(L, back);
    svg = below(LB, 1) + below(LF, 0) + sleeve(AB, 1) + `<path d="M${poly.map(q => Wp(q).map(f1).join(' ')).join(' L')} Z" fill="${of.top}" stroke="${c}" stroke-width="${f1(ol)}" stroke-linejoin="round"/>` + sleeve(AF, 0);
  } else svg = band(path(LB), lw * 2.1, of.bot, 1) + shoe(LB, 1) + band(path(LF), lw * 2.1, of.bot) + shoe(LF) + sleeve(AB, 1)
      + band(path([[0, 0], pt(0, 0, 180 - lean, SK.torso - 6)]), lw * of.tw, of.top) + sleeve(AF, 0);
  if (of) svg += sk(path([pt(0, 0, 180 - lean, SK.torso - 8), hc]), lw, c);
  if (of && of.head === 'hijab') svg += band(path([hc, sh]), lw * 2.3, of.headCol) + `<circle cx="${f1(hw[0])}" cy="${f1(hw[1])}" r="${f1(r * 1.3)}" fill="${of.headCol}" stroke="${c}" stroke-width="${f1(ol)}"/><circle cx="${f1(hw[0] + r * .26 * dir)}" cy="${f1(hw[1])}" r="${f1(r * .78)}" fill="${c}"/>`;
  else if (of && of.head === 'hood') svg += `<circle cx="${f1(hw[0] - r * .22 * dir)}" cy="${f1(hw[1])}" r="${f1(r * 1.22)}" fill="${of.headCol}" stroke="${c}" stroke-width="${f1(ol)}"/><circle cx="${f1(hw[0] + r * .12 * dir)}" cy="${f1(hw[1])}" r="${f1(r * .9)}" fill="${c}"/>`;
  else {
    svg += `<circle cx="${f1(hw[0])}" cy="${f1(hw[1])}" r="${f1(r)}" fill="${c}"/>`;
    if (of && of.head === 'cap') { const a = rad(58), yy = hw[1] - r * Math.cos(a); svg += `<path transform="rotate(${f1((p.rot || 0) * dir)} ${f1(hw[0])} ${f1(hw[1])})" d="M${f1(hw[0] - r * Math.sin(a))} ${f1(yy)} A${f1(r)} ${f1(r)} 0 0 1 ${f1(hw[0] + r * Math.sin(a))} ${f1(yy)} Z" fill="${of.headCol}"/>`; }
  }
  fig.last = { head: hw, hr: r, handF: Wp(AF[2]), handB: Wp(AB[2]), top: [hw[0], hw[1] - r], foot: Wp(LF[2]), hip: W2([0, 0]), shoulder: Wp(sh) };
  return `<g opacity="${f1(alpha * 100) / 100}">${svg}</g>`;
}
function crowd(n, o = {}, fn = () => ({})) {
  const gap = (o.gap || 120) * u * (o.s || .6), x0 = (o.cx ?? CX) - gap * (n - 1) / 2; let s = ''; const heads = [];
  for (let i = 0; i < n; i++) { s += fig({ ...o, x: x0 + gap * i, ...fn(i) }); heads.push(fig.last); }
  crowd.last = heads; return s;
}

// ---------------- symbols ----------------
function glow(x, y, r, a = .55, c = OR) { const id = gid(); return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset=".45" stop-color="${c}" stop-opacity="${a * .35}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="url(#${id})"/>`; }
function rays(x, y, r1, r2, n, k = 1, t = 0, c = OR, w = 2.4) { let s = ''; for (let i = 0; i < n; i++) { const a = i / n * 360 + t * 8, L = lerp(r1, r2, .6 + .4 * Math.sin(t * 3 + i)); const [a1, b1] = pt(x, y, a, r1), [a2, b2] = pt(x, y, a, lerp(r1, L, k)); s += `<line x1="${f1(a1)}" y1="${f1(b1)}" x2="${f1(a2)}" y2="${f1(b2)}" stroke="${c}" stroke-width="${w * u}" stroke-linecap="round" opacity="${k}"/>`; } return s; }
function above(inner) { const id = gid(); return `<defs><clipPath id="${id}"><rect x="-10" y="-10" width="${W + 20}" height="${GY + 10}"/></clipPath></defs><g clip-path="url(#${id})">${inner}</g>`; }
function sun(x, k, t = 0, r = 62) { const R = r * u, y = GY + R * 1.2 - k * (R * 2.6 + 30 * u), id = gid();
  return glow(x, y, R * 3.2, .5) + `<defs><clipPath id="${id}"><rect x="-10" y="-10" width="${W + 20}" height="${GY + 10}"/></clipPath></defs><g clip-path="url(#${id})">${rays(x, y, R * 1.25, R * 1.6, 16, 1, t)}<circle cx="${f1(x)}" cy="${f1(y)}" r="${R}" fill="${OR}"/></g>`; }
function door(x, fill = 0, t = 0, w = 110, h = 230) { const ww = w * u, hh = h * u, x0 = x - ww / 2, y0 = GY - hh;
  const d = `M${x0} ${GY} L${x0} ${y0 + ww / 2} A${ww / 2} ${ww / 2} 0 0 1 ${x0 + ww} ${y0 + ww / 2} L${x0 + ww} ${GY} Z`;
  return (fill > 0 ? glow(x, y0 + hh * .45, hh * 1.1, .45 * fill) + above(rays(x, y0 + hh * .45, hh * .62, hh * .78, 18, fill, t)) : '') +
    `<path d="${d}" fill="${OR}" fill-opacity="${.25 + .6 * fill}" stroke="${INK}" stroke-width="${2.6 * u}"/>`; }
function rings(x, y, r0, t, n = 3, c = OR) { let s = ''; for (let i = 0; i < n; i++) { const ph = ((t * .55 + i / n) % 1), r = r0 * (.55 + ph * 1.1); s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="none" stroke="${c}" stroke-width="${2.4 * u}" opacity="${f1((1 - ph) * .9 * 100) / 100}"/>`; } return s; }
function book(x, y, k = 1, t = 0, s = 1) { const S = s * u, w = 44 * S, h = 56 * S; let lines = ''; for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) { const yy = y - h * .3 + i * h * .2; lines += `<line x1="${f1(x + sd * w * .22)}" y1="${f1(yy)}" x2="${f1(x + sd * w * .82)}" y2="${f1(yy)}" stroke="${OR}" stroke-width="${3 * S}" stroke-linecap="round"/>`; }
  return glow(x, y, 150 * S, .5 * k) + rays(x, y, 70 * S, 92 * S, 18, k, t) + `<g opacity="${k}"><rect x="${f1(x - w - 2 * S)}" y="${f1(y - h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="${3 * S}" fill="#F7D3B0"/><rect x="${f1(x + 2 * S)}" y="${f1(y - h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="${3 * S}" fill="#F7D3B0"/>${lines}</g>`; }
function clock(x, y, r, t, sp = 1, k = 1) { const R = r * u, [mx2, my2] = pt(x, y, 180 + t * 360 * sp, R * .75), [hx, hy] = pt(x, y, 180 + t * 30 * sp, R * .5);
  return `<g opacity="${k}"><circle cx="${x}" cy="${y}" r="${R}" fill="${BG.dark ? '#2a2f44' : '#FBF4EA'}" stroke="${INK}" stroke-width="${4 * u}"/><line x1="${x}" y1="${y}" x2="${f1(mx2)}" y2="${f1(my2)}" stroke="${OR}" stroke-width="${4 * u}" stroke-linecap="round"/><line x1="${x}" y1="${y}" x2="${f1(hx)}" y2="${f1(hy)}" stroke="${INK}" stroke-width="${5 * u}" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${4 * u}" fill="${INK}"/></g>`; }
function word(x, y, str, size = 60, k = 1, c = OR, w = 700) { return `<text x="${f1(x)}" y="${f1(y)}" text-anchor="middle" direction="rtl" font-family="IBM Plex Sans Arabic" font-weight="${w}" font-size="${size * u}" fill="${c}" opacity="${clamp(k * 2)}" transform="translate(0 ${f1((1 - easeOut(k)) * 14 * u)})">${str}</text>`; }
function bars(x, vals, k = 1, w = 46, hmax = 260) { let s = ''; const gap = 22 * u, ww = w * u, x0 = x - (vals.length * (ww + gap) - gap) / 2;
  vals.forEach((v, i) => { const hh = hmax * u * v * span(k, i * .15, i * .15 + .5, easeOut); s += `<rect x="${f1(x0 + i * (ww + gap))}" y="${f1(GY - hh)}" width="${f1(ww)}" height="${f1(hh)}" rx="${4 * u}" fill="${i === vals.length - 1 ? OR : INK}" opacity="${i === vals.length - 1 ? 1 : .55}"/>`; }); return s; }
function qmark(x, y, sz = 60, k = 1, c = OR) { return word(x, y, '؟', sz, k, c, 700); }
function arcs(x, y, r0, t, n = 4, c = OR) { let s = ''; for (let i = 0; i < n; i++) { const ph = (t * .35 + i / n) % 1, r = r0 * (.4 + ph); s += `<path d="M${f1(x - r)} ${f1(y)} A${f1(r)} ${f1(r)} 0 0 1 ${f1(x + r)} ${f1(y)}" fill="none" stroke="${c}" stroke-width="${2.6 * u}" opacity="${f1((1 - ph) * 80) / 100}"/>`; } return s; }

// ---------------- smooth motion ----------------
function seqPose(lt, keys, f = ease) { if (lt <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (lt <= keys[i][0]) return mixPose(keys[i - 1][1], keys[i][1], f((lt - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]))); return keys[keys.length - 1][1]; }
P.idle = (t = 0) => ({ lean: wob(t, .22, 1.2), head: wob(t, .17, 1.8, .3), aF: [8 + wob(t, .27, 2.5), 6], aB: [-8 - wob(t, .27, 2.5, .2), -4], lF: [4, 0], lB: [-4, 0], bob: Math.abs(wob(t, .22, 1)) * .8 });
const walkIn = (t, k, sp) => mixPose(P.idle(t), P.walk(t, sp), ease(k));
function enter(lt, t0 = 0, dur = 1, from = 'left') { const k = span(lt, t0, t0 + dur, easeOut), r = 1 - k; return { dx: from === 'left' ? -r * 320 * u : from === 'right' ? r * 320 * u : 0, dy: from === 'up' ? -r * 120 * u : 0, s: from === 'ground' ? .02 + .98 * back(k) : 1, alpha: clamp(k * 3), k }; }

// ---------------- line-art scenery ----------------
function ln(d, op = .4, w = 2.2, c = INK) { return `<path d="${d}" fill="none" stroke="${c}" stroke-opacity="${op}" stroke-width="${f1(w * u)}" stroke-linecap="round" stroke-linejoin="round"/>`; }
function tile(period, off, fn) { const P0 = period * u, o = ((off * u) % P0 + P0) % P0; let s = ''; for (let x = -P0 + o; x < W + P0; x += P0) s += fn(x); return s; }
function mosque(x, s = 1, op = .4) { const S = s * u, y = GY, m = x + 170 * S, F = f1;
  return ln(`M${F(x - 130 * S)} ${y} V${F(y - 70 * S)} H${F(x - 62 * S)} A${F(62 * S)} ${F(62 * S)} 0 0 1 ${F(x + 62 * S)} ${F(y - 70 * S)} H${F(x + 130 * S)} V${y} M${F(x)} ${F(y - 132 * S)} V${F(y - 156 * S)}`, op)
    + ln(`M${F(x - 34 * S)} ${y} V${F(y - 38 * S)} A${F(34 * S)} ${F(34 * S)} 0 0 1 ${F(x + 34 * S)} ${F(y - 38 * S)} V${y}`, op * .8)
    + ln(`M${F(m - 12 * S)} ${y} V${F(y - 230 * S)} M${F(m + 12 * S)} ${y} V${F(y - 230 * S)} M${F(m - 20 * S)} ${F(y - 190 * S)} H${F(m + 20 * S)} M${F(m - 12 * S)} ${F(y - 230 * S)} Q${F(m)} ${F(y - 282 * S)} ${F(m + 12 * S)} ${F(y - 230 * S)} M${F(m)} ${F(y - 262 * S)} V${F(y - 292 * S)}`, op); }
function arcade(x, n = 4, w = 96, h = 150, op = .35) { let d = `M${f1(x)} ${f1(GY - (h + 14) * u)} H${f1(x + n * w * u)}`; for (let i = 0; i < n; i++) { const a = x + i * w * u, r = (w / 2 - 8) * u; d += ` M${f1(a + 8 * u)} ${GY} V${f1(GY - h * u + r)} A${f1(r)} ${f1(r)} 0 0 1 ${f1(a + (w - 8) * u)} ${f1(GY - h * u + r)} V${GY}`; } return ln(d, op); }
function city(x, seed = 1, op = .3) { const ws = [58, 46, 72, 50, 64, 60]; let d = '', c = x; ws.forEach((w, i) => { const h = (90 + rnd(seed + i * 3 + 1) * 170) * u, ww = w * u; d += `M${f1(c)} ${GY} V${f1(GY - h)} H${f1(c + ww)} V${GY}`; for (let r = 0; r < Math.floor(h / (34 * u)) - 1; r++) d += ` M${f1(c + ww * .25)} ${f1(GY - (28 + r * 34) * u)} h${f1(ww * .18)} M${f1(c + ww * .6)} ${f1(GY - (28 + r * 34) * u)} h${f1(ww * .18)}`; c += ww + 6 * u; }); return ln(d, op, 2); }
function dunes(off, amp = 34, base = 70, op = .3, ph = 0, per = 520) { return tile(per, off, x => { let d = ''; for (let i = 0; i <= 26; i++) d += (i ? 'L' : 'M') + f1(x + i / 26 * per * u) + ' ' + f1(GY - (base + amp * (.5 + .5 * Math.sin(i / 26 * Math.PI * 2 + ph))) * u); return ln(d, op, 2.2); }); }
function mountains(off, op = .25) { return tile(420, off, x => ln('M' + [[0, 40], [70, 170], [120, 110], [190, 250], [260, 120], [310, 160], [420, 40]].map(([a, b]) => f1(x + a * u) + ' ' + f1(GY - b * u)).join(' L'), op, 2.2)); }
function palm(x, h = 260, t = 0, op = .5) { const tx = x + 26 * u + wob(t, .2, 4 * u), ty = GY - h * u; let d = `M${f1(x)} ${GY} Q${f1(x + 4 * u)} ${f1(GY - h * .55 * u)} ${f1(tx)} ${f1(ty)}`;
  [[-1, 100, 60], [-1, 62, 20], [-1, 30, -10], [1, 100, 60], [1, 62, 20], [1, 30, -10]].forEach(([sg, L, dr], i) => { const ex = tx + sg * L * u + wob(t, .3, 3 * u, i * .17), ey = ty + dr * u; d += ` M${f1(tx)} ${f1(ty)} Q${f1(tx + sg * L * .55 * u)} ${f1(ty - 42 * u)} ${f1(ex)} ${f1(ey)}`; }); return ln(d, op, 2.4); }
function lantern(x, y, k = 1, t = 0) { const S = u, a = wob(t, .55, 5); return glow(x, y + 38 * S, 140 * S, .5 * k) + `<g opacity="${clamp(k * 3)}" transform="rotate(${f1(a)} ${f1(x)} ${f1(y)})"><path d="M${f1(x)} ${f1(y)} V${f1(y + 8 * S)}" stroke="${INK}" stroke-width="${3 * S}" stroke-linecap="round"/><path d="M${f1(x - 11 * S)} ${f1(y + 18 * S)} Q${f1(x)} ${f1(y + 2 * S)} ${f1(x + 11 * S)} ${f1(y + 18 * S)} Z" fill="${INK}"/><rect x="${f1(x - 15 * S)}" y="${f1(y + 18 * S)}" width="${30 * S}" height="${44 * S}" rx="${8 * S}" fill="${OR}"/><rect x="${f1(x - 11 * S)}" y="${f1(y + 62 * S)}" width="${22 * S}" height="${6 * S}" rx="${2 * S}" fill="${INK}"/></g>`; }

// Foreground Particles
function particles_foreground(t) {
  let s = '';
  const count = 16;
  for (let i = 0; i < count; i++) {
    const speed = 0.5 + rnd(i) * 1.5;
    const x = (rnd(i + 10) * W + t * 20 * speed) % W;
    const y = rnd(i + 20) * H;
    const size = (1 + rnd(i + 30) * 2.5) * u;
    const opacity = 0.25 + rnd(i + 40) * 0.4;
    const color = BG.dark ? '#F1E6D8' : '#D8CCBD';
    s += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(size)}" fill="${color}" opacity="${f1(opacity * 100) / 100}" />`;
  }
  return s;
}

// ---------------- captions (HTML overlay) ----------------
function parseCap(src) { const toks = []; let hl = false, i = 0;
  while (i < src.length) { const c = src[i];
    if (c === ' ') { i++; continue; } if (c === '/') { toks.push({ br: 1 }); i++; continue; }
    if (c === '{') { const j = src.indexOf('}', i); toks.push({ w: src.slice(i + 1, j), sm: 1, hl }); i = j + 1; continue; }
    let w = ''; while (i < src.length && !' /{'.includes(src[i])) { if (src[i] === '*') { if (w) { toks.push({ w, hl }); w = ''; } hl = !hl; i++; continue; } w += src[i++]; }
    if (w) toks.push({ w, hl }); }
  return toks; }
function buildCaps() {
  const root = document.getElementById('caps');
  if (!root) return;
  root.innerHTML = '';
  (window.BEATS || []).forEach((b) => {
    const d = document.createElement('div');
    d.className = 'cap';
    b._toks = parseCap(b.text || '');
    b._spans = [];
    b._toks.forEach(tk => {
      if (tk.br) { d.appendChild(document.createElement('br')); return; }
      const s = document.createElement('span');
      s.textContent = tk.w;
      s.className = (tk.hl ? 'hl ' : '') + (tk.sm ? 'sm' : '');
      d.appendChild(s);
      d.appendChild(document.createTextNode(' '));
      b._spans.push(s);
    });
    root.appendChild(d);
    b._el = d;
  });
}
function wordTimes(b) {
  if (b._wt) return b._wt;
  const n = (b._spans || []).length;
  if (b.w && b.w.length === n) return (b._wt = b.w);
  const lens = (b._spans || []).map(s => Math.max(2, s.textContent.length));
  const tot = lens.reduce((a, c) => a + c, 0) || 1;
  const span0 = Math.min(b.d * .72, n * .42 + .1);
  let acc = 0;
  return (b._wt = lens.map(l => { const v = .12 + span0 * acc / tot; acc += l; return v; }));
}
function drawCaps(t) {
  (window.BEATS || []).forEach((b) => {
    if (!b._el) return;
    const lt = t - b.t, on = lt > -0.01 && lt < b.d + .05;
    b._el.style.display = on ? 'block' : 'none';
    if (!on) return;
    const out = b.hold ? 1 : 1 - span(lt, b.d - .3, b.d - .08, lin), wt = wordTimes(b);
    (b._spans || []).forEach((s, j) => {
      const k = span(lt, wt[j], wt[j] + .2, easeOut);
      s.style.opacity = (k * out).toFixed(3);
      s.style.transform = `translateY(${((1 - k) * 14 * u).toFixed(1)}px)`;
    });
  });
}

// ---------------- frame (v3 Cinematic) ----------------
const TD = { iris: .42, wipe: .24, fade: .35, cut: 0, none: 0 };

function scene(b, t) {
  const lt = t - b.t, p = PAL[b.bg] || PAL.cream; BG = p; INK = p.ink;
  const z = 1 + (b.push ?? .03) * span(lt, 0, b.d, ease);
  const cx = b.focus ? b.focus[0] : CX, cy = b.focus ? b.focus[1] : MID;
  const pn = b.pan ? span(lt, 0, b.d, ease) : 0;
  const shakeX = wob(t, 0.8, 2.5 * u);
  const shakeY = wob(t, 1.1, 1.8 * u, 0.5);
  const panX_bg = b.pan ? b.pan[0] * pn * u * 0.15 : 0;
  const panX_fg = b.pan ? b.pan[0] * pn * u * 1.0 : 0;

  const backLayer = `<g transform="translate(${f1(-panX_bg)} 0)">${b.back ? b.back(lt, t, b) : ''}</g>`;
  const groundLayer = ground(p, t, b.scroll || 0);
  const figLayer = `<g transform="translate(${f1(-panX_fg)} 0)">${b.draw ? b.draw(lt, t, b) : ''}</g>`;
  const inner = backLayer + groundLayer + figLayer;

  const vigId = gid();
  const vignette = `
    <defs>
      <radialGradient id="${vigId}" cx="50%" cy="50%" r="70%">
        <stop offset="50%" stop-color="transparent"/>
        <stop offset="100%" stop-color="#000" stop-opacity="0.35"/>
      </radialGradient>
    </defs>
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#${vigId})" pointer-events="none"/>
  `;

  return backdrop(p, lt) +
    `<g transform="translate(${f1(cx + shakeX)} ${f1(cy + shakeY)}) scale(${z.toFixed(4)}) translate(${f1(-cx)} ${f1(-cy)})">` +
      inner +
    `</g>` +
    vignette;
}

function render(t) {
  GID = 0;
  const beats = window.BEATS || [];
  if (!beats.length) return;
  let i = 0;
  for (let j = 0; j < beats.length; j++) if (t >= beats[j].t - .06) i = j;
  const cur = beats[i], tr = i > 0 ? (cur.tr || 'iris') : 'cut', td = TD[tr] || 0;

  let svg = '';
  if (i > 0 && td > 0 && t < cur.t + td) {
    const p = clamp((t - (cur.t - .06)) / (td + .06)), prev = beats[i - 1];
    svg += scene(prev, t);
    const id = gid();
    if (tr === 'iris') {
      const [ax, ay] = cur.at || [CX, MID], R = Math.hypot(Math.max(ax, W - ax), Math.max(ay, H - ay)) * ease(p) + 3 * u;
      svg += `<defs><clipPath id="${id}"><circle cx="${f1(ax)}" cy="${f1(ay)}" r="${f1(R)}"/></clipPath></defs><g clip-path="url(#${id})">${scene(cur, t)}</g><circle cx="${f1(ax)}" cy="${f1(ay)}" r="${f1(R)}" fill="none" stroke="${OR}" stroke-width="${3 * u}" opacity="${f1((1 - p) * 100) / 100}"/>`;
    } else if (tr === 'wipe') {
      const X = W * (1 - ease(p));
      svg += `<defs><clipPath id="${id}"><rect x="${f1(X)}" y="-10" width="${W + 10}" height="${H + 20}"/></clipPath></defs><g clip-path="url(#${id})">${scene(cur, t)}</g><rect x="${f1(X - 3 * u)}" y="-10" width="${5 * u}" height="${H + 20}" fill="${OR}"/>`;
    } else {
      svg += `<g opacity="${p.toFixed(3)}">${scene(cur, t)}</g>`;
    }
  } else {
    svg += scene(cur, t);
  }

  svg += particles_foreground(t);
  const svgEl = document.getElementById('svg');
  if (svgEl) svgEl.innerHTML = svg;
  drawCaps(t);
}

function meta() {
  const beats = window.BEATS || [];
  return { dur: window.DUR, W, H, beats: beats.map(b => ({ t: b.t, d: b.d, tr: b.tr || 'iris', bg: b.bg, words: (b._spans || []).map(s => s.textContent), sfx: b.sfx || [] })) };
}

function init() {
  const beats = window.BEATS || [];
  if (window.TIMING) {
    if (TIMING.beats.length !== beats.length) throw new Error(`timing.js has ${TIMING.beats.length} beats, scene has ${beats.length}`);
    TIMING.beats.forEach((x, i) => Object.assign(beats[i], x));
    window.DUR = TIMING.dur;
  }
  let t = 0;
  beats.forEach(b => { if (b.t == null) b.t = t; t = b.t + b.d; });
  window.DUR = window.DUR || t;
  const st = document.getElementById('stage');
  if (st) { st.style.width = W + 'px'; st.style.height = H + 'px'; }
  const sv = document.getElementById('svg');
  if (sv) { sv.setAttribute('width', W); sv.setAttribute('height', H); sv.setAttribute('viewBox', `0 0 ${W} ${H}`); }
  buildCaps();
  beats.forEach(b => {
    const c = b._el;
    if (!c) return;
    c.style.top = H * (PORT ? .235 : .2) + 'px';
    c.style.transform = 'translateY(-50%)';
    c.style.fontSize = (b.size || 1) * (PORT ? 64 : 54) * u + 'px';
    c.style.lineHeight = '1.45';
    c.style.setProperty('--ink', (PAL[b.bg] || PAL.cream).ink);
  });
  render(0);
}

window.BEATS = window.BEATS || [];
window.PAL = PAL;
window.init = init;
window.render = render;
window.meta = meta;
window.buildCaps = buildCaps;
window.drawCaps = drawCaps;
