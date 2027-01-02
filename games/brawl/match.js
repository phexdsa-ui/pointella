// A fight of up to three rounds (docs/brawl.md, "A fight"): who has won how many, what the screen says, when the next one starts.
//   const m = createMatch({ need })   need: rounds to win
//   m.step(secs, over)   a bit further; over: the round's end (rules.js .over) or null; -> 'fight' (now they may), 'next' (set up the next
//                        round), 'done' or null
//   m.save(), m.load(s)  as plain data, and back
//   m.phase              'intro' | 'fight' | 'end' | 'done'; m.word: what to call out now; m.wins [me, rival]; m.round; m.won: 0, 1 or null
export const TIMES = { ready: 1.1, go: 0.7, end: 3.4 }; // seconds: "Round 1", "Fight", from the end of a round to the next
export function createMatch({ need = 2 } = {}) {
  let t = 0;
  const M = {
    save: () => ({ t, phase: M.phase, round: M.round, wins: [...M.wins], won: M.won, word: M.word }), load(s) { const { t: at, ...rest } = s; t = at; Object.assign(M, rest, { wins: [...s.wins] }); },
    phase: 'intro', round: 1, wins: [0, 0], won: null, word: 'Round 1', need,
    step(secs, over) {
      t += secs;
      if (M.phase === 'intro') {
        if (t < TIMES.ready) return null;
        M.phase = 'fight'; M.word = 'Fight'; t = 0; return 'fight';
      }
      if (M.phase === 'fight') {
        if (t > TIMES.go && M.word === 'Fight') M.word = '';
        if (!over) return null;
        M.phase = 'end'; t = 0; if (over.who < 0) { M.wins[0]++; M.wins[1]++; } else M.wins[over.who]++;
        M.word = over.how === 'ko' ? 'K.O.' : 'Time'; return null;
      }
      if (M.phase === 'end') {
        if (t < TIMES.end) return null;
        t = 0; const [a, b] = M.wins;
        if ((a >= need || b >= need) && a !== b) { M.phase = 'done'; M.won = a > b ? 0 : 1; M.word = ''; return 'done'; }
        M.round++; M.phase = 'intro'; M.word = a >= need ? 'Last round' : `Round ${M.round}`; return 'next'; // two draws on: one more decides
      }
      return null;
    },
  };
  return M;
}
