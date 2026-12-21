/* ===================== AVVIO E CICLO PRINCIPALE ===================== */
let RUN=false,FIRSTP=false;
const _f=new THREE.Vector3();
function sunFollow(){camera.getWorldDirection(_f);_f.y=0;_f.normalize();const c=camera.position.clone().addScaledVector(_f,9);c.x=Math.round(c.x*4)/4;c.z=Math.round(c.z*4)/4;c.y=Math.round(c.y*4)/4;sun.target.position.copy(c);sun.position.copy(c).add(SC.sunDir.clone().multiplyScalar(30))}
await loadAssets(p=>{if(window.RAPI_PROG)window.RAPI_PROG(p*.85)});
buildWorld();
RAC.load();gs=RAC.gs;
const QUAL_DEF=TOUCH?2:0;if(gs.set.qual==null||gs.set.qual===0&&!gs.set.qset)gs.set.qual=QUAL_DEF;
const QP=new URLSearchParams(location.search).get('q');buildScene(document.getElementById('stage'),QP!=null?+QP:gs.set.qual);
if(window.RAPI_PROG)window.RAPI_PROG(.92);
chunkInstances();bakeScene();initDirt();initLights();torchesOn(false);initObjLOD();buildIcons();buildHUD();buildTouch();
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h);if(SC.composer)SC.composer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
if(window.RAPI_PROG)window.RAPI_PROG(1);

let saveT=0,syncT=0,lodT=0,trT=0,frameN=0,lastTs=0,WARM=false;
/* prepara subito tutti i materiali: senza, la prima volta che un oggetto entra in vista il gioco si blocca un attimo */
function warmUp(){if(WARM)return;WARM=true;const hidden=[];scene.traverse(o=>{if(!o.visible&&o!==scene){hidden.push(o);o.visible=true}});
 const extra=new THREE.Group();['forcone','rastrello','aspira','zolle','boomerang'].forEach((id,i)=>{let t=VMCACHE[id];if(!t){t=id==='forcone'?pitchforkR():id==='rastrello'?rakeR():id==='aspira'?vacuumR():id==='zolle'?launcherR():boomerangR();if(id==='boomerang')t.rotation.set(-1.2,0,.5);t.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.renderOrder=10}});VMCACHE[id]=t}const g=t.clone();g.position.set(PL.x+i,PL.y+1,PL.z-2);extra.add(g)});
 [itemMesh(1),mandrakeModel(),bombModel(),robotModel(0),planeModel(),chestModel()].forEach((m,i)=>{m.position.set(PL.x-i,PL.y+1,PL.z-3);extra.add(m)});scene.add(extra);
 try{const seen=new Set();scene.traverse(o=>{if(!o.isMesh)return;(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(!m)return;for(const k of['map','normalMap','roughnessMap','metalnessMap','aoMap','alphaMap','emissiveMap']){const t=m[k];if(t&&t.isTexture&&!seen.has(t)){seen.add(t);renderer.initTexture(t)}}})});
  renderer.compile(scene,camera);const sc=sun.shadow.camera,old=[sc.left,sc.right,sc.top,sc.bottom,sc.far];const cx=WW*U/2,cz=WH*U/2;
  sun.target.position.set(cx,0,cz);sun.position.set(cx,0,cz).add(SC.sunDir.clone().multiplyScalar(80));sc.left=sc.bottom=-90;sc.right=sc.top=90;sc.far=200;sc.updateProjectionMatrix();sun.shadow.needsUpdate=true;
  // anche le ombre: ogni pianta e ogni roccia fa ombra almeno una volta, così i loro materiali d'ombra sono pronti
  scene.traverse(o=>{if(o.isMesh&&o.userData.cs0==null){o.userData.cs0=o.castShadow;o.castShadow=true}});
  SC.composer.render();
  scene.traverse(o=>{if(o.isMesh&&o.userData.cs0!=null){o.castShadow=o.userData.cs0;delete o.userData.cs0}});
  [sc.left,sc.right,sc.top,sc.bottom,sc.far]=old;sc.updateProjectionMatrix()}catch(e){console.warn('warmUp',e)}
 scene.remove(extra);hidden.forEach(o=>o.visible=false)}
/* oggetti (carretti, forzieri, statuine, bersagli, cancelli, torce…): lontani non si disegnano, l'ombra solo vicino */
var OBJS;function initObjLOD(){const b=new THREE.Box3(),c=new THREE.Vector3();OBJS=scene.children.filter(o=>o.isGroup).map(o=>{b.setFromObject(o);b.getCenter(c);const ms=[];o.traverse(m=>{if(m.isMesh)ms.push(m)});const ud=o.userData;const far=ud.planks||ud.water||ud.lid?120:ud.disc||ud.rune?80:55;return{o,x:c.x,z:c.z,ms,sh:ms.map(m=>m.castShadow),v:1,s:1,far}})}
function objLOD(px,pz){if(!OBJS)return;for(const e of OBJS){const d=Math.hypot(e.x-px,e.z-pz);const v=d<e.far?1:0,s=d<40?1:0;if(v!==e.v){e.v=v;for(const m of e.ms)m.layers.set(v?0:1)}if(s!==e.s){e.s=s;e.ms.forEach((m,i)=>m.castShadow=s&&e.sh[i])}}}
function start(){gs=RAC.gs;refreshST();TIME=0;
 initPlants();initWorldState();MAPC=null;
 const p=gs.pos;if(p&&isFinite(p.x)&&canStand(p.x,p.z,groundAt(p.x,p.z))){placePlayer(p.x,p.z,p.yaw)}else placePlayer(W.start.x*U,W.start.y*U,-Math.PI/2);PL.cy=null;
 ZONE=-1;updatePlayer(0);robZone=-1;setRobZone(ZONE>0&&RAC.zoneOpen(gs,ZONE)?ZONE:1);syncRobots();
 warmUp();plantLOD(PL.x,PL.z);buildVM();hudTools();hudUps();RAC.startSession();initAudio();startMusic();
 // guadagno mentre eri via: metà di quello che facevano i robot, al massimo 8 ore
 // niente guadagno mentre sei via: le rape non ricrescono
 checkTrophies(true);RUN=true;
 if(gs.nuovaMappa){delete gs.nuovaMappa;setTimeout(()=>big('MAPPA NUOVA!','12 zone e quasi 70.000 rape · i tuoi trofei sono salvi'),900);RAC.save()}document.body.classList.add('v-game');
 if(!gs.cnt.pulled)setTimeout(()=>toast(TOUCH?'Muoviti con la levetta, guarda trascinando a destra. Tieni premuto ✊ guardando una rapa per strapparla.':'Clicca per giocare. WASD per muoverti, mouse per guardare. Tieni premuto il tasto sinistro (o E) guardando una rapa per strapparla.','info'),600);
 if(TOUCH)setPaused(false);else{const h=document.querySelector('#pause h2');if(h)h.textContent='RAPILIARDI';const b=$('pResume');if(b)b.textContent='▶ Clicca per giocare';FIRSTP=true;setPaused(true)}
 lastTs=performance.now();requestAnimationFrame(loop)}
function stopGame(){if(!RUN)return;RUN=false;gs.pos={x:PL.x,z:PL.z,yaw:PL.yaw};gs.harv=harvPack();RAC.closeSession();RAC.save();RAC.syncSave(true);stopMusic();sfx.vacuum(false);if(document.pointerLockElement)document.exitPointerLock();document.body.classList.remove('v-game')}
/* risoluzione che si adatta: se il computer fa fatica si scende, se va veloce si risale */
const DYN={acc:0,n:0,t:0,pr:null};
function dynRes(ms){if(document.hidden||PAUSED)return;if(DYN.pr==null)DYN.pr=renderer.getPixelRatio();DYN.acc+=ms;DYN.n++;DYN.t+=ms;if(DYN.t<1500)return;const avg=DYN.acc/DYN.n;DYN.acc=DYN.n=DYN.t=0;
 let p=DYN.pr;const max=Math.min(devicePixelRatio,SC.Q.pr);if(avg>22&&p>.5)p=Math.max(.5,p-(avg>40?.25:.12));else if(avg<13&&p<max)p=Math.min(max,p+.08);if(Math.abs(p-DYN.pr)>.01){DYN.pr=p;renderer.setPixelRatio(p);SC.composer.setPixelRatio(p);resize()}}
function loop(ts){if(!RUN||window.__noloop)return;requestAnimationFrame(loop);const rawMs=ts-lastTs;let dt=Math.max(0,Math.min(.05,rawMs/1000||0));lastTs=ts;frameN++;if(rawMs>0&&rawMs<500)dynRes(rawMs);
 const live=!PAUSED&&!UI.open&&!FIN.on;
 if(live){TIME+=dt;gs.play+=dt;updatePlayer(dt);updateAim();updateTools(dt);updateProjectiles(dt);updateRobots(dt,TIME);updateWorld(dt,TIME);updatePlane(dt);updateTgt(dt);animMandVM(TIME);
  if(shake>0){camera.position.x+=(Math.random()-.5)*shake;camera.position.y+=(Math.random()-.5)*shake;shake=Math.max(0,shake-dt*.8)}}
 else if(PAUSED&&!FIN.on&&frameN%3)return; // in pausa si disegna meno spesso
 updateRegrow();animSpecials(TIME);updateFX(live?dt:0);updateFinale(dt);
 if(SC.wtime)SC.wtime.value+=dt;
 flushPlants();
 lodT-=dt;if(lodT<=0){lodT=.4;plantLOD(camera.position.x,camera.position.z);updateGrass(camera.position.x,camera.position.z,14)}
 sunFollow();updateTorches(TIME);updateVM(dt,TIME);
 if(!FIN.on)updateHUD(dt);
 SC.composer.render();
 saveT+=dt;if(saveT>5){saveT=0;gs.pos={x:PL.x,z:PL.z,yaw:PL.yaw};gs.harv=harvPack();RAC.save()}
 syncT+=dt;if(syncT>20){syncT=0;RAC.syncSave(false)}
 trT+=dt;if(trT>1){trT=0;checkTrophies()}}
addEventListener('pagehide',()=>{if(RUN){gs.pos={x:PL.x,z:PL.z,yaw:PL.yaw};gs.harv=harvPack();RAC.closeSession();RAC.save();RAC.syncSave(true)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&RUN&&!FIN.on){INP.fire=false;if(!UI.open)setPaused(true);gs.pos={x:PL.x,z:PL.z,yaw:PL.yaw};gs.harv=harvPack();RAC.save()}});
/* pulsanti della pausa e dei pannelli */
function bindPanels(){
 $('pResume').onclick=()=>{if(TOUCH)setPaused(false);else lockMouse()};
 $('pShop').onclick=()=>openShop();$('pMap').onclick=()=>toggleMap();
 $('pTro').onclick=()=>{openPanel('tro');renderTrophies()};
 $('pSet').onclick=()=>{openPanel('set');renderSet()};
 $('pHome').onclick=()=>{if(window.RAPI_HOME)window.RAPI_HOME()};
 document.querySelectorAll('.panel3 .close').forEach(b=>b.onclick=()=>closePanels());
 document.querySelectorAll('#p-shop .tab').forEach(t=>t.onclick=()=>{SHOPTAB=t.dataset.t;renderShop()});
 renderer.domElement.addEventListener('click',()=>{if(RUN&&!TOUCH&&!LOCKED&&!UI.open&&!FIN.on)lockMouse()})}
function renderSet(){const s=gs.set;$('setBody').innerHTML=`
 <label>Volume della musica<input type="range" id="sMus" min="0" max="100" value="${s.mus}"></label>
 <label>Volume degli effetti<input type="range" id="sSfx" min="0" max="100" value="${s.sfx}"></label>
 <label>Sensibilità del mouse / del dito<input type="range" id="sSens" min="5" max="100" value="${s.sens}"></label>
 <label class="chk"><input type="checkbox" id="sInv" ${s.inv?'checked':''}> Inverti su e giù</label>
 <label>Grafica <select id="sQual"><option value="0" ${s.qual==0?'selected':''}>Alta (computer potente)</option><option value="1" ${s.qual==1?'selected':''}>Media</option><option value="2" ${s.qual==2?'selected':''}>Leggera (telefono)</option><option value="3" ${s.qual==3?'selected':''}>Ultra (ombre morbide e occlusione)</option></select></label>
 <p class="small">Se il gioco va a scatti, la risoluzione si abbassa da sola finché non torna fluido.</p>
 <p class="small">La grafica cambia quando riapri il gioco.</p>
 <p class="small">♪ Musica: canzoni lo-fi di HoliznaCC0 (pubblico dominio, CC0). Tasto N: canzone dopo.</p>
 <div class="keys"><b>Comandi al computer</b><br>WASD / frecce: cammina · Shift: corri · Spazio: salta · mouse: guarda<br>Tasto sinistro o E (tieni premuto): strappa e usa l'attrezzo · 1–6 o rotellina: cambia attrezzo<br>E o tasto destro: apri, bevi, ripara · Q: biplano · F: richiamo dei robot · B: potenziamenti · M: mappa · Esc: pausa</div>`;
 $('sMus').oninput=e=>{s.mus=+e.target.value;applyVol();RAC.save()};$('sSfx').oninput=e=>{s.sfx=+e.target.value;applyVol();RAC.save()};$('sSens').oninput=e=>{s.sens=+e.target.value;RAC.save()};
 $('sInv').onchange=e=>{s.inv=e.target.checked;RAC.save()};$('sQual').onchange=e=>{s.qual=+e.target.value;s.qset=true;RAC.save()}}
bindPanels();
/* per le prove: fa avanzare il gioco di s secondi senza disegnare */
function simRun(s,step){step=step||1/30;for(let t=0;t<s;t+=step){TIME+=step;gs.play+=step;updatePlayer(step);updateAim();updateTools(step);updateProjectiles(step);updateRobots(step,TIME);updateWorld(step,TIME);updatePlane(step);updateTgt(step);updateRegrow();updateFX(step);updateFinale(step)}flushPlants()}
window.RAG={fol:()=>foliageTex(),start,simRun,frames:()=>frameN,stop:stopGame,get gs(){return gs},W,PS,PL,ST:()=>ST,harvest,hit,SEC,ROB,openGate,startFinale,startSecret,checkPlat,setPaused,refreshST,
 step(dt){TIME+=dt;updateRegrow();updateRobots(dt,TIME);updateWorld(dt,TIME)},render(){plantLOD(camera.position.x,camera.position.z);updateGrass(camera.position.x,camera.position.z,14);sunFollow();updateVM(0,TIME);updateHUD(0);SC.composer.render()},freeze(){window.__noloop=true},unfreeze(){window.__noloop=false;lastTs=performance.now();requestAnimationFrame(loop)},teleport(x,z,yaw,pitch){placePlayer(x,z,yaw);PL.cy=null;if(pitch!=null)PL.pitch=pitch;updatePlayer(0)},
 aim(){updateAim();return AIM},INP,KEY,selectToolId,buyUp,buyTool,camera,scene,renderer,sectionDone,MAND,interact,nearInter,AIMo:AIM,updateTools,updatePlayer,TIME:()=>TIME,setTime:v=>{TIME=v},trySpawnMandrake,callPlane,callRobots,updateHUD,openShop,closePanels};
