/* ============================================================================
 * The Weird Guy Comics — Shared Comic Engine Kit (Zero-Build)
 * Reusable math/easing, SVG primitives, recurring characters/props,
 * synthesized Web Audio cartoon SFX, and player/scrubber/progress mounter.
 * Author attribution: superbear1859
 * ============================================================================ */
(function (global) {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const INK = '#1E1B24';
  const PAPER = '#FFFEFA';
  const FONT = "'Humor Sans', 'Comic Neue', 'Comic Sans MS', 'Chalkboard SE', 'Marker Felt', cursive, sans-serif";

  // ==========================================================================
  // MATH & EASING
  // ==========================================================================
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const invLerp = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
  const easeInOutCubic = (t) => {
    t = clamp(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  };
  const easeOutBack = (t, s = 1.70158) => {
    t = clamp(t) - 1;
    return 1 + (s + 1) * t * t * t + s * t * t;
  };
  const easeOutElastic = (t) => {
    t = clamp(t);
    if (t === 0 || t === 1) return t;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
  };
  const easeOutBounce = (t) => {
    t = clamp(t);
    const n1 = 7.5625, d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) { t -= 1.5 / d1; return n1 * t * t + 0.75; }
    if (t < 2.5 / d1) { t -= 2.25 / d1; return n1 * t * t + 0.9375; }
    t -= 2.625 / d1;
    return n1 * t * t + 0.984375;
  };

  // ==========================================================================
  // SVG PRIMITIVES
  // ==========================================================================
  const esc = (str) => String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  function svgText(x, y, text, opts = {}) {
    const {
      size = 28,
      weight = '700',
      fill = INK,
      anchor = 'middle',
      rot = 0,
      opacity = 1,
      stroke = 'none',
      strokeWidth = 0,
      letterSpacing = 0.3
    } = opts;
    if (opacity <= 0.005) return '';
    const tf = rot ? ` transform="rotate(${rot.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"` : '';
    const st = stroke !== 'none'
      ? ` stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round" paint-order="stroke"`
      : '';
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${letterSpacing}" opacity="${opacity.toFixed(3)}"${st}${tf}>${esc(text)}</text>`;
  }

  function svgMultiText(x, y, lines, opts = {}) {
    const arr = Array.isArray(lines) ? lines : [String(lines)];
    const lineH = opts.lineHeight || (opts.size || 24) * 1.18;
    const startY = y - ((arr.length - 1) * lineH) / 2;
    return arr.map((line, i) => svgText(x, startY + i * lineH, line, opts)).join('');
  }

  function speechBubble(opts) {
    const {
      cx, cy, rx, ry,
      tailX, tailY,
      tails = null,
      lines = [],
      fontSize = 22,
      lineHeight,
      fill = '#FFFFFF',
      stroke = INK,
      strokeWidth = 3.2,
      textColor = INK,
      spiky = false,
      scale = 1,
      opacity = 1,
      rot = 0
    } = opts;
    if (opacity <= 0.005 || scale <= 0.01) return '';

    const tailList = Array.isArray(tails)
      ? tails
      : (tailX !== undefined && tailY !== undefined ? [{ x: tailX, y: tailY }] : []);

    let shape = '';
    if (spiky) {
      const spikes = 16, pts = [];
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i / (spikes * 2)) * Math.PI * 2;
        const m = i % 2 === 0 ? 1.12 : 0.88;
        pts.push(`${(Math.cos(a) * rx * m).toFixed(1)},${(Math.sin(a) * ry * m).toFixed(1)}`);
      }
      let tailSvg = '';
      for (const tl of tailList) {
        const dx = tl.x - cx, dy = tl.y - cy, ang = Math.atan2(dy, dx);
        tailSvg += `<path d="M ${(Math.cos(ang - 0.25) * rx * 0.72).toFixed(1)} ${(Math.sin(ang - 0.25) * ry * 0.72).toFixed(1)} L ${dx.toFixed(1)} ${dy.toFixed(1)} L ${(Math.cos(ang + 0.25) * rx * 0.72).toFixed(1)} ${(Math.sin(ang + 0.25) * ry * 0.72).toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round" stroke-linecap="round"/>`;
      }
      shape = `${tailSvg}<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round"/>`;
    } else {
      const k = 0.55228;
      const d = [
        `M 0 ${(-ry).toFixed(1)}`,
        `C ${(rx * k * 1.03).toFixed(1)} ${(-ry * 0.99).toFixed(1)}, ${(rx * 1.02).toFixed(1)} ${(-ry * k).toFixed(1)}, ${(rx * 0.99).toFixed(1)} 0`,
        `C ${(rx * 1.01).toFixed(1)} ${(ry * k * 1.02).toFixed(1)}, ${(rx * k).toFixed(1)} ${(ry * 1.02).toFixed(1)}, 0 ${(ry * 0.99).toFixed(1)}`,
        `C ${(-rx * k * 1.02).toFixed(1)} ${(ry * 1.01).toFixed(1)}, ${(-rx * 1.02).toFixed(1)} ${(ry * k).toFixed(1)}, ${(-rx * 0.99).toFixed(1)} 0`,
        `C ${(-rx * 1.01).toFixed(1)} ${(-ry * k * 1.02).toFixed(1)}, ${(-rx * k).toFixed(1)} ${(-ry * 1.02).toFixed(1)}, 0 ${(-ry).toFixed(1)} Z`
      ].join(' ');
      let tailSvg = '', maskSvg = '';
      for (const tl of tailList) {
        const dx = tl.x - cx, dy = tl.y - cy, ang = Math.atan2(dy, dx);
        const b1x = Math.cos(ang - 0.24) * rx * 0.85, b1y = Math.sin(ang - 0.24) * ry * 0.85;
        const b2x = Math.cos(ang + 0.24) * rx * 0.85, b2y = Math.sin(ang + 0.24) * ry * 0.85;
        const midX = (b1x + b2x) * 0.35 + dx * 0.35, midY = (b1y + b2y) * 0.35 + dy * 0.35;
        tailSvg += `<path d="M ${b1x.toFixed(1)} ${b1y.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${dx.toFixed(1)} ${dy.toFixed(1)} Q ${(midX + (b2x - b1x) * 0.3).toFixed(1)} ${(midY + (b2y - b1y) * 0.3).toFixed(1)} ${b2x.toFixed(1)} ${b2y.toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round" stroke-linecap="round"/>`;
        maskSvg += `<path d="M ${(b1x * 0.95).toFixed(1)} ${(b1y * 0.95).toFixed(1)} L ${(dx * 0.78).toFixed(1)} ${(dy * 0.78).toFixed(1)} L ${(b2x * 0.95).toFixed(1)} ${(b2y * 0.95).toFixed(1)} Z" fill="${fill}" stroke="none"/>`;
      }
      shape = `${tailSvg}<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round"/>${maskSvg}`;
    }

    const txt = svgMultiText(0, 6, lines, {
      size: fontSize,
      lineHeight: lineHeight || fontSize * 1.15,
      fill: textColor
    });
    return `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${scale.toFixed(3)})" opacity="${opacity.toFixed(3)}">${shape}${txt}</g>`;
  }

  function thoughtBubble(opts) {
    const {
      cx, cy, rx, ry,
      dotStartX, dotStartY,
      lines = [],
      fontSize = 20,
      lineHeight,
      fill = '#FFFFFF',
      stroke = INK,
      textColor = INK,
      scale = 1,
      opacity = 1
    } = opts;
    if (opacity <= 0.005 || scale <= 0.01) return '';
    let dots = '';
    if (dotStartX !== undefined && dotStartY !== undefined) {
      const radii = [5.5, 8.5, 11.5];
      radii.forEach((r, idx) => {
        const frac = (idx + 1) / 4;
        const dx = lerp(dotStartX - cx, 0, frac * 0.85);
        const dy = lerp(dotStartY - cy, 0, frac * 0.85);
        dots += `<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2.8"/>`;
      });
    }
    const bumps = 10;
    let cloud = '';
    for (let i = 0; i < bumps; i++) {
      const a = (i / bumps) * Math.PI * 2;
      const bx = Math.cos(a) * rx * 0.72;
      const by = Math.sin(a) * ry * 0.72;
      cloud += `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="${(Math.min(rx, ry) * 0.42).toFixed(1)}" fill="${fill}" stroke="${stroke}" stroke-width="3.2"/>`;
    }
    const centerFill = `<ellipse cx="0" cy="0" rx="${(rx * 0.82).toFixed(1)}" ry="${(ry * 0.8).toFixed(1)}" fill="${fill}"/>`;
    const txt = svgMultiText(0, 6, lines, { size: fontSize, lineHeight: lineHeight || fontSize * 1.15, fill: textColor });
    return `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${scale.toFixed(3)})" opacity="${opacity.toFixed(3)}">${dots}${cloud}${centerFill}${txt}</g>`;
  }

  function handArrow(x1, y1, x2, y2, cx, cy, color = INK, strokeWidth = 3) {
    const ang = Math.atan2(y2 - cy, x2 - cx), len = 12;
    return `<g stroke="${color}" stroke-width="${strokeWidth}" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}"/>
      <path d="M ${(x2 - Math.cos(ang - 0.5) * len).toFixed(1)} ${(y2 - Math.sin(ang - 0.5) * len).toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} L ${(x2 - Math.cos(ang + 0.5) * len).toFixed(1)} ${(y2 - Math.sin(ang + 0.5) * len).toFixed(1)}"/>
    </g>`;
  }

  function wrapPanel(innerSvg, opts = {}) {
    const {
      panelNum = null,
      shakeX = 0,
      shakeY = 0,
      bg = PAPER,
      paper = 'blank',
      binderHole = false,
      idPrefix = 'wg'
    } = opts;
    const clipId = `${idPrefix}_clip`;
    const patId = `${idPrefix}_ht`;
    const badge = panelNum !== null
      ? `<g opacity="0.8"><rect x="20" y="786" width="38" height="32" rx="7" fill="#FFF" stroke="${INK}" stroke-width="2.4"/>${svgText(39, 810, String(panelNum), { size: 21 })}</g>`
      : '';

    let paperOverlay = `<rect x="12" y="12" width="576" height="816" fill="url(#${patId})"/>`;
    if (paper === 'notebook') {
      let lines = '<line x1="12" y1="220" x2="588" y2="220" stroke="#F43F5E" stroke-width="1.6" opacity="0.22"/>';
      for (let x = 56; x <= 560; x += 52) {
        lines += `<line x1="${x}" y1="12" x2="${x}" y2="828" stroke="#60A5FA" stroke-width="1.2" opacity="0.20"/>`;
      }
      const hole = binderHole ? `<circle cx="535" cy="778" r="18" fill="#E5E7EB" stroke="#CBD5E1" stroke-width="2"/>` : '';
      paperOverlay = `${lines}${hole}`;
    }

    return `<svg xmlns="${NS}" viewBox="0 0 600 840" width="100%" height="100%" style="background:${bg};">
      <defs>
        <clipPath id="${clipId}"><rect x="12" y="12" width="576" height="816" rx="4"/></clipPath>
        <pattern id="${patId}" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.2" fill="#94A3B8" opacity="0.12"/></pattern>
      </defs>
      <rect x="0" y="0" width="600" height="840" fill="${bg}"/>
      ${paperOverlay}
      <g clip-path="url(#${clipId})"><g transform="translate(${shakeX.toFixed(1)} ${shakeY.toFixed(1)})">${innerSvg}</g></g>
      <rect x="10" y="10" width="580" height="820" rx="6" fill="none" stroke="${INK}" stroke-width="4.2"/>
      ${badge}
    </svg>`;
  }

  // ==========================================================================
  // RECURRING CHARACTERS & PROPS
  // ==========================================================================

  // Canonical Weird Guy: oval head, iconic V-shaped ANGRY EYEBROWS above forehead
  // (NEVER duplicate eyebrows!), bean torso, expressive eyes & open oval mouth.
  function weirdGuy(opts = {}) {
    const {
      x = 300, y = 500, scale = 1, rot = 0,
      eyes = 'normal',
      mouth = 'open',
      arms = 'out',
      reachLeft = false,
      reachRight = false,
      cartoonButt = false,
      buttFire = false,
      buttAsh = false,
      jetpack = false,
      extraHeadSvg = '',
      extraBackSvg = '',
      t = 0,
      opacity = 1
    } = opts;
    if (opacity <= 0.005 || scale <= 0.005) return '';

    const mouthPulse = mouth === 'yell' ? 1 + Math.sin(t * 28) * 0.09 : 1;
    const browDip = mouth === 'yell' ? Math.sin(t * 28) * 1.6 : 0;
    const fS = 0.92 + 0.14 * Math.sin(t * 24);

    let backSvg = extraBackSvg || '';
    if (buttFire) {
      backSvg += `<g transform="translate(8 36)">
        <g transform="scale(${fS.toFixed(3)})">
          <path d="M 4 -44 L 44 -76 L 54 -38 L 106 -52 L 86 -6 L 128 16 L 84 44 L 102 86 L 44 66 L 22 92 L -4 52 Z"
                fill="#F97316" stroke="#DC2626" stroke-width="3.6" stroke-linejoin="round"/>
          <path d="M 6 -26 L 34 -48 L 42 -20 L 76 -26 L 62 6 L 86 20 L 54 42 L 24 58 L 0 34 Z" fill="#FDE047" opacity="0.9"/>
        </g>
        <path d="M 0 -22 C 36 -30, 62 -12, 54 6 C 48 16, 36 16, 28 10 C 44 22, 48 42, 26 48 C 6 52, -4 34, -2 20 Z"
              fill="#FFFFFF" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
      </g>`;
    } else if (cartoonButt) {
      backSvg += `<g transform="translate(8 36)">
        <path d="M 0 -22 C 36 -30, 62 -12, 54 6 C 48 16, 36 16, 28 10 C 44 22, 48 42, 26 48 C 6 52, -4 34, -2 20 Z"
              fill="#FFFFFF" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
      </g>`;
    } else if (buttAsh) {
      backSvg += `<g transform="translate(18 46)">
        <ellipse cx="14" cy="18" rx="22" ry="9" fill="#64748B" stroke="${INK}" stroke-width="2.4"/>
        <circle cx="8" cy="2" r="4" fill="#94A3B8"/><circle cx="22" cy="-6" r="3" fill="#94A3B8"/>
      </g>`;
    }

    if (jetpack) {
      backSvg += `<g transform="translate(18 6)">
        <rect x="0" y="-12" width="24" height="52" rx="7" fill="#94A3B8" stroke="${INK}" stroke-width="3.2"/>
        <path d="M 5 40 L 12 ${(68 + Math.sin(t * 36) * 10).toFixed(1)} L 19 40 Z" fill="#F97316" stroke="#DC2626" stroke-width="2"/>
      </g>`;
    }

    const torso = `<path d="M -2 -8 C -16 -2, -16 44, 0 54 C 15 44, 15 -2, 2 -8 Z" fill="#FFF" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>`;
    const legSvg = `<path d="M -5 51 Q -14 75 -22 98 M 5 51 Q 14 75 22 98" stroke="${INK}" stroke-width="3.6" stroke-linecap="round" fill="none"/>`;

    let armSvg = `<path d="M -11 14 L -48 22 M 11 14 L 48 18" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`;
    if (reachLeft || arms === 'reachLeft') {
      armSvg = `<path d="M -11 14 Q -78 -12 -145 28 M 11 14 L 48 18" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`;
    } else if (reachRight || arms === 'reachRight') {
      armSvg = `<path d="M -11 14 L -46 18 M 11 14 Q 58 26 98 -8" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`;
    } else if (arms === 'up') {
      armSvg = `<path d="M -11 12 L -50 -20 M 11 12 L 50 -16" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`;
    } else if (arms === 'down') {
      armSvg = `<path d="M -11 14 L -34 52 M 11 14 L 34 52" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`;
    } else if (arms === 'flying') {
      armSvg = `<path d="M -11 10 L -46 32 M 11 10 L 46 32" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`;
    } else if (arms === 'comic') {
      armSvg = `<path d="M -11 14 L -46 18 M 11 14 L 46 14" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
        <g transform="translate(46 -18) rotate(4)">
          <rect x="0" y="0" width="52" height="66" rx="3" fill="#FEF9C3" stroke="${INK}" stroke-width="2.8"/>
          <path d="M 8 18 Q 16 12 22 18 Q 28 12 36 18" fill="none" stroke="#2563EB" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M 10 34 L 42 34 L 34 28 M 42 34 L 34 40" fill="none" stroke="#64748B" stroke-width="2.2" stroke-linecap="round"/>
          <circle cx="26" cy="52" r="7" fill="#FFF" stroke="${INK}" stroke-width="2"/>
          <circle cx="26" cy="54" r="2.5" fill="${INK}"/>
        </g>`;
    }

    const head = `<path d="M 0 -92 C 26 -93, 44 -74, 42 -48 C 43 -22, 24 -7, 0 -8 C -25 -7, -43 -23, -42 -49 C -43 -75, -24 -92, 0 -92 Z" fill="#FFF" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>`;
    const eyebrows = `<path d="M -25 ${(-108 + browDip * 0.4).toFixed(1)} L 0 ${(-70 + browDip).toFixed(1)} L 25 ${(-108 + browDip * 0.4).toFixed(1)}" fill="none" stroke="${INK}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>`;

    let eyeSvg = `<path d="M -12 -75 L -11 -56 M 12 -75 L 13 -56" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`;
    if (eyes === 'angry') eyeSvg = `<path d="M -14 -76 L -12 -55 M 14 -76 L 12 -55" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/>`;
    else if (eyes === 'squint') eyeSvg = `<path d="M -22 -70 L -10 -62 L -22 -54 M 22 -70 L 10 -62 L 22 -54" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    else if (eyes === 'chill') eyeSvg = `<path d="M -20 -66 L -6 -66 M 6 -66 L 20 -66" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`;
    else if (eyes === 'wide') eyeSvg = `<circle cx="-13" cy="-65" r="7" fill="#FFF" stroke="${INK}" stroke-width="3"/><circle cx="-13" cy="-65" r="3" fill="${INK}"/><circle cx="13" cy="-65" r="7" fill="#FFF" stroke="${INK}" stroke-width="3"/><circle cx="13" cy="-65" r="3" fill="${INK}"/>`;

    let mouthSvg = `<ellipse cx="0" cy="-36" rx="12" ry="17" fill="${INK}"/>`;
    if (mouth === 'yell') {
      mouthSvg = `<g transform="translate(0 -34) scale(1 ${mouthPulse.toFixed(3)})"><ellipse cx="0" cy="0" rx="14" ry="20" fill="${INK}"/><ellipse cx="0" cy="10" rx="8" ry="6" fill="#DC2626" opacity="0.85"/></g>`;
    } else if (mouth === 'smug') {
      mouthSvg = `<path d="M -15 -40 Q 0 -24 15 -40" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`;
    } else if (mouth === 'flat') {
      mouthSvg = `<path d="M -14 -36 L 14 -36" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`;
    } else if (mouth === 'chomp') {
      mouthSvg = `<ellipse cx="0" cy="-34" rx="22" ry="24" fill="${INK}"/><path d="M -16 -46 L -8 -36 L 0 -46 L 8 -36 L 16 -46" fill="#FFF"/>`;
    }

    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${scale.toFixed(3)})" opacity="${opacity.toFixed(3)}">
      ${backSvg}${legSvg}${torso}${armSvg}${head}${eyebrows}${extraHeadSvg}${eyeSvg}${mouthSvg}
    </g>`;
  }

  function prankster(opts = {}) {
    const { x = 150, y = 520, scale = 1, rot = 0, kick = false, arms = 'out', t = 0, opacity = 1 } = opts;
    if (opacity <= 0.005 || scale <= 0.005) return '';
    const bob = Math.sin(t * 10) * 2;
    const legSvg = kick
      ? `<path d="M -4 44 L -16 86 M 4 44 L 54 32" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`
      : `<path d="M -4 44 L -18 86 M 4 44 L 18 86" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`;
    const armSvg = arms === 'up'
      ? `<path d="M -9 10 L -42 -16 M 9 10 L 42 -16" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`
      : `<path d="M -9 12 L -42 22 M 9 12 L 42 18" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
    return `<g transform="translate(${x.toFixed(1)} ${(y + bob).toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${scale.toFixed(3)})" opacity="${opacity.toFixed(3)}">
      ${legSvg}
      <ellipse cx="0" cy="20" rx="10" ry="26" fill="#FFF" stroke="${INK}" stroke-width="3.5"/>
      ${armSvg}
      <circle cx="0" cy="-32" r="28" fill="#FFF" stroke="${INK}" stroke-width="3.6"/>
      <path d="M -14 -44 L -4 -39 M 14 -44 L 4 -39" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="-9" cy="-35" r="3" fill="${INK}"/><circle cx="9" cy="-35" r="3" fill="${INK}"/>
      <path d="M -14 -21 Q 2 -11 16 -24" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
    </g>`;
  }

  function stickFriend(opts = {}) {
    const { x = 150, y = 700, scale = 1, rot = 0, t = 0, opacity = 1 } = opts;
    if (opacity <= 0.005) return '';
    const bob = Math.sin(t * 9 + x) * 2.5;
    return `<g transform="translate(${x.toFixed(1)} ${(y + bob).toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${scale.toFixed(3)})" opacity="${opacity.toFixed(3)}">
      <path d="M -4 38 L -18 70 M 4 38 L 18 70" stroke="${INK}" stroke-width="3.3" stroke-linecap="round"/>
      <ellipse cx="0" cy="18" rx="9" ry="22" fill="#FFF" stroke="${INK}" stroke-width="3.3"/>
      <path d="M -9 10 L -36 18 M 9 10 L 36 16" stroke="${INK}" stroke-width="3.3" stroke-linecap="round"/>
      <circle cx="0" cy="-26" r="24" fill="#FFF" stroke="${INK}" stroke-width="3.4"/>
      <path d="M -7 -36 L -7 -23 M 7 -36 L 7 -23" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M -13 -19 Q 0 -6 13 -19" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
    </g>`;
  }

  function foldingChair(opts = {}) {
    const { x = 300, y = 500, scale = 1, rot = 0, seatColor = '#60A5FA', flaming = false, t = 0, opacity = 1 } = opts;
    if (opacity <= 0.005 || scale <= 0.01) return '';
    const fS = 0.92 + 0.14 * Math.sin(t * 24 + y);
    const flames = flaming ? `<g transform="scale(${fS.toFixed(3)})">
      <path d="M -105 22 L -132 -28 L -85 -12 L -58 -68 L -18 -24 L 18 -72 L 54 -22 L 96 -62 L 125 -8 L 108 38 L 62 56 L 0 42 L -68 58 Z"
            fill="#F97316" stroke="#DC2626" stroke-width="3.4" stroke-linejoin="round" opacity="0.88"/>
      <path d="M -78 16 L -95 -16 L -48 -42 L -12 -14 L 22 -48 L 66 -12 L 88 22 L 0 28 Z" fill="#FDE047" opacity="0.85"/>
    </g>` : '';
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${scale.toFixed(3)})" opacity="${opacity.toFixed(3)}">
      ${flames}
      <g stroke="#475569" stroke-width="5.2" stroke-linecap="round">
        <line x1="-82" y1="0" x2="-22" y2="88"/><line x1="-18" y1="0" x2="-88" y2="88"/>
        <line x1="18" y1="0" x2="88" y2="88"/><line x1="82" y1="0" x2="22" y2="88"/>
      </g>
      <g stroke="${INK}" stroke-width="2.2" stroke-linecap="round">
        <line x1="-82" y1="0" x2="-22" y2="88"/><line x1="-18" y1="0" x2="-88" y2="88"/>
        <line x1="18" y1="0" x2="88" y2="88"/><line x1="82" y1="0" x2="22" y2="88"/>
      </g>
      <rect x="-112" y="-8" width="224" height="15" rx="6" fill="${seatColor}" stroke="${INK}" stroke-width="3.4"/>
    </g>`;
  }

  function chairStack(opts = {}) {
    const { x = 300, y = 680, count = 2, scale = 0.85, gap = 82, colors = ['#60A5FA', '#38BDF8', '#93C5FD'], t = 0 } = opts;
    let out = '';
    for (let i = 0; i < count; i++) {
      out += foldingChair({ x, y: y - i * gap * scale, scale, seatColor: colors[i % colors.length], t });
    }
    return out;
  }

  function stinkLines(opts = {}) {
    const { x = 0, y = 0, count = 3, spread = 44, height = 95, t = 0, color = '#65A30D', strokeWidth = 3.2, opacity = 0.85 } = opts;
    let svg = '';
    for (let i = 0; i < count; i++) {
      const frac = count === 1 ? 0 : (i / (count - 1)) - 0.5;
      const sx = x + frac * spread * 2;
      const w1 = Math.sin(t * 5.2 + i * 1.7) * 12;
      const w2 = Math.cos(t * 4.4 + i * 2.1) * 14;
      const h = height * (0.85 + 0.25 * (i % 2));
      svg += `<path d="M ${sx.toFixed(1)} ${y.toFixed(1)} C ${(sx + w1).toFixed(1)} ${(y - h * 0.35).toFixed(1)}, ${(sx - w2).toFixed(1)} ${(y - h * 0.7).toFixed(1)}, ${(sx + w1 * 0.8).toFixed(1)} ${(y - h).toFixed(1)}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" opacity="${opacity}"/>`;
    }
    return svg;
  }

  function poopPile(opts = {}) {
    const { x = 300, y = 500, scale = 1, rot = 0, t = 0, stink = true, stinkCount = 3, stinkHeight = 95, opacity = 1 } = opts;
    if (opacity <= 0.005 || scale <= 0.01) return '';
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${scale.toFixed(3)})" opacity="${opacity.toFixed(3)}">
      ${stink ? stinkLines({ x: 0, y: -62, count: stinkCount, spread: 42, height: stinkHeight, t }) : ''}
      <ellipse cx="0" cy="24" rx="58" ry="22" fill="#92400E" stroke="${INK}" stroke-width="3.6"/>
      <path d="M -42 12 C -46 -12, -26 -24, 0 -24 C 26 -24, 46 -12, 42 12 C 30 22, -30 22, -42 12 Z" fill="#A16207" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
      <path d="M -24 -16 C -26 -38, -10 -50, 4 -52 C 18 -54, 28 -68, 22 -78 C 12 -64, 2 -64, -4 -60 C 16 -54, 28 -36, 22 -16 C 12 -8, -12 -8, -24 -16 Z" fill="#B45309" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
    </g>`;
  }

  function poofCloud(opts = {}) {
    const { x = 300, y = 500, scale = 1, label = 'poof!!!', fill = '#F3E8FF', textColor = '#7C3AED', fontSize = 42, opacity = 1 } = opts;
    if (opacity <= 0.005 || scale <= 0.02) return '';
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale.toFixed(3)})" opacity="${opacity.toFixed(3)}">
      <path d="M -92 18 C -132 14, -134 -46, -88 -58 C -82 -112, -6 -128, 26 -90 C 68 -120, 132 -80, 108 -28 C 146 10, 114 76, 60 72 C 28 110, -44 108, -68 72 C -112 75, -124 38, -92 18 Z"
            fill="${fill}" stroke="${INK}" stroke-width="3.8" stroke-linejoin="round"/>
      ${label ? svgText(0, 10, label, { size: fontSize, fill: textColor, stroke: '#FFF', strokeWidth: 4 }) : ''}
    </g>`;
  }

  function rayGun(opts = {}) {
    const {
      x = 480, y = 320, scale = 1, rot = 0,
      labelLines = ['Ray', 'Gun!'],
      bodyFill = '#E0F2FE',
      textColor = '#0369A1',
      beamColor = '#38BDF8',
      zapping = false,
      zapLen = 140,
      t = 0,
      opacity = 1
    } = opts;
    if (opacity <= 0.005 || scale <= 0.01) return '';
    const jitter = zapping ? Math.sin(t * 60) * 3 : 0;
    let zapSvg = '';
    if (zapping) {
      const segs = 5;
      let d1 = 'M -62 0', d2 = 'M -62 8';
      for (let i = 1; i <= segs; i++) {
        const px = -62 - (zapLen * i) / segs;
        const py = (i % 2 === 0 ? -18 : 18) + Math.sin(t * 45 + i * 2) * 6;
        d1 += ` L ${px.toFixed(1)} ${(py - 6).toFixed(1)}`;
        d2 += ` L ${px.toFixed(1)} ${(py + 12).toFixed(1)}`;
      }
      zapSvg = `<g>
        <path d="${d1}" fill="none" stroke="${beamColor}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity="0.72"/>
        <path d="${d1}" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${d2}" fill="none" stroke="#FACC15" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity="0.7"/>
        <circle cx="${(-62 - zapLen).toFixed(1)}" cy="4" r="${(18 + Math.sin(t * 40) * 5).toFixed(1)}" fill="${beamColor}" opacity="0.8"/>
      </g>`;
    }
    return `<g transform="translate(${(x + jitter).toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${scale.toFixed(3)})" opacity="${opacity.toFixed(3)}">
      ${zapSvg}
      <rect x="28" y="-82" width="24" height="44" rx="4" fill="#94A3B8" stroke="${INK}" stroke-width="3.2"/>
      <rect x="28" y="40" width="24" height="48" rx="4" fill="#94A3B8" stroke="${INK}" stroke-width="3.2"/>
      <rect x="-32" y="-62" width="42" height="24" rx="5" fill="#CBD5E1" stroke="${INK}" stroke-width="3.2"/>
      <rect x="-46" y="-42" width="108" height="84" rx="10" fill="${bodyFill}" stroke="${INK}" stroke-width="3.8"/>
      <ellipse cx="-48" cy="2" rx="22" ry="38" fill="${INK}" stroke="${INK}" stroke-width="3.4"/>
      <ellipse cx="-52" cy="2" rx="11" ry="22" fill="${zapping ? beamColor : '#475569'}"/>
      ${svgMultiText(14, 4, labelLines, { size: 19, lineHeight: 21, fill: textColor })}
    </g>`;
  }

  function bucket(opts = {}) {
    const { x = 180, y = 175, rot = 148, fill = '#CBD5E1', rimFill = '#F97316', scale = 1, opacity = 1 } = opts;
    if (opacity <= 0.005) return '';
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${scale.toFixed(3)})" opacity="${opacity.toFixed(3)}">
      <path d="M -42 -48 C -56 -88, 56 -88, 42 -48" fill="none" stroke="${INK}" stroke-width="3.2"/>
      <polygon points="-44,-48 44,-48 34,56 -34,56" fill="${fill}" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
      <ellipse cx="0" cy="-48" rx="44" ry="12" fill="${rimFill}" stroke="${INK}" stroke-width="3.4"/>
    </g>`;
  }

  function explosionBurst(opts = {}) {
    const { x = 300, y = 460, scale = 1, label = 'BOOM!!!', fontSize = 54, t = 0, opacity = 1 } = opts;
    if (opacity <= 0.005 || scale <= 0.02) return '';
    const pulse = 1 + Math.sin(t * 28) * 0.05;
    const mkStar = (rOut, rIn, spikes) => {
      const pts = [];
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i / (spikes * 2)) * Math.PI * 2;
        const r = i % 2 === 0 ? rOut : rIn;
        pts.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`);
      }
      return pts.join(' ');
    };
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(scale * pulse).toFixed(3)})" opacity="${opacity.toFixed(3)}">
      <polygon points="${mkStar(175, 96, 12)}" fill="#F97316" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="${mkStar(124, 68, 10)}" fill="#FDE047" stroke="#DC2626" stroke-width="3" stroke-linejoin="round"/>
      ${label ? svgText(0, 18, label, { size: fontSize, fill: '#DC2626', stroke: '#FFF', strokeWidth: 6 }) : ''}
    </g>`;
  }

  // ==========================================================================
  // WEB AUDIO SYNTHESIZED CARTOON SFX ENGINE
  // ==========================================================================
  function createAudioEngine(customSfx) {
    let audioCtx = null;
    let muted = false;

    function ensure() {
      if (!audioCtx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
    }

    function playTone(freq, dur, type = 'sine', vol = 0.16, delay = 0) {
      if (!audioCtx || muted) return;
      const now = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g); g.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + dur + 0.02);
    }

    function playSweep(f0, f1, dur, type = 'triangle', vol = 0.18, delay = 0) {
      if (!audioCtx || muted) return;
      const now = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, f0), now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g); g.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + dur + 0.02);
    }

    function playNoise(dur, vol = 0.16, filterFreq = 1200, filterType = 'bandpass', delay = 0) {
      if (!audioCtx || muted) return;
      const now = audioCtx.currentTime + delay;
      const len = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = audioCtx.createBufferSource(); src.buffer = buf;
      const flt = audioCtx.createBiquadFilter(); flt.type = filterType; flt.frequency.setValueAtTime(filterFreq, now);
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(flt); flt.connect(g); g.connect(audioCtx.destination);
      src.start(now);
    }

    const api = {
      ensure,
      playTone,
      playSweep,
      playNoise,
      isMuted: () => muted,
      setMuted: (v) => { muted = Boolean(v); },
      toggleMuted: () => { muted = !muted; return muted; },
      trigger: function triggerCue(cue) {
        if (muted || !audioCtx || !cue) return;
        if (typeof customSfx === 'function' && customSfx(cue, api) === true) return;
        const tp = cue.type;
        if (tp === 'intro_jingle') {
          [392, 494, 587, 784].forEach((f, i) => playTone(f, 0.16, 'triangle', 0.18, i * 0.10));
        } else if (tp === 'outro_jingle') {
          [[523, 0.16, 0], [494, 0.16, 0.15], [466, 0.16, 0.30], [440, 0.42, 0.45]]
            .forEach(([f, d, dl]) => playTone(f, d, 'triangle', 0.18, dl));
        } else if (tp === 'weird_talk') {
          const cnt = cue.count || 5, base = cue.pitch || 560;
          for (let i = 0; i < cnt; i++) playTone(base + (Math.random() * 150 - 55), 0.065, 'square', 0.08, i * 0.085);
        } else if (tp === 'narrator_talk') {
          const cnt = cue.count || 5, base = cue.pitch || 205;
          for (let i = 0; i < cnt; i++) playTone(base + (Math.random() * 45 - 20), 0.10, 'sawtooth', 0.10, i * 0.115);
        } else if (tp === 'weird_yell') {
          const b = cue.pitch || 650;
          playSweep(b * 0.85, b * 1.25, 0.28, 'square', 0.12);
        } else if (tp === 'giggle' || tp === 'prankster') {
          [720, 860, 780, 960].forEach((f, i) => playTone(f, 0.075, 'triangle', 0.13, i * 0.08));
        } else if (tp === 'evil_laugh') {
          [310, 290, 275, 320, 285, 260, 240, 220].forEach((f, i) => playTone(f, 0.085, 'sawtooth', 0.12, i * 0.105));
        } else if (tp === 'rage_arggh') {
          playSweep(420, 175, 0.48, 'sawtooth', 0.18);
          playNoise(0.32, 0.16, 800, 'bandpass', 0.05);
        } else if (tp === 'thud') {
          playSweep(150, 42, 0.24, 'sine', 0.26);
          playNoise(0.15, 0.20, 280, 'lowpass');
        } else if (tp === 'zoing') {
          playSweep(240, 1450, 0.42, 'sawtooth', 0.18);
          playSweep(1450, 420, 0.22, 'triangle', 0.14, 0.35);
        } else if (tp === 'boing' || tp === 'boing_spring') {
          playSweep(180, 620, 0.16, 'triangle', 0.20);
          playSweep(620, 240, 0.16, 'triangle', 0.16, 0.14);
          playSweep(240, 520, 0.14, 'triangle', 0.12, 0.28);
        } else if (tp === 'whip_crack') {
          playSweep(320, 1850, 0.16, 'triangle', 0.20);
          playNoise(0.12, 0.28, 2800, 'highpass', 0.14);
        } else if (tp === 'kick_whack') {
          playSweep(220, 65, 0.14, 'square', 0.22);
          playNoise(0.12, 0.26, 1400, 'bandpass');
        } else if (tp === 'chair_clatter') {
          [420, 610, 520, 740].forEach((f, i) => playTone(f, 0.08, 'square', 0.12, i * 0.06));
          playNoise(0.24, 0.18, 1800, 'bandpass', 0.04);
        } else if (tp === 'poop_horn') {
          playSweep(185, 118, 0.45, 'sawtooth', 0.20);
          playSweep(118, 88, 0.25, 'sawtooth', 0.18, 0.42);
        } else if (tp === 'barf_blek') {
          playSweep(340, 110, 0.48, 'sawtooth', 0.18);
          playNoise(0.45, 0.22, 650, 'bandpass', 0.05);
        } else if (tp === 'lava_sizzle') {
          playNoise(0.75, 0.22, 2600, 'highpass');
          playSweep(280, 95, 0.55, 'sawtooth', 0.14);
        } else if (tp === 'fire_roar') {
          playNoise(0.85, 0.26, 520, 'bandpass');
          playSweep(160, 90, 0.65, 'sawtooth', 0.15);
        } else if (tp === 'water_splash') {
          playNoise(0.55, 0.26, 1100, 'bandpass');
          playSweep(520, 180, 0.35, 'sine', 0.16);
        } else if (tp === 'ocean_wave') {
          playNoise(1.0, 0.22, 600, 'lowpass');
        } else if (tp === 'underwater_bubbles') {
          [320, 480, 390, 560, 440, 640].forEach((f, i) => playSweep(f, f * 1.45, 0.09, 'sine', 0.14, i * 0.10));
        } else if (tp === 'magic_poof') {
          playNoise(0.32, 0.22, 1600, 'bandpass');
          [660, 880, 1175, 1568].forEach((f, i) => playTone(f, 0.16, 'sine', 0.14, i * 0.06));
        } else if (tp === 'time_blast' || tp === 'time_zap') {
          for (let i = 0; i < 6; i++) playSweep(420 + i * 150, 1380 - i * 110, 0.09, 'sawtooth', 0.14, i * 0.08);
          playSweep(1500, 220, 0.48, 'sine', 0.18, 0.42);
        } else if (tp === 'zap_grow') {
          playSweep(220, 1280, 0.45, 'sawtooth', 0.16);
          [440, 660, 880].forEach((f, i) => playTone(f, 0.14, 'triangle', 0.14, i * 0.11));
        } else if (tp === 'zap_shrink') {
          playSweep(1280, 220, 0.45, 'sawtooth', 0.16);
          [880, 660, 440].forEach((f, i) => playTone(f, 0.12, 'triangle', 0.14, i * 0.10));
        } else if (tp === 'pop_human') {
          playSweep(240, 760, 0.16, 'sine', 0.22);
          [523, 659, 784].forEach((f, i) => playTone(f, 0.14, 'triangle', 0.14, 0.12 + i * 0.07));
        } else if (tp === 'ding') {
          playTone(1046, 0.45, 'sine', 0.18);
          playTone(1568, 0.35, 'sine', 0.12, 0.06);
        } else if (tp === 'mega_boom' || tp === 'explosion_boom') {
          playSweep(190, 32, 0.72, 'sawtooth', 0.28);
          playNoise(0.75, 0.30, 420, 'lowpass');
        } else if (tp === 'dino_roar') {
          playSweep(240, 72, 0.65, 'sawtooth', 0.24);
          playNoise(0.60, 0.22, 480, 'bandpass');
        } else if (tp === 'book_fwoom') {
          playSweep(140, 520, 0.35, 'triangle', 0.24);
          playNoise(0.45, 0.22, 950, 'bandpass');
        } else if (tp === 'pluck_pop') {
          playSweep(280, 840, 0.12, 'sine', 0.22);
        } else if (tp === 'relax_sigh') {
          [330, 415, 494, 659].forEach((f, i) => playTone(f, 0.32, 'sine', 0.12, i * 0.09));
        } else if (tp === 'ash_puff') {
          playNoise(0.38, 0.18, 900, 'bandpass');
          playSweep(260, 140, 0.28, 'sine', 0.12);
        } else if (tp === 'jetpack_whoosh') {
          playNoise(0.70, 0.24, 1200, 'bandpass');
          playSweep(180, 620, 0.55, 'sawtooth', 0.15);
        }
      }
    };

    return api;
  }

  // ==========================================================================
  // PLAYER & UI MOUNTER
  // ==========================================================================
  function fmtTime(sec) {
    const safe = Math.max(0, Math.floor(sec + 1e-6));
    return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
  }

  function mountVolume(config) {
    const {
      id,
      number = Number(id),
      title = 'Untitled',
      edition = 'Blank Edition!',
      author = 'superbear1859',
      scenes = [],
      audioCues = [],
      customSfx = null,
      renderScene,
      coverShowcaseT
    } = config;

    let acc = 0;
    for (const s of scenes) {
      s.start = Math.round(acc * 1000) / 1000;
      acc += s.duration;
      s.end = Math.round(acc * 1000) / 1000;
    }
    const TOTAL_DURATION = Math.round(acc * 1000) / 1000;

    const mappedCues = audioCues.map((c, idx) => ({
      ...c,
      id: idx,
      globalT: (scenes[c.sceneIdx] ? scenes[c.sceneIdx].start : 0) + (c.localT || 0)
    }));

    function timeToScene(t) {
      for (let i = 0; i < scenes.length; i++) {
        if (t < scenes[i].end || i === scenes.length - 1) {
          return { sceneIdx: i, localT: Math.max(0, t - scenes[i].start) };
        }
      }
      return { sceneIdx: 0, localT: 0 };
    }

    const audio = createAudioEngine(customSfx);

    const stageEl = document.getElementById('stage');
    const stageContainer = document.getElementById('stageContainer');
    const sceneBadge = document.getElementById('sceneBadge');
    const timeReadout = document.getElementById('timeReadout');
    const scrubber = document.getElementById('scrubber');
    const playOverlay = document.getElementById('playOverlay');
    const overlayPlayBtn = document.getElementById('overlayPlayBtn');
    const btnPlay = document.getElementById('btnPlay');
    const playIcon = document.getElementById('playIcon');
    const playLabel = document.getElementById('playLabel');
    const btnRestart = document.getElementById('btnRestart');
    const btnPrev = document.getElementById('btnPrev');
    const btnNext = document.getElementById('btnNext');
    const btnMute = document.getElementById('btnMute');
    const speedSelect = document.getElementById('speedSelect');
    const sceneGrid = document.getElementById('sceneGrid');

    let currentTime = 0, playing = false, speed = 1.0, lastFrameTs = null;
    let firedCues = new Set(), activeSceneIdx = -1, hasInteracted = false;

    if (sceneGrid) {
      sceneGrid.innerHTML = '';
      scenes.forEach((s, i) => {
        const btn = document.createElement('button');
        btn.className = 'scene-pill';
        btn.dataset.idx = i;
        btn.textContent = s.panelNum === null ? 'Cover' : `${s.panelNum}. ${s.title}`;
        btn.title = s.panelNum === null ? 'Cover' : `Panel ${s.panelNum}: ${s.title}`;
        btn.addEventListener('click', () => {
          audio.ensure();
          if (playOverlay) {
            playOverlay.style.opacity = '0';
            playOverlay.style.pointerEvents = 'none';
          }
          seekTo(s.start + 0.01);
          setPlaying(true);
        });
        sceneGrid.appendChild(btn);
      });
    }

    function updateUI() {
      const { sceneIdx, localT } = timeToScene(currentTime);
      const s = scenes[sceneIdx];
      if (stageEl && s) stageEl.innerHTML = renderScene(sceneIdx, localT);
      if (sceneBadge && s) {
        sceneBadge.textContent = `${s.panelNum === null ? 'Cover' : 'Panel ' + s.panelNum} • ${sceneIdx + 1} / ${scenes.length}`;
      }
      if (timeReadout) {
        timeReadout.textContent = `${fmtTime(currentTime)} / ${fmtTime(TOTAL_DURATION)}`;
      }
      if (scrubber && TOTAL_DURATION > 0) {
        scrubber.value = Math.round((currentTime / TOTAL_DURATION) * 1000);
      }
      if (sceneIdx !== activeSceneIdx) {
        activeSceneIdx = sceneIdx;
        if (sceneGrid) {
          for (const el of sceneGrid.children) {
            el.className = Number(el.dataset.idx) === sceneIdx ? 'scene-pill active' : 'scene-pill';
          }
        }
        if (hasInteracted && global.WeirdGuyProgress) {
          global.WeirdGuyProgress.save(id, sceneIdx, scenes.length, currentTime >= TOTAL_DURATION - 0.1);
        }
      }
    }

    function seekTo(t) {
      hasInteracted = true;
      currentTime = clamp(t, 0, TOTAL_DURATION);
      firedCues = new Set();
      for (const c of mappedCues) {
        if (c.globalT < currentTime - 0.05) firedCues.add(c.id);
      }
      updateUI();
    }

    function setPlaying(val) {
      playing = Boolean(val);
      if (playIcon) playIcon.innerHTML = playing ? '&#10074;&#10074;' : '&#9654;';
      if (playLabel) playLabel.textContent = playing ? 'Pause' : 'Play';
      if (playing) {
        hasInteracted = true;
        audio.ensure();
        if (playOverlay) {
          playOverlay.style.opacity = '0';
          playOverlay.style.pointerEvents = 'none';
        }
        if (currentTime >= TOTAL_DURATION - 0.05) seekTo(0);
        lastFrameTs = performance.now();
        requestAnimationFrame(tick);
      }
    }

    function tick(now) {
      if (!playing) return;
      const dt = Math.min(0.08, (now - lastFrameTs) / 1000) * speed;
      lastFrameTs = now;
      currentTime = Math.min(TOTAL_DURATION, currentTime + dt);
      for (const c of mappedCues) {
        if (!firedCues.has(c.id) && c.globalT <= currentTime) {
          firedCues.add(c.id);
          audio.trigger(c);
        }
      }
      updateUI();
      if (currentTime >= TOTAL_DURATION) {
        if (global.WeirdGuyProgress) {
          global.WeirdGuyProgress.save(id, scenes.length - 1, scenes.length, true);
        }
        setPlaying(false);
      } else {
        requestAnimationFrame(tick);
      }
    }

    if (btnPlay) btnPlay.addEventListener('click', () => setPlaying(!playing));
    if (stageContainer) stageContainer.addEventListener('click', () => setPlaying(!playing));
    if (overlayPlayBtn) overlayPlayBtn.addEventListener('click', (e) => { e.stopPropagation(); setPlaying(true); });
    if (btnRestart) btnRestart.addEventListener('click', () => { seekTo(0); setPlaying(true); });
    if (btnPrev) btnPrev.addEventListener('click', () => seekTo(scenes[Math.max(0, activeSceneIdx - 1)].start + 0.01));
    if (btnNext) btnNext.addEventListener('click', () => seekTo(scenes[Math.min(scenes.length - 1, activeSceneIdx + 1)].start + 0.01));
    if (scrubber) scrubber.addEventListener('input', () => seekTo((Number(scrubber.value) / 1000) * TOTAL_DURATION));
    if (speedSelect) speedSelect.addEventListener('change', () => { speed = Number(speedSelect.value) || 1; });
    if (btnMute) {
      btnMute.addEventListener('click', () => {
        const m = audio.toggleMuted();
        btnMute.innerHTML = m ? '&#128263; Muted' : '&#128266; Sound On';
      });
    }

    global.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
      if (e.code === 'Space') { e.preventDefault(); setPlaying(!playing); }
      else if (e.code === 'ArrowLeft' && btnPrev) { e.preventDefault(); btnPrev.click(); }
      else if (e.code === 'ArrowRight' && btnNext) { e.preventDefault(); btnNext.click(); }
      else if ((e.key === 'm' || e.key === 'M') && btnMute) { btnMute.click(); }
    });

    global.WeirdGuyVolume = {
      id: String(id),
      number,
      title,
      edition,
      author,
      scenes,
      renderScene
    };

    const initialScene = global.WeirdGuyProgress
      ? global.WeirdGuyProgress.getInitialSceneFromHash(scenes.length)
      : null;

    if (initialScene !== null && initialScene > 0) {
      currentTime = scenes[initialScene].start + 0.01;
      updateUI();
    } else if (scenes.length > 0) {
      const showcaseT = typeof coverShowcaseT === 'number'
        ? coverShowcaseT
        : Math.min(scenes[0].duration * 0.85, Math.max(0, scenes[0].duration - 0.1));
      currentTime = showcaseT;
      updateUI();
      currentTime = 0;
      if (scrubber) scrubber.value = 0;
      if (timeReadout) timeReadout.textContent = `0:00 / ${fmtTime(TOTAL_DURATION)}`;
    }

    return {
      seekTo,
      setPlaying,
      getTotalDuration: () => TOTAL_DURATION,
      formatTime: fmtTime,
      audio
    };
  }

  global.WeirdGuyKit = {
    NS, INK, PAPER, FONT,
    clamp, lerp, invLerp, easeOutCubic, easeInOutCubic, easeOutBack, easeOutElastic, easeOutBounce,
    esc, svgText, svgMultiText, speechBubble, thoughtBubble, handArrow, wrapPanel,
    weirdGuy, prankster, stickFriend, foldingChair, chairStack, poopPile, stinkLines, poofCloud, rayGun, bucket, explosionBurst,
    createAudioEngine, fmtTime, mountVolume
  };
})(window);
