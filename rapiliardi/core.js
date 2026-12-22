/* =====================================================================
   RAPILIARDI — regole, economia, salvataggio, trofei e platino.
   File normale (non modulo): lo usano la home del gioco (index.html)
   e la parte 3D (game.js), che lo trova in window.RAC.
   ===================================================================== */
(function(){
'use strict';
const RAC={};
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}},lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const rid=n=>{let s='';const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';for(let i=0;i<n;i++)s+=a[Math.floor(Math.random()*a.length)];return s};
RAC.lsGet=lsGet;RAC.lsSet=lsSet;RAC.rid=rid;

/* ---------- numeri ---------- */
const SUF=['','K','Mln','Mld','Bil','Bld','Tril','Trld','Quad','Quadld'];
function fmt(v){v=+v||0;if(v<0)return '-'+fmt(-v);if(v<1000)return v<10&&v%1?v.toFixed(1).replace('.',','):String(Math.floor(v));
 let i=0;while(v>=1000&&i<SUF.length-1){v/=1000;i++}return (v>=100?Math.floor(v):v>=10?(Math.floor(v*10)/10):(Math.floor(v*100)/100)).toString().replace('.',',')+' '+SUF[i]}
function fmtTime(s){s=Math.floor(+s||0);const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+' h '+m+' min':m+' min'}
RAC.fmt=fmt;RAC.fmtTime=fmtTime;

/* ---------- zone ---------- */
// valore di una rapa e "durezza" (quanta forza serve) zona per zona
// mappa nuova (21/12 sera): 12 zone; valore x4 e durezza x5,5 da una zona alla successiva
RAC.ZV=[0,1,4,16,64,256,1024,4096,16384,65536,262144,1048576,4194304];
RAC.ZH=[0,1,5.5,30.3,166,915,5030,27700,152000,837000,4610000,25300000,139000000];
RAC.ZN=['','Il Cortile','La Radura','Il Bosco','Il Labirinto','La Palude','I Filari','Le Dune','La Grotta',"L'Altopiano",'Il Frutteto','Le Terrazze','Il Grande Cancello'];
RAC.ZID=['','cortile','radura','bosco','labirinto','palude','filari','dune','grotta','altopiano','frutteto','terrazze','cancello'];
// le rape NON ricrescono (chiesto da Moira il 21/12): ogni zona si ripulisce una volta per stagione

/* ---------- attrezzi ---------- */
// p = forza per colpo (in "strappi"), cd = secondi tra un colpo e l'altro, area in metri
RAC.TOOLS=[
 {id:'mani',n:'Mani',d:'Tieni premuto su una rapa per strapparla.',c:0,p:1,cd:0,area:0},
 {id:'forcone',n:'Forcone',d:'Infilza tutte le rape intorno al punto che guardi.',c:150,p:1.3,cd:.55,area:.75},
 {id:'rastrello',n:'Rastrello',d:'Una passata strappa una striscia di rape davanti a te.',c:8000,p:1.6,cd:.7,area:1},
 {id:'aspira',n:'Aspiratore',d:'Tieni premuto: risucchia tutte le rape davanti a te.',c:200000,p:2.6,cd:0,area:4.5},
 {id:'zolle',n:'Lanciazolle',d:'Spara zolle che esplodono e sradicano tutto intorno.',c:5e06,p:5,cd:.6,area:1.9},
 {id:'boomerang',n:'Boomerang',d:'Lancialo: va, torna e strappa tutto quello che sfiora.',c:1.5e08,p:9,cd:0,area:1.3},
];
RAC.TOOL_MAX=5;
RAC.toolLvCost=(t,l)=>t.c*Math.pow(6,l-1);          // prezzo del livello l (1 = comprarlo)
RAC.toolLvMul=l=>[0,1,1.7,2.9,4.9,8.4][l]||1;        // forza in più per livello
RAC.toolLvArea=l=>1+.12*(Math.max(1,l)-1);

/* ---------- potenziamenti ---------- */
RAC.UPG=[
 {id:'forza',n:'Forza',d:'Strappi più forte (+40%).',max:30,c0:15,g:3.2,ic:'forza'},
 {id:'grosse',n:'Rape più grosse',d:'Ogni rapa vale il 25% in più.',max:30,c0:30,g:3.3,ic:'rapa'},
 {id:'ricresce',n:'Rape gemelle',d:'+6% di probabilità che una rapa valga doppio.',max:12,c0:100,g:4.5,ic:'concime'},
 {id:'passo',n:'Stivali',d:'Cammini il 10% più veloce.',max:8,c0:60,g:5.5,ic:'stivali'},
 {id:'critico',n:'Colpo critico',d:'+2% di strappi critici (valgono x5).',max:10,c0:300,g:4.5,ic:'critico'},
 {id:'combo',n:'Ritmo',d:'La combo dura di più e sale più in alto.',max:8,c0:500,g:5.5,ic:'combo'},
 {id:'robot',n:'Robot strappatore',d:'Un robot in più che raccoglie da solo nella zona dove sei.',max:15,c0:500,g:3.4,ic:'robot'},
 {id:'robotv',n:'Robot veloci',d:'I robot vanno e strappano il 20% più veloce.',max:10,c0:5000,g:4.5,ic:'robotv'},
 {id:'portata',n:'Braccia lunghe',d:'Arrivi più lontano (+0,6 m).',max:5,c0:2000,g:10,ic:'portata'},
 {id:'bomba',n:'Rape-bomba',d:'+3% di probabilità che una rapa strappata esploda e sradichi quelle vicine.',max:5,c0:50000,g:10,ic:'bomba'},
 {id:'fiuto',n:'Fiuto',d:'Forzieri e bersagli più ricchi (+50%).',max:5,c0:30000,g:12,ic:'fiuto'},
 {id:'richiamo',n:'Richiamo',d:'Tasto F: i robot corrono da te e lavorano al doppio.',max:3,c0:100000,g:30,ic:'richiamo'},
 {id:'biplano',n:'Biplano',d:'Tasto Q: un biplano bombarda il campo davanti a te.',max:4,c0:1e06,g:25,ic:'biplano'},
];
RAC.upCost=(u,l)=>u.c0*Math.pow(u.g,l);              // prezzo per passare da l a l+1

/* ---------- premi dei campi (sezioni) ---------- */
RAC.SECRW={key:'la chiave del cancello',spd:'stivali più veloci (+15%)',inc:'rape più grosse (+30%)',mag:'braccia più lunghe (+0,5 m)',pull:'più forza (+40%)',rob:'2 robot in più',fin:'il torchio del succo'};

/* ---------- valori derivati ---------- */
function derive(gs){const u=id=>+(gs.up[id]||0),sec=k=>gs.secRw?(gs.secRw[k]||0):0,bonus=gs.bonus||{};
 const season=Math.pow(3,Math.max(0,(gs.season||1)-1));
 const st={
  P:Math.pow(1.4,u('forza'))*Math.pow(1.4,sec('pull'))*(gs.oro?5:1)*season,
  V:Math.pow(1.25,u('grosse'))*Math.pow(1.3,sec('inc'))*(1+.05*(gs.statues||[]).filter(Boolean).length)*season,
  twin:.06*u('ricresce'),
  speed:3.6*Math.pow(1.1,u('passo'))*Math.pow(1.15,sec('spd')),
  crit:.02+.02*u('critico'),
  comboWin:1.3+.2*u('combo'),comboMax:20+10*u('combo'),comboStep:.03+.004*u('combo'),
  robots:u('robot')+2*sec('rob')+2*(gs.carts||[]).filter(Boolean).length,
  robotSpd:Math.pow(1.2,u('robotv')),
  reach:2.6+.6*u('portata')+.5*sec('mag'),
  bomb:.03*u('bomba'),
  luck:u('fiuto'),
  plane:u('biplano'),call:u('richiamo'),
 };
 st.planeCd=st.plane?Math.round(120*Math.pow(.75,st.plane-1)):0;
 st.callCd=st.call?Math.round(150*Math.pow(.7,st.call-1)):0;
 return st}
RAC.derive=derive;
RAC.toolPow=(gs,id)=>{const t=RAC.TOOLS.find(x=>x.id===id),l=id==='mani'?1:(gs.tools[id]||0);return t.p*RAC.toolLvMul(l)};

/* ---------- partita ---------- */
const SAVE_KEY='rapiliardi-salvataggio-v1',STATS_KEY='ra-stats';
RAC.SAVE_KEY=SAVE_KEY;RAC.STATS_KEY=STATS_KEY;
function fresh(){return {ver:1,mv:2,ep:0,season:1,r:0,earned:0,up:{},tools:{mani:1},tool:'mani',keys:[],gates:{},secDone:{},secRw:{},harv:'',
 stones:[],chests:[],statues:[],targets:[],founts:[],carts:[],rock:false,oro:false,juice:false,fin:{},mandBag:0,m2:1,
 cnt:{tot:0,pulled:0,robo:0,crit:0,combo:0,bombs:0,mand:0,plane:0,call:0,walk:0,chests:0,best:0},ach:{},pos:null,play:0,rrate:0,
 set:{mus:60,sfx:80,qual:0,sens:50,inv:false},ts:0}}
RAC.fresh=fresh;
RAC.gs=fresh();
/* mappa nuova (21/12 sera): una partita della mappa di prima ricomincia dal Cortile; restano trofei, contatori, impostazioni e tempo di gioco */
const ZOLD={z2:'z_radura',z3:'z_labirinto',z4:'z_terrazze',z5:'z_grotta',z6:'z_altopiano',z7:'z_cancello'};
function migrate(d){if(!d||(+d.mv||1)>=2)return d;const a={};for(const k in(d.ach||{}))a[ZOLD[k]||k]=d.ach[k];
 return {ver:1,mv:2,ach:a,cnt:d.cnt,set:d.set,play:d.play,ep:d.ep,plat:d.plat,nuovaMappa:1,ts:d.ts}}
RAC.migrate=migrate;
RAC.applySave=function(d){d=migrate(d);const f=fresh(),ach=Object.assign({},RAC.gs.ach||{},d.ach||{});const g=Object.assign(f,d);g.ach=ach;
 g.cnt=Object.assign(fresh().cnt,d.cnt||{});for(const k in g.cnt){const v=+g.cnt[k];g.cnt[k]=isFinite(v)?v:0}if(g.cnt.tot<(+g.earned||0))g.cnt.tot=+g.earned||0;if(!d.m2){g.mandBag=0;g.m2=1}/* 21/12: le mandragole ora sono fisse (una per pietra spenta), quella in più delle partite di prima sparisce */
 {const F=fresh();g.set=Object.assign(F.set,d.set||{});g.tools=Object.assign(F.tools,d.tools||{})}g.up=Object.assign({},d.up||{});
 for(const k of['r','earned']){if(!isFinite(+g[k]))g[k]=0}RAC.gs=g;return g};
RAC.load=function(){try{const d=JSON.parse(lsGet(SAVE_KEY)||'null');if(d&&d.ver===1)RAC.applySave(d)}catch(e){console.warn('rapiliardi: salvataggio non letto',e)}return RAC.gs};
RAC.saveData=()=>{RAC.gs.ts=Date.now();return JSON.parse(JSON.stringify(RAC.gs))};
RAC.save=function(){lsSet(SAVE_KEY,JSON.stringify(RAC.saveData()));RAC.svDirty=true};
RAC.hasProgress=()=>RAC.gs.earned>0||RAC.gs.cnt.pulled>0;

/* salvataggio che segue l'account (come Lustro e Prato): record st:true dentro le statistiche */
function readRecs(){try{const a=JSON.parse(lsGet(STATS_KEY)||'[]');return Array.isArray(a)?a.filter(r=>r&&typeof r==='object'):[]}catch(e){return[]}}
function writeRecs(a){const pl=a.filter(r=>r&&r.plat);lsSet(STATS_KEY,JSON.stringify(pl.concat(a.filter(r=>!(r&&r.plat)).slice(-(200-pl.length)))))}
RAC.readRecs=readRecs;RAC.writeRecs=writeRecs;
const progress=sv=>[+sv.ep||0,+sv.season||1,+sv.earned||0,+sv.ts||0];
const cmpProg=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];return 0};
RAC.svDirty=false;let lastSync=0;
RAC.myName=()=>(window.Tavolata&&Tavolata.nome())||lsGet('ra-name')||'Giocatore';
RAC.syncSave=function(force){if(!force&&(!RAC.svDirty||Date.now()-lastSync<120000))return;if(!RAC.hasProgress())return;lastSync=Date.now();RAC.svDirty=false;
 const mine=RAC.saveData();const recs=readRecs().filter(r=>!r.sv||r.bk||(r.sv.ver===1&&cmpProg(progress(r.sv),progress(mine))>0));
 recs.push({k:'sv-'+Date.now().toString(36)+rid(4),t:Date.now(),st:true,name:RAC.myName(),sv:mine});writeRecs(recs)};
// copia di sicurezza (come Lustro): prima che la partita venga sostituita da una con meno rape
const BK_KEY='rapiliardi-copia-sicurezza';
RAC.bkLeggi=function(){let b=null;try{b=JSON.parse(lsGet(BK_KEY)||'null')}catch(e){}for(const r of readRecs())if(r.bk&&r.sv&&(!b||(+r.sv.earned||0)>(+b.earned||0)))b=r.sv;return b&&b.ver===1?b:null};
RAC.bkSalva=function(sv){if(!sv||!((+sv.earned||0)>0))return;const v=RAC.bkLeggi();if(v&&(+v.earned||0)>=(+sv.earned||0)&&!v.plat)return;
 const c=JSON.parse(JSON.stringify(sv));lsSet(BK_KEY,JSON.stringify(c));
 const recs=readRecs().filter(r=>!r.bk);recs.push({k:'bk-'+Date.now().toString(36)+rid(4),t:Date.now(),st:true,bk:true,name:RAC.myName(),sv:c});writeRecs(recs)};
RAC.bkRiprendi=function(){const b=RAC.bkLeggi();if(!b)return false;const ora=RAC.saveData(),ach=Object.assign({},RAC.gs.ach);
 RAC.applySave(b);for(const k in ach)if(!RAC.gs.ach[k])RAC.gs.ach[k]=ach[k];RAC.gs.ep=Math.max(+RAC.gs.ep||0,+ora.ep||0);
 lsSet(BK_KEY,JSON.stringify(ora.earned>0?ora:null));const recs=readRecs().filter(r=>!r.bk);if((+ora.earned||0)>0)recs.push({k:'bk-'+Date.now().toString(36)+rid(4),t:Date.now(),st:true,bk:true,name:RAC.myName(),sv:ora});writeRecs(recs);
 RAC.save();RAC.syncSave(true);return true};
// progressi presi dall'account (altro dispositivo): solo dalla home
RAC.adoptRemote=function(){let best=null;const gs=RAC.gs;
 for(const r of readRecs()){if(!r.sv||r.sv.ver!==1||r.bk)continue;const sv=migrate(r.sv);for(const k in (sv.ach||{}))if(!gs.ach[k])gs.ach[k]=sv.ach[k];if((+r.sv.mv||1)<2)continue;
  if(cmpProg(progress(r.sv),progress(best?best.sv:gs))>0)best=r}
 if(!best)return false;if((+best.sv.earned||0)<(+gs.earned||0))RAC.bkSalva(RAC.saveData());
 RAC.applySave(best.sv);lsSet(SAVE_KEY,JSON.stringify(RAC.saveData()));return true};
RAC.newGame=function(){RAC.bkSalva(RAC.saveData());const g=RAC.gs,ach=g.ach,set=g.set,ep=(g.ep||0)+1;const n=fresh();n.ach=ach;n.set=set;n.ep=ep;RAC.gs=n;RAC.save();RAC.syncSave(true)};
// nuova stagione: si riparte dal Cortile, ma tutto vale il triplo (si tengono trofei, impostazioni, statistiche)
RAC.newSeason=function(){const g=RAC.gs;const n=fresh();n.ach=g.ach;n.set=g.set;n.ep=g.ep;n.season=(g.season||1)+1;n.cnt=Object.assign({},g.cnt);n.play=g.play;n.fin=g.fin;n.plat=null;RAC.gs=n;RAC.save();RAC.syncSave(true)};

/* sessioni per le statistiche del profilo */
let sess={t0:0};
RAC.sess=()=>sess;
RAC.startSession=function(){RAC.closeSession();sess={t0:Date.now(),earned:0,pulled:0}};
RAC.closeSession=function(){if(!sess.t0)return;const dur=(Date.now()-sess.t0)/1000,g=RAC.gs;
 if(dur>=30&&(sess.earned>0||sess.pulled>0)){const recs=readRecs();recs.push({k:'s-'+Date.now().toString(36)+rid(4),t:Date.now(),name:RAC.myName(),n:1,esito:'Da solo',dur:Math.round(dur),
  earned:Math.round(sess.earned),pulled:sess.pulled,tot:Math.round(g.earned),zone:RAC.zonesOpen(g),season:g.season||1});writeRecs(recs);RAC.svDirty=true}
 sess={t0:0}};

/* ---------- avanzamento ---------- */
RAC.GATEZ=['cortile','radura','bosco','labirinto','palude','filari','dune','grotta','altopiano','frutteto','terrazze','pietre']; // chiave del cancello di ogni zona (1..12)
RAC.zoneOpen=(g,z)=>z<=1||!!g.gates[RAC.GATEZ[z-1]];
RAC.zonesOpen=g=>{let n=1;for(let z=2;z<RAC.ZN.length;z++)if(RAC.zoneOpen(g,z))n=z;return n};
/* a che punto sei per i trofei a numeri (Moira 22/12: aveva 695 Bil e non capiva perché non arrivava «Re delle rape») */
RAC.trophyProg=(id,g)=>{const c=g.cnt||{},T={cento:['pulled',100],diecimila:['pulled',1e3],centomila:['pulled',1e5],gruzzolo:['tot',1e3],milione:['tot',1e6],miliardo:['tot',1e9],bilione:['tot',1e15]}[id];
 if(!T)return '';const v=Math.max(0,+c[T[0]]||0);return 'Fin qui: '+RAC.fmt(Math.min(v,T[1]))+' su '+RAC.fmt(T[1])};
RAC.STONES=30;RAC.CHESTS=21;RAC.STATUES=20;RAC.TARGETS=20;RAC.FOUNTS=6;RAC.CARTS=10;RAC.SECS=34;
const cnt=(a)=>(a||[]).filter(Boolean).length;RAC.cnt=cnt;

/* ---------- trofei (id, nome, descrizione, segreto) ---------- */
RAC.TROFEI=[
 ['prima','La prima rapa','Strappa la tua prima rapa.'],
 ['cento','Cento rape','Strappa 100 rape con le tue mani (e i tuoi attrezzi).'],
 ['diecimila','Mille rape','Strappa 1.000 rape.'],
 ['centomila','Centomila rape','Strappa 100.000 rape (anche in più stagioni).'],
 ['gruzzolo','Primo gruzzolo','Guadagna 1.000 rape.'],
 ['milione','Rapionario','Guadagna 1 milione di rape.'],
 ['miliardo','Rapiliardario','Guadagna 1 miliardo di rape.'],
 ['bilione','Re delle rape','Guadagna 1 Bld di rape, cioè 1.000 Bil (contano tutte le stagioni).'],
 ['forcone','Forcone in spalla','Compra il forcone.'],
 ['rastrello','Pettine dell\'orto','Compra il rastrello.'],
 ['aspira','Aspira-rape','Compra l\'aspiratore.'],
 ['zolle','Pioggia di zolle','Compra il lanciazolle.'],
 ['boomerang','Torna sempre','Compra il boomerang.'],
 ['attrezzi','Cassetta completa','Porta tutti gli attrezzi al livello massimo.'],
 ['robot1','Il primo robot','Compra un robot strappatore.'],
 ['robot15','Fabbrica di robot','Fai lavorare 25 robot insieme.'],
 ['critico','Strappo critico!','Fai uno strappo critico.'],
 ['combo25','In ritmo','Arriva a una combo x25.'],
 ['combo60','Inarrestabile','Arriva a una combo x60.'],
 ['z_radura','La Radura','Apri il cancello della Radura.'],
 ['z_bosco','Il Bosco','Apri il cancello del Bosco.'],
 ['z_labirinto','Il Labirinto','Apri il cancello del Labirinto.'],
 ['z_palude','La Palude','Apri il cancello della Palude.'],
 ['z_filari','I Filari','Apri il cancello dei Filari.'],
 ['z_dune','Le Dune','Apri il cancello delle Dune.'],
 ['z_grotta','La Grotta','Apri il cancello della Grotta.'],
 ['z_altopiano','L\'Altopiano','Apri il cancello dell\'Altopiano.'],
 ['z_frutteto','Il Frutteto','Apri il cancello del Frutteto.'],
 ['z_terrazze','Le Terrazze','Apri il cancello delle Terrazze.'],
 ['z_cancello','Il Grande Cancello','Apri il Grande Cancello.'],
 ['mandragola','Urla pure','Porta una mandragola su una pietra.'],
 ['anime','Le trenta anime','Accendi tutte le 30 pietre.'],
 ['forzieri','Caccia al tesoro','Apri tutti i 21 forzieri.'],
 ['statuine','Collezionista','Trova tutte le 20 statuine della rapa d\'oro.'],
 ['bersagli','Tiro a segno','Colpisci tutti i 20 bersagli.'],
 ['fontane','Assaggiatore','Bevi da tutte e 6 le fontane.'],
 ['carretti','Meccanico','Ripara tutti i 10 carretti rotti.'],
 ['biplano','Bombardamento','Chiama il biplano.'],
 ['boom','Boom!','Strappa una rapa-bomba.'],
 ['campi','Ogni zolla','Ripulisci tutti i campi almeno una volta.'],
 ['fine','Sei una rapa','Bevi il succo del Grande Cancello.'],
 ['roccia','La rapa nella roccia','Un segreto in mezzo allo stagno...',true],
 ['camminatore','Pellegrino dell\'orto','Un segreto per chi ha le gambe buone...',true],
];
RAC.trophyCount=g=>RAC.TROFEI.filter(t=>(g||RAC.gs).ach[t[0]]).length;
RAC.toolsMax=g=>RAC.TOOLS.every(t=>t.id==='mani'||(g.tools[t.id]||0)>=RAC.TOOL_MAX);
RAC.upsMax=g=>RAC.UPG.every(u=>(g.up[u.id]||0)>=u.max);
RAC.platOk=g=>{g=g||RAC.gs;return RAC.trophyCount(g)>=RAC.TROFEI.length&&RAC.upsMax(g)&&RAC.toolsMax(g)};
RAC.platMissing=function(g){g=g||RAC.gs;const m=[];let n=0;for(const u of RAC.UPG)n+=Math.max(0,u.max-(g.up[u.id]||0));if(n)m.push(n===1?'1 livello di potenziamento':n+' livelli di potenziamenti');
 let t=0;for(const x of RAC.TOOLS)if(x.id!=='mani')t+=Math.max(0,RAC.TOOL_MAX-(g.tools[x.id]||0));if(t)m.push(t===1?'1 livello degli attrezzi':t+' livelli degli attrezzi');
 const miss=RAC.TROFEI.filter(x=>!g.ach[x[0]]);const vis=miss.filter(x=>!x[3]).map(x=>'«'+x[1]+'»'),sec=miss.filter(x=>x[3]).length;
 if(vis.length)m.push('i trofei '+vis.join(', '));if(sec)m.push(sec===1?'1 trofeo segreto':sec+' trofei segreti');return m};

/* ---------- musica (HoliznaCC0, CC0: le stesse canzoni di Lustro) ---------- */
RAC.TRACKS=[{f:'tokyo-sunset',t:'Tokyo Sunset'},{f:'still-life',t:'Still Life'},{f:'bubbles',t:'Bubbles'},{f:'theta-frequency',t:'Theta Frequency'},
 {f:'one-night-in-france',t:'One Night In France'},{f:'canon-event',t:'Canon Event'},{f:'tranquil-mindscape',t:'Tranquil Mindscape'},{f:'when-time-called-me-darling',t:'When Time Called Me Darling'}];
RAC.MUSIC_DIR='../lustro/musica/';

window.RAC=RAC;
})();
