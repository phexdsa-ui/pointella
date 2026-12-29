# Words, times and numbers

`ui/text.js` is the one place for the game's words, times and numbers. It is the ground for the languages in the
[roadmap](roadmap.md); no language but English exists yet, so players see no difference.

## The text table

- The English text is the key: `t('Fleet {n}', { n: 2 })`. The code stays readable, and what has no translation shows in English.
- With a number: `tn(n, '{n} ship', '{n} ships')`. A language gives as many forms as it needs (Polish and Russian have three or four,
  Korean and Vietnamese one), under the first text.
- `setLanguage(id, table)` switches; `onLanguage(f)` tells who has to draw again.
- A window's fixed words (its HTML, the titles of its keys, its line of message) go through the table by themselves
  ([ui-patterns.md](../ui-patterns.md), "8b. A window"). Names and what people write never do.

## Times and numbers

Never written by hand in a view. `clock`, `countdown` and `left` are clocks, `span` is how long something takes, `wait` how long until
then, `ago` how long since, `when` a date. `num` groups the digits, `short` makes 12,345 to 12.3k, `far` is a distance. Where there is
little room, `span` and `wait` have `tight`. The words h, min, s and d go through the table, the decimal point follows the language.

## Still to do with the languages

- Texts put together in the code (most of `how.js`, `ui.js`, the ship and building texts, the server's messages) do not go through `t()` yet:
  very roughly 1,800 texts. They follow with the languages themselves, together with the translations.
- Which language a player gets, and where they choose it, is Phex's to say.

Test: `tests/test-text.html`.
