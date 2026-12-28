// A long test page in parts, so GitHub's machines can share it (docs/testing.md, "Long pages").
// Its entry in tests.js has `parts: n`; there each part is opened by itself as ?part=1/n, ?part=2/n ... Opened without
// that (Run all on the start page, a computer) the page runs whole, as before.
//
//   if (mine(1)) { ... }      a block of checks that needs nothing from the other blocks
//   for (const id of share(ids)) ...    this part's share of a list
//
// A block's number above n goes round again (n = 2: block 3 is in part 1), so a wrong `parts` never loses a check.
const [K, N] = (new URLSearchParams(globalThis.location?.search ?? '').get('part')?.match(/^(\d+)\/(\d+)$/)?.slice(1) ?? [1, 1]).map(Number);
export const mine = (k, part = K, n = N) => (k - 1) % n === part - 1;
export const share = (list, part = K, n = N) => list.slice(Math.round(list.length * (part - 1) / n), Math.round(list.length * part / n));
