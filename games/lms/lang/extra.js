// Texts of the game that tests/texts.mjs can't read in the code: ids that show as words, and the server's texts put together from two
// parts. Only the check and the tests load this file, never the game.
import { DUSTS, FRAMES, HEARTS, LIGHTS, METALS, NEBULAS, PAINT, PRESET_IDS, TROPHIES, WORKS } from '../hall.js';
import { RARITIES, SLOTS } from '../treasure.js';
import { CREST_COLOURS, CREST_SHAPES } from '../wings.js';
import { openingLines } from '../opening-lines.js';
import { SHAPES } from '../../../ui/icons.js';
import { NEWS, EVENTS } from '../calendar.js';

export const EXTRA = [...new Set([
  'ore', 'ice', 'gas', 'energy', 'crystal', 'antimatter', 'commander',
  ...DUSTS, ...FRAMES, ...HEARTS, ...LIGHTS, ...METALS, ...NEBULAS, ...PAINT, ...PRESET_IDS, ...TROPHIES, ...WORKS, ...RARITIES, 'junk', ...SLOTS, ...CREST_COLOURS, ...CREST_SHAPES,
  ...Object.values(SHAPES).map((s) => s.name), ...openingLines().map(([, text]) => text), ...[...NEWS, ...EVENTS].flatMap((x) => [x.title, x.text]),
  'It is cancelled. {place}', 'It starts now. {place}', 'Come to "{a}" · {b}', 'It is cancelled.', 'It starts now.',
  // the update bubble (src/app/update-notice.js), old files (ui/fresh.js), the full screen key (ui/fullscreen.js)
  'Getting…', 'Getting build {n}…', 'Build {n}', 'Downloading build {n}', 'Installing…', 'Installing build {n}…', 'Failed', '· tap', 'Update failed', 'Tap to try again', '. Tap to try again', 'Allow, then tap',
  'Tap here to update', 'New build {n}', 'A new {a} is out', '(build {n}). Tap here to update', 'Old files · reload', 'This page came from an old copy (build {a}); build {b} is out. Tap to load it.', 'Fullscreen', 'Leave fullscreen',
  'joins a battle {a} from the Aerie: come along', 'joins Rift Breach {a} from the Aerie: come along',
])];
