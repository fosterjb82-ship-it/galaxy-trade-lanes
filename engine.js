const Engine=(function(){
'use strict';
const RES=['fuel','ore','tech','cr','combat','cargo'];
const RLABEL={fuel:'Fuel',ore:'Ore',tech:'Tech',cr:'Credits',combat:'Combat',cargo:'Cargo'};
const CARDS={
 scrip:{n:'Scrip',cat:'res',kind:'Starter',g:{cr:1},cost:0,t:'Gain 1 credit.'},
 drum:{n:'Fuel Drum',cat:'res',kind:'Starter',g:{fuel:1},cost:0,t:'Gain 1 fuel.'},
 sample:{n:'Ore Sample',cat:'res',kind:'Starter',g:{ore:1},cost:0,t:'Gain 1 ore.'},
 rig:{n:'Hold Rig',cat:'act',kind:'Starter',g:{cargo:2},cost:0,t:'Gain 2 cargo space this turn.'},
 deal:{n:'Dockside Deal',cat:'res',kind:'Economy',g:{cr:2},cost:2,t:'Gain 2 credits.'},
 house:{n:'Clearing House',cat:'res',kind:'Economy',g:{cr:4},cost:4,t:'Gain 4 credits.'},
 pack:{n:'Plasma Pack',cat:'res',kind:'Propulsion',g:{fuel:3},cost:2,t:'Gain 3 fuel.'},
 borer:{n:'Ore Borer',cat:'res',kind:'Mining',g:{ore:2},cost:3,t:'Gain 2 ore.'},
 vault:{n:'Data Vault',cat:'res',kind:'Research',g:{tech:2},cost:3,t:'Gain 2 tech.'},
 quarter:{n:'Quartermaster',cat:'act',kind:'Crew',g:{},draw:2,refund:1,cost:3,t:'Draw 2 cards. Gain back the order you spent.'},
 barge:{n:'Barge',cat:'act',kind:'Storage',g:{cargo:4},cost:2,t:'Gain 4 cargo space this turn.'},
 gunship:{n:'Gunship',cat:'act',kind:'Combat',g:{combat:3},cost:3,t:'Gain 3 combat for escorts or a patrol.'},
 probe:{n:'Scout Probe',cat:'act',kind:'Recon',g:{fuel:1,tech:1},draw:1,cost:4,t:'Gain 1 fuel and 1 tech. Draw a card.'},
 broker:{n:'Brokerage',cat:'act',kind:'Economy',g:{cr:2},buys:1,cost:4,t:'Gain 2 credits and 1 extra deal.'},
 deck:{n:'Process Deck',cat:'act',kind:'Industry',g:{ore:1,tech:1,cargo:2},cost:4,t:'Gain 1 ore, 1 tech and 2 cargo space.'},
 wing:{n:'Escort Wing',cat:'act',kind:'Combat',g:{combat:2,fuel:1},draw:1,cost:4,t:'Gain 2 combat and 1 fuel. Draw a card.'},
 buyout:{n:'Buyout Contract',cat:'act',kind:'Tactics',g:{},cost:7,t:'Take a contract a rival delivered: pay its resources and cargo space, and its favor moves to you. Scrap this card.'},
 weapons:{n:'Weapons Officer',cat:'act',kind:'Crew',g:{combat:2},draw:1,dbl:1,cost:5,t:'Gain 2 combat and draw 1 card. This turn, combat you spend on a pirate boss deals double damage.'},
 salvage:{n:'Salvage Crew',cat:'act',kind:'Crew',g:{},draw:2,junk:1,cost:5,t:'Scrap 1 other card from your hand for free, then draw 2 cards.'},
 charter:{n:'Trade Charter',cat:'res',kind:'Economy',g:{cr:2},vp:2,cost:8,t:'Gain 2 credits and 2 favor.'},
 // advanced cards: bought with credits plus some of the resource they upgrade (paid from this turn's pool)
 reactor:{n:'Fusion Reactor',cat:'res',kind:'Propulsion',g:{fuel:4,cargo:1,cr:1},cost:4,pay:{fuel:2},t:'Gain 4 fuel, 1 cargo space and 1 credit.'},
 hidden:{n:'Hidden Compartments',cat:'res',kind:'Storage',g:{cargo:3,cr:2},cost:4,pay:{cargo:2},t:'Gain 3 cargo space and 2 credits.'},
 quantum:{n:'Quantum Core',cat:'res',kind:'Research',g:{tech:4},cost:5,pay:{tech:2},t:'Gain 4 tech.'},
 drill:{n:'Deep-Core Drill',cat:'res',kind:'Mining',g:{ore:3,cargo:1},cost:4,pay:{ore:2},t:'Gain 3 ore and 1 cargo space.'},
 // faction signature cards: one in each captain's starting deck when factions are on; never in the market
 broadside:{n:'Covenant Broadside',cat:'act',kind:'Iron Covenant',fac:'covenant',g:{combat:3,fuel:1},cost:0,t:'Gain 3 combat and 1 fuel.'},
 datacore:{n:'Lumen Datacore',cat:'res',kind:'Lumen Syndicate',fac:'lumen',g:{tech:2},cost:0,t:'Gain 2 tech.'},
 ledger:{n:'Gilded Ledger',cat:'res',kind:'Gilded Exchange',fac:'gilded',g:{cr:5},buys:1,cost:0,t:'Gain 5 credits and 1 extra deal.'},
 orehauler:{n:'Union Ore Hauler',cat:'res',kind:"Drift Haulers' Union",fac:'union',g:{ore:1,cargo:2,cr:1},cost:0,t:'Gain 1 ore, 2 cargo space and 1 credit.'},
 tanker:{n:'Ember Tanker',cat:'res',kind:'Ember Cartel',fac:'ember',g:{fuel:3,cargo:2,cr:2},cost:0,t:'Gain 3 fuel, 2 cargo space and 2 credits.'},
 contacts:{n:'Ghost Contacts',cat:'res',kind:'Ghost Runners',fac:'ghost',g:{cargo:1},draw:2,cost:0,t:'Draw 2 cards and gain 1 cargo space.'},
 // faction leaders: the same effect for every faction; each joins its captain's discard pile at the start of round 4 and cannot be scrapped
 kessa:{n:'Warlord Kessa Vane',cat:'act',kind:'Leader · Iron Covenant',fac:'covenant',leader:true,g:{},draw:2,refund:2,cost:0,t:'Draw 2 cards. Gain 2 orders.'},
 oren:{n:'Archivist Oren Lux',cat:'act',kind:'Leader · Lumen Syndicate',fac:'lumen',leader:true,g:{},draw:2,refund:2,cost:0,t:'Draw 2 cards. Gain 2 orders.'},
 mirabel:{n:'Chancellor Mirabel Aurum',cat:'act',kind:'Leader · Gilded Exchange',fac:'gilded',leader:true,g:{},draw:2,refund:2,cost:0,t:'Draw 2 cards. Gain 2 orders.'},
 dax:{n:'Foreman Dax Holloway',cat:'act',kind:"Leader · Drift Haulers' Union",fac:'union',leader:true,g:{},draw:2,refund:2,cost:0,t:'Draw 2 cards. Gain 2 orders.'},
 sola:{n:'Matriarch Sola Brand',cat:'act',kind:'Leader · Ember Cartel',fac:'ember',leader:true,g:{},draw:2,refund:2,cost:0,t:'Draw 2 cards. Gain 2 orders.'},
 nyx:{n:'"Whisper" Nyx Calloway',cat:'act',kind:'Leader · Ghost Runners',fac:'ghost',leader:true,g:{},draw:2,refund:2,cost:0,t:'Draw 2 cards. Gain 2 orders.'}
};
const CASH=4; // credits per 1 profit when cashing in
const MERC=2; // credits per 1 boss damage when hiring mercenaries
// pirate bosses: one is drawn at random for each threat (no repeats in a run). hp = stage base (3, then 4) x mult x captains
const BOSSES={
 dread:{name:'Blackwake Dreadnought',hp:1,trait:'No tricks. A straight fight.'},
 maw:{name:'Red Maw Marauder',hp:1,raid:8,trait:'Ruthless: if it survives, its raid takes 8 favor instead of 5.'},
 armada:{name:'Iron Corsair Armada',hp:1,merc:3,trait:'Armored: mercenaries cost 3 credits per damage instead of 2.'},
 wraith:{name:'Void Wraith',hp:.62,rounds:2,trait:'Fast: only 2 rounds to beat it, but its hull is thin.'},
 hive:{name:'Scrap Hive Swarm',hp:.75,regen:1,trait:'Regenerates: repairs 1 hull per captain at the end of every round.'},
 siren:{name:'Siren of Lumen Gate',hp:1.15,bounty:2,trait:'Rich prize: +2 favor per damage dealt, but a tougher hull.'}
};
// captain ships: picked per captain, unique per run (faction strengths and weaknesses can be added to these entries later)
const SHIPS=[
 {id:'hauler',name:'Longhaul Freighter'},{id:'courier',name:'Starling Courier'},{id:'corvette',name:'Red Talon Corvette'},{id:'explorer',name:'Wayfarer Explorer'},
 {id:'miner',name:'Rockjaw Miner'},{id:'clipper',name:'Solar Clipper'},{id:'tug',name:'Ironclad Tug'},{id:'cruiser',name:'Aurora Cruiser'}];
const SHIP_IDS=SHIPS.map(x=>x.id);
// keep chosen ships if valid and unique; give everyone else the first free ones, in order
/* factions (setup option): each captain picks one, unique at a table; it adds its signature card to the starting deck */
const FACTIONS=[
 {id:'covenant',name:'Iron Covenant',card:'broadside',leader:'kessa',color:'#f0654f',about:'Mercenary warfleet. Combat and the fuel to run a pirate patrol, for armed contracts and bosses.'},
 {id:'lumen',name:'Lumen Syndicate',card:'datacore',leader:'oren',color:'#5aa6f0',about:'Tech cartel from Lumen Gate. Steady tech, the scarcest input.'},
 {id:'gilded',name:'Gilded Exchange',card:'ledger',leader:'mirabel',color:'#ffd05a',about:'Bankers and brokers. A pile of credits and an extra purchase to build the deck fast.'},
 {id:'union',name:"Drift Haulers' Union",card:'orehauler',leader:'dax',color:'#e68a52',about:'Miners and bulk freighters. Ore, a big hold to carry it, and a little cash.'},
 {id:'ember',name:'Ember Cartel',card:'tanker',leader:'sola',color:'#f5a52d',about:'Fuel barons. Fuel, cargo space and spare credits on every run.'},
 {id:'ghost',name:'Ghost Runners',card:'contacts',leader:'nyx',color:'#a384f0',about:'True smugglers. Their contacts dig up extra cards when it counts.'}
],FACTION_IDS=FACTIONS.map(f=>f.id);
function factionsLeft(s){const used=new Set(s.players.map(p=>p.faction).filter(Boolean));return FACTION_IDS.filter(f=>!used.has(f))}
// the active captain picks a faction: its signature card goes straight to their discard pile
function chooseFaction(s,id){if(!needsFaction(s)||!factionsLeft(s).includes(id))return false;const p=me(s),f=FACTIONS.find(x=>x.id===id);
 p.faction=id;p.discard.push(f.card);log(s,p.name+' leads the '+f.name+'. '+CARDS[f.card].n+' goes to their discard pile.');ev(s,{t:'faction',f:id,k:f.card});return true}
function assignShips(players){const used=new Set();players.forEach(p=>{if(SHIP_IDS.includes(p.ship)&&!used.has(p.ship))used.add(p.ship);else p.ship=null});
 players.forEach(p=>{if(!p.ship){p.ship=SHIP_IDS.find(id=>!used.has(id))||SHIP_IDS[0];used.add(p.ship)}});return players}
const BOSS_KEYS=Object.keys(BOSSES),STAGE_HP=[2.4,5.2,6.2];
// turn timing: human captains' turns are timed from begin() to end(); tests can replace clock.now
const clock={now:()=>Date.now()};
// slow-play penalty (setup option): at the end, at most the slowest human captain loses SLOW_PENALTY favor,
// only if their average turn is at least SLOW_RATIO x the median of the other humans' averages and over SLOW_MIN ms
const SLOW_PENALTY=5,SLOW_RATIO=1.5,SLOW_MIN=60000,SLOW_TURNS=3;
const LEADER_ROUND=4; // faction leaders arrive at the start of this round
const BOSS_EVERY=5,PATROL_DELAY=1,MAX_DELAY=2; // a boss every 5 rounds; each pirate patrol pushes the next one back 1 round, at most 2 rounds per boss
const BOSS_ROUNDS=3,RAID=5,FINAL_BLOW=5;
const MARKET=['deal','house','pack','borer','vault','quarter','barge','gunship','probe','broker','deck','wing','buyout','salvage','weapons','charter','reactor','hidden','quantum','drill'];
// Standard market: these 6 core cards every game, plus 6 random specialists (at least one costing 5+ and one extra combat card). 'full' offers every card.
const CORE=['deal','pack','barge','vault','borer','gunship'],SPECIALISTS=MARKET.filter(k=>!CORE.includes(k)),SPECIAL_COUNT=6;
function pickSpecialists(s){const pool=shuffle(s,SPECIALISTS.slice()),pick=pool.slice(0,SPECIAL_COUNT);
 // guarantees: one card costing 5+ (something to save for) and one extra combat card (bosses need combat)
 const ensure=(test,keep)=>{if(pick.some(test))return;const alt=pool.find(k=>!pick.includes(k)&&test(k));if(!alt)return;const i=pick.findIndex(k=>!keep(k));if(i>=0)pick[i]=alt};
 const big=k=>CARDS[k].cost>=5,fight=k=>!!CARDS[k].g.combat;
 ensure(big,()=>false);ensure(fight,big);if(!pick.some(big))ensure(big,fight);return pick}
const offered=s=>s.offer||MARKET;
const TEMPLATES=[
 {name:'Seed Stock',dest:'Harrow',req:{fuel:1,ore:1},profit:8},
 {name:'Hull Plating',dest:'Port Calder',req:{fuel:1,ore:2},profit:11},
 {name:'Ice Harvest',dest:'Tern Belt',req:{fuel:1,ore:1},profit:10},
 {name:'Long-Haul Rations',dest:'Tern Belt',req:{fuel:3,ore:2},profit:15},
 {name:'Nav Cores',dest:'Lumen Gate',req:{fuel:1,tech:1},profit:11},
 {name:'Survey Mission',dest:'Harrow',req:{fuel:2,tech:2},profit:16},
 {name:'Orbital Ring Parts',dest:'Brindle',req:{fuel:2,ore:1,tech:1},profit:19},
 {name:"Broker's Rush",dest:'Port Calder',req:{fuel:2,cr:2},profit:11},
 {name:'Blockade Relief',dest:'Harrow',req:{fuel:1,ore:1,combat:2},profit:13},
 {name:'Narrows Convoy',dest:'Lumen Gate',req:{fuel:1,tech:1,combat:2},profit:18},
 {name:'Fortress Resupply',dest:'Tern Belt',req:{fuel:3,ore:2,tech:1,combat:3},profit:25},
 {name:'Armed Courier',dest:'Brindle',req:{fuel:2,cr:1,combat:2},profit:13},
 {name:'Deepwell Megaproject',dest:'Tern Belt',req:{fuel:4,ore:3,tech:2,combat:2},profit:30},
 {name:'Clinic Shipment',dest:'Harrow',req:{fuel:1,tech:1,cr:1},profit:13},
 {name:'Bulk Ingots',dest:'Brindle',req:{fuel:2,ore:4},profit:20},
 {name:'Sealed Vault Run',dest:'Lumen Gate',req:{fuel:3,tech:3,combat:1},profit:24},
 // high-value contracts (30-40 favor): 2 copies each instead of 3; like every contract over 20, dealt from round 9
 {name:'Contraband Run',dest:'Shadow Port',req:{fuel:3,tech:3,cr:4,combat:2},profit:33,copies:2},
 {name:'Dreadnought Refit',dest:'Port Calder',req:{fuel:3,ore:5,combat:2},profit:34,copies:2},
 {name:'Colony Ark Charter',dest:'Harrow',req:{fuel:5,ore:3,tech:3,cr:3},profit:38,copies:2},
 {name:'Gatebreaker Heist',dest:'Shadow Port',req:{fuel:4,tech:4,combat:4,cr:2},profit:40,copies:2}
];
function rnd(s){s.seed=(s.seed*16807)%2147483647;return (s.seed-1)/2147483646}
function shuffle(s,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd(s)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const me=s=>s.players[s.current];
const fresh=()=>({fuel:0,ore:0,tech:0,cr:0,combat:0,cargo:1});
const live=s=>s.phase==='action'&&!s.over&&!s.undoReq&&!needsFaction(s);
// with factions on, a captain picks a faction before their first move
const needsFaction=s=>!!s.factions&&!s.over&&s.phase==='action'&&!!s.players[s.current]&&!s.players[s.current].faction;
/* ---------- taking back card plays ----------
   Each card play by a human captain stores a snapshot of the game before it, so it can be taken back
   one step at a time during that turn. Only card plays can be taken back: buying, delivering, patrols,
   cashing in, scrapping, boss attacks and ending the turn clear the history. A play that drew cards
   also clears it, since the drawn cards are now known. With other human captains in the game, every
   one of them must agree first (undoReq); against computer captains only, it happens at once. */
const UNDO_KEEP=['undo','undoReq','undoStop','log','events','evn','feedFrom','cpuSpeed','warned','tutorial'];
let batching=false;
function snapState(s){const o={};for(const k in s)if(!UNDO_KEEP.includes(k))o[k]=s[k];return JSON.stringify(o)}
function clearUndo(s,stop){s.undo=[];s.undoReq=null;s.undoStop=stop||null}
function undoLabel(what){const ks=Array.isArray(what)?what:[what];if(ks.length===1)return CARDS[ks[0]].n;const n={};ks.forEach(k=>n[CARDS[k].n]=(n[CARDS[k].n]||0)+1);return ks.length+' cards ('+Object.entries(n).map(([x,c])=>c>1?c+' '+x:x).join(', ')+')'}
function undoVoters(s){return s.players.map((p,i)=>i).filter(i=>i!==s.current&&!s.players[i].bot)}
function canUndo(s){return s.phase==='action'&&!s.over&&!s.undoReq&&!!(s.undo&&s.undo.length)}
function stepBack(s){const e=s.undo.pop(),keep={};UNDO_KEEP.forEach(k=>{if(k in s)keep[k]=s[k]});
 Object.keys(s).forEach(k=>delete s[k]);Object.assign(s,JSON.parse(e.snap),keep);s.undoReq=null;s.undoStop=null;
 log(s,me(s).name+' took back '+undoLabel(e.what)+'.');ev(s,{t:'undo',ks:e.what});return true}
function requestUndo(s){if(!canUndo(s))return false;const v=undoVoters(s);if(!v.length)return stepBack(s);
 const top=s.undo[s.undo.length-1];s.undoReq={by:s.current,what:top.what,need:v,yes:[]};log(s,me(s).name+' asked to take back '+undoLabel(top.what)+'.');return true}
function voteUndo(s,seat,yes){const r=s.undoReq;if(!r||!r.need.includes(seat)||r.yes.includes(seat))return false;
 if(!yes){s.undoReq=null;log(s,s.players[seat].name+' said no to taking back '+undoLabel(r.what)+'.');return true}
 r.yes.push(seat);if(r.yes.length===r.need.length){s.undoReq=null;stepBack(s)}return true}
function cancelUndo(s){if(!s.undoReq)return false;s.undoReq=null;return true}
function record(s,before,keys,drew){if(drew)clearUndo(s,keys[keys.length-1]);else{(s.undo=s.undo||[]).push({what:keys,snap:before});s.undoStop=null}}
const need=c=>(c.req.ore||0)+(c.req.tech||0);
const deckSize=p=>p.deck.length+p.discard.length+p.hand.length+p.played.length;
function log(s,t){s.log.unshift('R'+s.round+' · '+t);if(s.log.length>50)s.log.length=50}
// structured record of every move, for the turn feed and animations (last 80 kept)
// where each captain's profit came from (for the victory screen)
function score(p,k,v){if(!v)return;p.score=p.score||{};p.score[k]=(p.score[k]||0)+v}
function ev(s,o){s.evn=(s.evn||0)+1;o.n=s.evn;o.who=s.current;o.r=s.round;(s.events=s.events||[]).push(o);if(s.events.length>80)s.events.shift()}
function draw(s,p,n){for(let i=0;i<n;i++){if(!p.deck.length)p.deck=shuffle(s,p.discard.splice(0));if(!p.deck.length)break;p.hand.push(p.deck.pop())}}
function isStarter(c){return !c.req.tech&&!c.req.combat&&!c.req.cr&&(c.req.fuel||0)<=2&&(c.req.ore||0)<=2}
/* Tier board (setup option): three contract decks by favor (I: up to 13, II: 14-25, III: 26+), each board slot
   always refilled from its own tier's deck. 3 contracts: I/II/III; 4: I/II/II/III; 5: I/II/II/II/III. */
const tierOf=c=>c.profit<=13?1:c.profit<=25?2:3;
const tierSlots=n=>n===3?[1,2,3]:n===5?[1,2,2,2,3]:[1,2,2,3];
function nextTier(s,idx){
 s.cdisc.splice(0).forEach(c=>s.tdisc[tierOf(c)].push(c));
 const t=tierSlots(s.boardSize)[idx]||2;
 if(!s.tdeck[t].length)s.tdeck[t]=shuffle(s,s.tdisc[t].splice(0));
 if(!s.tdeck[t].length)return null;
 const shown=s.board.filter(Boolean);let i=s.tdeck[t].findIndex(c=>!shown.some(x=>x.name===c.name));if(i<0)i=s.tdeck[t].length-1;
 return s.tdeck[t].splice(i,1)[0];
}
function nextContract(s,idx){if(s.contractMode==='tiers')return nextTier(s,idx);
 const shown=s.board.filter(Boolean);
 const needEasy=!shown.some(isStarter);
 const cap=s.round<=4?13:s.round<=8?20:Infinity;
 const ok=c=>needEasy?isStarter(c):c.profit<=cap;
 const find=()=>{const i=s.cdeck.findIndex(c=>ok(c)&&!shown.some(x=>x.name===c.name));return i>=0?i:s.cdeck.findIndex(ok)};
 if(!s.cdeck.length)s.cdeck=shuffle(s,s.cdisc.splice(0));
 let i=find();
 if(i<0&&s.cdisc.length){s.cdeck=shuffle(s,[...s.cdeck,...s.cdisc.splice(0)]);i=find()}
 return i>=0?s.cdeck.splice(i,1)[0]:s.cdeck.pop();
}
function create(o={}){
 const s={v:1,id:Date.now()+'-'+Math.random().toString(36).slice(2,7),seed:o.seed||(Date.now()%2147483646)+1,
  current:0,round:1,phase:'handoff',over:false,mode:o.mode||'solo',actionLimit:o.actionLimit===0?0:2,
  threats:o.threats!==false,nextBoss:BOSS_EVERY,bossBase:BOSS_EVERY,bossNo:0,bossOrder:null,boss:null,bossDone:[],winMode:o.winMode||'rounds',maxRounds:o.rounds||16,target:o.target||80,finalRound:null,
  boardSize:o.boardSize||4,board:[],cdeck:[],cdisc:[],done:[],
  market:Object.fromEntries(MARKET.map(k=>[k,Math.max(10,4+2*((o.players||[]).length||3))])),trash:[],log:[],players:[]};
 let cfg=o.players||[{name:'Captain'},{name:'Nova',bot:true},{name:'Orion',bot:true}];
 // optional random turn order (seeded, so a run can be replayed); the online server shuffles its own seats instead
 s.order=o.order==='random'?'random':'listed';if(s.order==='random'){for(let i=0;i<12;i++)rnd(s);cfg=shuffle(s,cfg.slice())}   // warm the generator: its first draws track small seeds
 cfg.forEach(c=>{
  const p={name:String(c.name||'Captain').slice(0,24),bot:!!c.bot,ship:c.ship||null,faction:c.faction||null,deck:[],hand:[],played:[],discard:[],pool:fresh(),
   buys:1,actions:s.actionLimit,patrolled:false,scrapped:false,profit:0,completed:0,turnPlayed:[],scrappedCards:[]};
  s.players.push(p);
 });
 s.factions=!!o.factions;s.slowPenalty=!!o.slowPenalty;s.patrolReward=PATROL_VALUES.includes(+o.patrolReward)?+o.patrolReward:PATROL_DEFAULT;
 // with factions on, each captain picks one on their first turn, in turn order (see chooseFaction)
 s.players.forEach(p=>{p.faction=null;p.deck=shuffle(s,['scrip','scrip','scrip','scrip','drum','drum','drum','sample','sample','rig']);draw(s,p,5)});
 s.cdeck=shuffle(s,TEMPLATES.flatMap(t=>Array.from({length:t.copies||3},()=>t)).map((t,i)=>{const c={...t,req:{...t.req},id:i};delete c.copies;return c}));
 s.contractMode=o.contractMode==='tiers'?'tiers':'classic';
 if(s.contractMode==='tiers'){s.tdeck={1:[],2:[],3:[]};s.tdisc={1:[],2:[],3:[]};s.cdeck.splice(0).forEach(c=>s.tdeck[tierOf(c)].push(c));
  while(s.board.length<s.boardSize)s.board.push(nextTier(s,s.board.length));}
 else{const e=s.cdeck.findIndex(c=>c.name==='Seed Stock');
 s.board.push(s.cdeck.splice(e,1)[0]);
 while(s.board.length<s.boardSize)s.board.push(nextContract(s));}
 assignShips(s.players);
 s.marketMode=o.market==='full'?'full':'standard';
 s.offer=o.offer||(s.marketMode==='full'?MARKET.slice():CORE.concat(pickSpecialists(s)));
 s.bossOrder=o.bosses||shuffle(s,BOSS_KEYS.slice());
 log(s,'The contract board is open.');
 if(s.order==='random'||o.announceOrder)log(s,'Turn order (random): '+s.players.map(p=>p.name).join(', ')+'.');
 return s;
}
function begin(s){if(s.over||s.phase!=='handoff')return false;s.phase='action';me(s).news=[];if(!me(s).bot)me(s).turnStart=clock.now();s.feedFrom=s.evn||0;log(s,me(s).name+' begins a turn.');return true}
// Race to a favor target: finalRound marks "someone holds the target this round". It is only provisional:
// the run ends at the end of the round if anyone still holds it then (a Buyout Contract or a raid can take it away).
function holders(s){return s.players.filter(p=>p.profit>=s.target)}
function checkTarget(s){if(s.winMode!=='profit')return;const h=holders(s);
 if(h.length&&s.finalRound!==s.round){s.finalRound=s.round;log(s,h.map(p=>p.name).join(' and ')+' reached the favor target. The run ends after this round if anyone still holds it.')}
 else if(!h.length&&s.finalRound===s.round){s.finalRound=null;log(s,'Nobody holds the favor target any more. The race goes on.')}}
function canPlay(s,i){const p=me(s);return live(s)&&Number.isInteger(i)&&i>=0&&i<p.hand.length&&(CARDS[p.hand[i]].cat==='res'||s.actionLimit===0||p.actions>0)&&(p.hand[i]!=='buyout'||buyoutTargets(s).length>0)}
// Buyout Contract: contracts other captains delivered that the active captain can pay for right now
function buyoutTargets(s){const p=me(s);return s.done.filter(d=>d.player!==s.current&&Object.entries(d.req).every(([r,n])=>p.pool[r]>=n)&&p.pool.cargo>=need(d))}
function play(s,i,target){
 if(!canPlay(s,i))return false;
 const p=me(s),k=p.hand[i],c=CARDS[k];
 const bo=k==='buyout'?buyoutTargets(s).find(d=>d.id===target):null;
 if(k==='buyout'&&!bo)return false;
 const before=!p.bot&&!batching?snapState(s):null;
 let junk=null;
 if(c.junk&&Number.isInteger(target)&&target>=0&&target!==i&&target<p.hand.length&&!CARDS[p.hand[target]].leader)junk=target>i?target-1:target;
 p.hand.splice(i,1);
 if(junk!==null){const j=p.hand.splice(junk,1)[0];s.trash.push(j);(p.scrappedCards=p.scrappedCards||[]).push(j);log(s,p.name+' salvaged '+CARDS[j].n+' out of the deck.');ev(s,{t:'salvage',k:j})}
 (p.turnPlayed=p.turnPlayed||[]).push(k);
 if(c.cat==='act'&&s.actionLimit)p.actions--;
 if(k==='buyout'){
  // pay the contract's resources and cargo space, as for a delivery; its favor moves across (the old owner never drops below 0)
  const from=bo.player,v=s.players[from],amt=bo.profit,lost=Math.min(amt,v.profit);
  Object.entries(bo.req).forEach(([r,n])=>p.pool[r]-=n);p.pool.cargo-=need(bo);
  v.profit-=lost;p.profit+=amt;v.completed--;p.completed++;score(p,'buyout',amt);score(v,'stolen',-lost);
  Object.assign(bo,{player:s.current,captain:p.name,from,fromName:v.name,boughtRound:s.round});
  (v.news=v.news||[]).push({t:'buyout',by:s.current,name:bo.name,amt:lost,round:s.round});   // shown on their next turn screen
  s.trash.push(k);(p.scrappedCards=p.scrappedCards||[]).push(k);
  log(s,p.name+' bought out '+bo.name+' from '+v.name+' for +'+amt+' favor.');ev(s,{t:'buyout',k,v:from,amt,lost,name:bo.name,id:bo.id});
 }else{p.played.push(k);ev(s,{t:'play',k})}
 Object.entries(c.g).forEach(([r,n])=>p.pool[r]+=n);
 if(c.buys)p.buys+=c.buys;
 if(c.refund&&c.cat==='act'&&s.actionLimit)p.actions+=c.refund;   // e.g. Quartermaster: needs a free order, then returns it
 if(c.dbl)p.dbl=true;
 if(c.draw)draw(s,p,c.draw);
 if(c.vp){p.profit+=c.vp;score(p,'charter',c.vp);log(s,p.name+' played '+c.n+' for +'+c.vp+' favor.')}
 if(k==='buyout'||c.vp)checkTarget(s);
 if(before)record(s,before,[k],!!c.draw);
 return true;
}
function playResources(s){if(!live(s))return false;const p=me(s),before=p.bot?null:snapState(s),keys=[];let i,drew=false;
 batching=true;try{while((i=p.hand.findIndex(k=>CARDS[k].cat==='res'))>=0){const k=p.hand[i];if(!play(s,i))break;keys.push(k);if(CARDS[k].draw)drew=true}}finally{batching=false}
 if(before&&keys.length)record(s,before,keys,drew);return true}
function canComplete(s,c){if(!live(s)||!c||s.boss)return false;const p=me(s);return Object.entries(c.req).every(([r,n])=>p.pool[r]>=n)&&p.pool.cargo>=need(c)}
function complete(s,id){
 const c=s.board.find(x=>x&&x.id===id),p=me(s);
 if(!canComplete(s,c))return false;
 Object.entries(c.req).forEach(([r,n])=>p.pool[r]-=n);
 p.pool.cargo-=need(c);p.profit+=c.profit;p.completed++;score(p,'contracts',c.profit);
 s.done.push({...c,req:{...c.req},captain:p.name,player:s.current,round:s.round});
 const idx=s.board.indexOf(c);s.cdisc.push(c);s.board[idx]=null;s.board[idx]=nextContract(s,idx);
 log(s,p.name+' delivered '+c.name+' for +'+c.profit+'.');ev(s,{t:'deliver',name:c.name,profit:c.profit,id:c.id});
 checkTarget(s);return true;
}
// can the active captain pay for card k right now (credits, plus resources for advanced cards)?
function canAfford(s,k){const p=me(s),c=CARDS[k];return !!c&&p.pool.cr>=c.cost&&Object.entries(c.pay||{}).every(([r,n])=>p.pool[r]>=n)}
function buy(s,k){
 const p=me(s),c=CARDS[k];
 if(!live(s)||!offered(s).includes(k)||s.market[k]<=0||p.buys<1||!canAfford(s,k))return false;
 p.pool.cr-=c.cost;Object.entries(c.pay||{}).forEach(([r,n])=>p.pool[r]-=n);p.buys--;p.discard.push(k);s.market[k]--;
 log(s,p.name+' bought '+c.n+'.');ev(s,{t:'buy',k});return true;
}
const PATROL_DEFAULT=5,PATROL_VALUES=[1,2,3,4,5];
const patrolValue=s=>PATROL_VALUES.includes(s&&s.patrolReward)?s.patrolReward:PATROL_DEFAULT;
function patrol(s){const p=me(s);if(!live(s)||p.patrolled||p.pool.combat<3||p.pool.fuel<1)return false;
 p.pool.combat-=3;p.pool.fuel--;p.patrolled=true;const pv=patrolValue(s);p.profit+=pv;score(p,'patrols',pv);if(s.threats&&!s.boss&&s.nextBoss){const was=s.nextBoss;s.nextBoss=Math.min(bossBase(s)+MAX_DELAY,s.nextBoss+PATROL_DELAY);p.delayed=(p.delayed||0)+(s.nextBoss-was);if(s.nextBoss>was)log(s,p.name+"'s patrol pushed the next pirate boss back to round "+s.nextBoss+'.')}log(s,p.name+' cleared a pirate patrol for +'+pv+'.');ev(s,{t:'patrol',v:pv});
 // intel: the patrol learns which boss comes next, for this captain only (the log does not say which)
 if(s.threats&&!s.boss&&nextThreat(s)){p.intel={key:nextBossKey(s),no:s.bossNo+1};log(s,p.name+"'s patrol intercepted pirate chatter: they know which boss is coming.");ev(s,{t:'intel'})}
 checkTarget(s);return true}
const nextBossKey=s=>{const order=s.bossOrder||BOSS_KEYS;return order[s.bossNo%order.length]};
// a captain's intel on the next boss, while it is still to come (null otherwise)
function intelFor(s,i){const p=s.players[i],x=p&&p.intel;if(!x||s.boss||x.no!==s.bossNo+1||!BOSSES[x.key])return null;return {key:x.key,...BOSSES[x.key]}}
/* ---- pirate threats ---- */
const lastRound=s=>s.winMode==='rounds'?s.maxRounds:Infinity;
// round the next boss arrives (null while one is active, threats are off, or it would land after the run)
function nextThreat(s){if(!s.threats||s.boss||!s.nextBoss)return null;return s.nextBoss<lastRound(s)?s.nextBoss:null}
function bossLeft(s,b){s.nextBoss=s.bossBase=Math.max(b.arrived+BOSS_EVERY,s.round+2)}
// the round the next boss was due before any patrols pushed it back
const bossBase=s=>s.bossBase===undefined?s.nextBoss:s.bossBase;
// how many more rounds patrols can still push the next boss back
function delayLeft(s){return nextThreat(s)?Math.max(0,bossBase(s)+MAX_DELAY-s.nextBoss):0}
// rounds and captain turns left before the boss raids (counting the current captain's turn)
function bossClock(s){const b=s.boss;if(!b)return null;const n=s.players.length;return {rounds:b.until-s.round+1,turns:(b.until-s.round)*n+(n-s.current)}}
function spawn(s){if(!s.threats||s.boss||!s.nextBoss||s.round<s.nextBoss||s.round>=lastRound(s))return false;
 const order=s.bossOrder||BOSS_KEYS,key=order[s.bossNo%order.length],b=BOSSES[key],n=s.players.length;
 const hp=Math.max(n,Math.round(STAGE_HP[Math.min(s.bossNo,STAGE_HP.length-1)]*b.hp*n));s.bossNo++;
 s.boss={key,name:b.name,trait:b.trait,hp,max:hp,merc:b.merc||MERC,raid:b.raid||RAID,bounty:b.bounty||1,regen:(b.regen||0)*n,
  arrived:s.round,until:s.round+(b.rounds||BOSS_ROUNDS)-1,dmg:s.players.map(()=>0),no:s.bossNo};
 s.players.forEach(p=>{delete p.intel});
 log(s,b.name+' blockades the trade lanes! No contracts until it is defeated.');return true}
function hit(s,n){const p=me(s),b=s.boss,d=Math.min(n,b.hp);b.hp-=d;b.dmg[s.current]+=d;p.bossDmg=(p.bossDmg||0)+d;
 if(b.hp<=0){const bounty=b.bounty||1,reward=b.dmg.map((d,i)=>d*bounty+(i===s.current?FINAL_BLOW:0));s.players.forEach((t,i)=>{t.profit+=reward[i];score(t,'boss',reward[i])});
  s.bossDone.push({name:b.name,key:b.key,bounty:b.bounty||1,no:b.no,won:true,round:s.round,max:b.max,dmg:b.dmg.slice(),final:s.current,change:reward,profit:s.players.map(t=>t.profit),seen:bots(s)});
  ev(s,{t:'bossdown',boss:b.name});
  log(s,p.name+' landed the final blow on '+b.name+' (+'+FINAL_BLOW+'). Captains earn +'+(b.bounty||1)+' favor per damage dealt. Contracts are open again.');
  s.boss=null;bossLeft(s,b);checkTarget(s)}
 return d}
const bots=s=>s.players.map((t,i)=>t.bot?i:-1).filter(i=>i>=0);
// boss results a human captain has not confirmed yet
function unseen(s,i){return (s.bossDone||[]).findIndex(r=>r.seen&&!r.seen.includes(i))}
function confirmBoss(s,k,i){const r=(s.bossDone||[])[k];if(!r||!r.seen||r.seen.includes(i))return false;r.seen.push(i);return true}
function attack(s){const p=me(s);if(!live(s)||!s.boss||p.pool.combat<1)return false;
 const c=p.pool.combat;p.pool.combat=0;const bn=s.boss.name,d=hit(s,c*(p.dbl?2:1));ev(s,{t:'hit',d,via:'combat',boss:bn,dbl:!!p.dbl});log(s,p.name+' hit the pirates for '+d+' damage.');return true}
const mercCost=s=>s.boss?(s.boss.merc||MERC):MERC;
function mercs(s){const p=me(s);if(!live(s)||!s.boss||p.pool.cr<mercCost(s))return false;
 p.pool.cr-=mercCost(s);const bn=s.boss.name;hit(s,1);ev(s,{t:'hit',d:1,via:'mercs',boss:bn});log(s,p.name+' hired mercenaries for 1 damage.');return true}
function raid(s){const b=s.boss,amt=b.raid||RAID,low=Math.min(...b.dmg),least=b.dmg.map(d=>d===low),lost=s.players.map((t,i)=>-Math.min(least[i]?amt*2:amt,t.profit));s.players.forEach((t,i)=>{t.profit+=lost[i];score(t,'raided',lost[i])});
 s.bossDone.push({name:b.name,key:b.key,raid:amt,least,no:b.no,won:false,round:s.round,max:b.max,hp:b.hp,dmg:b.dmg.slice(),change:lost,profit:s.players.map(t=>t.profit),seen:bots(s)});
 ev(s,{t:'raid',boss:b.name,amt});log(s,b.name+' raided every captain for '+amt+' favor ('+amt*2+' from the least helpful) and left the lanes.');s.boss=null;bossLeft(s,b)}
function cashIn(s){const p=me(s);if(!live(s)||p.pool.cr<CASH)return false;
 p.pool.cr-=CASH;p.profit++;score(p,'cash',1);ev(s,{t:'cash'});log(s,p.name+' cashed in '+CASH+' credits for +1 favor.');checkTarget(s);return true}
function scrap(s,i){const p=me(s);if(!live(s)||p.scrapped||p.pool.cr<1||!Number.isInteger(i)||i<0||i>=p.hand.length||CARDS[p.hand[i]].leader)return false;
 p.pool.cr--;const k=p.hand.splice(i,1)[0];s.trash.push(k);(p.scrappedCards=p.scrappedCards||[]).push(k);p.scrapped=true;log(s,p.name+' scrapped '+CARDS[k].n+'.');ev(s,{t:'scrap',k});return true}
function end(s){
 if(!live(s))return false;
 const p=me(s);clearUndo(s);
 if(typeof p.turnStart==='number'){const dt=Math.max(0,clock.now()-p.turnStart);p.time=(p.time||0)+dt;p.turns=(p.turns||0)+1;p.lastTurn=dt;delete p.turnStart}
 p.discard.push(...p.hand,...p.played);p.hand=[];p.played=[];p.pool=fresh();
 p.buys=1;p.actions=s.actionLimit;p.patrolled=false;p.scrapped=false;p.dbl=false;p.turnPlayed=[];draw(s,p,5);
 s.current++;
 if(s.current>=s.players.length){
  s.current=0;
  if(s.winMode==='rounds'&&s.round>=s.maxRounds){s.over=true;s.phase='over';log(s,'The run is over. Highest favor wins.');slowPlay(s);return true}
  if(s.boss&&s.round>=s.boss.until)raid(s);
  else if(s.boss&&s.boss.regen&&s.boss.hp<s.boss.max){const r=Math.min(s.boss.regen,s.boss.max-s.boss.hp);s.boss.hp+=r;log(s,s.boss.name+' repaired '+r+' hull.')}
  // race mode: the target is checked here, at the end of the round, after any raid
  if(s.winMode==='profit'){const h=holders(s);
   if(h.length){s.finalRound=s.round;s.over=true;s.phase='over';log(s,'End of round '+s.round+': '+h.map(p=>p.name).join(' and ')+' '+(h.length>1?'hold':'holds')+' the favor target. The run is over. Highest favor wins.');slowPlay(s);return true}
   if(s.finalRound!==null){s.finalRound=null;log(s,'End of round '+s.round+': nobody holds the favor target. The race goes on.')}}
  s.round++;
  if(s.factions&&s.round===LEADER_ROUND){s.players.forEach(p=>{const f=FACTIONS.find(x=>x.id===p.faction);if(f&&f.leader)p.discard.push(f.leader)});
   log(s,'The faction leaders join their fleets: each captain adds their leader to their discard pile.');ev(s,{t:'leaders'})}
  spawn(s);
 }
 s.phase='handoff';return true;
}
// average turn time (ms) of a human captain with enough timed turns, else null
const avgTurn=p=>!p.bot&&(p.turns||0)>=SLOW_TURNS?p.time/p.turns:null;
function slowPlay(s){if(!s.slowPenalty||s.slowDone)return;s.slowDone=true;
 const hs=s.players.map((p,i)=>({p,i,avg:avgTurn(p)})).filter(x=>x.avg!==null);if(hs.length<2)return;
 const top=Math.max(...hs.map(x=>x.avg));
 hs.filter(x=>x.avg===top).forEach(x=>{const o=hs.filter(y=>y!==x).map(y=>y.avg).sort((a,b)=>a-b),m=o.length%2?o[(o.length-1)/2]:(o[o.length/2-1]+o[o.length/2])/2;
  if(x.avg<SLOW_MIN||x.avg<SLOW_RATIO*m)return;const amt=Math.min(SLOW_PENALTY,x.p.profit);x.p.profit-=amt;score(x.p,'slow',-amt);
  log(s,x.p.name+' took the longest turns (average '+Math.round(x.avg/1000)+' s against a table median of '+Math.round(m/1000)+' s): slow-play penalty −'+amt+' favor.');ev(s,{t:'slow',v:x.i,amt})})}
function migrate(s){if(!s.contractMode)s.contractMode='classic';if(!PATROL_VALUES.includes(s.patrolReward))s.patrolReward=PATROL_DEFAULT;s.players.forEach(p=>{if(typeof p.turnStart==='number')p.turnStart=clock.now()});if(!s.offer){s.offer=MARKET.slice();s.marketMode='full'}if(s.players.some(p=>!p.ship))assignShips(s.players);(s.bossDone||[]).forEach(r=>{if(!r.seen)r.seen=s.players.map((t,i)=>i)});if(!s.bossOrder)s.bossOrder=BOSS_KEYS.slice();if(s.threats&&s.nextBoss===undefined)s.nextBoss=s.boss?null:Math.max(s.round+1,BOSS_EVERY);if(s.boss&&!s.boss.key){s.boss.key='dread';s.boss.merc=MERC;s.boss.raid=RAID;s.boss.bounty=1;s.boss.regen=0}if(s.threats===undefined){s.threats=false;s.bossNo=0;s.boss=null;s.bossDone=[]}MARKET.forEach(k=>{if(!(k in s.market))s.market[k]=Math.max(10,4+2*s.players.length)});s.players.forEach(p=>{p.scrappedCards=p.scrappedCards||[]});return s}
const W={deal:7,house:8,quarter:6,pack:5,borer:4,barge:3.5,vault:4,gunship:3.5,probe:4,deck:4.5,broker:2,wing:4,buyout:2.5,charter:6,salvage:3.5,weapons:3.5,reactor:5.5,hidden:5.5,quantum:7,drill:6.5};
const bestBuyout=s=>buyoutTargets(s).sort((a,b)=>b.profit-a.profit)[0];
function buyoutWorth(s){const t=bestBuyout(s);if(!t)return false;const board=s.board.filter(c=>canComplete(s,c)).map(c=>c.profit);return !board.length||t.profit>Math.max(...board)}
function* playAllSteps(s){
 if(!live(s))return;
 const p=me(s);let si,ri;
 while((si=p.hand.indexOf('salvage'))>=0&&canPlay(s,si)){const t=['scrip','drum','sample'].map(k=>p.hand.indexOf(k)).find(x=>x>=0);play(s,si,t===undefined?-1:t);yield}
 while((ri=p.hand.findIndex(k=>CARDS[k].cat==='res'))>=0){play(s,ri);yield}
 let g=0;
 while(g++<150){
  const cand=p.hand.map((k,i)=>({k,i})).filter(x=>canPlay(s,x.i)&&(x.k!=='buyout'||buyoutWorth(s)));
  if(!cand.length)break;
  const val=x=>{const c=CARDS[x.k];if(c.draw)return 10+c.draw;
   const pool={...p.pool};Object.entries(c.g).forEach(([r,n])=>pool[r]+=n);
   const opens=s.board.some(b=>Object.entries(b.req).every(([r,n])=>pool[r]>=n)&&pool.cargo>=need(b));
   return x.k==='buyout'?1:opens?9:x.k==='deck'?7:x.k==='broker'?6:x.k==='gunship'?5:3};
  cand.sort((a,b)=>val(b)-val(a));
  const foe=s.players.map((t,i)=>({i,pr:t.profit})).filter(t=>t.i!==s.current).sort((a,b)=>b.pr-a.pr)[0];
  play(s,cand[0].i,cand[0].k==='buyout'?bestBuyout(s).id:foe&&foe.i);yield;
  while((ri=p.hand.findIndex(k=>CARDS[k].cat==='res'))>=0){play(s,ri);yield}
 }
}
function playAll(s){if(!live(s))return false;for(const _ of playAllSteps(s));return true}
// one computer captain's turn, one move per step (botTurn runs it all at once)
function* botSteps(s){
 if(s.over||!me(s).bot)return;
 if(s.phase==='handoff'){begin(s);yield}
 if(needsFaction(s)){const left=factionsLeft(s);chooseFaction(s,left[Math.floor(rnd(s)*left.length)]);yield}
 const p=me(s);yield* playAllSteps(s);
 for(let n=0;n<10;n++){const ch=s.board.filter(c=>canComplete(s,c)).sort((a,b)=>b.profit-a.profit);if(!ch.length)break;complete(s,ch[0].id);yield}
 const owned=()=>{const a=[...p.deck,...p.discard,...p.hand,...p.played];return Object.fromEntries(MARKET.map(k=>[k,a.filter(t=>t===k).length]))};
 while(p.buys>0){
  const o=owned(),ch=offered(s).filter(k=>s.market[k]>0&&canAfford(s,k));
  if(!ch.length)break;
  const war=s.boss||(nextThreat(s)&&nextThreat(s)-s.round<=2),cb=k=>war&&CARDS[k].g.combat?2:1;
  const v=k=>W[k]*cb(k)/(o[k]+1)+rnd(s)*.25;
  ch.sort((a,b)=>v(b)-v(a));buy(s,ch[0]);yield;
 }
 if(s.boss){if(attack(s))yield;while(s.boss&&mercs(s))yield;}
 if(!s.boss&&patrol(s))yield;
 while(cashIn(s))yield;
 end(s);
}
function botTurn(s){if(s.over||!me(s).bot)return false;for(const _ of botSteps(s));return true}
const commit=f=>function(s,...a){const r=f(s,...a);if(r)clearUndo(s);return r};
return {canUndo,requestUndo,voteUndo,cancelUndo,undoLabel,undoVoters,
 begin:commit(begin),buy:commit(buy),complete:commit(complete),patrol:commit(patrol),cashIn:commit(cashIn),scrap:commit(scrap),attack:commit(attack),mercs:commit(mercs),
 tierOf,tierSlots,contractsLeft:s=>s.contractMode==='tiers'?[1,2,3].map(t=>s.tdeck[t].length):[s.cdeck.length],patrolValue,PATROL_DEFAULT,PATROL_VALUES,buyoutTargets,canAfford,intelFor,clock,avgTurn,SLOW_PENALTY,SLOW_RATIO,SLOW_MIN,SLOW_TURNS,LEADER_ROUND,needsFaction,factionsLeft,chooseFaction:commit(chooseFaction),FACTIONS,FACTION_IDS,RES,RLABEL,CARDS,MARKET,CORE,SPECIALISTS,offered,TEMPLATES,create,me,live,canPlay,play,playResources,playAll,canComplete,CASH,end,botTurn,botSteps,deckSize,need,migrate,delayLeft,SHIPS,SHIP_IDS,assignShips,MAX_DELAY,mercCost,BOSSES,BOSS_KEYS,bossClock,BOSS_EVERY,PATROL_DELAY,unseen,confirmBoss,nextThreat,MERC,RAID,FINAL_BLOW,BOSS_ROUNDS};
})();
if(typeof module!=='undefined')module.exports=Engine;
