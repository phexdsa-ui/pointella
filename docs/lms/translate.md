# Last Man Standing: the chat in your language

Phex, on pictures of the game their players know: "bottom for auto translation on/off". On a card (2026-12-29) Phex picked Microsoft
Translator, then: "can we have a fallback to the players mobile?" Page `games/lms/translate.js`, server `server/lms/translate.js`, app
`android/lms/.../PhoneTranslate.java`; tests `tests/test-lms-translate.html`, `server/test/translate.test.js`, `PhoneLanguageTest`.

## What a player sees

- **Translate** stands at the bottom of the chat's side under Groups, with On or Off. It is off at first and kept on the phone (**choice**).
  It shows only online, and only when the server or the phone can translate.
- On, what others write turns into the phone's language, in every channel and in group chats, the newest 40 lines at once and then each new one.
  Your own lines and what the game says stay. Coordinates stay keys.
- Under a translated line a small "Translated from German" goes back to the words as written, and again to the translation.
- When nobody can translate, the line stays as written and a pill says so once.

## Who translates

1. **The game's server** asks Microsoft Translator, when it has a key.
2. **The phone**, when the server says no (no key, the free amount used, the service away) or does not answer in ten seconds:
   - **Our Android app**: Google's ML Kit on the phone. It fetches a language the first time, about 30 MB, only over Wi-Fi (**choice**).
   - **Chrome**, on a computer from 138 and on Android from 161: the browser's own translator. A browser fetches a language only right after a tap,
     so the line turns after the next tap anywhere.
3. Other browsers (Firefox, those on iPhones) have none: the line stays as written.

The phone's translations are simpler: they go through English.

ML Kit's code makes the app bigger, about 25 MB instead of 10. The app carries it for the two kinds of processors phones have, packed (**choice**:
a computer with an Intel processor that runs Android apps may refuse the app). With all four kinds, unpacked, it was 77 MB (2026-12-29, PR 648);
the APK build fails when the app gets over 30 MB.

## It never costs anything

`TRANSLATE` in `server/lms/translate.js` holds the numbers (all **choice**). Microsoft's free tier has 2 million characters a month, counted for every
language asked for.

- The server counts, keeps the count on its disk and stops at 1.9 million; next month it goes on. Take the tier **F0**: it can't charge anything.
- A text is asked for once a language and remembered (the newest 4,000).
- 60 questions a minute and 20,000 characters a day a person. Only what somebody really said on this server is asked for.
- After a refusal the service is left alone for ten minutes, after no answer for one.

## The key

- Never in a chat or a file. It goes into the repo's secrets: `TRANSLATE_KEY`, and `TRANSLATE_REGION` with the resource's location as Azure
  writes it for programs (`westeurope`). Settings, Secrets and variables, Actions.
- The next release puts both on the server (`live.yml`, `server/vps-deploy.sh`: through the ssh pipe into `~/translate.env`, readable by `lms` only);
  without the secret the server keeps what it has. Its log says `[translate] on`.
- **Translator key** (`.github/workflows/translate-check.yml`, `server/translate-check.mjs`) asks Microsoft for two lines with it: run it by hand after a new key.

## What leaves

Only the text and the language go to Microsoft, from our server: not who wrote it, not who reads it. Microsoft says it does not store these texts or
train on them. On the phone the text stays there. `games/lms-privacy.html` and the You tab say so. The log holds neither texts nor the key.
