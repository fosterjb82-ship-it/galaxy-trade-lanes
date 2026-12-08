// Pirate patrol intel: node tests/intel.test.cjs
const assert = require('assert');
const E = require('../engine.js');
const fill = p => Object.assign(p.pool, { combat: 3, fuel: 1 });

// a patrol reveals the next boss to the patrolling captain only
{
  const s = E.create({ seed: 4, players: [{ name: 'Ann' }, { name: 'Ben' }] });
  E.begin(s); const ann = E.me(s); fill(ann);
  assert.strictEqual(E.intelFor(s, 0), null);
  assert(E.patrol(s));
  const x = E.intelFor(s, 0);
  assert(x && x.key === s.bossOrder[s.bossNo] && x.name && x.trait, 'Ann knows the next boss');
  assert.strictEqual(E.intelFor(s, 1), null, 'Ben does not');
  assert(/intercepted pirate chatter/.test(s.log[0]) && !s.log[0].includes(x.name), 'the log does not name the boss');
  assert(s.events.some(e => e.t === 'intel' && !e.key), 'the event does not name it either');
  // it holds until that boss arrives, and it is the boss that arrives
  E.end(s); let g = 0;
  while (!s.boss && g++ < 40) { E.begin(s); E.end(s); }
  assert(s.boss, 'boss arrived'); assert.strictEqual(s.boss.key, x.key, 'the intel was right');
  assert.strictEqual(E.intelFor(s, 0), null, 'cleared once the boss is out'); assert(!('intel' in ann));
}
// no intel with pirate threats off, or while a boss is already blockading
{
  const off = E.create({ seed: 5, threats: false, players: [{ name: 'Ann' }, { name: 'Ben' }] });
  E.begin(off); fill(E.me(off)); assert(E.patrol(off)); assert.strictEqual(E.intelFor(off, 0), null);
  const on = E.create({ seed: 6, players: [{ name: 'Ann' }, { name: 'Ben' }] });
  let g = 0; while (!on.boss && g++ < 40) { E.begin(on); E.end(on); }
  E.begin(on); const p = E.me(on); fill(p); assert(E.patrol(on)); assert(!p.intel, 'no intel during a boss');
}
console.log('intel ok');
