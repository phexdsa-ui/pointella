// Last Man Standing online, the page's side: one WebSocket to the server
// (server/lms/main.js) and a copy of the game that follows it (sync.js).
//
//   const net = createNet({ url, onLobby, onStart, onSay, onLost });
//   onLobby(matches, chill, galaxy, teams)   in no match: the open ones [{ id, size, mode, people, min }] (min: minutes played, null: filling;
//                       mode: 'rift' for Rift Breach, else none);
//                       chill: how many people are in the chill world; galaxy: in the galaxy, teams: of each team there
//   net.quick(name, size, mode)  net.make(name, size, mode)  net.join(name, { id } or { code })   mode: 'rift' for Rift Breach
//   onStart(net)        in a match, or at another seat of it: net.g is the game, net.pid your seat
//   onChat({ to, pid, name, text })   a chat line (your own too); to: 'match', from anyone in it, or 'team'
//   onSeat(p, was)      a person took or lost seat p; was: { name, bot } before
//   onSay(text)         something for the player to read
//   onStatus(st)        the connection: { state: 'connecting' | 'online' | 'waiting', tries, since } (since: ms of
//                       performance.now() when it was last online or first tried); quiet: retries are told here
//                       only, not by onSay (the galaxy: Phex found a pill every 2 s "needs a better solution")
//   onLost(why)         it is over for good (wrong version, server full)
//   net.ready()         a tick is waiting; net.step() plays it
//   net.pump()          every frame: commands due now; asks for the whole game when far behind
//   net.rate()          how fast to play: a little faster when ticks pile up
//   net.chill(name)     into the chill world: no teams to fill, no end, come and go. net.mode: 'chill' there, else null
//   net.room            { code, host } code: null in a quick match; host: the seat that starts it
//   net.left()          seconds until the match starts, null: when the host says so
//   net.chat(text, to)  to: 'match', everyone in it, or 'team' (the default); false: not connected
//   net.go()  net.team(t)  net.again()  net.leave()   leave: back to the lobby
//   net.rename(name)    a new name for your seat, in a match (the server tells everyone)
//   net.close()         hang up; the seat stays yours for a while
//   testers (docs/lms/testers.md): tester() gives the code this phone keeps, sent with every hello; onTester(ok) the
//                       server's answer (false: the code is wrong there: the page takes the badge off);
//                       net.tester(code) shows a new code ('' takes the badge off); net.testers: the seats wearing
//                       the badge; net.report(text) a tester's bug report (false: not connected), onReported(n)
//   net.galaxy(name, team)  into the chill galaxy (docs/lms/galaxy.md): the system you were last in, else your
//                       arm's home; team: the faction chosen on the start screen (another one than before moves you to
//                       its island), none: as the server has it; net.arm: the team it has for you, null: none yet; net.sys: the system you are in, net.gal: the galaxy (galaxy.js), null outside;
//                       net.explore: jumps go anywhere for nothing; g.jump(pid, to) takes you to another system
//   onWhere(here)       in the galaxy: [[system, people], ...] for every system with people in it
//   net.found           in the galaxy: a Set of the systems you know (discovery, each their own); net.lit: a beacon lights the core for your team
//   onFound({ sys })    you found a new system
//   net.jumpOf(to)      { why } it can't be, else what the jump is: {} or { fresh, lit } (travel.js; the server decides)
//   net.opened          in the galaxy: a Set of the walls open for you (walls.js): your team's and your own Warden line; onOpened({ wall, by, mine })
//   net.war             in the galaxy (step 4b, war.js): { war: [score a team], prizes: Map(system -> team) }; onWar(net.war),
//                       onPrize({ sys, team }) a prize system changed hands; a beaten mothership is sent home (onSay)
//   net.built(sys)      the 🏗 page (docs/lms/built.md): asks for your team's systems with something built and sys's
//                       structures; onBuilt({ systems, shown })
//   net.fights()        asks for your team's fights in all systems; net.fought: { at, winged (you are in a Wing), list: [{ sys, ...warOf (fights.js) }] }
//   net.watch(sys)      👁 Watch: a copy of another system's game that follows it, without moving; onWatch(w)
//   net.watched         { g, rep, sys } while watching, else null; net.unwatch() stops
//   net.arena(m)        Brawl for two (games/brawl/net.js): { do: 'look' | 'unlook' | 'seek' (who, wear) | 'leave' | 'ready' | 'in' (m) | 'watch' (id) }; onArena(m)
//   net.race(m)         the race for everybody (games/race/meet.js, docs/lms/fairs.md): { do: 'look' | 'unlook' | 'join' (fleet, colour) | 'leave' | 'at' (r) };
//                       onRace(m): { do: 'grid' | 'go' | 'at', ... }, for a follower of meet.js
//   net.stand(m)        Rift Breach to watch at the Stadium (server/lms/stand.js): { do: 'look' | 'unlook' | 'watch' (id or 'house') }; onStand(m): the
//                       matches; the match itself comes as a watched game with stand: true
//   net.stepWatch()     every frame while watching: plays its ticks
//   net.wing(m)         the Wings (docs/lms/wings.md): m null asks for the Wing page, else { do, ... };
//                       onWing({ mine, list, applied }); net.tags: Map(pid -> Wing tag) of the people in your match
//   net.treasure(m)     step 4b, your looks on the server: m null asks for them; { do: adopt|analyse|take|stop|wear|buy, ... };
//                       onLooks({ looks, got }) (also at a start: net.looks), onAnalysed({ kind, id }); net.decos: Map(pid -> deco)
//   net.commander(m)    who you are (commander.js packCommander); others' in net.cmds: Map(pid -> { who, gear, scheme, glow, crest }),
//                       at a start onLooks has yours as the server knows it (commander)
//   net.tellShips()     the ships you picked (opts.myShips(team) -> a fleet of fleets.js), also sent at every start; others' in net.ships: Map(pid -> fleet)
//   net.market(m)       Ivan's day at the Market (server/lms/market.js): { do: 'open' } or { do: 'sale', id, n, topic, tone, price }; onMarket({ deal }) or ({ sold })
//   net.board(m)        step 5, the Aerie's event board: { t: 'events' } (onEvents({ open, sizes })) or { t: 'event', id | mode, size, wing }
//   net.me()            who the server has you as (docs/lms/people.md): onMe({ kept, id, no, name, code }); kept false: this
//                       server keeps no players. net.newCode(): a new recovery code, onCode(code), told once.
//                       net.recover(code): that person's key for this phone; the net hangs up and onRecovered() says to
//                       connect again (a wrong code: onSay). A key the server replaces (newkey) is written down before
//                       the server hears it arrived, so a lost connection in between loses nobody
//   net.google(m)       signing in with Google (docs/lms/google.md): { do: 'start', ticket } | { do: 'code', code } | { do: 'take' } |
//                       { do: 'off' }; onGoogle({ waiting }) the browser's page has a number to type, onGoogle({ found: { name, no },
//                       saved }) that account plays as somebody else. 'take' ends in onRecovered, as a code does
//   onWho(who, google)  at every connection: who = { id, name, no, code, google } as the server knows you, null: not yet; google: it has the sign-in
//   net.players()       the other players of this phone (players.js); net.play(id) plays as one of them, then onRecovered; net.forget(id)
//   net.others()        a new key for this phone, every other one is signed out; then onRecovered(name, true)
//   net.people(m)       friends and the blacklist (docs/lms/friends.md): {} asks for the page, else { do, who, ... };
//                       onPeople(state), onPerson({ who, person }); net.whos: Map(pid -> public id) of the people in your match
//   net.mail(m)         the mail (docs/lms/mail.md): {} asks for it, else { do, ... }; onMail({ list, unread, only, got }), onMailed(to)
//   net.chains(m)       letters between you and another player: {} the list, { do: open, who, before }, seen, del; onChains({ list, who, got }), onChain({ who, chain })
//   net.groups(m)       the group chats (docs/lms/mail.md): {} asks for the list, else { do, ... }; onGroups({ list, wing, done, g, said }),
//                       onGroup({ g, group }) one of them whole (null: you are not in it), onGroupLine({ g, line })
//   net.translate(m)    a line somebody wrote, in this language: { n, to, text } (translate.js); false: not connected; onTranslated({ n, text, from | same | no });
//                       onTranslator(yes) at every connection: this server has a translator
//   net.calendar(m)     the events (docs/lms/events.md): {} asks for them, else { do, ... }; onCalendar({ now, leads, list, done, said })
//   net.notices(m)      your Wing's notices (docs/lms/wings.md): {} asks for them, else { do, ... }; onNotices({ leads, muted, list, done, said })
//   onMissions({ sets, news })   your daily missions (missions-host.js): at each start, and when something counted
//   net.tales(have, ask)   the crew's stories (tales.js): what this phone knows; ask: the day's first time. Then onTales({ kept, tales, fresh }).
//                       onOther(): this phone is another person now, or a stranger
//   net.erase()         everything the server has of you goes; then onErased(), a stranger from the next connection on
//   net.hall            the Wing hall in this system (docs/lms/wings.md step 3): { id, name, tag, crest, n, tier, level,
//                       recipe, place } or null; net.halls: [[sys, tag, name]] your team's places; onHall(net) when either changes
//
// The galaxy is kept on the phones too (Phex: "keep the galaxy as copies on phones"): the server leaves
// a sealed copy of it now and then, kept in localStorage; a server that knows less asks for it.
//
// The server leaves a sealed copy of the match with us now and then. If it
// restarts, we bring the copy to the new one, and the match goes on there. It
// is in sessionStorage too, so a reload of the page in between is fine.
//
// The page gives orders with g.send(...) and so on, as offline: they answer at
// once what the rules would say, and what is allowed goes to the server.

import { createGame } from './rules.js';
import { createPlayers } from './players.js';
import { COMMANDS, VERSION, createReplica } from './sync.js';
import { buildGalaxy } from './galaxy.js';
import { nextTo, noWay } from './travel.js';
import { shutWalls, shutWhy } from './walls.js';
import { t as txt, inLang } from '../../ui/text.js';

const FAR = 100;        // ticks behind (5 s, a page that slept): take the whole game instead
const RETRY_MS = 2000;
const RETRY_MAX_MS = 15000;   // retries back off up to this: a sleeping free server takes about a minute to wake
const BYE_MS = 300;     // the server said it restarts: the next one is already there

export function createNet({ url, onTales = () => {}, onMissions = () => {}, onNotices = () => {}, onRace = () => {}, onArena = () => {}, onStand = () => {}, onMarket = () => {}, onNumbers = () => {}, onOther = () => {}, myShips = () => null, onLobby = () => {}, onStart, onChat = () => {}, onSeat = () => {}, onSay = () => {}, onLost = () => {}, onWhere = () => {}, onStatus = () => {}, onFound = () => {}, onLit = () => {}, onOpened = () => {}, onBuilt = () => {}, onMended = () => {}, onWatch = () => {}, onWar = () => {}, onPrize = () => {}, onMe = () => {}, onCode = () => {}, onRecovered = () => {}, onGoogle = () => {}, onWho = () => {}, onPeople = () => {}, onPerson = () => {}, onChains = () => {}, onChain = () => {}, onMail = () => {}, onCalendar = () => {}, onGroups = () => {}, onGroup = () => {}, onGroupLine = () => {}, onTranslator = () => {}, onTranslated = () => {}, onMailed = () => {}, onErased = () => {}, tester = () => '', onTester = () => {}, onReported = () => {}, onWing = () => {}, onHall = () => {}, onLooks = () => {}, onAnalysed = () => {}, onEvents = () => {}, quiet = false }) {
  let tries = 0, since = performance.now();
  const status = (state) => { net.status = { state, tries, since }; onStatus(net.status); };
  const KEY = `lms.token.${new URL(url).host}`;
  const COPY = `lms.copy.${new URL(url).host}`;
  const GAL = `lms.galaxy.${new URL(url).host}`;   // { galaxy, at, data }: the sealed galaxy
  const galHeld = () => { try { return JSON.parse(localStorage.getItem(GAL)); } catch { return null; } };
  let gals = new Map();   // seed -> galaxy, built once (about 30 ms)
  let held = null, bye = false;   // held: { match, data }
  try { held = JSON.parse(sessionStorage.getItem(COPY)); } catch { /* none */ }
  const hold = (c) => { held = c; try { if (c) sessionStorage.setItem(COPY, JSON.stringify(c)); else sessionStorage.removeItem(COPY); } catch { /* too big or private mode: only in memory */ } };
  let ws = null, closed = false, rep = null, match = null, asked = false, startsAt = null;
  const say = (m) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
  const token = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  let disk = null; try { disk = localStorage; } catch { /* private mode */ }
  const players = createPlayers(new URL(url).host, disk);
  // from now on this phone plays with this key
  function become(key, name, others = false) {
    net.close(); try { localStorage.setItem(KEY, key); localStorage.removeItem(NEXT); } catch { onSay(txt('This phone keeps nothing: the code works in a normal window')); return; } hold(null); if (!others) onOther(); onRecovered(name, others);
  }
  const NEXT = `${KEY}.next`;   // a new key the server gave, until it is the one in use
  const next = () => { try { return localStorage.getItem(NEXT); } catch { return null; } };

  function begin(m) {
    const moved = net.pid !== m.pid;
    net.pid = m.pid;
    asked = false; bye = false;
    if (held && held.match !== m.match) hold(null);
    net.testers = new Set(m.testers ?? []);
    if (m.found) { net.found = new Set(m.found); net.lit = !!m.lit; }
    if (m.opened) net.opened = new Set(m.opened);
    if (m.war) net.war = { war: m.war, prizes: new Map(m.prizes ?? []) };
    net.tags = new Map(m.tags ?? []);
    net.hall = m.hall ?? null; net.halls = m.halls ?? null;
    net.decos = new Map(m.decos ?? []); if (m.looks !== undefined) { net.looks = m.looks; onLooks({ looks: m.looks, start: true, commander: m.commander ?? null }); }
    net.whos = new Map(m.whos ?? []);
    net.cmds = new Map(m.cmds ?? []); net.ships = new Map(m.ships ?? []);
    if (match === m.match) { rep.load(m.n, m.state); tellShips(); if (moved) onStart(net); else onSay(txt('Connected again')); return; }
    match = m.match; net.mode = m.mode ?? null;
    if (net.watched) { net.watched = null; onWatch(null); }
    net.sys = m.sys ?? null; net.explore = !!m.explore; if (!m.found) net.found = null; if (!m.opened) net.opened = null; if (!m.war) net.war = null;
    net.gal = m.sys === undefined ? null : gals.get(m.galaxy) ?? gals.set(m.galaxy, buildGalaxy(m.galaxy)).get(m.galaxy);
    const g = createGame({ seed: m.seed, teamSize: m.size, setup: true, mode: m.mode, ...(net.gal && { galaxy: { gal: net.gal, here: net.sys, explore: net.explore } }) });
    rep = createReplica(g, m.n);
    rep.load(m.n, m.state);
    for (const c of COMMANDS) {
      if (typeof g[c] !== 'function') continue;   // jump: only in a galaxy system
      g[c] = (...args) => {
        const way = c === 'jump' ? net.jumpOf(args[1]) : null; if (way) args = [args[0], args[1], way];
        const answer = way?.why ? { ok: false, why: way.why } : ws?.readyState === 1 ? rep.ask(c, args) : { ok: false, why: txt('not connected') };
        if (answer.ok) say({ t: 'cmd', name: c, args: args.slice(1) });
        return answer;
      };
    }
    net.g = g;
    tellShips();
    if (raceLook) say({ t: 'race', do: 'look' });   // a new connection
    if (arenaLook) say({ t: 'arena', do: 'look' });
    if (standLook) say({ t: 'stand', do: 'look' });
    onStart(net);
  }
  // the ships you fly in your team here (fleets.js): the server keeps them only while you sit in this match
  function tellShips() { const p = net.g?.P(net.pid), fleet = p && myShips(p.team); if (fleet) say({ t: 'ships', fleet }); }

  let raceLook = false, arenaLook = false, standLook = false, again = 0, standAsked = null;
  const on = {
    newkey(m) { try { localStorage.setItem(NEXT, m.token); } catch { /* private mode: it stays with the old one */ } say({ t: 'keyed', ok: next() === m.token }); },
    me(m) { if (m.kept) players.note(m, token()); onMe(m); },
    code(m) { onCode(m.code); },
    google: (m) => onGoogle(m),
    people: (m) => onPeople(m),
    person: (m) => onPerson(m),
    mail: (m) => onMail(m),
    chains: (m) => onChains(m),
    chain: (m) => onChain(m),
    groups: (m) => onGroups(m),
    group: (m) => onGroup(m),
    groupline: (m) => onGroupLine(m),
    translated: (m) => onTranslated(m),
    calendar: (m) => onCalendar(m),
    notices: (m) => onNotices(m),
    mailed: (m) => onMailed(m.to, m.who),
    erased() { net.close(); players.gone(token()); try { for (const k of [KEY, NEXT, GAL]) localStorage.removeItem(k); } catch { /* private mode */ } hold(null); onOther(); onErased(); },
    recovered(m) { become(m.token, m.name, !!m.others); },
    welcome(m) {
      const back = m.who === undefined ? null : players.arrived(m.who, m.token);
      if (back?.token) { become(back.token, back.name); onSay(txt('That player was signed out here: sign in with Google again')); return; }
      onTranslator(m.translate === true);
      onWho(m.who ?? null, m.google === true); try { localStorage.setItem(KEY, m.token); localStorage.removeItem(NEXT); } catch { /* private mode: no way back in after a drop */ }
    },
    start: begin,
    copy(m) { hold({ match: m.match, data: m.data }); if (m.bye) bye = true; },
    want(m) {
      if (m.galaxy !== undefined) { const c = galHeld(); if (c?.galaxy === m.galaxy) say({ t: 'galcopy', data: c.data }); return; }
      if (held?.match === m.match) say({ t: 'copy', data: held.data });
    },
    galcopy(m) { try { localStorage.setItem(GAL, JSON.stringify({ galaxy: m.galaxy, at: m.at, data: m.data })); } catch { /* full or private mode */ } if (m.bye) bye = true; },
    where(m) { onWhere(m.here); },
    built(m) { onBuilt(m); },
    mended(m) { onMended(m); },
    fights(m) { if (Array.isArray(m.list)) net.fought = { at: performance.now(), winged: !!m.winged, list: m.list }; },
    watch(m) {
      if (m.stand) {   // a Rift Breach from the Stadium's stand
        const was = net.watched?.match === m.match ? net.watched : null, g = was?.g ?? createGame({ seed: m.seed, teamSize: m.size, setup: true, mode: m.mode }), r = was?.rep ?? createReplica(g, m.n); r.load(m.n, m.state);
        if (was) return; net.watched = { g, rep: r, sys: null, match: m.match, stand: true, late: m.late, id: standAsked }; onWatch(net.watched); return;
      }
      const gal = gals.get(m.galaxy) ?? gals.set(m.galaxy, buildGalaxy(m.galaxy)).get(m.galaxy);
      const g = createGame({ seed: m.seed, teamSize: m.size, setup: true, mode: m.mode, galaxy: { gal, here: m.sys, explore: !!m.explore } });
      const r = createReplica(g, m.n); r.load(m.n, m.state);
      net.watched = { g, rep: r, sys: m.sys, match: m.match };
      onWatch(net.watched);
    },
    race: (m) => onRace(m),
    arena: (m) => onArena(m.m),
    stand: (m) => onStand(m),
    market: (m) => onMarket(m),
    unwatched(m) { if (net.watched?.match === m.match) { net.watched = null; onWatch(null); } },
    wtick(m) { if (net.watched?.match === m.match) net.watched.rep.take(m); },
    lit(m) { if (net.g?.P(net.pid)?.team !== m.team || net.lit) return; net.lit = true; onLit(m); },
    opened(m) { if (!net.opened || (!m.mine && net.g?.P(net.pid)?.team !== m.team) || net.opened.has(m.wall)) return; net.opened.add(m.wall); onOpened(m); },
    tales: (m) => onTales(m), missions: (m) => onMissions(m),
    looks(m) { net.looks = m.looks ?? null; onLooks(m); },
    analyse(m) { onAnalysed(m); },
    events(m) { onEvents(m); },
    hall(m) { net.hall = m.hall ?? null; net.halls = m.halls ?? null; onHall(net); },
    war(m) { if (!Array.isArray(m.war)) return; net.war = { war: m.war, prizes: new Map(m.prizes ?? []) }; onWar(net.war); },
    prize(m) { if (!net.war) return; net.war.prizes.set(m.sys, m.team); onPrize(m); onWar(net.war); },
    home(m) { onSay(inLang(m.why)); },
    wing(m) { net.wingState = { mine: m.mine ?? null, list: m.list ?? [], applied: m.applied ?? [] }; onWing(net.wingState); },
    found(m) { if (!net.found || net.found.has(m.sys)) return; net.found.add(m.sys); onFound(m); },
    lobby(m) { match = null; hold(null); net.sys = null; net.gal = null; onLobby(m.matches, m.chill ?? 0, m.galaxy ?? null, m.teams ?? null); },
    arm(m) { net.arm = m.team; },
    room(m) { net.room = { code: m.code, host: m.host }; startsAt = m.left === null ? null : performance.now() + m.left * 1000; },
    tick(m) { rep?.take(m); },
    key(m) { asked = false; rep?.load(m.n, m.state); },
    seat(m) { const p = net.g?.P(m.pid); if (!p) return; if (m.tag) net.tags.set(m.pid, m.tag); else net.tags.delete(m.pid); if (m.who) net.whos.set(m.pid, m.who); else net.whos.delete(m.pid); if (m.deco) net.decos.set(m.pid, m.deco); else net.decos.delete(m.pid); if (m.cmd) net.cmds.set(m.pid, m.cmd); else net.cmds.delete(m.pid); if (m.ships) net.ships.set(m.pid, m.ships); else net.ships.delete(m.pid); const was = { name: p.name, bot: p.bot }; p.name = m.name; p.bot = m.bot; if (m.tester) net.testers.add(m.pid); else net.testers.delete(m.pid); if (was.bot !== p.bot) onSeat(p, was); },
    tester(m) { onTester(!!m.ok); },
    reported(m) { onReported(m.n); },
    numbers(m) { onNumbers(m); },
    chat: onChat,
    no(m) { if (m.name === 'treasure') onAnalysed({ why: m.why }); onSay(inLang(m.why)); },
    update() { net.close(); onLost(txt('The game has a new version: reload the page')); },
    moved() { net.close(); onLost(txt('You are playing in another window now')); },
    full() { onSay(txt('The server is full: try a smaller team size, or again in a few minutes')); },
  };

  function open() {
    ws = new WebSocket(url);
    const gc = galHeld();
    ws.onopen = () => { tries = 0; since = performance.now(); status('online'); say({ t: 'hello', v: VERSION, token: token(), ...(next() && { next: next() }), ...(tester() && { tester: tester() }), ...((match ?? held?.match) && !net.g?.over && { had: match ?? held.match }), ...(gc && { gal: gc.galaxy, galAt: gc.at }) }); };
    ws.onmessage = (e) => { const m = JSON.parse(e.data); for (const k of ['said', 'why']) if (typeof m[k] === 'string') m[k] = inLang(m[k]); if (m.news === true) m.text = inLang(m.text); if (Object.hasOwn(on, m.t)) on[m.t](m); };
    ws.onclose = () => {
      if (closed) return;
      if (!tries) since = performance.now();   // offline from now
      if (net.watched) { net.watched = null; onWatch(null); }   // a new connection watches nothing
      tries++;
      status('waiting');
      if (!(typeof quiet === 'function' ? quiet() : quiet) || bye) onSay(bye ? txt('The server restarts: one moment') : rep ? txt('Connection lost, trying again') : txt("Can't reach the server, trying again"));
      setTimeout(() => { if (!closed) { status('connecting'); open(); } }, bye ? BYE_MS : Math.min(RETRY_MAX_MS, RETRY_MS * 2 ** Math.max(0, tries - 1)));
      bye = false;
    };
  }

  const net = {
    jumpOf(to) {
      if (!net.gal || !net.gal.systems[to] || !net.found) return {};
      const shut = shutWalls(net.gal, net.g.P(net.pid).team, net.sys, to, (w) => net.opened?.has(w), net.explore);
      if (shut.length) return { why: shutWhy(shut[0]) };
      if (net.found.has(to)) return {};
      return nextTo(net.gal, (i) => net.found.has(i), to) ? { fresh: true, ...(net.lit && net.gal.systems[to].zone === 'core' && { lit: true }) } : { why: noWay() };
    },
    g: null, pid: -1, mode: null, arm: null, status: { state: 'connecting', tries: 0, since: 0 }, room: { code: null, host: null }, testers: new Set(), sys: null, gal: null, explore: false, found: null, opened: null, war: null, watched: null, fought: null, tags: new Map(), wingState: null, hall: null, halls: null, looks: null, decos: new Map(), cmds: new Map(), ships: new Map(), whos: new Map(),
    get rep() { return rep; },
    ready: () => rep.n < rep.target,
    step: () => rep.step(),
    pump() {
      const k = rep.pump();
      if (!asked && (rep.wrong || rep.target - rep.n > FAR)) { asked = true; say({ t: 'key' }); }
      return k;
    },
    rate: () => 1 + Math.max(0, rep.target - rep.n - 3) * 0.1,
    left: () => (startsAt === null ? null : Math.max(0, (startsAt - performance.now()) / 1000)),
    quick(name, size, mode = null) { say({ t: 'quick', name, size, ...(mode === 'rift' && { mode }) }); },
    chill(name) { say({ t: 'chill', name }); },
    galaxy(name, team = null) { say({ t: 'galaxy', name, ...(team !== null && { team }) }); },
    watch(sys) { say({ t: 'watch', sys }); },
    arena(m) { if (m.do === 'look' || m.do === 'unlook') arenaLook = m.do === 'look'; say({ ...m, t: 'arena' }); },
    market(m) { say({ ...m, t: 'market' }); },
    job(m) { say({ ...m, t: 'job' }); },
    stand(m) { if (m.do === 'watch') standAsked = m.id; if (m.do === 'look' || m.do === 'unlook') standLook = m.do === 'look'; say({ ...m, t: 'stand' }); },
    race(m) { if (m.do === 'look' || m.do === 'unlook') raceLook = m.do === 'look'; say({ ...m, t: 'race' }); },
    unwatch() { if (net.watched) { net.watched = null; say({ t: 'unwatch' }); onWatch(null); } },
    stepWatch() { const w = net.watched; if (!w) return; let k = 0; while (k++ < 40 && w.rep.step());
      if (w.stand && w.rep.wrong && performance.now() > again) { again = performance.now() + 20000; net.stand({ do: 'watch', id: w.id }); } },   // its last digits went apart: the whole game once more
    wing(m = null) { say({ t: 'wing', ...(m ?? {}) }); },
    treasure(m = null) { say({ t: 'treasure', ...(m ?? {}) }); },
    commander(m) { say({ ...m, t: 'commander' }); },
    me() { say({ t: 'me' }); },
    tales(have, ask = false) { say({ t: 'tales', have, ask }); },
    people(m = {}) { const up = ws?.readyState === 1; say({ ...m, t: 'people' }); return up; },
    mail(m = {}) { const up = ws?.readyState === 1; say({ ...m, t: 'mail' }); return up; },
    chains(m = {}) { const up = ws?.readyState === 1; say({ ...m, t: 'chains' }); return up; },
    translate(m) { const up = ws?.readyState === 1; say(m); return up; },
    groups(m = {}) { const up = ws?.readyState === 1; say({ ...m, t: 'groups' }); return up; },
    notices(m = {}) { const up = ws?.readyState === 1; say({ ...m, t: 'notices' }); return up; },
    calendar(m = {}) { const up = ws?.readyState === 1; say({ ...m, t: 'calendar' }); return up; },
    erase() { const up = ws?.readyState === 1; say({ t: 'erase', sure: true }); return up; },
    google(m) { const up = ws?.readyState === 1; say({ ...m, t: 'google' }); return up; },
    players: () => players.others(token()),
    play(id) { const key = players.pick(id, token()), p = key && players.others(token()).find((x) => x.id === id); if (p) become(key, p.name); return !!p; },
    forget(id) { players.forget(id); },
    others() { const up = ws?.readyState === 1; say({ t: 'others' }); return up; },
    newCode() { say({ t: 'code' }); },
    recover(code) { const up = ws?.readyState === 1; say({ t: 'recover', code }); return up; },
    tellShips,
    board(m) { if (m?.t === 'events' || m?.t === 'event') say(m); },
    fights() { say({ t: 'fights' }); },
    mend(one = null) { say({ t: 'mend', ...(one && { sys: one.sys, id: one.id }) }); },   // one: { sys, id }, else everything of yours that is worn, in every system: onMended({ n, left, cost })
    built(sys = null) { say({ t: 'built', ...(Number.isInteger(sys) && { sys }) }); },
    make(name, size, mode = null) { say({ t: 'make', name, size, ...(mode === 'rift' && { mode }) }); },
    join(name, which) { say({ t: 'join', name, ...which }); },
    rename(name) { say({ t: 'name', name }); },
    tester(code) { say({ t: 'tester', code: String(code ?? '') }); },
    numbers() { const up = ws?.readyState === 1; say({ t: 'numbers' }); return up; },   // testers: how many play, day by day; onNumbers({ now, days })
    report(text) { const up = ws?.readyState === 1; say({ t: 'report', text }); return up; },
    chat(text, to = 'team') { const up = ws?.readyState === 1; say({ t: 'say', text, to }); return up; },
    team(team) { say({ t: 'team', team }); },
    again() { const up = ws?.readyState === 1; say({ t: 'again' }); return up; },   // false: not connected
    go() { say({ t: 'go' }); },
    leave() { say({ t: 'leave' }); },
    close() { closed = true; ws?.close(); },
  };
  open();
  status('connecting');
  return net;
}
