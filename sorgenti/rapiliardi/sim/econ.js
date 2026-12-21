// simulazione dell'economia di Rapiliardi (giocatore + robot, compra sempre la cosa più economica)
process.argv[2]=process.argv[3]||'{}';const RAC=require('./tune.js');const skill_=+process.argv[2]||1;
const N=[0,268,3404,2768,1795,2795,1849,1097];
const SECS=[[1,'key',268],[2,'spd',801],[2,'inc',806],[2,'mag',898],[2,'key',899],[3,'pull',951],[3,'rob',901],[3,'key',916],[4,'inc',707],[4,'spd',700],[4,'key',388],[5,'mag',880],[5,'pull',904],[5,'key',1011],[6,'rob',610],[6,'inc',647],[6,'key',592],[7,'inc',551],[7,'fin',546]];
const skill=+(process.env.SKILL||1);
function run(verbose){const gs=RAC.fresh();let t=0,cov=new Array(8).fill(0),secDone=new Array(SECS.length).fill(0),stones=0,mandAcc=0,lastZ=1,log=[],evt={};
 const ev=(k)=>{if(evt[k]==null){evt[k]=t;log.push((t/60).toFixed(1)+' min: '+k+'  (rape '+RAC.fmt(gs.r)+', guadagnate '+RAC.fmt(gs.earned)+')')}};
 const open=z=>RAC.zoneOpen(gs,z);
 while(t<6*3600){const st=RAC.derive(gs);
  // zona migliore
  let best=null;
  for(let z=1;z<=7;z++){if(!open(z))continue;const r=rates(gs,st,z);const inc=r.inc;if(!best||inc>best.inc)best=Object.assign({z},r)}
  // se manca la chiave della zona attuale, resta a ripulire la zona più alta aperta
  const zt=RAC.zonesOpen(gs);let zf=best.z;const keyz=SECS.findIndex(s=>s[0]===zt&&s[1]==='key');
  if(keyz>=0&&!secDone[keyz])zf=zt;else if(zt===7)zf=7;
  // mandragole: servono le pietre per la zona 7
  if(gs.keys.includes('pietre')&&stones<15&&zt>=6)zf=6;
  const r=rates(gs,st,zf);const dt=1;t+=dt;
  // mandragola: ogni 140 strappi tuoi in zona 2-6 -> 40 s a portarla
  if(zf>=2&&zf<=6&&stones<15){mandAcc+=r.pp*dt;const need=Math.round(140/(1+.3*st.luck));if(mandAcc>=need){mandAcc=0;stones++;t+=40;gs.stones.push(1);ev('pietra '+stones)}}
  const v=r.inc*dt;gs.r+=v;gs.earned+=v;
  cov[zf]=Math.min(N[zf],cov[zf]+r.tot*dt*.55);
  // campi: in ordine dentro la zona, la chiave per ultima
  let acc=0;const zs=SECS.map((s,i)=>[s,i]).filter(([s])=>s[0]===zf).sort((a,b)=>(b[0][1]==='key')-(a[0][1]==='key'));
  for(const[s,i]of zs){acc+=s[2];if(!secDone[i]&&cov[zf]>=acc*.98){secDone[i]=1;if(s[1]==='key'){gs.keys.push(RAC.GATEZ[s[0]])}else gs.secRw[s[1]]=(gs.secRw[s[1]]||0)+1;ev('campo '+s[0]+' '+s[1])}}
  // cancelli
  for(let z=2;z<=7;z++){const k=RAC.GATEZ[z-1];if(!gs.gates[k]&&gs.keys.includes(k)&&(z<7||stones>=15)){gs.gates[k]=1;ev('zona '+z)}}
  if(secDone[18]&&!evt.finale)ev('finale');
  // compra
  for(let g=0;g<50;g++){let c=null;for(const u of RAC.UPG){const l=gs.up[u.id]||0;if(l<u.max){const p=RAC.upCost(u,l);if(!c||p<c.p)c={p,u:u.id}}}
   for(const tl of RAC.TOOLS){if(tl.id==='mani')continue;const l=gs.tools[tl.id]||0;if(l<RAC.TOOL_MAX){const p=RAC.toolLvCost(tl,l+1);if(!c||p<c.p)c={p,t:tl.id}}}
   if(!c||c.p>gs.r)break;gs.r-=c.p;if(c.u)gs.up[c.u]=(gs.up[c.u]||0)+1;else{gs.tools[c.t]=(gs.tools[c.t]||0)+1;if(gs.tools[c.t]===1)ev('attrezzo '+c.t);if(gs.tools[c.t]===5)ev(c.t+' al massimo')}}
  if(RAC.upsMax(gs)&&RAC.toolsMax(gs)&&!evt.tutto)ev('tutto comprato');
  if(evt.tutto&&evt.finale)break}
 return log}
function rates(gs,st,z){const hp=RAC.ZH[z],val=RAC.ZV[z]*st.V;let bestR=0;
 for(const tl of RAC.TOOLS){const l=tl.id==='mani'?1:(gs.tools[tl.id]||0);if(!l)continue;const pw=st.P*tl.p*RAC.toolLvMul(l),a=tl.area*RAC.toolLvArea(l);const sw=Math.ceil(hp/pw);let r=0;
  if(tl.id==='mani')r=1/(.5+hp/(st.P*2.6));
  if(tl.id==='forcone')r=Math.max(1,Math.PI*a*a/.25*.6)/(tl.cd*sw)*.6;
  if(tl.id==='rastrello')r=Math.max(1,(1.6+1.4*a)*.9*a/.25*.6)/(tl.cd*sw)*.6;
  if(tl.id==='aspira'){const n=Math.min(40,.42*(4.5*RAC.toolLvArea(l))**2/.25*.5);r=Math.min(n*pw*1.8/hp,n*3)*.55}
  if(tl.id==='zolle')r=Math.PI*a*a/.25*.5/(tl.cd*sw)*.55;
  if(tl.id==='boomerang'){const D=11+a*3,T=1.2+.035*D;r=2*D*2*a/.25*.45/(T*sw)*.65}
  const W_={mani:.35,forcone:1.5,rastrello:2.4,aspira:3,zolle:4,boomerang:6}[tl.id];const sweep=st.speed*W_*3.2*.5;r=Math.min(r,sweep);
  r*=skill;if(r>bestR)bestR=r}
 const rob=st.robots/(1/ st.robotSpd*.9+Math.max(.35,Math.min(5,hp/(st.P*1.6*st.robotSpd))));
 const cap=N[z]/st.regrow*.95;let pp=bestR,rr=rob;const tot=pp+rr;if(tot>cap){pp*=cap/tot;rr*=cap/tot}
 const comboM=1+st.comboStep*Math.min(st.comboMax,pp*st.comboWin*.7);
 return{inc:pp*val*comboM*(1+4*st.crit)+rr*val*.8,pp,tot:pp+rr}}
console.log(run().filter(l=>/zona|attrezzo|finale|tutto|massimo|pietra 15|pietra 1 /.test(l)).join('\n'));
