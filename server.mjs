// Saigon Photo Shoot: website, requests, organiser's page. No dependencies.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { sendMail, isMail } from './mail.mjs';
import { SHOOTS, EYE, slots } from './public/slots.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUB = path.join(ROOT, 'public');
const DATA = process.env.DATA_DIR || path.join(ROOT, 'data');
const UP = path.join(DATA, 'uploads');
const PORT = +process.env.PORT || 4400;
const HOST = process.env.HOST || '127.0.0.1';
fs.mkdirSync(UP, { recursive: true });

// Prices in VND. The browser shows them; the server alone decides them.
import { extraEach, extraHours, extraPay, PRICE, FIRST, quote, seat, crewRole, crewFee, perPhotographer, setPrices, checkPrices, allNumbers, ratesOf, tierOf } from './public/price.mjs';
// changes with every version of the pages: an open tab then knows that it is old
const REL = [PUB, path.join(PUB, 'i18n')].flatMap(d => fs.readdirSync(d, { withFileTypes: true }).filter(f => f.isFile()).map(f => path.join(d, f.name))).sort().reduce((h, f) => h.update(path.basename(f)).update(fs.readFileSync(f)), crypto.createHash('sha256')).digest('hex').slice(0, 12);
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
// "Contact me" boxes are kept apart: the previous version of the site, which may still run, only reads store.prices
function loadPrices() { const p = store.prices, l = store.priceLists; setPrices(p && l?.v === p.v ? { ...p, friends: l.friends, tiers: l.tiers } : p); }
loadPrices();
function save() { const t = `${FILE}.${process.pid}.tmp`; fs.writeFileSync(t, JSON.stringify(store, null, 1), { mode: 0o600 }); fs.renameSync(t, FILE); seen = stamp(); }
// Two copies share this file while a new version takes over: re-read it when the other one has written.
function sync() { const m = stamp(); if (m !== seen) { store = JSON.parse(fs.readFileSync(FILE, 'utf8')); store.swaps ||= {}; store.members ||= []; loadPrices(); seen = m; } }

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
store.members ||= []; // models and photographers with an account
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
// Who is signed in as admin: in a file, so that a new version of the site (or the other copy) does not sign the organiser out.
// Only a fingerprint of each key is kept; a new admin password ends them all.
const SESS = path.join(DATA, 'admin-sessions.json'), print = t => sha(t).toString('hex');
const loginNow = () => print('login:' + (!process.env.ADMIN_PASSWORD && fs.existsSync(ADM) ? fs.readFileSync(ADM, 'utf8') : password)).slice(0, 16);
const readSessions = () => { try { return JSON.parse(fs.readFileSync(SESS, 'utf8')); } catch { return {}; } };
function saveSessions(change) { const l = Object.fromEntries(Object.entries(readSessions()).filter(([, s]) => s.exp > Date.now())), t = `${SESS}.${process.pid}.tmp`; change(l); fs.writeFileSync(t, JSON.stringify(l), { mode: 0o600 }); fs.renameSync(t, SESS); }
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
const isAdmin = req => { const c = cookie(req), l = c && readSessions(), k = c && print(c), s = c && Object.hasOwn(l, k) && l[k]; return !!s && s.exp > Date.now() && s.login === loginNow(); };
// a weekly event offers its next four dates; any other event has one
const datesOf = e => {
  if (!e.weekly) return e.date >= vnDay() ? [e.date] : [];
  const d = new Date(e.date + 'T00:00Z'); while (d.toISOString().slice(0, 10) < vnDay()) d.setUTCDate(d.getUTCDate() + 7);
  return [0, 7, 14, 21].map(n => new Date(+d + n * 864e5).toISOString().slice(0, 10));
};
// one sign-up can be for several people
const size = s => s.n || 1, heads = l => l.reduce((a, s) => a + size(s), 0), dressN = s => s.dresses ?? (s.dress ? 1 : 0);
const left = (e, date) => Math.max(0, e.places - heads(store.signups.filter(s => s.event === e.id && (s.date || e.date) === date && !['cancelled', 'waiting'].includes(s.status) && s.role !== crewRole(e.kind)))); // the paid models or photographers do not take a customer's place
// Payment and last-minute rules: pay two days before; after that only events with enough people take more, at a surcharge; all closes 24 h before.
const before = (d, n) => new Date(Date.parse(d) - n * 864e5).toISOString().slice(0, 10);
const live = (e, date) => store.signups.filter(s => s.event === e.id && (s.date || e.date) === date && !['cancelled', 'waiting'].includes(s.status));
const shooters = (e, date) => live(e, date).filter(s => s.role === 'photographer' && crewRole(e.kind) !== 'photographer');
const phase = (e, date) => Date.now() > Date.parse(`${date}T${e.time}:00+07:00`) - 864e5 ? 'closed' : vnDay() <= before(date, 2) ? 'open' : (e.kind === 'friends' ? live(e, date).some(s => s.role !== 'photographer') : heads(shooters(e, date)) >= PRICE.proFull) ? 'late' : 'closed';
const roomy = (e, date, n = 1) => heads(shooters(e, date)) + n <= PRICE.perModel * (e.crew || 1); // may n more photographers come without asking the others?
const voters = (e, date) => e.kind === 'friends' ? [] : live(e, date).filter(s => ['photographer', 'model'].includes(s.role));
const dateOf = r => r.date || store.events.find(e => e.id === r.event)?.date || vnDay();
const payBy = r => { const due = before(dateOf(r), 2), made = new Date(Date.parse(r.at) + 7 * 36e5).toISOString().slice(0, 10); return due > made ? due : made; };
const newKey = () => crypto.randomBytes(12).toString('base64url');
const money = n => n.toLocaleString('en-US') + ' ₫';
// Emails go out only when the owner has entered a mailbox in the admin.
let mailErr = '';
function mail(to, subject, text) { const m = store.mail; if (m?.pass && isMail(to)) sendMail(m, to, subject, text).then(() => { mailErr = ''; }, e => { mailErr = e.message; console.error('mail', e.message); }); }
const link = p => (process.env.SITE_URL || 'http://localhost:' + PORT) + p;
const owner = (subject, text) => mail(store.mail?.to || store.mail?.user, subject, text + '\n\n' + link('/admin'));
function notice(r, say) {
  const m = store.members.find(x => x.id === r.member); if (m) tell([m], vi => ({ ...say(vi), url: '/booking/' + r.key }));
  const n = say(r.lang === 'vi'); mail(r.contact, n.title, n.body + '\n\n' + link('/booking/' + r.key));
}
// Someone wants to join a full shoot: in when everybody says yes (or a place becomes free), out at the first no or on the payment day.
function tally(e, date) {
  for (const s of store.signups.filter(x => x.status === 'waiting' && x.event === e.id && dateOf(x) === date)) {
    const v = voters(e, date), no = v.some(x => s.votes[x.id] === 'no'), late = phase(e, date) !== 'open';
    if (no || late) { s.status = 'cancelled'; s.refused = no ? 'no' : 'late'; save(); notice(s, vi => ({ title: vi ? `Rất tiếc, buổi chụp ngày ${dmy(date)} đã đủ người` : `Sorry, the shoot on ${dmy(date)} is full`, body: vi ? 'Không phải ai cũng đồng ý thêm người. Hãy chọn ngày khác.' : 'Not everyone agreed to one more person. Please choose another date.' })); owner(`${s.name} was not added`, `${e.en}, ${dmy(date)}: ${no ? 'someone said no' : 'not everyone answered in time'}.`); }
    else if (roomy(e, date, size(s)) || v.every(x => s.votes[x.id] === 'yes')) { s.status = 'new'; save(); settle(e, date); notice(s, vi => ({ title: vi ? `Bạn đã được nhận vào buổi chụp ngày ${dmy(date)}` : `You are in: the shoot on ${dmy(date)}`, body: vi ? `Giá của bạn: ${money(s.price)}.` : `Your price: ${money(s.price)}.` })); owner(`${s.name} was added`, `${e.en}, ${dmy(date)}: everyone agreed.`); }
  }
}
function ask(r, price, by) { r.key ||= newKey(); r.ask = { price, at: new Date().toISOString(), ...(by ? { by } : {}) }; save(); notice(r, vi => ({ title: vi ? `Giá mới cho ${dmy(dateOf(r))}: ${money(price)}` : `New price for ${dmy(dateOf(r))}: ${money(price)}`, body: vi ? 'Hãy đồng ý hoặc hủy miễn phí.' : 'Accept it, or cancel for free.' })); }
// The price follows the number of photographers until the payment day. With fewer than 4, each one is asked: new price, or cancel.
function settle(e, date, start) {
  if (e.kind === 'friends') return 0;
  const on = shooters(e, date).filter(s => !s.late), n = heads(on), open = vnDay() <= before(date, 2), at = (s, k = n) => size(s) * (perPhotographer(k, s.crew || 1, ratesOf(s)) + extraEach(e, ratesOf(s))) + dressN(s) * ratesOf(s).dress;
  if (n >= PRICE.proFull) { for (const s of on) { if (s.ask && !s.ask.answer && !s.ask.by) delete s.ask; if (s.auto && open) s.price = at(s); } save(); return 0; }
  if (!start && !on.some(s => s.ask && !s.ask.by)) { for (const s of on) if (s.auto && open) s.price = at(s, PRICE.proFull); save(); return 0; }
  let asked = 0, dirty = false;
  for (const s of on) {
    const p = at(s); if (!s.auto || (s.ask && !s.ask.answer && (s.ask.by || s.ask.price === p))) continue;
    if (s.ask?.answer === 'yes' && s.ask.price >= p) { if (s.price !== p) { s.price = p; dirty = true; } continue; }
    ask(s, p); asked++;
  }
  if (asked) owner(`${asked} photographer(s) asked: new price or cancel`, `${e.en}, ${dmy(date)}: ${n} photographer(s) so far.`);
  if (dirty) save(); return asked;
}
// Money per event date and per private request. Costs count as soon as someone has a paying place.
function sales() {
  const row = (o, payers, crew, kind, share = 0, R = PRICE) => { const fee = crewFee(kind, R), paid = payers.reduce((a, p) => a + p.price, 0), sure = payers.filter(p => ['confirmed', 'done'].includes(p.status)).reduce((a, p) => a + p.price, 0), got = payers.reduce((a, p) => a + (p.paid?.amount || 0), 0), cost = payers.length ? crew * fee + share : 0; return { ...o, kind, crew, fee, share, paid, sure, got, cost, keep: paid - cost }; };
  const ev = store.events.flatMap(e => {
    const live = store.signups.filter(s => s.event === e.id && !['cancelled', 'waiting'].includes(s.status)), dates = [...new Set([...live.map(s => s.date || e.date), ...(e.sample ? [] : datesOf(e).slice(0, 1))])], role = crewRole(e.kind);
    return dates.map(date => { const on = live.filter(s => (s.date || e.date) === date), pay = on.filter(s => s.role !== role); return row({ event: e.id, date, en: e.en, vi: e.vi, payers: heads(pay), photographers: heads(pay.filter(s => s.role === 'photographer')), crewJoined: on.length - pay.length }, pay, e.crew || 1, e.kind, pay.reduce((a, s) => a + size(s) * extraEach(e, ratesOf(s)) * ratesOf(s).extraShare, 0), ratesOf(on.find(s => s.rates))); });
  });
  const rq = store.requests.filter(r => r.status !== 'cancelled' && (r.price || !byHand(r))).map(r => { if (r.kind === 'special') return row({ request: r.id, date: r.date, name: r.name, payers: r.people, photographers: 0 }, [r], 0, 'special'); const m = r.kind === 'model'; return row({ request: r.id, date: r.date, name: r.name, payers: r.people, photographers: r.photographers }, [r], m ? r.nModels || r.models?.length || 1 : r.photographers, m ? 'pro' : 'friends', extraPay(r), ratesOf(r)); });
  return [...ev, ...rq].sort((a, b) => a.date.localeCompare(b.date));
}
const pubEvent = e => { const dates = datesOf(e).map(date => ({ date, left: left(e, date), phase: phase(e, date), ph: heads(shooters(e, date)), room: roomy(e, date) })), next = dates.find(d => d.left && d.phase !== 'closed') || dates[0]; const { told, ...pub } = e; pub.extra = extraHours(e); return next && { ...pub, ...next, dates }; };
const pubPhoto = ({ id, style, venue, caption, model, photographer, last }) => ({ id, src: `/uploads/${id}.jpg`, style, venue, caption, model, photographer, last });

// Photos inside the eye. ref: wall-<picture> (portfolio), photo-<id> (admin's photo), eye-<id> (sent for the eye only)
function eyePhoto({ ref, x, y, z }) {
  const i = ref.indexOf('-'), kind = ref.slice(0, i), key = ref.slice(i + 1), one = src => ({ ref, x, y, z, src, small: src });
  if (kind === 'wall' && slotOf.has(ref)) return store.swaps[ref] ? one(store.swaps[ref].src) : { ...one(`/photos/l/${slotOf.get(ref).k}.jpg`), small: `/photos/s/${slotOf.get(ref).k}.jpg`, mid: `/photos/m/${slotOf.get(ref).k}.jpg` };
  if (kind === 'photo' && store.photos.some(p => p.id === key)) return one(`/uploads/${key}.jpg`);
  if (kind === 'eye' && /^[0-9a-f]{10}$/.test(key) && fs.existsSync(path.join(UP, key + '.jpg'))) return one(`/uploads/${key}.jpg`);
}
// ---------- members ----------
const keyFile = (name, make) => { const f = path.join(DATA, name); if (!fs.existsSync(f)) fs.writeFileSync(f, make(), { mode: 0o600 }); return fs.readFileSync(f, 'utf8').trim(); };
const SECRET = keyFile('member-secret.txt', () => crypto.randomBytes(32).toString('hex'));
const hashPw = (pw, salt) => crypto.scryptSync(String(pw), salt, 32).toString('hex');
const setPw = (m, pw) => { m.salt = crypto.randomBytes(16).toString('hex'); m.hash = hashPw(pw, m.salt); };
// signed cookie: it survives a new version of the site and stops working when the password changes
const seal = (m, exp) => crypto.createHmac('sha256', SECRET).update(m.id + '.' + exp + '.' + m.hash).digest('base64url');
const memberOf = req => { const [, i, exp, sig] = /(?:^|; )spm=([0-9a-f]{10})\.(\d+)\.([\w-]{43})/.exec(req.headers.cookie || '') || []; const m = i && store.members.find(x => x.id === i); return m && +exp > Date.now() && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(seal(m, exp))) ? m : null; };
const needMember = (req, role) => { const m = memberOf(req); if (!m) throw new Bad('login', 401); if (role && m.role !== role) throw new Bad('wrong-role', 403); return m; };
const memberCookie = (req, m) => { const exp = Date.now() + 180 * 864e5; return `spm=${m ? `${m.id}.${exp}.${seal(m, exp)}` : ''}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${m ? 15552000 : 0}${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`; };
const contactKey = v => { const s = String(v ?? '').trim().toLowerCase(); if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 120) return s; const d = s.replace(/[\s().-]/g, '').replace(/^(\+84|0084|84(?=\d{9}$))/, '0'); if (!/^\+?\d{8,15}$/.test(d)) throw new Bad('invalid:contact'); return d; };
const instaOf = v => { const s = String(v ?? '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, ''); if (s && !/^[\w.]{1,30}$/.test(s)) throw new Bad('invalid:insta'); return s; };
const card = m => ({ id: m.id, name: m.name, insta: m.insta, about: m.about, photos: m.photos || [] });
const meView = m => m && ({ ...card(m), role: m.role, contact: m.contact, push: !!m.subs?.length });
const chosen = r => (r.models || []).map(c => { const m = store.members.find(x => x.id === c.id); return m && { ...card(m), answer: c.answer }; }).filter(Boolean);

// Phone alerts (Web Push). The message is empty: sw.js then reads /api/me/news.
const VAPID = JSON.parse(keyFile('push-key.json', () => JSON.stringify(crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ format: 'jwk' }))));
const pushKey = crypto.createPrivateKey({ key: VAPID, format: 'jwk' }), PUSH_PUB = Buffer.concat([Buffer.from([4]), Buffer.from(VAPID.x, 'base64url'), Buffer.from(VAPID.y, 'base64url')]).toString('base64url');
const pushHost = u => (u.protocol === 'https:' && /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/.test(u.hostname)) || (process.env.PUSH_TEST && u.hostname === '127.0.0.1');
async function pushTo(mid, endpoint) {
  const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'), site = process.env.SITE_URL || '';
  const t = b({ typ: 'JWT', alg: 'ES256' }) + '.' + b({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 36000, sub: site.startsWith('https') ? site : 'https://example.com' });
  try {
    const r = await fetch(endpoint, { method: 'POST', headers: { TTL: '86400', Urgency: 'high', Authorization: `vapid t=${t}.${crypto.sign('sha256', Buffer.from(t), { key: pushKey, dsaEncoding: 'ieee-p1363' }).toString('base64url')}, k=${PUSH_PUB}` }, signal: AbortSignal.timeout(8000), redirect: 'error' });
    if (r.status === 404 || r.status === 410) { sync(); const m = store.members.find(x => x.id === mid); if (m) { m.subs = m.subs.filter(x => x !== endpoint); save(); } } else if (!r.ok) console.error('push refused', r.status);
  } catch (e) { console.error('push failed', e.name); }
}
// Tell members something: kept in their account, and sent to the phones that accepted alerts
function tell(members, say) { for (const m of members) m.news = say(m.lang === 'vi'); save(); for (const m of members) for (const s of m.subs || []) pushTo(m.id, s); return members.length; }
const dmy = d => d.split('-').reverse().join('/'), placeOf = (i, vi) => { const v = VENUES.venues.find(x => x.id === i); return v ? (vi && v.nameVi) || v.name : ''; };
const tellEvent = (e, date, soon) => tell(store.members, vi => ({ title: soon ? (vi ? 'Sắp diễn ra: ' + e.vi : 'Coming up: ' + e.en) : (vi ? 'Sự kiện mới: ' + e.vi : 'New event: ' + e.en), body: `${dmy(date)}, ${e.time}, ${placeOf(e.venue, vi)}. ${vi ? 'Chạm để tham gia.' : 'Tap to join.'}`, url: '/events' }));
// Each date of each event is recalled once, three days before, between 9:00 and 20:00 in Vietnam
function remind() {
  sync(); const h = new Date(Date.now() + 7 * 36e5).getUTCHours(); if (!process.env.REMIND_MS && (h < 9 || h >= 20)) return;
  for (const e of store.events) { const d = datesOf(e)[0]; if (e.sample || !d || d > vnDay(3) || e.told?.includes(d) || !left(e, d) || phase(e, d) === 'closed') continue; e.told = [...(e.told || []).slice(-5), d]; save(); tellEvent(e, d, true); }
  for (const e of store.events) { const d = datesOf(e)[0]; if (!e.sample && d && d <= vnDay(3)) settle(e, d, true); } // too few photographers three days before
  for (const s of store.signups.filter(x => x.status === 'waiting')) { const e = store.events.find(x => x.id === s.event); if (e) tally(e, dateOf(s)); }
  for (const r of [...store.signups, ...store.requests]) if (r.member && r.price && !r.paid && !r.nudged && !['cancelled', 'waiting'].includes(r.status) && (r.event || r.status === 'confirmed') && !(r.ask && !r.ask.answer) && payBy(r) === vnDay()) { r.nudged = vnDay(); r.key ||= newKey(); save(); notice(r, vi => ({ title: vi ? `Hôm nay là hạn thanh toán: ${money(r.price)}` : `Payment is due today: ${money(r.price)}`, body: vi ? `Buổi chụp ngày ${dmy(dateOf(r))}.` : `For your shoot on ${dmy(dateOf(r))}.` })); }
}

const eyeList = () => { const l = (store.eye || []).map(eyePhoto).filter(Boolean); return l.length ? l : EYE.map(eyePhoto); };
function setEye(list) { const old = store.eye || []; if (list) store.eye = list; else delete store.eye; save(); for (const o of old) if (o.ref.startsWith('eye-') && !list?.some(n => n.ref === o.ref)) dropFile(o.ref.slice(4) + '.jpg'); }

const OCCASIONS = ['wedding', 'engagement', 'birthday', 'family', 'company', 'other'];
const api = {
  'GET /api/site': req => ({ rel: REL, me: meView(memberOf(req)), pushKey: PUSH_PUB, price: PRICE, events: store.events.map(pubEvent).filter(Boolean).sort((a, b) => a.date.localeCompare(b.date)), photos: store.photos.map(pubPhoto).reverse(), swaps: store.swaps, eye: eyeList(), ui: store.ui || 'v1' }),
  'POST /api/requests': async (req, ip) => {
    if (limited('r' + ip, 8, 36e5)) throw new Bad('slow-down', 429);
    const b = await body(req); if (b.website) return { ok: true }; // hidden field only robots fill in
    samePrices(b);
    const model = b.kind === 'model', special = b.kind === 'special', people = int(b.people, model || special ? 1 : PRICE.friends.at(-1)[0], special ? 1000 : 60, 'people'), dresses = int(b.dresses || 0, 0, model ? 60 : people, 'dresses'); // on a model shoot the dresses are for the models
    if (special && !OCCASIONS.includes(b.occasion)) throw new Bad('invalid:occasion'); if (special && b.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time)) throw new Bad('invalid:time');
    const r = { id: id(), at: new Date().toISOString(), status: 'new', ...(model ? { kind: 'model' } : special ? { kind: 'special', occasion: b.occasion, time: b.time || '' } : {}), people, dresses, extra: int(b.extra || 0, 0, special ? 12 : PRICE.extraMax, 'extra'), hours: PRICE.hours + +(b.extra || 0), photographers: special ? 0 : int(b.photographers, 1, 20, 'photographers'), ...(model ? { nModels: Math.max(int(b.nModels || 1, 1, 20, 'nModels'), Array.isArray(b.models) ? b.models.length : 0) } : {}), date: day(b.date, 'date'), venue: venue(b.venue), theme: text(b.theme, 40), other: text(b.other, 200), name: text(b.name, 80, 'name', true), contact: text(b.contact, 120, 'contact', true), note: text(b.note, 1000, 'note', special && b.occasion === 'other'), lang: b.lang === 'vi' ? 'vi' : 'en', key: newKey(), price: 0 };
    if (model) { if (!tierOf(r.photographers)) throw new Bad('invalid:photographers'); r.people = r.photographers; if (r.photographers > PRICE.perModel * r.nModels) { if (b.moreOk !== true) throw new Bad('crowd'); r.moreOk = true; } } if (!special) { const Q = quote({ kind: r.kind, people: r.people, photographers: r.photographers, models: r.nModels, dresses, extra: r.extra }); r.price = Q.total; if (Q.ask) r.quote = true; } // a special event, or "contact me" in the price list: the organiser sends a price
    const m = memberOf(req); if (m) r.member = m.id;
    if (special) delete b.models;
    if (b.models !== undefined && (!Array.isArray(b.models) || b.models.length > 20)) throw new Bad('invalid:models');
    if (b.models?.length) { const ids = [...new Set(b.models.map(String))], ms = ids.map(i => store.members.find(x => x.id === i && x.role === 'model')); if (ms.some(x => !x)) throw new Bad('invalid:models'); r.models = ids.map(i => ({ id: i, answer: '' })); store.requests.push(r); tell(ms, vi => ({ title: vi ? `${r.name} muốn chụp cùng bạn` : `${r.name} would like to shoot with you`, body: `${dmy(r.date)}${r.venue || r.other ? ', ' + (placeOf(r.venue, vi) || r.other) : ''}. ${vi ? 'Bạn có rảnh không?' : 'Are you free?'}`, url: '/account' })); }
    else { store.requests.push(r); save(); }
    owner(`New request from ${r.name}: ${dmy(r.date)}`, `${special ? `Special event (${r.occasion})${r.time ? ', ' + r.time : ''}, ${r.people} guests. Send a price in the admin.` : `${model ? 'Model shoot' : 'Friendly shooting'}, ${r.people} people, ${r.photographers} photographer(s)${r.nModels ? `, ${r.nModels} model(s)` : ''}. ${r.quote ? 'No price in the list: send one in the admin.' : money(r.price) + '.'}`} ${r.contact}\nDuration: ${r.hours} hours\nPlace: ${r.venue ? placeOf(r.venue) : r.other || 'to advise'}\n${r.note}`);
    return { ok: true, id: r.id, price: r.price, ...(r.quote ? { quote: true } : {}), key: r.key, payBy: payBy(r) };
  },
  'POST /api/register': async (req, ip) => {
    if (limited('m' + ip, 10, 36e5)) throw new Bad('slow-down', 429);
    const b = await body(req); if (b.website) return { ok: true };
    if (!['model', 'photographer'].includes(b.role)) throw new Bad('invalid:role'); if (b.adult !== true) throw new Bad('missing:adult'); if (b.role === 'model' && b.terms !== true) throw new Bad('missing:terms');
    const pw = String(b.password ?? ''); if (pw.length < 6 || pw.length > 200) throw new Bad('short-password');
    const m = { id: id(), at: new Date().toISOString(), role: b.role, name: text(b.name, 80, 'name', true), contact: contactKey(b.contact), insta: instaOf(b.insta), about: text(b.about, 400), ...(b.role === 'model' ? { terms: { v: '2026-12-21', at: new Date().toISOString() } } : {}), photos: [], lang: b.lang === 'vi' ? 'vi' : 'en', subs: [] };
    if (store.members.some(x => x.contact === m.contact)) throw new Bad('taken', 409);
    setPw(m, pw); store.members.push(m); save(); return { ok: true, me: meView(m), _cookie: memberCookie(req, m) };
  },
  // the organiser can sign in here too
  'POST /api/member-login': async (req, ip) => {
    if (limited('l' + ip, 8, 9e5) || limited('login-all', 60, 9e5)) throw new Bad('slow-down', 429);
    const b = await body(req); if (goodLogin(b.contact, b.password)) { hits.delete('l' + ip); return { ok: true, admin: true, _cookie: adminCookie(req) }; }
    let k; try { k = contactKey(b.contact); } catch { throw new Bad('wrong-password', 401); }
    const m = store.members.find(x => x.contact === k), h = hashPw(b.password ?? '', m?.salt || 'none'); if (!m || !crypto.timingSafeEqual(Buffer.from(h), Buffer.from(m.hash))) throw new Bad('wrong-password', 401);
    hits.delete('l' + ip); return { ok: true, me: meView(m), _cookie: memberCookie(req, m) };
  },
  'POST /api/member-logout': req => ({ ok: true, _cookie: memberCookie(req) }),
  'GET /api/me': req => {
    const m = needMember(req), who = i => store.members.find(x => x.id === i);
    return { me: meView(m), news: m.news || null,
      invites: store.requests.filter(r => r.date >= vnDay() && r.status !== 'cancelled' && r.models?.some(c => c.id === m.id)).map(r => ({ id: r.id, by: who(r.member)?.name || r.name, insta: who(r.member)?.insta || '', date: r.date, venue: r.venue, other: r.other, theme: r.theme, fee: ratesOf(r).modelFee + Math.floor(extraPay(r) / Math.max(1, r.nModels || r.models.length)), hours: r.hours || PRICE.hours, photographers: r.photographers, answer: r.models.find(c => c.id === m.id).answer })),
      requests: store.requests.filter(r => r.member === m.id).slice(-20).reverse().map(r => ({ id: r.id, date: r.date, venue: r.venue, other: r.other, status: r.status, price: r.price, key: r.key, ask: !!r.ask && !r.ask.answer, models: chosen(r) })),
      joined: store.signups.filter(s => s.member === m.id && s.status !== 'cancelled' && (s.date || '') >= vnDay()).map(s => ({ event: s.event, date: s.date, ...(s.price ? { key: s.key, ask: !!s.ask && !s.ask.answer } : {}) })) };
  },
  'GET /api/me/news': req => needMember(req).news || {},
  'POST /api/me': async req => { const b = await body(req), m = needMember(req), o = { name: text(b.name, 80, 'name', true), insta: instaOf(b.insta), about: text(b.about, 400), lang: b.lang === 'vi' ? 'vi' : 'en' }; Object.assign(m, o); save(); return { ok: true, me: meView(m) }; },
  'POST /api/me/photo': async (req, ip, q) => { needMember(req); const at = int(q.get('n') || 0, 0, PRICE.modelPhotos - 1, 'n'); if (limited('p' + ip, 30, 36e5)) throw new Bad('slow-down', 429); const buf = await jpeg(req), m = needMember(req), n = id(), ps = m.photos ||= [], old = ps[at]; fs.writeFileSync(path.join(UP, n + '.jpg'), buf); ps[Math.min(at, ps.length)] = `/uploads/${n}.jpg`; save(); dropFile(old); return { ok: true, me: meView(m) }; },
  'POST /api/me/photo/delete': async req => { const b = await body(req), m = needMember(req), at = int(b.n, 0, PRICE.modelPhotos - 1, 'n'), [old] = (m.photos || []).splice(at, 1); save(); dropFile(old); return { ok: true, me: meView(m) }; },
  'POST /api/me/push': async req => { const b = await body(req), m = needMember(req); if (b.off) m.subs = []; else { let u; try { u = new URL(b.endpoint); } catch { throw new Bad('invalid:endpoint'); } if (!pushHost(u) || u.href.length > 1000) throw new Bad('invalid:endpoint'); for (const x of store.members) x.subs = (x.subs || []).filter(s => s !== u.href); m.subs = [...m.subs, u.href].slice(-5); } save(); return { ok: true, me: meView(m) }; },
  'POST /api/me/answer': async req => { const b = await body(req), m = needMember(req), r = store.requests.find(x => x.id === b.request), c = r?.models?.find(x => x.id === m.id); if (!c) throw new Bad('not-found', 404); if (!['yes', 'no'].includes(b.answer)) throw new Bad('invalid:answer'); c.answer = b.answer; save(); const p = store.members.find(x => x.id === r.member); if (p) tell([p], vi => ({ title: b.answer === 'yes' ? (vi ? `${m.name} đồng ý tham gia` : `${m.name} says yes`) : (vi ? `${m.name} không rảnh` : `${m.name} is not free`), body: dmy(r.date), url: '/account' })); return { ok: true }; },
  'POST /api/me/delete': async req => { await body(req); removeMember(needMember(req)); return { ok: true, _cookie: memberCookie(req) }; },
  // models are shown to everyone, without phone or email: anyone can ask them for a shoot
  'GET /api/models': () => { return { models: store.members.filter(m => m.role === 'model').map(card).reverse() }; },
  'POST /api/signups': async (req, ip) => {
    if (limited('s' + ip, 8, 36e5)) throw new Bad('slow-down', 429);
    const b = await body(req); if (b.website) return { ok: true };
    samePrices(b); const e = store.events.find(x => x.id === b.event), dates = e ? datesOf(e) : [], date = b.date || dates[0]; if (!dates.includes(date)) throw new Bad('invalid:event', 404);
    if (!['photographer', 'model', 'friend'].includes(b.role)) throw new Bad('invalid:role');
    const crew = b.role === crewRole(e.kind), ph = phase(e, date), late = !crew && ph === 'late';
    // a paid model joins with an account and a complete profile
    const me = memberOf(req), model = crew && b.role === 'model';
    if (model && me?.role !== 'model') throw new Bad('model-account', 401);
    if (model && (me.photos || []).length < PRICE.modelPhotos) throw new Bad('model-photos', 403);
    if (model && live(e, date).some(s => s.member === me.id)) throw new Bad('already', 409);
    const n = crew ? 1 : int(b.n ?? 1, 1, b.role === 'photographer' ? Math.min(20, PRICE.perModel * (e.crew || 1)) : 20, 'n'), dresses = crew ? 0 : int(b.dresses ?? (b.dress ? 1 : 0), 0, n, 'dresses');
    if (!crew && left(e, date) < n) throw new Bad('full', 409);
    if (ph === 'closed') throw new Bad('closed', 409);
    const wait = !crew && b.role === 'photographer' && e.kind !== 'friends' && !roomy(e, date, n); if (wait && ph !== 'open') throw new Bad('full', 409);
    const s = { id: id(), at: new Date().toISOString(), status: wait ? 'waiting' : 'new', ...(wait ? { votes: {} } : {}), event: e.id, date, role: b.role, n, dresses, name: model ? me.name : text(b.name, 80, 'name', true), contact: model ? me.contact : text(b.contact, 120, 'contact', true), lang: b.lang === 'vi' ? 'vi' : 'en', key: newKey(), price: seat(e, b.role, dresses, heads(shooters(e, date).filter(s => !s.late)) + (late ? 0 : n), n) + (late ? PRICE.late * n : 0), ...(late ? { late } : {}), ...(!late && !crew && e.kind !== 'friends' && b.role === 'photographer' ? { auto: true, crew: e.crew || 1 } : {}), ...(me ? { member: me.id } : {}) };
    store.signups.push(s); save(); if (s.auto && !wait) settle(e, date);
    owner(`${s.name} ${wait ? 'asks to join a full shoot' : 'joined'}: ${dmy(date)}`, `${e.en}, ${dmy(date)} ${e.time}. ${s.role}, ${n} ${n > 1 ? 'people' : 'person'}${dresses ? `, ${dresses} dress(es)` : ''}, ${s.contact}, ${money(s.price)}.`);
    if (wait) for (const v of voters(e, date)) { v.key ||= newKey(); notice(v, vi => ({ title: vi ? `${s.name} muốn tham gia buổi chụp của bạn` : `${s.name} would like to join your shoot`, body: vi ? `Buổi chụp ngày ${dmy(date)} đã đủ ${PRICE.perModel} nhiếp ảnh gia mỗi người mẫu. Chỉ khi tất cả đồng ý thì họ mới được tham gia. Hãy trả lời có hoặc không:` : `The shoot on ${dmy(date)} is full, with ${PRICE.perModel} photographers per model. They join only if everybody agrees. Please answer yes or no:` })); }
    return { ok: true, waiting: wait, price: s.price, date, left: left(e, date), ...(s.price ? { key: s.key } : {}) };
  },
  // The page of one booking. The long key in the link is what gives access.
  'GET /api/booking': (req, ip, q) => {
    const r = byKey(q.get('k')), e = r.event && store.events.find(x => x.id === r.event), asked = r.ask && !r.ask.answer;
    return { event: e ? { en: e.en, vi: e.vi, time: e.time, addr: e.addr } : null, name: r.name, date: dateOf(r), venue: e ? e.venue : r.venue, other: r.other, kind: e ? e.kind : r.kind === 'model' ? 'pro' : r.kind === 'special' ? 'special' : 'friends', occasion: r.occasion || '', quote: byHand(r), time: r.time || '', hours: r.hours || e?.hours || PRICE.hours, extra: extraHours(e || r), people: r.people, photographers: r.photographers, nModels: r.nModels, dresses: dressN(r), n: size(r), status: r.status, price: r.price, late: !!r.late, auto: !!r.auto, role: r.role || '', fee: e && r.role === crewRole(e.kind) ? crewFee(e.kind, ratesOf(r)) : 0, refused: r.refused || '', yes: r.votes ? Object.values(r.votes).filter(x => x === 'yes').length : 0, of: r.status === 'waiting' ? voters(e, dateOf(r)).length : 0, joiners: toVote(r).map(s => ({ id: s.id, name: s.name, n: size(s), then: r.role === 'photographer' ? size(r) * (perPhotographer(heads(shooters(e, dateOf(r))) + size(s), r.crew || e.crew || 1, ratesOf(r)) + extraEach(e, ratesOf(r))) + dressN(r) * ratesOf(r).dress : 0 })), payBy: payBy(r), paid: r.paid?.amount || 0, ask: asked ? r.ask.price : 0, few: !!asked && !r.ask.by, answer: r.ask?.answer || '', pay: store.payInfo || '' };
  },
  // a photographer or model answers someone who wants to join a full shoot
  'POST /api/booking/vote': async req => {
    const b = await body(req), r = byKey(b.k), e = store.events.find(x => x.id === r.event), s = e && store.signups.find(x => x.id === b.id && x.status === 'waiting' && x.event === e.id && dateOf(x) === dateOf(r));
    if (!s || !voters(e, dateOf(r)).includes(r) || s.votes[r.id]) throw new Bad('not-asked', 409); if (!['yes', 'no'].includes(b.answer)) throw new Bad('invalid:answer');
    s.votes[r.id] = b.answer; save(); tally(e, dateOf(r)); return { ok: true };
  },
  'POST /api/booking/answer': async req => {
    const b = await body(req), r = byKey(b.k); if (!r.ask || r.ask.answer || r.status === 'cancelled') throw new Bad('not-asked', 409); if (!['yes', 'no'].includes(b.answer)) throw new Bad('invalid:answer');
    if (b.price !== r.ask.price) throw new Bad('price-changed', 409); // they must agree to the price they saw
    r.ask.answer = b.answer; if (b.answer === 'yes') { r.price = r.ask.price; if (byHand(r)) r.status = 'confirmed'; } else r.status = 'cancelled'; save(); owner(`${r.name} ${b.answer === 'yes' ? 'accepted' : 'cancelled'}: ${dmy(dateOf(r))}`, `New price ${money(r.ask.price)}. ${r.contact}`);
    const e = r.event && store.events.find(x => x.id === r.event); if (e) { settle(e, dateOf(r)); tally(e, dateOf(r)); } return { ok: true };
  },
  'POST /api/login': async (req, ip) => {
    if (limited('l' + ip, 8, 9e5) || limited('login-all', 60, 9e5)) throw new Bad('slow-down', 429);
    const b = await body(req);
    if (!goodLogin(b.user, b.password)) throw new Bad('wrong-password', 401);
    hits.delete('l' + ip);
    return { ok: true, _cookie: adminCookie(req) };
  },
};
// the customer must send the price list they were shown; after a change the page shows the new one and asks again
// no price from the list: the organiser sends one, the customer accepts or cancels
function byHand(r) { return r.kind === 'special' || !!r.quote; }
function samePrices(b) { if (b.v !== undefined && b.v !== PRICE.v) throw new Bad('new-prices', 409); }
const toVote = r => { const e = r.event && store.events.find(x => x.id === r.event); return !e || !voters(e, dateOf(r)).includes(r) ? [] : store.signups.filter(s => s.status === 'waiting' && s.event === e.id && dateOf(s) === dateOf(r) && !s.votes[r.id]); };
function byKey(k) { const r = k && [...store.signups, ...store.requests].find(x => x.key === k); if (!r) throw new Bad('not-found', 404); return r; }
function adminCookie(req) { const t = crypto.randomBytes(24).toString('base64url'); saveSessions(l => { l[print(t)] = { exp: Date.now() + 30 * 864e5, login: loginNow() }; }); return `sps=${t}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000${req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`; }
function removeMember(m) { store.members = store.members.filter(x => x !== m); save(); (m.photos || []).forEach(dropFile); }
const jpeg = async req => { const b = await raw(req, 12e6); if (b.length < 100 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) throw new Bad('jpeg-only', 415); return b; };
const dropFile = src => src && fs.rmSync(path.join(UP, path.basename(src)), { force: true });
const admin = {
  'POST /api/admin/site-photo': async (req, ip, q) => {
    const buf = await jpeg(req), slot = q.get('slot'); if (!slotOf.has(slot)) throw new Bad('invalid:slot');
    const w = int(q.get('w'), 1, 20000, 'w'), h = int(q.get('h'), 1, 20000, 'h'), n = id(), old = store.swaps[slot]?.src;
    fs.writeFileSync(path.join(UP, n + '.jpg'), buf); store.swaps[slot] = { src: `/uploads/${n}.jpg`, w, h, by: text(q.get('by'), 120) }; save(); dropFile(old); return { ok: true, photo: store.swaps[slot] };
  },
  'POST /api/admin/site-photo/reset': async req => { const b = await body(req); if (!slotOf.has(b.slot)) throw new Bad('invalid:slot'); const old = store.swaps[b.slot]?.src; delete store.swaps[b.slot]; save(); dropFile(old); return { ok: true }; },
  'GET /api/admin': () => { const all = [...store.signups, ...store.requests].filter(r => !r.key); if (all.length) { for (const r of all) r.key = newKey(); save(); } return ({ rel: REL, price: PRICE, first: FIRST, sales: sales(), payInfo: store.payInfo || '', mail: { user: store.mail?.user || '', to: store.mail?.to || '', on: !!store.mail?.pass, err: mailErr }, members: store.members.map(m => ({ ...meView(m), at: m.at, terms: m.terms?.at || '' })).reverse(), requests: store.requests.map(r => ({ ...r, payBy: payBy(r), models: chosen(r) })).reverse(), signups: store.signups.map(r => ({ ...r, payBy: payBy(r), joiners: toVote(r).map(s => s.name), ...(r.status === 'waiting' ? { of: voters(store.events.find(e => e.id === r.event), dateOf(r)).length } : {}) })).reverse(), events: store.events, swaps: store.swaps, eye: eyeList(), ui: store.ui || 'v1', photos: [...store.photos].reverse().map(pubPhoto) }); },
  'POST /api/admin/ui': async req => { const b = await body(req); if (!['v1', 'v2', 'v3'].includes(b.ui)) throw new Bad('invalid:ui'); store.ui = b.ui; save(); return { ok: true, ui: store.ui }; },
  // The organiser's price list; { reset: true } goes back to the first one. Everything already booked keeps its prices.
  'POST /api/admin/prices': async req => {
    const b = await body(req); if (b.v !== undefined && b.v !== PRICE.v) throw new Bad('new-prices', 409);
    let p; try { p = checkPrices(b.reset === true ? FIRST : b.price); } catch (e) { throw new Bad('invalid:' + e.message); }
    const { v, ...old } = structuredClone(PRICE);
    for (const r of [...store.requests, ...store.signups]) r.rates ||= old;
    for (const x of [...store.requests, ...store.events]) { x.extra ??= extraHours(x); x.hours ||= old.hours; }
    const at = Math.max(Date.now(), v + 1); store.prices = { ...allNumbers(p), v: at }; store.priceLists = { v: at, friends: p.friends, tiers: p.tiers }; loadPrices(); save(); return { ok: true, price: PRICE };
  },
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
  'POST /api/admin/members/delete': async req => { const b = await body(req), m = store.members.find(x => x.id === b.id); if (!m) throw new Bad('not-found', 404); removeMember(m); return { ok: true }; },
  'POST /api/admin/members/password': async req => { const b = await body(req), m = store.members.find(x => x.id === b.id); if (!m) throw new Bad('not-found', 404); const pw = crypto.randomInt(1e7, 1e8).toString(); setPw(m, pw); save(); return { ok: true, password: pw }; },
  'POST /api/admin/logout': req => { const c = cookie(req); saveSessions(l => { delete l[print(c)]; }); return { ok: true }; },
  'POST /api/admin/status': async req => {
    const b = await body(req), r = (b.kind === 'signup' ? store.signups : store.requests).find(x => x.id === b.id); if (!r) throw new Bad('not-found', 404);
    if (b.status !== undefined) { if (!STATUS.includes(b.status)) throw new Bad('invalid:status'); r.status = b.status; }
    if (b.price !== undefined) { const p = int(b.price, 0, 1e9, 'price'); if (p !== r.price) { r.price = p; delete r.auto; } }
    if (b.paid === true) r.paid = { amount: r.price, at: new Date().toISOString() }; else if (b.paid === false) delete r.paid;
    save(); const e = r.event && store.events.find(x => x.id === r.event); if (e) { settle(e, dateOf(r)); tally(e, dateOf(r)); } return { ok: true };
  },
  // ask one customer (kind, id, price) or every photographer of an event date (event, date): new price, or cancel
  'POST /api/admin/ask': async req => {
    const b = await body(req);
    if (b.event) { const e = store.events.find(x => x.id === b.event); if (!e || !datesOf(e).includes(b.date)) throw new Bad('not-found', 404); return { ok: true, asked: settle(e, b.date, true) }; }
    const r = (b.kind === 'signup' ? store.signups : store.requests).find(x => x.id === b.id && x.status !== 'cancelled'); if (!r) throw new Bad('not-found', 404);
    ask(r, int(b.price, 1000, 1e9, 'price'), 'admin'); if (byHand(r) && r.status === 'new') { r.status = 'quoted'; save(); } return { ok: true, asked: 1 };
  },
  // the mailbox that sends the emails and the address that receives the owner's alerts; it is tried before being saved
  'POST /api/admin/mail': async req => {
    const b = await body(req); if (b.off === true) { delete store.mail; mailErr = ''; save(); return { ok: true }; }
    const user = text(b.user, 120, 'user', true), to = text(b.to, 120) || user, pass = b.pass ? String(b.pass).replace(/\s/g, '').slice(0, 100) : user === store.mail?.user ? store.mail.pass : ''; if (!isMail(user) || !isMail(to)) throw new Bad('invalid:mail'); if (!pass) { store.mail = { user, to }; mailErr = ''; save(); return { ok: true, on: false }; } // the address alone: emails stay off until there is a password
    try { await sendMail({ user, pass }, to, 'Saigon Photo Shoot: emails are working', 'You will receive the alerts of the website at this address.\n\n' + link('/admin')); } catch (e) { throw new Bad(e.message === 'password' ? 'mail-password' : 'mail-failed', 422); }
    sync(); store.mail = { user, pass, to }; mailErr = ''; save(); return { ok: true };
  },
  'POST /api/admin/pay-info': async req => { const b = await body(req); store.payInfo = text(b.text, 500); save(); return { ok: true }; },
  'POST /api/admin/events': async req => {
    const b = await body(req), t = text(b.title, 90, 'title', true); if (!['pro', 'friends'].includes(b.kind)) throw new Bad('invalid:kind');
    if (!b.venue) throw new Bad('missing:venue'); if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time || '')) throw new Bad('invalid:time');
    const e = { id: id(), ...(b.weekly ? { weekly: true } : {}), ...(b.addr ? { addr: text(b.addr, 160) } : {}), kind: b.kind, crew: int(b.crew || 1, 1, 20, 'crew'), venue: venue(b.venue), date: day(b.date, 'date'), time: b.time, extra: int(b.extra || 0, 0, PRICE.extraMax, 'extra'), hours: PRICE.hours + +(b.extra || 0), places: int(b.places, 1, 200, 'places'), en: t, vi: text(b.titleVi, 90) || t };
    const first = datesOf(e)[0]; if (first <= vnDay(3)) e.told = [first]; store.events.push(e); return { ok: true, told: tellEvent(e, first) };
  },
  'POST /api/admin/events/crew': async req => { const b = await body(req), e = store.events.find(x => x.id === b.id); if (!e) throw new Bad('not-found', 404); e.crew = int(b.crew, 1, 20, 'crew'); save(); for (const d of datesOf(e)) tally(e, d); return { ok: true }; },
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

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wav': 'audio/wav' };
// Facebook reads these tags without running the page's script.
const SITE_URL = process.env.SITE_URL || `http://localhost:${PORT}`;
function page(req, res, p) {
  sync(); const x = SHOOTS.find(s => s.id === p.split('/')[2]), slot = x ? `shoot-${x.id}-cover` : 'home-main', title = x ? x.en : 'Saigon Photo Shoot';
  const pic = store.swaps[slot]?.src || `/photos/l/${slotOf.get(slot).k}.jpg`;
  const html = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8').replace('content="/photos/l/A41.jpg"', `content="${SITE_URL}${pic}"`).replace('From 250,000 ₫', `From ${money(Math.min(...(PRICE.friends.some(t => t[1]) ? PRICE.friends : PRICE.tiers).map(t => t[1]).filter(Boolean)))}`).replace('og:title" content="Saigon Photo Shoot"', `og:title" content="${title}"`);
  res.writeHead(200, { 'content-type': MIME['.html'], 'cache-control': 'no-cache' }); res.end(req.method === 'HEAD' ? undefined : html);
}
const PAGES = /^\/(venues|events|organise|special|shoots|account|model-shoot|terms|booking\/[\w-]+|shoots\/[\w-]+|people\/[\w-]+|credits)?$/;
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
// the two copies of a deploy look at different moments, so a date is recalled once
const REMIND = +process.env.REMIND_MS || 18e5; setTimeout(() => { remind(); setInterval(remind, REMIND); }, process.env.REMIND_MS ? REMIND : 6e4 + PORT % 10 * 6e4);
