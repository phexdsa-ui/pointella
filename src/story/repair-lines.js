// Last Man Standing: what the crew says while you repair your ship at the start (repair-view.js, docs/lms/repair-start.md), by
// scene: [who, the line, the task under it]. Plain data, no DOM: the voice renderer (src/chars/voices/lines.js) speaks every line in
// its speaker's voice. The words are choices made while building; Phex saw them on the picture of the eight steps.
export const REPAIR_LINES = Object.freeze({
  core: ['captain', 'She\'s still here. Barely.', 'Tap the core to wake it'],
  ore: ['mechanic', 'Door\'s jammed. One fleet fits through. Bring me ore.', 'Send your fleet to the ore rock'],
  hangar: ['mechanic', 'That will do. Stand back.', 'Repair the hangar'],
  power: ['green-man', 'I can almost hear the engines. They want energy.', 'Send your fleet for ore, then build a solar array'],
  raid: ['raider', 'Contacts! They came back for the scraps.', 'Send your fleet at the raiders'],
  bridge: ['captain', 'I want to see where we are.', 'Repair the galaxy table on the bridge'],
  jump: ['punk-woman', 'They waited for us. Look.', 'Open the galaxy and follow the whales'],
  done: ['captain', 'The galaxy is yours, Commander.', 'Ship level 2. All your fleets are ready again'],
});
// what each speaker says here
export const repairLines = (who) => Object.values(REPAIR_LINES).filter(([w]) => w === who).map(([, text]) => text);
