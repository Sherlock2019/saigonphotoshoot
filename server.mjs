// Saigon Photo Shoot: website, requests, organiser's page. No dependencies.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { SHOOTS, EYE, slots } from './public/slots.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUB = path.join(ROOT, 'public');
const DATA = process.env.DATA_DIR || path.join(ROOT, 'data');
const UP = path.join(DATA, 'uploads');
const PORT = +process.env.PORT || 4400;
const HOST = process.env.HOST || '127.0.0.1';
fs.mkdirSync(UP, { recursive: true });

// Prices in VND. The browser shows them; the server alone decides them.
export const PRICE = { person: 300000, dress: 100000 };
const VENUES = JSON.parse(fs.readFileSync(path.join(PUB, 'data/venues.json'), 'utf8'));
const venueIds = new Set(VENUES.venues.map(v => v.id));
const slotOf = new Map(slots(VENUES.venues).map(s => [s.slot, s]));
const STYLES = ['aodai', 'cafe', 'city', 'portrait'];
const STATUS = ['new', 'quoted', 'confirmed', 'done', 'cancelled'];

const FILE = path.join(DATA, 'store.json');
const vnDay = (plus = 0) => new Date(Date.now() + 7 * 36e5 + plus * 864e5).toISOString().slice(0, 10);
// inode + time + size: two saves in the same instant still look different
const stamp = () => { const s = fs.statSync(FILE, { bigint: true }); return `${s.ino}-${s.mtimeNs}-${s.size}`; };
let store, seen = '';
if (fs.existsSync(FILE)) store = JSON.parse(fs.readFileSync(FILE, 'utf8'));
else {
  const ev = (id, kind, venue, days, time, places, en, vi) => ({ id, kind, venue, date: vnDay(days), time, places, en, vi, sample: true });
  store = { requests: [], signups: [], photos: [], events: [
    ev('e1', 'pro', 'dabao', 12, '08:00', 12, 'Áo dài in a Huế courtyard', 'Áo dài trong sân nhà Huế'),
    ev('e2', 'friends', 'dumien', 19, '08:30', 8, 'Girlfriends in the garden', 'Hội bạn thân trong vườn'),
    ev('e3', 'pro', 'okkio-dt', 26, '09:00', 10, 'Editorial portraits at a villa', 'Chân dung thời trang ở biệt thự'),
    ev('e4', 'pro', 'deck', 33, '16:00', 14, 'Golden hour on the river', 'Hoàng hôn bên sông'),
  ] };
  save();
}
function save() { const t = `${FILE}.${process.pid}.tmp`; fs.writeFileSync(t, JSON.stringify(store, null, 1), { mode: 0o600 }); fs.renameSync(t, FILE); seen = stamp(); }
// Two copies share this file while a new version takes over: re-read it when the other one has written.
function sync() { const m = stamp(); if (m !== seen) { store = JSON.parse(fs.readFileSync(FILE, 'utf8')); store.swaps ||= {}; seen = m; } }

// Admin login. Set it with: echo 'password' | node server.mjs set-admin <username>
// It is kept hashed in data/admin.json and read at each login. Without it: user "admin" and a generated password.
const ADM = path.join(DATA, 'admin.json');
if (process.argv[2] === 'set-admin') {
  const user = String(process.argv[3] || '').trim(), pw = fs.readFileSync(0, 'utf8').replace(/\r?\n$/, '');
  if (!user || !pw) { console.error("Usage: echo 'password' | node server.mjs set-admin <username>"); process.exit(1); }
  const salt = crypto.randomBytes(16).toString('hex');
  fs.writeFileSync(ADM + '.tmp', JSON.stringify({ user, salt, hash: crypto.scryptSync(pw, salt, 32).toString('hex') }), { mode: 0o600 }); fs.renameSync(ADM + '.tmp', ADM);
  console.log('Admin login saved for ' + user + '.'); process.exit(0);
}
const PWF = path.join(DATA, 'admin-password.txt');
let password = process.env.ADMIN_PASSWORD;
if (!password) { if (!fs.existsSync(PWF)) fs.writeFileSync(PWF, crypto.randomBytes(9).toString('base64url') + '\n', { mode: 0o600 }); password = fs.readFileSync(PWF, 'utf8').trim(); }
store.swaps ||= {}; // spot -> picture chosen by the admin
const sha = s => crypto.createHash('sha256').update(String(s)).digest();
// Phones and Caps Lock change capitals: also accept a stray space, inverted capitals or a capital first letter.
const typed = pw => { const s = String(pw ?? ''), t = s.trim(); return new Set([s, t, t.replace(/\p{L}/gu, c => c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()), t.slice(0, 1).toLowerCase() + t.slice(1)]); };
const goodLogin = (user, pw) => [...typed(pw)].some(p => checkLogin(user, p));
function checkLogin(user, pw) {
  const u = String(user ?? '').trim().toLowerCase();
  if (!process.env.ADMIN_PASSWORD && fs.existsSync(ADM)) {
    const a = JSON.parse(fs.readFileSync(ADM, 'utf8')), h = crypto.scryptSync(String(pw ?? ''), a.salt, 32);
    return crypto.timingSafeEqual(h, Buffer.from(a.hash, 'hex')) && u === a.user.toLowerCase();
  }
  return crypto.timingSafeEqual(sha(pw), sha(password)) && u === 'admin';
}
const sessions = new Map();
const hits = new Map();
function limited(key, max, ms) { const t = Date.now(), a = (hits.get(key) || []).filter(x => t - x < ms); a.push(t); hits.set(key, a); if (hits.size > 5000) hits.clear(); return a.length > max; }

class Bad extends Error { constructor(m, code = 400) { super(m); this.code = code; } }
const text = (v, max, name, need) => { const s = String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, max); if (need && !s) throw new Bad('missing:' + name); return s; };
const int = (v, min, max, name) => { const n = Number(v); if (!Number.isInteger(n) || n < min || n > max) throw new Bad('invalid:' + name); return n; };
const day = (v, name) => { const s = String(v || ''); if (!/^\d{4}-\d\d-\d\d$/.test(s) || isNaN(Date.parse(s)) || s < vnDay()) throw new Bad('invalid:' + name); return s; };
const venue = v => { if (v && !venueIds.has(v)) throw new Bad('invalid:venue'); return v || ''; };
const id = () => crypto.randomBytes(5).toString('hex');

async function raw(req, max) { const b = []; let n = 0; for await (const c of req) { n += c.length; if (n > max) throw new Bad('too-big', 413); b.push(c); } sync(); return Buffer.concat(b); }
async function body(req) { if (!/^application\/json/.test(req.headers['content-type'] || '')) throw new Bad('json-only', 415); try { return JSON.parse(await raw(req, 20000)) || {}; } catch (e) { throw e instanceof Bad ? e : new Bad('bad-json'); } }
const cookie = req => /(?:^|; )sps=([\w-]+)/.exec(req.headers.cookie || '')?.[1];
const isAdmin = req => { const s = sessions.get(cookie(req)); return !!s && s > Date.now(); };
// a weekly event offers its next four dates; any other event has one
const datesOf = e => {
  if (!e.weekly) return e.date >= vnDay() ? [e.date] : [];
  const d = new Date(e.date + 'T00:00Z'); while (d.toISOString().slice(0, 10) < vnDay()) d.setUTCDate(d.getUTCDate() + 7);
  return [0, 7, 14, 21].map(n => new Date(+d + n * 864e5).toISOString().slice(0, 10));
};
const left = (e, date) => Math.max(0, e.places - store.signups.filter(s => s.event === e.id && (s.date || e.date) === date && s.status !== 'cancelled').length);
const pubEvent = e => { const dates = datesOf(e).map(date => ({ date, left: left(e, date) })), next = dates.find(d => d.left) || dates[0]; return next && { ...e, ...next, dates }; };
const pubPhoto = ({ id, style, venue, caption, model, photographer, last }) => ({ id, src: `/uploads/${id}.jpg`, style, venue, caption, model, photographer, last });

// Photos inside the eye. ref: wall-<picture> (portfolio), photo-<id> (admin's photo), eye-<id> (sent for the eye only)
function eyePhoto({ ref, x, y, z }) {
  const i = ref.indexOf('-'), kind = ref.slice(0, i), key = ref.slice(i + 1), one = src => ({ ref, x, y, z, src, small: src });
  if (kind === 'wall' && slotOf.has(ref)) return store.swaps[ref] ? one(store.swaps[ref].src) : { ...one(`/photos/l/${slotOf.get(ref).k}.jpg`), small: `/photos/s/${slotOf.get(ref).k}.jpg` };
  if (kind === 'photo' && store.photos.some(p => p.id === key)) return one(`/uploads/${key}.jpg`);
  if (kind === 'eye' && /^[0-9a-f]{10}$/.test(key) && fs.existsSync(path.join(UP, key + '.jpg'))) return one(`/uploads/${key}.jpg`);
}
const eyeList = () => { const l = (store.eye || []).map(eyePhoto).filter(Boolean); return l.length ? l : EYE.map(eyePhoto); };
function setEye(list) { const old = store.eye || []; if (list) store.eye = list; else delete store.eye; save(); for (const o of old) if (o.ref.startsWith('eye-') && !list?.some(n => n.ref === o.ref)) dropFile(o.ref.slice(4) + '.jpg'); }

const api = {
  'GET /api/site': () => ({ price: PRICE, events: store.events.map(pubEvent).filter(Boolean).sort((a, b) => a.date.localeCompare(b.date)), photos: store.photos.map(pubPhoto).reverse(), swaps: store.swaps, eye: eyeList(), ui: store.ui || 'v1' }),
  'POST /api/requests': async (req, ip) => {
    if (limited('r' + ip, 8, 36e5)) throw new Bad('slow-down', 429);
    const b = await body(req); if (b.website) return { ok: true }; // hidden field only robots fill in
    const people = int(b.people, 1, 60, 'people'), dresses = int(b.dresses || 0, 0, people, 'dresses');
    const r = { id: id(), at: new Date().toISOString(), status: 'new', people, dresses, photographers: int(b.photographers, 1, 20, 'photographers'), date: day(b.date, 'date'), venue: venue(b.venue), theme: text(b.theme, 40), other: text(b.other, 200), name: text(b.name, 80, 'name', true), contact: text(b.contact, 120, 'contact', true), note: text(b.note, 1000), lang: b.lang === 'vi' ? 'vi' : 'en', price: people * PRICE.person + dresses * PRICE.dress };
    store.requests.push(r); save(); return { ok: true, id: r.id, price: r.price };
  },
  'POST /api/signups': async (req, ip) => {
    if (limited('s' + ip, 8, 36e5)) throw new Bad('slow-down', 429);
    const b = await body(req); if (b.website) return { ok: true };
    const e = store.events.find(x => x.id === b.event), dates = e ? datesOf(e) : [], date = b.date || dates[0]; if (!dates.includes(date)) throw new Bad('invalid:event', 404);
    if (!left(e, date)) throw new Bad('full', 409);
    if (!['photographer', 'model', 'friend'].includes(b.role)) throw new Bad('invalid:role');
    const s = { id: id(), at: new Date().toISOString(), status: 'new', event: e.id, date, role: b.role, dress: !!b.dress, name: text(b.name, 80, 'name', true), contact: text(b.contact, 120, 'contact', true), price: PRICE.person + (b.dress ? PRICE.dress : 0) };
    store.signups.push(s); save(); return { ok: true, price: s.price, date, left: left(e, date) };
  },
  'POST /api/login': async (req, ip) => {
    if (limited('l' + ip, 8, 9e5) || limited('login-all', 60, 9e5)) throw new Bad('slow-down', 429);
    const b = await body(req);
    if (!goodLogin(b.user, b.password)) throw new Bad('wrong-password', 401);
    hits.delete('l' + ip);
    const t = crypto.randomBytes(24).toString('base64url'); sessions.set(t, Date.now() + 30 * 864e5);
    return { ok: true, _cookie: `sps=${t}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}` };
  },
};
const jpeg = async req => { const b = await raw(req, 12e6); if (b.length < 100 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) throw new Bad('jpeg-only', 415); return b; };
const dropFile = src => src && fs.rmSync(path.join(UP, path.basename(src)), { force: true });
const admin = {
  'POST /api/admin/site-photo': async (req, ip, q) => {
    const buf = await jpeg(req), slot = q.get('slot'); if (!slotOf.has(slot)) throw new Bad('invalid:slot');
    const w = int(q.get('w'), 1, 20000, 'w'), h = int(q.get('h'), 1, 20000, 'h'), n = id(), old = store.swaps[slot]?.src;
    fs.writeFileSync(path.join(UP, n + '.jpg'), buf); store.swaps[slot] = { src: `/uploads/${n}.jpg`, w, h, by: text(q.get('by'), 120) }; save(); dropFile(old); return { ok: true, photo: store.swaps[slot] };
  },
  'POST /api/admin/site-photo/reset': async req => { const b = await body(req); if (!slotOf.has(b.slot)) throw new Bad('invalid:slot'); const old = store.swaps[b.slot]?.src; delete store.swaps[b.slot]; save(); dropFile(old); return { ok: true }; },
  'GET /api/admin': () => ({ requests: [...store.requests].reverse(), signups: [...store.signups].reverse(), events: store.events, swaps: store.swaps, eye: eyeList(), ui: store.ui || 'v1', photos: [...store.photos].reverse().map(pubPhoto) }),
  'POST /api/admin/ui': async req => { const b = await body(req); if (!['v1', 'v2'].includes(b.ui)) throw new Bad('invalid:ui'); store.ui = b.ui; save(); return { ok: true, ui: store.ui }; },
  // the whole list, in order; { reset: true } goes back to the original photos
  'POST /api/admin/eye': async req => {
    const b = await body(req); if (b.reset === true) { setEye(null); return { ok: true, eye: eyeList() }; }
    if (!Array.isArray(b.list) || !b.list.length || b.list.length > 40) throw new Bad('invalid:list');
    const n = (v, min, max) => { if (typeof v !== 'number' || !(v >= min && v <= max)) throw new Bad('invalid:number'); return Math.round(v * 1000) / 1000; };
    const list = b.list.map(o => ({ ref: String(o?.ref), x: n(o?.x, 0, 1), y: n(o?.y, 0, 1), z: n(o?.z, 1, 4) }));
    if (new Set(list.map(o => o.ref)).size !== list.length || !list.every(eyePhoto)) throw new Bad('invalid:ref');
    setEye(list); return { ok: true, eye: eyeList() };
  },
  'POST /api/admin/eye/photo': async req => {
    const buf = await jpeg(req), list = eyeList().map(({ ref, x, y, z }) => ({ ref, x, y, z })); if (list.length >= 40) throw new Bad('too-many');
    const n = id(); fs.writeFileSync(path.join(UP, n + '.jpg'), buf); setEye([{ ref: 'eye-' + n, x: .5, y: .4, z: 1 }, ...list]); return { ok: true, eye: eyeList() };
  },
  'POST /api/admin/logout': req => { sessions.delete(cookie(req)); return { ok: true }; },
  'POST /api/admin/status': async req => {
    const b = await body(req), r = (b.kind === 'signup' ? store.signups : store.requests).find(x => x.id === b.id); if (!r) throw new Bad('not-found', 404);
    if (b.status !== undefined) { if (!STATUS.includes(b.status)) throw new Bad('invalid:status'); r.status = b.status; }
    if (b.price !== undefined) r.price = int(b.price, 0, 1e9, 'price');
    save(); return { ok: true };
  },
  'POST /api/admin/events': async req => {
    const b = await body(req), t = text(b.title, 90, 'title', true); if (!['pro', 'friends'].includes(b.kind)) throw new Bad('invalid:kind');
    if (!b.venue) throw new Bad('missing:venue'); if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time || '')) throw new Bad('invalid:time');
    store.events.push({ id: id(), ...(b.weekly ? { weekly: true } : {}), ...(b.addr ? { addr: text(b.addr, 160) } : {}), kind: b.kind, venue: venue(b.venue), date: day(b.date, 'date'), time: b.time, places: int(b.places, 1, 200, 'places'), en: t, vi: text(b.titleVi, 90) || t }); save(); return { ok: true };
  },
  'POST /api/admin/events/delete': async req => { const b = await body(req); if (store.signups.some(s => s.event === b.id && s.status !== 'cancelled' && (s.date || vnDay()) >= vnDay())) throw new Bad('has-signups', 409); store.events = store.events.filter(e => e.id !== b.id); save(); return { ok: true }; },
  // Raw JPEG body, details in the query. The phone shrinks the picture first, which also drops its GPS data.
  'POST /api/admin/photos': async (req, ip, q) => {
    const buf = await jpeg(req);
    const style = q.get('style'); if (!STYLES.includes(style)) throw new Bad('invalid:style');
    const p = { id: id(), at: new Date().toISOString(), style, venue: venue(q.get('venue')), caption: text(q.get('caption'), 120), model: text(q.get('model'), 120), photographer: text(q.get('photographer'), 120), last: q.get('last') === '1' };
    fs.writeFileSync(path.join(UP, p.id + '.jpg'), buf); store.photos.push(p); save(); return { ok: true, photo: pubPhoto(p) };
  },
  'POST /api/admin/photos/delete': async req => { const b = await body(req), p = store.photos.find(x => x.id === b.id); if (!p) throw new Bad('not-found', 404); store.photos = store.photos.filter(x => x !== p); save(); fs.rmSync(path.join(UP, p.id + '.jpg'), { force: true }); return { ok: true }; },
};

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
// Facebook reads these tags without running the page's script.
const SITE_URL = process.env.SITE_URL || `http://localhost:${PORT}`;
function page(req, res, p) {
  sync(); const x = SHOOTS.find(s => s.id === p.split('/')[2]), slot = x ? `shoot-${x.id}-cover` : 'home-main', title = x ? x.en : 'Saigon Photo Shoot';
  const pic = store.swaps[slot]?.src || `/photos/l/${slotOf.get(slot).k}.jpg`;
  const html = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8').replace('content="/photos/l/A41.jpg"', `content="${SITE_URL}${pic}"`).replace('og:title" content="Saigon Photo Shoot"', `og:title" content="${title}"`);
  res.writeHead(200, { 'content-type': MIME['.html'], 'cache-control': 'no-cache' }); res.end(req.method === 'HEAD' ? undefined : html);
}
const PAGES = /^\/(venues|events|organise|shoots|shoots\/[\w-]+|people\/[\w-]+|credits)?$/;
function send(req, res, file, code = 200) {
  fs.stat(file, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Not found'); }
    const tag = `"${st.size}-${+st.mtime}"`, long = /\/(photos|fonts|vendor|uploads)\//.test(file);
    const h = { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', etag: tag, 'cache-control': long ? 'public, max-age=604800' : 'no-cache' };
    if (req.headers['if-none-match'] === tag) { res.writeHead(304, h); return res.end(); }
    res.writeHead(code, { ...h, 'content-length': st.size }); if (req.method === 'HEAD') return res.end(); fs.createReadStream(file).pipe(res);
  });
}

http.createServer(async (req, res) => {
  res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('referrer-policy', 'strict-origin-when-cross-origin'); res.setHeader('x-frame-options', 'SAMEORIGIN');
  let p, u; try { u = new URL(req.url, 'http://x'); p = decodeURIComponent(u.pathname); } catch { res.writeHead(400); return res.end(); }
  if (p === '/api/health') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end('{"ok":true}'); }
  if (p.startsWith('/api/')) {
    const out = (c, o, h = {}) => { res.writeHead(c, { 'content-type': 'application/json', 'cache-control': 'no-store', ...h }); res.end(JSON.stringify(o)); };
    try {
      const k = req.method + ' ' + p, ip = (HOST === '127.0.0.1' && req.headers['x-real-ip']) || req.socket.remoteAddress;
      let f = api[k]; if (!f && p.startsWith('/api/admin')) { if (!isAdmin(req)) throw new Bad('login', 401); f = admin[k]; }
      if (!f) throw new Bad('not-found', 404);
      sync();
      const { _cookie, ...o } = await f(req, ip, u.searchParams); return out(200, o, _cookie ? { 'set-cookie': _cookie } : {});
    } catch (e) { if (!(e instanceof Bad)) console.error(e); return out(e.code || 500, { error: e instanceof Bad ? e.message : 'server' }); }
  }
  if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); return res.end(); }
  if (/^\/uploads\/[0-9a-f]{10}\.jpg$/.test(p)) return send(req, res, path.join(UP, p.slice(9)));
  if (p === '/admin') return send(req, res, path.join(PUB, 'admin.html'));
  if (PAGES.test(p)) return page(req, res, p);
  // a venue's own gallery is offered only where its pictures are installed
  if (p === '/data/venues.json') { res.writeHead(200, { 'content-type': MIME['.json'], 'cache-control': 'no-cache' }); return res.end(JSON.stringify({ ...VENUES, venues: VENUES.venues.map(({ gallery, ...v }) => gallery && fs.existsSync(path.join(PUB, 'photos', v.id)) ? { ...v, gallery } : v) })); }
  const file = path.normalize(path.join(PUB, p)); if (!file.startsWith(PUB + path.sep)) { res.writeHead(403); return res.end(); }
  send(req, res, file);
}).listen(PORT, HOST, () => console.log(`Saigon Photo Shoot on http://${HOST}:${PORT}`));
