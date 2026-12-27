# Last Man Standing: signing in with Google

Phex wants it "for having a single identity over different devices and a recovery option", and: "Multi Account playing
shall not be forbidden but I dont want them on the same binding". Phex on the rules below: "sounds solid" (2026-12-27).

`GOOGLE_CLIENT` in `server/lms/google.js` has our id since 2026-12-27; it goes live with the next release. Empty, the game shows
nothing of Google; a server without a disk (Render, the dev server) shows nothing of it either.

| What | Where |
| --- | --- |
| Tickets, the number, who is who | `server/lms/google.js` |
| Is it really Google's answer? | `server/lms/google-token.js` |
| One account a player | `bind`, `unbind`, `byGoogle` in `server/lms/people.js` |
| The messages | `google`, `others` and `signin` in `server/lms/match.js`; `net.google`, `net.others` in `games/lms/net.js` |
| In the game | the You tab of `games/lms/people-view.js`; `games/lms/sign-in.js` opens the browser |
| The page in the browser | `games/lms-signin.html` |
| What we keep, for everybody to read | `games/lms-privacy.html` |
| Tests | `server/test/google.test.js`, `tests/test-lms-google.html` (with a made-up Google) |

## The rules

- **One Google account is one player, one player has one Google account.** The server refuses a second one.
- **The same player everywhere.** Signed in on another phone or browser, that one gets the player's key, as with a
  recovery code ([people.md](people.md)). The one that plays last has the seat.
- **It is extra.** Guests and recovery codes stay; the code also helps who loses the Google account.
- **Several players are fine**: a guest, or another Google account for each.
- **The account already plays as somebody else**: the game says who, and that phone becomes that player on a second tap.
  When the guest there has neither a code nor Google, it says so and offers a code first. Players are never merged.
- **Another Google account**: disconnect, then connect the other one. Disconnecting takes two taps.
- **Sign out my other phones**: this phone gets a new key, every other phone's opens nothing any more. A recovery code
  and Google go on working. It works without Google too.

## How it goes

1. "Continue with Google" makes a ticket, tells the server and opens `lms-signin.html#<ticket>`: in the apps in the phone's
   own browser (Google allows no sign-in inside an app's web view), on the web in a new tab. So the site and all apps need
   one id at Google and no Google code of their own.
2. The page asks the server whose ticket it is, says the player's name and shows Google's button.
3. Google's answer goes to the server, which checks signature, sender, receiver, time and that it was made for this ticket.
   It keeps the account's number (`sub`) and nothing else.
4. The page shows a number of six digits. In the same browser the game picks it up by itself; in an app it is typed.

**Why the number**: the link can be sent to somebody. Without the number, the sender's game would become the player of
whoever signs in there. A ticket lasts ten minutes and one sign-in, with five tries at the number (**choice**).
**Why not Android's account picker**: the key our apps are signed with is in this public repo, so anybody could build an
app that Google takes for ours.
The page talks to the players' server only; `?server=` takes `.test` names, which exist nowhere, for the tests.

Whoever holds a phone that plays as you can also disconnect Google there. "Sign out my other phones" ends that.

## How it was switched on

Done by Phex on 2026-12-27; again only for a new project, in the [Google Cloud console](https://console.cloud.google.com/auth/overview):

1. A new project, "Pointella". Google Auth Platform, Get started: app name "Pointella", a contact address, audience External.
2. Data access: add nothing. Audience: Publish app. The basic sign-in works without Google's review.
   Google shows our name and a logo on its page only after a check of the brand, for which the site has to be proven ours; that can come later.
3. Clients, Create client, Web application. Authorized JavaScript origin: `https://phexdsa-ui.github.io`. No redirect address.
4. The client id (`....apps.googleusercontent.com`) goes in `GOOGLE_CLIENT`; it is no secret. The client secret is not used: it
   stays with Google and never goes in the repo or a chat.

Then a release: the page the apps open is the released one.
