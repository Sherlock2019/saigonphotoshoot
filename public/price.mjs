// Prices in VND. The server decides with these rules; the forms use the same file to show the total at once.
// These are the first prices. The organiser changes them in the admin (Pricing); setPrices() then puts the saved ones in PRICE.
export const PRICE = {
  person: 300000, // one place at a public friends' event
  friends: [[7, 250000, 350000, 450000], [4, 300000, 400000, 500000], [3, 400000, 500000, 600000], [2, 500000, 600000, 700000]], // friendly shooting: from N people, each pays with 1, 2 or 3 photographers
  friendsMin: 2,
  extraPhotographer: 100000, // friends' shoot, each photographer after the third, per person
  dress: 100000,
  hours: 3, // a shoot lasts this long; included in the price
  extraHour: 100000, // each further hour, per paying customer, on every kind of event (a special event gets its price from the organiser)
  extraMax: 5,
  extraShare: .5, // of the extra-hour money: to the paid photographers (friends' shoot) or models (model shoot); the rest is the organiser's
  tiers: [[9, 240000, 440000, 640000], [7, 260000, 460000, 660000], [5, 280000, 480000, 680000], [4, 300000, 500000, 700000], [3, 400000, 600000, 800000], [2, 600000, 900000, 1200000], [1, 1200000, 1400000, 1600000]], // model shoot: from N photographers, each pays with 1, 2 or 3 models. A line below proMin is a special combo for exactly that number
  proFull: 4, // a public pro event has enough people from this many photographers
  proMin: 3,
  perModel: 6, // photographers per model; one more only when every photographer and model agrees
  late: 50000, // added when someone joins an event after the payment day
  extraModel: 200000, // each model after the third, per photographer
  modelFee: 500000, // paid to each model on a pro shoot, at least
  modelPhotos: 5, // a model's profile needs this many photos before joining an event
  photographerFee: 300000, // paid to each photographer on a friends' shoot
};
export const FIRST = structuredClone(PRICE);
// what the organiser can change: [name, lowest, highest, step]
export const EDITABLE = [['person', 1000, 1e8, 1000], ['extraPhotographer', 0, 1e8, 1000], ['dress', 0, 1e8, 1000], ['extraHour', 0, 1e8, 1000], ['extraModel', 0, 1e8, 1000], ['late', 0, 1e8, 1000], ['modelFee', 0, 1e8, 1000], ['photographerFee', 0, 1e8, 1000], ['hours', 1, 12, 1], ['extraShare', 0, 1, .01]];
export const LISTS = [['friends', FIRST.friendsMin, 60, FIRST.friendsMin], ['tiers', 1, 20, FIRST.proMin]]; // name, lowest and highest number of a line, the line that must stay
// a line [number, price] without its prices for 2 and 3 photographers (or models) gets them from the extra amount
const full = p => { for (const [k, x] of [['friends', p.extraPhotographer], ['tiers', p.extraModel]]) p[k] = p[k].map(([n, one, two = one + x, three = two + x]) => [n, one, two, three]); return p; };
const cell = (row, n, x) => (row[Math.min(3, n)] ?? row[1] + x * (Math.min(3, n) - 1)) + Math.max(0, n - 3) * x;
export const setPrices = saved => full(Object.assign(PRICE, structuredClone(FIRST), { v: 0 }, structuredClone(saved || {})));
// the saved form of a price list, or an Error naming the wrong field
export function checkPrices(o) {
  const out = {}, bad = k => { throw new Error(k); }, num = (v, min, max, step, k) => typeof v === 'number' && v >= min && v <= max && Math.abs(v / step - Math.round(v / step)) < 1e-6 ? v : bad(k);
  for (const [k, min, max, step] of EDITABLE) out[k] = num(o?.[k], min, max, step, k);
  for (const [k, min, max, must] of LISTS) {
    if (!Array.isArray(o[k]) || !o[k].length || o[k].length > 12) bad(k);
    out[k] = o[k].map((t, i) => Array.isArray(t) && [2, 4].includes(t.length) ? t.map((x, j) => j ? num(x, 1000, 1e8, 1000, `${k}.${i}.${j}`) : num(x, min, max, 1, `${k}.${i}.0`)) : bad(`${k}.${i}.0`));
    out[k].forEach((t, i) => { if (out[k].findIndex(x => x[0] === t[0]) !== i) bad(`${k}.${i}.0`); });
    out[k].sort((a, b) => b[0] - a[0]); if (!out[k].some(t => t[0] === must)) bad(k + '.0.0');
  }
  return full(out);
}
// A booking made before a price change keeps the prices it was made with (rates).
export const ratesOf = r => r?.rates || PRICE;
// the line of a model shoot; below proMin only a special combo for exactly that number
export const tierOf = (n, R = PRICE) => R.tiers.find(t => n < PRICE.proMin ? t[0] === n : n >= t[0]);
// what one photographer pays on a pro shoot. One or two without a combo share what three would pay (public events).
export function perPhotographer(photographers, models, R = PRICE) {
  const n = Math.max(1, photographers), k = tierOf(n, R) ? n : PRICE.proMin, each = cell(tierOf(k, R), Math.max(1, models), R.extraModel);
  return Math.ceil(each * k / n / 1000) * 1000;
}
// what each person pays on a friendly shooting
export const perFriend = (people, photographers = 1) => cell(PRICE.friends.find(t => people >= t[0]) || PRICE.friends.at(-1), Math.max(1, photographers), PRICE.extraPhotographer);
// a private request: lines = [what, how many, unit price]
export function quote({ kind, people, photographers, models, dresses, extra = 0 }) {
  const lines = kind === 'model' ? [['pro', photographers, perPhotographer(photographers, models)]] : [['people', people, perFriend(people, photographers)]];
  lines.push(['hour', extra && (kind === 'model' ? photographers : people), PRICE.extraHour * extra], ['dress', dresses, PRICE.dress]);
  const used = lines.filter(l => l[1] > 0);
  return { lines: used, total: used.reduce((a, [, n, u]) => a + n * u, 0) };
}
// what the paid side gets together for the extra hours of a private request
export const extraPay = r => r.kind === 'special' ? 0 : extraHours(r) * ratesOf(r).extraHour * ratesOf(r).extraShare * (r.kind === 'model' ? r.photographers : r.people);
// hours above the included ones; written down (extra) so that a change of the included hours does not touch what exists
export const extraHours = x => x.extra ?? Math.max(0, (x.hours || PRICE.hours) - PRICE.hours);
// extra hours of a public event, per paying customer
export const extraEach = (e, R = PRICE) => extraHours(e) * R.extraHour;
// a place at a public event; crew = paid models (pro) or paid photographers (friends)
export const crewRole = kind => kind === 'friends' ? 'photographer' : 'model';
export const crewFee = (kind, R = PRICE) => kind === 'friends' ? R.photographerFee : R.modelFee;
// n = how many people this booking is for, dresses = how many they rent, photographers = how many will be there, these included; below 4 the normal price applies until everyone is asked
export const seat = (e, role, dresses, photographers = 0, n = 1) => role === crewRole(e.kind) ? 0 : n * ((e.kind === 'friends' ? PRICE.person : perPhotographer(Math.max(PRICE.proFull, role === 'photographer' ? photographers : 0), e.crew || 1)) + extraEach(e)) + PRICE.dress * +dresses;
