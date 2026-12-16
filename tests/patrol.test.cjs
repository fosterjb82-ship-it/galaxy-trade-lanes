const assert=require('node:assert/strict'),E=require('../engine.js');
const run=(o)=>{const s=E.create({seed:3,threats:false,players:[{name:'H'},{name:'B',bot:true}],...o});E.begin(s);const p=E.me(s);p.pool.combat=3;p.pool.fuel=1;assert.equal(E.patrol(s),true);return {s,p}};
// standard reward is +5
{const {s,p}=run({});assert.equal(s.patrolReward,5);assert.equal(p.profit,5);assert.equal(p.score.patrols,5);assert.match(s.log.map(l=>l.t||l).join(' '),/\+5/)}
// each setting pays its own value
for(const v of [1,2,3,4,5]){const {p}=run({patrolReward:v});assert.equal(p.profit,v,'reward '+v);assert.equal(p.score.patrols,v)}
// strings from a form are accepted, bad values fall back to +5
assert.equal(run({patrolReward:'2'}).p.profit,2);
for(const bad of [0,6,-1,'x',null,2.5])assert.equal(run({patrolReward:bad}).s.patrolReward,5,'bad '+bad);
// still once per turn
{const {s,p}=run({patrolReward:2});p.pool.combat=3;p.pool.fuel=1;assert.equal(E.patrol(s),false);assert.equal(p.profit,2)}
// old saves without the setting load as +5
{const s=E.create({seed:1,players:[{name:'A'}]});delete s.patrolReward;E.migrate(s);assert.equal(E.patrolValue(s),5)}
// bots play full games at every setting and the breakdown adds up
for(const v of [1,3]){const s=E.create({seed:9,patrolReward:v,winMode:'rounds',rounds:10,players:[{name:'A',bot:true},{name:'B',bot:true},{name:'C',bot:true}]});
 let t=0;while(!s.over&&t++<3000)E.botTurn(s);assert.ok(s.over);
 s.players.forEach(p=>{assert.equal(Object.values(p.score||{}).reduce((a,b)=>a+b,0),p.profit);assert.equal((p.score?.patrols||0)%v,0)})}
console.log('patrol reward ok');
