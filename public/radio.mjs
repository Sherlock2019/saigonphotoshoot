// The MamaBoon radio tuner (owner, 23 Dec 2026: « add the mamaboon tuner on this »): play, station, country list, station list, volume.
// Stations come from Radio Browser (open directory, no key); the stream goes from the station straight to the visitor's device,
// never through our server. One element, made once: the header is rebuilt on every page, so the same player is put back
// and the music does not stop.
// Owner, 29 Dec 2026: the radio starts by itself. A browser that forbids sound before a gesture gets it at the first tap, click or key.
// Every visit starts with Cherry Radio, Việt Nam, in all languages; a country or station picked by the visitor holds for that visit.
// Paused by the visitor, it stays paused for this visit; one tab plays at a time; never inside a frame (previews of the admin).
const API = ['https://all.api.radio-browser.info', 'https://de1.api.radio-browser.info', 'https://de2.api.radio-browser.info'];
// official https MP3 streams, used only when the directory cannot be reached, so the radio always plays something
const SECOURS = [['RMC', 'https://audio.bfmtv.com/rmcradio_128.mp3'], ['France Inter', 'https://icecast.radiofrance.fr/franceinter-midfi.mp3'], ['FIP', 'https://icecast.radiofrance.fr/fip-midfi.mp3'], ['franceinfo', 'https://icecast.radiofrance.fr/franceinfo-midfi.mp3']].map(([n, u]) => ({ n, u }));
const PREMIERE = { n: 'Cherry Radio - NHẠC TRỮ TÌNH 24/7', u: 'https://a11.asurahosting.com:6750/radio.mp3' };
const PAYS = [['VN', 'Việt Nam'], ['FR', 'France'], ['GB', 'United Kingdom'], ['US', 'United States'], ['AU', 'Australia'], ['JP', '日本'], ['KR', '대한민국'], ['CN', '中国'], ['TW', '臺灣'], ['TH', 'ประเทศไทย'], ['SG', 'Singapore'], ['DE', 'Deutschland'], ['IT', 'Italia'], ['ES', 'España']];
const T = {
  play: { vi: 'Nghe radio', en: 'Play the radio', fr: 'Écouter la radio', ja: 'ラジオを聴く', ko: '라디오 듣기', zh: '收听电台' },
  pause: { vi: 'Tạm dừng radio', en: 'Pause the radio', fr: 'Mettre la radio en pause', ja: 'ラジオを一時停止', ko: '라디오 일시 정지', zh: '暂停电台' },
  tap: { vi: 'Nhấn ▶ để nghe', en: 'Tap ▶ to listen', fr: 'Touchez ▶ pour écouter', ja: '▶ で再生', ko: '▶ 눌러 듣기', zh: '点 ▶ 收听' },
  conn: { vi: 'Đang kết nối…', en: 'Connecting…', fr: 'Connexion…', ja: '接続中…', ko: '연결 중…', zh: '连接中…' },
  live: { vi: 'Trực tiếp', en: 'Live', fr: 'En direct', ja: 'ライブ', ko: '라이브', zh: '直播' },
  paused: { vi: 'Đã tạm dừng', en: 'Paused', fr: 'En pause', ja: '一時停止中', ko: '일시 정지됨', zh: '已暂停' },
  fail: { vi: 'Đài không phản hồi, hãy chọn đài khác.', en: 'No sound, try another station.', fr: 'Cette radio ne répond pas, choisissez-en une autre.', ja: '応答がありません。別の局を選んでください。', ko: '응답이 없습니다. 다른 방송을 선택하세요.', zh: '电台无响应，请换一个。' },
  loading: { vi: 'Đang tải…', en: 'Loading…', fr: 'Chargement…', ja: '読み込み中…', ko: '불러오는 중…', zh: '加载中…' },
  none: { vi: 'Không có đài', en: 'No station', fr: 'Aucune radio', ja: '放送局がありません', ko: '방송국 없음', zh: '没有电台' },
  country: { vi: 'Quốc gia', en: 'Country', fr: 'Pays', ja: '国', ko: '국가', zh: '国家' },
  station: { vi: 'Đài', en: 'Station', fr: 'Station', ja: '放送局', ko: '방송국', zh: '电台' },
  volume: { vi: 'Âm lượng', en: 'Volume', fr: 'Volume', ja: '音量', ko: '음량', zh: '音量' },
};
const mem = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let el = null, L = 'vi', etat = 'tap';

const tr = k => T[k][L] || T[k].en;
function labels() {
  const q = s => el.querySelector(s), au = q('audio');
  q('.rd-play').setAttribute('aria-label', tr(au.paused ? 'play' : 'pause'));
  q('.rd-pays').setAttribute('aria-label', tr('country')); q('.rd-liste').setAttribute('aria-label', tr('station')); q('.rd-vol').setAttribute('aria-label', tr('volume'));
  q('.rd-etat').textContent = tr(etat); el.setAttribute('aria-label', 'Radio');
}

/** the player, in the page's language; the same element on every call */
export function radio(lang) {
  L = lang; if (el) { labels(); return el; }
  el = document.createElement('div'); el.id = 'radio'; el.className = 'radio'; el.setAttribute('role', 'region');
  el.innerHTML = `<button type="button" class="rd-play">▶</button><span class="rd-nom"><b class="rd-st">Radio</b><small class="rd-etat" role="status"></small></span><select class="rd-pays"></select><select class="rd-liste"><option value=""></option></select><input type="range" class="rd-vol" min="0" max="1" step="0.05" value="0.8"><audio preload="none"></audio>`;
  const q = s => el.querySelector(s), au = q('audio'), bt = q('.rd-play'), nom = q('.rd-st'), sel = q('.rd-liste'), pays = q('.rd-pays'), vol = q('.rd-vol');
  const montrer = k => { etat = k; q('.rd-etat').textContent = tr(k); };
  const p0 = mem.get('radio-pays') || 'VN';
  pays.innerHTML = PAYS.map(([c, n]) => `<option value="${c}"${c === p0 ? ' selected' : ''}>${esc(n)}</option>`).join('');
  let liste = [], courante = null;
  const jouable = s => /^https:\/\//.test(s.url_resolved || '') && !s.hls && (!s.codec || /mp3|aac/i.test(s.codec));
  // each directory server gets 6 s, then the next one (a hanging server must not block the radio)
  const api = async c => { for (const b of API) { const ac = new AbortController(), to = setTimeout(() => ac.abort(), 6000);
    try { const r = await fetch(b + '/json/stations/search?' + new URLSearchParams({ countrycode: c, hidebroken: 'true', order: 'clickcount', reverse: 'true', limit: '60' }), { headers: { accept: 'application/json' }, signal: ac.signal });
      if (r.ok) return (await r.json()).filter(jouable).map(s => ({ n: s.name.trim().slice(0, 60), u: s.url_resolved })).filter(s => s.n); } catch {} finally { clearTimeout(to); } } throw new Error('radio'); };
  const remplir = () => { sel.innerHTML = liste.length ? liste.map((s, i) => `<option value="${i}"${courante && s.u === courante.u ? ' selected' : ''}>${esc(s.n)}</option>`).join('') : `<option value="">${esc(tr('none'))}</option>`; };
  const choisir = s => { courante = s; nom.textContent = s.n; mem.set('radio-st', s.u); };
  const charger = async () => { sel.innerHTML = `<option value="">${esc(tr('loading'))}</option>`; let l;
    const vn = pays.value === 'VN'; try { l = await api(pays.value); } catch { l = SECOURS; }
    // Cherry Radio heads the Việt Nam list, even when the directory is down or no longer lists it; its address there wins if it moved
    if (vn) l = [l.find(s => s.u === PREMIERE.u) || l.find(s => /^cherry radio - /i.test(s.n)) || PREMIERE, ...l];
    const vus = new Set(); liste = [...(courante && !au.paused ? [courante] : []), ...l].filter(s => !vus.has(s.u) && vus.add(s.u));
    if (!courante || au.paused) { const garde = mem.get('radio-st'); choisir(liste.find(s => s.u === garde) || liste[0] || SECOURS[0]); }
    remplir(); };
  const GESTES = ['pointerup', 'click', 'keydown', 'touchend'], visite = { stop: () => { try { return !!sessionStorage.getItem('radio-stop'); } catch { return false; } }, set: on => { try { on ? sessionStorage.setItem('radio-stop', '1') : sessionStorage.removeItem('radio-stop'); } catch {} } };
  let essai = 0, canal = null; try { canal = new BroadcastChannel('sps-radio'); canal.onmessage = () => { desarmer(); if (!au.paused) pause(); }; } catch {}
  const arret = k => { au.pause(); bt.textContent = '▶'; montrer(k); labels(); };
  // reste: how many other stations may be tried when this one does not answer (only when nobody chose it)
  const jouer = (reste = 0) => { if (!courante) return; const moi = ++essai; if (au.src !== courante.u) au.src = courante.u; au.volume = +vol.value; montrer('conn');
    const rate = e => { if (moi !== essai) return; clearTimeout(to); if (e?.name === 'NotAllowedError') { arret('tap'); return armer(); }
      const i = liste.findIndex(s => s.u === courante.u), s = reste > 0 && liste[i + 1]; if (s) { choisir(s); remplir(); return jouer(reste - 1); } essai++; arret('fail'); };
    const to = reste > 0 ? setTimeout(rate, 9000) : 0;
    au.play().then(() => { clearTimeout(to); if (moi !== essai) return; desarmer(); bt.textContent = '⏸'; montrer('live'); labels(); canal?.postMessage('play'); }, rate); };
  const pause = () => { essai++; arret('paused'); };
  const geste = e => { if (e.key === 'Escape' || bt.contains(e.target)) return; if (au.paused) jouer(4); };
  function armer() { for (const g of GESTES) addEventListener(g, geste, true); }
  function desarmer() { for (const g of GESTES) removeEventListener(g, geste, true); }
  const auto = () => { if (self !== top || visite.stop() || !au.paused) return; if (document.hidden) return document.addEventListener('visibilitychange', auto, { once: true }); jouer(4); };
  bt.onclick = () => { desarmer(); const on = au.paused; visite.set(!on); on ? jouer() : pause(); };
  vol.oninput = () => { au.volume = +vol.value; };
  sel.onchange = () => { const s = liste[+sel.value]; if (s) { visite.set(false); choisir(s); jouer(); } };
  pays.onchange = () => { mem.set('radio-pays', pays.value); charger(); };
  au.onerror = () => { if (etat === 'live') arret('fail'); }; // cut while playing; a station that does not start is handled in jouer
  labels(); montrer('tap'); charger().then(auto);
  return el;
}
