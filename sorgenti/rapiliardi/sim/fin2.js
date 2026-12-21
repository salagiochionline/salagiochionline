// simulazione con la mappa nuova (12 zone, rape che non ricrescono)
global.window={};global.localStorage={getItem:()=>null,setItem:()=>{}};
require('/home/claude/salagiochionline/sorgenti/rapiliardi/game/core.js');const RAC=window.RAC;
const {W}=require(process.env.WORLD||'/home/claude/work/w2/world.js');
const T=JSON.parse(process.argv[2]||'{}');
if(T.a){RAC.ZV=[0];RAC.ZH=[0];for(let z=1;z<=12;z++){RAC.ZV.push(Math.round(Math.pow(T.a,z-1)));RAC.ZH.push(+Math.pow(T.b,z-1).toPrecision(3))}}
if(T.UPG)for(const id in T.UPG)Object.assign(RAC.UPG.find(u=>u.id===id),T.UPG[id]);
if(T.TOOLS)for(const id in T.TOOLS)Object.assign(RAC.TOOLS.find(u=>u.id===id),T.TOOLS[id]);
if(T.tmul)RAC.toolLvCost=(t,l)=>t.c*Math.pow(T.tmul,l-1);
const N=W.zoneTot;const NZ=N.length-1;
const SEC=[];W.secs.forEach((s,i)=>{(SEC[s.z]=SEC[s.z]||[]).push({rw:s.rw,n:W.secTot[i]})});
const stoneZ=new Set(W.stones.map(s=>s.z));
const skill=+(process.env.SKILL||1);const seasons=+(process.env.SEASONS||1);
function rates(gs,st,z){const hp=RAC.ZH[z];let best=0;
 for(const tl of RAC.TOOLS){const l=tl.id==='mani'?1:(gs.tools[tl.id]||0);if(!l)continue;const pw=st.P*tl.p*RAC.toolLvMul(l),a=tl.area*RAC.toolLvArea(l);const sw=Math.ceil(hp/pw);let r=0;
  if(tl.id==='mani')r=1/(.5+hp/(st.P*2.6));
  if(tl.id==='forcone')r=Math.max(1,Math.PI*a*a/.25*.6)/(tl.cd*sw)*.6;
  if(tl.id==='rastrello')r=Math.max(1,(1.6+1.4*a)*.9*a/.25*.6)/(tl.cd*sw)*.6;
  if(tl.id==='aspira'){const n=Math.min(40,.42*(4.5*RAC.toolLvArea(l))**2/.25*.5);r=Math.min(n*pw*1.8/hp,n*3)*.55}
  if(tl.id==='zolle')r=Math.PI*a*a/.25*.5/(tl.cd*sw)*.55;
  if(tl.id==='boomerang'){const D=11+a*3,TT=1.2+.035*D;r=2*D*2*a/.25*.45/(TT*sw)*.65}
  const W_={mani:.35,forcone:1.5,rastrello:2.4,aspira:3,zolle:4,boomerang:6}[tl.id];r=Math.min(r,st.speed*W_*3.2*.5)*skill;if(r>best)best=r}
 const rob=st.robots/(.9/st.robotSpd+Math.max(.35,Math.min(5,hp/(st.P*1.6*st.robotSpd))));return{pp:best,rr:rob}}
function buyAll(gs,ev){for(let g=0;g<80;g++){let c=null;for(const u of RAC.UPG){const l=gs.up[u.id]||0;if(l<u.max){const p=RAC.upCost(u,l);if(!c||p<c.p)c={p,u:u.id}}}
 for(const tl of RAC.TOOLS){if(tl.id==='mani')continue;const l=gs.tools[tl.id]||0;if(l<RAC.TOOL_MAX){const p=RAC.toolLvCost(tl,l+1);if(!c||p<c.p)c={p,t:tl.id}}}
 if(!c||c.p>gs.r)break;gs.r-=c.p;if(c.u)gs.up[c.u]=(gs.up[c.u]||0)+1;else{gs.tools[c.t]=(gs.tools[c.t]||0)+1;if(gs.tools[c.t]===1)ev('attrezzo '+c.t)}}}
let gs=RAC.fresh(),t=0,log=[],zt=[];
for(let s=1;s<=seasons;s++){if(s>1){const n=RAC.fresh();n.season=s;n.up=gs.up;n.tools=gs.tools;n.r=gs.r;gs=n;gs.up={};gs.tools={mani:1};gs.r=0}
 const ev=k=>log.push('S'+s+' '+(t/60).toFixed(1)+' min: '+k+' (rape '+RAC.fmt(gs.r)+', guadagnate '+RAC.fmt(gs.earned)+', forza '+(gs.up.forza||0)+', grosse '+(gs.up.grosse||0)+', robot '+RAC.derive(gs).robots+')');
 for(let z=1;z<=NZ;z++){let left=N[z],done=0,si=0;const t0=t;t+=60;
  while(left>0){const st=RAC.derive(gs);const r=rates(gs,st,z);const tot=r.pp+r.rr;const dt=1;const h=Math.min(left,tot*dt);left-=h;done+=h;t+=dt+(stoneZ.has(z)?40*3/N[z]*h:0);
   const comboM=1+st.comboStep*Math.min(st.comboMax,r.pp*st.comboWin*.7);const pf=r.pp/tot;
   const v=h*RAC.ZV[z]*st.V*(pf*comboM*(1+4*st.crit)+(1-pf)*.8)*(1+(st.twin||0));gs.r+=v;gs.earned+=v;
   let acc=0;for(let i=0;i<SEC[z].length;i++){acc+=SEC[z][i].n;if(i>=si&&done>=acc-.5){const rw=SEC[z][i].rw;if(rw!=='key'&&rw!=='fin')gs.secRw[rw]=(gs.secRw[rw]||0)+1;si=i+1}}
   buyAll(gs,ev);if(t>40*3600)break}
  zt.push(((t-t0)/60).toFixed(0));ev('zona '+z+' ripulita')}
 ev('fine stagione');buyAll(gs,ev);if(RAC.upsMax(gs)&&RAC.toolsMax(gs))ev('TUTTO AL MASSIMO')}
console.log(log.filter(l=>/ripulita|attrezzo|MASSIMO|fine/.test(l)).join('\n'));console.log('minuti per zona',zt.join(' '));
