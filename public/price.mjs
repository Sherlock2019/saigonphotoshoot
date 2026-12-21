// Prices in VND. The server decides with these rules; the forms use the same file to show the total at once.
export const PRICE = {
  person: 300000, // one place at a public friends' event
  friends: [[7, 250000], [4, 300000], [3, 400000], [2, 500000]], // friendly shooting: from N people, each pays; one photographer included
  friendsMin: 2,
  extraPhotographer: 300000, // friends' shoot, each photographer after the first, per person
  dress: 100000,
  hours: 3, // a shoot lasts this long; included in the price
  extraHour: 100000, // each further hour, per paying customer, on every kind of event (a special event gets its price from the organiser)
  extraMax: 5,
  extraShare: .5, // of the extra-hour money: to the paid photographers (friends' shoot) or models (model shoot); the rest is the organiser's
  tiers: [[9, 240000], [7, 260000], [5, 280000], [4, 300000], [3, 400000]], // pro shoot with one model: from N photographers, each pays
  proFull: 4, // a public pro event has enough people from this many photographers
  proMin: 3,
  perModel: 6, // photographers per model; one more only when every photographer and model agrees
  late: 50000, // added when someone joins an event after the payment day
  extraModel: 200000, // each model after the first, per photographer
  modelFee: 500000, // paid to each model on a pro shoot, at least
  modelPhotos: 5, // a model's profile needs this many photos before joining an event
  photographerFee: 300000, // paid to each photographer on a friends' shoot
};
// what one photographer pays on a pro shoot. One or two share what three would pay.
export function perPhotographer(photographers, models) {
  const n = Math.max(1, photographers), k = Math.max(n, PRICE.proMin), each = PRICE.tiers.find(t => k >= t[0])[1] + PRICE.extraModel * (Math.max(1, models) - 1);
  return Math.ceil(each * k / n / 1000) * 1000;
}
// what each person pays on a friendly shooting
export const perFriend = people => (PRICE.friends.find(t => people >= t[0]) || PRICE.friends.at(-1))[1];
// a private request: lines = [what, how many, unit price]
export function quote({ kind, people, photographers, models, dresses, extra = 0 }) {
  const lines = kind === 'model' ? [['pro', photographers, perPhotographer(photographers, models)]] : [['people', people, perFriend(people)], ['extra', (photographers - 1) * people, PRICE.extraPhotographer]];
  lines.push(['hour', extra && (kind === 'model' ? photographers : people), PRICE.extraHour * extra], ['dress', dresses, PRICE.dress]);
  const used = lines.filter(l => l[1] > 0);
  return { lines: used, total: used.reduce((a, [, n, u]) => a + n * u, 0) };
}
// what the paid side gets together for the extra hours of a private request
export const extraPay = r => r.kind === 'special' ? 0 : Math.max(0, (r.hours || PRICE.hours) - PRICE.hours) * PRICE.extraHour * PRICE.extraShare * (r.kind === 'model' ? r.photographers : r.people);
// extra hours of a public event, per paying customer
export const extraEach = e => Math.max(0, (e.hours || PRICE.hours) - PRICE.hours) * PRICE.extraHour;
// a place at a public event; crew = paid models (pro) or paid photographers (friends)
export const crewRole = kind => kind === 'friends' ? 'photographer' : 'model';
export const crewFee = kind => kind === 'friends' ? PRICE.photographerFee : PRICE.modelFee;
// n = how many people this booking is for, dresses = how many they rent, photographers = how many will be there, these included; below 4 the normal price applies until everyone is asked
export const seat = (e, role, dresses, photographers = 0, n = 1) => role === crewRole(e.kind) ? 0 : n * ((e.kind === 'friends' ? PRICE.person : perPhotographer(Math.max(PRICE.proFull, role === 'photographer' ? photographers : 0), e.crew || 1)) + extraEach(e)) + PRICE.dress * +dresses;
