// The Saigon Photo Shoot eye: a six-blade camera shutter that closes on one photo and opens on the next.
// Every .eye on the page (header and home) moves together.
const CX = 740, CY = 366, R = 286, HOLE = .66 * R, RHO = 1.3 * R, D2R = Math.PI / 180;

// Where a photo goes inside a box of size S: x,y = the point to centre (0 to 1), z = how close.
export function place(it, w, h, S) {
  const k = S * Math.max(1, it.z || 1) / Math.min(w, h), W = w * k, H = h * k, fit = (c, len) => Math.min(0, Math.max(S - len, S / 2 - c * len));
  return { x: fit(it.x ?? .5, W), y: fit(it.y ?? .5, H), w: W, h: H };
}

// Blades = the space between six circles whose overlap is the opening.
function blades(o) {
  const d = RHO - o * HOLE, v = -d * Math.cos(30 * D2R) + Math.sqrt(RHO * RHO - d * d / 4), far = Math.acos((R * R + d * d - RHO * RHO) / (2 * R * d)) / D2R, turn = (1 - o) * 55 + 12;
  const pt = (a, r) => [Math.cos(a * D2R) * r, -Math.sin(a * D2R) * r], s = p => p.map(n => n.toFixed(1)).join(' ');
  return Array.from({ length: 6 }, (_, i) => {
    const f = i * 60 + turn, a = pt(f + 150, v), b = pt(f + 360 - far, R), c = pt(f + 300 - far, R), m = pt(f - 60, d), off = p => p.map((n, j) => m[j] + (n - m[j]) * (RHO + 9) / RHO);
    return [`M${s(a)}A${RHO} ${RHO} 0 0 0 ${s(b)}A${R} ${R} 0 0 1 ${s(c)}A${RHO} ${RHO} 0 0 1 ${s(a)}Z`, `M${s(off(c))}A${RHO + 9} ${RHO + 9} 0 0 1 ${s(off(a))}`];
  });
}

// V3: a woman's eye, black liner and lashes, light-blue shutter
const cubic = (p, t) => [0, 1].map(i => (1 - t) ** 3 * p[0][i] + 3 * (1 - t) ** 2 * t * p[1][i] + 3 * (1 - t) * t * t * p[2][i] + t ** 3 * p[3][i]);
function lash(p, t, len, lean, w) { // a tapered hair that starts on the curve and bends outwards
  const [x, y] = cubic(p, t), [a, b] = cubic(p, Math.min(1, t + .01)), [c, d] = cubic(p, Math.max(0, t - .01)), n = Math.hypot(a - c, b - d), tx = (a - c) / n, ty = (b - d) / n, up = len < 0 ? -1 : 1, L = Math.abs(len);
  const nx = ty * up, ny = -tx * up, ex = x + nx * L + tx * L * lean, ey = y + ny * L + ty * L * lean, mx = x + nx * L * .62 + tx * L * lean * .2, my = y + ny * L * .62 + ty * L * lean * .2, f = v => v.toFixed(0);
  return `M${f(x - tx * w)} ${f(y - ty * w)}Q${f(mx - tx * w * .4)} ${f(my - ty * w * .4)} ${f(ex)} ${f(ey)}Q${f(mx + tx * w)} ${f(my + ty * w)} ${f(x + tx * w)} ${f(y + ty * w)}Z`;
}
const UPL = [[100, 428], [280, 160], [510, 52], [765, 56]], UPR = [[765, 56], [1030, 60], [1210, 170], [1400, 250]], LOW = [[1320, 332], [1150, 520], [980, 628], [740, 630]];
const LASHES = [...Array.from({ length: 12 }, (_, i) => lash(UPL, .24 + i * .066, (44 + i * 6) * (i % 2 ? .78 : 1), -.8 + i * .075, 11)), ...Array.from({ length: 14 }, (_, i) => lash(UPR, .04 + i * .064, (112 + i * 4.5) * (i % 2 ? .8 : 1), .12 + i * .06, 13)), ...Array.from({ length: 11 }, (_, i) => lash(LOW, .08 + i * .075, (50 - i * 2.6) * (i % 2 ? .75 : 1), -.6 + i * .04, 7))].join('');
const ALMOND = 'M120 420C300 190 520 100 760 104 1010 110 1190 220 1320 330 1150 520 980 628 740 630 480 632 270 540 120 420Z';
const woman = id => `<svg class="eye w" viewBox="0 -120 1410 800" aria-hidden="true"><defs>
<radialGradient id="${id}e" cx=".52" cy=".55" r=".62"><stop stop-color="#fff"/><stop offset=".6" stop-color="#eef6fb"/><stop offset="1" stop-color="#9db8c9"/></radialGradient>
<linearGradient id="${id}u" x2="0" y2="1"><stop stop-color="#02060c" stop-opacity=".62"/><stop offset=".32" stop-color="#02060c" stop-opacity="0"/></linearGradient>
${[0, 1, 2, 3, 4, 5].map(i => { const a = (i * 60 + 232) * D2R, x = Math.cos(a), y = -Math.sin(a); return `<linearGradient id="${id}b${i}" gradientUnits="userSpaceOnUse" x1="${(x * 90).toFixed()}" y1="${(y * 90).toFixed()}" x2="${(x * R).toFixed()}" y2="${(y * R).toFixed()}"><stop stop-color="${i % 2 ? '#c4e8ff' : '#e6f6ff'}"/><stop offset=".5" stop-color="#8fcdf4"/><stop offset="1" stop-color="#3a83b8"/></linearGradient>`; }).join('')}
<radialGradient id="${id}l" cx=".3" cy=".26" r=".75"><stop stop-color="#fff" stop-opacity=".65"/><stop offset=".13" stop-color="#cfeaff" stop-opacity=".3"/><stop offset=".34" stop-color="#8fd0ff" stop-opacity="0"/><stop offset=".8" stop-opacity="0"/><stop offset="1" stop-opacity=".4"/></radialGradient>
<clipPath id="${id}c"><circle r="${HOLE + 14}"/></clipPath><clipPath id="${id}r"><circle r="${R}"/></clipPath><clipPath id="${id}a"><path d="${ALMOND}"/></clipPath></defs>
<path d="${ALMOND}" fill="url(#${id}e)"/>
<g clip-path="url(#${id}a)"><path fill="#e3b4b4" fill-opacity=".55" d="M120 420c40-26 62-22 72-6-14 22-42 24-72 6Z"/><g transform="translate(${CX} ${CY})"><circle r="${R + 9}" fill="#0b2436"/><g clip-path="url(#${id}c)"><image preserveAspectRatio="none"/></g><circle r="${HOLE + 8}" fill="url(#${id}l)"/>
<g clip-path="url(#${id}r)">${blades(0).map(([a, b], i) => `<path class="bl" d="${a}" fill="url(#${id}b${i})" stroke="#0b2436" stroke-width="12" stroke-linejoin="round"/><path class="hl" d="${b}" fill="none" stroke="#fff" stroke-width="4"/>`).join('')}</g>
<circle r="${R}" fill="none" stroke="#bfe6ff" stroke-width="5"/></g><path d="${ALMOND}" fill="url(#${id}u)"/></g>
<g fill="#050507" stroke="#a9dcff" stroke-opacity=".6" stroke-width="3" stroke-linejoin="round" paint-order="stroke"><path d="${LASHES}"/><path d="M1320 330C1150 520 980 628 740 630 480 632 270 540 120 420 270 556 480 652 742 650 990 646 1170 534 1320 330Z"/><path d="M96 432C280 160 510 52 765 56c265 4 445 114 635 194-30 40-50 60-80 82C1190 225 1010 118 760 112 520 108 300 200 96 432Z"/></g></svg>`;

export const eye = (id, ui) => ui === 'v3' ? woman(id) : `<svg class="eye" viewBox="0 0 1410 690" aria-hidden="true"><defs>
<linearGradient id="${id}s" x2="1"><stop stop-color="#8d97a5"/><stop offset=".3" stop-color="#fff"/><stop offset=".55" stop-color="#e3e8ef"/><stop offset=".8" stop-color="#a9b3c1"/><stop offset="1" stop-color="#d9a55c"/></linearGradient>
<linearGradient id="${id}k" x2="1"><stop stop-color="#5b6675"/><stop offset=".25" stop-color="#1d242f"/><stop offset=".75" stop-color="#0d1118"/><stop offset="1" stop-color="#4f5866"/></linearGradient>
<linearGradient id="${id}g" x2="1"><stop stop-color="#c27a1f"/><stop offset=".35" stop-color="#ffe9a8"/><stop offset=".55" stop-color="#d98a24"/><stop offset=".78" stop-color="#fff3c4"/><stop offset="1" stop-color="#e79a35"/></linearGradient>
${[0, 1, 2, 3, 4, 5].map(i => { const a = (i * 60 + 232) * D2R, x = Math.cos(a), y = -Math.sin(a); return `<linearGradient id="${id}b${i}" gradientUnits="userSpaceOnUse" x1="${(x * 90).toFixed()}" y1="${(y * 90).toFixed()}" x2="${(x * R).toFixed()}" y2="${(y * R).toFixed()}"><stop stop-color="${i % 2 ? '#e2a83f' : '#f3c86c'}"/><stop offset=".5" stop-color="#c98d2d"/><stop offset="1" stop-color="#6b3f0c"/></linearGradient>`; }).join('')}
<radialGradient id="${id}l" cx=".3" cy=".26" r=".75"><stop stop-color="#fff" stop-opacity=".6"/><stop offset=".12" stop-color="#d8a6ff" stop-opacity=".3"/><stop offset=".34" stop-color="#8a5cff" stop-opacity="0"/><stop offset=".8" stop-opacity="0"/><stop offset="1" stop-opacity=".45"/></radialGradient>
<clipPath id="${id}c"><circle r="${HOLE + 14}"/></clipPath><clipPath id="${id}r"><circle r="${R}"/></clipPath></defs>
<path fill="#0b0805" fill-opacity=".86" d="M100 368C350 340 480 92 780 92c220 3 400 138 530 233l-60 50C1080 430 1000 655 720 655 520 610 400 480 188 402Z"/>
<g transform="translate(${CX} ${CY})"><circle r="${R + 5}" fill="#080603"/><g clip-path="url(#${id}c)"><image preserveAspectRatio="none"/></g><circle r="${HOLE + 8}" fill="url(#${id}l)"/>
<g clip-path="url(#${id}r)">${blades(0).map(([a, b], i) => `<path class="bl" d="${a}" fill="url(#${id}b${i})" stroke="#0b0703" stroke-width="13" stroke-linejoin="round"/><path class="hl" d="${b}" fill="none" stroke="#ffe7a6" stroke-width="4"/>`).join('')}</g>
<circle r="${R}" fill="none" stroke="#e0a648" stroke-width="5"/></g>
<path fill="url(#${id}k)" d="M22 370C240 360 300 245 420 170 520 110 640 66 780 68c180 2 370 112 530 257C1150 200 970 95 780 92 620 92 530 160 480 200 380 290 300 385 22 370Z"/>
<path fill="url(#${id}s)" d="M22 370C150 340 250 190 340 130 450 50 590 20 720 20c240 0 410 110 590 305C1150 180 960 70 780 68 640 66 520 110 420 170 300 245 240 360 22 370Z"/>
<path class="gl" fill="url(#${id}g)" d="M188 402C300 400 350 440 420 500c50 45 100 80 158 92-78 13-148-12-188-57C330 470 280 420 188 402ZM605 655C760 665 900 610 990 520c90-90 160-170 403-150C1250 365 1170 440 1090 520 980 630 800 700 605 655Z"/></svg>`;

const wait = ms => new Promise(r => setTimeout(r, ms));
let list = [], at = 0, now = null, open = 0, moving = () => true;
const load = it => new Promise((ok, no) => { const i = new Image(), src = innerWidth > 860 && devicePixelRatio > 1.2 ? it.src : it.small; i.onload = () => ok({ it, src, w: i.naturalWidth, h: i.naturalHeight }); i.onerror = no; i.src = src; });
// V3: the big picture behind the page follows the photo in the eye
const big = () => document.querySelector('.hero.v3 .bg');
const loadBack = it => new Promise(ok => { if (!big()) return ok(null); const i = new Image(), src = innerWidth > 860 ? it.src : it.mid || it.small; i.onload = () => ok({ it, src, w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => ok(null); i.src = src; });
let back = null;
function fit(layer, b) { // the point to centre lands right of the title on a computer, above it on a phone
  const W = layer.clientWidth, H = layer.clientHeight, wide = W > 860, k = Math.max(H / b.h, (wide ? .64 : 1) * W / b.w), w = b.w * k, h = b.h * k, e = layer.lastChild;
  let x = (wide ? .73 : .74) * W - (b.it.x ?? .5) * w, y = (wide ? .4 : .2) * H - (b.it.y ?? .4) * h; x = Math.max(x, W - w); if (!wide) x = Math.min(x, 0); y = Math.min(0, Math.max(H - h, y));
  Object.assign(e.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); e.classList.toggle('fade', x > 1);
}
function backdrop(fresh) {
  const box = big(); if (!box || !back) return; const d = document.createElement('div'), old = [...box.children]; d.className = 'layer';
  for (const s of [back.it.small, back.src]) { const i = new Image(); i.src = s; i.alt = ''; d.append(i); }
  box.append(d); fit(d, back); if (!fresh) { d.style.opacity = 0; d.offsetWidth; d.style.opacity = 1; } setTimeout(() => old.forEach(o => o.remove()), fresh ? 0 : 900);
}
addEventListener('resize', () => { const d = big()?.lastChild; if (d && back) fit(d, back); });
function shutter(o) { open = o; const b = blades(o); document.querySelectorAll('.eye').forEach(e => { e.querySelectorAll('.bl').forEach((p, i) => p.setAttribute('d', b[i][0])); e.querySelectorAll('.hl').forEach((p, i) => p.setAttribute('d', b[i][1])); }); }
function picture() { if (!now) return; const S = 2 * (HOLE + 6), p = place(now.it, now.w, now.h, S); document.querySelectorAll('.eye image').forEach(e => { e.setAttribute('href', now.src); e.setAttribute('x', p.x - S / 2); e.setAttribute('y', p.y - S / 2); e.setAttribute('width', p.w); e.setAttribute('height', p.h); }); }
const slide = (to, ms) => new Promise(done => { const from = open, t0 = performance.now(); (function step(t) { const k = Math.min(1, Math.max(0, (t - t0) / ms)); shutter(from + (to - from) * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2)); k < 1 ? requestAnimationFrame(step) : done(); })(t0); });

// Call after the page is redrawn: puts the current photo and opening back.
export const paint = () => { picture(); shutter(open); if (big()) { if (back) backdrop(true); else if (now) loadBack(now.it).then(b => { if (b && !back) { back = b; backdrop(); } }); } };
export const photosAre = l => { if (l.length) list = l; };
export async function start(photos, isMoving) {
  list = photos; moving = isMoving; if (!list.length) return;
  for (let first = true; ; first = false) {
    if (!first) { await wait(big() ? 5000 : 3600); if (!moving() || document.hidden || list.length < 2) continue; }
    const it = list[at++ % list.length]; let next, behind; try { [next, behind] = await Promise.all([load(it), loadBack(it)]); } catch { if (first) { await wait(500); } continue; }
    if (!first) { await slide(0, 380); await wait(70); }
    now = next; picture(); back = big() ? behind || back : null; if (behind) backdrop(); if (moving()) await slide(1, 560); else shutter(1);
  }
}
