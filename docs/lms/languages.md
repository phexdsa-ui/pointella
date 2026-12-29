# Languages

Last Man Standing speaks English, German, French, Polish, Russian, Korean and Vietnamese. Phex: "we need languages. Korean, Polish,
French, German, Russian and Vietnamese as first" ([roadmap](roadmap.md), feature 1). The chat's Translate ([translate.md](translate.md))
is a different thing: it turns what players write.

## Which one a player gets

My choices, for Phex to confirm:

- the player's own pick, else the first of the phone's languages we have, else English;
- picked with the round key on the start screen (it shows `DE`) or the card in Settings. The pick stays on this device (`lms.language`);
- the page then loads again, so that nothing is left in the old language. Online you come back to your place, an offline match starts over;
- `?lang=de` tries one without keeping it. Test pages and our films stay English unless they ask.

Code: `games/lms/lang/pick.js` (a plain script in the page's head), `games/lms/language.js` (the key, the card, the choice).

## A new or changed text

**Every new text comes in all the languages, in the same pull request.** `node tests/check-lists.mjs` (the GitHub check) fails otherwise.

1. Write it in English through the table: `t('Fleet {n} is home', { n })`, with a number `tn(n, '{n} ship', '{n} ships')`. In
   `games/lms/` the two are called `txt` and `txn`. Words fixed in the page's HTML and in a window go through it by themselves.
2. `node tests/texts.mjs` says what each language misses or has too many; `--missing de` prints it as JSON.
3. Put the text into every `games/lms/lang/<id>.js`, under the English one. The gaps (`{n}`) and icons (`:ore:`) must be the same.
4. Is it on a button, a tab or under a disc? See "Does it fit".

Rules for the texts:

- Texts kept as data and shown with `t(line)` (the crew at the start, `src/story/repair-lines.js`) are named in `texts()` in `tests/texts.mjs`. A
  spoken line stays word for word in English there: its voice file is found by those words.
- Never glue a sentence together from pieces: other languages have another order. One text with gaps.
- The server's texts stay English on the wire; the page shows them through `inLang`, which finds the text and what stood in its gaps.
- Resources in small letters (`ore`) are the counted form (Polish and Russian: "5 rudy"), with a capital the name.
- Players are addressed informally (du, tu, ty, ты); Korean uses the friendly polite form.
- The same in every language: names of characters, planets, teams, fleets and Mercs, "Last Man Standing", the tester's report.

| English | German | French | Polish | Russian | Korean | Vietnamese |
| --- | --- | --- | --- | --- | --- | --- |
| fleet | Flotte | flotte | flota | флот | 함대 | hạm đội |
| mothership | Mutterschiff | vaisseau-mère | statek-matka | материнский корабль | 모선 | tàu mẹ |
| Wing | Geschwader | escadre | skrzydło | крыло | 윙 | phi đoàn |
| Darts, Lances, Wards | Darts, Lanzen, Wächter | Dards, Lances, Égides | Groty, Lance, Pancerniki | Дротики, Копья, Стражи | 다트, 랜스, 워드 | Phi Tiêu, Ngọn Giáo, Hộ Vệ |

## A new language

Its file in `games/lms/lang/` (copy one, `node tests/texts.mjs --missing <id>` lists the rest), its name in `NAMES` in `pick.js`, its
letters if the fonts lack them, a line in `tests/test-lms-languages.html`. The app takes the whole folder.

## The table (`ui/text.js`)

- The English text is the key, so the code stays readable and what has no translation shows in English.
- A language gives as many plural forms as it needs (Polish and Russian three or four, Korean and Vietnamese one), under the first text.
- An empty translation is allowed: a word the language does without.
- `lower(s)` is a word inside a sentence; German keeps its capitals.
- Times and numbers are never written by hand in a view. `clock`, `countdown` and `left` are clocks, `span` is how long something takes,
  `wait` how long until then, `ago` how long since, `when` a date. `num` groups the digits, `short` makes 12,345 to 12.3k, `far` is a
  distance. `span` and `wait` have `tight` for little room. The decimal point follows the language.

## Letters

Fredoka and Bungee have no Cyrillic and no Hangul, and Fredoka lacks letters of Polish and Vietnamese. `lang/letters-*.css` puts round
fonts under the **same two names**, so style sheets and canvases stay as they are (my choice): Baloo 2 for Polish and Vietnamese, Nunito
and Rubik Mono One for Russian, Jua for Korean. They load only for those languages, 350 KB for all, and are in the app. Their
`font-weight` must equal the one in `ui/brand.css`: with another range thin text came in the wrong font.

## Does it fit

Other languages are longer. `tests/text-fit.js` finds texts that are cut, wider than their button, over the edge or touching the next
word; `tests/test-lms-languages.html` runs it on the start screen, a battle and Settings in every language. For a word that is too long,
take a shorter word before a smaller size (German "Optionen" for Settings).

## Voices

The characters speak English in every language; their lines show in the player's. Phex asked (2026-12-29) whether languages with audio
should be separate packs: yes, one pack a language, downloaded once when a player picks it, like the models and the music
([resources.md](../resources.md)); texts always stay in the app. Not built. What it needs:

- a folder a language beside `src/chars/voices/<character>/`, with the mouth shapes of those recordings ([voices.md](../voices.md));
- a bundle a language in `android/tools/res-bundles.mjs`, fetched when `POINTELLA_LANGUAGE.id` is that language;
- the English recording where a pack lacks a line.

The opening's about ten lines are some 100 KB a language, all characters' lines some 15 MB. How well our voice tool speaks each
language has not been tried.

Tests: `tests/test-lms-languages.html`, `tests/test-text.html`, `tests/check-lists.mjs`.
