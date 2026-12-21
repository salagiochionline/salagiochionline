/* ===================== ATTREZZI ===================== */
const AIM={k:-1,p:new THREE.Vector3(),ok:false,tension:0};
let VM=null,VMG=null,vmKick=0,vmSwing=0,toolCd=0;
const ownedTools=()=>RAC.TOOLS.filter(t=>t.id==='mani'||(gs.tools[t.id]||0)>0).map(t=>t.id);
const toolLv=id=>id==='mani'?1:(gs.tools[id]||0);
const toolDef=id=>RAC.TOOLS.find(t=>t.id===id);
const powNow=()=>ST.P*(BUFF.pull>TIME?2:1);
function selectTool(i){const t=RAC.TOOLS[i];if(!t)return;if(t.id!=='mani'&&!(gs.tools[t.id]>0)){toast('Non hai ancora '+t.n.toLowerCase()+': lo trovi nei Potenziamenti (B).','info');return}selectToolId(t.id)}
function selectToolId(id){if(gs.tool===id&&VM)return;gs.tool=id;buildVM();sfx.swap();hudTools()}
const VMPOSE={forcone:{p:[.26,-.44,-.1],r:[.42,.32,.3],s:1},rastrello:{p:[.26,-.44,-.1],r:[.42,.32,.3],s:1},aspira:{p:[.3,-.3,-.6],r:[0,.7,0],s:.85},zolle:{p:[.3,-.25,-.55],r:[0,.9,0],s:.85},boomerang:{p:[.2,-.2,-.42],r:[0,0,0],s:1}};
const VMCACHE={};
function buildVM(){if(VM)camera.remove(VM);VM=new THREE.Group();VMG=null;const id=gs.tool;
 if(id!=='mani'){let t=VMCACHE[id];if(!t){t=id==='forcone'?pitchforkR():id==='rastrello'?rakeR():id==='aspira'?vacuumR():id==='zolle'?launcherR():boomerangR();
   if(id==='boomerang')t.rotation.set(-1.2,0,.5);t.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.renderOrder=10}});VMCACHE[id]=t}
  const P=VMPOSE[id];VMG=new THREE.Group();VMG.add(t);VMG.position.set(...P.p);VMG.rotation.set(...P.r);VMG.scale.setScalar(P.s);VMG.userData.base=P;VM.add(VMG);
  if(id==='aspira'){VMG.userData.suck=suctionFX();VM.add(VMG.userData.suck)}}
 camera.add(VM)}
function suctionFX(){const g=new THREE.Group();const pm=new THREE.MeshBasicMaterial({color:'#eafcff',transparent:true,opacity:.55,depthWrite:false});const sg=new THREE.SphereGeometry(.012,5,4);
 for(let i=0;i<46;i++){const s=new THREE.Mesh(sg,pm);s.userData.u=Math.random();s.userData.a=Math.random()*6.28;s.userData.r=Math.random();g.add(s)}g.visible=false;g.position.set(.12,-.22,-.95);return g}

/* --- dove guardi: la rapa mirata e il punto a terra --- */
const _v=new THREE.Vector3(),_d=new THREE.Vector3(),_pp=new THREE.Vector3();
function updateAim(){camera.getWorldDirection(_d);const o=camera.position;AIM.k=-1;AIM.ok=false;const reach=ST.reach+(BUFF.mag>TIME?2.5:0);
 let best=-1,bd=1e9;
 for(let t=.3;t<=reach+.6;t+=.06){_v.copy(o).addScaledVector(_d,t);const k=tileOf(_v.x,_v.z);if(k<0)break;const g=floorH(k);
  if(BLOCK[W.T[k]]&&_v.y<g+1.2)break;
  // rape vicine al raggio
  if(_v.y<g+.55){const tx=k%WW,ty=(k-tx)/WW;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const kk=k+dy*WW+dx;if(!PS.ripe[kk]&&PS.spec[kk]!==2)continue;if(!PS.ripe[kk])continue;plantPos(kk,_pp);const dd=(_pp.x-_v.x)**2+(_pp.z-_v.z)**2+((_pp.y+.12)-_v.y)**2*.5;
    if(dd<.09&&dd<bd&&Math.hypot(_pp.x-o.x,_pp.z-o.z)<=reach+.3){bd=dd;best=kk}}}
  if(_v.y<=g){AIM.p.copy(_v);AIM.p.y=g;AIM.ok=true;break}
  if(best>=0&&t>1.2)break}
 if(!AIM.ok){AIM.p.copy(o).addScaledVector(_d,Math.min(reach,3));AIM.p.y=groundAt(AIM.p.x,AIM.p.z)}
 AIM.k=best}

/* --- usare l'attrezzo --- */
let pullK=-1;
const BOOM={on:false,t:0,T:1.5,p0:new THREE.Vector3(),f:new THREE.Vector3(),r:new THREE.Vector3(),mesh:null,hitSet:null,dist:13};
const CLODS=[];
function updateTools(dt){toolCd-=dt;const id=gs.tool,t=toolDef(id),lv=toolLv(id),pw=powNow()*t.p*RAC.toolLvMul(lv),area=t.area*RAC.toolLvArea(lv);
 AIM.tension=0;
 // strappo a mano (anche la mandragola e la rapa nella roccia)
 if(id==='mani'||((AIM.k>=0&&PS.spec[AIM.k]===2))){const k=AIM.k;
  if(INP.fire&&k>=0){if(pullK!==k){pullK=k}const rate=powNow()*2.6*(id==='mani'?1:Math.max(1,t.p*RAC.toolLvMul(lv)*.6));
   const done=hit(k,rate*dt,'p');if(!done){AIM.tension=PS.dmg[k]/hpOf(k);pullAnim(k,AIM.tension);sfx.tug(AIM.tension)}else{pullK=-1;vmKick=1}}
  else{if(pullK>=0&&PS.ripe[pullK]){showPlant(pullK)}pullK=-1;if(k>=0)AIM.tension=PS.dmg[k]/hpOf(k)}
  if(id==='mani')return}
 if(id==='forcone'||id==='rastrello'){if(INP.fire&&toolCd<=0){toolCd=t.cd;vmSwing=1;sfx.whoosh();
   let n=0;if(id==='forcone'){const c=AIM.ok?AIM.p:AIM.p;n=plantsInCircle(c.x,c.z,area,k=>{hit(k,pw,'p')});dirtFX(c,.35,10);hitTargets(c,area+.2)}
   else{camera.getWorldDirection(_d);_d.y=0;_d.normalize();const a=new THREE.Vector3(PL.x,0,PL.z).addScaledVector(_d,.5),L=1.6+1.4*area,b=a.clone().addScaledVector(_d,L);
    const mid=a.clone().lerp(b,.5);plantsInCircle(mid.x,mid.z,L/2+.6,k=>{plantPos(k,_pp);const t_=clamp((( _pp.x-a.x)*_d.x+(_pp.z-a.z)*_d.z)/L,0,1);const qx=a.x+_d.x*L*t_,qz=a.z+_d.z*L*t_;if(Math.hypot(_pp.x-qx,_pp.z-qz)<=.45*area){hit(k,pw,'p');n++}});
    for(let i=0;i<4;i++){const c=a.clone().lerp(b,i/3);c.y=groundAt(c.x,c.z);dirtFX(c,.25,4)}hitTargets(mid,L/2)}
   if(AIM.k>=0)AIM.tension=PS.ripe[AIM.k]?PS.dmg[AIM.k]/hpOf(AIM.k):1}
  else if(AIM.k>=0)AIM.tension=PS.dmg[AIM.k]/hpOf(AIM.k);return}
 if(id==='aspira'){const on=INP.fire;if(VMG&&VMG.userData.suck)VMG.userData.suck.visible=on;sfx.vacuum(on);
  if(on){camera.getWorldDirection(_d);_d.y=0;_d.normalize();const L=area,cosA=Math.cos(.42);let n=0;
   plantsInCircle(PL.x,PL.z,L,k=>{plantPos(k,_pp);const dx=_pp.x-PL.x,dz=_pp.z-PL.z,dl=Math.hypot(dx,dz)||1;if((dx*_d.x+dz*_d.z)/dl<cosA||n>40)return;n++;hit(k,pw*dt*1.8,'p',Math.random()<.5);if(PS.ripe[k])pullAnim(k,PS.dmg[k]/hpOf(k))});
   vmKick=Math.max(vmKick,.15);if(AIM.k>=0)AIM.tension=PS.ripe[AIM.k]?PS.dmg[AIM.k]/hpOf(AIM.k):1}return}
 if(id==='zolle'){if(INP.fire&&toolCd<=0){toolCd=t.cd;vmKick=1;sfx.launch();fireClod(pw,area)}return}
 if(id==='boomerang'){if(INP.fire&&!BOOM.on){throwBoomerang(pw,area)}}}
function updateProjectiles(dt){
 for(let i=CLODS.length-1;i>=0;i--){const c=CLODS[i];c.v.y-=12*dt;c.m.position.addScaledVector(c.v,dt);c.m.rotation.x+=dt*8;c.life-=dt;const p=c.m.position;
  let boom_=c.life<=0||p.y<=groundAt(p.x,p.z)+.05;const k=tileOf(p.x,p.z);if(k>=0&&BLOCK[W.T[k]]&&p.y<floorH(k)+1.5)boom_=true;
  if(!boom_)for(let j=0;j<W.targets.length;j++){const tm=SC.targets[j];if(gs.targets[j])continue;const d=tm.userData.disc.getWorldPosition(_pp);if(d.distanceTo(p)<.6){boom_=true;break}}
  if(boom_){p.y=Math.max(p.y,groundAt(p.x,p.z));explode(p,c.area,c.pw,'p');sfx.boom(.5);scene.remove(c.m);CLODS.splice(i,1)}}
 if(BOOM.on){BOOM.t+=dt;const u=BOOM.t/BOOM.T;const m=BOOM.mesh;
  if(u>=1){BOOM.on=false;scene.remove(m);if(VMG)VMG.visible=true;sfx.catch_();return}
  const D=BOOM.dist,side=Math.sin(u*Math.PI*2)*D*.28,fw=Math.sin(u*Math.PI)*D;
  const back=new THREE.Vector3(PL.x,PL.cy+1.1,PL.z);const start=BOOM.p0.clone().lerp(back,u*u);
  m.position.copy(start).addScaledVector(BOOM.f,fw).addScaledVector(BOOM.r,side);const g=groundAt(m.position.x,m.position.z);m.position.y=Math.max(g+.45,start.y-Math.sin(u*Math.PI)*.6);
  m.rotation.y+=dt*22;
  plantsInCircle(m.position.x,m.position.z,BOOM.area,k=>{if(BOOM.hitSet.has(k))return;BOOM.hitSet.add(k);hit(k,BOOM.pw,'p',Math.random()<.6)});
  hitTargets(m.position,BOOM.area+.3);if(Math.random()<.4)sfx.swish()}}
let CLODG=null;
function fireClod(pw,area){if(!CLODG){CLODG={g:new THREE.IcosahedronGeometry(.09,1),m:new THREE.MeshStandardMaterial({map:PT.farm_soil.diff,color:'#9a7a5a',roughness:1,flatShading:true})}}
 const m=new THREE.Mesh(CLODG.g,CLODG.m);camera.getWorldDirection(_d);const p=camera.position.clone().addScaledVector(_d,.7);p.y-=.15;m.position.copy(p);m.castShadow=true;scene.add(m);
 CLODS.push({m,v:_d.clone().multiplyScalar(24).add(new THREE.Vector3(0,2.2,0)),life:2.5,pw,area})}
function throwBoomerang(pw,area){camera.getWorldDirection(_d);const f=_d.clone();f.y=0;f.normalize();BOOM.f.copy(f);BOOM.r.set(-f.z,0,f.x);
 BOOM.p0.set(PL.x,PL.cy+1.1,PL.z);BOOM.on=true;BOOM.t=0;BOOM.pw=pw;BOOM.area=area;BOOM.hitSet=new Set();BOOM.dist=11+area*3;BOOM.T=1.2+BOOM.dist*.035;
 if(!BOOM.mesh){BOOM.mesh=boomerangR();BOOM.mesh.traverse(o=>{if(o.isMesh)o.castShadow=true})}const m=BOOM.mesh;m.rotation.set(-Math.PI/2+.15,0,0);scene.add(m);if(VMG)VMG.visible=false;sfx.throw_()}
/* la rapa che stai tirando si alza e trema */
function pullAnim(k,t){const m4=new THREE.Matrix4();plantMatrix(k,m4);const lift=new THREE.Matrix4().makeTranslation((Math.random()-.5)*.02*t,t*.1,(Math.random()-.5)*.02*t);setPlantMatrix(k,lift.multiply(m4))}
/* movimento dell'attrezzo in mano */
function updateVM(dt,t){if(!VM)return;const P=VMG&&VMG.userData.base;vmKick=Math.max(0,vmKick-dt*5);vmSwing=Math.max(0,vmSwing-dt*3.2);
 const bob=PL.moving?Math.sin(PL.bob)*.012:0,bx=PL.moving?Math.cos(PL.bob*.5)*.01:0;
 if(VMG&&P){VMG.position.set(P.p[0]+bx,P.p[1]+bob-vmKick*.03,P.p[2]+vmKick*.08);const sw=Math.sin(vmSwing*Math.PI);
  VMG.rotation.set(P.r[0]+sw*.55,P.r[1]-sw*.15,P.r[2]);if(gs.tool==='forcone'||gs.tool==='rastrello')VMG.position.z=P.p[2]-sw*.18;
  const s=VMG.userData.suck;if(s&&s.visible){for(const c of s.children){c.userData.u-=dt*1.6;if(c.userData.u<0){c.userData.u+=1;c.userData.a=Math.random()*6.28;c.userData.r=Math.random()}const u=c.userData.u;
   c.position.set(Math.cos(c.userData.a)*u*.9*c.userData.r,Math.sin(c.userData.a)*u*.5*c.userData.r,-u*3.2)}}}
 if(gs.tool==='boomerang'&&VMG&&!BOOM.on)VMG.rotation.z=Math.sin(t*2)*.04}
