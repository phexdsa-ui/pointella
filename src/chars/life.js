// Life plugin for a character: what it does on its own, on top of the
// expression. Owns the "life" layer (mode add, after the expression):
//   blinks         eyeClose, every 2 to 5 s (now and then a quick double)
//   idle head      headYaw / headPitch / headRoll drift slowly, gaze wanders
//   talking        jawOpen opens and closes in syllables, the brows lift on
//                  the open ones, the head nods along
//
// Commands:
//   life:say   { text, seconds }   talk for seconds (default: from the words)
//   life:hush                      stop talking
//   life:still { on }              no idle moves and no blinks (for tests and stills)
// Announcements:
//   life:talk  { on, text }        talking started / stopped
//
// Randomness from ctx.rng (repeatable with a seed).

export const WORD = 0.45; // seconds a word takes (unhurried: Phex found 0.32 "too hasty")

export default {
  name: 'life',
  layer: { priority: 14, mode: 'add' },

  init(ctx) {
    this.ctx = ctx;
    this.t = 0;
    this.talkLeft = 0;
    this.text = '';
    this.jaw = 0; this.jawV = 0; this.jawGoal = 0; this.nextSyl = 0; this.open = false;
    this.blinkAt = -1; this.nextBlink = 1.5;
    this.nod = 0;
    this.still = false;
    this.saying = false; this.said = '';
    this.gaze = [0, 0]; this.gazeGoal = [0, 0]; this.nextGaze = 2;
    ctx.events.on('life:say', ({ text = '', seconds } = {}) => {
      const words = Math.max(1, String(text).trim().split(/\s+/).length);
      this.text = text;
      this.talkLeft = seconds ?? words * WORD + 0.3;
      if (this.saying && this.said === text) return; // the same line, longer (the voice came)
      this.saying = true; this.said = text;
      ctx.events.emit('life:talk', { on: true, text });
    });
    ctx.events.on('life:hush', () => this.stopTalking());
    ctx.events.on('life:still', ({ on = true } = {}) => { this.still = on; });
  },

  get talking() { return this.saying; },

  stopTalking() {
    if (!this.saying) return;
    this.saying = false;
    this.talkLeft = 0;
    this.ctx.events.emit('life:talk', { on: false, text: this.text });
  },

  update(dt) {
    const r = () => this.ctx.rng.next();
    this.t += dt;
    const t = this.t;
    if (this.saying) {
      this.talkLeft -= dt;
      if (this.talkLeft <= 0) this.stopTalking();
    }
    // syllables: open, then nearly shut; now and then a longer gap between words.
    // About 3 a second, calm enough to read on a dot face.
    if (this.talking && t >= this.nextSyl) {
      this.open = !this.open;
      if (this.open) { this.jawGoal = 0.4 + r() * 0.45; this.nextSyl = t + 0.16 + r() * 0.12; }
      else { this.jawGoal = 0.05; this.nextSyl = t + (r() < 0.25 ? 0.28 + r() * 0.17 : 0.1 + r() * 0.08); }
    } else if (!this.talking) { this.jawGoal = 0; this.open = false; }
    // a soft spring (critically damped), so the mouth glides instead of snapping
    this.jawV += ((this.jawGoal - this.jaw) * 160 - this.jawV * 25) * dt;
    this.jaw = Math.max(0, Math.min(1, this.jaw + this.jawV * dt));
    // blinks
    if (!this.still && t >= this.nextBlink) {
      this.blinkAt = t;
      this.nextBlink = t + (r() < 0.15 ? 0.3 : 2 + r() * 3);
    }
    // gaze: small jumps now and then
    if (!this.still && t >= this.nextGaze) {
      this.gazeGoal = [(r() - 0.5) * 0.6, (r() - 0.5) * 0.3];
      this.nextGaze = t + 1.2 + r() * 2.5;
    }
    const k = Math.min(1, dt * 14);
    this.gaze = this.gaze.map((g, i) => g + ((this.still ? 0 : this.gazeGoal[i]) - g) * k);
    this.nod += ((this.talking ? this.jaw * 0.05 : 0) - this.nod) * Math.min(1, dt * 8);
  },

  params(out) {
    const t = this.t;
    const b = (t - this.blinkAt) / 0.16;
    out.eyeClose = !this.still && b >= 0 && b < 1 ? Math.sin(b * Math.PI) : 0;
    out.jawOpen = this.jaw;
    out.browRaise = this.talking ? this.jaw * 0.25 : 0;
    out.gazeX = this.gaze[0];
    out.gazeY = this.gaze[1];
    const idle = this.still ? 0 : 1;
    out.headYaw = idle * (Math.sin(t * 0.37) * 0.09 + Math.sin(t * 0.83) * 0.04 + (this.talking ? Math.sin(t * 1.7) * 0.05 : 0));
    out.headPitch = idle * Math.sin(t * 0.29 + 1) * 0.04 + this.nod;
    out.headRoll = idle * Math.sin(t * 0.21 + 2) * 0.035;
  },
};
