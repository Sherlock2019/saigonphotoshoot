// node test.mjs: runs the server on a spare port with throwaway data.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sps-')), B = 'http://127.0.0.1:4499';
const srv = spawn(process.execPath, ['server.mjs'], { cwd: import.meta.dirname, env: { ...process.env, PORT: 4499, HOST: '127.0.0.1', DATA_DIR: dir, ADMIN_PASSWORD: 'test-only' }, stdio: 'inherit' });
let ok = 0, bad = 0; const is = (n, c) => { c ? ok++ : (bad++, console.log('FAIL', n)); };
let ipn = 1; const post = (u, o, h = {}) => fetch(B + u, { method: 'POST', headers: { 'content-type': 'application/json', 'x-real-ip': '10.0.0.' + ipn++, ...h }, body: JSON.stringify(o) });
try {
  for (let i = 0; i < 40; i++) { try { await fetch(B + '/api/health'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  const date = new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10), R = { people: 4, photographers: 2, dresses: 0, date, venue: 'nham', name: 'Lan', contact: '0900' };
  is('4 people = 1,200,000', (await (await post('/api/requests', R)).json()).price === 1200000);
  is('4 people with dresses = 1,600,000', (await (await post('/api/requests', { ...R, dresses: 4 })).json()).price === 1600000);
  is('price from the browser is ignored', (await (await post('/api/requests', { ...R, price: 1 })).json()).price === 1200000);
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
  const a = await (await fetch(B + '/api/admin', { headers: H })).json(); is('admin sees requests', a.requests.length === 3 && a.requests[0].contact === '0900');
  await post('/api/admin/status', { kind: 'request', id: a.requests[0].id, status: 'quoted', price: 2000000 }, H);
  is('admin changes the price', (await (await fetch(B + '/api/admin', { headers: H })).json()).requests[0].price === 2000000);
  is('event with sign-ups is kept', (await post('/api/admin/events/delete', { id: ev.id }, H)).status === 409);
  is('non-JPEG refused', (await fetch(B + '/api/admin/photos?style=aodai', { method: 'POST', headers: H, body: '<html>'.repeat(40) })).status === 415);
  // weekly event
  const first = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10), add = (o = {}) => post('/api/admin/events', { title: 'Weekly', kind: 'pro', venue: 'nham', addr: '14 Đường số 40', date: first, time: '08:30', places: 1, weekly: true, ...o }, H);
  await add(); const wk = async () => (await (await fetch(B + '/api/site')).json()).events.find(e => e.weekly), w1 = await wk();
  is('weekly event: four dates, 7 days apart', w1.dates.length === 4 && w1.dates.every((d, i) => Date.parse(d.date) - Date.parse(first) === i * 7 * 864e5) && w1.addr === '14 Đường số 40');
  const join = date => post('/api/signups', { event: w1.id, date, role: 'model', name: 'W', contact: '1' });
  is('join one week', (await join(first)).status === 200); is('that week is full', (await join(first)).status === 409);
  const w2 = await wk(); is('the next week is offered', w2.date === w1.dates[1].date && w2.left === 1); is('a wrong day is refused', (await join('2099-01-01')).status === 404);
  const jpg = fs.readFileSync(path.join(import.meta.dirname, 'public/photos/s/A19.jpg'));
  const up = await (await fetch(B + '/api/admin/photos?style=aodai&venue=nham&last=1&caption=Hi', { method: 'POST', headers: H, body: jpg })).json();
  is('uploaded photo is served', (await (await fetch(B + up.photo.src)).arrayBuffer()).byteLength === jpg.length);
  is('photo is on the site', (await (await fetch(B + '/api/site')).json()).photos[0].caption === 'Hi');
  await post('/api/admin/photos/delete', { id: up.photo.id }, H); is('deleted photo is gone', (await fetch(B + up.photo.src)).status === 404);
  for (const p of ['/', '/venues', '/organise', '/shoots/incense', '/admin']) is(p, (await fetch(B + p)).status === 200);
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
  is('eye starts with the portfolio', e0.length === 15 && (await Promise.all(e0.flatMap(x => [x.src, x.small]).map(s => fetch(B + s)))).every(r => r.status === 200));
  is('eye needs login', (await post('/api/admin/eye', { reset: true })).status === 401 && (await fetch(B + '/api/admin/eye/photo', { method: 'POST', body: jpg })).status === 401);
  const e1 = (await (await fetch(B + '/api/admin/eye/photo', { method: 'POST', headers: H, body: jpg })).json()).eye; is('new eye photo comes first', e1.length === 16 && e1[0].ref.startsWith('eye-') && (await fetch(B + e1[0].src)).status === 200);
  await put({ list: [{ ref: 'wall-A17', x: .2, y: .3, z: 2 }, { ref: e1[0].ref, x: .5, y: .5, z: 1 }] }); const e2 = await eyes(); is('order and centre saved', e2.length === 2 && e2[0].ref === 'wall-A17' && e2[0].x === .2 && e2[0].z === 2);
  for (const [n, list] of [['empty', []], ['unknown photo', [{ ref: 'wall-nope', x: 0, y: 0, z: 1 }]], ['path trick', [{ ref: 'eye-../store', x: 0, y: 0, z: 1 }]], ['bad number', [{ ref: 'wall-A17', x: 9, y: 0, z: 1 }]], ['twice', [e2[0], e2[0]]]]) is('eye refuses ' + n, (await put({ list })).status === 400);
  await put({ reset: true }); is('eye restored, own photo removed', (await eyes()).length === 15 && (await fetch(B + e1[0].src)).status === 404);
  const ui = async () => (await (await fetch(B + '/api/site')).json()).ui; is('home design is V1', await ui() === 'v1'); await post('/api/admin/ui', { ui: 'v2' }, H); is('admin picks V2', await ui() === 'v2');
  is('unknown design refused', (await post('/api/admin/ui', { ui: 'v9' }, H)).status === 400); is('design needs login', (await post('/api/admin/ui', { ui: 'v1' })).status === 401);
  // a second copy on the same data, as during a deploy
  const two = spawn(process.execPath, ['server.mjs'], { cwd: import.meta.dirname, env: { ...process.env, PORT: 4498, HOST: '127.0.0.1', DATA_DIR: dir, ADMIN_PASSWORD: 'test-only' } });
  try {
    for (let i = 0; i < 40; i++) { try { await fetch('http://127.0.0.1:4498/api/health'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
    await post('/api/requests', { ...R, name: 'OnFirst' });
    await fetch('http://127.0.0.1:4498/api/requests', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...R, name: 'OnSecond' }) });
    const n = (await (await fetch(B + '/api/admin', { headers: H })).json()).requests.map(r => r.name); is('two copies lose nothing', n.includes('OnFirst') && n.includes('OnSecond') && n.length === 5);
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
  is('data is saved', JSON.parse(fs.readFileSync(path.join(dir, 'store.json'))).requests.length === 5);
  const ph = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'public/data/photos.json')));
  is('every photo has a credit', Object.values(ph).every(p => p.lic && p.page && (p.by || /public|cc0/i.test(p.lic))));
} finally { srv.kill(); fs.rmSync(dir, { recursive: true, force: true }); }
console.log(`${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
