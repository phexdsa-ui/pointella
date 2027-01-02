# Pointella icons: the one list

**Phex** (2026-12-19): "some icons are seriously colorless and simple. we
need a global list of all", then "game only. but it needs also icons in
texts, tabs, ... to be consistant" and "resources got a color + icon. that
should also match all texts". This page is that list for **the game (Last
Man Standing)** and, since 2026-12-21, the start page and the viewer pages: every icon it shows, on controls, tabs and in text, by
key, with its colours and what it is for. Draw from it; don't put an emoji
or a one-colour glyph anywhere in the game. The floater, dice table and
mini-games keep their own icons.

Live list (turns, with the moving ones moving): the "Pointella icon list"
draft in Phex's claude.ai artifacts. Picture:
[mocks/brand/icon-list.jpg](mocks/brand/icon-list.jpg).

## Rules

- **One list.** A control asks for an icon by its key (`dotIcon(el, 'repair')`
  in Last Man Standing today). A new icon gets a row here first.
- **Colour, not one pale tint.** An icon is two to four parts, each in its own
  colour, the later parts cutting their dots out of the earlier ones. Part
  colours come from the tokens: dot blue, soft, ink, the mood colours (rose,
  coral, amber, mint, sky, peri, lilac), steel, bad red, and the team's colour.
  The face's blue is still the only glow of the controls: an icon's colours
  are its art, the key or disc round it carries the glow.
- **Same meaning, same colour.** Resources keep the game's resource colours
  (ore amber, ice sky, gas lilac, energy coral, crystal mint, antimatter rose).
  Danger is rose / bad red, repair and help mint, the team its team colour.
- **A moving icon has a loop.** `{ moves: true, loop: <s> }`: the time after
  which its drawing repeats (an arc turning at `t * 2` repeats after `TAU / 2`).
  Its frames are read once a loop and kept; without a loop it was read again
  15 times a second for as long as it showed. `test-lms-icons` fails a moving
  icon with no loop.
- **A whole round is kept as pictures** (Phex, on Brawl: "guess the icon
  animation has to go on the GPU?"). The light running round, and a moving
  icon's loop, are drawn once, 15 pictures a second of it; after that an icon
  on a button is one copied picture a tick. A moving icon's light fits whole
  turns into its loop. At most 24 MB of pictures; an icon that finds no room,
  or wears a sign, is put together from its base and its lit dots. The icons
  take turns: a few a frame, never all in one, which made a 120 Hz phone miss
  frames 15 times a second. Both are **choices**.
- **No emoji or glyphs, in controls or in text.** The guide, the help, chat
  lines, the hint, the galaxy board and the sideboard use the same icons,
  drawn inline at about 1.3 times the text's height, sitting on its line.
  A thing that has an icon shows it before its name (a drill, a gate, the
  pirates). Emoji people type in chat stay as they are.
- **Resources: icon and colour, everywhere.** Every ore, ice, gas, energy,
  crystal and antimatter in any text is its icon plus the number (and the
  word where the text is a description) in its resource colour: "2.4 ore"
  in amber with the ore icon, also in the guide, chat lines and the hint.
- **Tabs carry an icon.** Every tab (menu tabs, chat tabs, Mine / Team, the
  picker) shows its icon; the word only where it fits, a count of new lines
  in a small box.
- **Moving icons** (marked in the list) move only while on screen and stop
  with reduced motion.

## The list

203 icons, the game's plus 67 for the start page and the viewers (the HUD, rings, the galaxy and its board, the 🏗 page,
the menu, the guide and the chat). "Was" says what a control showed before: an emoji,
a plain glyph, grey, or one pale colour. All are a **draft for Phex**;
nothing in the game uses the new drawings yet.

### Flags

On the map in Last Man Standing ([lms/flags.md](lms/flags.md)); Defend is blue (Phex).

| Key | Icon | Colours | Used for | Was |
|---|---|---|---|---|
| `flag` | Flag | steel, soft, ink | the ring with all kinds |  |
| `fl-own` | Mine | steel, mint, ink | only you see it |  |
| `fl-event` | Event | steel, amber, ink | starts at a time |  |
| `fl-tp` | Teleport here | sky, steel, ink | a numbered place |  |
| `fl-prime` | Primary target | bad, amber, ink | all on this one |  |
| `fl-rally` | Rally | steel, lilac, ink | fleets gather here and attack in one formation |  |
| `partner` | Partner Wing | amber, ink | the Wing you keep pinned |  |
| `leader` | Rally leader | lilac, amber | the badge of who may order a rally's attack |  |
| `fl-defend` | Defend | dot, ink | hold this |  |

### Move round

| Key | Icon | Colours | Used for | Was |
|---|---|---|---|---|
| `galaxy` | Galaxy | lilac, amber, ink | 🌌 in a system |  |
| `system` | Star system | peri, amber, sky | 🌌 on the galaxy map |  |
| `built` | Built | steel, amber, sky | 🏗 the built page | 🏗 emoji |
| `whole` | Whole map | soft, amber, peri | zoom out to all | one pale colour |
| `grid` | Map grid | peri, soft, amber | the galaxy map's sectors and borders, in the game and the Galaxy designer |  |
| `me` | You | dot, ink, team | camera to your mothership |  |
| `aerie` | The Aerie | steel, lilac, amber, rose, mint | your team's harbour: the Aerie disc | the station icon |
| `station` | My station | dot, steel, mint | 🛰 | 🛰 emoji |
| `inside` | Inside | peri, sky, amber, ink | your mothership's rooms ([lms/inside.md](lms/inside.md)) |  |
| `pin` | Go there | sky, ink | the camera to a spot of the map (the Overview's keys) |  |
| `place` | Keep a place | steel, rose, amber | the coordinates' card ([lms/coordinates.md](lms/coordinates.md)) |  |
| `target` | Go there | rose, amber, ink | 🎯 a place in chat or a list | 🎯 emoji |
| `full` | Fullscreen | sky, soft, ink | ⛶ | one pale colour |
| `alone` | On its own | soft, sky | a page in a tab of its own |  |
| `all` | All fleets | dot, mint, ink | select every fleet |  |
| `home` | Home | mint, amber | ⌂ your home | ⌂ glyph |
| `menu` | Menu | soft, dot, amber | the menu key by your frame (it wore `help`, the megaphone; Phex: "looks like a speaker") | one pale colour |
| `close` | Close | coral, rose, ink | ✕ | grey |
| `back` | Back | soft, dot | ‹ and ‹ previous |  |
| `next` | Next | soft, dot | › open, next |  |
| `more` | Open the list | soft, dot | ▾ other systems |  |
| `info` | About it | sky, ink, amber | ⓘ the sideboard |  |
| `search` | Find | soft, amber, ink | find a system |  |
| `lock` | Locked | steel, amber, ink | the camera of a fight stays yours |  |
| `above` | Flat | steel, sky, rose | a fight straight from above |  |
| `share` | Share the link | mint, sky | 🔗 | 🔗 emoji |

### Fleets

| Key | Icon | Colours | Used for | Was |
|---|---|---|---|---|
| `teleport` | Teleport | sky, ink | jump a fleet |  |
| `boost` | Speed up | amber, coral |  |  |
| `retreat` | Retreat | lilac, ink |  |  |
| `send` | Send | dot, ink |  |  |
| `form` | Together | mint, dot, soft | fleets flying in formation ([lms/flags.md](lms/flags.md)) |  |
| `away` | Break away | coral, dot | out of the formation |  |
| `group` | In the group | dot, mint |  |  |
| `ungroup` | Not in the group | peri, coral |  | grey |
| `shield` | Shield | sky, ink |  |  |
| `breaker` | Shieldbreaker | sky, coral, amber |  |  |
| `fortify` | Fortify | mint, amber |  |  |
| `double` | 2x points | amber, coral |  |  |
| `help` | Ask for help | rose, amber | 📣 | 📣 emoji |
| `attack` | Attack | coral, amber, ink | ⚔ | ⚔ emoji |
| `docked` | Docked | steel, mint | a fleet at its mothership |  |
| `joining` | Joining | dot, coral | on its way into a fight |  |
| `homing` | Flying home | mint, dot | on its way home |  |
| `waiting` | Idle | soft, dot | a fleet that waits for an order |  |

### Structures

| Key | Icon | Colours | Used for | Was |
|---|---|---|---|---|
| `build` | Build | amber, steel, ink | 🛠 | 🛠 emoji |
| `map` | Show on map | dot, ink, sky | camera on a structure |  |
| `repair` | Repair | steel, mint |  |  |
| `scan` | Scan | peri, sky, ink | scan a planet or a moon ([lms/planets.md](lms/planets.md)) |  |
| `defend` | Defend | dot, mint | send idle fleets |  |
| `upgrade` | Upgrade | amber, coral, ink |  |  |
| `takedown` | Take down | bad, steel, amber |  |  |
| `watch` | Watch live | sky, dot, ink | 👁 another system |  |
| `jump` | Jump there | lilac, amber, sky | travel to a system |  |

### Resources

| Key | Icon | Colours | Used for | Was |
|---|---|---|---|---|
| `ore` | Ore | amber, coral, ink |  |  |
| `ice` | Ice | sky, ink |  |  |
| `gas` | Gas | lilac, peri |  |  |
| `energy` | Energy | coral, amber | ⚡ | ⚡ emoji |
| `crystal` | Crystal | mint, ink |  |  |
| `antimatter` | Antimatter | rose, ink |  |  |
| `treasure` | Treasures | amber, ink | ✦ | ✦ glyph |
| `ships` | Ships in reserve | dot, mint |  | one pale colour |

### Fleets

| Key | Icon | Colours | Used for | Was |
|---|---|---|---|---|
| `dart` | Darts | mint, ink |  |  |
| `lance` | Lances | coral, amber |  |  |
| `ward` | Wards | lilac, sky |  |  |

### Structures

| Key | Icon | Colours | Used for | Was |
|---|---|---|---|---|
| `st-station` | Station | sky, steel, team |  |  |
| `st-solar` | Solar array | sky, amber, steel |  |  |
| `st-reactor` | Gas reactor | steel, coral, lilac |  |  |
| `st-turret` | Turret | steel, rose, amber |  |  |
| `st-drill` | Drill | steel, amber, coral |  |  |
| `st-portal` | Warp portal | lilac, ink |  |  |
| `st-shipyard` | Shipyard | steel, mint, amber |  |  |
| `st-anchor` | Veil anchor | steel, sky, ink |  |  |
| `st-gateway` | Ancient gate | team, steel, rose |  |  |
| `st-forge` | Ancient forge | steel, rose, ink |  |  |
| `st-beacon` | Ancient beacon | steel, amber, ink |  |  |
| `st-bastion` | Ancient bastion | steel, mint, ink |  |  |
| `st-network` | Suppression network | steel, sky, rose |  |  |
| `st-rig` | Deep mining rig | steel, amber |  |  |
| `st-dock` | Orbital dock | steel, amber, sky |  |  |
| `st-grid` | Defence grid | steel, rose, sky |  |  |

### Numbers

| Key | Icon | Colours | Used for | Was |
|---|---|---|---|---|
| `health` | Health | rose, ink |  |  |
| `range` | Fire range | rose, coral, ink |  |  |
| `damage` | Damage a second | coral, amber |  |  |
| `reach` | Mining reach | amber, steel, ink |  |  |
| `dig` | Digs a second | steel, amber |  |  |
| `store` | Store | steel, amber |  |  |
| `command` | Command | steel, dot, amber |  |  |
| `logistics` | Logistics | amber, coral, steel |  |  |
| `time` | Time | soft, amber, ink | repair time, ago |  |
| `opens` | Opens | lilac, sky | a wall or the rift |  |
| `people` | People here | dot, mint |  |  |
| `mine` | Mine | team, ink | the Mine tab |  |
| `team` | Team | dot, team | the Team tab |  |
| `wing` | Wing | sky, ink | your Wing: the Wing page, the Wing tab |  |
| `mp` | Mission points | rose, ink, amber | for missions ([lms/profile.md](lms/profile.md)) |  |
| `ep` | Exploration points | peri, ink, sky | for discovering and scanning |  |
| `tp` | Team points | mint, ink | out of events |  |
| `power` | Power | coral, amber, ink | how strong you are, one number |  |
| `hall` | Hall | steel, amber, sky | your Wing's hall: the hall key, the editor |  |
| `undo` | Undo | soft, dot | ↶ the step before (hall editor) | ↶ glyph |
| `roll` | Roll | steel, ink | ↻ a new one by chance (hall editor) | ↻ glyph |
| `count` | Built | sky, dot, steel | how many |  |
| `lanes` | Lanes | peri, ink, amber |  |  |
| `orbit` | Orbit | peri, amber, sky |  |  |

### States

| Key | Icon | Colours | Used for | Was |
|---|---|---|---|---|
| `alert` | Under attack | rose, ink |  |  |
| `nope` | Not allowed | coral, bad |  |  |
| `wait` | Wait | amber, coral, ink | ⏳ | ⏳ emoji |
| `ok` | Done | mint, ink | ✓ | ✓ glyph |

### Bonuses

| Key | Icon | Colours | Used for | Was |
|---|---|---|---|---|
| `heal` | Repair bonus | rose, ink | ♥ hull +80 | ♥ glyph |
| `recharge` | Recharge | sky, amber | ↻ skills ready | ↻ glyph |
| `overcharge` | Overcharge | coral, amber | ✦ hits 1.5x | ✦ glyph (same as treasures) |
| `modifier` | Second modifier | lilac, mint | ✧ a flagship for 90 s | ✧ glyph |
| `shift` | Shifter | sky, coral | ⇄ flagship | ⇄ glyph |
| `pierce` | Piercer | amber, steel, ink | ➹ flagship | ➹ glyph |
| `guard` | Bulwark | steel, mint, ink | ⬣ flagship | ⬣ glyph |
| `jam` | Jammer | lilac, rose | ≋ flagship | ≋ glyph |
| `burst` | Burster | coral, amber, ink | ✺ flagship | ✺ glyph |
| `host` | Host | amber, rose, coral | ★ who made the match | ★ glyph |

### Places

| Key | Icon | Colours | Used for | Was |
|---|---|---|---|---|
| `monster` | Monster | rose, ink, amber | a lair guard, a boss |  |
| `whale` | Space whale | sky, ink, mint | peaceful, swims round the sun |  |
| `pirates` | Pirates | coral, ink, bad | raids |  |
| `danger` | Danger | amber, rose | how hard a zone is |  |
| `planet` | Planet | sky, amber, ink | planets of a system |  |
| `belt` | Belt | steel, amber | an asteroid belt |  |
| `nebula` | Nebula | lilac, rose | a cloud in a system |  |
| `ruin` | Ruin | lilac, amber | an ancient ruin |  |
| `gate` | Veil gate | sky, ink | a wall to cross inward |  |
| `warden` | Warden gate | amber, rose, ink | its watcher |  |
| `rift` | Rift | rose, lilac | the way into the core |  |
| `zone` | Zone | peri, lilac, rose | rim, outer, inner, core |  |
| `unknown` | Not found yet | steel, ink | a system no one saw | grey dots |
| `online` | Online | sky, mint | the galaxy server |  |
| `offline` | Offline | amber, bad | waking the server | dotted ring only |

### Menu tabs

| Key | Icon | Colours | Used for | Was |
|---|---|---|---|---|
| `setup` | Setup | steel, dot, ink | was the menu tab | word only |
| `play` | How to play | amber, ink, coral | was the menu tab | word only |
| `helpq` | Help | dot, ink | the menu tab, ? | ? glyph |
| `guide` | How to play | lilac, amber, rose, ink | the menu tab (the games' tabs: `galaxy`, `attack`, `rift`; Who's in: `team`) | word only |
| `chat` | Chat | dot, ink | open the chat | word only |
| `match` | Match chat | peri, amber | the Match tab: everyone | word only |
| `translate` | Translate | dot, mint, ink | what others write, in your language | new |
| `say` | Send a line | dot, ink | Send in the chat | word only |
| `unread` | New lines | rose, ink | a count on a tab |  |

### You

| Key | Icon | Colours | Used for | Was |
|---|---|---|---|---|
| `date` | Events | peri, amber, ink, rose | the events ([lms/events.md](lms/events.md)) |  |
| `mail` | Mail | dot, ink, rose | the mail, write to someone ([lms/mail.md](lms/mail.md)) |  |
| `friend` | Friends | dot, mint, rose | the People page, add a friend ([lms/friends.md](lms/friends.md)) |  |
| `blocked` | Blocked | steel, bad | the blacklist, block someone |  |
| `photo` | Take a photo | sky, ink, dot | 📷 | 📷 emoji |
| `pick` | A picture from the phone | lilac, mint, amber | 🖼 | 🖼 emoji |
| `fit` | Move your picture | soft, sky, ink | which part of it shows ([lms/hud.md](lms/hud.md)) |  |
| `nopic` | No picture | peri, coral |  | grey |
| `tester` | Tester | amber, sky, ink | the tester badge, the Tester tab |  |
| `merc` | Mercs | team, steel, amber | your rented crews: the merc disc, the Mercs page |  |
| `merc-dock` | Merc dock | steel, sky, amber | the dock in your Aerie: the Dock tab of the Mercs page |  |
| `bug` | Report a bug | coral, ink, amber | a tester's report |  |

### Pages (the start page and the viewers)

Phex (2026-12-21): "restructure the test views with the new game style for
tabs and use icons for the more modern ones". So these icons also dress the
start page's tabs and the viewer pages (ships, characters, talking frame,
story scene). A choice made while building: they live in the same list, so a
thing has one icon everywhere; `attack`, `chat`, `ships`, `monster`, `dart`,
`lance`, `ward`, `full` and others from above are used there too.

| Key | Icon | Colours | Used for | Was |
|---|---|---|---|---|
| `models` | Resources | sky, dot, lilac | the Resources tab: ships, characters, scenes |  |
| `news` | News | steel, amber, ink | the News tab |  |
| `games` | Games | peri, ink, rose, amber | the Games tab |  |
| `film` | Clips and pictures | steel, ink, coral | the Watch tab |  |
| `face` | The face | soft, sky, rose | the Face tab |  |
| `tests` | Tests | steel, mint, ink | the Tests tab |  |
| `core` | Core | steel, dot, amber | the Core tests |  |
| `die` | Dice | ink, rose, dot | the dice fleet, dice games |  |
| `phone` | Android app | steel, dot, ink | an app to download |  |
| `glow` | Highlights | mint, amber | the glowing highlights on or off |  |
| `turn` | Turn | steel, sky, amber | it turns by itself |  |
| `tour` | Play all | dot, amber | one after the other |  |
| `sound` | Sound | soft, mint, sky | voices on or off |  |
| `music` | Music | sky, dot, rose | music on or off |  |
| `mic` | Your voice | rose, steel | the microphone |  |
| `textured` | Textured | coral, amber, ink | the model with its texture |  |
| `asdots` | Dots | dot, sky | drawn in dots |  |
| `mesh` | Model | steel, peri | the plain model |  |
| `closeup` | Close | soft, amber | the face up close |  |
| `parts` | Moving parts | sky, amber, coral | what moves, in colours |  |
| `idle` | Idle | sky, dot | standing |  |
| `look` | Look around | ink, sky, dot | looking around |  |
| `axe` | Axe | steel, rose | the Aexes fleet's tab |  |
| `jelly` | Jellyfish | lilac, sky | the Reef fleet's tab |  |
| `relic` | Relic | amber, dot | the Relic fleet's tab |  |
| `swing` | Swing | steel, amber | a swing of the weapon |  |
| `walk` | Walk | sky, dot, soft | walking |  |
| `race` | Race | steel, ink, dot | Gate Racer, and its fair (docs/lms/fairs.md) |  |
| `punch` | Punch | amber, dot, coral | a punch |  |
| `kick` | Kick | dot, sky, amber | a kick |  |
| `block` | Block | dot, sky | arms up against a blow |  |
| `moves` | Moves | dot, sky, amber | more moves to try |  |
| `dance` | Dance | lilac, sky, amber | dancing |  |
| `sport` | Sport | mint, sky, coral, soft | jumps and throws |  |
| `gethit` | Get hit | sky, coral | taking a blow |  |
| `fall` | Fall | dot, sky, amber | falling over |  |
| `outfit` | Outfit | dot, amber, rose | gear and colours |  |
| `paint` | Colours | soft, rose, amber, mint | colours of a suit |  |
| `visor` | Dot visor | steel, sky | gear for the eyes |  |
| `jetpack` | Jetpack | steel, sky, amber | gear for the back |  |
| `amp` | Loudmouth | steel, dot, ink | Spike's amp |  |
| `crown` | Crystal crown | sky, peri, steel | gear for the head |  |
| `steelpad` | Steel pads | steel, sky | gear for the shoulders |  |
| `scalepad` | Scale pads | mint, amber | gear for the shoulders |  |
| `jawpad` | Jaw pads | coral, ink | gear for the shoulders |  |
| `krakenarms` | Kraken arms | lilac, steel | gear for the back |  |
| `wingbanner` | Wing banner | steel, dot, amber | gear for the back |  |
| `lightblade` | Light blade | rose, steel | gear for the hand |  |
| `junk` | Junk | amber, coral, ink | what is worth nothing out of a treasure (docs/lms/depot.md) |  |
| `lantern` | Lantern | steel, amber | gear for the hand |  |
| `watchereye` | Watcher's eye | steel, coral, ink | gear that flies beside you |  |
| `hivedrone` | Hive drone | soft, steel, amber | gear that flies beside you |  |
| `torque` | Big Torque | steel, sky | Nova's wrench |  |
| `boards` | Admiral's boards | amber, coral | Marek's epaulettes |  |
| `farsight` | Farsight | steel, mint | Rook's lens |  |
| `spikes` | Keep Away | ink, rose | Nyx's spiked pads |  |
| `lastword` | Last Word | steel, amber, coral | Vesper's gun |  |
| `barrel` | Honigfass | coral, steel, amber | Bärchen's honey barrel |  |
| `mindcrown` | Mindcrown | lilac, sky, ink | Delinda's floating crystals |  |
| `sunburst` | Sunburst | amber, ink | Ivan's halo |  |
| `failsafe` | Failsafe cell | steel, mint, ink | Jade's cracked battery |  |
| `tothemoon` | To the Moon | mint, coral, amber | Doge's rising chart |  |
| `santahat` | Santa hat | coral, ink | gear for the head |  |
| `firpad` | Fir pads | mint, coral, amber | gear for the shoulders |  |
| `giftsack` | Sack of presents | amber, coral, mint, ink | gear for the back |  |
| `candycane` | Candy cane | ink, coral | gear for the hand |  |
| `reindeer` | Little reindeer | amber, ink, coral | gear that flies beside you |  |
| `hear` | Play | dot, amber | play or stop a line (the Lip tool) |  |
| `slow` | Slow | soft, amber | at half the speed (the Lip tool) |  |
| `around` | Around here | amber, sky | only this sound and what is next to it (the Lip tool) |  |
| `split` | Split | sky, amber, ink | one block becomes two (the Lip tool) |  |
| `pause` | Pause | amber, sky | the battle stands still (camera samples) |  |
| `from` | Start | mint, sky | a shot starts here (camera samples) |  |
| `till` | End | coral, sky | a shot ends here (camera samples) |  |
| `minus` | Less | coral, ink | smaller (your picture) |  |
| `plus` | New | mint, ink | an empty one (camera samples) |  |
| `takeout` | Remove | coral, steel | a block goes (the Lip tool) |  |
| `mouth` | Mouth | rose, ink, coral | the mouth (the Face tool) |  |
| `reset` | Reset | peri, amber, ink | back to how it was |  |
| `save` | Save | steel, mint | a file to keep |  |
| `copy` | Copy | steel, sky, ink | its text, to paste |  |
| `mood` | Mood | amber, ink, rose | the mood |  |
| `credit` | Credits | amber, rose | money: the sign before a sum |  |
| `raise` | Raise | coral, amber | a price up |  |
| `lower` | Lower | peri, sky | a price down |  |
| `greentest` | Green test | peri, mint | the body in flat green under what is worn: the Characters page, the Character designer |  |
| `gunslinger` | Gunslinger | sky, amber, peri | draws, shoots, spins and holsters a revolver: the Characters page |  |

## Drafts for Rift Breach (not in the list yet)

For the planned mode ([lms/rift-breach.md](lms/rift-breach.md)), drawn only
in its mock. They join the list above (a table row each, and `icons.js`) when
the mode is built; until then they stay a plain list, because
`tests/test-lms-icons.html` checks that every table row's key draws.

- `rb-anchor`, Rift anchor (lilac, steel, ink): an anchor, anchors held.
- `rb-hq`, HQ (team, steel, amber): a team's HQ.
- `rb-breach`, Breach (steel, rose, amber): an HQ with its shield broken.

## In the code (built 2026-12-19, Phex: "yes")

- `ui/icons.js` holds the list (`SHAPES`, the same keys as above) and
  draws it: `dotIcon(button, key)` on a control, `dotIcons(root)` for every
  `[data-ic]` under root (tabs, keys, `<i class="ti">` in text).
- In text: `ti(key)` is an icon on the line, `res(key, n, word)` a resource
  in its colour, `iconText(text)` turns `:key:` marks and "24 ore" into both
  (HTML escaped first). The hint, the chat's game lines, the guide and rule
  messages (`no('... :fortify: ...')`) go through it; what people type in the
  chat stays as typed.
- Tabs and keys: `.pt-tabs` / `.pt-tab` and `.pt-key` in `ui/brand.css`. The
  menu tabs show their word only when open on a narrow screen (under 440 px:
  **choice**).
- On the map (Phex: "do 2", 2026-12-23): the prize in a bonus gem's eye, a
  loose orb's icon (on a dark eye, so an icon of the orb's colour reads) and a
  fleet's flagship modifiers under it are dot icons too (`drawIcon`;
  `BONUS_ICON` maps a bonus kind to its key, a modifier's key is its id). The
  guide's pictures of them use the same keys. Left as they were: the galaxy
  board's own cells (the galaxy thread's). "×" stays where it is maths (×2).
- Test: `tests/test-lms-icons.html`.
