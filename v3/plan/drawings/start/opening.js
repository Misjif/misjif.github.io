'use strict';
// STARTING CODE for the opening (plan, part 3, I2): the line in Android's first picture (icon/android/start_icon.xml, 108 across, shown 288 wide in
// the middle of the screen) becomes today's hill on Home, and the light in the house becomes the dot that says now. Not in the app yet; tried on
// the stand-in phone. Home is already under it, and a touch at any moment ends it.
//   shell.js, last lines: if (!to && A?.fresh?.() && !calm) opening();     A.fresh: new, true once after a start from the app's icon
const opening = (ms = 450, still = null) => {   // still: one moment of it, 0 to 1, to look at
  const gr = document.querySelector('#main .gr, .pg .gr'), W = document.documentElement.clientWidth, H = innerHeight; if (!gr || S.tab !== 'today' || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const k = 288 / 108, X = u => W / 2 + (u - 54) * k, Y = v => H / 2 + (v - 54) * k, h = parseFloat(gr.querySelector('.grp').style.height), C = hillOf(h, 32, W), top = gr.getBoundingClientRect().top, N = 64;
  // the house: its corners, then N points spread along it; the hill: N points across the screen
  const quad = (a, b, c, n = 8) => Array.from({ length: n }, (_, i) => { const t = i / n; return [0, 1].map(j => (1 - t) ** 2 * a[j] + 2 * t * (1 - t) * b[j] + t * t * c[j]); });
  const P = [...quad([25, 73], [32, 69.5], [41, 69]), [41, 69], [41, 56], [54, 44], [67, 56], [67, 69], ...quad([67, 69], [76, 69.5], [83, 73]), [83, 73]], D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const house = Array.from({ length: N }, (_, n) => { const s = D.at(-1) * n / (N - 1); let i = 1; while (i < D.length - 1 && D[i] < s) i++; const f = (s - D[i - 1]) / (D[i] - D[i - 1] || 1); return [X(P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f), Y(P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f)]; });
  const hill = Array.from({ length: N }, (_, n) => { const x = W * n / (N - 1); return [x, top + C.y(x)]; }), now = clock(), nx = now >= 420 && now <= 1140 ? gX(now, W) : W / 2, dot = [[X(54), Y(62)], [nx, top + C.y(nx)]];
  const el = document.createElement('div'); el.className = 'opening'; el.setAttribute('aria-hidden', 'true'); el.style.cssText = 'position:fixed;inset:0;z-index:99;pointer-events:none';
  el.innerHTML = '<div style="position:absolute;inset:0;background:#0F2737"></div><svg width="' + W + '" height="' + H + '" style="position:absolute;inset:0"><path fill="none" stroke="#fff" stroke-linejoin="round" stroke-linecap="round"/><circle fill="#FFC34D"/></svg>'; document.body.append(el);
  const [bg, line, light] = [el.firstChild, el.querySelector('path'), el.querySelector('circle')], ease = t => 1 - (1 - t) ** 3, mix = (a, b, t) => a + (b - a) * t;
  const at = t => { const e = ease(t); line.setAttribute('d', house.map(([x, y], i) => (i ? 'L' : 'M') + mix(x, hill[i][0], e).toFixed(1) + ' ' + mix(y, hill[i][1], e).toFixed(1)).join('')); line.setAttribute('stroke-width', mix(3.6 * k, 3, e).toFixed(2)); light.setAttribute('cx', mix(dot[0][0], dot[1][0], e)); light.setAttribute('cy', mix(dot[0][1], dot[1][1], e)); light.setAttribute('r', mix(5 * k, 8, e)); light.setAttribute('fill', 'color-mix(in srgb, #FFC34D ' + Math.round(100 - 100 * e) + '%, #fff)'); bg.style.opacity = String(1 - e); };
  const end = () => { removeEventListener('pointerdown', end, true); el.remove(); }; addEventListener('pointerdown', end, true); at(still ?? 0); if (still != null) return end;
  const t0 = performance.now(), step = t => { if (!el.isConnected) return; const q = Math.min(1, (t - t0) / ms); at(q); if (q < 1) requestAnimationFrame(step); else { el.style.transition = 'opacity .12s'; el.style.opacity = '0'; setTimeout(end, 130); } }; requestAnimationFrame(step);
  return end;
};
