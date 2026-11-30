function scene(b, t) { 
  const lt = t - b.t, p = PAL[b.bg] || PAL.cream; BG = p; INK = p.ink;
  
  // 1. حسابات الكاميرا (Cinematography)
  const z = 1 + (b.push ?? .03) * span(lt, 0, b.d, ease); 
  const cx = b.focus ? b.focus[0] : CX, cy = b.focus ? b.focus[1] : MID; 
  const pn = b.pan ? span(lt, 0, b.d, ease) : 0;
  
  // اهتزاز الكاميرا (Handheld shake) - بيتحرك ببطء وبشكل عشوائي
  const shakeX = wob(t, 0.8, 3 * u); 
  const shakeY = wob(t, 1.1, 2 * u, 0.5);

  // 2. طبقات Parallax
  // الطبقة البعيدة (الخلفية) بتتحرك ببطء (0.15)
  const panX_bg = b.pan ? b.pan[0] * pn * u * 0.15 : 0;
  // الطبقة القريبة (الأرض والشخصية) بتتحرك بالسرعة الكاملة (1.0)
  const panX_fg = b.pan ? b.pan[0] * pn * u * 1.0 : 0;

  // 3. تطبيق Depth of Field (ضبابية الخلفية لو الكاميرا عاملة زوم)
  // لو الـ z أكبر من 1.05، نطبق blur على الخلفية
  const dofFilter = z > 1.05 ? `filter="url(#dof)"` : '';
  
  const backLayer = `<g ${dofFilter} transform="translate(${f1(-panX_bg)} 0)">${b.back ? b.back(lt, t, b) : ''}</g>`;
  const groundLayer = ground(p, t, b.scroll || 0);
  const figLayer = `<g transform="translate(${f1(-panX_fg)} 0)">${b.draw ? b.draw(lt, t, b) : ''}</g>`;
  
  const inner = backLayer + groundLayer + figLayer;
  
  // 4. الـ Vignette (تعتيم الأطراف)
  const vigId = gid();
  const vignette = `
    <defs>
      <radialGradient id="${vigId}" cx="50%" cy="50%" r="70%">
        <stop offset="50%" stop-color="transparent"/>
        <stop offset="100%" stop-color="#000" stop-opacity="0.5"/>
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
