# Pointella design docs

What Pointella should look like and how its parts behave, written down from
the choices Phex made. Code tells you what is; these tell you what was
meant. Read the doc for the part you touch before changing it. Every pull
request keeps these true and extends them: what to update is listed in
[CLAUDE.md](../CLAUDE.md#design-docs-keep-them-growing).

| Doc | What it covers |
| --- | --- |
| [engine.md](engine.md) | Our own engine (`src/engine/`): the 3D view every page can start on, speed control, the picture back after lost graphics memory, which pages are on it, what comes next. |
| [brand.md](brand.md) | Palette, type, shapes, the `.pt-*` components, voice. For all UI. |
| [assets-app.md](assets-app.md) | Pointella Assets, the Android app that keeps the big files once for all our apps: how the others find it, hand over and fall back, what it deletes. |
| [ipad-app.md](ipad-app.md) | Pointella for iPad: one app that holds our games, films and tools as signed packs, its start page and the list that controls it, how it takes them, how it gets onto an iPad with AltStore, adding a game. |
| [launcher.md](launcher.md) | Pointella Launcher, the Android app with all our games, films and tools behind the iPad app's start screen: what it shares with the iPad, its screens and addresses, updates, tests. |
| [game-apps.md](game-apps.md) | Brawl, Gate Racer, Relic dealer and the eight tools (designers, Scene editor, Face tool, Lip tool) as Android apps of their own: what is in them, how the build finds their files, how to add one. |
| [resources.md](resources.md) | The apps' and the site's big files (3D models, music, the voice filter): downloaded once, checked by their hash, only changed ones again after an update; which stay in the APK. Pages and scripts as one signed set: an update without an install, and its key. |
| [icons.md](icons.md) | The game's one icon list: every icon by key (controls, tabs, text), its colours and use; rules (coloured parts, no emoji, resources as icon + colour in all texts). |
| [start-page.md](start-page.md) | The start page: its sections and tabs, the news grid, the test tabs, Run and its states. |
| [characters.md](characters.md) | Characters in dots: the 3D heroine, her strong lines, how she blinks, talks and takes moods, how a character is baked; models made with Tripo, the rigged characters page, the shared moves and the staged fight, the Face tool, the talking frame and faces that talk (the engine's face rig on the characters: jaw, mouth shapes, moods while talking) and the resource tests. |
| [gear.md](gear.md) | What the characters can wear: five slots, 23 pieces, colour schemes, all built on the Characters page (Outfit key); your commander in Last Man Standing's Hangar, how gear is earned, how others see your commander; how a piece and a colour map are made. |
| [designer.md](designer.md) | The Character designer: gear dragged, turned and resized on the body, how a hand holds a thing, all moves checked for what goes through the body; the characters' stories written there; its settings file. |
| [ship-designer.md](ship-designer.md) | The Ship designer: a ship from parts that snap together, shaped, painted, flown and tried in a fight; its file, and how the finished models are made from it. |
| [system-designer.md](system-designer.md) | The System designer: a star system of Last Man Standing shaped by hand: planets, belts, what there is to gather, lairs, places and stories; its check, its file, and how an AI helps. |
| [interior-designer.md](interior-designer.md) | The Interior designer: a station's five rooms in solid 3D with dots on them, 23 things to furnish them, ship levels, and the check of what stands in the way. |
| [studio.md](studio.md) | The Pointella studio: a PC program with toolbars, a live preview and the real Claude Code as its console; the file and the desk all tools share. |
| [galaxy-designer.md](galaxy-designer.md) | The Galaxy designer: the whole galaxy looked at in four styles (dots, realistic, neon, and a tactical map in sectors), adjusted and extended by hand, what lies in the void, ideas from Claude taken one at a time, what its check knows, its file. |
| [voices.md](voices.md) | The characters' real voices: every line spoken ahead of time by Qwen3-TTS (free, open) in each one's own voice and the line's mood (one acted take a mood), small files the lip sync follows; the Lip tool that fixes a mouth shape by hand; the voice list, the Voice pill, making the files again. |
| [music.md](music.md) | The background music: Phex's four picks (Chill, boss, Rift Breach, the fight), when each plays, the Music switch, how a loop goes round with no gap, making a new one, its licence. |
| [opening-film.md](opening-film.md) | The films played live: Last Man Standing's opening from the whales to the whales, the short before the first fight against players, the pirates' short for later: their story, how they tell, shot lists, sound, how the game calls them. |
| [films.md](films.md) | All our films on one shelf: the page, the Pointella Films app, and the way straight to the dance as Ivan. |
| [concert-film.md](concert-film.md) | The New Year's concert: our characters as an orchestra in a golden hall, played live from the notes of its music. |
| [new-year-film.md](new-year-film.md) | The New Year film: a party on the fun planet, played live, with a turn for the viewer at the end: its story, the fairground, disco light, guests, fireworks, sound. |
| [intro.md](intro.md) | The pirates' story "Nothing personal" as an intro played live, with headlines and explanations: its script, the sets (station hall, space), the fight crew against pirates, how to add a chapter. |
| [story-scene.md](story-scene.md) | Story mode: draft of the scene generator (wide screen, two framed people bottom left and right, their talk in a chat log between them, ships flying behind, fighting one of the game's monsters, or two team fleets turning on a core boss, the vault, also as a timed story with a retreat), the pirates' live shot (one picture of a film, drawn live), and the scene editor: writing the talk, picking people, moods and ships, the file, lines from an AI. |
| [promo.md](promo.md) | The promo played live (`games/promo.html`): a trailer made of the real pages, the shot list, the player, the page clock that holds a shot until its cut. |
| [cards.md](cards.md) | The cards page: a 3 x 3 card for every fleet and one long picture with all models, and when to make them again. |
| [ships.md](ships.md) | Ships: textured models from pictures with glowing dot highlights on top; how a ship is made from a view sheet with Tripo, or from one picture with Sogni. |
| [model-kit.md](model-kit.md) | From a picture to a ship, building or gear piece in the repo: the tools (`tools/model-kit`), the steps, what was tried; a character model of your own from a picture or words (`character.mjs`). |
| [beasts.md](beasts.md) | Monsters and space whales: nine moving 3D models, their page and how they swim and fight on the map. |
| [blender.md](blender.md) | How stations and other hard, repeating things are built in Blender by script: the pieces, the textures, the light copy for the map. |
| [builds.md](builds.md) | Buildings: station, turret, warp portal, drill and a wrecked ship as textured models with glowing dots, and their page. |
| [ui-patterns.md](ui-patterns.md) | How the controls are built (tokens, markup, CSS, `create...()` modules, tests) and the shapes to pick from (disc, arc, ring round a spot, pill, panel, tab, key, viewer page); how to add a HUD part. Read before adding a control. |
| [rings.md](rings.md) | The ring menus, of the dice table and of the floater and singer (https://github.com/phexdsa-ui/pointella-floater): floater ring, singer ring, center rings (tap / hold the middle), dice rings. |
| [playfield.md](playfield.md) | The dot-field ground under the dice table and the mini-games. |
| [dice-table.md](dice-table.md) | The 3D dice table: what it is for, rules Phex set, looks, the tower head. |
| [brawl.md](brawl.md) | Brawl, the 3D fighting game with taps and swipes: the steps to it, the controls, how one move goes into the next. Built: fights against the computer, hypers, ships, gear. |
| [relic.md](relic.md) | Relic dealer: Ivan sells junk as treasure; the rules of a deal, the faces, the files; the workshop, where one makes junk and customers. Built: a day of five customers. |
| [gate-racer.md](gate-racer.md) | Gate Racer: ships race through gates and rifts, steered by sliding the thumb: the course, the rules, the rivals, the picture. Built: one course to try. |
| [lms/roadmap.md](lms/roadmap.md) | Last Man Standing: Phex's roadmap: 15 features in Phex's words (languages, flags and rallies, events, points and credits, missions, badges, scouting, combat logs), Battle and Rift Breach as apps of their own, the order of work. Read before starting new game work. |
| [lms/rules.md](lms/rules.md) | Last Man Standing: Phex's rules and the choices made to fill the gaps. |
| [lms/start-screen.md](lms/start-screen.md) | Last Man Standing: the start screen: Chill first, Battle and Breach as tabs, the twelve factions, the Offline switch, how to play for each game. |
| [lms/news.md](lms/news.md) | Last Man Standing: the Pre-Alpha notice, the News tab, whose words they are and how to add news. |
| [lms/logo.md](lms/logo.md) | Last Man Standing: the logo in the four team colours, its film, how it plays on the start screen and how to record it. |
| [lms/star-system.md](lms/star-system.md) | Last Man Standing: the chill world's star system (sun, orbits, turning belt) and Phex's roadmap to a galaxy. |
| [lms/system-3d.md](lms/system-3d.md) | Last Man Standing: your star system live in 3D, with every order of the flat map: the 3D key beside the minimap, what it shows, how you play in it, the planets' shadows, how it opens. |
| [lms/economy.md](lms/economy.md) | Last Man Standing: the chill world's economy: resources, player and team banks, energy teleport, build sites, convoys, structures, command and logistics, pirates. |
| [lms/levels.md](lms/levels.md) | Last Man Standing: structure levels 1 to 3, the ⬆ Upgrade key, what each level costs and adds. Built. |
| [lms/missions.md](lms/missions.md) | Last Man Standing: the missions: the daily set, missions for points, daily elite and weekly legend. |
| [lms/whales.md](lms/whales.md) | Last Man Standing: the space whales, where they swim and how you feed them. |
| [lms/planets.md](lms/planets.md) | Last Man Standing: lair guards (built), the planet card (built: tap a planet), the suppression network and the planet upgrades (built). |
| [lms/galaxy.md](lms/galaxy.md) | Last Man Standing: the chill galaxy (400 systems, four spiral arms, zones, lanes, barriers, the core and the vault); built: the view (`?galaxy`), the tactical map with its Grid key, online systems, discovery, zones in play and the walls and the core's ancient structures (steps 1 to 4a). |
| [lms/built.md](lms/built.md) | Last Man Standing: draft of the 🏗 page: what you or your team built, one system at a time with a picker for the others, 3D dot models, numbers, actions, Watch and Jump. Built (all four steps): the system you are in, Repair, Defend, Take down, the sheet of your team's systems online, Watch. |
| [lms/rift-breach.md](lms/rift-breach.md) | Last Man Standing: Rift Breach, a third mode (playable offline, online next): two teams left against right on a long mirrored map, rift anchors to take, motherships teleport to them, the goal is the other HQ. |
| [lms/crew.md](lms/crew.md) | Last Man Standing: the stories of nine of the crew, Future says once a day who wants to talk, friend levels, how to add a story. |
| [lms/market.md](lms/market.md) | Last Man Standing: the Market: Ivan sells your junk for Dot Coins, counted by the server, and the trading post. |
| [lms/fairs.md](lms/fairs.md) | Last Man Standing: the four fairs at the galaxy's edge where the mini-games are, the ferry, their boards, how to add a game, the race for real, the Arena online, Rift Breach to watch. |
| [lms/own-things.md](lms/own-things.md) | Last Man Standing: limits of your own, three drills a deposit, decay, repair, taking over, the mails about it. |
| [lms/crew-gear.md](lms/crew-gear.md) | Last Man Standing: commander, seats, trees, gear, docking, ranks and promotions, flagships and their ways, the skills you tap. |
| [lms/profile.md](lms/profile.md) | Last Man Standing: Dot Coins and points under the clock, badges, power, the profile page; how the server gives and takes coins. |
| [lms/depot.md](lms/depot.md) | Last Man Standing: the Depot, one page with a tab for every kind of thing you own, how to add a kind, and the junk in treasures. |
| [lms/wings.md](lms/wings.md) | Last Man Standing: draft of Wings (player groups in a team), their optional showcase hall systems on the safe island with deep customization, and treasures analysed at the hall for Wing, mothership, flagship and fleet looks. Built: Wings, names and tags, the Wing page and Wing chat (step 1); the hall model and its editor, `?hall` (step 2); treasures opened at the hall, looks and the Hangar, `?hangar` (step 4a); the overview and the Wing's notices. |
| [lms/guard.md](lms/guard.md) | Last Man Standing: The Aerie Guard, each faction's own army in Chill: where its patrols fly, whom they help, how they look |
| [lms/mercs.md](lms/mercs.md) | Last Man Standing: draft of Mercs: up to 3 bot crews hired at the Aerie's Merc dock and called for one mission at a time in the chill galaxy (hourly rent, missions with 10-minute breaks, no ship regrowth in a mission, looks). Built: rules, the crews' brain, the Mercs page, the looks, the Aerie in the galaxy, online. |
| [lms/testers.md](lms/testers.md) | Last Man Standing: testers: the code (1234) that gives the badge, where the badge shows, the Tester tab (bug reports to the server, game speed, a full bank, the preview). |
| [lms/repair-start.md](lms/repair-start.md) | Last Man Standing: the start of Chill for a new player, repairing the mothership in eight guided steps: what each asks and wakes, the crew's lines, who gets it, the rules behind it. |
| [lms/opening.md](lms/opening.md) | Last Man Standing: the chill opening scene: the first time someone picks Chill, about 46 s in their own galaxy and home system (galaxy, home, gather, build, pirates warping in, further in, your turn) with the cast talking in a chat (their textured models' heads and the new ships in live 3D), Skip, Replay in the guide. Built offline; online not tried on the real server. |
| [lms/people.md](lms/people.md) | Last Man Standing: who the players are for the server: name and number, keys, the recovery code, what is kept on the server's disk and its backups. |
| [lms/google.md](lms/google.md) | Last Man Standing: signing in with Google: one account a player, the page in the browser, why there is a number, signing out other phones, how it was switched on. |
| [lms/friends.md](lms/friends.md) | Last Man Standing: friends (who sees what of you), the blacklist and reporting a player. |
| [lms/mail.md](lms/mail.md) | Last Man Standing: mail (one chain a player, the Wing, cards with keys, what happened while you were away, news), its limits, what the server keeps of a player and Delete my data. |
| [lms/translate.md](lms/translate.md) | Last Man Standing: the chat in your language: Microsoft Translator on the server, the phone itself when that can't, the free amount, the key. |
| [lms/languages.md](lms/languages.md) | Last Man Standing in seven languages: which one a player gets, how a new text or language goes in, letters, does it fit, voice packs later. Read before adding any text to the game |
| [lms/events.md](lms/events.md) | Last Man Standing: events for everybody and for a Wing: yes, maybe, no, invitations, the countdown and the mail when one starts. |
| [lms/coordinates.md](lms/coordinates.md) | Last Man Standing: coordinates: every system's sector number, a spot's numbers, the card of a spot, coordinates in the chat that take you there, places you keep. |
| [lms/battles.md](lms/battles.md) | Last Man Standing: a fight's centre on the map, what a tap on it offers (join, speed join, view, retreat, cancel) the running fight in 3D with your fleets at its side, and the battle simulator (two to four sides) in the Aerie and as its own app. |
| [lms/pooled-battles.md](lms/pooled-battles.md) | Last Man Standing: a test of pooled maths for battles with thousands of fleets (join, tick, final transformation, leave), in the battle simulator only, and how it compares with today's rules. |
| [lms/flags.md](lms/flags.md) | Last Man Standing: flags on the map: your own, events with their time, teleport places, the target, Defend; your fleets in formation; rallies and their leaders. |
| [lms/hud.md](lms/hud.md) | Last Man Standing: the HUD as one part (`hud.css`, `hud.js`), the layout check over every size and state, the pictures script. |
| [lms/inside.md](lms/inside.md) | Last Man Standing: the rooms of your mothership, opened from your frame over the running game, to walk through and furnish; your ship's level, 1 to 15, earned in Chill, which opens them. |
| [lms/model-ships.md](lms/model-ships.md) | Last Man Standing: the ships on the map in real 3D from light versions of their models (three fleets a team to choose from), slanted over the flat map, turning. Built: motherships, flagships, fleets, convoys, pirates and buildings. |
| [lms/performance.md](lms/performance.md) | Running 400 motherships smoothly: what was measured, what was fixed, what comes next. |
| [lms/online-server.md](lms/online-server.md) | The multiplayer server plan: architecture, protocol, hosting, milestones. |
| [lms-render.md](lms-render.md) | Last Man Standing: live and newest, how to release, the Render server. |
| [lms-vps.md](lms-vps.md) | Last Man Standing: the players' game server on OVH: setup, deploys on every release, what it measured. |
| [names.md](names.md) | Real names stay out of the repos: the check before each commit and on GitHub, where the names come from, what to do when it stops one. |
| [testing.md](testing.md) | Where the test pages run: on GitHub for every pull request and every night, on a computer, on the phone. |
| [fresh-files.md](fresh-files.md) | The site always loads one build's files: the deploy stamps every code URL with the build, the start screens say Old files · reload. |
| [app-updates.md](app-updates.md) | How every APK checks for, shows and installs its update, and restarts after it. |
| [mocks/README.md](mocks/README.md) | The mock-ups Phex picked from, by subject. |
| [gaps.md](gaps.md) | The task list: open leftovers from finished work, and what was solved. |
| [discord-server.md](discord-server.md) | Our Discord server: the bot that sets it up from one file, keeps it that way, moderates, hands out roles and posts the news; how to change it, post, and set it up. |
| [release-notes.md](release-notes.md) | What players get with each Last Man Standing release, and what is ready for the next one. |

Older docs: [superpowers/](superpowers/) has the first plans and specs from 2026-12-07.
