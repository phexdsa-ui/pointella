// Last Man Standing: what time it is, under your frame in every view (Phex, 2026-12-29: "the game needs a UTC+local time clock too").
// One small line, your own time first, UTC beside it: events and the Wing ranking go by UTC. docs/lms/hud.md, "The time of day".
//
//   const dc = createDayClock(el, { now })   el: #dayClock, with a <b> and a <small>; now(): ms, like Date.now
//   dc.tick()                                every so often: writes only when the minute has changed
import { t, onLanguage, timeOfDay } from '../../ui/text.js';

export function createDayClock(el, { now = Date.now } = {}) {
  const mine = el.querySelector('b'), utc = el.querySelector('small'); let was = -1;
  const tick = () => {
    const at = now(), m = Math.floor(at / 60000); if (m === was) return; was = m;
    mine.textContent = timeOfDay(at); utc.textContent = t('{time} UTC', { time: timeOfDay(at, { utc: true }) });
  };
  onLanguage(() => { was = -1; tick(); }); tick();
  return { tick };
}
