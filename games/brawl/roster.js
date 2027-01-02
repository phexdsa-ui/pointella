// Where everyone stands on the select screen's roster (docs/brawl.md, "The select screen"). Two rows; Random has the middle of the
// bottom one. Phex: "the ? belongs in the center of the selections bottom line. if its even it needs some spacing left + right to be
// worth 2. if its odd its anyway central".
//   rosterPlaces(n)  -> { cols, chance: [column, width], at: [[row, column], ...] }   n fighters, counted from 1
export function rosterPlaces(n) {
  let cols = 5; const wide = () => (cols % 2 ? 1 : 2); while (n > cols * 2 - wide()) cols++;
  const w = wide(), mid = (cols - w) / 2 + 1, below = Math.max(0, n - cols), left = Math.ceil(below / 2);
  return { cols, chance: [mid, w], at: Array.from({ length: n }, (_, i) => { if (i < cols) return [1, i + 1]; const k = i - cols; return [2, k < left ? mid - left + k : mid + w + k - left]; }) };
}
// How much further each body comes out in front than a slim one's (rules.js wide), as the page measures it on the models: online both
// phones and the server need the same numbers (net.js)
export const WIDE = { mechanic: 0.02, captain: 0, raider: 0, 'punk-man': 0.06, 'punk-woman': 0, 'femme-fatale': 0, 'polar-bear': 0.9, delinda: 0, warrior: 0.08, doge: 0.18 };
