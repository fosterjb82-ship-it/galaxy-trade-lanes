const E=Engine,SP=Sprites,$=id=>document.getElementById(id);
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PV=()=>typeof s!=='undefined'&&s?E.patrolValue(s):(cfg.patrolReward||5);
let s=null,screen='setup',scrollPos=0,handX=0;
// online play: ME is this browser's seat (null = one shared device, the usual mode)
let ME=null;
const myTurn=()=>!!s&&s.phase==='action'&&!s.over&&(ME===null?!s.players[s.current].bot&&!(typeof playingBack==='function'&&playingBack()):s.current===ME);
const viewer=()=>ME===null?s.current:ME;
const cfg={contractMode:'classic',patrolReward:5,slowPenalty:0,factions:0,order:'listed',humans:1,bots:2,threats:1,market:'standard',cpuSpeed:'normal',winMode:'rounds',rounds:16,actionLimit:2,target:80,boardSize:4,ships:['hauler','courier','corvette','explorer','miner','clipper'],names:['Captain 1','Captain 2','Captain 3','Captain 4','Captain 5','Captain 6']};
const BOTS=['Nova Syndicate','Orion Freight','Vesta Lines','Kestrel Haulage','Pallas Combine'];
const MUS='lanehaul-music-v1';
const SCALE=1.5,AW=Math.round(88*SCALE),AH=Math.round(52*SCALE);
const SAVE='lanehaul-run-v2',REC='lanehaul-records-v1';
function save(){try{localStorage.setItem(SAVE,JSON.stringify(s))}catch(e){}}
function records(){try{return JSON.parse(localStorage.getItem(REC)||'[]')}catch(e){return []}}
function record(){const a=records();
 s.players.forEach((p,i)=>{if(p.bot||a.some(r=>r.id===s.id+':'+i))return;
  a.push({id:s.id+':'+i,name:p.name,profit:p.profit,done:p.completed,round:s.round,mode:s.winMode,limit:s.actionLimit,rank:1+s.players.filter(t=>t.profit>p.profit).length})});
 try{localStorage.setItem(REC,JSON.stringify(a.sort((x,y)=>y.profit-x.profit).slice(0,30)))}catch(e){}}

const px=(url,w,h,cls)=>'<img class="px'+(cls?' '+cls:'')+'" src="'+url+'" width="'+w+'" height="'+h+'" alt="">';
const icon=(k,m=2)=>px(SP.iconURL(k),10*m,10*m,'ic');
const SHORT={fuel:'fuel',ore:'ore',tech:'tech',cr:'cr',combat:'cbt',cargo:'hold'};

function hide(){$('overlay').hidden=true;$('app').inert=false}
function modal(h,wide){$('dialog').className='dialog notch'+(wide?' wide':'');$('dialog').innerHTML=h;$('overlay').hidden=false;$('app').inert=true;$('dialog').focus({preventScroll:true})}
function notify(t){const x=document.createElement('div');x.className='toast';x.setAttribute('role','status');x.textContent=t;document.body.append(x);setTimeout(()=>x.remove(),2600)}

/* ---------- setup ---------- */
function collect(){document.querySelectorAll('[data-name]').forEach(el=>{cfg.names[Number(el.dataset.name)]=el.value})}
function field(id,title,opts){return '<div><label for="'+id+'">'+title+'</label><select id="'+id+'">'+opts.map(([v,l])=>'<option value="'+v+'"'+(String(cfg[id])===String(v)?' selected':'')+'>'+l+'</option>').join('')+'</select></div>'}
function renderSetup(){
 screen='setup';hide();$('status').innerHTML='';const n=cfg.humans;
 $('stage').innerHTML='<section class="setup"><div><div class="eyebrow">A deck-building freight race for 2 to 6 captains</div><h1>Build the deck.<br><span>Win the manifest.</span></h1><p class="mute" style="max-width:520px">Buy cards, load your hold and race rival captains to the same public contracts. Favor is the score. Credits vanish when your turn ends.</p>'
 +'<div class="fields">'
 +field('humans','Human captains',[1,2,3,4,5,6].map(v=>[v,v===1?'1 (solo)':v+' (pass-and-play)']))
 +field('bots','Computer captains',Array.from({length:6-cfg.humans+1},(_,v)=>v).filter(v=>v+cfg.humans>=2).map(v=>[v,v===0?'None':v+' computer'+(v>1?'s':'')]))
 +field('actionLimit','Orders per turn',[[2,'Two orders (recommended)'],[0,'Unlimited']])
 +field('winMode','Victory',[['rounds','Highest favor after set rounds'],['profit','Race to a favor target']])
 +(cfg.winMode==='rounds'?field('rounds','Run length',[[10,'10 rounds'],[12,'12 rounds'],[16,'16 rounds (recommended)'],[20,'20 rounds']]):field('target','Favor target',[[50,'50 favor'],[80,'80 favor'],[120,'120 favor']]))
 +field('boardSize','Contract board',[[3,'3 contracts'],[4,'4 contracts'],[5,'5 contracts']])
 +field('contractMode','Contract board',[['classic','Classic: one easy contract always, bigger ones unlock by round'],['tiers','Tiers: separate easy, medium and big decks (1 / 2 / 1 on 4 contracts)']])
 +field('patrolReward','Pirate patrol reward',[[5,'+5 favor (standard)'],[4,'+4 favor'],[3,'+3 favor'],[2,'+2 favor'],[1,'+1 favor']])
 +field('slowPenalty','Slow-play penalty',[[0,'Off'],[1,'On: −5 favor for the slowest captain if well over the table']])
 +field('factions','Factions',[[0,'Off'],[1,'On: pick a faction on your first turn']])
 +field('order','Turn order',[['listed','As listed (captains first)'],['random','Random']])
 +field('market','Card market',[['standard','Standard: 6 core + 6 random specialists'],['full','Full: every card']])
 +field('threats','Pirate threats',[[1,'On: boss battles (recommended)'],[0,'Off']])
 +(cfg.bots?field('cpuSpeed','Computer turns',[['normal','Watch at normal speed'],['slow','Watch slowly'],['fast','Watch quickly'],['instant','Instant']]):'')
 +'</div><div class="capfields">'+Array.from({length:n},(_,i)=>'<div class="capf"><label for="nm'+i+'">Captain '+(i+1)+'</label><input id="nm'+i+'" data-name="'+i+'" maxlength="24" value="'+esc(cfg.names[i])+'">'+shipPicker(i,n)+'</div>').join('')+'</div>'+(cfg.factions?'<p class="mute facnote">Factions are on: once the run begins, each captain picks a faction on their first turn, in turn order.</p>':'')
 +'<div class="btns" style="margin-top:4px"><button class="primary" data-a="start">Launch run</button><button data-a="tutorial">Tutorial</button><button data-a="rules">How to play</button></div></div>'
 +'<div class="heroart">'+px(SP.heroURL(),576,256)+'<div class="feat"><div><b>BUILD</b> Bought cards land in your discard pile and arrive in later hands.</div><div><b>LOAD</b> Cargo space is per turn, so play Hold Rigs and Barges before you deliver.</div><div><b>CLAIM</b> The board is shared. First captain to pay a contract takes the favor.</div></div></div></section>';
}
function start(){collect();scrollPos=0;handX=0;
 const players=Array.from({length:cfg.humans},(_,i)=>({name:(cfg.names[i]||'').trim()||'Captain '+(i+1),ship:cfg.ships[i]}));
 for(let i=0;i<cfg.bots;i++)players.push({name:BOTS[i],bot:true});
 stopPlayback();vicSeat=null;s=E.create({...cfg,slowPenalty:!!cfg.slowPenalty,factions:!!cfg.factions,threats:cfg.threats!==0,mode:cfg.humans>1?'local':'solo',players});s.cpuSpeed=cfg.cpuSpeed;seenBoss=0;screen='game';
 if(s.order==='random')notify('Random turn order: '+s.players.map(p=>p.name).join(' → ')+'. '+s.players[0].name+' goes first.');settle();
}
const SPEEDS={slow:1100,normal:620,fast:260,instant:0},SPEED_NAMES={slow:'Slow',normal:'Normal',fast:'Fast',instant:'Instant'};
let playTimer=null,playGen=null;
const cpuDelay=()=>{const v=SPEEDS[(s&&s.cpuSpeed)||'normal'];return v===undefined?620:v};
const playingBack=()=>playTimer!==null;
function stopPlayback(){if(playTimer)clearTimeout(playTimer);playTimer=null;playGen=null}
function finishSettle(){if(s.over)record();save();render();phase()}
function settle(){
 if(playingBack())return;
 if(!s.over&&E.me(s).bot&&cpuDelay()>0){save();hide();playTimer=setTimeout(botStep,300);return}
 let g=0;while(!s.over&&E.me(s).bot&&g++<s.players.length)E.botTurn(s);finishSettle()}
// one computer move per tick, so everyone can follow it
function botStep(){
 if(screen!=='game'||!s){stopPlayback();return}
 if(!playGen){if(s.over||!E.me(s).bot){stopPlayback();finishSettle();return}playGen=E.botSteps(s)}
 const r=playGen.next();render();
 if(r.done){playGen=null;save();playTimer=setTimeout(botStep,Math.max(200,cpuDelay()*.9))}else playTimer=setTimeout(botStep,cpuDelay())}
function skipPlayback(){if(!playingBack())return;clearTimeout(playTimer);playTimer=null;if(playGen){for(const _ of playGen);playGen=null}
 let g=0;while(!s.over&&E.me(s).bot&&g++<s.players.length)E.botTurn(s);finishSettle()}
function cycleSpeed(){const order=['slow','normal','fast','instant'],cur=(s&&s.cpuSpeed)||'normal';s.cpuSpeed=cfg.cpuSpeed=order[(order.indexOf(cur)+1)%order.length];if(s.cpuSpeed==='instant')skipPlayback();else render()}
function act(fn,snd){if(!s||screen!=='game')return;if(fn()===false){notify('Not enough resources, cargo, credits, orders or deals for that.');return}if(snd)Music.sfx(snd);settle()}

/* ---------- game view ---------- */
const tok=(r,n,met)=>'<span class="tok '+(met?'met':'miss')+'" style="--rc:var(--c-'+r+')" title="'+E.RLABEL[r]+'">'+icon(r,1.6)+n+'</span>';
// what a card produces, as resource icons on its art
function gainBadge(k){const c=E.CARDS[k];if(!c)return '';const g=Object.entries(c.g).map(([r,n])=>'<span style="--rc:var(--c-'+r+')">'+icon(r,1.8)+'<b>'+n+'</b></span>');
 if(c.vp)g.push('<span style="--rc:var(--amber)">'+icon('star',1.8)+'<b>'+c.vp+'</b></span>');return g.length?'<span class="badge gain">'+g.join('')+'</span>':''}
/* ---------- magnified card view: right-click, hold the mouse still for a moment, or press and hold on a phone ---------- */
const DWELL_MS=1000;
const RES_TIP={fuel:'Every contract needs fuel, and pirate patrols burn 1.',ore:'Ore fills contracts but needs 1 cargo space per ore.',tech:'Tech fills contracts but needs 1 cargo space per tech.',cr:'Credits buy cards, hire mercenaries and cash in (4 → 1 favor).',combat:'Combat covers armed contracts, pirate patrols and boss fights.',cargo:'Cargo space carries ore and tech; you start each turn with 1.'};
function ownedCount(p,k){return p?[...p.hand,...p.deck,...p.discard,...p.played].filter(x=>x===k).length:0}
function cardDetail(k){const c=E.CARDS[k],me=s&&s.players&&s.players[viewer()],facts=[];
 facts.push(c.cost?icon('cr',1.6)+'<span>Costs <b>'+costText(k)+'</b>'+(c.pay?' (from your pool when you buy)':'')+(s&&s.market&&s.market[k]!==undefined?' · <b>'+s.market[k]+'</b> left in the market':'')+'</span>':'<span>Starter card (every captain begins with it)</span>');
 facts.push(c.cat==='res'?'<span class="tg">Free to play: does not use an order.</span>':'<span class="ag">'+(c.refund?orderNote(c):'Uses 1 order ('+(s&&s.actionLimit===0?'unlimited orders':'2 per turn')+').')+'</span>');
 if(me&&(me.hand.length||me.deck.length)&&!me.hand.includes('?')){const n=ownedCount(me,k);facts.push('<span>You own <b>'+n+'</b> cop'+(n===1?'y':'ies')+'</span>')}
 const tips=Object.keys(c.g).map(r=>'<li style="--rc:var(--c-'+r+')">'+icon(r,1.6)+'<span><b>'+E.RLABEL[r]+'.</b> '+RES_TIP[r]+'</span></li>');
 if(c.draw)tips.push('<li>'+icon('cargo',1.6)+'<span><b>Draw.</b> Drawn cards arrive at once and can be played this turn.</span></li>');
 if(c.vp)tips.push('<li>'+icon('star',1.6)+'<span><b>Favor.</b> Added straight to your score every time you play it.</span></li>');
 return '<div class="art">'+px(SP.cardURL(k),88*5,52*5)+gainBadge(k)+(c.cost?'<span class="badge tl">'+costIcons(k,2)+'</span>':'')+'</div>'
  +'<div class="cdb"><div class="kind">'+(c.cat==='res'?'Resource':'Order')+' · '+c.kind+'</div><h3>'+c.n+'</h3><p class="ctext">'+c.t+'</p><div class="facts">'+facts.map(f=>'<div>'+f+'</div>').join('')+'</div>'+(tips.length?'<ul class="tips">'+tips.join('')+'</ul>':'')+'</div>'}
function contractDetail(c,done){const p=s.players[viewer()],mine=!done&&myTurn(),need=E.need(c),rows=Object.entries(c.req).map(([r,n])=>({r,n,have:p.pool[r]}));
 if(need)rows.push({r:'cargo',n:need,have:p.pool.cargo,note:'cargo space for '+need+' ore/tech'});
 const missing=rows.filter(x=>x.have<x.n);
 const status=done?'<div class="cstat ok">Delivered by '+esc(done.captain)+' in round '+done.round+'</div>':s.boss?'<div class="cstat bad">Blockaded by '+esc(s.boss.name)+': no deliveries until it is beaten</div>'
  :!mine?'<div class="cstat">'+esc(E.me(s).name)+'\'s turn: the first captain to pay for it takes it</div>':missing.length?'<div class="cstat bad">Missing '+missing.map(x=>(x.n-x.have)+' '+(x.r==='cargo'?'cargo space':E.RLABEL[x.r].toLowerCase())).join(', ')+'</div>':'<div class="cstat ok">Ready to deliver</div>';
 return '<div class="art">'+px(SP.sceneURL(c.dest,c.id),88*5,52*5)+'<span class="badge profit">'+icon('star',2.2)+'+'+c.profit+'</span></div>'
  +'<div class="cdb"><div class="kind">Contract · to '+esc(c.dest)+' · '+(c.req.combat?'Armed':'Freight')+'</div><h3>'+esc(c.name)+'</h3><p class="ctext">Pay the resources below to earn <b class="acc">+'+c.profit+' favor</b>. Ore and tech also need 1 cargo space each.</p>'
  +'<table class="reqt"><thead><tr><th>Needs</th><th></th>'+(mine?'<th>You have</th><th></th>':'')+'</tr></thead><tbody>'+rows.map(x=>'<tr style="--rc:var(--c-'+x.r+')"><td>'+icon(x.r,1.8)+(x.note||E.RLABEL[x.r])+'</td><td><b>'+x.n+'</b></td>'+(mine?'<td>'+x.have+'</td><td class="'+(x.have>=x.n?'ok':'bad')+'">'+(x.have>=x.n?'✓':'✗')+'</td>':'')+'</tr>').join('')+'</tbody></table>'+status+'</div>'}
let det=null,dwell=null,dwellEl=null,pressT=null,pressFired=false;
function detailFor(el){
 if(el.dataset.mk)return cardDetail(el.dataset.mk);
 if(el.dataset.hand!==undefined){const k=(s.players[viewer()]||{hand:[]}).hand[Number(el.dataset.hand)];return k&&E.CARDS[k]?cardDetail(k):null}
 if(el.dataset.k)return cardDetail(el.dataset.k);
 if(el.dataset.cid){const c=s.board.find(x=>x&&String(x.id)===el.dataset.cid);return c?contractDetail(c):null}
 if(el.dataset.dn!==undefined){const d=s.done[Number(el.dataset.dn)];return d?contractDetail(d,d):null}
 if(el.dataset.did!==undefined){const seat=typeof vicSeat==='number'?vicSeat:0,d=s.done.filter(x=>x.player===seat)[Number(el.dataset.did)];return d?contractDetail(d,d):null}
 return null}
function hideDetail(){if(det){det.remove();det=null}}
function showDetail(el,pinned){if(!s)return;const html=detailFor(el);if(!html)return;hideDetail();const mp=document.querySelector('.mpop');if(mp)mp.remove();
 det=document.createElement('div');det.className='cdetail notch'+(pinned?' pinned':'');det.setAttribute('role','dialog');det.setAttribute('aria-label','Card details');
 det.innerHTML=html+'<div class="chint">'+(pinned?'Click anywhere or press Esc to close':'Right-click a card to keep this open')+'</div>';document.body.append(det);det._src=el;
 const z=typeof zoomK==='function'?zoomK():1,r=el.getBoundingClientRect(),W=innerWidth/z,H=innerHeight/z,dw=det.offsetWidth,dh=det.offsetHeight;
 if(!DESK){det.classList.add('phone');return}
 let left=r.right/z+16;if(left+dw>W-12)left=r.left/z-dw-16;if(left<12)left=Math.max(12,(W-dw)/2);
 det.style.left=left+'px';det.style.top=Math.max(12,Math.min(H-dh-12,(r.top+r.height/2)/z-dh/2))+'px'}
const DSEL='.ctr[data-dn],.pc[data-hand],.pc[data-mk],.ctr[data-cid],.tcard[data-k],.dtile[data-k],.vcard[data-did]';
document.addEventListener('contextmenu',e=>{const el=e.target.closest&&e.target.closest(DSEL);if(!el)return;e.preventDefault();clearTimeout(dwell);showDetail(el,true)});
document.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse')return;const el=e.target.closest&&e.target.closest(DSEL);
 if(el===dwellEl)return;clearTimeout(dwell);dwellEl=el;if(det&&!det.classList.contains('pinned')&&det._src!==el)hideDetail();
 if(el)dwell=setTimeout(()=>{if(dwellEl===el&&document.body.contains(el)&&!(det&&det.classList.contains('pinned')))showDetail(el,false)},DWELL_MS)});
document.addEventListener('pointerdown',e=>{clearTimeout(dwell);
 if(det&&!e.target.closest('.cdetail')){hideDetail()}
 if(e.pointerType==='touch'){const el=e.target.closest&&e.target.closest(DSEL);pressFired=false;clearTimeout(pressT);if(el)pressT=setTimeout(()=>{pressFired=true;showDetail(el,true)},450)}},true);
['pointerup','pointercancel','pointermove'].forEach(n=>document.addEventListener(n,e=>{if(e.pointerType==='touch'&&(n!=='pointermove'||Math.abs(e.movementX)+Math.abs(e.movementY)>6))clearTimeout(pressT)},true));
document.addEventListener('click',e=>{if(pressFired){pressFired=false;e.preventDefault();e.stopPropagation()}},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&det){hideDetail();e.stopPropagation()}},true);
addEventListener('scroll',()=>{if(det&&!det.classList.contains('pinned'))hideDetail()},true);
// desktop: the countdown to the next pirate boss, as a tile the size of a contract (which boss stays secret)
/* ---------- patrol intel: the next boss, for the patrolling captain only ---------- */
function intelSeat(){if(!s)return null;if(ME!==null)return ME;const humans=s.players.map((p,i)=>i).filter(i=>!s.players[i].bot);
 if(humans.length===1)return humans[0];return !s.players[s.current].bot&&s.phase==='action'?s.current:null}
const myIntel=()=>{const i=intelSeat();return i===null?null:E.intelFor(s,i)};
let intelShown='';
function intelReveal(){const x=myIntel();if(!x){intelShown='';return}const key=s.id+':'+x.key+':'+intelSeat();if(key===intelShown)return;intelShown=key;
 if(screen!=='game'||!$('overlay').hidden)return;Music.sfx('boss');
 modal('<div class="intel"><div class="eyebrow">Pirate patrol · intercepted chatter · only you can see this</div><h2>The next boss is the '+esc(x.name)+'.</h2><div class="intelrow"><img class="px" src="'+SP.bossURL(x.key)+'" alt=""><div><b>'+esc(x.name)+'</b><p class="trait">'+esc(x.trait)+'</p><p class="mute">It stays revealed on your boss countdown until it arrives. The other captains only know that you have intel.</p></div></div><div class="btns"><button class="primary" data-a="close">Got it</button></div></div>')}
function threatTile(){const n=E.nextThreat(s);if(!n||s.over||s.boss)return '';const k=n-s.round,dl=E.delayLeft(s),x=myIntel();
 return '<article class="pc ttile notch'+(k<=1?' soon':'')+(x?' intel':'')+'" title="Next pirate boss: round '+n+'"><div class="art">'+(x?px(SP.bossURL(x.key),AW,AH)+'<span class="itag">Your intel</span>':px(SP.bossURL('dread'),AW,AH)+'<div class="tq">?</div>')
  +'<span class="badge tcnt"><b>'+k+'</b>round'+(k===1?'':'s')+'</span>'+(k<=1?'<div class="go blk">NEXT ROUND!</div>':'')+'</div>'
  +'<div class="pb"><h3>'+(x?esc(x.name):'Pirate boss')+'</h3><div class="dest">Arrives in round '+n+' · blocks all contracts</div>'+(x?'<div class="ttrait">'+esc(x.trait)+'</div>':'')
  +'<div class="tpips" aria-hidden="true">'+Array.from({length:Math.max(k,E.BOSS_EVERY)},(_,i)=>'<i'+(i<k?' class="on"':'')+'></i>').join('')+'</div>'
  +'<p class="tnote">'+icon('combat',1.6)+(dl?'Pirate patrol pushes it back 1 round · '+dl+' more possible':'Patrols cannot delay it any further')+'</p></div></article>'}
function ctrCard(c){const p=E.me(s),ready=myTurn()&&E.canComplete(s,c),nd=E.need(c);
 return '<article class="pc ctr notch'+(ready?' ready':'')+'" data-cid="'+c.id+'"><div class="art">'+px(SP.sceneURL(c.dest,c.id),AW,AH)+'<span class="badge profit">'+icon('star',1.6)+'+'+c.profit+'</span>'+(s.contractMode==='tiers'?'<span class="badge ctier t'+E.tierOf(c)+'" title="Tier '+['I','II','III'][E.tierOf(c)-1]+' contract">'+['I','II','III'][E.tierOf(c)-1]+'</span>':'')+(ready?'<div class="go">READY TO DELIVER</div>':'')+(s.boss?'<div class="go blk">BLOCKADED</div>':'')+'</div>'
 +'<div class="pb"><h3>'+esc(c.name)+'</h3><div class="dest">To '+esc(c.dest)+' · '+(c.req.combat?'Armed':'Freight')+'</div>'
 +'<div class="reqs">'+Object.entries(c.req).map(([r,n])=>tok(r,n,p.pool[r]>=n)).join('')+(nd?tok('cargo',nd,p.pool.cargo>=nd):'')+'</div>'
 +'<button class="'+(ready?'primary':'')+'" data-a="complete" data-id="'+c.id+'"'+(ready?'':' disabled')+'>'+(s.boss?'Blockaded':'Deliver')+'</button></div></article>'}
function bossPanel(compact){const b=s.boss,p=E.me(s),on=myTurn();
 if(!b){const n=E.nextThreat(s);if(!n||s.over)return '';const k=n-s.round;
  const x=myIntel();return '<div class="threat'+(k<=1?' soon':'')+(x?' intel':'')+'">'+(x?'<img class="px tiart" src="'+SP.bossURL(x.key)+'" alt="">':icon('combat',1.6))+'<span class="tcount"><b>'+k+'</b>round'+(k===1?'':'s')+'</span><span>'+(x?'<b class="acc">Your intel: '+esc(x.name)+'.</b> '+esc(x.trait)+' ':'')+(k<=1?'<b>Pirate boss next round!</b> ':'Next pirate boss in round '+n+'. ')+'It blocks all contracts. '+(E.delayLeft(s)?'A pirate patrol can push it back 1 round ('+E.delayLeft(s)+' more possible).':'Patrols cannot delay it any further.')+'</span></div>'}
 const clk=E.bossClock(s),left=clk.rounds,total=b.until-b.arrived+1,dmgN=p.pool.combat*(p.dbl?2:1),pct=Math.round(b.hp/b.max*100);
 const clock='<div class="bclock'+(left<=1?' last':'')+'" title="Raids at the end of round '+b.until+'"><span class="pips">'+Array.from({length:total},(_,i)=>'<i'+(i<left?' class="on"':'')+'></i>').join('')+'</span><b>'+left+'</b> round'+(left===1?'':'s')+' left · '+clk.turns+' captain turn'+(clk.turns===1?'':'s')+(left<=1?' · <em>last round!</em>':'')+'</div>';
 const btns='<div class="bbtns"><button class="primary" data-a="attack"'+(on&&p.pool.combat>0?'':' disabled')+'>Attack · '+dmgN+' damage'+(p.dbl&&p.pool.combat?' (×2)':'')+'</button><button data-a="mercs"'+(on&&p.pool.cr>=b.merc?'':' disabled')+'>Hire mercenaries · '+b.merc+' cr → 1</button></div>';
 const bar='<div class="hp"><i style="width:'+pct+'%"></i><span>'+b.hp+' / '+b.max+' hull</span></div>';
 if(compact)return '<section class="boss compact notch"><div class="bhead"><b>'+esc(b.name)+'</b></div>'+clock+bar+btns+'</section>';
 return '<section class="boss notch"><div class="bart">'+px(SP.bossURL(b.key||b.no),176,104)+'</div><div class="bbody"><div class="eyebrow">Pirate boss · blockading all contracts</div><h3>'+esc(b.name)+'</h3><div class="trait">'+esc(b.trait||'')+'</div>'+clock+bar
  +'<p class="mute">Team up: every captain spends combat or credits to damage it. Beaten: <b class="acc">+'+(b.bounty||1)+' favor per damage</b> you dealt, <b class="acc">+'+E.FINAL_BLOW+'</b> for the final blow. Not beaten by the end of round '+b.until+': it raids every captain for '+(b.raid||E.RAID)+' favor, and <b class="down">double ('+2*(b.raid||E.RAID)+')</b> from whoever dealt the least damage.</p>'
  +'<div class="bdmg">'+s.players.map((t,i)=>'<span'+(i===s.current?' class="cur"':'')+'>'+esc(t.name)+' <b>'+b.dmg[i]+'</b></span>').join('')+'</div>'+btns+'</div></section>'}
function cardEl(k,idx,market){const c=E.CARDS[k],p=E.me(s),on=myTurn();
 if(market&&s.market[k]<1)return backEl('market',{cls:'soldout',label:'Sold out · '+c.n,attrs:' data-mk="'+k+'"'});
 let h='<article class="pc '+c.cat+(k==='buyout'&&!market?' bo':'')+(market&&on&&p.buys>0&&s.market[k]>0&&E.canAfford(s,k)?' can':'')+' notch"'+(market?' data-mk="'+k+'"':' data-hand="'+idx+'"')+'><div class="art">'+px(SP.cardURL(k),AW,AH)+gainBadge(k)
 +(c.fac&&FAC(c.fac)?'<span class="factag" style="--fc:'+FAC(c.fac).color+'"><img class="px" src="'+SP.factionURL(c.fac)+'" width="14" height="14" alt="">'+(c.leader?'Leader':'Faction')+'</span>':'')+(market?'<span class="badge tl'+(c.pay?' adv':'')+'">'+costIcons(k)+'</span><span class="badge tr">×'+s.market[k]+'</span>'+(isSpec(k)&&s.marketMode!=='full'?'<span class="spectag">Specialist</span>':''):'')+'</div>'
 +'<div class="pb"><div class="kind">'+(c.cat==='res'?'Resource':'Order')+' · '+c.kind+'</div><h3>'+c.n+'</h3>'+(market?'<div class="fx">'+shortFx(k)+'</div>':'')+'<p>'+c.t+'</p>';
 if(market)h+='<button data-a="buy" data-key="'+k+'"'+(!on||p.buys<1||s.market[k]<1||!E.canAfford(s,k)?' disabled':'')+'>Buy · '+costText(k,true)+'</button>';
 else{
  if(k==='salvage')h+='<select id="bt'+idx+'" aria-label="Card to scrap">'+p.hand.map((t,j)=>j!==idx&&!E.CARDS[t].leader?'<option value="'+j+'">Scrap '+E.CARDS[t].n+'</option>':'').join('')+'<option value="-1">Scrap nothing</option></select>';
  if(k==='buyout')h+=buyoutPick(idx);
  h+='<button class="'+(c.cat==='act'?'primary':'')+'" data-a="play" data-id="'+idx+'"'+(on&&E.canPlay(s,idx)?'':' disabled')+'>'+(c.cat==='res'?'Play':'Give order')+'</button>'
  +'<button class="scr" data-a="scrap" data-id="'+idx+'"'+(!on||p.scrapped||p.pool.cr<1||c.leader?' disabled':'')+(c.leader?' title="Leaders cannot be scrapped"':'')+'>'+(c.leader?'Cannot be scrapped':'Scrap · 1 cr')+'</button>';
 }
 return h+'</div></article>';
}
// Buyout Contract: pick a contract another captain delivered; ones you cannot pay for yet are listed but disabled
const reqText=r=>Object.entries(r).filter(([,n])=>n).map(([k,n])=>n+' '+SHORT[k]).join(', ');
function buyoutPick(idx){const ok=new Set(E.buyoutTargets(s).map(d=>d.id)),all=s.done.filter(d=>d.player!==s.current).sort((a,b)=>ok.has(b.id)-ok.has(a.id)||b.profit-a.profit);
 if(!all.length)return '<select id="bt'+idx+'" aria-label="Contract to buy out" disabled><option>No rival contracts yet</option></select>';
 return '<select id="bt'+idx+'" class="bosel" data-bo="'+idx+'" aria-label="Contract to buy out">'+all.map(d=>'<option value="'+d.id+'"'+(ok.has(d.id)?'':' disabled')+'>'+esc(d.name)+' +'+d.profit+' · '+esc(s.players[d.player].name)+(ok.has(d.id)?'':' (can\'t pay)')+'</option>').join('')+'</select>'
  +'<div class="bopay" id="bp'+idx+'">'+boLine(all[0],ok.has(all[0].id))+'</div>'}
function boLine(d,ok){return d?'<span>'+icon('star',1.4)+'<b>+'+d.profit+'</b> from '+esc(s.players[d.player].name)+'</span><span class="'+(ok?'':'short')+'">Pay '+Object.entries(d.req).filter(([,n])=>n).map(([r,n])=>tok(r,n,E.me(s).pool[r]>=n)).join('')+(E.need(d)?tok('cargo',E.need(d),E.me(s).pool.cargo>=E.need(d)):'')+'</span>':''}
document.addEventListener('change',e=>{const el=e.target;if(!el.classList||!el.classList.contains('bosel')||!s)return;const d=s.done.find(x=>x.id===Number(el.value)),bp=$('bp'+el.dataset.bo);
 if(bp)bp.innerHTML=boLine(d,E.buyoutTargets(s).some(x=>x.id===(d&&d.id)))});
// price of a card: credits, plus resources for advanced cards
const payList=k=>Object.entries(E.CARDS[k].pay||{});
const costText=(k,short)=>E.CARDS[k].cost+' cr'+payList(k).map(([r,n])=>' + '+n+' '+(r==='cargo'?(short?'cargo':'cargo space'):E.RLABEL[r].toLowerCase())).join('');
const costIcons=(k,sz)=>icon('cr',sz||1.6)+E.CARDS[k].cost+payList(k).map(([r,n])=>'<i class="plus">+</i>'+icon(r,sz||1.6)+n).join('');
// order cards that give orders back: Quartermaster (1 back) and the faction leaders (2 back)
const orderNote=c=>c.refund>1?'Uses 1 order and gives '+c.refund+' back: +'+(c.refund-1)+' order overall (you need one free to play it).':'Needs 1 free order and gives it back, so it costs no orders.';
const isSpec=k=>!E.CORE.includes(k);
const byCost=(a,b)=>E.CARDS[a].cost-E.CARDS[b].cost||(E.CARDS[a].cat==='res'?0:1)-(E.CARDS[b].cat==='res'?0:1)||E.CARDS[a].n.localeCompare(E.CARDS[b].n);
// this game's market: core cards first, then the specialists, each by cost (all=true lists every card, for the encyclopedia)
const marketList=all=>{const keys=all||!s?E.MARKET.slice():E.offered(s).slice();return keys.sort((a,b)=>(isSpec(a)-isSpec(b))||byCost(a,b))};
function moveTiles(p,on){const canP=on&&!p.patrolled&&p.pool.combat>=3&&p.pool.fuel>=1,n=Math.floor(p.pool.cr/E.CASH),canC=on&&n>0;
 const needP=p.patrolled?'Cleared this turn':canP?'Ready to launch':'Need '+Math.max(0,3-p.pool.combat)+' more combat'+(p.pool.fuel<1?' and 1 fuel':'');
 return '<section class="move patrol notch'+(canP?' ready':'')+(p.patrolled?' done':'')+'">'+px(SP.moveURL('patrol'),88,52)+'<div class="mv"><b>Pirate patrol</b><span class="mc">'+icon('combat',1.4)+'3 '+icon('fuel',1.4)+'1 → '+icon('star',1.4)+'+'+PV()+'</span><small>'+needP+' · once per turn'+(E.delayLeft(s)?' · delays the next boss 1 round':'')+(E.nextThreat(s)?' · reveals it to you':'')+'</small></div>'
  +'<button class="'+(canP?'primary':'')+'" data-a="patrol"'+(canP?'':' disabled')+'>'+(p.patrolled?'Patrol cleared':'Launch patrol')+'</button></section>'
  +'<section class="move cash notch'+(canC?' ready':'')+'">'+px(SP.moveURL('cash'),88,52)+'<div class="mv"><b>Cash in</b><span class="mc">'+icon('cr',1.4)+E.CASH+' → '+icon('star',1.4)+'+1</span><small>'+(canC?'You can cash in '+n+'× now':'Any time · as often as you like')+'</small></div>'
  +'<button class="'+(canC?'primary':'')+'" data-a="cash"'+(canC?'':' disabled')+'>Cash in '+E.CASH+' credits</button></section>'}
/* ---------- animations: cards dealt from your draw pile, contracts from the contract deck ---------- */
const calm=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
let animPrev=null;
/* ---------- Buyout Contract: a table-wide announcement everyone sees ---------- */
let boQueue=[],boShowing=false;
function buyoutNews(e){boQueue.push(e);if(!boShowing)nextBuyout()}
function nextBuyout(){const e=boQueue.shift();if(!e||!s){boShowing=false;boQueue=[];return}boShowing=true;
 if(e.t==='leaders'){leaderNews();return}
 const by=s.players[e.who]||{name:'?'},from=s.players[e.v]||{name:'?'},lost=e.lost??e.amt,d=s.done.find(x=>x.id===e.id)||{name:e.name,dest:'',req:{},profit:e.amt,id:0};
 const pay=Object.entries(d.req||{}).filter(([,n])=>n).map(([r,n])=>tok(r,n,true)).join('')+(E.need(d)?tok('cargo',E.need(d),true):'');
 const el=document.createElement('div');el.className='bobanner';el.setAttribute('role','alert');
 el.innerHTML='<div class="bobox notch"><div class="boeye">Buyout Contract · round '+(e.r||s.round)+'</div><h2>CONTRACT BOUGHT OUT</h2>'
  +'<div class="borow"><div class="bowho lose">'+ava(from,96)+'<b>'+esc(from.name)+'</b><em>−'+lost+' favor</em></div>'
  +'<div class="bocard"><article class="pc ctr notch"><div class="art">'+px(SP.sceneURL(d.dest,d.id),AW,AH)+'<span class="badge profit">'+icon('star',1.6)+'+'+d.profit+'</span></div><div class="pb"><h3>'+esc(d.name)+'</h3><div class="dest">To '+esc(d.dest)+'</div></div><div class="bostamp">BOUGHT OUT</div></article></div>'
  +'<div class="bowho win">'+ava(by,96)+'<b>'+esc(by.name)+'</b><em>+'+e.amt+' favor</em></div></div>'
  +'<p>'+esc(by.name)+' paid '+pay+' to take <b>'+esc(d.name)+'</b> from '+esc(from.name)+'.</p><small>Click to dismiss</small></div>';
 document.body.append(el);Music.sfx('buyout');
 const close=()=>{if(!el.isConnected||el.classList.contains('out'))return;el.classList.add('out');setTimeout(()=>{el.remove();nextBuyout()},320)};
 el.addEventListener('click',close);setTimeout(close,5600)}
// round 4 with factions on: every captain's leader joins their fleet
function leaderNews(){const el=document.createElement('div');el.className='bobanner ldbanner';el.setAttribute('role','alert');
 el.innerHTML='<div class="bobox ldbox notch"><div class="boeye">Round '+s.round+' · Factions</div><h2>LEADERS JOIN THE FLEET</h2><div class="ldrow">'
  +s.players.map(p=>{const f=FAC(p.faction);if(!f)return '';const c=E.CARDS[f.leader];return '<div class="ldone" style="--fc:'+f.color+'"><img class="px" src="'+SP.cardURL(f.leader)+'" alt=""><b>'+esc(c.n)+'</b><span>'+ava(p,22)+esc(p.name)+facIcon(p,18)+'</span></div>'}).join('')
  +'</div><p>Each leader joins their captain\'s discard pile: <b>draw 2 cards and gain 2 orders</b> when played. Leaders cannot be scrapped.</p><small>Click to dismiss</small></div>';
 document.body.append(el);Music.sfx('turn');
 const close=()=>{if(!el.isConnected||el.classList.contains('out'))return;el.classList.add('out');setTimeout(()=>{el.remove();nextBuyout()},320)};
 el.addEventListener('click',close);setTimeout(close,6500)}
/* faction selection: on each captain's first turn, in turn order */
function factionDialog(){const p=E.me(s),left=new Set(E.factionsLeft(s)),pos=s.players.filter(x=>x.faction).length+1;
 const owner=id=>s.players.find(x=>x.faction===id);
 modal('<div class="facdlg"><div class="eyebrow">Round '+s.round+' · choosing '+pos+' of '+s.players.length+'</div><h2>'+ava(p,48)+esc(p.name)+', choose your faction.</h2>'
  +'<p class="mute">Your signature card goes straight to your discard pile, so it joins your deck when you next shuffle. Your leader joins in round '+E.LEADER_ROUND+'. Each faction can be chosen once.</p>'
  +'<div class="facgrid">'+E.FACTIONS.map(f=>{const sig=E.CARDS[f.card],ld=E.CARDS[f.leader],taken=!left.has(f.id),o=owner(f.id);
   return '<article class="facopt'+(taken?' taken':'')+'" style="--fc:'+f.color+'"><div class="fohead"><img class="px" src="'+SP.factionURL(f.id)+'" width="52" height="52" alt=""><div><h3>'+esc(f.name)+'</h3><p>'+esc(f.about)+'</p></div></div>'
    +'<div class="focard"><img class="px" src="'+SP.cardURL(f.card)+'" alt=""><div><span class="eyebrow">Signature card · now</span><b>'+esc(sig.n)+'</b><span>'+(sig.cat==='res'?'Resource, free to play':'Order')+'. '+esc(sig.t)+'</span></div></div>'
    +'<div class="focard"><img class="px" src="'+SP.cardURL(f.leader)+'" alt=""><div><span class="eyebrow">Leader · round '+E.LEADER_ROUND+'</span><b>'+esc(ld.n)+'</b><span>Order. '+esc(ld.t)+'</span></div></div>'
    +(taken?'<div class="fotaken">Taken by '+esc(o?o.name:'another captain')+'</div>':'<button class="primary" data-a="choosefac" data-fac="'+f.id+'">Lead the '+esc(f.name)+'</button>')+'</article>'}).join('')+'</div></div>',true)}
function cdeckPile(){const L=E.contractsLeft(s),tiers=s.contractMode==='tiers',n=L.reduce((a,b)=>a+b,0);
 return '<span class="cdeck" title="'+(tiers?'Contract decks left: tier I '+L[0]+', tier II '+L[1]+', tier III '+L[2]:'Contract deck: '+n+' left')+'" style="--tile:url('+SP.backURL('contract')+')"><i></i><i></i><i><img class="px" src="'+SP.logoURL()+'" alt=""></i><b>'+n+'</b></span>'
  +(tiers?'<span class="ctiers">'+L.map((v,i)=>'<span class="ctier t'+(i+1)+'">'+['I','II','III'][i]+'</span>'+v).join(' ')+'</span>':'')}
/* card backs: crew (every captain's own deck), contract and market, each with the logo and title */
const BACKLABEL={crew:'Crew deck',contract:'Contract',market:'Market'};
function backEl(kind,o){o=o||{};return '<div class="pc cback k-'+kind+' notch'+(o.cls?' '+o.cls:'')+'" style="--tile:url('+SP.backURL(kind)+')'+(o.style?';'+o.style:'')+'"'+(o.attrs||'')+'><div class="cbin"><img class="px" src="'+SP.logoURL()+'" alt=""><b>SMUGGLERS RUN</b><small>'+(o.label||BACKLABEL[kind])+'</small></div></div>'}
const backs=(n,kind)=>Array.from({length:n},()=>backEl(kind||'crew')).join('');
(function brandLogo(){try{document.querySelectorAll('.brand').forEach(b=>{if(!b.querySelector('.blogo'))b.insertAdjacentHTML('afterbegin','<img class="blogo px" src="'+SP.logoURL()+'" alt="">')});
 const l=document.createElement('link');l.rel='icon';l.href=SP.logoURL();document.head.appendChild(l)}catch(e){}})();
function animBefore(){const out={};document.querySelectorAll('.ctr[data-cid]').forEach(el=>{const r=rectZ(el);if(r.width)out[el.dataset.cid]={html:el.outerHTML,r}});return out}
const mid=el=>{if(!el)return null;const r=el.getBoundingClientRect(),z=zoomK();return r.width?{x:(r.left+r.width/2)/z,y:(r.top+r.height/2)/z}:null};
const rectZ=el=>{const r=el.getBoundingClientRect(),z=zoomK();return {left:r.left/z,top:r.top/z,width:r.width/z,height:r.height/z}};
function fly(el,from,delay,cls){const r=rectZ(el);if(!r.width||!from)return;const g=el.cloneNode(true);g.classList.add('flyer',cls);g.removeAttribute('data-hand');g.removeAttribute('data-cid');
 g.style.cssText='left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px;--dx:'+(from.x-r.left-r.width/2)+'px;--dy:'+(from.y-r.top-r.height/2)+'px;animation-delay:'+delay+'ms';
 el.style.visibility='hidden';document.body.append(g);setTimeout(()=>{el.style.visibility='';g.remove()},delay+720)}
function pop(el,text,cls,delay){if(calm())return;const r=rectZ(el);if(!r.width)return;const d=document.createElement('div');d.className='fxpop '+(cls||'');d.textContent=text;
 d.style.cssText='left:'+(r.left+r.width/2)+'px;top:'+(r.top)+'px;animation-delay:'+(delay||0)+'ms';document.body.append(d);setTimeout(()=>d.remove(),1500+(delay||0))}
function toss(el,to,delay){if(!to||calm())return;const r=rectZ(el),g=el.cloneNode(true);g.removeAttribute('data-mk');g.classList.remove('flash');g.classList.add('ghost','toss');
 g.style.cssText='left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px;--gx:'+(to.x-r.left-r.width/2)+'px;--gy:'+(to.y-r.top-r.height/2)+'px;animation-delay:'+delay+'ms';
 document.body.append(g);setTimeout(()=>g.remove(),1300+delay)}
const EV_SFX={play:e=>E.CARDS[e.k]&&E.CARDS[e.k].cat==='act'?'action':'play',buy:'buy',deliver:'deliver',patrol:'patrol',cash:'cash',scrap:'scrap',salvage:'scrap',hit:'hit',undo:'tab',faction:'buy',intel:'tab'};
// was this event made by a click on this screen? (local: any human captain; online: this browser's captain)
const ownMove=e=>ME!==null?e.who===ME:!!(s.players[e.who]&&!s.players[e.who].bot);
function animAfter(snap){if(screen!=='game'||!s)return;
 const p=E.me(s),show=myTurn(),hand=show?p.hand.slice():null,board=s.board.map(c=>c&&c.id),key=s.id+':'+s.round+':'+s.current;
 const cur=E.me(s),tp=(cur.turnPlayed||[]).length,profits=s.players.map(x=>x.profit);
 const prev=animPrev;animPrev={id:s.id,key,hand,board,evn:s.evn||0,profits,tp};if(!prev||prev.id!==s.id)return;
 if(prev.key===key&&prev.hand===null&&hand&&!calm())document.querySelectorAll('.pc[data-hand]').forEach((el,i)=>{el.classList.add('reveal');el.style.animationDelay=(i*90)+'ms'});
 const evAll=(s.events||[]).filter(e=>e.n>(prev.evn||0)),burst=evAll.length>10||s.over,still=calm()||burst;
 evAll.filter(e=>e.t==='leaders').forEach(buyoutNews);
 evAll.filter(e=>e.t==='buyout'&&e.name).forEach(e=>{buyoutNews(e);[[e.v,'robbed'],[e.who,'gainer']].forEach(([i,c])=>{const r=document.querySelector('.stand[data-seat="'+i+'"]');if(r)r.classList.add(c)})});
 // contracts that left the board, and the ones dealt in their place
 const gone=prev.board.filter(x=>!board.includes(x)),fresh=board.filter(x=>!prev.board.includes(x));
 const to=mid(document.querySelector('.plate .profit,.mprof')),deck=mid(document.querySelector('.cdeck'));
 gone.forEach((cid,i)=>{const o=snap[cid];if(!o||still)return;const g=document.createElement('div');g.className='ghostwrap';g.innerHTML=o.html;const c=g.firstChild;c.classList.add('ghost');
  c.style.cssText='left:'+o.r.left+'px;top:'+o.r.top+'px;width:'+o.r.width+'px;height:'+o.r.height+'px;--gx:'+(to?to.x-o.r.left-o.r.width/2:0)+'px;--gy:'+(to?to.y-o.r.top-o.r.height/2:-120)+'px;animation-delay:'+(i*120)+'ms';
  c.insertAdjacentHTML('beforeend','<div class="stamp">DELIVERED</div>');document.body.append(c);setTimeout(()=>c.remove(),1300+i*120)});
 if(!burst)fresh.forEach((cid,i)=>{const el=document.querySelector('.ctr[data-cid="'+cid+'"]');const d=(gone.length?420:0)+i*160;Music.sfx('deal',d/1000);if(el&&!still)fly(el,deck,d,'flip')});
 // ---------- 3: what the active captain just did ----------
 // a big batch (instant computer turns, end of a run) just updates the log: no queue of effects
 const evNew=burst?[]:evAll,gap=evNew.length>1?280:0;let last=0;
 evNew.forEach((e,i)=>{const d=i*gap;last=d;
  // other captains' moves (computer captains, online players) play their sound too; your own moves already did on click
  if(!ownMove(e)){const snd=EV_SFX[e.t];const n=typeof snd==='function'?snd(e):snd;if(n)Music.sfx(n,d/1000)}
  const li=document.querySelector('.feed li[data-ev="'+e.n+'"]');if(li&&!still){li.classList.add('new');li.style.animationDelay=d+'ms'}
  if(e.t==='buy'){const m=document.querySelector('.mgrid [data-mk="'+e.k+'"]');if(m&&!still){m.classList.add('flash');m.style.animationDelay=d+'ms';
    if(!myTurn())toss(m,mid(document.querySelector('.plate h2')),d)}}
  if(e.t==='hit'){const hp=document.querySelector('.boss .hp');if(hp){pop(hp,'−'+e.d+' '+(s.players[e.who]||{}).name,'down',d);const bx=hp.closest('.boss');if(bx&&!still){bx.classList.add('shake');bx.style.animationDelay=d+'ms'}}}
  if(e.t==='patrol'){const tile=document.querySelector('.move.patrol');if(tile&&!still){tile.classList.add('fired');tile.style.animationDelay=d+'ms'}}});
 // cards another captain lays on their table
 const watch=document.querySelector('.hband.watch');
 if(watch&&prev.key===key&&tp>(prev.tp||0)&&!still){const from=mid(watch.querySelector('.pc.back'))||mid(watch.querySelector('.whois'));
  for(let i=prev.tp||0;i<tp;i++){const el=watch.querySelector('[data-tp="'+i+'"]');if(el)fly(el,from,(i-(prev.tp||0))*(gap||0),'deal')}}
 // profit changes pop next to each captain
 if(!burst)s.players.forEach((x,i)=>{const dl=x.profit-((prev.profits||[])[i]??x.profit);if(!dl)return;const t=(dl>0?'+':'')+dl;
  const row=document.querySelector('.stand[data-seat="'+i+'"] strong');if(row)pop(row,t,dl>0?'up':'down',last);
  if(i===s.current){const pl=document.querySelector('.plate .profit b,.mprof b');if(pl)pop(pl,t,dl>0?'up':'down',last)}});
 // cards drawn into your hand
 if(!hand)return;let added=[];
 if(prev.key!==key||!prev.hand)added=hand.map((k,i)=>i);
 else{const left={};prev.hand.forEach(k=>left[k]=(left[k]||0)+1);hand.forEach((k,i)=>{if(left[k])left[k]--;else added.push(i)})}
 if(!added.length)return;
 const pile=mid(document.querySelector('.piles>div:first-child'))||mid(document.querySelector('.mtabs [data-t=hand]'))||{x:40,y:innerHeight-40};
 added.forEach((idx,i)=>{const el=document.querySelector('[data-hand="'+idx+'"]');Music.sfx('draw',i*.09);if(el&&!still)fly(el,pile,i*90,'deal')})}
function shortFx(k){const c=E.CARDS[k],o=[];if(k==='buyout')o.push('take a contract');Object.entries(c.g).forEach(([r,n])=>o.push('+'+n+' '+SHORT[r]));
 if(c.draw)o.push('draw '+c.draw);if(c.refund)o.push('+'+c.refund+' order');if(c.buys)o.push('+'+c.buys+' deal');if(c.vp)o.push('+'+c.vp+' favor');if(c.junk)o.push('scrap 1');if(c.dbl)o.push('×2 boss dmg');return o.join(' · ')}
/* ---------- desktop: scale the 2560x1300 layout to any window (1080p, 2K, 4K) ---------- */
const DESK=!document.querySelector('.top [data-a=menu]'); // phone build has a Menu button; every desktop build lacks it
const zoomK=()=>DESK?(parseFloat(document.body.style.zoom)||1):1;
function fitDesk(){if(!DESK)return;const W=innerWidth,H=innerHeight,k=Math.max(.6,Math.min(1.7,Math.min(W/2560,H/1300)));
 document.body.classList.add('desk');document.body.style.zoom=k;document.body.style.height=(H/k)+'px';document.body.style.overflow='hidden'}
if(DESK){addEventListener('resize',fitDesk);fitDesk()}
// market mini cards: full card text on hover
if(DESK){let pop=null;
 document.addEventListener('mouseover',e=>{const el=e.target.closest&&e.target.closest('.mband.mini .pc[data-mk]');if(!el){if(pop&&!e.target.closest('.mpop')){pop.remove();pop=null}return}
  const k=el.dataset.mk,c=E.CARDS[k];if(pop&&pop.dataset.k===k)return;if(pop)pop.remove();
  pop=document.createElement('div');pop.className='mpop notch';pop.dataset.k=k;pop.innerHTML='<div class="art">'+px(SP.cardURL(k),264,156)+gainBadge(k)+'</div>'+'<div class="kind">'+(c.cat==='res'?'Resource':'Order')+' · '+c.kind+'</div><b>'+c.n+'</b><p>'+c.t+'</p><small>'+costIcons(k)+' · '+s.market[k]+' left'+(c.cat==='act'?(c.refund?' · '+(c.refund>1?'+'+(c.refund-1)+' order overall':'order given back'):' · uses 1 order'):' · free to play')+'</small>';
  document.body.append(pop);const z=zoomK(),r=el.getBoundingClientRect(),pw=pop.offsetWidth,ph=pop.offsetHeight;
  pop.style.left=Math.max(8,Math.min(innerWidth/z-pw-8,(r.left+r.width/2)/z-pw/2))+'px';pop.style.top=Math.max(8,r.top/z-ph-10)+'px'});
 document.addEventListener('click',()=>{if(pop){pop.remove();pop=null}},true)}
const turnEvents=()=>(s.events||[]).filter(e=>e.n>(s.feedFrom||0)&&e.who===s.current&&e.r===s.round);
function feedLine(e){const c=e.k&&E.CARDS[e.k],nm=c?'<b>'+c.n+'</b>':'';
 switch(e.t){
  case 'play':return {i:'<img class="px" src="'+SP.cardURL(e.k)+'" width="36" height="21" alt="">',x:(c.cat==='act'?'Gave order ':'Played ')+nm+'<span class="gs">'+gains(e.k)+'</span>',cls:c.cat};
  case 'buyout':return {i:icon('star',1.6),x:e.name?'Bought out <b>'+esc(e.name)+'</b> from '+esc((s.players[e.v]||{}).name||'a rival')+' <b class="acc">+'+e.amt+'</b>':'Bought out <b>'+e.amt+'</b> favor from '+esc((s.players[e.v]||{}).name||'a rival'),cls:'big'};
  case 'salvage':return {i:icon('cargo',1.6),x:'Salvaged '+nm+' out of their deck',cls:'act'};
  case 'deliver':return {i:icon('star',1.6),x:'Delivered <b>'+esc(e.name)+'</b> <b class="acc">+'+e.profit+'</b>',cls:'big'};
  case 'buy':return {i:icon('cr',1.6),x:'Bought '+nm,cls:'buy'};
  case 'patrol':return {i:icon('combat',1.6),x:'Pirate patrol <b class="acc">+'+(e.v||PV())+'</b>',cls:'big'};
  case 'cash':return {i:icon('cr',1.6),x:'Cashed in '+E.CASH+' credits <b class="acc">+1</b>',cls:''};
  case 'scrap':return {i:icon('cr',1.6),x:'Scrapped '+nm,cls:''};
  case 'hit':return {i:icon('combat',1.6),x:'Hit '+esc(e.boss)+' for <b class="down">'+e.d+'</b>'+(e.via==='mercs'?' with mercenaries':e.dbl?' (double)':''),cls:'hit'};
  case 'bossdown':return {i:icon('star',1.6),x:'<b class="acc">'+esc(e.boss)+' destroyed!</b>',cls:'big'};
  case 'undo':return {i:'<span class="undoi">↶</span>',x:'Took back <b>'+esc(E.undoLabel(e.ks))+'</b>',cls:'undo'};
  case 'faction':{const f=FAC(e.f);return {i:f?'<img class="px" src="'+SP.factionURL(e.f)+'" width="20" height="20" alt="">':'',x:'Leads the <b>'+esc(f?f.name:'')+'</b>',cls:'big'}}
  case 'intel':return {i:icon('combat',1.6),x:'Intercepted pirate chatter: <b>knows the next boss</b>',cls:''};
  case 'slow':return {i:'⏱',x:'<b class="down">Slow-play penalty −'+e.amt+'</b> for '+esc((s.players[e.v]||{}).name||'a captain'),cls:'hit'};
  case 'leaders':return {i:'<span class="undoi">★</span>',x:'<b>The faction leaders join their fleets</b>',cls:'big'};
  case 'raid':return {i:icon('combat',1.6),x:'<b class="down">'+esc(e.boss)+' raided everyone</b>',cls:'hit'};
 }return {i:'',x:'',cls:''}}
function feedPanel(){const all=(s.events||[]).slice().reverse(),now=e=>e.n>(s.feedFrom||0)&&e.who===s.current&&e.r===s.round;let last=null,rows='';
 all.forEach(e=>{const k=e.r+':'+e.who;if(k!==last){last=k;const who=s.players[e.who]||{name:'?'};rows+='<li class="sep'+(now(e)?' now':'')+'">'+ava(who,18)+'<span>Round '+e.r+' · '+esc(who.name)+facIcon(who,14)+'</span></li>'}
  const f=feedLine(e);rows+='<li class="'+f.cls+(now(e)?' now':'')+'" data-ev="'+e.n+'">'+f.i+'<span>'+f.x+'</span></li>'});
 return '<section class="panel feed notch"><div class="eyebrow"><span>Captain\'s log</span><span>'+(all.length?all.length+' moves':'')+'</span></div>'
  +(rows?'<ol id="feedlog">'+rows+'</ol>':'<p class="mute">Every move by every captain appears here.</p>')+'</section>'}
// ---------- 2: watching another captain's table ----------
function tableCard(k,i){const c=E.CARDS[k];return '<article class="pc '+c.cat+' notch tcard" data-tp="'+i+'" data-k="'+k+'"><div class="art">'+px(SP.cardURL(k),AW,AH)+gainBadge(k)+'</div><div class="pb"><div class="kind">'+(c.cat==='res'?'Resource':'Order')+' · '+c.kind+'</div><h3>'+c.n+'</h3><p>'+c.t+'</p></div></article>'}
function watchBand(p){const tp=p.turnPlayed||[],nb=p.hand.length,cpu=playingBack();
 return '<section class="band hband watch"><div class="hmain"><div class="bhead2"><h2>'+esc(p.name).toUpperCase()+'\'S TABLE</h2><span class="eyebrow">'+tp.length+' played · '+nb+' in hand</span>'+poolStrip(p)+'</div>'
  +'<div class="hwrap"><div class="hgrid" style="--n:'+Math.max(5,tp.length+nb)+'">'+tp.map(tableCard).join('')+backs(p.hand.length)+'</div></div></div>'
  +'<div class="hside3 watchside"><div class="whois">'+ava(p,96)+'<span class="eyebrow">Now playing</span><b>'+esc(p.name)+facIcon(p,24)+'</b><span class="mute">'+(p.faction?esc(FAC(p.faction).name)+' · ':'')+esc(shipName(p.ship))+'</span><span class="mute">'+(p.bot?'Computer captain':'Watch their moves in the feed on the left.')+'</span></div>'
  +(cpu?'<button data-a="cpuspeed">Speed: '+SPEED_NAMES[s.cpuSpeed||'normal']+'</button><button class="primary" data-a="cpuskip">Skip to my turn</button>':'')+'</div></section>'}
function poolStrip(p){return '<div class="pstrip" aria-label="Pool">'+E.RES.map(r=>'<span class="ps'+(p.pool[r]?'':' zero')+'" style="--rc:var(--c-'+r+')" title="'+E.RLABEL[r]+'">'+icon(r,2.6)+'<b>'+p.pool[r]+'</b><i>'+E.RLABEL[r]+'</i></span>').join('')+'</div>'}
/* ---------- victory screen: score breakdown and delivered contracts per captain ---------- */
// one fixed colour per profit source (validated categorical palette, dark surface); losses use the critical colour with an icon
const SRC=[['contracts','Contracts','#3987e5','star'],['patrols','Pirate patrols','#d95926','combat'],['boss','Boss rewards','#199e70','combat'],['cash','Cash-ins','#c98500','cr'],['charter','Trade Charters','#d55181','star'],['buyout','Buyouts','#008300','cr']];
let vicSeat=null,vicShown=null;
function scoreOf(t,i){const sc={...(t.score||{})};if(!t.score){sc.contracts=s.done.filter(d=>d.player===i).reduce((a,d)=>a+d.profit,0);const other=t.profit-sc.contracts;if(other)sc.other=other}return sc}
function victory(seat){
 const order=s.players.map((t,i)=>i).sort((a,b)=>s.players[b].profit-s.players[a].profit),hi=s.players[order[0]].profit,win=order.filter(i=>s.players[i].profit===hi);
 if(seat===null||!s.players[seat])seat=order[0];vicSeat=seat;
 const t=s.players[seat],sc=scoreOf(t,seat),pos=SRC.map(([k,l,c,ic])=>({k,l,c,ic,v:Math.max(0,sc[k]||0)})).concat(sc.other>0?[{k:'other',l:'Earlier (not itemised)',c:'#6b7894',ic:'star',v:sc.other}]:[]);
 const gain=pos.reduce((a,x)=>a+x.v,0),lossItems=[['raided','Raided by pirates'],['stolen','Bought out by rivals'],['slow','Slow-play penalty']].map(([k,l])=>({k,l,v:-(sc[k]||0)})).filter(x=>x.v>0),loss=lossItems.reduce((a,x)=>a+x.v,0);
 const scale=Math.max(gain,1),rank=order.indexOf(seat)+1,mine=s.done.filter(d=>d.player===seat);
 const counts={contracts:mine.filter(d=>!d.fromName).length+' delivered',patrols:Math.round((sc.patrols||0)/PV())+' × +'+PV(),cash:(sc.cash||0)+' × +1',charter:Math.round((sc.charter||0)/2)+' plays',buyout:mine.filter(d=>d.fromName).length?mine.filter(d=>d.fromName).length+' bought out':'',boss:t.bossDmg?t.bossDmg+' damage dealt':''};
 const bar='<div class="vbar" role="img" aria-label="'+esc(t.name)+' favor by source">'+pos.filter(x=>x.v).map(x=>'<i style="flex:'+x.v+' 1 0;background:'+x.c+'" data-tip="'+x.l+': '+x.v+' ('+Math.round(x.v/scale*100)+'%)"></i>').join('')+(gain?'':'<span class="mute">No favor earned</span>')+'</div>'
  +(loss?'<div class="vloss"><span class="vlossbar" style="width:'+Math.max(2,Math.min(100,loss/scale*100))+'%" data-tip="Lost: '+loss+'"></span><span>⚠ Lost <b>'+loss+'</b> · '+lossItems.map(x=>x.l.toLowerCase()+' −'+x.v).join(' · ')+'</span></div>':'');
 const legend='<table class="vleg"><tbody>'+pos.map(x=>'<tr'+(x.v?'':' class="zero"')+'><td><i style="background:'+x.c+'"></i>'+icon(x.ic,1.6)+x.l+'</td><td class="mute">'+(counts[x.k]||'')+'</td><td><b>'+(x.v?'+'+x.v:'0')+'</b></td></tr>').join('')
  +lossItems.map(x=>'<tr class="neg"><td><i></i>⚠ '+x.l+'</td><td></td><td><b>−'+x.v+'</b></td></tr>').join('')+'<tr class="tot"><td>Final favor</td><td></td><td><b>'+t.profit+'</b></td></tr></tbody></table>';
 const cards=mine.length?mine.map((d,j)=>'<article class="pc ctr notch vcard" data-did="'+j+'" style="animation-delay:'+(j*70)+'ms"><div class="art">'+px(SP.sceneURL(d.dest,d.id),AW,AH)+'<span class="badge profit">'+icon('star',1.6)+'+'+d.profit+'</span><div class="go">ROUND '+(d.boughtRound||d.round)+(d.fromName?' · BOUGHT OUT':'')+'</div></div><div class="pb"><h3>'+esc(d.name)+'</h3><div class="dest">To '+esc(d.dest)+'</div></div></article>').join(''):'<p class="mute vnone">'+esc(t.name)+' did not deliver a contract this run.</p>';
 const tabs=order.map((i,r)=>'<button class="vtab'+(i===seat?' on':'')+'" data-a="vic" data-id="'+i+'"><em>#'+(r+1)+'</em>'+ava(s.players[i],30)+esc(s.players[i].name)+facIcon(s.players[i],18)+'<b>'+s.players[i].profit+'</b></button>').join('');
 modal('<div class="vic"><div class="vhead">'+ava(s.players[win[0]],144,'vship')+'<div><div class="eyebrow">Run complete · round '+s.round+(s.winMode==='profit'?' · race to '+s.target:'')+'</div><h2>'+win.map(i=>esc(s.players[i].name)).join(' & ')+(win.length>1?' share the win!':' wins!')+'</h2><p class="mute">Only favor counts. Click a captain to see how they earned it.</p></div><div class="vbig">'+icon('star',3.6)+'<b>'+hi+'</b><span class="eyebrow">winning favor</span></div></div>'
  +'<div class="vtabs">'+tabs+'</div>'
  +'<div class="vbody"><section class="vscore"><div class="vsh">'+ava(t,64)+'<div><h3>'+esc(t.name)+facIcon(t,26)+'</h3><span class="mute">'+esc(shipName(t.ship))+'</span></div></div><div class="vsh2"><span class="eyebrow">'+(rank===1?'Winner':'#'+rank)+' · '+t.profit+' favor · '+t.completed+' deliveries · '+E.deckSize(t)+' cards'+(!t.bot&&t.time?' · turn time '+mmss(t.time)+' (avg '+mmss(t.time/t.turns)+')':'')+'</span></div><h4>Score breakdown</h4>'+bar+legend+'</section>'
  +'<section class="vcons"><h4>Contracts delivered · '+mine.length+'</h4><div class="vgrid">'+cards+'</div></section></div>'
  +'<div class="btns"><button class="primary" data-a="setup">New run</button><button data-a="decks" data-id="'+seat+'">Captains\' decks</button><button data-a="review">Review board</button></div></div>',true);
 $('dialog').classList.add('vicdlg');
 if(vicShown!==s.id){vicShown=s.id;Music.victory()}}
/* ---------- captain ships ---------- */
const shipName=id=>(E.SHIPS.find(x=>x.id===id)||{name:''}).name;
function ava(p,size,cls){return p&&p.ship?'<img class="px ava'+(cls?' '+cls:'')+'" src="'+SP.shipURL(p.ship)+'" width="'+size+'" height="'+size+'" alt="'+esc(shipName(p.ship))+'" title="'+esc(shipName(p.ship))+'">':''}
/* ---------- factions ---------- */
const FAC=id=>E.FACTIONS.find(f=>f.id===id);
const facIcon=(p,size,cls)=>p&&p.faction&&FAC(p.faction)?'<img class="px facico'+(cls?' '+cls:'')+'" src="'+SP.factionURL(p.faction)+'" width="'+(size||20)+'" height="'+(size||20)+'" alt="'+esc(FAC(p.faction).name)+'" title="'+esc(FAC(p.faction).name)+'">':'';
function shipPicker(i,n){const taken=new Set(cfg.ships.slice(0,n).filter((x,j)=>j!==i)),mine=cfg.ships[i];
 return '<div class="shippick" role="radiogroup" aria-label="Ship for captain '+(i+1)+'">'+E.SHIPS.map(x=>'<button type="button" class="'+(x.id===mine?'on':'')+'" role="radio" aria-checked="'+(x.id===mine)+'" data-a="pickship" data-id="'+i+'" data-ship="'+x.id+'"'+(taken.has(x.id)?' disabled title="Taken by another captain"':' title="'+x.name+'"')+'><img class="px" src="'+SP.shipURL(x.id)+'" width="40" height="40" alt="'+x.name+'"></button>').join('')+'<span class="shipname">'+esc(shipName(mine))+'</span></div>'}
function standings(){return s.players.map((t,i)=>({t,i})).sort((a,b)=>b.t.profit-a.t.profit).map(({t,i},rank)=>'<div class="stand'+(i===s.current&&!s.over?' cur':'')+'" data-seat="'+i+'" data-a="captain" data-id="'+i+'" role="button" tabindex="0" title="View '+esc(t.name)+'\'s delivered contracts"><i>'+(rank+1)+'</i>'+ava(t,30)+'<div><span>'+esc(t.name)+facIcon(t,20)+'</span><small>'+(t.bot?'CPU · ':'')+t.completed+' deliv · '+E.deckSize(t)+' cards'+(!t.bot&&t.time?' · <span class="ttot" title="Total turn time · average '+mmss(t.time/t.turns)+' per turn over '+t.turns+' turns">⏱ '+mmss(t.time)+'</span>':'')+'</small>'+(i===s.current&&!s.over?'<em class="playing">playing</em>':'')+'</div><strong>'+t.profit+'</strong></div>').join('')}
function gains(k){const c=E.CARDS[k],out=Object.entries(c.g).map(([r,n])=>'<span class="g" style="--rc:var(--c-'+r+')">'+icon(r,1.4)+'+'+n+'</span>');
 if(c.draw)out.push('<span class="g">+'+c.draw+' draw</span>');if(c.refund)out.push('<span class="g">+'+c.refund+' order</span>');if(c.buys)out.push('<span class="g">+'+c.buys+' buy</span>');if(k==='buyout')out.push('<span class="g" style="--rc:var(--c-combat)">took a contract</span>');if(c.vp)out.push('<span class="g" style="--rc:var(--amber)">'+icon('star',1.4)+'+'+c.vp+' favor</span>');return out.join('')}
function played(p,hidden){const list=hidden?[]:(p.turnPlayed||[]);
 return '<aside class="played"><div class="phead"><h2>PLAYED</h2><span class="eyebrow">'+list.length+' this turn</span></div>'
 +(list.length?'<ol>'+list.map(k=>'<li class="'+E.CARDS[k].cat+'"><img class="px" src="'+SP.cardURL(k)+'" width="44" height="26" alt=""><div><b>'+E.CARDS[k].n+'</b><div class="gs">'+gains(k)+'</div></div></li>').join('')+'</ol>'
 :'<p class="mute">'+(hidden?'Hidden until the captain begins.':'Cards you play this turn appear here. They go to your discard pile when the turn ends.')+'</p>')+'</aside>'}
function render(){
 if(screen!=='game'){renderSetup();return}
 const snap=animBefore();const fl=$('feedlog'),feedTop=fl?fl.scrollTop:0;
 const p=E.me(s),on=myTurn(),hidden=!on;
 $('status').innerHTML=(s.over?'Run complete':'Round <b>'+s.round+(s.winMode==='rounds'?' / '+s.maxRounds:'')+'</b> · <b>'+esc(p.name)+'</b>')+(s.finalRound&&!s.over?' · <b class="acc">target reached: ends after this round if still held</b>':'')+(s.winMode==='profit'?' · first to '+s.target:'');
 const watching=hidden&&!s.over&&s.phase==='action'&&(ME!==null||p.bot);
 const hasRes=p.hand.some(k=>E.CARDS[k]&&E.CARDS[k].cat==='res'),playable=!hidden&&p.hand.some((k,i)=>E.canPlay(s,i)),backsUp=hidden&&!watching&&!s.over&&p.hand.length>0,mode=watching||playable||backsUp?'play':'shop';
 const rail='<aside class="rail"><section class="panel plate notch"><div class="plateid">'+ava(p,64)+'<div><div class="eyebrow">'+(p.bot?'Computer captain':'Active captain')+'</div><h2>'+esc(p.name)+facIcon(p,26)+'</h2>'+turnClock()+(p.faction?'<div class="facline" style="--fc:'+FAC(p.faction).color+'">'+esc(FAC(p.faction).name)+'</div>':'')+'</div></div><div class="profit">'+icon('star',2.4)+'<b>'+p.profit+'</b><span class="eyebrow">Favor</span></div>'
  +'<div class="chips"><div class="chip"><span class="eyebrow">Deals</span><b>'+p.buys+'</b></div><div class="chip"><span class="eyebrow">Orders</span><b>'+(s.actionLimit?p.actions:'∞')+'</b></div></div></section>'
  +feedPanel()+moveTiles(p,on)
  +'<section class="panel notch"><div class="eyebrow">Standings</div>'+standings()+'</section></aside>';
 const pool=poolStrip(p);
 const cband='<section class="band cband'+(s.boss?' boss-on':'')+'"><div class="bhead2"><h2>CONTRACT BOARD</h2>'+cdeckPile()+'<span class="eyebrow">First to pay claims it · refills at once · '+s.done.length+' delivered</span></div>'
  +'<div class="cbody">'+(s.boss?bossPanel():'')+'<div class="cwrap"><div class="cgrid" style="--n:'+(s.board.length+(threatTile()?1:0))+'">'+s.board.map(ctrCard).join('')+threatTile()+'</div></div></div></section>';
 const mband='<section class="band mband'+(mode==='play'?' mini':'')+'"><div class="bhead2"><h2>CARD MARKET</h2><span class="eyebrow">'+(s.marketMode==='full'?'All '+E.MARKET.length+' cards':E.CORE.length+' core + '+(E.offered(s).length-E.CORE.length)+' specialists this game')+' · '+(mode==='play'?'hover a card for its full text · ':'')+'bought cards go to your discard pile</span></div><div class="mgrid" style="--mc:'+E.offered(s).length+';--mc2:'+Math.ceil(E.offered(s).length/2)+'">'+marketList().map(k=>cardEl(k,0,true)).join('')+'</div></section>';
 const left=!hidden&&p.hand.length?'<span class="hleft"><span class="eyebrow">Left in hand · no orders left</span>'+p.hand.map((k,i)=>'<span class="hchip '+E.CARDS[k].cat+'">'+E.CARDS[k].n+(on&&!p.scrapped&&p.pool.cr>=1?'<button class="sm" data-a="scrap" data-id="'+i+'">Scrap · 1 cr</button>':'')+'</span>').join('')+'</span>':'';
 const msg=hidden?(ME!==null&&!s.over?esc(p.name)+' is taking their turn. Your hand appears when it is your turn.':s.over?'The run is over.':'Hand hidden until the captain begins.'):'Hand played out. Deliver, buy, or end your turn.';
 const hband=watching?'':'<section class="band hband'+(mode==='shop'?' slim':'')+'"><div class="hmain"><div class="bhead2"><h2>YOUR HAND</h2><span class="eyebrow">'+(hidden?'hidden':p.hand.length+' card'+(p.hand.length===1?'':'s'))+'</span>'+(mode==='shop'?(left||'<span class="hmsg">'+msg+'</span>'):'')+pool+'</div>'
  +(mode==='play'?'<div class="hwrap"><div class="hgrid" style="--n:'+p.hand.length+'">'+(hidden?backs(p.hand.length):p.hand.map((k,i)=>cardEl(k,i,false)).join(''))+'</div></div>':'')+'</div>'
  +'<div class="hside3"><button data-a="res"'+(on&&hasRes?'':' disabled')+'>Play resources</button>'+backBtn(on)+'<button class="primary endb" data-a="'+(s.over?'new':'endAsk')+'"'+(!s.over&&!on?' disabled':'')+'>'+(s.over?'New run':'End turn')+'</button>'+played(p,hidden)+'</div></section>';
 $('stage').innerHTML='<div class="desk-shell" data-mode="'+mode+'">'+rail+'<div class="bands">'+cband+mband+(watching?watchBand(p):hband)+'</div></div>';fitMarket();
 {const fl2=$('feedlog');if(fl2&&feedTop)fl2.scrollTop=feedTop}
 animAfter(snap);
}
function table(){return '<table class="t"><thead><tr><th>CAPTAIN</th><th>FAVOR</th><th>DELIVERIES</th></tr></thead><tbody>'+[...s.players].sort((a,b)=>b.profit-a.profit).map(p=>'<tr><td>'+esc(p.name)+'</td><td class="acc">'+p.profit+'</td><td>'+p.completed+'</td></tr>').join('')+'</tbody></table>'}
let seenBoss=0;
function bossNews(){seenBoss=(s.bossDone||[]).length}
function bossReport(){
 // who still has to confirm: the current human captain, or (once the run is over) any human captain
 const order=ME!==null?[ME]:s.over?s.players.map((t,i)=>i):[s.current];
 for(const i of order){if(s.players[i].bot)continue;const k=E.unseen(s,i);if(k<0)continue;
  const r=s.bossDone[k],multi=s.players.filter(t=>!t.bot).length>1;Music.sfx(r.won?'deliver':'boss');
  const rows=s.players.map((t,j)=>({t,j})).sort((a,b)=>r.change[b.j]-r.change[a.j]||r.dmg[b.j]-r.dmg[a.j]).map(({t,j})=>'<tr'+(j===i?' class="me"':'')+'><td>'+esc(t.name)+(r.won&&j===r.final?' <span class="tag">final blow</span>':'')+(!r.won&&r.least&&r.least[j]?' <span class="tag red">least damage ×2</span>':'')+'</td><td>'+r.dmg[j]+'</td><td class="'+(r.change[j]>0?'up':r.change[j]<0?'down':'')+'">'+(r.change[j]>0?'+':'')+r.change[j]+'</td><td>'+r.profit[j]+'</td></tr>').join('');
  const dealt=r.dmg.reduce((a,b)=>a+b,0);
  modal('<div class="eyebrow">Round '+r.round+' · pirate threat '+(r.won?'defeated':'report')+(multi?' · for '+esc(s.players[i].name):'')+'</div>'
   +'<div class="breport '+(r.won?'won':'lost')+'">'+px(SP.bossURL(r.key||r.no||1),176,104)+'<div><h2>'+esc(r.name)+(r.won?' destroyed.':' raided the lanes.')+'</h2><p class="mute">'
   +(r.won?esc(s.players[r.final].name)+' landed the final blow (+'+E.FINAL_BLOW+'). Every captain earns +'+(r.bounty||1)+' favor per damage dealt. Contracts are open again.'
     :'The captains dealt '+dealt+' of '+r.max+' damage. It raided every captain for up to '+(r.raid||E.RAID)+' favor, and double ('+2*(r.raid||E.RAID)+') from the captain'+((r.least||[]).filter(Boolean).length>1?'s':'')+' who dealt the least damage. Contracts are open again.')+'</p></div></div>'
   +'<table class="t"><thead><tr><th>CAPTAIN</th><th>DAMAGE</th><th>'+(r.won?'REWARD':'RAIDED')+'</th><th>FAVOR NOW</th></tr></thead><tbody>'+rows+'</tbody></table>'
   +'<div class="btns"><button class="primary" data-a="bossok" data-id="'+k+'" data-who="'+i+'">'+(multi?'Confirm · '+esc(s.players[i].name):'Confirm')+'</button></div>');
  return true}
 return false}
function phase(){
 if(screen!=='game')return;if(s.undoReq&&!s.over){undoDialog();return}
 if(E.needsFaction(s)&&myTurn()){factionDialog();return}bossNews();if(bossReport())return;const p=E.me(s);
 if(s.over){victory(vicSeat);return}
 if(s.phase==='handoff'){if(!p.bot){const alarm=s.boss&&!s.boss.alerted;if(alarm)s.boss.alerted=true;Music.sfx(alarm?'boss':'turn')};modal('<div class="eyebrow">Round '+s.round+' · '+(s.finalRound?'Target reached · could be the last round':'Next captain')+'</div><h2 class="upname">'+ava(p,56)+esc(p.name)+facIcon(p,30)+', you are up.</h2><p class="mute">'+(s.mode==='local'?'Pass the device to this captain. Their hand stays hidden until they begin.':'The board is shared. Build a hand that claims it first.')+'</p><p>5-card hand · '+E.deckSize(p)+' cards in deck · '+p.profit+' favor</p>'+(s.boss?'<div class="threat soon">'+icon('combat',1.6)+'<span><b>'+esc(s.boss.name)+'</b> is blockading the lanes: '+s.boss.hp+' / '+s.boss.max+' hull left, '+(s.boss.until-s.round+1)+' round(s) to beat it.</span></div>':'')+((p.news||[]).length&&!p.bot?'<div class="hnews">'+p.news.map(n=>'<div class="threat bonews">'+icon('star',1.6)+'<span><b>'+esc((s.players[n.by]||{}).name||'A rival')+'</b> bought out your <b>'+esc(n.name)+'</b> in round '+n.round+': <b class="down">−'+n.amt+' favor</b>.</span></div>').join('')+'</div>':'')
  +'<div class="handfan" aria-hidden="true">'+backs(Math.min(5,p.hand.length))+'</div><div class="btns"><button class="primary" data-a="begin">Begin turn</button></div>');return}
 hide();
}
function rules(){modal('<div class="eyebrow">How Smugglers Run works</div><h2>Every purchase changes your next hand.</h2><div class="cols2">'
 +'<p><b class="acc">Deck.</b> Each captain starts with 4 Scrip, 3 Fuel Drums, 2 Ore Samples and 1 Hold Rig, and draws 5 cards per turn. Credits only come from played cards.</p>'
 +'<p><b class="acc">Playing cards.</b> Resource cards are unlimited. Order cards (anything that draws, adds cargo, combat or deals) use one order; the default is two orders per turn. Draw effects resolve at once. Quartermaster (costs 3) draws 2 and gives its order back, so it costs no orders, though you need one free to play it.</p>'
 +'<p><b class="acc">Contracts.</b> The shared board holds 3 to 5 jobs. Pay the listed fuel, ore, tech, credits and combat, plus cargo space equal to ore + tech. Your base space is 1, so play Hold Rigs and Barges to carry more. Each delivery uses its space for the rest of the turn. A replacement appears immediately.'+(s&&s.contractMode==='tiers'?' <b>Tier board (this game):</b> contracts come from three decks, tier I (up to 13 favor), tier II (14 to 25) and tier III (26+). Each board spot always holds the same tier ('+E.tierSlots(s.boardSize).map(t=>['I','II','III'][t-1]).join(' · ')+') and is refilled from that tier\'s deck.':'')+'</p>'
 +'<p><b class="acc">Market.</b> Six core cards are in every game. A Standard market adds 6 random specialists (always one costing 5 or more and one extra combat card); a Full market offers all 16.</p>'
 +'<p><b class="acc">Taking back.</b> Back takes back your last card play, one step at a time, until you buy, deliver, patrol, cash in, scrap, hit a boss or end your turn. A card that drew cards cannot be taken back, since you have seen the new cards. With other human captains in the game, every one of them must agree; against computer captains it is instant.</p>'
 +'<p><b class="acc">Advanced cards.</b> Fusion Reactor, Hidden Compartments, Quantum Core and Deep-Core Drill are specialists bought with credits <i>plus</i> 2 of the resource they upgrade (fuel, cargo space, tech or ore), paid from your pool that turn. They are free-to-play resource cards: +4 fuel, 1 cargo and 1 credit; +3 cargo and 2 credits; +4 tech; +3 ore and 1 cargo.</p>'
 +'<p><b class="acc">Factions.</b> An optional setup rule. On their first turn, in turn order, each captain picks one of six factions (one each at a table); its signature card goes straight to their discard pile: Iron Covenant (Covenant Broadside: +3 combat, +1 fuel, order), Lumen Syndicate (Lumen Datacore: +2 tech), Gilded Exchange (Gilded Ledger: +5 credits and an extra deal), Drift Haulers\' Union (Union Ore Hauler: +1 ore, +2 cargo, +1 credit), Ember Cartel (Ember Tanker: +3 fuel, +2 cargo, +2 credits) and Ghost Runners (Ghost Contacts: draw 2, +1 cargo). At the start of round '+E.LEADER_ROUND+' each captain\'s faction leader joins their discard pile: an order card that draws 2 cards and gives 2 orders back (+1 overall). Leaders cannot be scrapped.</p>'
 +'<p><b class="acc">Turn time.</b> Each human captain\'s turn time is tracked (shown in the standings). After 30 seconds without a move a chime reminds the active captain. With the optional slow-play penalty, at the end of the run the captain with the slowest average turn loses '+E.SLOW_PENALTY+' favor, but only if that average is over '+(E.SLOW_MIN/1000)+' seconds and at least '+Math.round((E.SLOW_RATIO-1)*100)+'% longer than the other captains\' typical average (at least '+E.SLOW_TURNS+' turns each, two or more human captains).</p>'
 +'<p><b class="acc">Deals.</b> One deal (purchase) per turn; Brokerage adds one. Bought cards go to your discard pile and have no immediate effect.</p>'
 +'<p><b class="acc">Combat.</b> Combat covers escort requirements. Or spend 3 combat and 1 fuel for a pirate patrol worth +'+PV()+' favor'+(PV()!==E.PATROL_DEFAULT?' (set for this game; standard is +'+E.PATROL_DEFAULT+')':'')+', once per turn. A patrol also reveals which pirate boss is coming next, to you alone. There are no dice.</p>'
 +'<p><b class="acc">Buyout Contract.</b> Costs 7. An order card: take a contract another captain already delivered. Pay its resources and cargo space, as if delivering it; its favor moves from them to you, and the card is scrapped.</p>'
 +'<p><b class="acc">Pirate threats.</b> Every '+E.BOSS_EVERY+' rounds a pirate boss blockades the lanes (each pirate patrol pushes the next one back '+E.PATROL_DELAY+' round, at most '+E.MAX_DELAY+' rounds per boss): no contracts can be delivered until it is beaten. Spend combat (1 damage each) or hire mercenaries (usually '+E.MERC+' credits per damage) on your turn. When it falls, every captain earns +1 favor per damage dealt (some bosses pay more) and the final blow earns +'+E.FINAL_BLOW+'. If it survives (usually '+E.BOSS_ROUNDS+' rounds) it raids every captain for '+E.RAID+' favor (double for whoever dealt the least damage) and leaves. Each boss is drawn at random and has its own ability.</p>'
 +'<p><b class="acc">Weapons Officer.</b> Costs 5. An order card: gain 2 combat and draw a card; combat you spend on a boss that turn deals double damage.</p>'
 +'<p><b class="acc">Salvage Crew.</b> Costs 5. An order card: scrap 1 other card from your hand for free (this does not use your once-per-turn scrap), then draw 2.</p>'
 +'<p><b class="acc">Trade Charter.</b> Costs 8. A resource card that gives 2 credits and 2 favor every time you play it.</p>'
 +'<p><b class="acc">Cashing in.</b> Any time on your turn, trade 4 credits for 1 favor, as often as you can afford. Leftover credits never have to go to waste.</p>'
 +'<p><b class="acc">Thinning.</b> Once per turn, pay 1 credit to scrap one unplayed card from your hand.</p>'
 +'<p><b class="acc">Ending.</b> Unused resources vanish, hand and played cards go to discard, you draw 5. Discard reshuffles only when the draw pile runs out.</p>'
 +'<p><b class="acc">Winning.</b> Highest favor after the set rounds. In a race to a favor target, the target is checked at the end of each round: if anyone still holds it then (after any pirate raid), the run ends and the highest favor wins. Reaching it mid-round is not enough if a Buyout Contract takes it away before the round ends. Everyone gets equal turns and ties share the win.</p></div><div class="btns"><button class="primary" data-a="close">Back</button></div>',true)}
function showRecords(){const a=records();modal('<div class="eyebrow">This browser · best 30</div><h2>Captain records.</h2>'+(a.length?'<table class="t"><thead><tr><th>CAPTAIN</th><th>FAVOR</th><th>RANK</th><th>ROUND</th><th>MODE</th></tr></thead><tbody>'+a.map(r=>'<tr><td>'+esc(r.name)+'</td><td>'+r.profit+'</td><td>#'+r.rank+'</td><td>'+r.round+'</td><td>'+(r.mode==='profit'?'target':'rounds')+' / '+(r.limit===0?'unlimited orders':'2 orders')+'</td></tr>').join('')+'</tbody></table>':'<p class="mute">Finish a run to record a score.</p>')+'<div class="btns"><button class="primary" data-a="close">Back</button></div>')}
/* ---------- deck views: one tile per card type, with art and a count ---------- */
function deckCounts(p){const c={};[...p.hand,...p.deck,...p.discard,...p.played].forEach(k=>c[k]=(c[k]||0)+1);return c}
const deckSort=(a,b)=>(E.CARDS[a[0]].cost===0)-(E.CARDS[b[0]].cost===0)||E.CARDS[b[0]].cost-E.CARDS[a[0]].cost||b[1]-a[1]||E.CARDS[a[0]].n.localeCompare(E.CARDS[b[0]].n);
function deckTile(k,n,where,gone){const c=E.CARDS[k];
 return '<article class="dtile '+c.cat+(gone?' gone':'')+' notch" data-k="'+k+'"><div class="art">'+px(SP.cardURL(k),AW,AH)+gainBadge(k)+'<span class="dcount" aria-label="'+n+' in deck">×'+n+'</span></div>'
  +'<div class="pb"><div class="kind">'+(c.cat==='res'?'Resource':'Order')+' · '+(c.cost?c.kind:'Starter')+'</div><h3>'+c.n+'</h3><p>'+c.t+'</p>'+(where?'<small class="where">'+where+'</small>':'')+'</div></article>'}
// where each card is right now, for the captain's own deck (draw order stays hidden)
function whereText(p,k){const pl=[['draw',p.deck],['in hand',p.hand],['played',p.played],['discard',p.discard]].map(([l,a])=>[l,a.filter(x=>x===k).length]).filter(([,n])=>n);return pl.map(([l,n])=>n+' '+l).join(' · ')}
function deckGroups(p,own){const rows=Object.entries(deckCounts(p)).sort(deckSort),bought=rows.filter(([k])=>E.CARDS[k].cost>0),start=rows.filter(([k])=>E.CARDS[k].cost===0&&!E.CARDS[k].fac),sig=rows.filter(([k])=>E.CARDS[k].fac),sum=r=>r.reduce((a,x)=>a+x[1],0);
 const grid=(title,r)=>r.length?'<h3 class="dsub">'+title+' · '+sum(r)+'</h3><div class="dtiles">'+r.map(([k,n])=>deckTile(k,n,own?whereText(p,k):'')).join('')+'</div>':'';
 return grid('Faction cards',sig)+grid('Bought',bought)+grid('Starter cards',start)}
function scrapTiles(p){const sc=p.scrappedCards||[],c={};sc.forEach(k=>c[k]=(c[k]||0)+1);if(!sc.length)return '';
 return '<h3 class="dsub">Scrapped · '+sc.length+'</h3><p class="mute">Removed from the deck for good (scrapped from hand, by Salvage Crew, or a Buyout Contract used up when played).</p><div class="dtiles">'
  +Object.entries(c).sort(deckSort).map(([k,n])=>deckTile(k,n,'',true)).join('')+'</div>'}
/* a captain's delivered contracts, as contract tiles (from the standings) */
function viewCaptain(i){if(!s||!s.players[i])return;const p=s.players[i];
 const order=s.players.map((t,j)=>j).sort((a,b)=>s.players[b].profit-s.players[a].profit);
 const mine=s.done.map((d,dn)=>({d,dn})).filter(x=>x.d.player===i).sort((a,b)=>(b.d.boughtRound||b.d.round)-(a.d.boughtRound||a.d.round));
 const lost=s.done.map((d,dn)=>({d,dn})).filter(x=>x.d.from===i&&x.d.player!==i);
 const tile=({d,dn},gone)=>{const nd=E.need(d),bought=d.fromName&&d.player===i;
  return '<article class="pc ctr notch dct'+(gone?' gone':'')+'" data-dn="'+dn+'"><div class="art">'+px(SP.sceneURL(d.dest,d.id),AW,AH)+'<span class="badge profit">'+icon('star',1.6)+'+'+d.profit+'</span><div class="go'+(gone?' blk':'')+'">'+(gone?'BOUGHT OUT BY '+esc(s.players[d.player].name).toUpperCase():'ROUND '+(d.boughtRound||d.round)+(bought?' · BOUGHT OUT':''))+'</div></div>'
   +'<div class="pb"><h3>'+esc(d.name)+'</h3><div class="dest">To '+esc(d.dest)+' · '+(d.req.combat?'Armed':'Freight')+'</div><div class="reqs">'+Object.entries(d.req).map(([r,n])=>tok(r,n,true)).join('')+(nd?tok('cargo',nd,true):'')+'</div>'
   +(bought?'<small class="dsrc">Taken from '+esc(d.fromName)+' with a Buyout Contract</small>':gone?'':'<small class="dsrc">Delivered in round '+d.round+'</small>')+'</div></article>'};
 const fav=mine.reduce((a,x)=>a+x.d.profit,0);
 modal('<div class="eyebrow">'+(s.over?'Run complete':'Round '+s.round)+' · delivered contracts</div><h2 class="caph">'+ava(p,48)+esc(p.name)+facIcon(p,30)+'</h2>'
  +'<div class="dtabs">'+order.map(j=>'<button class="sm'+(j===i?' on':'')+'" data-a="captain" data-id="'+j+'">'+esc(s.players[j].name)+' · '+s.players[j].completed+'</button>').join('')+'</div>'
  +'<div class="dpiles"><span><b>'+mine.length+'</b>contracts</span><span><b>'+fav+'</b>favor from them</span><span><b>'+p.profit+'</b>total favor</span>'+(lost.length?'<span><b>'+lost.length+'</b>lost to buyouts</span>':'')+'<span class="mute">'+(DESK?'Right-click':'Press and hold')+' a contract for its full view.</span></div>'
  +(mine.length?'<div class="dtiles dctiles">'+mine.map(x=>tile(x,false)).join('')+'</div>':'<p class="mute">'+esc(p.name)+' has not delivered a contract yet.</p>')
  +(lost.length?'<h3 class="dsub">Lost to buyouts · '+lost.length+'</h3><div class="dtiles dctiles">'+lost.map(x=>tile(x,true)).join('')+'</div>':'')
  +'<div class="btns"><button class="primary" data-a="close">Back</button></div>',true)}
function viewDeck(seat){const p=s.players[Number.isInteger(seat)&&s.players[seat]?seat:viewer()];
 const piles=[['Draw',p.deck.length],['Hand',p.hand.length],['Played',p.played.length],['Discard',p.discard.length]];
 modal('<div class="eyebrow">'+esc(p.name)+' · your deck</div><h2>'+E.deckSize(p)+' cards.</h2>'
  +'<div class="dpiles">'+piles.map(([l,n])=>'<span><b>'+n+'</b>'+l+'</span>').join('')+'<span class="mute">Draw order stays hidden. '+(DESK?'Right-click':'Press and hold')+' a card for its full view.</span></div>'
  +deckGroups(p,true)+scrapTiles(p)
  +'<div class="btns"><button class="primary" data-a="close">Back</button></div>',true)}
function viewDecks(i){
 const order=s.players.map((t,j)=>j).sort((a,b)=>s.players[b].profit-s.players[a].profit);
 if(i===null||!s.players[i])i=order[0];
 const p=s.players[i],c={};[...p.hand,...p.deck,...p.discard,...p.played].forEach(k=>c[k]=(c[k]||0)+1);
 const rows=Object.entries(c).sort((a,b)=>(E.CARDS[a[0]].cost===0)-(E.CARDS[b[0]].cost===0)||E.CARDS[b[0]].cost-E.CARDS[a[0]].cost||b[1]-a[1]);
 const bought=rows.filter(([k])=>E.CARDS[k].cost>0).reduce((a,r)=>a+r[1],0),rank=1+s.players.filter(t=>t.profit>p.profit).length;
 modal('<div class="eyebrow">'+(s.over?'Run complete':'Round '+s.round)+' · captains\' decks</div><h2>'+esc(p.name)+'</h2>'
  +'<div class="dtabs">'+order.map(j=>'<button class="sm'+(j===i?' on':'')+'" data-a="decks" data-id="'+j+'">'+esc(s.players[j].name)+' · '+s.players[j].profit+'</button>').join('')+'</div>'
  +'<p class="mute">#'+rank+' · '+p.profit+' favor · '+p.completed+' deliveries · '+E.deckSize(p)+' cards ('+bought+' bought)'+(p.bossDmg?' · '+p.bossDmg+' boss damage':'')+'</p>'
  +deckGroups(p,false)+scrapTiles(p)
  +'<div class="btns"><button class="primary" data-a="close">Back</button></div>',true)}
function encyclopedia(sec){sec=sec||'cards';
 const card=k=>{const c=E.CARDS[k];return '<li class="'+c.cat+'"><img class="px" src="'+SP.cardURL(k)+'" width="88" height="52" alt=""><div><div class="kind">'+(c.cat==='res'?'Resource':'Order')+' · '+c.kind+'</div><b>'+c.n+'</b><span>'+c.t+'</span><small class="mute">'+(c.cat==='res'?'Free to play: does not use an order.':c.refund?orderNote(c):'Uses 1 order (2 per turn by default).')+'</small></div><strong>'+(c.cost?costIcons(k):'Start')+'</strong></li>'};
 const req=t=>Object.entries(t.req).map(([r,n])=>'<span class="tok met" style="--rc:var(--c-'+r+')">'+icon(r,1.6)+n+'</span>').join('')+(E.need(t)?'<span class="tok met" style="--rc:var(--c-cargo)">'+icon('cargo',1.6)+E.need(t)+'</span>':'');
 const tabs=[['cards','Market cards'],['start','Starter cards'],['factions','Factions'],['contracts','Contracts'],['threats','Pirate threats'],['moves','Other moves']];
 let h='';
 if(sec==='cards')h='<p class="mute">Every card you can buy. The 6 <b>core</b> cards are in every game; in a Standard market, 6 random <b>specialists</b> join them (always one costing 5+ and one extra combat card). Bought cards go to your discard pile and show up in later hands.</p><ul class="enc">'+marketList(E.MARKET.slice()).map(k=>card(k).replace('<div class="kind">','<div class="kind">'+(isSpec(k)?'<span class="enctag spec">Specialist</span>':'<span class="enctag">Core</span>')+(s&&screen==='game'&&E.offered(s).includes(k)&&isSpec(k)?'<span class="enctag on">In this game</span>':''))).join('')+'</ul>';
 else if(sec==='start')h='<p class="mute">Every captain starts with these 10 cards: 4 Scrip, 3 Fuel Drums, 2 Ore Samples and 1 Hold Rig.</p><ul class="enc">'+['scrip','drum','sample','rig'].map(card).join('')+'</ul>';
 else if(sec==='factions')h='<p class="mute">With <b>Factions</b> on (setup option), each captain picks a faction on their first turn, in turn order, from a screen showing every faction; each faction can be chosen once, and computer captains pick at random. Your faction\'s signature card goes straight to your discard pile, and its leader joins your discard pile at the start of round '+E.LEADER_ROUND+'. Leaders all do the same thing: an order that draws 2 cards and gives 2 orders back (+1 overall). They cannot be scrapped. Faction cards are never in the market.</p><ul class="enc facenc">'+E.FACTIONS.map(f=>{const c=E.CARDS[f.card];return '<li style="--fc:'+f.color+'"><img class="px" src="'+SP.factionURL(f.id)+'" width="56" height="56" alt=""><div><div class="kind">Faction</div><b>'+esc(f.name)+'</b><span>'+esc(f.about)+'</span></div><div class="facsig"><img class="px" src="'+SP.cardURL(f.card)+'" width="88" height="52" alt=""><div><b>'+esc(c.n)+'</b><span>'+(c.cat==='res'?'Resource · free to play':'Order')+'. '+esc(c.t)+'</span></div></div><div class="facsig"><img class="px" src="'+SP.cardURL(f.leader)+'" width="88" height="52" alt=""><div><b>'+esc(E.CARDS[f.leader].n)+'</b><span>Leader, from round '+E.LEADER_ROUND+'. Order: '+esc(E.CARDS[f.leader].t)+'</span></div></div></li>'}).join('')+'</ul>';
 else if(sec==='contracts')h='<p class="mute">The '+E.TEMPLATES.length+' contract types (most appear 3 times in the contract deck; the four worth 30+ favor appear twice). Pay the listed resources plus cargo space equal to ore + tech. '+(s&&s.contractMode==='tiers'?'This game uses the tier board: tier I up to 13 favor, tier II 14 to 25, tier III 26+, each spot refilled from its own tier.':'Contracts worth over 13 favor appear from round 5, and over 20 from round 9. With the tier board option, they are split into tiers I (up to 13), II (14 to 25) and III (26+).')+'</p><ul class="enc">'+E.TEMPLATES.map((t,i)=>'<li><img class="px" src="'+SP.sceneURL(t.dest,i)+'" width="88" height="52" alt=""><div><div class="kind">Tier '+['I','II','III'][E.tierOf(t)-1]+' · To '+esc(t.dest)+' · '+(t.req.combat?'Armed':'Freight')+'</div><b>'+esc(t.name)+'</b><div class="reqs">'+req(t)+'</div></div><strong>'+icon('star',1.6)+'+'+t.profit+'</strong></li>').join('')+'</ul>';
 else if(sec==='threats')h='<p class="mute">With threats on, a boss arrives every '+E.BOSS_EVERY+' rounds, starting in round '+E.BOSS_EVERY+', drawn at random from the six below. Each pirate patrol pushes the next boss back '+E.PATROL_DELAY+' round, at most '+E.MAX_DELAY+' rounds per boss. While one is active no contracts can be delivered. Spend combat (1 damage each, double with a Weapons Officer) or hire mercenaries (usually '+E.MERC+' credits per damage). Beaten: +1 favor per damage dealt, +'+E.FINAL_BLOW+' for the final blow. Survives its deadline (usually '+E.BOSS_ROUNDS+' rounds): raids every captain for '+E.RAID+' favor, double for whoever dealt the least damage.</p><ul class="enc">'+E.BOSS_KEYS.map(k=>{const b=E.BOSSES[k];return '<li><img class="px" src="'+SP.bossURL(k)+'" width="88" height="52" alt=""><div><div class="kind">Pirate boss</div><b>'+b.name+'</b><span>'+b.trait+'</span></div></li>'}).join('')+'</ul>';
 else h='<ul class="enc moves">'
  +'<li><img class="px" src="'+SP.iconURL('combat')+'" width="40" height="40" alt=""><div><b>Pirate patrol</b><span>Spend 3 combat and 1 fuel for +'+PV()+' favor. Once per turn. While a boss is still coming, it also delays it 1 round and reveals which boss it is to you alone.</span></div><strong>'+icon('star',1.6)+'+'+PV()+'</strong></li>'
  +'<li><img class="px" src="'+SP.iconURL('cr')+'" width="40" height="40" alt=""><div><b>Cash in</b><span>Trade '+E.CASH+' credits for 1 favor, as often as you can afford, any time on your turn.</span></div><strong>'+icon('star',1.6)+'+1</strong></li>'
  +'<li><img class="px" src="'+SP.iconURL('cr')+'" width="40" height="40" alt=""><div><b>Scrap a card</b><span>Pay 1 credit to remove one unplayed card in your hand from your deck for good. Once per turn. A smaller deck draws your best cards more often.</span></div><strong>'+icon('cr',1.6)+'1</strong></li>'
  +'<li><img class="px" src="'+SP.iconURL('cargo')+'" width="40" height="40" alt=""><div><b>Cargo space</b><span>You have 1 space each turn. Ore and tech need space to deliver. Hold Rig, Barge and Process Deck add more.</span></div><strong>'+icon('cargo',1.6)+'1</strong></li></ul>';
 modal('<div class="eyebrow">Smugglers Run</div><h2>Encyclopedia</h2><div class="dtabs">'+tabs.map(([k,l])=>'<button class="sm'+(k===sec?' on':'')+'" data-a="enc" data-sec="'+k+'">'+l+'</button>').join('')+'</div>'+h+'<div class="btns"><button class="primary" data-a="close">Back</button></div>',true)}
function viewDone(){modal('<div class="eyebrow">All captains · this run</div><h2>Deliveries.</h2>'+(s.done.length?[...s.done].reverse().map(c=>'<div class="done"><div><div class="eyebrow">Round '+c.round+' · '+esc(c.captain)+(c.fromName?' · bought out from '+esc(c.fromName)+' in round '+c.boughtRound:'')+'</div><b>'+esc(c.name)+'</b> <span class="mute">to '+esc(c.dest)+'</span></div><strong>+'+c.profit+'</strong></div>').join(''):'<p class="mute">No deliveries yet.</p>')+'<div class="btns"><button class="primary" data-a="close">Back</button></div>')}
function viewLog(){modal('<div class="eyebrow">Latest 50 events</div><h2>Run log.</h2><div class="log">'+s.log.map(t=>'<div>'+esc(t)+'</div>').join('')+'</div><div class="btns"><button class="primary" data-a="close">Back</button></div>')}
function closeDlg(){if(document.querySelector('#dialog .undodlg')||document.querySelector('#dialog .facdlg'))return;if(screen==='game'&&s&&(s.phase==='handoff'||s.over||document.querySelector('#dialog [data-a=bossok]'))){if(document.querySelector('#dialog [data-a=bossok]'))return;phase()}else hide()}

/* ---------- end-of-turn check ---------- */
function leftovers(){const p=E.me(s),out=[];
 s.board.filter(c=>E.canComplete(s,c)).forEach(c=>out.push('Deliver <b>'+esc(c.name)+'</b> for <b class="acc">+'+c.profit+'</b> favor'));
 const playable=p.hand.filter((k,i)=>E.canPlay(s,i)).length;
 if(playable)out.push('Play <b>'+playable+'</b> more card'+(playable>1?'s':'')+' from your hand');
 if(!p.patrolled&&p.pool.combat>=3&&p.pool.fuel>=1)out.push('Run a <b>pirate patrol</b> for <b class="acc">+'+PV()+'</b> favor');
 const can=p.buys>0?E.offered(s).filter(k=>s.market[k]>0&&E.canAfford(s,k)):[];
 if(can.length){const best=can.reduce((a,k)=>E.CARDS[k].cost>E.CARDS[a].cost?k:a);out.push('Buy a card with your <b>'+p.pool.cr+'</b> credits (up to <b>'+E.CARDS[best].n+'</b>)')}
 if(s.boss&&p.pool.combat)out.push('Attack <b>'+esc(s.boss.name)+'</b> with your <b>'+p.pool.combat+'</b> combat');
 if(s.boss&&p.pool.cr>=E.mercCost(s))out.push('Hire mercenaries against the pirate boss (<b>'+E.mercCost(s)+'</b> credits per damage)');
 const n=Math.floor(p.pool.cr/E.CASH);
 if(n)out.push('Cash in <b>'+n*E.CASH+'</b> credits for <b class="acc">+'+n+'</b> favor');
 return out}
/* ---------- taking back a card play ---------- */
function backBtn(on,cls){if(!s||s.tutorial)return '';const ok=on&&E.canUndo(s),top=ok?s.undo[s.undo.length-1]:null,others=E.undoVoters(s).length;
 const tip=ok?'Take back '+E.undoLabel(top.what)+(others?'. Every other captain must agree.':'')+' (Ctrl+Z)'
  :on&&s.undoStop?E.CARDS[s.undoStop].n+' drew cards, so it cannot be taken back.':'Take back your last card play. Purchases and other moves cannot be taken back.';
 return '<button class="backb'+(cls?' '+cls:'')+'" data-a="undo"'+(ok?'':' disabled')+' title="'+esc(tip)+'"><span>↶ Back</span><small>'+(ok?esc(E.undoLabel(top.what)):on&&s.undoStop?'not after '+esc(E.CARDS[s.undoStop].n):'card plays only')+'</small></button>'}
function undoDialog(){const r=s.undoReq;if(!r)return;const by=s.players[r.by],what=esc(E.undoLabel(r.what));
 const rows=r.need.map(i=>{const p=s.players[i],ok=r.yes.includes(i),mine=ME===null||ME===i;
  return '<li>'+ava(p,32)+'<b>'+esc(p.name)+'</b>'+(ok?'<span class="uok">Agreed</span>':mine?'<span class="ubtns"><button class="primary" data-a="undovote" data-who="'+i+'" data-yes="1">Agree</button><button data-a="undovote" data-who="'+i+'" data-yes="0">Decline</button></span>':'<span class="mute">Deciding…</span>')+'</li>'}).join('');
 const asker=ME===null||ME===r.by;
 modal('<div class="undodlg"><div class="eyebrow">Take back a card play</div><h2>'+ava(by,40)+esc(by.name)+' wants to take back '+what+'.</h2>'
  +'<p class="mute">Every other captain has to agree. '+(ME===null?'Each captain answers for themselves.':ME===r.by?'Waiting for their answers.':'')+' One no keeps the play.</p>'
  +'<ul class="uvotes">'+rows+'</ul>'+(asker?'<div class="btns"><button data-a="undocancel">'+(ME===null?'Withdraw request':'Cancel request')+'</button></div>':'')+'</div>')}
function undoVote(b){const who=Number(b.dataset.who),yes=b.dataset.yes==='1',name=s.players[who].name;
 Promise.resolve(E.voteUndo(s,who,yes)).then(ok=>{if(ok===false)return;Music.sfx('tab');
  if(ME===null){if(!yes)notify(name+' said no. The play stands.');save();render();phase()}})}

function endAsk(){if(!s||screen!=='game'||!E.live(s))return;s.warned=s.warned||{};const left=leftovers();
 if(left.length){modal('<div class="eyebrow">Before you end your turn</div><h2>You still have moves.</h2><ul class="left">'+left.map(x=>'<li>'+x+'</li>').join('')+'</ul><p class="mute">Unspent resources and credits expire when your turn ends.</p><div class="btns"><button data-a="close">Keep playing</button><button class="primary" data-a="end">End turn anyway</button></div>');return}
 if(s.warned[s.current]){act(()=>E.end(s));return}
 modal('<h2>End your turn?</h2><p>Unspent resources expire. Your hand and played cards go to discard, then you draw a new hand of 5. This reminder only appears on your first turn.</p><div class="btns"><button class="primary" data-a="end">End turn</button><button data-a="close">Cancel</button></div>')}

/* ---------- events ---------- */
document.addEventListener('change',e=>{const k=e.target.id;if(k in cfg&&k!=='names'&&screen==='setup'){collect();cfg[k]=k==='winMode'||k==='cpuSpeed'||k==='market'||k==='order'||k==='contractMode'?e.target.value:Number(e.target.value);
 if(k==='humans'){cfg.bots=Math.min(cfg.bots,6-cfg.humans);if(cfg.humans+cfg.bots<2)cfg.bots=1}renderSetup()}});
/* ---------- sound: one Sound button opens a panel with All sound, Music and Effects ---------- */
function musicUI(){const b=$('snd');if(!b)return;const mu=typeof musicWanted==='undefined'?Music.on:musicWanted,st=!Music.allOn?'muted':!mu&&!Music.fxOn?'off':!mu?'effects only':!Music.fxOn?'music only':'';
 b.innerHTML='Sound'+(st?'<small>'+st+'</small>':'');b.classList.toggle('lit',Music.allOn&&(mu||Music.fxOn));b.classList.toggle('muted',!Music.allOn);
 const set=(id,v)=>{const el=$(id);if(el){if(el.type==='checkbox')el.checked=v;else el.value=v}};
 set('snd-all',Music.allOn);set('snd-mus',mu);set('snd-fx',Music.fxOn);set('vol-all',Music.allVol);set('vol-mus',Music.vol);set('vol-fx',Music.fxVol);
 document.querySelectorAll('.sndp output[data-for]').forEach(o=>{const r=$(o.dataset.for);if(r)o.textContent=Math.round(r.value*100)+'%'})}
function musicPref(){try{localStorage.setItem(MUS,JSON.stringify({on:musicWanted,vol:Music.vol,all:Music.allOn,allVol:Music.allVol,fx:Music.fxOn,fxVol:Music.fxVol}))}catch(e){}}
let musicWanted=true;try{const m=JSON.parse(localStorage.getItem(MUS)||'null');if(m){musicWanted=m.on!==false;if(typeof m.vol==='number')Music.setVol(m.vol);
 if(m.all===false)Music.setAll(false);if(typeof m.allVol==='number')Music.setAllVol(m.allVol);if(m.fx===false)Music.setFx(false);if(typeof m.fxVol==='number')Music.setFxVol(m.fxVol)}}catch(e){}
document.addEventListener('pointerdown',function first(e){document.removeEventListener('pointerdown',first,true);if(e.target.closest&&e.target.closest('#snd,.sndp'))return;if(musicWanted&&Music.allOn&&!Music.on){try{Music.start()}catch(x){}musicUI()}},true);
function soundPanel(){const row=(k,label,desc,on,v)=>'<div class="srow"><label class="sw" for="snd-'+k+'"><input type="checkbox" id="snd-'+k+'"'+(on?' checked':'')+'><span class="knob"></span><span class="sl"><b>'+label+'</b><small>'+desc+'</small></span></label>'
  +'<input type="range" id="vol-'+k+'" min="0" max="1" step="0.05" value="'+v+'" aria-label="'+label+' volume"><output data-for="vol-'+k+'">'+Math.round(v*100)+'%</output></div>';
 modal('<div class="eyebrow">Settings</div><h2>Sound</h2><div class="sndp">'+row('all','All sound','Master switch and volume for everything',Music.allOn,Music.allVol)
  +row('mus','Music','Soundtrack and victory fanfare',musicWanted,Music.vol)+row('fx','Effects','Cards, deliveries, patrols, bosses, menus',Music.fxOn,Music.fxVol)+'</div>'
  +'<div class="btns"><button data-a="sndtest">Test effects</button><button class="primary" data-a="close">Done</button></div>')}
function soundChange(e){const id=e.target.id;if(!/^(snd|vol)-(all|mus|fx)$/.test(id))return false;const v=e.target.type==='checkbox'?e.target.checked:Number(e.target.value);
 try{if(id==='snd-all')Music.setAll(v);else if(id==='vol-all')Music.setAllVol(v);
  else if(id==='snd-mus'){musicWanted=v;if(v&&Music.allOn)Music.start();else if(!v)Music.stop()}
  else if(id==='vol-mus')Music.setVol(v);else if(id==='snd-fx'){Music.setFx(v);if(v)Music.sfx('tab')}else if(id==='vol-fx')Music.setFxVol(v);
  if(id==='snd-all'&&v&&musicWanted&&!Music.on)Music.start()}catch(x){notify('This browser blocked audio.')}
 musicPref();musicUI();return true}
document.addEventListener('input',e=>{if(e.target.type==='range')soundChange(e)});
/* ---------- your next hand, between your turns ----------
   You draw your next 5 cards when your turn ends, so between turns a small tab at the bottom shows them;
   hover (or tap) to expand it. Only when the screen belongs to one captain: solo against computers, or online.
   Hidden in pass-and-play, where the device is shared. */
/* ---------- turn time ---------- */
const mmss=ms=>{const t=Math.max(0,Math.round(ms/1000));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
let turnSeen={key:'',at:0};
// when did the current turn start, by this screen's clock (online: when this browser first saw it)
function liveTurnStart(){if(!s||s.over||s.phase!=='action')return null;const key=s.id+':'+s.round+':'+s.current;
 if(turnSeen.key!==key)turnSeen={key,at:Date.now()};const p=E.me(s);if(p.bot)return null;return ME===null&&typeof p.turnStart==='number'?p.turnStart:turnSeen.at}
const turnClock=()=>'<span class="turnclock" title="This turn so far">⏱ <b>0:00</b></span>';
function tickClocks(){const st=liveTurnStart();document.querySelectorAll('.turnclock').forEach(el=>{el.hidden=st===null;if(st!==null){const b=el.querySelector('b');const v=mmss(Date.now()-st);if(b.textContent!==v)b.textContent=v}})}
// a nudge after 30 s without a click, tap or key press during your own turn; repeats every 30 s
const NUDGE_MS=30000;let lastInput=Date.now(),lastNudge=0;
['pointerdown','keydown','wheel','touchstart'].forEach(ev=>document.addEventListener(ev,()=>{lastInput=Date.now();document.querySelectorAll('.nudge').forEach(x=>x.classList.remove('nudge'))},true));
function nudgeCheck(){if(!s||screen!=='game'||s.over||!myTurn())return;
 const st=liveTurnStart();if(st===null)return;const idle=Date.now()-Math.max(lastInput,st,lastNudge);
 if(idle<NUDGE_MS)return;lastNudge=Date.now();Music.sfx('nudge');notify('Still your turn, '+E.me(s).name+': '+mmss(Date.now()-st)+' so far.');
 document.querySelectorAll('[data-a=endAsk]').forEach(x=>x.classList.add('nudge'))}
setInterval(()=>{try{tickClocks();nudgeCheck()}catch(e){}},1000);
function nextHandSeat(){if(!s||screen!=='game'||s.over||s.tutorial)return null;
 const seat=ME!==null?ME:(s.players.filter(p=>!p.bot).length===1?s.players.findIndex(p=>!p.bot):null);
 if(seat===null||seat<0)return null;const mine=s.current===seat&&s.phase==='action';return mine?null:seat}
// a short window cannot fit the two-row market: switch it to the compact one-row cards instead of letting it spill over the hand
function fitMarket(){const band=document.querySelector('.mband'),g=band&&band.querySelector('.mgrid');if(!g||band.classList.contains('mini'))return;
 const fit=()=>{if(g.scrollHeight>g.clientHeight+2){band.classList.add('mini','fitmini')}};fit();setTimeout(fit,400)}
addEventListener('resize',()=>{const band=document.querySelector('.mband.fitmini');if(band)band.classList.remove('mini','fitmini');fitMarket()});
let nhKey='';
// desktop and online: one bar along the bottom with your deck counts (left), your next hand (centre) and the Deck,
// Deliveries and Log buttons (right). The phone build turns it off and keeps its own deck panel and next-hand tab.
let DECKBAR=true;
// whose deck the bar shows: yours online or solo; the active captain's in pass-and-play
function barSeat(){if(!s||screen!=='game')return null;if(ME!==null)return ME;const h=s.players.filter(p=>!p.bot);return h.length===1?s.players.indexOf(h[0]):s.current}
const nhCard=k=>{const c=E.CARDS[k];return '<article class="dtile nhc '+c.cat+' notch" data-k="'+k+'"><div class="art">'+px(SP.cardURL(k),AW,AH)+gainBadge(k)+'</div><div class="pb"><div class="kind">'+(c.cat==='res'?'Resource':'Order')+' · '+(c.cost?c.kind:c.fac?c.kind:'Starter')+'</div><h3>'+c.n+'</h3><p>'+c.t+'</p></div></article>'};
function nhInner(p,hand){return '<button type="button" class="nhtab" aria-label="Your next hand: '+hand.length+' cards. Hover or tap to see them.">'
  +'<span class="nhlbl">Your next hand</span><span class="nhmini">'+hand.map(k=>'<img class="px" src="'+SP.cardURL(k)+'" width="44" height="26" alt="'+E.CARDS[k].n+'">').join('')+'</span><span class="nhn">'+hand.length+' cards ▴</span></button>'
  +'<div class="nhpanel"><div class="eyebrow">'+esc(p.name)+' · your next hand · drawn when your last turn ended</div><div class="nhgrid" style="--n:'+hand.length+'">'+hand.map(nhCard).join('')+'</div></div>'}
function nextHandTab(){if(DECKBAR)return deckBar();
 const seat=nextHandSeat(),p=seat!==null?s.players[seat]:null,hand=p&&p.hand&&!p.hand.includes('?')?p.hand:null;
 let el=$('nexthand');const key=hand?seat+':'+hand.join(','):'';if(key===nhKey)return;nhKey=key;
 if(!hand||!hand.length){if(el)el.remove();return}
 if(!el){el=document.createElement('div');el.id='nexthand';el.className='nh';document.body.append(el);
  el.addEventListener('click',e=>{if(e.target.closest('.nhtab'))el.classList.toggle('open')})}
 el.innerHTML=nhInner(p,hand)}
function deckBar(){const seat=barSeat(),p=seat!==null?s.players[seat]:null;let el=$('deckbar');
 if(!p){if(el)el.remove();document.body.classList.remove('withbar');nhKey='';return}
 const ns=nextHandSeat(),hand=ns===seat&&p.hand&&p.hand.length&&!p.hand.includes('?')?p.hand:null;
 const key=[seat,p.name,p.deck.length,p.discard.length,E.deckSize(p),p.hand.length,hand?hand.join(','):'',s.current,s.phase].join('|');
 if(el&&key===nhKey)return;nhKey=key;
 if(!el){el=document.createElement('div');el.id='deckbar';el.className='deckbar';document.body.append(el);document.body.classList.add('withbar');
  el.addEventListener('click',e=>{const nh=e.target.closest('.nhtab');if(nh)nh.parentElement.classList.toggle('open')})}
 const wasOpen=!!el.querySelector('.nh.open'),own=ME!==null||s.players.filter(q=>!q.bot).length===1;
 const stat=(n,l)=>'<div><b>'+n+'</b><span class="eyebrow">'+l+'</span></div>';
 el.innerHTML='<div class="dbinner"><div class="dbstats"><span class="eyebrow dbt">'+(own?'Your deck':esc(p.name)+"'s deck")+'</span>'+stat(p.deck.length,'Draw')+stat(p.discard.length,'Discard')+stat(E.deckSize(p),'Total')+'</div>'
  +'<div class="dbmid">'+(hand?'<div class="nh inbar'+(wasOpen?' open':'')+'">'+nhInner(p,hand)+'</div>':'<div class="dbhand"><span class="eyebrow">In hand</span><b>'+p.hand.length+'</b><span class="eyebrow">card'+(p.hand.length===1?'':'s')+'</span></div>')+'</div>'
  +'<div class="dbbtns"><button class="primary" data-a="deck" data-id="'+seat+'">Deck</button><button data-a="done">Deliveries</button><button data-a="log">Log</button></div></div>'}
setInterval(()=>{try{nextHandTab();intelReveal()}catch(e){}},300);
// battle music while a pirate boss blockades the lanes (works the same in every build, online included)
setInterval(()=>{try{Music.setMode(screen==='game'&&s&&s.boss&&!s.over?'battle':'calm')}catch(e){}},400);
document.addEventListener('change',e=>{if(soundChange(e))e.stopImmediatePropagation()},true);
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
 const a=b.dataset.a,id=Number(b.dataset.id);
 if(['tab','menu','rules','records','deck','done','log','enc','decks','close','review','new','endAsk','undo','undocancel'].includes(a))Music.sfx('tab');
 if(a==='sound'){Music.sfx('tab');soundPanel();musicUI();return}
 if(a==='sndtest'){['play','buy','deliver'].forEach((n,i)=>Music.sfx(n,i*.35));if(!Music.fxOn||!Music.allOn)notify(Music.allOn?'Effects are switched off.':'All sound is switched off.');return}
 else if(a==='start')start();
 else if(a==='begin')act(()=>E.begin(s));
 else if(a==='play'){const k=E.me(s).hand[id];act(()=>E.play(s,id,$('bt'+id)?Number($('bt'+id).value):undefined),k&&E.CARDS[k].cat==='act'?'action':'play')}
 else if(a==='res')act(()=>E.playResources(s),'play');
 else if(a==='buy')act(()=>E.buy(s,b.dataset.key),'buy');
 else if(a==='complete')act(()=>E.complete(s,id),'deliver');
 else if(a==='patrol')act(()=>E.patrol(s),'patrol');
 else if(a==='cash')act(()=>E.cashIn(s),'cash');
 else if(a==='bossok'){if(s&&E.confirmBoss(s,id,Number(b.dataset.who))){save();hide();phase()}}
 else if(a==='attack')act(()=>E.attack(s),'hit');
 else if(a==='mercs')act(()=>E.mercs(s),'hit');
 else if(a==='scrap')act(()=>E.scrap(s,id),'scrap');
 else if(a==='end'){s.warned=s.warned||{};s.warned[s.current]=true;act(()=>E.end(s))}
 else if(a==='endAsk')endAsk();
 else if(a==='choosefac'){const f=E.FACTIONS.find(x=>x.id===b.dataset.fac);act(()=>E.chooseFaction(s,b.dataset.fac),'buy');if(f)notify(f.name+': '+E.CARDS[f.card].n+' goes to your discard pile.')}
 else if(a==='captain'){Music.sfx('tab');viewCaptain(id)}
 else if(a==='undo')act(()=>E.requestUndo(s));
 else if(a==='undocancel')act(()=>E.cancelUndo(s));
 else if(a==='undovote')undoVote(b);
 else if(a==='rules')rules();
 else if(a==='records')showRecords();
 else if(a==='deck')viewDeck(id);
 else if(a==='enc')encyclopedia(b.dataset.sec);
 else if(a==='decks')viewDecks(Number.isInteger(id)?id:null);
 else if(a==='pickship'){collect();const i=id,k=b.dataset.ship;if(!cfg.ships.slice(0,cfg.humans).some((x,j)=>j!==i&&x===k)){cfg.ships[i]=k;renderSetup()}}
 else if(a==='vic'){Music.sfx('tab');victory(id)}
 else if(a==='done')viewDone();
 else if(a==='log')viewLog();
 else if(a==='review')hide();
 else if(a==='close')closeDlg();
 else if(a==='cpuskip'){skipPlayback()}
 else if(a==='cpuspeed'){cycleSpeed()}
 else if(a==='setup'){stopPlayback();s=null;try{localStorage.removeItem(SAVE)}catch(x){}renderSetup()}
 else if(a==='new'){if(s&&!s.over&&screen==='game')modal('<h2>Start a new run?</h2><p>The current run will be replaced. Saved records stay.</p><div class="btns"><button class="primary" data-a="setup">New run</button><button data-a="close">Cancel</button></div>');else renderSetup()}
});
document.addEventListener('keydown',e=>{
 if($('overlay').hidden)return;
 if(e.key==='Escape')closeDlg();
 if(e.key==='Tab'){const f=[...$('dialog').querySelectorAll('button:not(:disabled),select,input')];if(!f.length){e.preventDefault();return}
  const first=f[0],last=f[f.length-1],cur=document.activeElement;
  if(e.shiftKey&&(cur===first||cur===$('dialog'))){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&(cur===last||cur===$('dialog'))){e.preventDefault();first.focus()}}
});
document.addEventListener('keydown',e=>{const r=e.target.closest&&e.target.closest('.stand[data-a=captain]');if(r&&(e.key==='Enter'||e.key===' ')){e.preventDefault();r.click()}});
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.shiftKey||e.altKey||e.key.toLowerCase()!=='z')return;
 if(!$('overlay').hidden||screen!=='game'||!s||s.tutorial||!myTurn()||!E.canUndo(s)||/INPUT|SELECT|TEXTAREA/.test((document.activeElement||{}).tagName||''))return;
 e.preventDefault();Music.sfx('tab');act(()=>E.requestUndo(s))});
(function boot(){
 let saved=null;try{saved=JSON.parse(localStorage.getItem(SAVE))}catch(e){}
 musicUI();if(saved&&saved.v===1&&saved.players&&saved.board){s=E.migrate(saved);seenBoss=(s.bossDone||[]).length;screen='game';settle()}else renderSetup();
})();

