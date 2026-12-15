// Face catch: dots rain down and the face catches them. Drag a finger
// anywhere to slide the face left and right (no phone tilt: Phex found the
// face moving with the gyro disturbing). Every bright dot
// it eats makes it a little bigger and scores; catches in a row build a
// streak, and the streak raises a multiplier (x2 at 5, x3 at 10, x4 at 20,
// x5 at 35). A red star hit, or three bright dots in a row missed, ends it. A red spiky
// dot hurts and costs a heart; three hearts.
//
// Kick: flick up and it flies fast to the top along the flick's angle,
// bounces off the sides, falls back and lands. It is immune to red stars
// while flying and for 3 seconds after landing (it glows), and it eats what
// it meets on the way. Kicks are earned (Phex: the shield must not be on all
// the time): a run starts with 1, every KICKS.every bright dots caught earn
// one more, 3 at most; the next one is ready once the glow is gone.
//
// The shield wave (Phex's rule): from a kick until the shield ends, no other
// bright dots fall, only a wave of blue ones, exactly as many as the next
// kick needs, timed to come down one after another before the shield runs
// out. Catch every one and the next kick is ready the moment the shield ends;
// flick right then (a flick up to KICKS.early s before is held for it) and
// the shield goes on without a gap. Miss one, or flick late, and the face is
// open to red stars until it earns a kick again. The waves spread wider as
// the run goes on, so a rushed steer ends the chain sooner or later.
//
//   const game = createFaceCatch({ host, face, events, act });
//   game.stop();
//
// face:   the element holding the dot face (the game moves and sizes it)
// act:    { mood(name, intensity, seconds), kick(u, v, strength) } from overlay.html
// events: { exit() }

import { createKit, DISPLAY } from './kit.js';
import { createPlayfield } from './playfield.js';

export const SHIELD = 5;        // seconds of immunity after landing
export const KICKS = { start: 1, max: 3, every: 8, early: 0.25 }; // kicks a run starts with, holds at most, bright dots per new one, s a flick may come early
// When the shield wave's dots reach the face, after landing: from WAVE.first
// s after it to WAVE.last s before the shield ends, evenly spaced.
export const WAVE = { first: 0.5, last: 0.4 };
// A flick: the finger went up at least FLICK.up px within the last FLICK.ms
// (so at least 160 px a second), and up by more than slant x sideways (at
// most about 68° off straight up; the kick itself leans at most 60°).
// Earlier it had to be 50 px within 350 ms of touching down, so a finger that
// rested or steered first never counted, and short phone flicks fell short.
export const FLICK = { up: 32, ms: 200, slant: 0.4 };
// trail: [{ x, y, t }] oldest first. Returns { dx, dy } of the stroke, or null.
export function flickOf(trail) {
  if (!trail || trail.length < 2) return null;
  const end = trail[trail.length - 1];
  const start = trail.find((p) => end.t - p.t <= FLICK.ms);
  if (!start || start === end) return null;
  const dx = end.x - start.x, dy = end.y - start.y;
  return -dy >= FLICK.up && -dy > Math.abs(dx) * FLICK.slant ? { dx, dy } : null;
}
export const multiplierFor = (streak) => (streak >= 35 ? 5 : streak >= 20 ? 4 : streak >= 10 ? 3 : streak >= 5 ? 2 : 1);

export function createFaceCatch({ host, face, events = {}, act = {}, rng = Math.random }) {
  const kit = createKit({ host, face, name: 'face-catch' });
  const canvas = kit.canvas();
  const g = canvas.getContext('2d');
  const hint = kit.label();
  const hud = kit.hud({
    icon: '🌠', title: 'Catch',
    stats: [['score', 'Score'], ['streak', 'Streak'], ['mult', 'Bonus'], ['hearts', 'Lives'], ['kick', 'Kick']],
    buttons: [['↺', () => newRun()], ['✕', () => events.exit?.()]],
  });
  const INTRO = 'Drag to catch the bright dots. Dodge the red stars. Flick up anywhere to kick: the face flies, and red stars bounce off it for 5 s after it lands. Catch every blue dot that falls meanwhile and the next kick is ready just as the shield ends: flick right then to keep it up.';
  const startScreen = () => kit.screen({ icon: '🌠', title: 'Face catch', sub: INTRO, onPlay: newRun, onExit: () => events.exit?.() });

  let W = 0, H = 0, base = 60;
  let x = 0, vx = 0, size = 1;   // face centre x, its speed, its growth (1 = start)
  let target = null;            // finger x while dragging
  let drops = [];               // { x, y, vx, vy, r, bad, hue, spin }
  let score = 0, caught = 0, streak = 0, missed = 0, bestStreak = 0, hearts = 3, best = kit.best(0);
  let t = 0, nextDrop = 0, over = true;
  let raf = 0, last = performance.now();
  let shownHearts = -1;
  let surprised = false;        // the face opened wide for a coming dot
  let pops = [];                // bursts and floating scores { x, y, t, bad, hue, label }
  // The kick: flying (h is the face's height above its ground place), then a shield.
  let fly = null;               // { vx, vy, h, spin, turn } while in the air
  let shieldUntil = 0;          // t when the shield ends (after landing)
  let kicks = KICKS.start;      // kicks in hand
  let charge = 0;               // bright dots caught towards the next kick
  let wave = [];                // the shield wave still to come: { at (spawn t), x, vy }
  let cycleUntil = 0;           // t the kick's flight + shield ends (predicted until landing)
  let held = null;              // { dx, dy } a flick made just before the shield ends
  let bare = 0;                 // seconds the face was open to red stars since its first kick (for tests)
  let kickedOnce = false;
  let trail = null;             // [{ x, y, t }] the finger's last moves, to tell a flick from a drag
  let kicked = false;           // this touch already flicked
  let hintTimer = 0;

  // The sky is a field of Pointella dots (games/playfield.js, Phex: playfield
  // animations): the face landing rings it, a kick streaks it, a catch sparks
  // gold, a red star cracks it, the face parts it as it glides. Only drawn.
  const field = createPlayfield({ level: 'calm' });
  function fit() {
    W = innerWidth; H = innerHeight;
    canvas.fit();
    if (field.box.x1 !== W || field.box.y1 !== H) field.resize({ x0: 0, y0: 0, x1: W, y1: H, spacing: 18 });
    base = Math.min(W, H / 1.25) * 0.36;
    x = Math.min(Math.max(x || W / 2, 0), W);
  }

  const faceW = () => base * size;
  const groundY = () => H - faceW() * 0.75 - 24;
  const faceY = () => groundY() - (fly?.h ?? 0);
  const shielded = () => !!fly || t < shieldUntil;
  const kickReady = () => !fly && t >= shieldUntil && kicks > 0;
  const multiplier = () => multiplierFor(streak);

  function newRun() {
    kit.closeScreen();
    hint.textContent = '';
    fit();
    x = W / 2; vx = 0; size = 1;
    drops = []; pops = [];
    score = 0; caught = 0; streak = 0; missed = 0; bestStreak = 0; hearts = 3; t = 0; nextDrop = 0.6; over = false;
    fly = null; shieldUntil = 0; kicks = KICKS.start; charge = 0;
    wave = []; cycleUntil = 0; held = null; bare = 0; kickedOnce = false;
    act.mood?.('joy', 0.5, 3);
    field.wipe(1);
  }

  // ---------- steering, and the flick that kicks ----------
  // Only the last FLICK.ms of the stroke count (flickOf below), so a finger
  // that rests or steers first can still flick, and the kick fires as soon
  // as the stroke qualifies, without waiting for the finger to lift.
  canvas.addEventListener('pointerdown', (e) => {
    trail = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
    kicked = false;
    target = e.clientX;
    canvas.setPointerCapture?.(e.pointerId);
  });
  const follow = (e) => {
    if (!trail) return;
    const now = performance.now();
    const prev = trail[trail.length - 1];
    // A finger that rested was still where it was just before this move.
    if (now - prev.t > 50) trail.push({ x: prev.x, y: prev.y, t: now - 16 });
    trail.push({ x: e.clientX, y: e.clientY, t: now });
    while (trail.length > 2 && now - trail[1].t > FLICK.ms) trail.shift();
    if (kicked) return;
    const f = flickOf(trail);
    if (f) { kicked = true; tryKick(f.dx, f.dy); return; }
    // Mostly upward moves are a flick starting, not steering: the face stays put.
    const mx = e.clientX - prev.x, my = e.clientY - prev.y;
    if (my < 0 && -my > Math.abs(mx)) return;
    target = e.clientX;
  };
  canvas.addEventListener('pointermove', (e) => { if (target !== null) follow(e); });
  const lift = (e, up) => {
    e.stopPropagation();
    if (up && trail) follow(e);
    target = null;
    trail = null;
  };
  canvas.addEventListener('pointerup', (e) => lift(e, true));
  canvas.addEventListener('pointercancel', (e) => lift(e, false));
  // A flick while the kick is not ready says when it will be, so it does not
  // feel like the flick was missed.
  function tryKick(dx, dy) {
    if (over) return;
    if (kickReady()) { kick(dx, dy); return; }
    // Just before the shield ends, with the next kick earned: held for that moment.
    if (!fly && kicks > 0 && shieldUntil - t <= KICKS.early) { held = { dx, dy }; return; }
    hint.textContent = fly ? 'Already flying'
      : t < shieldUntil ? `Kick ready in ${Math.ceil(shieldUntil - t)} s`
      : `No kicks · catch ${KICKS.every - charge} more for one`;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => { hint.textContent = ''; }, 1200);
    kit.tone(180, 0.08, 'sine', 0.05);
  }

  const GRAVITY = () => H * 3.2;
  function kick(dx, dy) {
    if (over || !kickReady()) return;
    // Fast enough to reach the top, whatever the angle (at most 60° off straight up).
    const a = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, Math.atan2(dx, -dy)));
    const rise = groundY() - faceW() * 0.6;
    const up = Math.sqrt(2 * GRAVITY() * rise) * 1.05;
    fly = { vx: up * Math.tan(a), vy: up, h: 0, spin: 0, turn: Math.sign(a || 1) * 9 };
    kicks--;
    field.impact(x, groundY(), 0.8, '#408cff');
    field.stream(x, groundY(), x + up * Math.tan(a) * 0.4, groundY() - H * 0.6, '#4fd1ff', 0.35);
    kickedOnce = true;
    held = null;
    planWave();
    act.mood?.('surprise', 1, 1.5);
    kit.tone(300, 0.25, 'triangle', 0.08);
    setTimeout(() => kit.tone(700, 0.2, 'triangle', 0.06), 90);
  }

  function flyStep(dt) {
    fly.vy -= GRAVITY() * dt;
    fly.h += fly.vy * dt;
    x += fly.vx * dt;
    fly.spin += fly.turn * dt;
    const half = faceW() * 0.4;
    if (x < half) { x = half; fly.vx = Math.abs(fly.vx) * 0.8; fly.turn = -fly.turn; act.kick?.(0.15, 0.5, 0.5); }
    if (x > W - half) { x = W - half; fly.vx = -Math.abs(fly.vx) * 0.8; fly.turn = -fly.turn; act.kick?.(0.85, 0.5, 0.5); }
    const top = groundY() - faceW() * 0.6;
    if (fly.h > top) { fly.h = top; fly.vy = -Math.abs(fly.vy) * 0.3; act.kick?.(0.5, 0.1, 0.6); }
    if (fly.h <= 0) { // landed
      fly = null;
      shieldUntil = t + SHIELD;
      vx = 0;
      act.kick?.(0.5, 0.9, 0.5);
      field.impact(x, groundY() + faceW() * 0.4, 1, '#408cff');
      act.mood?.('joy', 1, 2);
      kit.tone(180, 0.15, 'sine', 0.1);
    }
  }

  // How long a kick from the ground stays in the air (flyStep's up and down).
  function flightTime() {
    const G = GRAVITY(), top = groundY() - faceW() * 0.6, dt = 1 / 120;
    let vy = Math.sqrt(2 * G * top) * 1.05, h = 0, time = 0;
    while (time < 10) {
      vy -= G * dt; h += vy * dt; time += dt;
      if (h > top) { h = top; vy = -Math.abs(vy) * 0.3; }
      if (h <= 0) break;
    }
    return time;
  }
  const catchY = () => groundY() + faceW() * 0.15;  // the mouth's height on the ground
  // The shield wave for this kick: just enough blue dots for the next kick,
  // reaching the mouth one after another between landing and the shield's end.
  function planWave() {
    const land = t + flightTime();
    cycleUntil = land + SHIELD;
    const n = Math.max(1, KICKS.every - charge);
    const from = land + WAVE.first, to = cycleUntil - WAVE.last;
    const reach = W * Math.min(0.6, 0.3 + t / 400);  // how far apart two dots may land, wider later
    let px = x;
    wave = [];
    for (let i = 0; i < n; i++) {
      const arrive = n === 1 ? to : from + (to - from) * (i / (n - 1));
      px = Math.min(W - faceW() * 0.45, Math.max(faceW() * 0.45, px + (rng() * 2 - 1) * reach));
      const fall = catchY() + 20;
      const vy = Math.max(H * 0.28 * (1 + t / 25), fall / Math.max(0.6, arrive - t));
      wave.push({ at: arrive - fall / vy, x: px, vy });
    }
  }
  const inCycle = () => !!fly || t < Math.max(shieldUntil, cycleUntil);

  // ---------- the rain ----------
  function drop() {
    const level = 1 + t / 25;
    // While the shield is up only red stars fall besides the wave.
    const bad = inCycle() || rng() < Math.min(0.35, 0.07 + t / 250);
    const r = bad ? 11 : 6 + rng() * 6;
    drops.push({
      x: 20 + rng() * (W - 40), y: -20, r, bad,
      vy: (H * 0.28) * level * (0.8 + rng() * 0.4),
      vx: (rng() - 0.5) * 30, hue: 180 + rng() * 120, spin: rng() * 6,
    });
    nextDrop = t + Math.max(0.22, 0.9 / level) * (0.6 + rng() * 0.8);
  }

  function step(dt) {
    t += dt;
    if (fly) flyStep(dt);
    else {
      // Steering: a finger pulls the face to it; let go, it glides to a stop.
      if (target !== null) vx = (target - x) * 12;
      else vx -= vx * Math.min(1, dt * 6);
      x = Math.min(W - faceW() * 0.4, Math.max(faceW() * 0.4, x + vx * dt));
    }
    if (over) return;
    if (t > nextDrop) drop();
    while (wave.length && t >= wave[0].at) {
      const w = wave.shift();
      drops.push({ x: w.x, y: -20, r: 10, bad: false, wave: true, vy: w.vy, vx: 0, hue: 210, spin: 0 });
    }
    if (held && kickReady()) kick(held.dx, held.dy);
    if (kickedOnce && !shielded()) bare += dt;
    const fy = faceY(), fw = faceW();
    // The mouth area: the lower middle of the face; the whole head while flying.
    const mx = x, my = fly ? fy : fy + fw * 0.15, reach = fly ? fw * 0.5 : fw * 0.38;
    for (const d of drops) {
      d.y += d.vy * dt; d.x += d.vx * dt; d.spin += dt * 4;
      if (d.gone) continue;
      if (Math.hypot(d.x - mx, d.y - my) < reach + d.r) {
        if (d.bad === 'gone') continue;
        if (d.bad && shielded()) { deflect(d); continue; }
        d.gone = true;
        pops.push({ x: d.x, y: d.y, t: 0, bad: d.bad, hue: d.hue });
        if (d.bad) hurt(d); else eat(d);
      } else if (d.y > H + 30) {
        d.gone = true;
        if (!d.bad) field.impact(d.x, H - 6, 0.35, '#8fbaff');
        if (!d.bad && ++missed >= 3) breakStreak();
      }
    }
    drops = drops.filter((d) => !d.gone && d.x > -60 && d.x < W + 60 && d.y > -200);
    // Wide open as a dot comes near.
    const near = !fly && drops.some((d) => !d.bad && d.y < my && my - d.y < fw * 1.2 && Math.abs(d.x - mx) < fw * 0.7);
    if (near && !surprised) { surprised = true; act.mood?.('surprise', 0.7, 1); }
    if (!near) surprised = false;
  }

  // A red star bounces off the shield, harmless from then on.
  function deflect(d) {
    const nx = d.x - x, ny = d.y - faceY(), n = Math.hypot(nx, ny) || 1;
    const sp = Math.max(H * 0.6, Math.hypot(d.vx, d.vy));
    d.vx = (nx / n) * sp; d.vy = (ny / n) * sp - H * 0.2;
    d.bad = 'gone'; // drawn dim, can't hurt any more
    field.impact(d.x, d.y, 0.5, '#ff6b6b');
    kit.tone(1500, 0.06, 'square', 0.04);
  }

  function eat() {
    missed = 0;
    streak++;
    bestStreak = Math.max(bestStreak, streak);
    const m = multiplier();
    const points = 10 * m;
    score += points;
    caught++;
    field.impact(x, faceY(), 0.45, '#ffd166');
    if (kicks < KICKS.max && ++charge >= KICKS.every) { // a new kick earned
      charge = 0;
      kicks++;
      pops.push({ x, y: faceY() - faceW() * 1.2, t: -0.3, label: '+1 kick', hue: 210, big: true });
      setTimeout(() => kit.tone(880, 0.15, 'triangle', 0.07), 120);
    }
    size = Math.min(2.2, size + 0.03);
    kit.tone(500 + Math.min(streak, 40) * 15, 0.1);
    pops.push({ x, y: faceY() - faceW() * 0.6, t: 0, label: `+${points}`, hue: 50 });
    if (m > multiplierFor(streak - 1)) { // a new multiplier
      pops.push({ x, y: faceY() - faceW() * 0.95, t: -0.2, label: `×${m}!`, hue: 30, big: true });
      kit.tone(1046, 0.25);
      field.burst(x, faceY(), '#ffd166');
      act.mood?.('joy', 1, 2);
    } else act.mood?.('joy', 0.9, 1.2);
  }
  function breakStreak() {
    if (streak >= 5) pops.push({ x, y: faceY() - faceW() * 0.6, t: 0, label: 'streak lost', hue: 0 });
    streak = 0;
    missed = 0;
  }
  function hurt(d) {
    hearts--;
    field.crack(d.x, d.y, '#ff6b6b');
    breakStreak();
    size = Math.max(1, size - 0.15);
    kit.tone(150, 0.3, 'square', 0.07);
    const u = 0.5 + Math.max(-0.3, Math.min(0.3, (d.x - x) / faceW()));
    act.kick?.(u, 0.35, 1);
    act.mood?.(hearts > 0 ? 'anger' : 'sadness', 1, hearts > 0 ? 1.5 : 1e9);
    if (hearts <= 0) {
      over = true;
      const result = kit.record(score, `${caught} caught · streak ${bestStreak}`);
      best = result.best;
      setTimeout(() => {
        if (!over) return;
        kit.screen({ icon: '🌠', title: 'Face catch', score, result, sub: `${caught} caught · best streak ${bestStreak}`,
          onPlay: newRun, onExit: () => events.exit?.() });
        if (result.isBest) kit.tone(1046, 0.4);
      }, 1100);
    }
  }

  // ---------- drawing ----------
  function draw() {
    const dpr = canvas.dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(0, 10, 30, 0.25)';
    g.fillRect(0, 0, W, H);
    field.draw2d(g, { r: 1.5, alpha: 0.35 });
    for (const d of drops) {
      if (d.bad) {
        g.save(); g.translate(d.x, d.y); g.rotate(d.spin);
        g.fillStyle = d.bad === 'gone' ? 'rgba(255, 120, 120, 0.35)' : '#ff3b3b';
        g.beginPath();
        for (let k = 0; k < 16; k++) {
          const rr = k % 2 ? d.r * 0.55 : d.r * 1.25, a = (k / 16) * Math.PI * 2;
          g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        g.closePath(); g.fill(); g.restore();
      } else {
        const grad = g.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r * 2);
        grad.addColorStop(0, `hsla(${d.hue}, 100%, 85%, 1)`);
        grad.addColorStop(0.4, `hsla(${d.hue}, 100%, 65%, 0.9)`);
        grad.addColorStop(1, `hsla(${d.hue}, 100%, 50%, 0)`);
        g.fillStyle = grad;
        g.beginPath(); g.arc(d.x, d.y, d.r * 2, 0, Math.PI * 2); g.fill();
      }
    }
    // The shield: a glow around the face, flickering in its last second.
    if (shielded()) {
      const left = fly ? SHIELD : shieldUntil - t;
      if (left > 1 || Math.sin(t * 30) > 0) {
        const fy = faceY(), r = faceW() * 0.62;
        const glow = g.createRadialGradient(x, fy, r * 0.6, x, fy, r * 1.15);
        glow.addColorStop(0, 'rgba(120, 220, 255, 0)');
        glow.addColorStop(0.7, 'rgba(120, 220, 255, 0.35)');
        glow.addColorStop(1, 'rgba(120, 220, 255, 0)');
        g.fillStyle = glow;
        g.beginPath(); g.arc(x, fy, r * 1.15, 0, Math.PI * 2); g.fill();
        if (!fly) { // what is left of it, as an arc
          g.strokeStyle = 'rgba(150, 230, 255, 0.8)'; g.lineWidth = 3;
          g.beginPath(); g.arc(x, fy, r, -Math.PI / 2, -Math.PI / 2 + (left / SHIELD) * Math.PI * 2); g.stroke();
        }
      }
    }
    for (const p of pops) {
      if (p.t < 0) continue;
      if (p.label) {
        const k = p.t / 0.9;
        g.globalAlpha = Math.max(0, 1 - k);
        g.fillStyle = `hsl(${p.hue}, 100%, 70%)`;
        g.font = `${p.big ? 30 : 18}px ${DISPLAY}`;
        g.lineWidth = 4; g.strokeStyle = 'rgba(0, 0, 0, 0.6)';
        g.strokeText(p.label, p.x, p.y - k * 40);
        g.textAlign = 'center';
        g.fillText(p.label, p.x, p.y - k * 40);
        g.globalAlpha = 1;
        continue;
      }
      const k = p.t / 0.35;
      g.strokeStyle = p.bad ? `rgba(255, 60, 60, ${1 - k})` : `hsla(${p.hue}, 100%, 75%, ${1 - k})`;
      g.lineWidth = 2;
      g.beginPath(); g.arc(p.x, p.y, 6 + k * 30, 0, Math.PI * 2); g.stroke();
    }
    // The stats live in the top bar.
    const m = multiplier();
    hud.set('score', score);
    hud.set('streak', streak);
    hud.set('mult', `×${m}`);
    if (hearts !== shownHearts) {
      shownHearts = hearts;
      const h = Math.max(0, hearts);
      hud.html('hearts', `<span style="color:#ff4f6d">${'♥'.repeat(h)}</span><span style="color:#ffffff40">${'♥'.repeat(3 - h)}</span>`);
    }
    // Kicks in hand as dots (● ready, ○ empty slot), the shield's seconds while it lasts.
    hud.set('kick', fly ? '🛡' : shielded() ? `🛡${Math.ceil(shieldUntil - t)}` : '●'.repeat(kicks) + '○'.repeat(KICKS.max - kicks));
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    if (innerWidth !== W || innerHeight !== H) fit();
    step(dt);
    if (!fly && Math.abs(vx) > 20) field.wake(x, groundY() + faceW() * 0.45, vx, 0, faceW() * 0.5);
    field.step(dt);
    for (const p of pops) p.t += dt;
    pops = pops.filter((p) => p.t < (p.label ? 0.9 : 0.35));
    kit.placeFace(x, faceY(), faceW(), { transform: fly ? `rotate(${fly.spin.toFixed(2)}rad)` : '' });
    draw();
  }

  fit();
  x = W / 2;
  startScreen();
  raf = requestAnimationFrame(frame);

  return {
    field, // the sky's dots, for tests
    stop() {
      cancelAnimationFrame(raf);
      clearTimeout(hintTimer);
      kit.stop();
    },
    get state() {
      return { score, caught, streak, multiplier: multiplier(), hearts, size, over, drops: drops.length, x, flying: !!fly, shielded: shielded(), kickReady: kickReady(), kicks, charge, hint: hint.textContent, t, shieldUntil, bare,
        wave: wave.length, waveDrops: drops.filter((d) => d.wave && !d.gone).map((d) => ({ x: d.x, y: d.y })), catchY: catchY() };
    },
    kick, // for tests
    eat,  // for tests: as if a bright dot was caught
  };
}
