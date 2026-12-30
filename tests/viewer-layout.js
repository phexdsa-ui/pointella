// The layout checks of the viewer pages, for tests/test-viewers.html (the pages to look at) and
// tests/test-viewers-tools.html (the tools): a page is opened in `frame`, laid out at six sizes, and
// every control on it is measured. What is checked and why: the top of test-viewers.html.
import { tap, until, wait } from './test-touch.js';

export function createLayout(frame, check) {
  const W = () => frame.contentWindow, d = () => frame.contentDocument;
  const SIZES = [[320, 568], [360, 640], [412, 800], [740, 360], [820, 1180], [1280, 800]];

  // What lies where: every control on show, as the box a finger meets (cut to the row it scrolls in).
  function audit() {
    const w = W(), doc = d(), vw = w.innerWidth, vh = w.innerHeight, bad = [];
    const page = doc.scrollingElement;
    if (page.scrollWidth > vw + 1) bad.push(`the page is ${page.scrollWidth} wide on ${vw}`);
    const all = [...doc.querySelectorAll('button, a.pt-key, a.pt-disc, a.pt-tab, a.card, a.open')].filter((el) => el.checkVisibility?.({ visibilityProperty: true }) ?? el.getClientRects().length);
    const name = (el) => `"${(el.textContent.trim() || el.getAttribute('aria-label') || el.id).slice(0, 24)}"`;
    const boxes = [];
    for (const el of all) {
      let r = el.getBoundingClientRect(), box = { l: r.left, r: r.right, t: r.top, b: r.bottom };
      if (r.width < 32 || r.height < 32) { if (el.id !== 'handle') bad.push(`${name(el)} is ${r.width.toFixed(0)} x ${r.height.toFixed(0)}`); }
      let scrolls = false;
      for (let p = el.parentElement; p; p = p.parentElement) {
        const s = w.getComputedStyle(p);
        if (/auto|scroll/.test(s.overflowX + s.overflowY) && p !== doc.body && p !== doc.documentElement) {
          const q = p.getBoundingClientRect(); scrolls = true;
          box = { l: Math.max(box.l, q.left), r: Math.min(box.r, q.right), t: Math.max(box.t, q.top), b: Math.min(box.b, q.bottom) };
        }
      }
      if (box.r - box.l < 1 || box.b - box.t < 1) continue; // scrolled out of its row
      if (box.l < -1 || box.r > vw + 1) bad.push(`${name(el)} runs off the side`);
      if (page.scrollHeight <= vh + 1 && !scrolls && (box.t < -1 || box.b > vh + 1)) bad.push(`${name(el)} runs off the top or the bottom`);
      for (const word of el.querySelectorAll(':scope > span')) { // the word inside its key or tab
        if (!el.matches('.pt-key, .pt-tab') || !word.getClientRects().length) continue;
        const q = word.getBoundingClientRect();
        if (q.left < r.left - 0.5 || q.right > r.right + 0.5 || word.scrollWidth > word.clientWidth + 1 && word.clientWidth) bad.push(`the word of ${name(el)} does not fit`);
      }
      boxes.push([el, box]);
    }
    for (let i = 0; i < boxes.length; i++) for (let k = i + 1; k < boxes.length; k++) {
      const [a, p] = boxes[i], [b, q] = boxes[k];
      if (a.contains(b) || b.contains(a)) continue;
      if (a.closest('#nav') || b.closest('#nav') || a.closest('#bar') && doc.getElementById('runAll')) continue; // the start page's sticky bars slide over it on purpose
      if (Math.min(p.r, q.r) - Math.max(p.l, q.l) > 1 && Math.min(p.b, q.b) - Math.max(p.t, q.t) > 1) bad.push(`${name(a)} lies on ${name(b)}`);
    }
    return { n: boxes.length, bad: [...new Set(bad)] };
  }
  const settle = async () => { await new Promise((ok) => W().requestAnimationFrame(() => setTimeout(ok, 60))); const s = W().__designer ?? W().__shipyard ?? W().__interior ?? W().__galaxy ?? W().__systems, n = s?.frames; if (s?.ready) await until(() => s.frames > n + 2, 5000); }; // a ring goes round its spot when the picture is drawn: slow without a graphics card
  async function sizes(what, also = () => null) {
    for (const [w, h] of SIZES) {
      frame.style.width = `${w}px`; frame.style.height = `${h}px`;
      await settle();
      const { n, bad } = audit(), more = also(w, h);
      if (more) bad.push(more);
      check(`${what} at ${w} x ${h}: ${n} controls, none on another, all on screen, words whole`, n > 0 && !bad.length, bad.slice(0, 6).join(' · '));
    }
  }
  // The three boxes of a viewer page share the screen: the picture never runs under the controls, and keeps its share.
  function boxesApart(w, h) {
    const r = (q) => d().querySelector(q)?.getBoundingClientRect(), s = r('.vw-stage'), out = [];
    for (const q of ['.vw-top', '.vw-dock']) { const o = r(q); if (o && Math.min(s.right, o.right) - Math.max(s.left, o.left) > 1 && Math.min(s.bottom, o.bottom) - Math.max(s.top, o.top) > 1) out.push(`the picture lies under ${q}`); }
    if (s.width * s.height < w * h * 0.38) out.push(`the picture has only ${(100 * s.width * s.height / w / h).toFixed(0)}% of the screen`);
    const cv = [...d().querySelectorAll('.vw-stage > canvas')].find((c) => !c.hidden);
    if (cv && Math.abs(cv.width / cv.height - s.width / s.height) > 0.03) out.push(`the picture is stretched: ${cv.width} x ${cv.height}`);
    return out.join(' · ');
  }
  // The small words under the discs lie on no other disc and on no other word.
  function wordsApart() {
    const seen = (e) => e.checkVisibility(), words = [...d().querySelectorAll('.pt-disc > span')].filter(seen), all = [...words, ...[...d().querySelectorAll('.pt-disc')].filter(seen)], out = [];
    for (const a of words) { const p = a.getBoundingClientRect(); if (p.left < -1 || p.right > W().innerWidth + 1 || p.bottom > W().innerHeight + 1 && !a.closest('.vw-dock')) out.push(`"${a.textContent}" runs off`); for (const b of all) { if (b === a || b.contains(a)) continue; const q = b.getBoundingClientRect(); if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) out.push(`"${a.textContent}" lies on "${b.textContent}"`); } }
    return out.join(' · ');
  }
  // The row of fleets scrolls where it has little room: the open one is always whole in view, also after a turn of the phone.
  function tabInView(w, h) {
    const row = d().getElementById('sets').getBoundingClientRect(), on = d().querySelector('#sets .on').getBoundingClientRect();
    return [boxesApart(w, h), (on.left < row.left - 1 || on.right > row.right + 1) && 'the open tab is scrolled out of its row'].filter(Boolean).join(' · ');
  }
  async function open(url, ready, ms = 90000) {
    frame.style.width = '412px'; frame.style.height = '800px';
    frame.src = `../${url}`;
    await wait(100);
    return until(() => W().location.href.includes(url.split('?')[0]) && ready(), ms);
  }

  // Every view of a tool, at all sizes. It is loaded once, on its first view; the others are opened by their keys, as a person does
  // (loaded again for each view, the loading took longer than the looking). list: the views, the first one is where Menu leads back to
  // (home: false: it has no such view); keys: a view's key when it is not #<view>, null: only a link leads there, so it is loaded.
  async function views(what, url, at, list, { keys = {}, also, home = true, ms, each } = {}) {
    const is = (tab) => W()[at]?.ready && W()[at].tab === tab, key = (q) => d().querySelector(q);
    const back = async () => { if (home && !is(list[0])) { await tap(key('#menu')); await until(() => is(list[0]), 20000); } };
    for (const tab of list) {
      const q = tab in keys ? keys[tab] : `#${tab}`;
      if (tab === list[0] || !q) check(`${what} loads on ${tab}`, await open(`${url}${tab}`, () => is(tab), ms));
      else { await back(); if (key(q)) await tap(key(q)); check(`${what}, its key opens ${tab}`, await until(() => is(tab), 20000), key(q) ? W()[at].tab : `no ${q}`); await wait(400); }
      await sizes(`${what}, ${tab}`, also); await each?.(tab);
    }
    await back(); await wait(400);
  }

  return { W, SIZES, views, audit, settle, sizes, boxesApart, wordsApart, tabInView, open, d };
}
