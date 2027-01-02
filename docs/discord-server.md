# Our Discord server

Phex: "I actually want the server be administrated and setup automated", and on where it runs: "we got a server rented so
the 'runs somewhere' should be covered". So a bot of our own sets the server up from one file and looks after it. It runs on
the OVH server beside the game ([lms-vps.md](lms-vps.md)), needs no library and no other company's service, and costs nothing more.

(The floater's Discord ring is something else: [discord.md](https://github.com/phexdsa-ui/pointella-floater/blob/main/docs/app/discord.md).)

## What it does

- **Sets the server up** as `server/discord/layout.js` says: groups, channels, who may read and write where, roles, the
  server's picture (`server/discord/icon.png`) and safety settings, AutoMod rules, the fixed posts (Welcome, the Pre-Alpha text, Rules, Pick your roles).
- **Keeps it that way.** Every hour and after every deploy it compares and puts back what differs. So a channel's name or topic
  is changed in the file, not in Discord. What the file does not name it leaves alone, and it never deletes anything. The order of
  the channels is set once; move them by hand as you like.
- **Moderates** through Discord's own AutoMod, which works even when the bot is off: spam, slurs and sexual content, more than six
  mentions (ten minutes of silence), invites to other servers. What was blocked is shown in `#alerts`.
- **Gives roles** by a tap in `#pick-your-roles`: News, Looking for a team, Tester. Moderators are picked by Phex, by hand.
- **Posts the news**: every file in `server/discord/posts/` ([News](#news)), after Phex saw it in
  `#news-preview` and tapped **Publish**. A post rings the News role once.
- **Says how many play**: Phex types `/players`, and only Phex sees the answer: who is online now as a number, and for 14 days the
  active players and the most at once. It asks the game's server on the same machine ([lms/testers.md](lms/testers.md#player-numbers)).
- **Tells what it did** in `#bot-log`, which only moderators see.

A new server (only Phex and the bot on it) is set up as soon as the bot joins. On a server with people nothing changes until Phex
types `/setup` there, sees the plan and taps **Do it**. If the server changed in between, it shows the new plan instead. On a
server that does not belong to the bot's owner it does nothing.

All names, texts, limits and rules in the layout are choices made while building, for Phex to confirm.

## Phex and friends

Phex: "a Phex and friends section and a role for those. general chat and i guess for ideas a thread based one". A group only people with
the role **Friends** see: `#friends-chat`, and `#friends-ideas`, a forum where each idea is a post with its own talk. Phex gives the role
by hand (hold a name, Roles). Moderators do not see the group unless they are Friends too (a choice made while building).

The names of the group and the role are only first names (`renamed` in the layout): rename them on the server and they stay. So a
player's name or tag can stand there without being in this public repo.

If Discord refuses a forum because the server's Community features are off, `#bot-log` says so, the bot tries again every hour, and the
forum appears once Phex switched them on (Server settings, Enable Community).

## The test section

Phex, on the Interior designer: "on discord test section the tool needs a channel to chat and one to post the actual state and link". So the group
**Test section** has two channels a tool: `#interior-designer` to talk, and `#interior-designer-state` with one post by the bot: what works,
what is open, the link. Everyone sees them (a choice).

A tool is one entry in `server/discord/tools.js`; another tool gets its pair with another entry. **A pull request that changes what a tool can
do changes its entry too**, with the date; the bot then rewrites the post and rings nobody.

**Google login** (Phex: "make on discord the 2 channel login section and post all those screenshots there") is such a pair too:
`#google-login` to talk, `#google-login-state` with how it works in seven pictures, from Phex's phone. An entry's `pictures` are files in
`server/discord/posts/`, squares of 1200 so that Discord cuts nothing off. **Email addresses, account names and sign-in numbers are covered
before a picture goes into this repo**: it is public, and so is its history.

## Changing something, posting something

- A channel, role, rule or fixed text: edit `server/discord/layout.js` and merge. `key` never changes, names may.
- News: see below.

## News

Phex on what a post is: "Post should be usually: in game pictures, some clip, some short text". So a post is one message: a title, a short
text, pictures and a clip shown big under it, buttons. It is a file `server/discord/posts/<date>-<subject>.md` with its pictures and clip beside it:

```
# Title
picture: fight.jpg | What it shows
clip: fight.mp4 | What it shows
button: Play | https://...

Short text, at most 600 letters. <#lms> links the channel with that key.
```

- **Every post links our videos.** Phex: "somehow the youtube links are missing [...] in the discord news". Has the story a film on YouTube (public, not private), it
  gets a button `Watch the film | https://youtu.be/<id>`; a post without one gets the button "Our videos on YouTube" by itself. So does the Welcome post.
- Pictures are JPEG, at most 1920 wide; a clip is MP4 (H.264), 10 to 20 seconds, 1280 x 720, about 8 MB (Discord takes 20 MB a file). Real pictures of
  the game: `tests/hud-shots.mjs` for the map, frames of the battle film for the fights.
- **A release** has `release-<number>.md`, the number its heading has in the [release notes](release-notes.md). It is written with those notes and
  waits until `live` has them; a server test fails while the newest release has none.
- **Nothing goes out without a yes.** Phex: "can we plan an internal only staging post for human validation inbetween?" Merging a file shows the
  post in `#news-preview`, which only staff sees, exactly as it will look, with a **Publish** button that only the server's owner can use. The
  tap puts it into `#news` and rings the News role.
- A changed file or picture is shown there again; the button then changes the post without ringing. A preview deleted by hand is dropped until its
  file changes. A post deleted in `#news` stays away.
- A release's preview is there before the release; its button works once players have it.
- The site leaves the folder out (`pages.yml`): it is near its 1 GB.

## Setting it up, once

1. Phex makes the Discord server (Create My Own), and an application with a bot at `discord.com/developers/applications`.
   No privileged intents are needed. With two-factor login required for moderators, Phex's own account needs it too.
2. The bot's token goes into the repo's secrets as `DISCORD_TOKEN`, never into a chat or a file.
3. Run the workflow **Discord** (`discord.yml`). Its log ends with the link that adds the bot to a server.
4. Phex opens that link and picks the server.

The bot asks for what it uses and for what the Moderator role gets (Discord lets a bot hand out only rights it has), not for
Administrator. That is also why Discord's "Community" features stay off: switching those on needs Administrator.

## How it runs

- `discord.yml` runs `server/discord-deploy.sh` after a change on `main` and after a release: the code goes to
  `/home/lms/discord/app`, the token to `/home/lms/discord/env`, what it remembers stays in `/home/lms/discord/data`.
- It is a service of its own (`server/discord/discord.service`): at most a quarter of one core and 200 MB, below the game's priority, and
  Node lets it read only its own folder and write only its data. A deploy of the bot does not touch the game, nor the other way round.
- The workflow's log is public, so it shows only numbers. Reasons: `#bot-log`, or
  `ssh lms@158.69.0.205 journalctl --user -u discord -n 50`.
- A wrong or changed token stops it for good; a new one goes into the secret, then run the workflow again.
- To stop it: `ssh lms@158.69.0.205 systemctl --user disable --now discord`.

Tests: `server/test/discord.test.js` runs the bot, also as the service starts it, against a pretend Discord (**Checks** on GitHub).
