# Last Man Standing: signing in with Google

Phex wants it "for having a single identity over different devices and a recovery option", and: "Multi Account playing
shall not be forbidden but I dont want them on the same binding". Phex on the rules below: "sounds solid" (2026-12-27).

`GOOGLE_CLIENT` in `server/lms/google.js` has our id, live since 2026-12-27. Empty, the game shows
nothing of Google; a server without a disk (Render, the dev server) shows nothing of it either.

| What | Where |
| --- | --- |
| Tickets, the number, who is who | `server/lms/google.js` |
| Is it really Google's answer? | `server/lms/google-token.js` |
| One account a player | `bind`, `unbind`, `byGoogle` in `server/lms/people.js` |
| The messages | `google`, `others` and `signin` in `server/lms/match.js`; `net.google`, `net.others` in `games/lms/net.js` |
| Players of this phone, with their keys | `games/lms/players.js`; `net.players`, `net.play`, `net.forget` in `games/lms/net.js` |
| In the game | the You tab of `games/lms/people-view.js`; `games/lms/sign-in.js` opens the browser |
| The page in the browser | `games/lms-signin.html` |
| Back into the app | `SignInLink.java` and `DiceActivity.java` in `android/shell`, the link in `android/lms`'s manifest; `lmsSignIn` in `games/lms/ui.js` |
| What we keep, for everybody to read, and the address to write to | `games/lms-privacy.html` |
| Tests | `server/test/google.test.js`, `tests/test-lms-google.html` (with a made-up Google) |

## The rules

- **One Google account is one player, one player has one Google account.** The server refuses a second one.
- **The same player everywhere.** Signed in on another phone or browser, that one gets the player's key, as with a
  recovery code ([people.md](people.md)). The one that plays last has the seat.
- **It is extra.** Guests and recovery codes stay; the code also helps who loses the Google account.
- **Several players are fine**: a guest, or another Google account for each.
- **The account already plays as somebody else**: the game says who, and that phone becomes that player on a second tap.
  When the guest there has neither a code nor Google, it says so and offers a code first. Players are never merged.
- **Switch player** (Phex: "how do i get from one account to rhe other?"): with Google connected, sign in with another Google
  account and the phone plays as that account's player; if it has none, it can start a new one (**choice**). Both stay safe with their own.
- **One tap back** (**choice**): the phone keeps the players used on it, up to eight, each with its key, and switches between
  them without the browser. A guest is on the list too. A key that opens nothing any more (signed out from another phone,
  deleted) goes off the list and the phone stays with the player it had. "Players on this phone" forgets one, on a second tap.
- **Another Google account for the same player**: disconnect, then connect the other one. Disconnecting takes two taps.
- **Sign out my other phones**: this phone gets a new key, every other phone's opens nothing any more. A recovery code
  and Google go on working. It works without Google too.

## How it goes

1. "Continue with Google" makes a ticket, tells the server and opens `lms-signin.html#<ticket>`: in the apps in the phone's
   own browser (Google allows no sign-in inside an app's web view), on the web in a new tab. So the site and all apps need
   one id at Google and no Google code of their own.
2. The page asks the server whose ticket it is, says the player's name and shows Google's button.
3. Google's answer goes to the server, which checks signature, sender, receiver, time and that it was made for this ticket.
   It keeps the account's number (`sub`) and nothing else.
4. The page gets a number of six digits. In the same browser the game picks it up by itself and the tab closes. In the app
   "Back to the game" opens `pointella-lms://signin/<number>` and nothing is typed; the number stands below it for a browser
   that does not open apps. An app without that link (`Android.signInLink`) gets the number to type.

**Why the number**: the link can be sent to somebody. Without the number, the sender's game would become the player of
whoever signs in there. A ticket lasts ten minutes and one sign-in, with five tries at the number (**choice**).
**Why not Android's account picker**: the key our apps are signed with is in this public repo, so anybody could build an
app that Google takes for ours.
**Why not Google Play Games** (Phex asked): it signs in by itself on Android, but is no account for the web, and needs a Play
developer account and a private signing key. An extra for the day the game is on the Play Store.
The page talks to the players' server only; `?server=` takes `.test` names, which exist nowhere, for the tests.

**Can codes be guessed?** (Phex asked.) A recovery code is 16 of 30 letters and digits (4 × 10^23 codes), the server keeps only
its hash and takes 60 tries a minute from all phones together, ten a connection: with a million players a hit takes
billions of years. The six digits work only for the player whose ticket it is.

Whoever holds a phone that has played as you can still play as you there, and disconnect Google. "Sign out my other phones"
ends that; on a borrowed phone, forget the player afterwards.

## How it looks

![The mock-up of the account page](../mocks/lms/google-account.jpg)

Phex on the first version: "guess it works but feels kinda unfinished". Since then (all **choices**):

- **Start screen**: a key on the faction's picture says "Sign in". Once the player is safe (Google or a recovery code) it
  has the name and a mint dot. The server says who you are with its `welcome`.
- **You page** (Phex on the version before: "needs to be cleaner and better visible" and "i still cant see the switch account
  it was there at start but not after"; of two mock-ups Phex picked A): a card with who you are and whether you are safe (mint, or amber for "Only on this
  phone"), and "Switch player" with the players of this phone and another Google account. Codes, other phones and what is kept are
  a page further. On a phone on its side the card stands beside the list, and the tabs share the top row with the ✕.
- **Waiting for the browser** and **Switch to ...?** are pages of their own, with one question each. The number has six boxes
  and goes off by itself at the sixth digit. "Stay" or the ✕ ends the waiting: the key to switch is there again. A number the
  browser still has is typed with "I have the number from the browser".
- **The page in the browser**: the game's logo, the player's name, Google's button; then a tick and the way back.

The link into the app is no way in for others: any page can open it, but only six digits get through, and the server takes
them only from the player whose ticket it was.

## How it was switched on

Done by Phex on 2026-12-27; again only for a new project, in the [Google Cloud console](https://console.cloud.google.com/auth/overview):

1. A new project, "Pointella". Google Auth Platform, Get started: app name "Pointella", a contact address, audience External.
2. Data access: add nothing. Audience: Publish app. The basic sign-in works without Google's review.
   Google shows our name and a logo on its page only after a check of the brand, for which the site has to be proven ours; that can come later.
3. Clients, Create client, Web application. Authorized JavaScript origin: `https://phexdsa-ui.github.io`. No redirect address.
4. The client id (`....apps.googleusercontent.com`) goes in `GOOGLE_CLIENT`; it is no secret. The client secret is not used: it
   stays with Google and never goes in the repo or a chat.

Then a release: the page the apps open is the released one.
