---
name: "sogni-model"
description: "Add a ship, building or gear piece to Pointella from a picture with Sogni. Use to make, redo or fix one of those 3D models."
---

# A ship, building or gear piece with Sogni

For characters use the new-character skill instead: Sogni gives no skeletons.

## Before you start

1. Read `docs/model-kit.md` (tools, steps, what was tried), then the doc of its kind: `docs/ships.md`, `docs/builds.md` or `docs/gear.md`. The options of each tool stand at its top, in `tools/model-kit/`. Where this skill and those files differ, the files win.
2. Read the project note `sogni-3d.md`: limits, prompt traps, the daily fair-use limit and what to do when it is reached.
3. The key comes only from the environment variable `SOGNI_API_KEY`. Never type it into a command, a file, a note or a message. If it is missing, ask Phex to add it to the environment.
4. Stay on the subscription. Paid credits only after Phex says yes. No more than two or three Sogni clients at once: the account is shared.

## The steps

1. **Picture.** One object, three-quarter view from slightly above, plain light ground, no flames, text or people. Say what the engines look like from the front, else they glow forwards. For a sister of something we have, edit that one's `source/picture.jpg`, so the materials match. Look at the picture before going on. When the look is Phex's choice, show a few pictures and let Phex pick.
2. **Model.** One picture into `sogni.mjs model`. Four views came out worse.
3. **Finish.** Ships and buildings: `finish.mjs` with `--kind ship`, `front` or `round`. Gear: `src/chars/gear/bake-piece.mjs`. Read its `notes`: they name what it was unsure of.
4. **Look.** `look.mjs`, and open the picture it makes. Check: upright, nose ahead, left and right match, brightness beside its sisters, no loose parts, no made-up back. Fix with `--flip`, `--gain`, `--white`, `--cut`. Read the engines' places off the grid in the back view.
5. **Into the repo.** The model's folder with a `README.md` (its steps and settings) and `source/`, its entry in the list, its doc, `NOTICE.md`, news in `home.js`, and a line in `docs/gaps.md` for what is not yet seen on a phone.
6. **Tests.** The page of its kind (`test-ships`, `test-builds` or `test-gear`), `test-model-kit` when a tool changed, and `node tests/check-lists.mjs`.
7. **Pull request.** Wait for the Browser tests check, then merge.
8. **Tell Phex** what it is, with a picture and a link to its page. Name each choice you made (name, set, weapons), so Phex can confirm it.

## Afterwards

Keep the raw model and the full-size pictures in the project files. Write anything new you learnt into `docs/model-kit.md`, and the service's limits into `sogni-3d.md`.
