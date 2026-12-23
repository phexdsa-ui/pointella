// The promo player (docs/promo.md): plays a shot list (games/promo/shots.js) as one film,
// each page live in its own frame. The next shot loads in a frame behind the one on screen,
// with its clock stopped (src/promo/clock.js), is set up, and starts at the cut, so every shot
// begins at its own beginning. A shot that is not ready when its turn comes keeps the one on
// screen playing; one that fails or takes too long is skipped.
//
// createPlayer({ stage, card, caption, dots, shots, timeout, record }) -> player
//   player.start(i), pause(), resume(), restart(), state (for tests and the page)
//   record: true plays nothing by itself: each await player.step(dt) moves the film on exactly dt
//   seconds (the page on screen by its held clock, the fades and captions by hand) for a recorder
//   to take one picture a step (games/promo/record.mjs). step() returns false at the end. A shot
//   may load ten times as long (10 min): taking pictures slows the loading down.
//   state: { i, id, t, playing, ended, cuts: [ids], skipped: [{ id, why }], waiting }

const FADE = 600; // ms, the cross-fade at a cut

export function createPlayer({ stage, card, caption, dots, shots, timeout = 60000, loop = false, onEnd, record = false }) {
  const state = { i: -1, id: null, t: 0, playing: true, ended: false, cuts: [], skipped: [], waiting: false, frames: 0 };
  let cur = null, next = null, last = performance.now(), capAt = -1, capT = 0, raf = 0, gen = 0, fading = null, cardOut = false;

  for (let k = 0; k < shots.length; k++) dots?.append(document.createElement('i'));
  const lightDot = () => dots && [...dots.children].forEach((d, k) => d.classList.toggle('on', k === state.i));

  function frameFor(shot) {
    const el = document.createElement('iframe');
    el.className = 'shot'; el.setAttribute('aria-hidden', 'true'); el.tabIndex = -1;
    el.setAttribute('allow', 'autoplay');
    el.src = shot.url + (shot.url.includes('?') ? '&' : '?') + (record ? 'clock=hold&full=1' : 'clock=hold'); // a recording has time: every ship in its full model
    stage.prepend(el); // behind the shot on screen, but on screen (frames off it stop drawing)
    return el;
  }
  const drop = (el) => { if (!el) return; try { el.src = 'about:blank'; } catch { /* gone */ } el.remove(); };

  // Load shot k (or the first after it that works) behind the one on screen.
  async function prepare(k, my) {
    for (; k < shots.length; k++) {
      const shot = shots[k];
      if (shot.card) return { k, shot, el: null, w: null };
      const el = frameFor(shot);
      const why = await new Promise((done) => {
        const t0 = performance.now();
        (function poll() {
          if (my !== gen) return done('stopped');
          let w = null; try { w = el.contentWindow; } catch { /* not yet */ }
          let bad = null, ok = false;
          try { bad = w && shot.failed?.(w); ok = !!w && (shot.clock === false || !!w.__clock) && shot.ready(w); } catch { /* still loading */ }
          if (bad) return done(String(bad));
          if (ok) return done(null);
          if (performance.now() - t0 > (record ? timeout * 10 : timeout)) return done('took too long'); // recording shares the thread with the pictures: loading is slower
          setTimeout(poll, 100);
        })();
      });
      if (why === 'stopped') { drop(el); return null; }
      if (!why) {
        const w = el.contentWindow;
        try {
          if (shot.hide) { const s = w.document.createElement('style'); s.textContent = `${shot.hide} { display: none !important; }`; w.document.head.append(s); }
          await shot.setup?.call(shot, w);
          if (my !== gen) { drop(el); return null; }
          return { k, shot, el, w };
        } catch (e) { state.skipped.push({ id: shot.id, why: `setup: ${e?.message ?? e}` }); drop(el); continue; }
      }
      state.skipped.push({ id: shot.id, why }); drop(el);
    }
    return null; // nothing after this one
  }

  function show(entry) {
    const old = cur;
    cur = entry; state.i = entry.k; state.id = entry.shot.id; state.t = 0; capAt = -1;
    state.cuts.push(entry.shot.id); lightDot();
    if (entry.shot.card) {
      const c = entry.shot.card;
      card.querySelector('.kicker').textContent = c.kicker ?? '';
      card.querySelector('.title').textContent = c.title ?? '';
      card.querySelector('.sub').textContent = c.sub ?? '';
      card.classList.toggle('logo', !!c.logo);
      card.classList.add('on');
    } else {
      cardOut = card.classList.contains('on');
      card.classList.remove('on');
      entry.el.classList.add('live'); // on top, fades in
      if (state.playing && !record) entry.w.__clock?.go();
    }
    caption.classList.remove('on'); caption.style.top = entry.shot.capY ?? '';
    if (old?.el && old.el !== entry.el) {
      old.el.classList.remove('live'); old.el.classList.add('gone');
      if (record) fading = old.el; else setTimeout(() => drop(old.el), FADE + 100);
    }
    if (record) paint(0);
    next = null;
    const my = gen;
    next = { promise: prepare(entry.k + 1, my), ready: null };
    next.promise.then((e) => { if (my === gen && next) next.ready = e ?? 'end'; });
  }

  // the film moves on dt seconds; true when a cut is due
  function advance(dt) {
    state.t += dt; state.frames++;
    const shot = cur.shot, t = state.t;
    // the caption: the last one whose time has come
    const caps = shot.captions ?? [];
    let ci = -1; for (let k = 0; k < caps.length; k++) if (caps[k][0] <= t) ci = k;
    if (ci !== capAt) { capAt = ci; capT = t; if (ci >= 0) { caption.textContent = caps[ci][1]; caption.classList.add('on'); } else caption.classList.remove('on'); }
    if (cur.w && shot.tick) { try { shot.tick.call(shot, cur.w, t); } catch { /* a page mid-change */ } }
    return t >= shot.len;
  }

  // Record: the fades by hand, from the film's time (CSS transitions run on the wall clock).
  function paint(t) {
    const k = Math.min(1, (t * 1000) / FADE);
    if (cur.el) { cur.el.style.opacity = k; card.style.opacity = cardOut ? 1 - k : 0; }
    else card.style.opacity = k;
    caption.style.opacity = caption.classList.contains('on') ? Math.min(1, (t - capT) / 0.3) : 0;
    caption.style.transform = 'translate(-50%, 0)';
    if (fading && k >= 1) { drop(fading); fading = null; }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!cur || !state.playing || state.ended) return;
    if (advance(dt)) {
      state.waiting = !next?.ready;
      if (next?.ready === 'end') end();
      else if (next?.ready) show(next.ready);
    }
  }

  // Record: one step of exactly dt seconds. Waits (in wall time) for a shot that is still loading.
  async function step(dt) {
    while (!cur && !state.ended) await new Promise((r) => setTimeout(r, 50));
    if (state.ended) return false;
    advance(dt);
    cur.w?.__clock?.step(dt);
    if (state.t >= cur.shot.len - 1e-9) { // the cut: this picture is the next shot's first
      const e = await next.promise;
      if (!e) { end(); return false; }
      show(e);
    }
    paint(state.t);
    return true;
  }

  function end() {
    if (loop) { start(0); return; }
    state.ended = true; caption.classList.remove('on');
    onEnd?.();
  }

  function clear() {
    gen++;
    for (const el of stage.querySelectorAll('iframe.shot')) drop(el);
    cur = null; next = null;
  }

  function start(i = 0) {
    clear();
    Object.assign(state, { ended: false, playing: true, waiting: false });
    const my = gen;
    prepare(Math.max(0, Math.min(shots.length - 1, i)), my).then((e) => { if (my !== gen) return; if (e) show(e); else end(); });
    if (!raf && !record) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }

  return {
    state, shots,
    start, step,
    restart: () => start(0),
    pause() { state.playing = false; cur?.w?.__clock?.hold(); },
    resume() { if (state.ended) return; state.playing = true; last = performance.now(); cur?.w?.__clock?.go(); },
    get frameEl() { return cur?.el ?? null; },
    get win() { return cur?.w ?? null; },
    stop() { clear(); cancelAnimationFrame(raf); raf = 0; },
  };
}
