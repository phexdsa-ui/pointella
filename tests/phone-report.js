// The phone check's numbers and its text (tests/phone.html). No page needed: plain functions.

// gaps: ms between frames -> frames a second on average, and the slow end (1 frame in 20 is slower than p95 ms)
export function summary(gaps) {
  const s = [...gaps].sort((a, b) => a - b), sum = s.reduce((a, b) => a + b, 0);
  return { fps: Math.round(1000 * s.length / sum), p95: Math.round(s[Math.min(s.length - 1, Math.floor(s.length * 0.95))]) };
}

// The report to paste into the chat: problems first, then what was fine, then what is still open.
export function report(checks, answers, { build, device, screen, dpr }) {
  const of = (say) => checks.filter((c) => answers[c.id]?.say === say);
  const line = (c) => { const a = answers[c.id]; return `- ${c.title} [${c.id}]${a.fps ? `: ${a.fps.fps} fps, slow frames ${a.fps.p95} ms` : ''}${a.build !== build ? ` (build ${a.build})` : ''}${a.note ? `\n  ${a.note.replace(/\n+/g, '\n  ')}` : ''}`; };
  const part = (word, list) => (list.length ? [`${word} (${list.length})`, ...list.map(line), ''] : []);
  const open = checks.filter((c) => !['ok', 'problem'].includes(answers[c.id]?.say));
  return [`Phone check, Pointella build ${build}`, `${device} · ${screen} at ${dpr}x`, '',
    ...part('PROBLEM', of('problem')), ...part('OK', of('ok')),
    ...(open.length ? [`Not looked at (${open.length}): ${open.map((c) => c.title).join(', ')}`] : ['Everything looked at.'])].join('\n');
}
