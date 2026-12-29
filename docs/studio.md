# The studio's tools and their file

Three tools to shape the world by hand: the **galaxy**, a **star system** in it, and the **interior** of a player's station. They are made
apart and are to be joined later in one Pointella studio. The idea behind them (Phex, on a call, 2026-12-27): AI makes, and people
cross-check, adjust and extend. First for a PC or a tablet, still usable on a phone.

What is written here about the file is a **choice** the three tools share.
The star system tool is the [System designer](system-designer.md). Each tool is an Android app of its own too: [game-apps.md](game-apps.md#the-tools).

## The file

`src/studio/file.js` writes and reads it, on the page and in Node. One flat JSON object:

```json
{ "kind": "pointella-interior", "form": 1, "id": "home", "title": "Home", "story": "…", "base": {}, "interior": {} }
```

| Key | |
| --- | --- |
| `kind` | `pointella-galaxy`, `pointella-system`, `pointella-interior`, `pointella-ship`, `pointella-character`, `pointella-face`, `pointella-scene`, `pointella-battle` or `pointella-shots` |
| `form` | The version of this format. A tool refuses a newer one |
| `id` | A slug that never changes, also when the title does. Files point to each other by it (a system in a galaxy: `"inside": "<id>"`) |
| `title`, `story` | What people read. The story is free text |
| `base` | What it grew from, each tool its own: a galaxy `{ seed, layout }`, a system `{ galaxy, seed, layout, system }`, an interior `{ from }`, a ship `{ template }`, a character and a face `{ who }`, a scene `{ seed }`; a battle and camera samples have none |
| the tool's name | The content: the whole thing, or only the changes against what is generated, as each tool says in its own doc |
| `by` | On a change, if known: `person` or `ai` |

- Keys a tool does not know are kept, so no tool deletes another one's work.
- Each tool has a `tidy…` (what can't be is left out) and a `check…` that returns a list of findings, `finding(how, what, at)`: `wrong` or
  `look`, a sentence, and where. The page shows them, and a Node script prints the same ones for an AI or a test.
- The [Ship designer](ship-designer.md) (`pointella-ship`) and the [Character designer](designer.md) (`pointella-character`) save the same kind of file, and so does the
  [scene editor](story-scene.md) (`pointella-scene`).
- The [Face tool](characters.md#the-face-tool) too (`pointella-face`); `node tools/face-put.mjs <file>` puts a face in.
- So do the [battle simulator](lms/battles.md#the-battle-simulator)'s setups (`pointella-battle`) and its [camera samples](lms/battles.md#camera-samples) (`pointella-shots`; `node tools/shots-put.mjs <file>` puts them in).
- The [Interior designer](interior-designer.md) is the first of the three.

## The desk

What every tool does the same way is in `ui/desk.js`; a tool writes none of it again:

| | |
| --- | --- |
| `createUndos(60)` | the steps to take back, the oldest forgotten |
| `recall(key, {})`, `store(key, what)` | what is kept on the device; an empty one leaves nothing behind |
| `saveText(name, text)`, `onFile(input, take)`, `fileError(name, error)` | files out and in, and the line for a wrong one |
| `copyText(text)`, `CANT_COPY` | copying, and what to say when the browser refuses |

What a step or a kept thing holds is the tool's own. The keys on the device stayed as they were, so work kept before is still there.
`tests/test-desk.html` checks it, each tool's own page the rest.
