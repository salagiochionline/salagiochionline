/* ===================== GIOCO: stato delle piante, raccolto, valori ===================== */
const RAC=window.RAC;
let gs=RAC.gs,ST=RAC.derive(gs);
const NOW=()=>performance.now()/1000;
let TIME=0;                                   // secondi di gioco (fermo in pausa)
const PS={ripe:new Uint8Array(WW*WH),dmg:new Float32Array(WW*WH),spec:new Uint8Array(WW*WH),harv:new Uint8Array(WW*WH),q:[],qi:0,grow:[]};
const SEC={cnt:[],tot:[],first:[]};
let ZONE=1,lastPlantZone=1;                   // zona dove sei / ultima zona con piante
function refreshST(){ST=RAC.derive(gs)}
const zoneAt=k=>k<0?0:W.Z[k];
const hpOf=k=>RAC.ZH[W.Z[k]]*(PS.spec[k]===2?2.5:1);
const valOf=k=>RAC.ZV[W.Z[k]]*ST.V;

/* --- bitset dei campi già raccolti almeno una volta (si salva come testo base64) --- */
function harvPack(){const n=W.PL.length,b=new Uint8Array(Math.ceil(n/8));W.PL.forEach((k,i)=>{if(PS.harv[k])b[i>>3]|=1<<(i&7)});let s='';for(let i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);return btoa(s)}
function harvUnpack(str){PS.harv.fill(0);if(!str)return;let s='';try{s=atob(str)}catch(e){return}W.PL.forEach((k,i)=>{const c=s.charCodeAt(i>>3)||0;if(c&(1<<(i&7)))PS.harv[k]=1})}
function initPlants(){PS.ripe.fill(0);PS.dmg.fill(0);PS.spec.fill(0);PS.q.length=0;PS.qi=0;PS.grow.length=0;
 harvUnpack(gs.harv);
 SEC.cnt=new Array(W.secs.length).fill(0);SEC.tot=W.secTot.slice();
 for(const k of W.PL){if(PS.harv[k]){PS.ripe[k]=0;hidePlant(k);SEC.cnt[W.S[k]]++}else{PS.ripe[k]=1;showPlant(k)}}
 for(const[k]of SPECM)clearSpecial(k);
 // in ogni zona tante mandragole quante pietre spente ci sono ancora
 for(const z of [...new Set(W.stones.map(s=>s.z))]){let need=W.stones.filter((s,i)=>s.z===z&&!gs.stones[i]).length;for(const k of mandPlaces()){if(need<=0)break;if(W.Z[k]===z&&!PS.harv[k]){setSpecial(k,2);need--}}}
 for(const c of W.chests)if(c.z){const k=c.y*WW+c.x;PS.ripe[k]=0}
 flushPlants()}

/* --- ricrescita --- */
/* niente ricrescita: resta solo la piccola animazione delle rape che spuntano (nuova stagione) */
function updateRegrow(){for(let i=PS.grow.length-1;i>=0;i--){const[k,t0]=PS.grow[i];const t=(TIME-t0)/.45;if(!PS.ripe[k]){PS.grow.splice(i,1);continue}
  if(t>=1){showPlant(k);PS.grow.splice(i,1)}else showPlant(k,.15+.85*(1-Math.pow(1-t,3)))}}
/* le mandragole stanno sempre negli stessi posti: 3 per ogni zona con le pietre, lontane tra loro */
let MANDK=null;
function mandPlaces(){if(MANDK)return MANDK;MANDK=[];for(const z of [...new Set(W.stones.map(s=>s.z))]){const l=W.PL.filter(k=>W.Z[k]===z).sort((a,b)=>hash2(a,777)-hash2(b,777));const got=[];
  for(const k of l){if(got.length>=3)break;const x=k%WW,y=(k-x)/WW;if(got.every(g=>{const gx=g%WW,gy=(g-gx)/WW;return Math.hypot(gx-x,gy-y)>14}))got.push(k)}MANDK.push(...got)}return MANDK}
/* --- rape speciali: 1 = rapa-bomba, 2 = mandragola --- */
const SPECM=new Map();
function setSpecial(k,t){PS.spec[k]=t;const v=plantPos(k,new THREE.Vector3());let m;
 if(t===1){m=bombModel()}else{m=mandrakeModel();m.scale.setScalar(1.25);const gl=new THREE.Mesh(new THREE.SphereGeometry(.45,14,10),new THREE.MeshBasicMaterial({color:'#b050ff',transparent:true,opacity:.22,depthWrite:false,blending:THREE.AdditiveBlending}));gl.position.y=.35;m.add(gl);const bm=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,14,8,1,true),new THREE.MeshBasicMaterial({color:'#c070ff',transparent:true,opacity:.28,depthWrite:false,blending:THREE.AdditiveBlending}));bm.position.y=7;m.add(bm);m.userData.beam=bm}
 m.position.copy(v);m.position.y-=.12;scene.add(m);SPECM.set(k,m);
 if(t===1)showPlant(k);else hidePlant(k)}
function clearSpecial(k){const m=SPECM.get(k);if(m){scene.remove(m);SPECM.delete(k)}PS.spec[k]=0}
let BOMBG=null;
function bombModel(){const g=new THREE.Group();if(!BOMBG){BOMBG={fuse:new THREE.CylinderGeometry(.008,.008,.12,5),spark:new THREE.SphereGeometry(.03,8,6),mat:new THREE.MeshStandardMaterial({color:'#2a2020',roughness:.6}),
  sm:new THREE.MeshBasicMaterial({color:'#ffcc55'}),ring:new THREE.MeshBasicMaterial({color:'#ff4a2a',transparent:true,opacity:.45,depthWrite:false})}}
 const f=new THREE.Mesh(BOMBG.fuse,BOMBG.mat);f.position.y=.3;f.rotation.z=.4;g.add(f);const s=new THREE.Mesh(BOMBG.spark,BOMBG.sm);s.position.set(-.025,.36,0);g.add(s);g.userData.spark=s;
 const r=new THREE.Mesh(new THREE.RingGeometry(.16,.22,24),BOMBG.ring);r.rotation.x=-Math.PI/2;r.position.y=.14;g.add(r);g.userData.ring=r;return g}
function animSpecials(t){for(const[k,m]of SPECM){if(PS.spec[k]===1){const s=m.userData.spark;s.scale.setScalar(.7+Math.random()*.8);m.userData.ring.material.opacity=.25+.25*Math.sin(t*8)}
 else{const far=Math.hypot(m.position.x-PL.x,m.position.z-PL.z)>50;if(m.userData.far!==far){m.userData.far=far;m.children.forEach(c=>{if(c!==m.userData.beam)c.visible=!far})}if(far)continue;/* lontane: si vede solo la colonna di luce */
  m.rotation.y=Math.sin(t*3)*.4;m.position.y=W.H[k]+.0+Math.abs(Math.sin(t*5))*.05;const L=m.userData.limbs;if(L)L.forEach((l,i)=>l.rotation.x=Math.sin(t*9+i)*.6)}}}

/* --- raccolto --- */
let combo=0,comboT=-9;
const MAND={active:-1,carry:false,since:0,zone:0};
// src: 'p' = te, 'r' = robot, 'b' = esplosione/biplano (conta come te)
function harvest(k,src,fx){if(!PS.ripe[k])return 0;PS.ripe[k]=0;PS.dmg[k]=0;const sp=PS.spec[k];
 if(sp)clearSpecial(k);hidePlant(k);mapMark(k);
 const z=W.Z[k];let v=valOf(k),crit=false;
 if(src!=='r'){if(TIME-comboT<ST.comboWin)combo=Math.min(ST.comboMax,combo+1);else combo=1;comboT=TIME;
  if(combo>gs.cnt.combo){gs.cnt.combo=combo}
  v*=1+ST.comboStep*(combo-1);if(Math.random()<ST.crit){crit=true;v*=5;gs.cnt.crit++}
  gs.cnt.pulled++;RAC.sess().pulled++}
 else{gs.cnt.robo++;v*=.8}
 if(BUFF.oro>TIME)v*=3;if(ST.twin&&Math.random()<ST.twin)v*=2;
 gs.r+=v;gs.earned+=v;gs.cnt.tot+=v;RAC.sess().earned+=v;earnLog.push(TIME,v);
 if(!PS.harv[k]){PS.harv[k]=1;const s=W.S[k];SEC.cnt[s]++;if(SEC.cnt[s]>=SEC.tot[s])sectionDone(s)}
 if(fx!==false)harvestFX(k,src,v,crit);
 if(src!=='b'&&ST.bomb>0&&Math.random()<ST.bomb){gs.cnt.bombs++;explode(plantPos(k,new THREE.Vector3()),2.6,ST.P*25,'b');sfx.boom(src==='r'&&!near(plantPos(k,_pp).x,_pp.z,20)?.2:.7)}
 if(sp===2){gs.mandBag=(gs.mandBag||0)+1;MAND.zone=z;carryMandrake(true);const nz=nextStoneZone();toast(nz?(nz===ZONE?'Hai strappato la mandragola! Portala su una pietra spenta qui vicino e premi E.':'Hai strappato la mandragola! Le pietre spente più vicine sono in '+RAC.ZN[nz]+': la tieni nel sacco finché non ci arrivi.'):'Hai strappato la mandragola! Tienila nel sacco: le prossime pietre sono in una zona che devi ancora aprire.','mand');RAC.save()}

 return v}
// danno a una pianta: se supera la durezza, si strappa
function hit(k,amount,src,fx){if(k<0||!PS.ripe[k])return false;if(PS.spec[k]===2&&src==='r')return false;PS.dmg[k]+=amount;if(PS.dmg[k]>=hpOf(k)){harvest(k,src,fx);return true}return false}
// tutte le piante in un cerchio (in metri)
function plantsInCircle(x,z,r,cb){const x0=Math.max(0,Math.floor((x-r)/U)),x1=Math.min(WW-1,Math.floor((x+r)/U)),y0=Math.max(0,Math.floor((z-r)/U)),y1=Math.min(WH-1,Math.floor((z+r)/U));let n=0;
 for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const k=ty*WW+tx;if(!PS.ripe[k])continue;const px=(tx+.5)*U-x,pz=(ty+.5)*U-z;if(px*px+pz*pz<=r*r){cb(k);n++}}return n}
function explode(p,r,dmg,src){let n=0;plantsInCircle(p.x,p.z,r,k=>{if(hit(k,dmg,src,n<14))n++});boomFX(p,r);hitTargets(p,r+.4);return n}

/* --- campi finiti --- */
function sectionDone(s){if(gs.secDone[s])return;gs.secDone[s]=1;const sc=W.secs[s],rw=sc.rw;
 if(rw==='key'){const key=RAC.GATEZ[sc.z];if(key)gs.keys.push(key)}else gs.secRw[rw]=(gs.secRw[rw]||0)+1;
 refreshST();sfx.fanfare();
 big('CAMPO RIPULITO!',sc.n+' · premio: '+(rw==='key'?(sc.z===ZONES.length-2?'la chiave del Grande Cancello':'la chiave del cancello di '+RAC.ZN[sc.z+1]):RAC.SECRW[rw]));
 if(rw==='fin')toast('Il torchio del succo nel Grande Cancello è pronto. Vai a berlo!','fin');
 if(Object.keys(gs.secDone).length>=W.secs.length)award('campi');RAC.save()}

/* --- mandragola --- */
// zona aperta con pietre spente: prima quella dove sei, poi la più bassa
function nextStoneZone(){const zs=[];W.stones.forEach((s,i)=>{if(!gs.stones[i]&&RAC.zoneOpen(gs,s.z))zs.push(s.z)});if(!zs.length)return 0;return zs.includes(ZONE)?ZONE:Math.min(...zs)}
function trySpawnMandrake(){}

/* --- guadagno al secondo (media degli ultimi 20 s) --- */
const earnLog=[];
function perSec(){while(earnLog.length&&earnLog[0]<TIME-20)earnLog.splice(0,2);let s=0;for(let i=1;i<earnLog.length;i+=2)s+=earnLog[i];return s/Math.min(20,Math.max(5,TIME))}
const BUFF={spd:0,pull:0,oro:0,mag:0,call:0};
