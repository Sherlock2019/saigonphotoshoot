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

// V3: thick grey lids, a lens ring and a shutter in six colours. It opens a little less, so the colours stay visible.
const COL = [['#ff3b30', '#c4121b'], ['#ffd23f', '#f0a412'], ['#8edb57', '#4da534'], ['#5fd3f7', '#1a9fd4'], ['#7a4fc0', '#46227f'], ['#e0329b', '#9c1070']], WIDE = .78;
const LID = 'M-50 366C180 60 440-104 740-104s560 164 790 470C1300 672 1040 836 740 836S180 672-50 366Z', IN = 'M-8 366C220 130 470 6 740 6s520 124 748 360C1260 602 1010 726 740 726S220 602-8 366Z';
const colour = id => `<svg class="eye w" viewBox="-60 -114 1600 960" aria-hidden="true"><defs>
<linearGradient id="${id}k" x2="0" y2="1"><stop stop-color="#74787e"/><stop offset=".45" stop-color="#55585d"/><stop offset="1" stop-color="#3f4246"/></linearGradient>
<radialGradient id="${id}e" cx=".5" cy=".5" r=".6"><stop stop-color="#fff"/><stop offset=".7" stop-color="#fbfcfd"/><stop offset="1" stop-color="#dfe3e7"/></radialGradient>
${COL.map(([x, y], i) => { const g = (i * 60 + 232) * D2R, u = Math.cos(g), v = -Math.sin(g); return `<linearGradient id="${id}b${i}" gradientUnits="userSpaceOnUse" x1="${(u * 110).toFixed()}" y1="${(v * 110).toFixed()}" x2="${(u * R).toFixed()}" y2="${(v * R).toFixed()}"><stop stop-color="${x}"/><stop offset="1" stop-color="${y}"/></linearGradient>`; }).join('')}
<radialGradient id="${id}l" cx=".34" cy=".28" r=".75"><stop stop-color="#fff" stop-opacity=".45"/><stop offset=".16" stop-color="#fff" stop-opacity=".12"/><stop offset=".34" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-opacity="0"/><stop offset="1" stop-opacity=".35"/></radialGradient>
<clipPath id="${id}c"><circle r="${HOLE + 14}"/></clipPath><clipPath id="${id}r"><circle r="${R}"/></clipPath></defs>
<path d="${LID}" fill="url(#${id}k)"/><path d="${IN}" fill="url(#${id}e)"/>
<g transform="translate(${CX} ${CY})"><circle r="${R + 62}" fill="#3c3f43"/><circle r="${R + 52}" fill="#6b6f75"/><circle r="${R + 10}" fill="#2c2e31"/><g clip-path="url(#${id}c)"><image preserveAspectRatio="none"/></g><circle r="${HOLE + 8}" fill="url(#${id}l)"/>
<g clip-path="url(#${id}r)">${blades(0).map(([x, y], i) => `<path class="bl" d="${x}" fill="url(#${id}b${i})" stroke="#1c1d20" stroke-opacity=".5" stroke-width="7" stroke-linejoin="round"/><path class="hl" d="${y}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="5"/>`).join('')}</g>
<path d="M-250-138A286 286 0 0 1 250-138A330 330 0 0 0-250-138Z" fill="#fff" fill-opacity=".16"/></g></svg>`;

export const eye = (id, ui) => ui === 'v3' ? colour(id) : `<svg class="eye" viewBox="0 0 1410 690" aria-hidden="true"><defs>
<linearGradient id="${id}s" x2="1"><stop stop-color="#c27a1f"/><stop offset=".28" stop-color="#ffe9a8"/><stop offset=".5" stop-color="#e2a03a"/><stop offset=".72" stop-color="#fff0bd"/><stop offset="1" stop-color="#d98a24"/></linearGradient>
<linearGradient id="${id}k" x2="1"><stop stop-color="#7a4a12"/><stop offset=".25" stop-color="#3a2208"/><stop offset=".75" stop-color="#1a0f04"/><stop offset="1" stop-color="#7a4a12"/></linearGradient>
<linearGradient id="${id}g" x2="1"><stop stop-color="#c27a1f"/><stop offset=".35" stop-color="#ffe9a8"/><stop offset=".55" stop-color="#d98a24"/><stop offset=".78" stop-color="#fff3c4"/><stop offset="1" stop-color="#e79a35"/></linearGradient>
${[0, 1, 2, 3, 4, 5].map(i => { const a = (i * 60 + 232) * D2R, x = Math.cos(a), y = -Math.sin(a); return `<linearGradient id="${id}b${i}" gradientUnits="userSpaceOnUse" x1="${(x * 90).toFixed()}" y1="${(y * 90).toFixed()}" x2="${(x * R).toFixed()}" y2="${(y * R).toFixed()}"><stop stop-color="${i % 2 ? '#e2a83f' : '#f3c86c'}"/><stop offset=".5" stop-color="#c98d2d"/><stop offset="1" stop-color="#6b3f0c"/></linearGradient>`; }).join('')}
<radialGradient id="${id}l" cx=".3" cy=".26" r=".75"><stop stop-color="#fff" stop-opacity=".6"/><stop offset=".12" stop-color="#d8a6ff" stop-opacity=".3"/><stop offset=".34" stop-color="#8a5cff" stop-opacity="0"/><stop offset=".8" stop-opacity="0"/><stop offset="1" stop-opacity=".45"/></radialGradient>
<clipPath id="${id}c"><circle r="${HOLE + 14}"/></clipPath><clipPath id="${id}r"><circle r="${R}"/></clipPath></defs>
<path fill="#0b0805" fill-opacity=".86" d="M100 368C340 340 470 80 780 80c220 3 400 150 530 245l-60 50C1080 430 1000 655 720 655 520 610 400 480 188 402Z"/>
<g transform="translate(${CX} ${CY})"><circle r="${R + 5}" fill="#080603"/><g clip-path="url(#${id}c)"><image preserveAspectRatio="none"/></g><circle r="${HOLE + 8}" fill="url(#${id}l)"/>
<g clip-path="url(#${id}r)">${blades(0).map(([a, b], i) => `<path class="bl" d="${a}" fill="url(#${id}b${i})" stroke="#0b0703" stroke-width="13" stroke-linejoin="round"/><path class="hl" d="${b}" fill="none" stroke="#ffe7a6" stroke-width="4"/>`).join('')}</g>
<circle r="${R}" fill="none" stroke="#e0a648" stroke-width="5"/></g>
<path fill="url(#${id}k)" d="M22 370C240 360 300 245 420 170 520 110 640 66 780 68c180 2 370 112 530 257C1150 190 965 82 780 80 630 79 525 135 450 185 340 267 270 372 22 370Z"/>
<path fill="url(#${id}s)" d="M22 370C195 350 275 217.5 380 150 485 80 615 43 750 44 960 45 1140 155 1310 325 1150 180 960 70 780 68 640 66 520 110 420 170 300 245 240 360 22 370Z"/>
<path class="gl" fill="url(#${id}g)" d="M188 402C300 400 350 440 420 500c50 45 100 80 158 92C510 592.5 450 562.5 405 517.5 340 455 290 410 188 402ZM605 655C760 665 900 610 990 520c90-90 160-170 403-150C1200 357.5 1125 435 1040 520 940 620 780 682.5 605 655Z"/></svg>`;

const v3 = () => !!document.querySelector('.eye.w'), full = () => v3() ? WIDE : 1;
const wait = ms => new Promise(r => setTimeout(r, ms));
let list = [], at = 0, now = null, open = 0, moving = () => true;
const load = it => new Promise((ok, no) => { const i = new Image(), src = innerWidth > 860 && devicePixelRatio > 1.2 ? it.src : it.small; i.onload = () => ok({ it, src, w: i.naturalWidth, h: i.naturalHeight }); i.onerror = no; i.src = src; });
// V1 and V3: the big picture behind the page follows the photo in the eye
const big = () => document.querySelector('.hero .bg');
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
function picture() { if (!now) return; const S = 2 * (HOLE + 6) * (v3() ? .88 : 1), p = place(now.it, now.w, now.h, S); document.querySelectorAll('.eye image').forEach(e => { e.setAttribute('href', now.src); e.setAttribute('x', p.x - S / 2); e.setAttribute('y', p.y - S / 2); e.setAttribute('width', p.w); e.setAttribute('height', p.h); }); }
const slide = (to, ms) => new Promise(done => { const from = open, t0 = performance.now(); (function step(t) { const k = Math.min(1, Math.max(0, (t - t0) / ms)); shutter(from + (to - from) * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2)); k < 1 ? requestAnimationFrame(step) : done(); })(t0); });

// Call after the page is redrawn: puts the current photo and opening back.
export const paint = () => { picture(); shutter(open); if (big()) { if (back) backdrop(true); else if (now) loadBack(now.it).then(b => { if (b && !back) { back = b; backdrop(); } }); } };
export const photosAre = l => { if (l.length) list = l; };
export async function start(photos, isMoving, onShut = () => {}) {
  list = photos; moving = isMoving; if (!list.length) return;
  for (let first = true; ; first = false) {
    if (!first) { await wait(big() ? 5000 : 3600); if (!moving() || document.hidden || list.length < 2) continue; }
    const it = list[at++ % list.length]; let next, behind; try { [next, behind] = await Promise.all([load(it), loadBack(it)]); } catch { if (first) { await wait(500); } continue; }
    if (!first) { await slide(0, 380); onShut(); await wait(70); }
    now = next; picture(); back = big() ? behind || back : null; if (behind) backdrop(); if (moving()) await slide(full(), 560); else shutter(full());
  }
}
