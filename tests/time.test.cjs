// Turn timing and the slow-play penalty: node tests/time.test.cjs
const assert = require('assert');
const E = require('../engine.js');
let T = 0; E.clock.now = () => T;
const sum = p => Object.values(p.score || {}).reduce((a, b) => a + b, 0);

// play a whole game; secs(seat) = how long that human's turns take
function game(o, secs) {
  const s = E.create({ seed: 31, threats: false, rounds: 6, ...o });
  let g = 0;
  while (!s.over && g++ < 500) {
    const p = E.me(s);
    if (p.bot) { E.botTurn(s); continue; }
    E.begin(s); p.profit += 3; p.score = p.score || {}; p.score.contracts = (p.score.contracts || 0) + 3; T += secs(s.current) * 1000; E.end(s);
  }
  return s;
}
const humans = n => Array.from({ length: n }, (_, i) => ({ name: 'H' + i }));

// timing: total and turns per human captain, computer captains not timed
{
  const s = game({ players: [...humans(2), { name: 'Nova', bot: true }] }, i => i === 0 ? 20 : 40);
  assert.strictEqual(s.players[0].turns, 6); assert.strictEqual(s.players[0].time, 120000);
  assert.strictEqual(s.players[1].time, 240000); assert.strictEqual(E.avgTurn(s.players[1]), 40000);
  assert(!s.players[2].time && E.avgTurn(s.players[2]) === null, 'computer captains are not timed');
}
// off by default: nobody is penalised however slow
{
  const s = game({ players: humans(2) }, i => i === 0 ? 10 : 300);
  assert(!s.players.some(p => p.score && p.score.slow));
}
// on: the slowest is penalised when 1.5x the others' median AND over 60 s
{
  const s = game({ slowPenalty: true, players: humans(3) }, i => [30, 35, 90][i]);
  const p = s.players[2]; assert.strictEqual(p.score.slow, -5); assert.strictEqual(sum(p), p.profit, 'score still adds up');
  assert(!s.players[0].score.slow && !s.players[1].score.slow, 'only the slowest');
  assert(/slow-play penalty −5/.test(s.log.find(l => /slow-play/.test(l))));
}
// slow but under 60 s on average: no penalty (a quick table is not punished)
{ const s = game({ slowPenalty: true, players: humans(2) }, i => [10, 50][i]); assert(!s.players[1].score || !s.players[1].score.slow); }
// over 60 s but not 50% slower than the others: no penalty (a thoughtful table is not punished)
{ const s = game({ slowPenalty: true, players: humans(3) }, i => [70, 80, 100][i]); assert(!s.players.some(p => p.score && p.score.slow)); }
// a single human (solo against computers): nobody to compare with
{ const s = game({ slowPenalty: true, players: [...humans(1), { name: 'Nova', bot: true }] }, () => 600); assert(!s.players[0].score || !s.players[0].score.slow); }
// favor never goes below 0
{
  const s = E.create({ seed: 2, threats: false, rounds: 3, slowPenalty: true, players: humans(2) });
  let g = 0; while (!s.over && g++ < 100) { E.begin(s); T += (s.current ? 200 : 10) * 1000; if (s.round === 3 && s.current === 1) s.players[1].profit = 2; E.end(s); }
  assert.strictEqual(s.players[1].profit, 0); assert.strictEqual(s.players[1].score.slow, -2);
}
// fewer than 3 timed turns are not judged
{ const s = game({ slowPenalty: true, rounds: 2, players: humans(2) }, i => [10, 300][i]); assert(!s.players[1].score || !s.players[1].score.slow); }
// a reloaded game does not count the time it sat closed
{
  const s = E.create({ seed: 3, threats: false, players: humans(2) }); E.begin(s); T += 5000;
  const saved = JSON.parse(JSON.stringify(s)); T += 3600 * 1000; E.migrate(saved); T += 2000; E.end(saved);
  assert.strictEqual(saved.players[0].time, 2000);
}
console.log('time ok');
