// Every picture spot on the site. Used by the pages, the admin page and the server.
export const PEOPLE = { 'photographer-1': { role: 'photographer', en: 'Your photographer’s name', vi: 'Tên nhiếp ảnh gia', pic: 'A29' }, 'model-1': { role: 'model', en: 'Your model’s name', vi: 'Tên người mẫu', pic: 'A36' } };
export const SHOOTS = [
  { id: 'incense', cover: 'A41', pics: ['A40', 'A26', 'A21', 'A19', 'A22', 'A24', 'A29', 'A20', 'A28'], en: 'Incense and white silk', vi: 'Khói hương và lụa trắng', pen: 'A morning in a Saigon temple. Smoke, brass and one white áo dài.', pvi: 'Một buổi sáng trong ngôi chùa Sài Gòn. Khói, đồng và một tà áo dài trắng.', place: ['A temple in Saigon', 'Một ngôi chùa ở Sài Gòn'] },
  { id: 'red-studio', cover: 'A42', pics: ['A30', 'A34', 'A36', 'A38'], en: 'Red room', vi: 'Căn phòng đỏ', pen: 'Studio portraits with one lamp, one nón lá and one colour.', pvi: 'Chân dung trong studio với một ngọn đèn, một chiếc nón lá và một màu.', place: ['Studio, Saigon', 'Studio, Sài Gòn'] },
  { id: 'garden-morning', cover: 'A73', pics: ['A70', 'A17', 'A4', 'A7'], en: 'A morning with friends', vi: 'Buổi sáng cùng bạn bè', pen: 'What a friends’ shoot can look like: daylight, a garden and pink silk.', pvi: 'Một buổi chụp cùng hội bạn: nắng sớm, khu vườn và lụa hồng.', place: ['Garden', 'Khu vườn'] },
];
export const STYLE = { A41: 'aodai', A40: 'aodai', A30: 'portrait', C11: 'city', A19: 'aodai', S1: 'cafe', A4: 'aodai', A36: 'portrait', V_opera2: 'city', A29: 'aodai', A38: 'portrait', A17: 'aodai', S2: 'cafe', V_street0: 'city', A26: 'aodai', A34: 'portrait', A7: 'aodai', S11: 'cafe', A70: 'portrait', V_opera3: 'city', A20: 'aodai', C14: 'city' };
export const HOME = { 'home-main': { k: 'A41', en: 'Main picture', vi: 'Ảnh chính' }, 'home-pro': { k: 'A34', en: 'Professional shoots', vi: 'Buổi chụp chuyên nghiệp' }, 'home-friends': { k: 'A17', en: 'Friends’ shoots', vi: 'Buổi chụp cùng hội bạn' } };
// Photos inside the eye until the admin changes them: x,y = the point to centre (0 to 1), z = how close.
export const EYE = [['A41', .7, .4, 1.7], ['A17', .48, .42, 1.7], ['A34', .6, .27, 1.15], ['A29', .59, .42, 1.5], ['A4', .54, .47, 1.9], ['A38', .55, .24, 1.3], ['S2', .52, .55, 1.1], ['A30', .5, .27, 1.3], ['A7', .42, .22, 1.4], ['V_opera2', .55, .5, 1.1], ['A70', .39, .32, 1.7], ['A20', .58, .55, 1.6], ['A36', .5, .2, 1.2], ['C14', .5, .7, 1.2], ['A40', .66, .62, 1.9]].map(([k, x, y, z]) => ({ ref: 'wall-' + k, x, y, z }));
export const slots = venues => [
  ...Object.entries(HOME).map(([slot, h]) => ({ slot, group: 'home', k: h.k, en: h.en, vi: h.vi })),
  ...SHOOTS.flatMap(x => [{ slot: `shoot-${x.id}-cover`, group: 'shoots', k: x.cover, en: x.en + ', cover', vi: x.vi + ', ảnh bìa' }, ...x.pics.map((k, i) => ({ slot: `shoot-${x.id}-${i + 1}`, group: 'shoots', k, en: `${x.en}, ${i + 1}`, vi: `${x.vi}, ${i + 1}` }))]),
  ...Object.keys(STYLE).map((k, i) => ({ slot: 'wall-' + k, group: 'portfolio', k, en: `Portfolio ${i + 1}`, vi: `Bộ sưu tập ${i + 1}` })),
  ...Object.entries(PEOPLE).map(([i, p]) => ({ slot: 'person-' + i, group: 'profiles', k: p.pic, en: p.en, vi: p.vi })),
  ...venues.map(v => ({ slot: 'venue-' + v.id, group: 'venues', k: v.photo || '', en: v.name, vi: v.nameVi || v.name })),
];
