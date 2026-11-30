function scene(b, t) {
  const lt = t - b.t, p = PAL[b.bg] || PAL.cream;
  BG = p;
  INK = p.ink;

  // 1. حسابات الكاميرا (Cinematography)
  const z = 1 + (b.push ?? .03) * span(lt, 0, b.d, ease);
  const cx = b.focus ? b.focus[0] : CX, cy = b.focus ? b.focus[1] : MID;
  const pn = b.pan ? span(lt, 0, b.d, ease) : 0;

  // اهتزاز خفيف للكاميرا (Handheld shake)
  const shakeX = wob(t, 0.8, 3 * u);
  const shakeY = wob(t, 1.1, 2 * u, 0.5);

  // 2. طبقات Parallax
  const panX_bg = b.pan ? b.pan[0] * pn * u * 0.15 : 0;
  const panX_fg = b.pan ? b.pan[0] * pn * u * 1.0 : 0;

  // 3. Depth of Field عند تجاوز الزووم 1.05
  const blurAmount = z > 1.05 ? Math.min(4.5, ((z - 1.05) * 28) * u) : 0;
  const dofId = gid();
  const dofDefs = blurAmount > 0
    ? `<defs><filter id="${dofId}" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${f1(blurAmount)}"/></filter></defs>`
    : '';
  const dofAttr = blurAmount > 0 ? ` filter="url(#${dofId})"` : '';

  const backLayer = `<g${dofAttr} transform="translate(${f1(-panX_bg)} 0)">${b.back ? b.back(lt, t, b) : ''}</g>`;
  const groundLayer = ground(p, t, b.scroll || 0);
  const figLayer = `<g transform="translate(${f1(-panX_fg)} 0)">${b.draw ? b.draw(lt, t, b) : ''}</g>`;

  const inner = backLayer + groundLayer + figLayer;

  // 4. الـ Vignette (تعتيم الأطراف)
  const vigId = gid();
  const vigOpacity = p.dark ? 0.35 : 0.45;
  const vignette = `
    <defs>
      <radialGradient id="${vigId}" cx="50%" cy="50%" r="70%">
        <stop offset="50%" stop-color="transparent"/>
        <stop offset="100%" stop-color="#000" stop-opacity="${vigOpacity}"/>
      </radialGradient>
    </defs>
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#${vigId})" pointer-events="none"/>
  `;

  return backdrop(p, lt) +
    dofDefs +
    `<g transform="translate(${f1(cx + shakeX)} ${f1(cy + shakeY)}) scale(${z.toFixed(4)}) translate(${f1(-cx)} ${f1(-cy)})">` +
      inner +
    `</g>` +
    vignette;
}
