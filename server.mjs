// Saigon Photo Shoot: website, requests, organiser's page. No dependencies.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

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
const STYLES = ['aodai', 'cafe', 'city', 'portrait'];
const STATUS = ['new', 'quoted', 'confirmed', 'done', 'cancelled'];

const FILE = path.join(DATA, 'store.json');
const vnDay = (plus = 0) => new Date(Date.now() + 7 * 36e5 + plus * 864e5).toISOString().slice(0, 10);
let store, seen = 0;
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
function save() { const t = FILE + '.tmp'; fs.writeFileSync(t, JSON.stringify(store, null, 1), { mode: 0o600 }); fs.renameSync(t, FILE); seen = fs.statSync(FILE).mtimeMs; }
// Two copies share this file while a new version takes over: re-read it when the other one has written.
function sync() { const m = fs.statSync(FILE).mtimeMs; if (m !== seen) { store = JSON.parse(fs.readFileSync(FILE, 'utf8')); seen = m; } }

// Organiser's password: ADMIN_PASSWORD, or one generated on first start.
const PWF = path.join(DATA, 'admin-password.txt');
let password = process.env.ADMIN_PASSWORD;
if (!password) { if (!fs.existsSync(PWF)) fs.writeFileSync(PWF, crypto.randomBytes(9).toString('base64url') + '\n', { mode: 0o600 }); password = fs.readFileSync(PWF, 'utf8').trim(); }
const sha = s => crypto.createHash('sha256').update(String(s)).digest();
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
const left = e => Math.max(0, e.places - store.signups.filter(s => s.event === e.id && s.status !== 'cancelled').length);
const pubPhoto = ({ id, style, venue, caption, model, photographer, last }) => ({ id, src: `/uploads/${id}.jpg`, style, venue, caption, model, photographer, last });

const api = {
  'GET /api/site': () => ({ price: PRICE, events: store.events.filter(e => e.date >= vnDay()).sort((a, b) => a.date.localeCompare(b.date)).map(e => ({ ...e, left: left(e) })), photos: store.photos.map(pubPhoto).reverse() }),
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
    const e = store.events.find(x => x.id === b.event && x.date >= vnDay()); if (!e) throw new Bad('invalid:event', 404);
    if (!left(e)) throw new Bad('full', 409);
    if (!['photographer', 'model', 'friend'].includes(b.role)) throw new Bad('invalid:role');
    const s = { id: id(), at: new Date().toISOString(), status: 'new', event: e.id, role: b.role, dress: !!b.dress, name: text(b.name, 80, 'name', true), contact: text(b.contact, 120, 'contact', true), price: PRICE.person + (b.dress ? PRICE.dress : 0) };
    store.signups.push(s); save(); return { ok: true, price: s.price, left: left(e) };
  },
  'POST /api/login': async (req, ip) => {
    if (limited('l' + ip, 8, 9e5)) throw new Bad('slow-down', 429);
    const b = await body(req);
    if (!crypto.timingSafeEqual(sha(b.password), sha(password))) throw new Bad('wrong-password', 401);
    const t = crypto.randomBytes(24).toString('base64url'); sessions.set(t, Date.now() + 30 * 864e5);
    return { ok: true, _cookie: `sps=${t}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}` };
  },
};
const admin = {
  'GET /api/admin': () => ({ requests: [...store.requests].reverse(), signups: [...store.signups].reverse(), events: store.events, photos: [...store.photos].reverse().map(pubPhoto) }),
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
    store.events.push({ id: id(), kind: b.kind, venue: venue(b.venue), date: day(b.date, 'date'), time: b.time, places: int(b.places, 1, 200, 'places'), en: t, vi: text(b.titleVi, 90) || t }); save(); return { ok: true };
  },
  'POST /api/admin/events/delete': async req => { const b = await body(req); if (store.signups.some(s => s.event === b.id && s.status !== 'cancelled')) throw new Bad('has-signups', 409); store.events = store.events.filter(e => e.id !== b.id); save(); return { ok: true }; },
  // Raw JPEG body, details in the query. The phone shrinks the picture first, which also drops its GPS data.
  'POST /api/admin/photos': async (req, ip, q) => {
    const buf = await raw(req, 12e6); if (buf.length < 100 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) throw new Bad('jpeg-only', 415);
    const style = q.get('style'); if (!STYLES.includes(style)) throw new Bad('invalid:style');
    const p = { id: id(), at: new Date().toISOString(), style, venue: venue(q.get('venue')), caption: text(q.get('caption'), 120), model: text(q.get('model'), 120), photographer: text(q.get('photographer'), 120), last: q.get('last') === '1' };
    fs.writeFileSync(path.join(UP, p.id + '.jpg'), buf); store.photos.push(p); save(); return { ok: true, photo: pubPhoto(p) };
  },
  'POST /api/admin/photos/delete': async req => { const b = await body(req), p = store.photos.find(x => x.id === b.id); if (!p) throw new Bad('not-found', 404); store.photos = store.photos.filter(x => x !== p); save(); fs.rmSync(path.join(UP, p.id + '.jpg'), { force: true }); return { ok: true }; },
};

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
// Facebook reads these tags without running the page's script.
const SHARE = { incense: ['A41', 'Incense and white silk'], 'red-studio': ['A42', 'Red room'], 'garden-morning': ['A73', 'A morning with friends'] };
const SITE_URL = process.env.SITE_URL || `http://localhost:${PORT}`;
function page(req, res, p) {
  const [k, title] = SHARE[p.split('/')[2]] || ['A41', 'Saigon Photo Shoot'];
  const html = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8').replace('content="/photos/l/A41.jpg"', `content="${SITE_URL}/photos/l/${k}.jpg"`).replace('og:title" content="Saigon Photo Shoot"', `og:title" content="${title}"`);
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
