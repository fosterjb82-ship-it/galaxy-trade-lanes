const assert=require('node:assert/strict'),E=require('../engine.js');
const TOTAL=E.TEMPLATES.reduce((a,t)=>a+(t.copies||3),0);
const cards=s=>[1,2,3].reduce((a,t)=>a+s.tdeck[t].length+s.tdisc[t].length,0)+s.cdisc.length+s.board.filter(Boolean).length;
// classic stays the default
{const s=E.create({seed:1,players:[{name:'A'}]});assert.equal(s.contractMode,'classic');assert.equal(s.board[0].name,'Seed Stock');assert.equal(s.tdeck,undefined)}
// tier assignment
assert.deepEqual(['Seed Stock','Blockade Relief','Long-Haul Rations','Fortress Resupply','Deepwell Megaproject','Gatebreaker Heist'].map(n=>E.tierOf(E.TEMPLATES.find(t=>t.name===n))),[1,1,2,2,3,3]);
// board layout per size
for(const [n,want] of [[3,[1,2,3]],[4,[1,2,2,3]],[5,[1,2,2,2,3]]])for(let seed=1;seed<=20;seed++){
 const s=E.create({seed,boardSize:n,contractMode:'tiers',players:[{name:'A'},{name:'B'}]});
 assert.deepEqual(s.board.map(E.tierOf),want,'layout '+n);assert.equal(cards(s),TOTAL);
 assert.equal(new Set(s.board.map(c=>c.name)).size,n,'no duplicate names')}
// a delivered contract is replaced from the same tier, in the same spot
{const s=E.create({seed:3,contractMode:'tiers',players:[{name:'H'},{name:'B',bot:true}]});E.begin(s);const p=E.me(s);
 for(const idx of [0,1,3]){const c=s.board[idx];Object.assign(p.pool,{fuel:9,ore:9,tech:9,cr:9,combat:9,cargo:20});
  assert.equal(E.complete(s,c.id),true);assert.equal(E.tierOf(s.board[idx]),E.tierOf(c),'same tier at '+idx);assert.notEqual(s.board[idx].id,c.id)}
 assert.equal(cards(s),TOTAL)}
// full computer games: layout always holds, nothing lost, contract decks hidden order not needed here
for(let seed=1;seed<=40;seed++){const s=E.create({seed,contractMode:'tiers',boardSize:3+seed%3,winMode:'rounds',rounds:16,players:[{name:'A',bot:true},{name:'B',bot:true},{name:'C',bot:true}]});
 const want=E.tierSlots(s.boardSize);let t=0;
 while(!s.over&&t++<5000){E.botTurn(s);assert.deepEqual(s.board.map(E.tierOf),want);assert.equal(cards(s),TOTAL);
  s.players.forEach(p=>assert.equal(Object.values(p.score||{}).reduce((a,b)=>a+b,0),p.profit))}
 assert.ok(s.over)}
// decks reshuffle their own discards when they run out
{const s=E.create({seed:9,contractMode:'tiers',players:[{name:'H'},{name:'B',bot:true}]});E.begin(s);const p=E.me(s);
 for(let k=0;k<40;k++){Object.assign(p.pool,{fuel:9,ore:9,tech:9,cr:9,combat:9,cargo:20});assert.equal(E.complete(s,s.board[0].id),true);assert.equal(E.tierOf(s.board[0]),1)}
 assert.equal(cards(s),TOTAL)}
// old saves load as classic
{const s=E.create({seed:2,players:[{name:'A'}]});delete s.contractMode;E.migrate(s);assert.equal(s.contractMode,'classic')}
// contracts left
{const s=E.create({seed:2,contractMode:'tiers',players:[{name:'A'}]});assert.equal(E.contractsLeft(s).length,3);assert.equal(E.contractsLeft(s).reduce((a,b)=>a+b,0),TOTAL-4)}
console.log('tier board ok');
