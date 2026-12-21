import { PEOPLE, SHOOTS, STYLE, HOME } from '/slots.mjs';
import { eye, paint, start } from '/eye.mjs';
// Saigon Photo Shoot: pages, languages, map, forms.
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const q = new URLSearchParams(location.search);
const mem = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
let L10 = ['en', 'vi'].includes(q.get('lang')) ? q.get('lang') : mem.get('lang') || (/^vi/i.test(navigator.language) ? 'vi' : 'en');

const T = {
  shoots: ['Shoots', 'Bộ ảnh'], events: ['Events', 'Sự kiện'], venues: ['Venues', 'Địa điểm'], organise: ['Organise my shoot', 'Đặt buổi chụp'],
  hero: ['We bring photographers, models and groups of friends together in the most beautiful places in Ho Chi Minh City.', 'Chúng tôi kết nối nhiếp ảnh gia, người mẫu và hội bạn thân tại những nơi đẹp nhất Thành phố Hồ Chí Minh.'],
  next: ['See the next events', 'Xem sự kiện sắp tới'], last: ['My last shoot', 'Buổi chụp gần đây'], lastP: ['Everyone who made the picture is named. Share it and take the credit.', 'Ai góp phần làm nên bức ảnh đều được ghi tên. Hãy chia sẻ để mọi người biết đến bạn.'],
  place: ['Place', 'Địa điểm'], model: ['Model', 'Người mẫu'], photographer: ['Photographer', 'Nhiếp ảnh gia'], sample: ['Sample', 'Minh họa'], demo: ['Demo', 'Demo'], pause: ['Pause the moving pictures', 'Dừng ảnh chuyển động'], play: ['Play the moving pictures', 'Chạy ảnh chuyển động'],
  fb: ['Share on Facebook', 'Chia sẻ Facebook'], copy: ['Copy link', 'Sao chép liên kết'], copied: ['Link copied. Paste it in Instagram or Zalo.', 'Đã sao chép. Dán vào Instagram hoặc Zalo.'], story: ['See the full shoot', 'Xem cả bộ ảnh'],
  pro: ['Professional shoots', 'Buổi chụp chuyên nghiệp'], proP: ['Photographers and models meet around one theme and one venue. Everyone leaves with portfolio pictures.', 'Nhiếp ảnh gia và người mẫu gặp nhau quanh một chủ đề, một địa điểm. Ai cũng có ảnh cho portfolio.'],
  fri: ['Friends’ shoots', 'Buổi chụp cùng hội bạn'], friP: ['You bring your friends. We find the photographers, the place and the dresses.', 'Bạn rủ bạn bè. Chúng tôi lo nhiếp ảnh gia, địa điểm và trang phục.'],
  up: ['Next events', 'Sự kiện sắp tới'], upP: ['{p} per person. Áo dài rental adds {d}.', '{p} mỗi người. Thuê áo dài thêm {d}.'], left: ['{n} places left', 'Còn {n} chỗ'], full: ['Full', 'Hết chỗ'], join: ['Join', 'Tham gia'], none: ['No event is planned yet. Ask us to organise yours.', 'Chưa có sự kiện nào. Hãy để chúng tôi tổ chức cho bạn.'],
  themes: ['Pick a mood', 'Chọn phong cách'], themesP: ['Start from a theme and we suggest the place.', 'Bắt đầu từ chủ đề, chúng tôi gợi ý địa điểm.'],
  port: ['Portfolio', 'Bộ sưu tập'], all: ['All', 'Tất cả'], aodai: ['Áo dài', 'Áo dài'], cafe: ['Café', 'Cà phê'], city: ['City', 'Thành phố'], portrait: ['Portrait', 'Chân dung'],
  vT: ['Where to shoot', 'Chụp ở đâu'], vP: ['Cafés first, then everything else the city offers.', 'Quán cà phê trước, rồi đến mọi góc đẹp của thành phố.'], loc: ['Shooting locations in Ho Chi Minh City', 'Địa điểm chụp tại TP. Hồ Chí Minh'], find: ['Search by name or street', 'Tìm theo tên hoặc đường'], nov: ['No place matches. Try another type or clear the search.', 'Không tìm thấy. Hãy đổi loại hoặc xóa từ khóa.'],
  best: ['Best light', 'Ánh sáng đẹp'], hours: ['Open', 'Mở cửa'], here: ['Shoot here', 'Chụp ở đây'], approx: ['The pin shows the street, not the exact door.', 'Ghim chỉ con đường, chưa phải số nhà chính xác.'], nopin: ['Not on the map yet: we are checking the exact spot.', 'Chưa có trên bản đồ: đang kiểm tra vị trí.'], perm: ['We confirm photo permission and any venue fee with the venue before the shoot.', 'Chúng tôi xác nhận việc xin phép chụp và phí địa điểm trước buổi chụp.'], map: ['Google Maps', 'Google Maps'], weekly: ['Every week', 'Hằng tuần'], which: ['Which date?', 'Ngày nào?'],
  oT: ['Organise my shoot', 'Đặt buổi chụp'], oP: ['Tell us how many you are and where you dream of being photographed. We find the photographers and get back to you to confirm.', 'Cho chúng tôi biết nhóm bạn có bao nhiêu người và muốn chụp ở đâu. Chúng tôi tìm nhiếp ảnh gia và liên hệ để xác nhận.'],
  people: ['How many of you?', 'Nhóm bạn mấy người?'], phs: ['How many photographers?', 'Cần mấy nhiếp ảnh gia?'], dresses: ['Dresses to rent', 'Số áo cần thuê'], dressesH: ['Áo dài or other outfits, {d} each', 'Áo dài hoặc trang phục khác, {d} mỗi bộ'], everyone: ['One for everyone', 'Mỗi người một bộ'], date: ['Preferred date', 'Ngày mong muốn'], where: ['Location', 'Địa điểm'], advise: ['Advise me', 'Tư vấn cho tôi'], other: ['Another place', 'Nơi khác'], otherQ: ['Which place?', 'Nơi nào?'], theme: ['Theme', 'Chủ đề'], open: ['No preference', 'Chưa chọn'], name: ['Your name', 'Tên của bạn'], contact: ['Phone, Zalo or email', 'Điện thoại, Zalo hoặc email'], contactH: ['Used only to answer you.', 'Chỉ dùng để trả lời bạn.'], note: ['Anything else?', 'Ghi chú thêm'],
  total: ['Your total', 'Tổng cộng'], per: ['people', 'người'], dr: ['dresses', 'trang phục'], sumP: ['Nothing to pay now. We confirm the final price first: extra photographers or a venue fee can change it.', 'Chưa cần thanh toán. Chúng tôi xác nhận giá cuối trước: thêm nhiếp ảnh gia hoặc phí địa điểm có thể làm thay đổi giá.'], send: ['Send my request', 'Gửi yêu cầu'], sent: ['Your request is with the organiser', 'Yêu cầu đã gửi đến ban tổ chức'], sentP: ['Estimated total: {t}. We will contact you at {c} to confirm the date, the place and the final price.', 'Tạm tính: {t}. Chúng tôi sẽ liên hệ qua {c} để xác nhận ngày, địa điểm và giá cuối.'], again: ['Back to the home page', 'Về trang chủ'],
  jT: ['Join this event', 'Tham gia sự kiện'], iam: ['I am a', 'Tôi là'], friend: ['Guest who wants photos', 'Khách muốn được chụp'], rent: ['Rent me an áo dài (+{d})', 'Cho tôi thuê áo dài (+{d})'], jsend: ['Join for {t}', 'Tham gia với {t}'], jok: ['You are on the list. The organiser will contact you to confirm.', 'Bạn đã có tên trong danh sách. Ban tổ chức sẽ liên hệ xác nhận.'], pay: ['Nothing to pay now.', 'Chưa cần thanh toán.'],
  net: ['Not sent. Check your connection and try again.', 'Chưa gửi được. Kiểm tra kết nối và thử lại.'], slow: ['Too many tries. Wait an hour and try again.', 'Gửi quá nhiều lần. Hãy thử lại sau một giờ.'], efull: ['This event has just filled up. Choose another one.', 'Sự kiện vừa hết chỗ. Hãy chọn sự kiện khác.'], bad: ['Check the date and the numbers, then send again.', 'Kiểm tra ngày và số lượng rồi gửi lại.'],
  credits: ['Photo credits', 'Nguồn ảnh'], creditsP: ['These free-licence photographs illustrate the site until our own shoots replace them. Pictures are resized; some are cropped on screen.', 'Những ảnh giấy phép tự do này minh họa cho trang web cho đến khi có ảnh của chúng tôi. Ảnh được đổi kích thước, một số bị cắt trên màn hình.'], photo: ['Photo', 'Ảnh'], admin: ['Admin login', 'Quản trị'], install: ['Download app', 'Tải ứng dụng'], ios: ['On iPhone: open this page in Safari, tap Share, then “Add to Home Screen”. On Android: open the browser menu, then “Install app”.', 'Trên iPhone: mở trang bằng Safari, chạm Chia sẻ, rồi “Thêm vào MH chính”. Trên Android: mở menu trình duyệt, chọn “Cài đặt ứng dụng”.'], close: ['Close', 'Đóng'], lost: ['This page does not exist', 'Trang không tồn tại'], profP: ['This sample profile shows what members will get: their credited shoots in one link to share.', 'Hồ sơ minh họa: mỗi thành viên có một liên kết gom các bộ ảnh đã ghi tên mình.'],
};
const t = (k, o = {}) => (T[k]?.[L10 === 'vi' ? 1 : 0] ?? k).replace(/\{(\w)\}/g, (_, x) => o[x]);
const both = o => o[L10] || o.en;
const vnd = n => n.toLocaleString(L10 === 'vi' ? 'vi-VN' : 'en-GB') + ' ₫';

const THEMES = [
  { id: 'aodai', venue: 'dabao', en: 'Áo dài and lanterns', vi: 'Áo dài và đèn lồng', pen: 'Huế courtyards, silk and quiet light.', pvi: 'Sân nhà Huế, lụa và ánh sáng dịu.' },
  { id: 'old', venue: 'finearts', en: 'Old Saigon', vi: 'Sài Gòn xưa', pen: 'Yellow walls, tiled floors and staircases.', pvi: 'Tường vàng, gạch bông và cầu thang.' },
  { id: 'romantic', venue: 'villasong', en: 'Romantic Saigon', vi: 'Sài Gòn lãng mạn', pen: 'French villas by the river.', pvi: 'Biệt thự Pháp bên sông.' },
  { id: 'med', venue: 'dalaland', en: 'Mediterranean escape', vi: 'Địa Trung Hải', pen: 'White arches and summer dresses.', pvi: 'Vòm trắng và váy mùa hè.' },
  { id: 'sunset', venue: 'deck', en: 'Golden sunset', vi: 'Hoàng hôn vàng', pen: 'The river between four and six.', pvi: 'Dòng sông lúc bốn đến sáu giờ chiều.' },
  { id: 'luxury', venue: 'mia', en: 'Luxury Saigon', vi: 'Sài Gòn sang trọng', pen: 'Art Deco rooms and evening gowns.', pvi: 'Phòng Art Deco và đầm dạ hội.' },
  { id: 'garden', venue: 'dumien', en: 'Tropical garden', vi: 'Vườn nhiệt đới', pen: 'Treehouses, waterfalls, a group of friends.', pvi: 'Nhà trên cây, thác nước và hội bạn thân.' },
];
const [VD, PH, SITE] = await Promise.all([fetch('/data/venues.json'), fetch('/data/photos.json'), fetch('/api/site')].map(p => p.then(r => r.json())));
const V = Object.fromEntries(VD.venues.map(v => [v.id, v]));
const vname = v => (L10 === 'vi' && v.nameVi) || v.name;
const P = SITE.price;
const l = k => `/photos/l/${k}.jpg`, s = k => `/photos/s/${k}.jpg`;
// a picture replaced by the admin wins over the original
const W = SITE.swaps || {};
const big = (slot, k) => W[slot]?.src || l(k), small = (slot, k) => W[slot]?.src || s(k);
const ratio = (slot, k) => (W[slot] ? W[slot].w / W[slot].h : PH[k].w / PH[k].h).toFixed(2);
const creditOf = (slot, k) => W[slot] ? (W[slot].by ? `<span class="pc">${t('photo')}: ${esc(W[slot].by)}</span>` : '') : credit(k);
const mapUrl = (v, addr) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${v.name}, ${addr || v.addr.split(' · ')[0].replace(/\(.*?\)/, '').trim()}, Ho Chi Minh City`);
const ICON = { map: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.500 7-11.500a7 7 0 0 0-14 0C5 14.500 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/></svg>', ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.500" y="3.500" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/></svg>' };
const links = (v, addr) => `<span class="lk"><a target="_blank" rel="noopener" href="${esc(mapUrl(v, addr))}" aria-label="${esc(t('map') + ': ' + vname(v))}">${ICON.map}${t('map')}</a>${v.insta ? `<a target="_blank" rel="noopener" href="https://www.instagram.com/${v.insta}/" aria-label="Instagram: ${esc(vname(v))}">${ICON.ig}@${v.insta}</a>` : ''}</span>`;
const credit = k => PH[k] ? `<span class="pc">${t('photo')}: ${esc(PH[k].by || '—')}, ${esc(PH[k].lic)}</span>` : '';
const share = (url, full) => `<div class="sh"><a class="btn" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(location.origin + url)}">${t('fb')}</a><button class="btn ghost" data-copy="${esc(url)}">${t('copy')}</button>${full ? '' : ''}</div>`;
const toast = m => { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3500); };

/* ---------- pages ---------- */
function reel() {
  const mine = SITE.photos.filter(p => p.last).map(p => `<figure><span><img src="${p.src}" alt="${esc(p.caption || t('last'))}"></span><figcaption><h3>${esc(p.caption || t('last'))}</h3><dl>${p.venue && V[p.venue] ? `<div><dt>${t('place')}</dt><dd><a href="/venues?v=${p.venue}">${esc(vname(V[p.venue]))}</a></dd></div>` : ''}${p.photographer ? `<div><dt>${t('photographer')}</dt><dd>${esc(p.photographer)}</dd></div>` : ''}${p.model ? `<div><dt>${t('model')}</dt><dd>${esc(p.model)}</dd></div>` : ''}</dl>${share(p.src)}</figcaption></figure>`);
  const demo = SHOOTS.slice(0, Math.max(0, SHOOTS.length - mine.length)).map( // each real shoot takes the place of a demo
    x => `<figure><a href="/shoots/${x.id}" aria-label="${esc(t('story') + ': ' + both(x))}"><img src="${big(`shoot-${x.id}-cover`, x.cover)}" alt="${esc(both(x))}" loading="lazy"><b class="demo">${t('demo')}</b></a><figcaption><h3>${esc(both(x))}</h3><dl><div><dt>${t('place')}</dt><dd>${esc(x.place[L10 === 'vi' ? 1 : 0])}</dd></div>${Object.entries(PEOPLE).map(([i, p]) => `<div><dt>${t(p.role)}</dt><dd class="blur" aria-hidden="true">${esc(both(p))}</dd></div>`).join('')}</dl>${creditOf(`shoot-${x.id}-cover`, x.cover)}${share('/shoots/' + x.id)}</figcaption></figure>`);
  return `<div class="reel" tabindex="0" aria-label="${t('last')}">${[...mine, ...demo].join('')}</div>`;
}
const ICO = { cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16v14H4zM4 10.500h16M8 3v5m8-5v5M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01"/></svg>', pic: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 4.500h17v15h-17zM4 17l5-5 4 4 3-3 4.500 4M15.500 9h.01"/></svg>', pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12m6-12v12"/></svg>', play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.500v13l10.500-6.500z"/></svg>' };
// home page design: v1 with the big eye, v2 without. The admin chooses; ?ui=v1 or ?ui=v2 previews one.
const UI = ['v1', 'v2'].includes(q.get('ui')) ? q.get('ui') : SITE.ui;
let still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const motionBtn = () => `<button class="mv" data-move aria-label="${t(still ? 'play' : 'pause')}">${ICO[still ? 'play' : 'pause']}</button>`;
const lastHd = () => `<div class="hd"><div><h2>${t('last')}</h2><p>${t('lastP')}</p></div><div class="arrows">${motionBtn()}<button data-go="-1" aria-label="←">←</button><button data-go="1" aria-label="→">→</button></div></div>`;
const evRow = e => { const d = new Date(e.date + 'T12:00'), v = V[e.venue]; return `<div class="ev"><time datetime="${e.date}">${d.getDate()}/${d.getMonth() + 1}<small>${d.toLocaleDateString(L10 === 'vi' ? 'vi-VN' : 'en-GB', { weekday: 'long' })}, ${esc(e.time)}</small></time><div><h3>${esc(both(e))}</h3><p>${t(e.kind === 'friends' ? 'fri' : 'pro')}. <a href="/venues?v=${esc(e.venue)}">${esc(v ? vname(v) : '')}</a> ${e.sample ? `<span class="sample">${t('sample')}</span>` : ''}${e.weekly ? `<span class="wk">${t('weekly')}</span>` : ''}</p>${v ? `<p>${esc(e.addr || v.addr)}</p>${links(v, e.addr)}` : ''}</div><div class="left">${e.left ? t('left', { n: e.left }) : t('full')}</div><button class="btn" data-join="${esc(e.id)}" ${e.left ? '' : 'disabled'} aria-label="${esc(t('join') + ': ' + both(e))}">${t('join')}</button></div>`; };
const evList = n => SITE.events.length ? SITE.events.slice(0, n).map(evRow).join('') : `<p>${t('none')}</p>`;
const upP = () => t('upP', { p: vnd(P.person), d: vnd(P.dress) });
function wall(f = 'all') {
  const items = [...SITE.photos.map(p => ({ src: p.src, big: p.src, st: p.style, alt: p.caption, by: p.photographer })), ...Object.entries(STYLE).map(([k, st]) => ({ src: small('wall-' + k, k), big: big('wall-' + k, k), st, slot: 'wall-' + k, k, alt: t(st) }))];
  const n = x => items.filter(i => x === 'all' || i.st === x).length;
  return `<div class="hd"><h2>${t('port')}</h2><div class="tabs">${['all', 'aodai', 'cafe', 'city', 'portrait'].map(x => `<button data-st="${x}" aria-pressed="${x === f}">${t(x)} <small>${n(x)}</small></button>`).join('')}</div></div><div class="wall">${items.filter(i => f === 'all' || i.st === f).map(i => `<button data-big="${esc(i.big)}" data-k="${i.k || ''}" data-slot="${i.slot || ''}" data-by="${esc(i.by || '')}" aria-label="${esc(i.alt || t('photo'))}"><img src="${esc(i.src)}" alt="" loading="lazy"></button>`).join('')}</div>`;
}
const pages = {
  home: () => ['', `<div class="hero ${UI}"><img src="${big('home-main', HOME['home-main'].k)}" alt="" fetchpriority="high"><div class="in">${UI === 'v2' ? '' : `<div class="big">${eye('h')}${motionBtn()}</div>`}<h1>Saigon<br>Photo Shoot</h1><p>${t('hero')}</p><span class="acts"><a class="btn" href="/organise">${ICO.cal}${t('organise')}</a><a class="btn ghost" href="/events">${ICO.pic}${t('next')}</a></span></div></div>
<section class="b last">${lastHd()}${reel()}</section>
<section class="b"><div class="hd"><h2>${t('up')}</h2><p>${upP()}</p></div>${evList(3)}</section>
<div class="two"><article><img src="${big('home-pro', HOME['home-pro'].k)}" alt="" loading="lazy"><div><h2>${t('pro')}</h2><p>${t('proP')}</p><a class="btn ghost" href="/events">${t('next')}</a></div></article><article><img src="${big('home-friends', HOME['home-friends'].k)}" alt="" loading="lazy"><div><h2>${t('fri')}</h2><p>${t('friP')}</p><a class="btn" href="/organise">${t('organise')}</a></div></article></div>
<section class="b"><div class="hd"><h2>${t('themes')}</h2><p>${t('themesP')}</p></div><div class="themes">${THEMES.map(x => `<a href="/organise?theme=${x.id}"><h3>${both(x)}</h3><p>${x['p' + L10]} ${esc(vname(V[x.venue]))}.</p></a>`).join('')}</div></section>
<section class="b" id="port">${wall()}</section>`],
  events: () => [t('events'), `<section class="b"><div class="hd"><h2>${t('up')}</h2><p>${upP()}</p></div>${evList(99)}<p style="margin-top:36px"><a class="btn" href="/organise">${t('organise')}</a></p></section>`],
  shoots: () => [t('shoots'), `<section class="b last">${lastHd()}${reel()}</section><section class="b" id="port">${wall()}</section>`],
  story: id => { const x = SHOOTS.find(y => y.id === id); if (!x) return pages.lost(); return [both(x), `<article class="story"><img class="cover" src="${big(`shoot-${x.id}-cover`, x.cover)}" alt=""><div class="in"><h1 style="font-size:clamp(40px,7vw,96px)">${esc(both(x))}</h1><p>${esc(x['p' + L10])} ${esc(x.place[L10 === 'vi' ? 1 : 0])}. <span class="sample">${t('sample')}</span></p><div class="people">${Object.entries(PEOPLE).map(([i, p]) => `<a href="/people/${i}"><span>${t(p.role)}</span>${esc(both(p))}</a>`).join('')}</div></div><div class="pics">${x.pics.map((k, i) => `<div style="--r:${ratio(`shoot-${x.id}-${i + 1}`, k)}"><img src="${big(`shoot-${x.id}-${i + 1}`, k)}" alt="" loading="lazy"></div>`).join('')}</div><div class="in">${creditOf(`shoot-${x.id}-cover`, x.cover)} <a class="pc" href="/credits">${t('credits')}</a><div class="acts" style="margin-top:20px">${share('/shoots/' + x.id)}</div></div></article>`]; },
  person: id => { const p = PEOPLE[id]; if (!p) return pages.lost(); return [both(p), `<section class="b"><div class="org"><div><h1 style="font-size:clamp(38px,6vw,76px)">${esc(both(p))}</h1><p style="margin:16px 0">${t(p.role)}. <span class="sample">${t('sample')}</span></p><p>${t('profP')}</p><h2 style="margin:44px 0 16px;font-size:36px">${t('shoots')}</h2><div class="themes">${SHOOTS.map(x => `<a href="/shoots/${x.id}"><img src="${small(`shoot-${x.id}-cover`, x.cover)}" alt="" style="height:190px;width:100%;object-fit:cover;margin-bottom:12px"><h3>${esc(both(x))}</h3></a>`).join('')}</div></div><img src="${big('person-' + id, p.pic)}" alt=""></div></section>`]; },
  venues: () => [t('venues'), `<section class="b"><div class="hd"><h2>${t('vT')}</h2><p>${t('vP')}</p></div><div class="vbar"><label>${t('loc')}<select id="vt"><option value="">${t('all')} (${VD.venues.length})</option>${VD.types.map(y => `<option value="${y.id}">${both(y)} (${VD.venues.filter(v => v.type === y.id).length})</option>`).join('')}</select></label><label>${t('find')}<input id="vq" type="search"></label></div><div class="vgrid"><div id="map"></div><div class="vlist" id="vl"></div></div></section>`],
  organise: () => { const th = THEMES.find(x => x.id === q2('theme')), pv = q2('venue') || th?.venue || ''; const min = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10); return [t('oT'), `<section class="b" id="orgs"><div class="hd"><h2>${t('oT')}</h2><p>${t('oP')}</p></div><div class="org"><form id="of"><label>${t('people')}<input name="people" type="number" inputmode="numeric" min="1" max="60" value="4" required></label><label>${t('phs')}<input name="photographers" type="number" inputmode="numeric" min="1" max="20" value="1" required></label><label>${t('dresses')} <small>${t('dressesH', { d: vnd(P.dress) })}</small><input name="dresses" type="number" inputmode="numeric" min="0" max="60" value="0" required></label><label class="ck"><input type="checkbox" id="evy">${t('everyone')}</label><label class="w">${t('where')}<select name="venue"><option value="">${t('advise')}</option>${VD.types.map(y => `<optgroup label="${both(y)}">${VD.venues.filter(v => v.type === y.id).map(v => `<option value="${v.id}" ${v.id === pv ? 'selected' : ''}>${esc(vname(v))}</option>`).join('')}</optgroup>`).join('')}<option value="other">${t('other')}</option></select></label><label class="w" id="oth" hidden>${t('otherQ')}<input name="other" maxlength="200"></label><label>${t('date')}<input name="date" type="date" min="${min}" required></label><label>${t('theme')}<select name="theme"><option value="">${t('open')}</option>${THEMES.map(x => `<option value="${x.id}" ${x === th ? 'selected' : ''}>${both(x)}</option>`).join('')}</select></label><label>${t('name')}<input name="name" autocomplete="name" maxlength="80" required></label><label>${t('contact')} <small>${t('contactH')}</small><input name="contact" maxlength="120" required></label><label class="w">${t('note')}<textarea name="note" rows="3" maxlength="1000"></textarea></label><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><div class="w"><p class="err" role="alert"></p><button class="btn">${t('send')}</button></div></form><aside class="sum" aria-live="polite" id="sum"></aside></div></section>`]; },
  credits: () => [t('credits'), `<section class="b"><div class="hd"><h2>${t('credits')}</h2><p>${t('creditsP')}</p></div><div class="cred">${Object.entries(PH).map(([k, p]) => `<div><img src="${s(k)}" alt="" loading="lazy"><p><a href="${esc(p.page)}" target="_blank" rel="noopener">${esc(p.t)}</a><br>${esc(p.by || '—')}, ${p.licUrl ? `<a href="${esc(p.licUrl)}" target="_blank" rel="noopener license">${esc(p.lic)}</a>` : esc(p.lic)}</p></div>`).join('')}</div><p style="margin-top:30px">Nhâm: <a href="https://www.instagram.com/nham.coffee/" target="_blank" rel="noopener">@nham.coffee</a>. © OpenStreetMap contributors.</p></section>`],
  lost: () => [t('lost'), `<section class="b"><h2>${t('lost')}</h2><p style="margin-top:20px"><a class="btn" href="/">${t('again')}</a></p></section>`],
};
const q2 = k => new URLSearchParams(location.search).get(k);

/* ---------- router ---------- */
let map, pins = {};
function render(keep) {
  const [, a = '', b] = location.pathname.split('/');
  const [title, html] = a === '' ? pages.home() : a === 'shoots' && b ? pages.story(b) : a === 'people' ? pages.person(b) : (pages[a] && a !== 'home' && a !== 'story' && a !== 'person' ? pages[a]() : pages.lost());
  document.documentElement.lang = L10; document.title = (title ? title + ' | ' : '') + 'Saigon Photo Shoot';
  if (map) { map.remove(); map = null; }
  $('#top').innerHTML = `<a class="logo" href="/">${eye('t')}<span>Saigon Photo Shoot</span></a><div class="tools">${matchMedia('(display-mode:standalone)').matches || navigator.standalone ? '' : `<button data-install aria-label="${t('install')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 20h16"/></svg><span>${t('install')}</span></button>`}<a href="/admin" aria-label="${t('admin')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21c0-4.5 3.500-7 8-7s8 2.500 8 7M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8"/></svg><span>${t('admin')}</span></a></div><nav aria-label="Menu">${['shoots', 'events', 'venues', 'organise'].map(x => `<a href="/${x}" ${a === x ? 'aria-current="page"' : ''}>${t(x)}</a>`).join('')}</nav><div class="lang"><button data-lang="vi" aria-pressed="${L10 === 'vi'}" aria-label="Tiếng Việt">VI</button><button data-lang="en" aria-pressed="${L10 === 'en'}" aria-label="English">EN</button></div>`;
  $('#main').innerHTML = html; paint();
  $('#foot').innerHTML = `<b>Saigon Photo Shoot</b><button data-install>${t('install')}</button><a href="/credits">${t('credits')}</a><a href="/admin">${t('admin')}</a>`;
  if (a === 'venues') venuesInit(); if (a === 'organise') orgInit();
  if (!keep) scrollTo({ top: 0, behavior: 'instant' });
}
function go(u) { history.pushState(0, '', u); render(); $('#main').focus({ preventScroll: true }); }
addEventListener('popstate', () => { $('#dlg').close(); render(); });

function modal(html, cls = '') { const d = $('#dlg'); d.className = cls; d.innerHTML = `<button class="x" data-x aria-label="${t('close')}">✕</button>${html}`; if (!d.open) d.showModal(); d.scrollTop = 0; }
function venuesInit() {
  map = L.map('map', { scrollWheelZoom: false }).setView([10.79, 106.71], 12);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
  const layer = L.layerGroup().addTo(map);
  const plain = x => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const draw = () => {
    const ty = $('#vt').value, w = plain($('#vq').value.trim());
    const list = VD.venues.filter(v => (!ty || v.type === ty) && (!w || plain([v.name, v.nameVi, v.addr].join(' ')).includes(w)));
    layer.clearLayers(); const pts = [];
    for (const v of list) for (const p of [v, ...(v.more || [])]) if (p.lat) { pts.push([p.lat, p.lon]); L.marker([p.lat, p.lon], { title: vname(v), alt: vname(v), icon: L.divIcon({ className: 'pin', iconSize: [24, 24] }) }).on('click', () => openV(v.id)).addTo(layer); }
    if (!ty && !w) map.setView([10.79, 106.708], 13); else if (pts.length) map.fitBounds(pts, { padding: [36, 36], maxZoom: 15 });
    $('#vl').innerHTML = list.length ? list.map(v => `<div class="v" data-v="${v.id}">${W['venue-' + v.id] || SITE.photos.some(p => p.venue === v.id) ? `<img src="${W['venue-' + v.id]?.src || SITE.photos.find(p => p.venue === v.id).src}" alt="" loading="lazy">` : v.gallery ? `<img src="/photos/${v.id}/${v.id}-3.jpg" alt="" loading="lazy">` : v.photo ? `<img src="${s(v.photo)}" alt="" loading="lazy">` : `<span class="tile" aria-hidden="true">${esc(vname(v).replace(/^(Chùa|Cà phê|Café|The|Hotel|Công viên|Khu du lịch|Bảo tàng|Nhà thờ|Sân golf) /i, '')[0].toUpperCase())}</span>`}<div><h3><button>${esc(vname(v))}</button></h3><p>${esc(both(v))}</p><p class="ad">${esc(v.addr)}</p>${links(v)}</div></div>`).join('') : `<p>${t('nov')}</p>`;
  };
  $('#vt').onchange = draw; $('#vq').oninput = draw; if (VD.types.some(y => y.id === q2('type'))) $('#vt').value = q2('type'); draw();
  if (V[q2('v')]) openV(q2('v'));
}
function openV(id) {
  const v = V[id], up = SITE.photos.filter(p => p.venue === id);
  const w = W['venue-' + id], pics = [...(w ? [w.src] : []), ...up.map(p => p.src), ...(v.photo && !w ? [l(v.photo)] : []), ...Array.from({ length: v.gallery || 0 }, (_, i) => `/photos/${id}/${id}-${i + 1}.jpg`)];
  modal(`<div class="bd"><h2 style="font-size:38px">${esc(vname(v))}</h2><p>${esc(both(v))}</p><p>${esc(v.addr)}</p>${v.time ? `<p><b>${t('best')}:</b> ${v.time}</p>` : ''}${v.hours ? `<p><b>${t('hours')}:</b> ${v.hours}</p>` : ''}${pics.length ? `<div class="vthumbs">${pics.map(p => `<img src="${esc(p)}" alt="${esc(vname(v))}" loading="lazy">`).join('')}</div>` : ''}${v.photo || w ? creditOf('venue-' + id, v.photo) : ''}${v.addr.includes(' · ') ? v.addr.split(' · ').map(a => `<p>${esc(a)} ${links({ ...v, insta: '' }, a)}</p>`).join('') + (v.insta ? `<p>${links(v).replace(/<a[^>]*google[\s\S]*?<\/a>/, '')}</p>` : '') : links(v)}<p class="hint">${v.lat ? (v.approx ? t('approx') + ' ' : '') : t('nopin') + ' '}${t('perm')}</p><div class="acts" style="margin-top:20px"><a class="btn" href="/organise?venue=${id}">${t('here')}</a></div></div>`);
}
async function post(u, o) {
  let r; try { r = await fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) }); } catch { throw new Error(t('net')); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(t(r.status === 429 ? 'slow' : j.error === 'full' ? 'efull' : r.status < 500 ? 'bad' : 'net')); return j;
}
function orgInit() {
  const f = $('#of'), n = k => Math.max(0, Math.trunc(+f.elements[k].value) || 0);
  const upd = () => { const p = n('people'); if ($('#evy').checked) f.elements.dresses.value = p; f.elements.dresses.max = p || 1; const d = Math.min(n('dresses'), p); $('#oth').hidden = f.elements.venue.value !== 'other'; $('#sum').innerHTML = `<h3>${t('total')}</h3><div class="tot">${vnd(p * P.person + d * P.dress)}</div><dl><dt>${p} ${t('per')} × ${vnd(P.person)}</dt><dd>${vnd(p * P.person)}</dd>${d ? `<dt>${d} ${t('dr')} × ${vnd(P.dress)}</dt><dd>${vnd(d * P.dress)}</dd>` : ''}</dl><p>${t('sumP')}</p>`; };
  f.oninput = e => { if (e.target.name === 'dresses') $('#evy').checked = false; upd(); }; upd();
  f.onsubmit = async e => {
    e.preventDefault(); const o = Object.fromEntries(new FormData(f)), b = $('button.btn', f); if (o.venue === 'other') o.venue = ''; else o.other = '';
    b.disabled = true; $('.err', f).textContent = '';
    try { const r = await post('/api/requests', { ...o, people: +o.people, photographers: +o.photographers, dresses: +o.dresses, lang: L10 }); $('#orgs').innerHTML = `<div class="done"><h2>${t('sent')}</h2><p>${esc(t('sentP', { t: vnd(r.price || 0), c: o.contact }))}</p><p style="margin-top:24px"><a class="btn" href="/">${t('again')}</a></p></div>`; scrollTo({ top: 0, behavior: 'instant' }); }
    catch (x) { $('.err', f).textContent = x.message; b.disabled = false; }
  };
}
function joinDlg(id) {
  const e = SITE.events.find(x => x.id === id);
  modal(`<div class="bd"><h2 style="font-size:36px">${t('jT')}</h2><p>${esc(both(e))}. ${esc(vname(V[e.venue]))}, ${esc(e.addr || V[e.venue].addr)}, ${e.weekly ? '' : e.date.split('-').reverse().join('/') + ', '}${esc(e.time)}.</p><form id="jf" style="display:grid;gap:18px;margin-top:20px">${e.weekly ? `<label>${t('which')}<select name="date">${e.dates.map(d => `<option value="${d.date}" ${d.left ? '' : 'disabled'} ${d.date === e.date ? 'selected' : ''}>${new Date(d.date + 'T12:00').toLocaleDateString(L10 === 'vi' ? 'vi-VN' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}, ${d.left ? t('left', { n: d.left }) : t('full')}</option>`).join('')}</select></label>` : ''}<label>${t('iam')}<select name="role"><option value="photographer">${t('photographer')}</option><option value="model">${t('model')}</option><option value="friend">${t('friend')}</option></select></label><label class="ck"><input type="checkbox" name="dress">${t('rent', { d: vnd(P.dress) })}</label><label>${t('name')}<input name="name" autocomplete="name" maxlength="80" required></label><label>${t('contact')} <small>${t('contactH')}</small><input name="contact" maxlength="120" required></label><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><p class="err" role="alert"></p><button class="btn"></button><p class="hint">${t('pay')}</p></form></div>`);
  const f = $('#jf'), b = $('button', f), up = () => b.textContent = t('jsend', { t: vnd(P.person + (f.elements.dress.checked ? P.dress : 0)) }); up(); f.onchange = up;
  f.onsubmit = async ev => { ev.preventDefault(); b.disabled = true; try { const r = await post('/api/signups', { event: id, date: f.elements.date?.value, role: f.elements.role.value, dress: f.elements.dress.checked, name: f.elements.name.value, contact: f.elements.contact.value, website: f.elements.website.value }); if (r.left !== undefined) { const d = e.dates.find(x => x.date === r.date); d.left = r.left; if (e.date === r.date) e.left = r.left; } $('#dlg').close(); render(true); toast(t('jok')); } catch (x) { $('.err', f).textContent = x.message; b.disabled = false; } };
}
// "My last shoot" moves on by itself, and waits while someone is reading or touching it
let touched = 0; addEventListener('touchstart', e => { if (e.target.closest?.('.reel')) touched = Date.now(); }, { passive: true });
function slideReel(r, d) {
  const step = r.firstElementChild.offsetWidth + 18, end = r.scrollLeft + r.clientWidth >= r.scrollWidth - 12, behavior = matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
  r.scrollTo({ left: d > 0 && end ? 0 : d < 0 && r.scrollLeft < 12 ? r.scrollWidth : r.scrollLeft + d * step, behavior });
}
setInterval(() => {
  const r = $('.reel'); if (!r || still || document.hidden || $('#dlg').open || Date.now() - touched < 9000) return;
  const y = r.getBoundingClientRect(); if (y.bottom < 80 || y.top > innerHeight || r.contains(document.activeElement) || (matchMedia('(hover:hover)').matches && r.matches(':hover'))) return;
  slideReel(r, 1);
}, 4500);
let inst; addEventListener('beforeinstallprompt', e => { inst = e; });

document.addEventListener('click', async e => {
  const c = x => e.target.closest(x); let x;
  if (e.target.id === 'dlg' || c('[data-x]')) return $('#dlg').close();
  if ((x = c('[data-lang]'))) { L10 = x.dataset.lang; mem.set('lang', L10); const f = $('#of'), keep = f && Object.fromEntries(new FormData(f)); render(true); if (keep) { for (const k in keep) if ($('#of').elements[k]) $('#of').elements[k].value = keep[k]; $('#of').dispatchEvent(new Event('input')); } return $(`[data-lang=${L10}]`).focus(); }
  if ((x = c('[data-copy]'))) { const u = location.origin + x.dataset.copy; try { await navigator.clipboard.writeText(u); toast(t('copied')); } catch { prompt(t('copy'), u); } return; }
  if ((x = c('[data-go]'))) { const r = $('.reel'); touched = Date.now(); return slideReel(r, +x.dataset.go); }
  if (c('[data-move]')) { still = !still; const h = document.activeElement?.closest('.big') ? '.big .mv' : '.arrows .mv'; document.querySelectorAll('[data-move]').forEach(b => b.outerHTML = motionBtn()); return $(h)?.focus({ preventScroll: true }); }
  if ((x = c('[data-st]'))) { $('#port').innerHTML = wall(x.dataset.st); return $(`[data-st=${x.dataset.st}]`).focus(); }
  if ((x = c('[data-big]'))) return modal(`<img src="${esc(x.dataset.big)}" alt=""><div class="bd">${x.dataset.k ? creditOf(x.dataset.slot, x.dataset.k) : `<span class="pc">${esc(x.dataset.by)}</span>`}</div>`, 'pic');
  if (c('a[target=_blank]')) return;
  if ((x = c('[data-v]'))) return openV(x.dataset.v);
  if ((x = c('[data-join]'))) return joinDlg(x.dataset.join);
  if (c('[data-install]')) { if (inst) { inst.prompt(); inst = null; } else modal(`<div class="bd"><h2 style="font-size:34px">${t('install')}</h2><p>${t('ios')}</p></div>`); return; }
  if ((x = c('a[href^="/"]')) && !x.target && !e.ctrlKey && !e.metaKey && !e.shiftKey && x.getAttribute('href') !== '/admin') { e.preventDefault(); $('#dlg').close(); go(x.getAttribute('href')); }
});
render();
start(SITE.eye || [], () => !still);
