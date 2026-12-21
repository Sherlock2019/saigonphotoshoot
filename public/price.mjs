// Prices in VND. The server decides with these rules; the forms use the same file to show the total at once.
export const PRICE = {
  person: 300000, // friends' shoot, per person, one photographer included
  extraPhotographer: 300000, // friends' shoot, each photographer after the first
  dress: 100000,
  pro: 300000, // pro shoot with one model, per photographer
  proSmall: 400000, // the same with only the minimum number of photographers
  proFull: 4, // from this many photographers the normal price applies
  proMin: 3,
  extraModel: 200000, // each model after the first, per photographer
  modelFee: 500000, // paid to each model on a pro shoot
  photographerFee: 300000, // paid to each photographer on a friends' shoot
};
// what one photographer pays on a pro shoot
export const perPhotographer = (photographers, models) => (photographers < PRICE.proFull ? PRICE.proSmall : PRICE.pro) + PRICE.extraModel * (Math.max(1, models) - 1);
// a private request: lines = [what, how many, unit price]
export function quote({ kind, people, photographers, models, dresses }) {
  const lines = kind === 'model' ? [['pro', photographers, perPhotographer(photographers, models)]] : [['people', people, PRICE.person], ['extra', photographers - 1, PRICE.extraPhotographer]];
  lines.push(['dress', dresses, PRICE.dress]);
  const used = lines.filter(l => l[1] > 0);
  return { lines: used, total: used.reduce((a, [, n, u]) => a + n * u, 0) };
}
// a place at a public event; crew = paid models (pro) or paid photographers (friends)
export const crewRole = kind => kind === 'friends' ? 'photographer' : 'model';
export const crewFee = kind => kind === 'friends' ? PRICE.photographerFee : PRICE.modelFee;
export const seat = (e, role, dress) => role === crewRole(e.kind) ? 0 : (e.kind === 'friends' ? PRICE.person : PRICE.pro + PRICE.extraModel * ((e.crew || 1) - 1)) + (dress ? PRICE.dress : 0);
