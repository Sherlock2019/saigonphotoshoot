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

export const eye = id => `<svg class="eye" viewBox="0 0 1410 690" aria-hidden="true"><defs>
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
function shutter(o) { open = o; const b = blades(o); document.querySelectorAll('.eye').forEach(e => { e.querySelectorAll('.bl').forEach((p, i) => p.setAttribute('d', b[i][0])); e.querySelectorAll('.hl').forEach((p, i) => p.setAttribute('d', b[i][1])); }); }
function picture() { if (!now) return; const S = 2 * (HOLE + 6), p = place(now.it, now.w, now.h, S); document.querySelectorAll('.eye image').forEach(e => { e.setAttribute('href', now.src); e.setAttribute('x', p.x - S / 2); e.setAttribute('y', p.y - S / 2); e.setAttribute('width', p.w); e.setAttribute('height', p.h); }); }
const slide = (to, ms) => new Promise(done => { const from = open, t0 = performance.now(); (function step(t) { const k = Math.min(1, Math.max(0, (t - t0) / ms)); shutter(from + (to - from) * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2)); k < 1 ? requestAnimationFrame(step) : done(); })(t0); });

// Call after the page is redrawn: puts the current photo and opening back.
export const paint = () => { picture(); shutter(open); };
export const photosAre = l => { if (l.length) list = l; };
export async function start(photos, isMoving) {
  list = photos; moving = isMoving; if (!list.length) return;
  for (let first = true; ; first = false) {
    if (!first) { await wait(3600); if (!moving() || document.hidden || list.length < 2) continue; }
    let next; try { next = await load(list[at++ % list.length]); } catch { if (first) { await wait(500); } continue; }
    if (!first) { await slide(0, 380); await wait(70); }
    now = next; picture(); if (moving()) await slide(1, 560); else shutter(1);
  }
}
