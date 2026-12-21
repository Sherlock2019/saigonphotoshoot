// node test.mjs: runs the server on a spare port with throwaway data.
import net from 'node:net';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
const pushes = [], phone = http.createServer((q, r) => { pushes.push(q); r.writeHead(q.url === '/gone' ? 410 : 201); r.end(); }).listen(4496, '127.0.0.1');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sps-')), B = 'http://127.0.0.1:4499';
const srv = spawn(process.execPath, ['server.mjs'], { cwd: import.meta.dirname, env: { ...process.env, MAIL_TEST: '4467', PORT: 4499, HOST: '127.0.0.1', DATA_DIR: dir, ADMIN_PASSWORD: 'test-only', PUSH_TEST: '1' }, stdio: 'inherit' });
let ok = 0, bad = 0; const is = (n, c) => { c ? ok++ : (bad++, console.log('FAIL', n)); };
let ipn = 1; const post = (u, o, h = {}) => fetch(B + u, { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': '10.0.0.' + ipn++, ...h }, body: JSON.stringify(o) });
try {
  for (let i = 0; i < 40; i++) { try { await fetch(B + '/api/health'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  const date = new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10), R = { people: 4, photographers: 1, dresses: 0, date, venue: 'nham', name: 'Lan', contact: '0900' };
  is('4 people = 1,200,000', (await (await post('/api/requests', R)).json()).price === 1200000);
  is('4 people with dresses = 1,600,000', (await (await post('/api/requests', { ...R, dresses: 4 })).json()).price === 1600000);
  const cost = async o => { const r = await post('/api/requests', { ...R, ...o }); return r.ok ? (await r.json()).price : r.status; }, M = { kind: 'model', people: 1 };
  for (const [n, o, p] of [['2 friends', { people: 2 }, 1000000], ['3 friends', { people: 3 }, 1200000], ['6 friends', { people: 6 }, 1800000], ['7 friends', { people: 7 }, 1750000], ['10 friends', { people: 10 }, 2500000], ['1 person is too few', { people: 1 }, 400], ['4 friends, 2 extra hours', { extra: 2 }, 2000000], ['4 photographers, 1 extra hour', { ...M, photographers: 4, extra: 1 }, 1600000], ['too many hours', { extra: 6 }, 400], ['negative hours', { extra: -1 }, 400], ['friends, 2 photographers', { photographers: 2 }, 1500000], ['3 photographers, 1 model', { ...M, photographers: 3 }, 1200000], ['4 photographers, 1 model', { ...M, photographers: 4, nModels: 1 }, 1200000], ['4 photographers, 2 models', { ...M, photographers: 4, nModels: 2 }, 2000000], ['3 photographers, 2 models', { ...M, photographers: 3, nModels: 2 }, 1800000], ['5 photographers, 1 model, 1 dress', { ...M, photographers: 5, dresses: 1 }, 1500000], ['6 photographers', { ...M, photographers: 6 }, 1680000], ['7 who all agree', { ...M, photographers: 7, moreOk: true }, 1820000], ['7 for one model without agreement', { ...M, photographers: 7 }, 400], ['7 for two models', { ...M, photographers: 7, nModels: 2 }, 3220000], ['2 photographers are too few', { ...M, photographers: 2 }, 400]]) { const c = await cost(o); is('price: ' + n, c === p); }
  await (async () => { const f = path.join(dir, 'store.json'), s = JSON.parse(fs.readFileSync(f)); s.requests = s.requests.slice(0, 2); fs.writeFileSync(f, JSON.stringify(s, null, 1)); })(); // keep the counts below simple
  is('price from the browser is ignored', (await (await post('/api/requests', { ...R, price: 1 })).json()).price === 1200000);
  { const J = await (await fetch(B + '/data/venues.json')).json(); is('every venue has a known district and type', J.venues.every(v => v.d?.length && v.d.every(d => J.districts.some(x => x.id === d)) && J.types.some(y => y.id === v.type)));
    is('Vinhomes and boats listed', ['vinhomes', 'princess', 'bennghe'].every(i => J.venues.some(v => v.id === i)));
    const a = await (await post('/api/requests', { ...R, venue: '', other: '12 Đường số 5, Quận 7' })).json(), k = await (await fetch(B + '/api/booking?k=' + a.key)).json(); is('own address kept on the booking', k.other === '12 Đường số 5, Quận 7' && !k.venue, JSON.stringify(k).slice(0, 200)); }
  for (const [n, o] of [['more dresses than people', { dresses: 5 }], ['zero people', { people: 0 }], ['past date', { date: '2020-01-01' }], ['unknown venue', { venue: 'x' }], ['no contact', { contact: ' ' }]]) is(n, (await post('/api/requests', { ...R, ...o })).status === 400);
  const site = await (await fetch(B + '/api/site')).json();
  is('events are public', site.events.length === 4); is('requests are not public', !JSON.stringify(site).includes('Lan'));
  const ev = site.events.find(e => e.places === 8);
  const s = await (await post('/api/signups', { event: ev.id, role: 'model', dress: true, name: 'Mai', contact: 'm@x.vn' })).json(); is('sign-up with dress = 400,000', s.price === 400000 && s.left === 7);
  for (let i = 0; i < 7; i++) await post('/api/signups', { event: ev.id, role: 'friend', name: 'G' + i, contact: '1' });
  is('full event refuses', (await post('/api/signups', { event: ev.id, role: 'friend', name: 'Z', contact: '1' })).status === 409);
  is('admin needs login', (await fetch(B + '/api/admin')).status === 401);
  is('upload needs login', (await fetch(B + '/api/admin/photos?style=aodai', { method: 'POST', body: 'x' })).status === 401);
  is('wrong password', (await post('/api/login', { user: 'admin', password: 'no' })).status === 401);
  is('wrong username', (await post('/api/login', { user: 'x', password: 'test-only' })).status === 401);
  is('password alone is refused', (await post('/api/login', { password: 'test-only' })).status === 401);
  const cookie = (await post('/api/login', { user: 'admin', password: 'test-only' })).headers.get('set-cookie').split(';')[0], H = { cookie };
  const a = await (await fetch(B + '/api/admin', { headers: H })).json(); is('admin sees requests', a.requests.length === 4 && a.requests[0].contact === '0900');
  await post('/api/admin/status', { kind: 'request', id: a.requests[0].id, status: 'quoted', price: 2000000 }, H);
  is('admin changes the price', (await (await fetch(B + '/api/admin', { headers: H })).json()).requests[0].price === 2000000);
  is('event with sign-ups is kept', (await post('/api/admin/events/delete', { id: ev.id }, H)).status === 409);
  is('non-JPEG refused', (await fetch(B + '/api/admin/photos?style=aodai', { method: 'POST', headers: H, body: '<html>'.repeat(40) })).status === 415);
  // weekly event
  const first = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10), add = (o = {}) => post('/api/admin/events', { title: 'Weekly', kind: 'pro', venue: 'nham', addr: '14 Đường số 40', date: first, time: '08:30', places: 1, weekly: true, ...o }, H);
  await add(); const wk = async () => (await (await fetch(B + '/api/site')).json()).events.find(e => e.weekly), w1 = await wk();
  is('weekly event: four dates, 7 days apart', w1.dates.length === 4 && w1.dates.every((d, i) => Date.parse(d.date) - Date.parse(first) === i * 7 * 864e5) && w1.addr === '14 Đường số 40');
  const join = date => post('/api/signups', { event: w1.id, date, role: 'photographer', name: 'W', contact: '1' });
  is('join one week', (await join(first)).status === 200); is('that week is full', (await join(first)).status === 409);
  const w2 = await wk(); is('the next week is offered', w2.date === w1.dates[1].date && w2.left === 1); is('a wrong day is refused', (await join('2099-01-01')).status === 404);
  // models are paid, not charged, and leave the customers' places free
  const asModel = async (name, contact, photos = 5) => { const r = await post('/api/register', { role: 'model', name, contact, password: 'secret1', adult: true, terms: true }), h = { cookie: r.headers.get('set-cookie').split(';')[0] }, pic = fs.readFileSync(path.join(import.meta.dirname, 'public/photos/s/A19.jpg')); for (let i = 0; i < photos; i++) await fetch(B + '/api/me/photo?n=' + i, { method: 'POST', headers: { ...h, 'x-real-ip': '10.1.0.' + ipn++ }, body: pic }); return h; };
  const mSign = (h, o = {}) => post('/api/signups', { event: w1.id, date: first, role: 'model', ...o }, h); is('a model needs an account', (await mSign({}, { name: 'X', contact: '1' })).status === 401);
  const half = await asModel('Half', 'half@x.vn', 4); is('a model needs 5 photos', (await mSign(half)).status === 403); await post('/api/me/delete', {}, half);
  const linh = await asModel('Linh', 'linh@x.vn'), mj = await (await mSign(linh)).json(); is('a model joins free, even when full', mj.ok && mj.price === 0); is('not twice', (await mSign(linh)).status === 409);
  const sal = async () => (await (await fetch(B + '/api/admin', { headers: H })).json()).sales, s1a = (await sal()).find(r => r.event === w1.id && r.date === first); is('sales of an event', s1a.paid === 300000 && s1a.cost === 500000 && s1a.keep === -200000 && s1a.crewJoined === 1);
  await post('/api/admin/events/crew', { id: w1.id, crew: 2 }, H); const wj = await (await post('/api/signups', { event: w1.id, date: w1.dates[2].date, role: 'photographer', name: 'Two', contact: '1' })).json(); is('two models: 500,000 per photographer', wj.price === 500000 && (await sal()).find(r => r.event === w1.id && r.date === w1.dates[2].date).cost === 1000000);
  const rs = (await sal()).filter(r => r.request); is('sales of private requests', rs.length === 4 && rs.every(r => r.kind === 'friends' && r.cost === 300000 && r.keep === r.paid - 300000)); is('sales not public', !(await (await fetch(B + '/api/site')).text()).includes('"sales"'));
  // step-down price, too few photographers, payment day, last-minute places
  const dayIn = n => new Date(Date.now() + 7 * 36e5 + n * 864e5).toISOString().slice(0, 10), all = async () => (await fetch(B + '/api/admin', { headers: H })).json();
  const mk = async (n, o = {}) => { await post('/api/admin/events', { title: 'P' + Math.random(), kind: 'pro', venue: 'nham', date: dayIn(n), time: '23:59', places: 20, ...o }, H); return (await all()).events.at(-1); };
  const book = async (e, o = {}) => (await post('/api/signups', { event: e.id, role: 'photographer', name: 'S', contact: '1', ...o })).json(), bk = async k => (await fetch(B + '/api/booking?k=' + k)).json(), say = (k, answer, price) => post('/api/booking/answer', { k, answer, price });
  const pe = await mk(6, { crew: 2 }), bs = []; for (let i = 0; i < 9; i++) bs.push(await book(pe));
  is('the price steps down as photographers join', bs.map(b => b.price / 1000).join() === '500,500,500,500,480,480,460,460,440'); is('and for everyone', (await bk(bs[0].key)).price === 440000 && (await bk(bs[0].key)).payBy === dayIn(4));
  const sid = async k => (await all()).signups.find(s => s.key === k).id; await post('/api/admin/status', { kind: 'signup', id: await sid(bs[8].key), status: 'cancelled' }, H); is('it follows a cancellation', (await bk(bs[0].key)).price === 460000);
  await post('/api/admin/status', { kind: 'signup', id: await sid(bs[1].key), price: 100000 }, H); await book(pe); is('a price set by hand stays', (await bk(bs[1].key)).price === 100000 && (await bk(bs[0].key)).price === 440000);
  // emails, against a small local mail server
  const inbox = [], smtp = net.createServer(c => { let data = false, m = '', b = ''; c.on('error', () => {}); c.write('220 hi\r\n'); c.on('data', d => { b += d; let i; while ((i = b.indexOf('\r\n')) >= 0) { const l = b.slice(0, i); b = b.slice(i + 2); if (data) { if (l === '.') { data = false; const [h, t] = m.split('\n\n'); inbox.push({ to: h.match(/^To: <(.*)>/m)[1], from: h.match(/^From: (.*)/m)[1], subject: Buffer.from(h.match(/\?B\?(.*)\?=/)[1], 'base64') + '', text: Buffer.from(t, 'base64') + '' }); m = ''; c.write('250 ok\r\n'); } else m += l + '\n'; } else if (l.startsWith('EHLO')) c.write('250-hello\r\n250 AUTH PLAIN\r\n'); else if (l.startsWith('AUTH')) c.write(Buffer.from(l.slice(11), 'base64').toString() === '\0boss@x.vn\0abcdefgh' ? '235 ok\r\n' : '535 no\r\n'); else if (l === 'DATA') { data = true; c.write('354 go\r\n'); } else if (l === 'QUIT') c.end(); else c.write('250 ok\r\n'); } }); }); await new Promise(r => smtp.listen(4467, '127.0.0.1', r));
  const setMail = o => post('/api/admin/mail', { user: 'boss@x.vn', to: 'alerts@x.vn', pass: 'abcd efgh', ...o }, H); is('a wrong mail password is refused', (await (await setMail({ pass: 'no' })).json()).error === 'mail-password' && !(await all()).mail.on); await setMail({ pass: '' }); is('address saved without a password: emails stay off', (await all()).mail.user === 'boss@x.vn' && !(await all()).mail.on); is('mailbox tested and saved', (await setMail({})).ok && inbox.at(-1).to === 'alerts@x.vn' && inbox.at(-1).from === '"Saigon Photo Shoot Admin" <boss@x.vn>'); is('the mail password never leaves the server', !JSON.stringify(await all()).includes('abcdefgh') && (await post('/api/admin/mail', {})).status === 401);
  const cp = await mk(7), cs = [], pause = () => new Promise(r => setTimeout(r, 250)); for (let i = 0; i < 6; i++) cs.push(await book(cp, { name: 'P' + i, contact: `p${i}@x.vn`, lang: i ? 'en' : 'vi' })); is('model in, name from the account', (await post('/api/signups', { event: cp.id, role: 'model' }, linh)).status === 200); await pause(); inbox.length = 0;
  const vote = (k, id, answer) => post('/api/booking/vote', { k, id, answer }), w7 = await book(cp, { name: 'Seven', contact: 'seven@x.vn' }); await pause(); is('6 per model: a seventh waits', w7.waiting && w7.price === 260000 && (await bk(w7.key)).status === 'waiting' && (await bk(w7.key)).of === 7);
  is('all six, the model and the owner get an email', ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'linh', 'alerts'].every(n => inbox.filter(m => m.to === n + '@x.vn').length === 1) && /Seven muốn/.test(inbox.find(m => m.to === 'p0@x.vn').subject) && inbox.find(m => m.to === 'p1@x.vn').text.includes('/booking/' + cs[1].key));
  const v7 = (await bk(cs[0].key)).joiners[0]; is('they see the lower price', v7.name === 'Seven' && v7.then === 260000 && (await bk(cs[0].key)).price === 280000); is('a guest can still join', (await book(cp, { role: 'friend' })).ok === true);
  for (const c of cs) await vote(c.key, v7.id, 'yes'); is('not added before the model agrees', (await bk(w7.key)).status === 'waiting' && (await bk(w7.key)).yes === 6); is('one answer each', (await vote(cs[0].key, v7.id, 'no')).status === 409 && (await vote(w7.key, v7.id, 'yes')).status === 409);
  const lk = (await all()).signups.find(s => s.name === 'Linh').key; await vote(lk, v7.id, 'yes'); await pause(); is('added when everybody agrees, cheaper for all', (await bk(w7.key)).status === 'new' && (await bk(cs[0].key)).price === 260000 && inbox.some(m => m.to === 'seven@x.vn' && /You are in/.test(m.subject)));
  const w8 = await book(cp, { name: 'Eight', contact: 'eight@x.vn' }); await vote(cs[3].key, (await bk(cs[3].key)).joiners[0].id, 'no'); await pause(); is('one no is enough to refuse', (await bk(w8.key)).status === 'cancelled' && (await bk(w8.key)).refused === 'no' && inbox.some(m => m.to === 'eight@x.vn' && /full/.test(m.subject)) && (await bk(cs[0].key)).price === 260000);
  const w9 = await book(cp, { name: 'Nine' }); await post('/api/admin/status', { kind: 'signup', id: await sid(w9.key), status: 'new' }, H); is('the owner can let someone in', (await bk(w9.key)).status === 'new');
  await setMail({ off: true }); smtp.close(); is('emails can be turned off', !(await all()).mail.on);
  const q = await mk(5), qs = []; for (let i = 0; i < 3; i++) qs.push(await book(q)); is('no question before it is time', !(await bk(qs[0].key)).ask);
  const aa = await (await post('/api/admin/ask', { event: q.id, date: q.date }, H)).json(); let b0 = await bk(qs[0].key); is('three are asked 400,000', aa.asked === 3 && b0.ask === 400000 && b0.price === 300000 && b0.few);
  is('the answer must match the price shown', (await say(qs[0].key, 'yes', 1)).status === 409); await say(qs[0].key, 'yes', 400000); is('accepting sets the price', (await bk(qs[0].key)).price === 400000);
  await say(qs[2].key, 'no', 400000); b0 = await bk(qs[0].key); is('one leaves: the others are asked again', b0.ask === 600000 && (await bk(qs[2].key)).status === 'cancelled' && (await bk(qs[1].key)).ask === 600000); is('no answer twice', (await say(qs[2].key, 'yes', 400000)).status === 409);
  await book(q); await book(q); b0 = await bk(qs[0].key); is('enough people again: normal price, no question', b0.price === 300000 && !b0.ask);
  await post('/api/admin/status', { kind: 'signup', id: await sid(qs[0].key), paid: true }, H); b0 = await bk(qs[0].key); is('payment recorded', b0.paid === 300000 && (await sal()).find(r => r.event === q.id).got === 300000);
  await post('/api/admin/pay-info', { text: 'Bank 123' }, H); is('how to pay is on the booking only', (await bk(qs[1].key)).pay === 'Bank 123' && !(await (await fetch(B + '/api/site')).text()).includes('Bank 123'));
  is('wrong booking link', (await fetch(B + '/api/booking?k=nope')).status === 404 && (await fetch(B + '/api/booking')).status === 404); is('asking and pay details need the admin', (await post('/api/admin/ask', {})).status === 401 && (await post('/api/admin/pay-info', {})).status === 401);
  // two days have passed: move an event with four photographers, and one with three, to tomorrow
  const shift = (e, d) => { const f = path.join(dir, 'store.json'), s = JSON.parse(fs.readFileSync(f)), v = s.events.find(x => x.id === e.id); v.date = d; for (const x of s.signups) if (x.event === e.id) x.date = d; fs.writeFileSync(f, JSON.stringify(s)); };
  const l4 = await mk(8), l3 = await mk(9), fr = await mk(10, { kind: 'friends' }), z4 = []; for (let i = 0; i < 4; i++) z4.push(await book(l4)); for (let i = 0; i < 3; i++) await book(l3); await new Promise(r => setTimeout(r, 20)); for (const e of [l4, l3, fr]) { shift(e, dayIn(1)); await new Promise(r => setTimeout(r, 30)); }
  const site9 = async e => (await (await fetch(B + '/api/site')).json()).events.find(x => x.id === e.id); is('last-minute places only with enough people', (await site9(l4)).phase === 'late' && (await site9(l3)).phase === 'closed' && (await site9(fr)).phase === 'closed');
  const lt = await book(l4); is('last minute: 50,000 more, others unchanged', lt.price === 350000 && (await bk(lt.key)).late && (await bk(lt.key)).payBy === dayIn(0) && (await bk(z4[0].key)).price === 300000); is('no late sign-up without enough people', (await book(l3)).error === 'closed');
  { const f = path.join(dir, 'store.json'), s = JSON.parse(fs.readFileSync(f)); s.events.find(x => x.id === l4.id).time = '00:00'; fs.writeFileSync(f, JSON.stringify(s)); await new Promise(r => setTimeout(r, 30)); } is('closed 24 hours before', (await site9(l4)).phase === 'closed' && (await book(l4)).error === 'closed');
  // groups: one booking for several people
  { const g = await mk(9), a = await book(g, { n: 3, dresses: 2 }), st = async () => (await (await fetch(B + '/api/site')).json()).events.find(e => e.id === g.id); is('3 photographers in one booking', a.price === 1100000 && (await st()).ph === 3 && (await st()).left === 17, JSON.stringify(a));
    const c = await book(g, { n: 2 }); is('groups lower the price for all', c.price === 560000 && (await bk(a.key)).price === 1040000 && (await bk(a.key)).n === 3); is('3 guests with 1 dress', (await book(g, { role: 'friend', n: 3, dresses: 1 })).price === 1000000 && (await st()).left === 12);
    is('2 more pass 6 per model: they ask', (await book(g, { n: 2 })).waiting === true); is('no more than 6 in one booking', !(await book(g, { n: 7 })).ok); is('no more dresses than people', !(await book(g, { n: 1, dresses: 2 })).ok); is('no more guests than places', (await book(g, { role: 'friend', n: 13 })).error === 'full');
    is('sales count people', (await sal()).find(r => r.event === g.id).photographers === 5 && (await sal()).find(r => r.event === g.id).payers === 8); await post('/api/me/delete', {}, linh); const f = path.join(dir, 'store.json'), s = JSON.parse(fs.readFileSync(f)); s.events = s.events.filter(e => e.id !== g.id); s.signups = s.signups.filter(x => x.event !== g.id); fs.writeFileSync(f, JSON.stringify(s)); await new Promise(r => setTimeout(r, 30)); }
  { const f = path.join(dir, 'store.json'), s = JSON.parse(fs.readFileSync(f)), mine = new Set([pe, cp, q, l4, l3, fr].map(e => e.id)); s.events = s.events.filter(e => !mine.has(e.id)); s.signups = s.signups.filter(x => !mine.has(x.event)); fs.writeFileSync(f, JSON.stringify(s)); await new Promise(r => setTimeout(r, 30)); }
  const jpg = fs.readFileSync(path.join(import.meta.dirname, 'public/photos/s/A19.jpg'));
  const up = await (await fetch(B + '/api/admin/photos?style=aodai&venue=nham&last=1&caption=Hi', { method: 'POST', headers: H, body: jpg })).json();
  is('uploaded photo is served', (await (await fetch(B + up.photo.src)).arrayBuffer()).byteLength === jpg.length);
  is('photo is on the site', (await (await fetch(B + '/api/site')).json()).photos[0].caption === 'Hi');
  await post('/api/admin/photos/delete', { id: up.photo.id }, H); is('deleted photo is gone', (await fetch(B + up.photo.src)).status === 404);
  for (const p of ['/', '/venues', '/organise', '/account', '/model-shoot', '/terms', '/booking/abc', '/shoots/incense', '/admin']) is(p, (await fetch(B + p)).status === 200);
  for (const p of ['/../server.mjs', '/..%2fserver.mjs', '/%2e%2e/data/store.json', '/uploads/..%2fstore.json', '/nope']) is('blocked ' + p, [403, 404].includes((await fetch(B + p)).status));
  const spot = q => fetch(B + '/api/admin/site-photo?' + q, { method: 'POST', headers: H, body: jpg });
  is('changing a picture needs login', (await fetch(B + '/api/admin/site-photo?slot=home-main&w=1&h=1', { method: 'POST', body: jpg })).status === 401);
  is('unknown spot refused', (await spot('slot=nope&w=500&h=300')).status === 400);
  const s1 = (await (await spot('slot=home-main&w=500&h=300&by=An')).json()).photo, s2 = (await (await spot('slot=home-main&w=500&h=300&by=Binh')).json()).photo;
  const sw = async () => (await (await fetch(B + '/api/site')).json()).swaps;
  is('picture changed', (await sw())['home-main'].src === s2.src && s2.by === 'Binh'); is('replaced file is removed', (await fetch(B + s1.src)).status === 404);
  is('Facebook shows the new picture', (await (await fetch(B + '/')).text()).includes(s2.src));
  await post('/api/admin/site-photo/reset', { slot: 'home-main' }, H); is('original restored', !(await sw())['home-main'] && (await (await fetch(B + '/')).text()).includes('/photos/l/A41.jpg'));
  is('Facebook picture of a shoot', (await (await fetch(B + '/shoots/red-studio')).text()).includes('/photos/l/A42.jpg"'));
  // photos inside the eye
  const eyes = async () => (await (await fetch(B + '/api/site')).json()).eye, e0 = await eyes(), put = o => post('/api/admin/eye', o, H);
  is('eye starts with the portfolio', e0.length === 15 && (await Promise.all(e0.flatMap(x => [x.src, x.small, x.mid]).map(s => fetch(B + s)))).every(r => r.status === 200));
  is('eye needs login', (await post('/api/admin/eye', { reset: true })).status === 401 && (await fetch(B + '/api/admin/eye/photo', { method: 'POST', body: jpg })).status === 401);
  const e1 = (await (await fetch(B + '/api/admin/eye/photo', { method: 'POST', headers: H, body: jpg })).json()).eye; is('new eye photo comes first', e1.length === 16 && e1[0].ref.startsWith('eye-') && (await fetch(B + e1[0].src)).status === 200);
  await put({ list: [{ ref: 'wall-A17', x: .2, y: .3, z: 2 }, { ref: e1[0].ref, x: .5, y: .5, z: 1 }] }); const e2 = await eyes(); is('order and centre saved', e2.length === 2 && e2[0].ref === 'wall-A17' && e2[0].x === .2 && e2[0].z === 2);
  for (const [n, list] of [['empty', []], ['unknown photo', [{ ref: 'wall-nope', x: 0, y: 0, z: 1 }]], ['path trick', [{ ref: 'eye-../store', x: 0, y: 0, z: 1 }]], ['bad number', [{ ref: 'wall-A17', x: 9, y: 0, z: 1 }]], ['twice', [e2[0], e2[0]]]]) is('eye refuses ' + n, (await put({ list })).status === 400);
  await put({ reset: true }); is('eye restored, own photo removed', (await eyes()).length === 15 && (await fetch(B + e1[0].src)).status === 404);
  const ui = async () => (await (await fetch(B + '/api/site')).json()).ui; is('home design is V1', await ui() === 'v1'); await post('/api/admin/ui', { ui: 'v2' }, H); is('admin picks V2', await ui() === 'v2');
  await post('/api/admin/ui', { ui: 'v3' }, H); is('admin picks V3', await ui() === 'v3'); is('unknown design refused', (await post('/api/admin/ui', { ui: 'v9' }, H)).status === 400); is('design needs login', (await post('/api/admin/ui', { ui: 'v1' })).status === 401);
  // members
  const J = r => r.json(), reg = o => post('/api/register', { role: 'model', name: 'Mai', contact: '+84 901 234 567', password: 'secret1', adult: true, terms: true, insta: 'https://www.instagram.com/mai.m/?x=1', ...o }), ck = r => ({ cookie: r.headers.get('set-cookie').split(';')[0] }), get = (u, h = {}) => fetch(B + u, { headers: h });
  const m1 = await reg(), MM = ck(m1), mai = (await J(m1)).me; is('model registers', mai.contact === '0901234567' && mai.insta === 'mai.m' && !JSON.stringify(mai).includes('hash'));
  for (const [n, o, c] of [['same phone', { contact: '0901234567' }, 409], ['short password', { contact: 'a@b.vn', password: '123' }, 400], ['under 18', { contact: 'a@b.vn', adult: false }, 400], ['a model without the terms', { contact: 'a@b.vn', terms: false }, 400], ['wrong role', { contact: 'a@b.vn', role: 'admin' }, 400], ['bad contact', { contact: 'hello' }, 400]]) is('register refuses ' + n, (await reg(o)).status === c);
  const PH = ck(await reg({ role: 'photographer', name: 'An', contact: 'An@Foto.vn', insta: '' }));
  is('member login', (await post('/api/member-login', { contact: 'an@foto.vn', password: 'secret1' })).status === 200); is('member wrong password', (await post('/api/member-login', { contact: 'an@foto.vn', password: 'x' })).status === 401);
  const al = await post('/api/member-login', { contact: 'admin', password: 'test-only' }); is('organiser signs in on the same page', (await J(al)).admin && (await get('/api/admin', ck(al))).status === 200);
  is('a member is not an admin', (await get('/api/admin', MM)).status === 401); is('forged cookie refused', (await get('/api/me', { cookie: MM.cookie.slice(0, -3) + 'AAA' })).status === 401);
  
  const ml = await J(await get('/api/models')); is('visitors see models, no phone', ml.models.length === 1 && ml.models[0].name === 'Mai' && !JSON.stringify(ml).includes('0901234567'));
  is('members not public', !JSON.stringify(await J(await get('/api/site'))).includes('Mai'));
  is('alert address checked', (await post('/api/me/push', { endpoint: 'https://evil.example/x' }, MM)).status === 400 && (await post('/api/me/push', { endpoint: 'http://169.254.169.254/' }, MM)).status === 400);
  await post('/api/me/push', { endpoint: 'http://127.0.0.1:4496/mai' }, MM); await post('/api/me/push', { endpoint: 'http://127.0.0.1:4496/gone' }, PH);
   is('unknown model refused', (await post('/api/requests', { ...R, models: ['zz'] }, PH)).status === 400);
  const rq = await J(await post('/api/requests', { ...R, name: 'An', models: [mai.id] }, PH)), wait = async f => { for (let i = 0; i < 30 && !f(); i++) await new Promise(r => setTimeout(r, 100)); return f(); };
  is('the model gets an alert', await wait(() => pushes.length === 1)); const [, tk, sg, pk] = /vapid t=(.+)\.([\w-]+), k=(.+)/.exec(pushes[0].headers.authorization), raw = Buffer.from(pk, 'base64url');
  is('alert is signed', crypto.verify('sha256', Buffer.from(tk), { key: crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: raw.subarray(1, 33).toString('base64url'), y: raw.subarray(33).toString('base64url') } }), dsaEncoding: 'ieee-p1363' }, Buffer.from(sg, 'base64url')));
  is('alert text', (await J(await get('/api/me/news', MM))).title === 'An would like to shoot with you'); is('invitation in the account', (await J(await get('/api/me', MM))).invites[0]?.id === rq.id);
  is('a visitor invites without an account', (await post('/api/requests', { ...R, name: 'Khach', models: [mai.id] })).status === 200 && (await J(await get('/api/me', MM))).invites.some(x => x.by === 'Khach')); await wait(() => pushes.length === 2); pushes.pop();
  is('dresses for the models', (await J(await post('/api/requests', { ...R, kind: 'model', people: 1, photographers: 3, nModels: 2, dresses: 3, name: 'An' }, PH))).price === 2100000);
  await post('/api/me/answer', { request: rq.id, answer: 'yes' }, MM); is('photographer sees the answer', (await J(await get('/api/me', PH))).requests[1].models[0].answer === 'yes'); is('others cannot answer', (await post('/api/me/answer', { request: rq.id, answer: 'no' }, PH)).status === 404);
  is('dead alert address removed', await wait(() => pushes.length === 2) && !(await new Promise(r => setTimeout(r, 200)), (await J(await get('/api/me', PH))).me.push));
  pushes.length = 0; is('new event tells every member', (await J(await add({ title: 'For all', weekly: false }))).told === 2 && await wait(() => pushes.length === 1) && (await J(await get('/api/me/news', PH))).title === 'New event: For all');
  const adm = await J(await get('/api/admin', H)); is('admin sees members and choices', adm.members.length === 2 && adm.requests[2].models[0].name === 'Mai' && adm.requests[0].kind === 'model' && !JSON.stringify(adm.members).includes('hash'));
  const pic = (await J(await fetch(B + '/api/me/photo', { method: 'POST', headers: MM, body: jpg }))).me.photos[0]; is('member photo', (await fetch(B + pic)).status === 200);
  const ph3 = async n => (await J(await fetch(B + '/api/me/photo?n=' + n, { method: 'POST', headers: MM, body: jpg }))).me?.photos; await ph3(1); await ph3(2); await ph3(3); const p3 = await ph3(4); is('five photos', p3.length === 5 && (await ph3(5)) === undefined && (await J(await get('/api/models', PH))).models[0].photos.length === 5);
  is('photo removed', (await J(await post('/api/me/photo/delete', { n: 1 }, MM))).me.photos.length === 4 && (await fetch(B + p3[1])).status === 404);
  const np = (await J(await post('/api/admin/members/password', { id: mai.id }, H))).password; is('new password ends old sessions', (await get('/api/me', MM)).status === 401); const M2 = ck(await post('/api/member-login', { contact: '0901 234 567', password: np })); is('new password works', (await get('/api/me', M2)).status === 200);
  await post('/api/me/delete', {}, M2); is('member deletes account and photo', (await fetch(B + pic)).status === 404 && (await J(await get('/api/models', PH))).models.length === 0);
  // special events: no fixed price, the organiser sends one
  { const SP = { kind: 'special', occasion: 'wedding', people: 120, date, time: '17:30', other: '5 Lê Lợi', name: 'Thu', contact: 'thu@x.vn', price: 5 }, r = await J(await post('/api/requests', SP)), bk = async () => J(await get('/api/booking?k=' + r.key)), adm = async () => (await J(await get('/api/admin', H))), mine = async () => (await adm()).requests.find(x => x.id === r.id), say = p => post('/api/booking/answer', { k: r.key, answer: 'yes', price: p });
    is('special request without a price', r.ok && r.price === 0 && (await bk()).kind === 'special' && (await bk()).occasion === 'wedding' && (await bk()).time === '17:30' && (await bk()).other === '5 Lê Lợi'); is('3 hours by default', (await bk()).hours === 3); is('not in the sales before a price', !(await adm()).sales.some(x => x.request === r.id));
    for (const [n, o] of [['unknown occasion', { occasion: 'x' }], ['something else without words', { occasion: 'other', note: '' }], ['wrong time', { time: '99:99' }], ['no guests', { people: 0 }]]) is('special refuses ' + n, (await post('/api/requests', { ...SP, ...o })).status === 400);
    await post('/api/admin/ask', { kind: 'request', id: r.id, price: 9000000 }, H); is('price sent', (await bk()).ask === 9000000 && (await mine()).status === 'quoted'); is('only the price shown can be accepted', (await say(1)).status === 409); await say(9000000);
    is('accepted: confirmed, to pay, in the sales', (await bk()).price === 9000000 && (await bk()).status === 'confirmed' && (await adm()).sales.find(x => x.request === r.id).keep === 9000000 && (await adm()).sales.find(x => x.request === r.id).cost === 0); is('special page', (await fetch(B + '/special')).status === 200);
    const f = path.join(dir, 'store.json'), s = JSON.parse(fs.readFileSync(f)); s.requests = s.requests.filter(x => x.id !== r.id); fs.writeFileSync(f, JSON.stringify(s)); await new Promise(r => setTimeout(r, 30)); }
  // extra hours are shared half and half with the people who are paid
  { const mk = async o => J(await post('/api/requests', { ...R, name: 'Extra', ...o })), adm = async () => (await J(await get('/api/admin', H))).sales, a = await mk({ people: 4, extra: 2 }), m = await mk({ kind: 'model', people: 1, photographers: 4, nModels: 2, extra: 1 }), row = async r => (await adm()).find(x => x.request === r.id), ra = await row(a), rm = await row(m);
    is('friends: 800,000 extra, half to the photographer', ra.share === 400000 && ra.cost === 700000 && ra.keep === a.price - 700000); is('models share half of the extra hour', rm.share === 200000 && rm.cost === 1200000);
    const x = await asModel('Extra model', 'extra@x.vn', 1), xid = (await J(await get('/api/me', x))).me.id, q = await mk({ kind: 'model', people: 1, photographers: 4, extra: 1, models: [xid] }); is('the invitation shows 700,000 for 4 hours', (({ fee, hours }) => fee === 700000 && hours === 4)((await J(await get('/api/me', x))).invites[0]));
    await post('/api/me/delete', {}, x); const f = path.join(dir, 'store.json'), s = JSON.parse(fs.readFileSync(f)); s.requests = s.requests.filter(r => ![a.id, m.id, q.id].includes(r.id)); fs.writeFileSync(f, JSON.stringify(s)); await new Promise(r => setTimeout(r, 30)); }
  // a second copy on the same data, as during a deploy
  const two = spawn(process.execPath, ['server.mjs'], { cwd: import.meta.dirname, env: { ...process.env, MAIL_TEST: '4467', PORT: 4498, HOST: '127.0.0.1', DATA_DIR: dir, ADMIN_PASSWORD: 'test-only' } });
  try {
    for (let i = 0; i < 40; i++) { try { await fetch('http://127.0.0.1:4498/api/health'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
    await post('/api/requests', { ...R, name: 'OnFirst' });
    await fetch('http://127.0.0.1:4498/api/requests', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...R, name: 'OnSecond' }) });
    const n = (await (await fetch(B + '/api/admin', { headers: H })).json()).requests.map(r => r.name); is('two copies lose nothing', n.includes('OnFirst') && n.includes('OnSecond') && n.length === 9);
  } finally { two.kill(); }
  // the saved login, as set with set-admin
  const { ADMIN_PASSWORD, ...env } = process.env, own = { ...env, PORT: 4497, HOST: '127.0.0.1', DATA_DIR: dir };
  execFileSync(process.execPath, ['server.mjs', 'set-admin', 'Someone'], { cwd: import.meta.dirname, env: own, input: 'their secret\n' });
  is('login file holds no plain password', !fs.readFileSync(path.join(dir, 'admin.json'), 'utf8').includes('their secret'));
  const three = spawn(process.execPath, ['server.mjs'], { cwd: import.meta.dirname, env: own });
  try {
    for (let i = 0; i < 40; i++) { try { await fetch('http://127.0.0.1:4497/api/health'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
    const log = o => fetch('http://127.0.0.1:4497/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) }).then(r => r.status);
    is('saved login works', await log({ user: 'someone', password: 'their secret' }) === 200); for (const w of ['THEIR SECRET', 'Their secret', ' their secret ']) is('login forgives ' + w, await log({ user: 'Someone', password: w }) === 200); is('saved login refuses others', await log({ user: 'someone', password: 'x' }) === 401 && await log({ user: 'admin', password: 'their secret' }) === 401);
  } finally { three.kill(); }
  // recall three days before, once per date
  const four = spawn(process.execPath, ['server.mjs'], { cwd: import.meta.dirname, env: { ...process.env, MAIL_TEST: '4467', PORT: 4495, HOST: '127.0.0.1', DATA_DIR: dir, ADMIN_PASSWORD: 'x', REMIND_MS: '300', PUSH_TEST: '1' } });
  try { const f = path.join(dir, 'store.json'); await new Promise(r => setTimeout(r, 1200)); { const s = JSON.parse(fs.readFileSync(f)), e = s.events.find(x => !x.sample && x.kind === 'pro'), d = e.weekly ? s.events.find(x => x === e).told?.[0] : e.date, day3 = new Date(Date.now() + 7 * 36e5 + 3 * 864e5).toISOString().slice(0, 10); s.events.push({ id: 'soon', kind: 'pro', venue: 'nham', date: day3, time: '10:00', places: 9, en: 'x', vi: 'x', told: [day3] }); s.signups.push({ id: 'z1', key: 'zkey1', at: new Date().toISOString(), status: 'new', event: 'soon', date: day3, role: 'photographer', name: 'Z', contact: '1', price: 300000, auto: true, crew: 1 }); fs.writeFileSync(f, JSON.stringify(s)); await new Promise(r => setTimeout(r, 800)); is('asked by itself three days before', JSON.parse(fs.readFileSync(f)).signups.find(x => x.id === 'z1').ask?.price === 1200000); } const s1 = JSON.parse(fs.readFileSync(f)), v1 = fs.statSync(f).mtimeMs; await new Promise(r => setTimeout(r, 800)); is('weekly event recalled once', s1.members[0].news.title.startsWith('New event') && s1.events.filter(e => !e.sample && e.told).length > 0 && fs.statSync(f).mtimeMs === v1); } finally { four.kill(); }
  is('data is saved', JSON.parse(fs.readFileSync(path.join(dir, 'store.json'))).requests.length === 9);
  const ph = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'public/data/photos.json')));
  is('every photo has a credit', Object.values(ph).every(p => p.lic && p.page && (p.by || /public|cc0/i.test(p.lic))));
} finally { srv.kill(); phone.close(); fs.rmSync(dir, { recursive: true, force: true }); }
console.log(`${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
