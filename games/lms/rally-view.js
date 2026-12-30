// Last Man Standing: a rally on the page (docs/lms/flags.md, "Rally"; the rules' part is rally.js). Its flag's ring is marks-view.js.
//
//   const rv = createRally(ui, { isTester })
//     rv.frame(t)        the bar: who gathers and how long, the count before an attack with Go, the flight with Break away
//     rv.draw(ctx, t)    a lilac ring round each fleet of a rally (closed and with a tick: in its place), the way to the target, its ring, the leader's badge
//     rv.near(w, r)      the rally of your team whose flag stands near a spot, still gathering
//     rv.aims(t)         true: you lead a rally and this is a target for it (aim.js: "Rally attack" comes first on the ring)
//     rv.attack(target)  the order
import { BRAND } from '../../ui/brand.js';
import { drawIcon, dotIcon, dotIcons, ti } from '../../ui/icons.js';
import { race, clock, inLang, t as txt, tn as txn } from '../../ui/text.js';
import { RALLY_TARGETS } from './rally.js';
import { MONSTERS } from './rules.js';
import { insets } from './hud.js';
import { fleetMarkR } from './fleet-mark.js';

const C = BRAND.color, TAU = Math.PI * 2, CROWD = { fleets: 10, from: 0.3, to: 0.2 };   // more fleets than this, and from this zoom out (choice)
export function createRally(ui, { isTester = () => false, doc = document } = {}) {
  const bar = doc.createElement('div'); bar.id = 'rbar'; bar.hidden = true;
  bar.innerHTML = '<button class="rb-head" aria-expanded="false"><i class="big"></i><i class="ic"></i><span><b></b><small></small><span class="pips"></span></span></button><button class="pt-key main"></button><div class="rb-who" hidden></div>';
  ui.$('hint').after(bar);
  const head = bar.querySelector('.rb-head'), key = bar.querySelector(':scope > .pt-key'), who = bar.querySelector('.rb-who'), big = head.querySelector('.big'), pips = head.querySelector('.pips');
  let open = false, run = null, seenT = -1, seenAt = 0, last = null;
  const g = () => ui.g, P = (id) => g().P(id), team = () => P(ui.ME)?.team;
  const put = (el, s) => { if (el.textContent !== s) el.textContent = s; };
  const smooth = () => { const t = performance.now(); if (seenT !== g().T) { seenT = g().T; seenAt = t; } return g().T + Math.min(0.05, (t - seenAt) / 1000); };
  const mine = () => g().rallyOf?.(ui.ME) ?? null;
  // an attack your team is about to start, yours first; a flight you are in
  const coming = () => { const m = mine(); return m?.attack ? m : g().marksFor(team()).find((q) => q.attack) ?? null; };
  const flight = () => { const f = P(ui.ME)?.fleets.find((q) => q.form != null), q = f && g().forms.find((x) => x.id === f.form); return q?.rally != null ? { q, f } : null; };
  function spotOf(o) { if (o.kind === 'ms') return P(o.id); if (o.kind === 'fleet') return g().F(o.id); if (o.kind === 'battle') return g().B(o.id); if (o.kind === 'monster') return g().M(o.id); return (g().pirates ?? []).find((p) => p.id === o.id) ?? null; }
  const nameOf = (o) => (o.kind === 'ms' ? P(o.id)?.name : o.kind === 'fleet' ? P(g().F(o.id)?.owner)?.name : o.kind === 'monster' ? MONSTERS[g().M(o.id)?.kind]?.name : o.kind === 'pirate' ? txt('Pirates') : txt('the fight')) ?? '';
  const fleetsOf = (pid, id) => P(pid).fleets.filter((f) => f.rally === id);

  head.addEventListener('click', () => { if (!mine()) return; open = !open; frame(performance.now() / 1000); });
  key.addEventListener('click', () => run?.());

  function timer(el, label, left) {
    const [m, h] = race(left); if (!el.firstElementChild || el.dataset.k !== 't') { el.dataset.k = 't'; el.innerHTML = '<span></span> <em></em>'; }
    put(el.firstElementChild, `${label} ${m}`); put(el.lastElementChild, h);
  }
  function plain(el, s) { if (el.dataset.k !== 'p') { el.dataset.k = 'p'; el.textContent = ''; } put(el, s); }
  function rows(m) {
    const list = m.in.map((i) => { const fs = fleetsOf(i.pid, m.id), eta = Math.max(0, ...fs.map((f) => (f.state === 'move' ? g().eta(f) ?? 0 : 0)));
      return { pid: i.pid, icon: P(i.pid).leader ? 'leader' : eta > 0.5 ? 'send' : 'ok', name: i.pid === ui.ME ? txt('You') : P(i.pid).name, lead: P(i.pid).leader, side: eta > 0.5 ? txt('{n} s away', { n: Math.ceil(eta) }) : txn(fs.length, '{n} fleet', '{n} fleets') }; });
    const k = JSON.stringify(list); if (who.dataset.k === k) return; who.dataset.k = k;
    who.replaceChildren(...list.map((r) => { const d = doc.createElement('div'); d.dataset.pid = r.pid; d.innerHTML = `${ti(r.icon)}<span></span><small></small>`; d.children[1].textContent = r.lead ? `${r.name}, ${txt('rally leader')}` : r.name; d.lastChild.textContent = r.side; return d; }),
      Object.assign(doc.createElement('button'), { className: 'pt-key rb-out', textContent: txt('Leave the rally'), onclick: () => { g().quitRally(ui.ME); open = false; ui.hint(txt('Out of the rally. Your fleets stay where they are')); } }));
    dotIcons(who);
  }
  // the bar lies under the counters, the time of day and the orders, whatever of them is in its way
  let placed = 0, look = '';
  function place(now, sig) {
    if (sig === look && now - placed < 0.2) return;   // the parts round it move seldom
    placed = now; look = sig;
    const W = innerWidth, H = innerHeight, e = insets(doc), r = (el) => { const b = el?.getBoundingClientRect(); return b?.width && getComputedStyle(el).visibility !== 'hidden' ? b : null; };
    const boxes = (sel) => [...doc.querySelectorAll(sel)].map((el) => [el, r(el)]).filter((q) => q[1]);
    const over = boxes('#clock, #teams > .pt-chip, #gauges .gg, #dayClock, #minimap, #cam-me, #cam-full, #cam-help, #sideTop .pt-disc, #orders .pt-disc').sort((a, b) => a[1].top - b[1].top);
    const left = boxes('#skills .pt-disc, #skills .lms-lbl, #ovTab'), right = boxes('#side .fl, #side .fa, #side .pt-disc');
    let x = 0, y = e.top, L = e.left, R = W - e.right;
    for (let k = 0; k < 3; k++) {   // narrower beside the fleets and the skills, where it reaches down to them
      const max = `${Math.round(Math.min(300, R - L))}px`; if (bar.style.maxWidth !== max) bar.style.maxWidth = max;
      const w = bar.offsetWidth, h = bar.offsetHeight; x = Math.max(L, Math.min(R - w, W / 2 - w / 2)); y = e.top;
      for (const [el, b] of over) { const foot = b.bottom + (el.classList.contains('pt-disc') ? 16 : 4); if (x < b.right + 4 && x + w > b.left - 4 && y < foot && y + h > b.top) y = foot; }
      const beside = ([, b]) => b.top < y + h + 4 && b.bottom > y - 4, L2 = Math.max(e.left, ...left.filter(beside).map((q) => q[1].right + 6)), R2 = Math.min(W - e.right, ...right.filter(beside).map((q) => q[1].left - 6));
      if (L2 <= L && R2 >= R) break; L = Math.max(L, L2); R = Math.min(R, R2);
    }
    const s = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; if (bar.style.transform !== s) bar.style.transform = s;
    who.style.maxHeight = `${Math.max(120, H - y - 130)}px`;
  }
  function frame(t) {
    const G = g(), p = P(ui.ME);
    if (!ui.net && p && G.leader && !!p.leader !== isTester()) G.leader(ui.ME, isTester());   // alone: a tester has the badge
    const m = mine(), c = coming(), fl = flight(), now = smooth();
    if (m && !m.attack && last?.attack && last.id === m.id) ui.hint(txt('The attack is off. The rally stands on'));
    if (last && !m && !fl && last.g === G && !G.marks.some((q) => q.id === last.id)) ui.hint(txt('The rally is over'));
    last = m ? { id: m.id, attack: !!m.attack, g: G } : null;
    if (G.over || !p || p.away || !(m || c || fl)) { bar.hidden = true; look = ''; open = false; return; }
    bar.hidden = false;
    const iAm = c && c === m, title = head.querySelector('b'), sub = head.querySelector('small'), ic = head.querySelector('.ic');
    bar.classList.toggle('go', !!c); big.hidden = !c; ic.hidden = !!c; pips.hidden = !c;
    let k = null;
    if (c) {
      const a = c.attack, me = c.in.find((i) => i.pid === ui.ME);
      put(big, String(Math.max(0, Math.ceil(a.at - now)))); plain(title, txt('Attack {name}', { name: nameOf(a.to) })); plain(sub, '');
      const s = c.in.map((i) => (i.ready ? 1 : 0)).join(''); if (pips.dataset.k !== s) { pips.dataset.k = s; pips.innerHTML = [...s].slice(0, 14).map((q) => `<i class="${q === '1' ? 'on' : ''}"></i>`).join(''); }
      if (iAm) k = a.by === ui.ME ? ['close', txt('Stop'), () => G.callOff(ui.ME)] : me.ready ? null : ['ok', txt('Go'), () => { const r = G.go(ui.ME); if (!r.ok) ui.hint(r.why); }];
      open = false;
    } else if (m) {
      dotIcon(ic, 'fl-rally'); timer(title, txt('Rally'), m.until - now);
      const n = m.in.reduce((q, i) => q + fleetsOf(i.pid, m.id).length, 0); plain(sub, `${txn(m.in.length, '{n} player', '{n} players')}, ${txn(n, '{n} fleet', '{n} fleets')}`);
    } else {
      dotIcon(ic, 'form'); const e = G.eta(fl.f), n = fl.q.at.filter(([q]) => G.F(q)?.form === fl.q.id).length;
      plain(title, e == null ? txt('Together') : clock(e)); plain(sub, txn(n, '{n} fleet at one speed', '{n} fleets at one speed'));
      k = ['away', txt('Break away'), () => { const r = G.breakAway(ui.ME); ui.hint(r.ok ? txt('You broke away: at full speed') : r.why); }]; open = false;
    }
    if (!sub.textContent !== sub.hidden) sub.hidden = !sub.textContent;
    key.hidden = !k; run = k?.[2] ?? null;
    if (k && key.dataset.k !== k[1]) { key.dataset.k = k[1]; key.innerHTML = `${ti(k[0])}<span></span>`; key.lastChild.textContent = k[1]; dotIcons(key); }
    who.hidden = !open; head.setAttribute('aria-expanded', String(open)); if (open && m) rows(m);
    place(t, `${open}|${key.dataset.k}|${key.hidden}|${title.textContent.length}|${innerWidth}`);
  }

  function road(x, a, b, colour, t, r) {
    const n = Math.hypot(b.x - a.x, b.y - a.y); if (n < 2) return; const ux = (b.x - a.x) / n, uy = (b.y - a.y) / n, far = Math.hypot(innerWidth, innerHeight) * 1.5;
    x.fillStyle = colour; x.globalAlpha = 0.85; x.beginPath();
    for (let d = (t * 26) % 13; d < Math.min(n - r, far * 2); d += 13) { const px = a.x + ux * d, py = a.y + uy * d; if (px < -20 || py < -20 || px > innerWidth + 20 || py > innerHeight + 20) continue; x.moveTo(px + 2, py); x.arc(px, py, 2, 0, 7); }
    for (let k = 1; k < 5; k++) for (const s of [-1, 1]) { const px = b.x - ux * (r + 4 + k * 6) + uy * s * k * 5, py = b.y - uy * (r + 4 + k * 6) - ux * s * k * 5; x.moveTo(px + 2.2, py); x.arc(px, py, 2.2, 0, 7); }   // its arrow head
    x.fill();
    x.beginPath(); for (let k = 0; k < 30; k++) { const q = k / 30 * TAU - t * 0.5, px = b.x + Math.cos(q) * r, py = b.y + Math.sin(q) * r, s = k % 3 ? 1.6 : 2.6; x.moveTo(px + s, py); x.arc(px, py, s, 0, 7); } x.fill(); x.globalAlpha = 1;
  }
  // a fleet of the rally: on its way half a ring runs round it, in its place the ring is closed and carries a tick
  function member(x, s, f, t, a = 1) {
    if (s.x < -60 || s.y < -60 || s.x > innerWidth + 60 || s.y > innerHeight + 60) return;
    const there = f.state === 'hold', r = fleetMarkR(Math.max(ui.view.cam.z, 0.06), false) + 7, n = 28;   // outside your own blue ring
    x.fillStyle = C['mood-lilac']; x.globalAlpha = (there ? 1 : 0.8) * a; x.beginPath();
    for (let k = 0; k < (there ? n : n / 2); k++) { const q = k / n * TAU + (there ? 0 : t * 1.6), px = s.x + Math.cos(q) * r, py = s.y + Math.sin(q) * r, z = there && k % 2 === 0 ? 2.1 : 1.5; x.moveTo(px + z, py); x.arc(px, py, z, 0, 7); }
    x.fill(); x.globalAlpha = 1;
    if (there && a > 0.5) drawIcon(x, 'ok', s.x + r * 0.71, s.y + r * 0.71, Math.max(11, Math.min(18, r * 0.6)), t);
  }
  // many fleets seen from afar: their rings would be one carpet, so only yours stay and one large ring goes round all that are there
  // (docs/lms/flags.md, "Many players"). 0: each its ring, 1: the large one; between the two zooms they fade
  const crowd = (n) => (n <= CROWD.fleets ? 0 : Math.max(0, Math.min(1, (CROWD.from - ui.view.cam.z) / (CROWD.from - CROWD.to))));
  function around(x, fs, a, t) {
    const at = fs.filter((f) => f.state === 'hold').map((f) => ui.view.toScreen(f.x, f.y)); if (at.length < 2 || !a) return null;
    const xs = at.map((s) => s.x), ys = at.map((s) => s.y), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, r = Math.max(...at.map((s) => Math.hypot(s.x - cx, s.y - cy))) + 24, n = Math.max(24, Math.round(TAU * r / 11));
    x.fillStyle = C['mood-lilac']; x.globalAlpha = a; x.beginPath();
    for (let k = 0; k < n; k++) { const q = k / n * TAU + t * 0.06, px = cx + Math.cos(q) * r, py = cy + Math.sin(q) * r, z = k % 3 ? 1.7 : 2.7; x.moveTo(px + z, py); x.arc(px, py, z, 0, 7); }
    x.fill(); x.globalAlpha = 1; return { x: cx, y: cy, r };
  }
  let rings = { one: 0, large: null };   // what the last frame drew, for the tests
  function draw(x, t) {
    rings = { one: 0, large: null };
    const S = (o) => ui.view.toScreen(o.x, o.y), r = Math.max(34, Math.min(90, 100 * ui.view.cam.z));
    for (const m of g().marksFor(team())) {
      if (m.kind !== 'rally') continue;
      const all = m.in.flatMap((i) => fleetsOf(i.pid, m.id)), far = crowd(all.length);
      for (const f of all) { const a = f.owner === ui.ME ? 1 : 1 - far; if (a > 0.02) { rings.one++; member(x, S(f), f, t, a); } }
      rings.large = around(x, all, far, t) ?? rings.large;
      const o = m.attack && spotOf(m.attack.to); if (o) road(x, S(m), S(o), C.bad, t, r);
      for (const i of m.in) if (P(i.pid)?.leader) { const fs = fleetsOf(i.pid, m.id); if (!fs.length) continue; const top = fs.reduce((a, b) => (b.y < a.y ? b : a)), s = S(top); drawIcon(x, 'leader', s.x, s.y - 34, 22, t); }
    }
    for (const q of g().forms ?? []) if (q.rally != null && q.team === team()) { const o = spotOf(q.to); if (o) road(x, S(q), S(o), C.bad, t, r); }
  }
  const foe = (o) => RALLY_TARGETS.includes(o.kind) && (o.kind === 'ms' ? g().hostile(ui.ME, o.id) : o.kind === 'fleet' ? g().hostile(ui.ME, g().F(o.id).owner) : true);
  return {
    frame, draw, bar, get rings() { return rings; },
    near: (w, r) => (g().marks ?? []).find((m) => m.kind === 'rally' && m.team === team() && !m.attack && Math.hypot(m.x - w.x, m.y - w.y) < r) ?? null,
    aims: (o) => { const m = mine(); return !!(m && !m.attack && P(ui.ME).leader && foe(o)); },
    attack(o) { const r = g().rallyAttack(ui.ME, { kind: o.kind, id: o.id }); if (!r.ok) ui.hint(inLang(r.why)); return r; },
  };
}
