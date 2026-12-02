// Renders the 1280x720 thumbnail (logo, title, pixel starfield) from the game's own logo and fonts.
// Usage: node tools/thumbnail/render.cjs media/smugglers-run-thumbnail-1280x720.png
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const [out,variant]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
await p.goto('file://'+path.join(__dirname,'page.html'));
await p.addScriptTag({content:fs.readFileSync(path.join(__dirname,'../../sprites.js'),'utf8')});
await p.evaluate(()=>{
 const logo=Sprites.logoURL();
 // pixel background at 320x180, scaled 4x: dark space, a soft violet/teal nebula, stars, and a teal planet rim echoing the logo
 const W=320,H=180,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 const h=(x,y,s)=>{const n=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return n-Math.floor(n)};
 const vn=(x,y,s)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),a=h(xi,yi,s),b=h(xi+1,yi,s),c2=h(xi,yi+1,s),d=h(xi+1,yi+1,s);return a+(b-a)*u+(c2-a)*v+(a-b-c2+d)*u*v};
 const fbm=(x,y,s)=>vn(x,y,s)*.5+vn(x*2,y*2,s+1)*.3+vn(x*4,y*4,s+2)*.2;
 const B=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
 const pal=['#03050b','#060a16','#0a1124','#101a36','#2c1b58','#4d3190','#7653c9'],teal=['#04201d','#083d38','#0f6a5c'];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const n=fbm(x/40,y/26,3),edge=Math.max(0,1-Math.abs(x-150)/170);let v=(n-.42)*2.4*edge+(y/H)*.35;
  v+=(B[y&3][x&3]/16-.5)*.18;const i=Math.max(0,Math.min(6,Math.round(v*6)));
  let col=pal[Math.min(i,i>3?6:i)];if(i>=4&&fbm(x/30+9,y/20,7)>.55)col=teal[Math.min(2,i-4)];
  g.fillStyle=col;g.fillRect(x,y,1,1)}
 for(let i=0;i<170;i++){const x=Math.floor(h(i,1,5)*W),y=Math.floor(h(i,2,5)*H),r=h(i,3,5);g.fillStyle=r>.93?'#fff1a8':r>.75?'#dbeaf4':'#6a8dac';g.fillRect(x,y,1,1);if(r>.97){g.fillStyle='#9ebdd3';g.fillRect(x-1,y,3,1);g.fillRect(x,y-1,1,3)}}
 // planet rim, bottom right
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const d=Math.hypot(x-330,y-330);if(d<190){const e=d/190;g.fillStyle=e>.985?'#9bf0d2':e>.96?'#4cd6ae':e>.9?'#19a184':e>.75?'#0f6a5c':'#083d38';g.fillRect(x,y,1,1)}}
 const bg=c.toDataURL();
 document.body.innerHTML=`<div id="t">
  <img class="bg" src="${bg}">
  <div class="shade"></div>
  <img class="logo" src="${logo}">
  <div class="txt"><div class="kicker">A PIXEL-ART SPACE FREIGHT DECK-BUILDER</div><h1>SMUGGLERS<br>RUN</h1><div class="tag">Build the deck. Win the manifest.</div></div>
 </div>`});
await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
// fit the title inside the text column
const fit=await p.evaluate(()=>{const h=document.querySelector('h1'),box=document.querySelector('.txt');let fs=150;h.style.whiteSpace='nowrap';
 while(fs>60){h.style.fontSize=fs+'px';const w=Math.max(...[...h.childNodes].filter(n=>n.nodeType===3).map(n=>{const r=document.createRange();r.selectNodeContents(n);return r.getBoundingClientRect().width}));if(w<=box.clientWidth-10)break;fs-=2}
 const r=h.getBoundingClientRect();return {fs,right:Math.round(r.right)}});console.log('title font',fit.fs,'px');
await p.screenshot({path:out,clip:{x:0,y:0,width:1280,height:720}});await b.close()})();
