// One note of a film that is the viewer's (docs/concert-film.md, "Your note"; Phex: "an interaction point. Ivans Triangle. you can look around and hit it").
// A shot with `hit: [stop, go]` (seconds into it) waits at `stop`: the clock and the sound stand still, a drag turns the head as far round as one likes. A tap on the thing plays on from `go`, just before the note.
//   const strike = createStrike({ shots, look, mark })     mark(): where the thing is on the screen { x, y, r } in px of the picture, `behind` when the camera has its back to it
//     strike.stops(from, to)    does the film stop between these seconds? -> the second it stops at, or null     .begin()   it waits
//     strike.step(dt)           every frame while it waits -> true when nobody touched it for IDLE seconds: then it plays on by itself, once the camera is back
//     strike.tap(x, y)          -> true: that hit it      .go()   it waits no more -> the second to play on from      .end()  forget it
//     strike.draw(g, W, H, dpr) a ring of dots round the thing, or dots at the edge that say where it is
export const IDLE = 12, LEAST = 48; // seconds; px round the thing that count as a hit, for a finger
export function createStrike({ shots, look, mark }) {
  const shot = shots.find((s) => s.hit), stop = shot ? shot.from + shot.hit[0] : 0, go = shot ? shot.from + shot.hit[1] : 0; let on = false, idle = 0, age = 0, missed = -9;
  const S = {
    shot, stop, get waits() { return on; }, stops: (a, b) => (shot && !on && a < stop && b >= stop ? stop : null),
    begin() { on = true; idle = age = 0; missed = -9; look.free = look.stay = true; look.touched = false; },
    step(dt) { age += dt; idle = look.held || look.touched ? 0 : idle + dt; look.touched = false; look.stay = idle < IDLE; return idle > IDLE && Math.hypot(look.yaw, look.pitch) < 0.06; },
    tap(x, y) { if (!on) return false; const m = mark(); idle = 0; if (!m.behind && Math.hypot(x - m.x, y - m.y) < Math.max(LEAST, m.r * 1.5)) return true; missed = age; return false; },
    go() { on = look.stay = false; return go; }, // the head stays turned as it is until the next cut, else the picture would jump at the note
    end() { on = look.free = look.stay = false; },
    draw(g, W, H, dpr) {
      if (!on) return; const m = mark(), x = m.x * dpr, y = m.y * dpr, k = Math.min(1, age / 0.6), edge = H * 0.09, big = Math.exp(-(age - missed) * 4), dot = (a, b, r, o) => { g.globalAlpha = o * k; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); }; g.save(); g.fillStyle = '#7cc0ff'; g.shadowColor = '#408cff'; g.shadowBlur = H * 0.02;
      if (!m.behind && x > 0 && x < W && y > 0 && y < H) { const beat = 0.5 + 0.5 * Math.sin(age * 3.2), R = Math.max(m.r * 1.25, LEAST * 0.8) * dpr * (1 + 0.05 * beat + 0.25 * big); for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2 + age * 0.25; dot(x + Math.cos(a) * R, y + Math.sin(a) * R, H * 0.0095, 0.65 + 0.35 * beat); } }
      else { // an arrow of dots at the edge, on the shorter way round
        const s = m.behind ? -m.side : Math.sign(x - W / 2) || 1, a = m.behind || x < 0 || x > W ? (s > 0 ? 0 : Math.PI) : y < 0 ? -Math.PI / 2 : Math.PI / 2, side = m.behind || x < 0 || x > W, cx = side ? (s > 0 ? W - edge : edge) : Math.max(edge, Math.min(W - edge, x)), cy = side ? H / 2 : y < 0 ? edge : H - edge, push = 0.35 * Math.sin(age * 4);
        for (const [u, v] of [[1, 0], [0.4, 0.6], [0.4, -0.6], [-0.2, 1.2], [-0.2, -1.2]]) { const p = (u + push) * H * 0.042, q = v * H * 0.042; dot(cx + Math.cos(a) * p - Math.sin(a) * q, cy + Math.sin(a) * p + Math.cos(a) * q, H * 0.013, 0.95); } }
      g.restore();
    },
  };
  return S;
}
