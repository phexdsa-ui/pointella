// Files over a connection that drops for a moment (a phone on the move): asked for again before anyone hears of it
// (docs/resources.md, "A connection that drops").
//
//   await steadyFetch(url)      like fetch(url) for a whole file: its bytes have all arrived when it answers. Tried again when
//                               the connection fails, also half way through, or the server is busy (5xx, 429). A missing file
//                               (404) is answered at once.
//   await steady(job)           runs job() (async), again after each of WAITS when it throws; then throws its last error
//                               (a picture: steady(() => loader.loadAsync(url)))
//   WAITS                       ms before the second and the third try. test-errors.js does the same for the pictures in a page
export const WAITS = Object.freeze([1000, 4000]);

export async function steady(job, waits = WAITS) {
  for (let n = 0; ; n++) {
    try { return await job(n); } catch (e) {
      if (n >= waits.length) throw e;
      await new Promise((r) => setTimeout(r, waits[n]));
    }
  }
}

export function steadyFetch(url, { fetch: get = (...a) => globalThis.fetch(...a), waits = WAITS } = {}) {
  return steady(async (n) => {
    const r = await get(url), busy = r.status >= 500 || r.status === 429;
    if (busy && n < waits.length) throw new Error(`${r.status} ${url}`);
    if (!r.ok) return r;
    const body = await r.arrayBuffer(); // cut off half way: this throws, and the file is asked for again
    return new Response(body, { status: r.status, headers: { 'content-type': r.headers.get('content-type') ?? 'application/octet-stream' } });
  }, waits);
}
