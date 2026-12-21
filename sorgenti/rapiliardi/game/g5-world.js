/* ===================== MONDO: cancelli, forzieri, statuine, fontane, pietre, bersagli, biplano ===================== */
const FOUNT_K={spd:['Fontana della corsa','Corri il 60% più veloce per 90 s.'],pull:['Fontana della forza','Strappi il doppio più forte per 90 s.'],oro:['Fontana dell\'oro','Ogni rapa vale il triplo per 90 s.'],mag:['Fontana delle braccia lunghe','Arrivi 2,5 m più lontano per 90 s.']};
const FOUNT_CD=new Array(8).fill(0);
const ROCK={dmg:0,HP:1.2e6};
const GATE_ANIM=[];
function gateKeySection(key){const z=RAC.GATEZ.indexOf(key);if(z<=0)return null;const s=W.secs.find(s=>s.z===z&&s.rw==='key');return s}
function gateCanOpen(gt){if(gt.auto)return true;if(!gs.keys.includes(gt.key))return false;if(gt.grande)return RAC.cnt(gs.stones)>=W.stones.length;return true}
function setGateTiles(gt,open){for(let y=gt.y;y<gt.y+gt.h;y++)for(let x=gt.x;x<gt.x+gt.w;x++)W.T[y*WW+x]=open?TT.PATH:TT.GATE}
function openGate(i,instant){const gt=W.gates[i],m=SC.gates[i];gs.gates[gt.key]=1;setGateTiles(gt,true);
 if(instant){gateOpenPose(m,gt,1)}else{GATE_ANIM.push({i,t:0});sfx.gate();if(!gt.auto){const z=RAC.GATEZ.indexOf(gt.key)+1;big('CANCELLO APERTO!',RAC.ZN[z]+(z===ZONES.length-1?' · il succo di rapa ti aspetta':''));award('z_'+RAC.ZID[z])}}}
function gateOpenPose(m,gt,u){if(gt.grande){m.position.y=-u*3.5}else if(m.userData.planks){m.userData.planks.position.y=-u*1.32}}
function initWorldState(){
 W.gates.forEach((gt,i)=>{if(gt.auto||gs.gates[gt.key])openGate(i,true);else setGateTiles(gt,false)});
 W.chests.forEach((c,i)=>{const m=SC.chests[i];if(gs.chests[i]){m.userData.lid.rotation.x=-1.9;m.userData.opened=true}});
 W.statues.forEach((s,i)=>{SC.statues[i].visible=!gs.statues[i]});
 W.targets.forEach((t,i)=>{if(gs.targets[i])SC.targets[i].userData.disc.rotation.z=1.4});
 W.stones.forEach((s,i)=>stoneLit(i,!!gs.stones[i],true));
 W.carts.forEach((c,i)=>{const m=SC.carts[i];if(c.own){m.visible=true;return}const j=brokenIdx(i);const ok=!!gs.carts[j];m.visible=true;cartLook(m,ok)});
 if(SC.rock)SC.rock.visible=!gs.rock;carryMandrake(gs.mandBag>0);
 for(const m of SC.statues){m.traverse(o=>{if(o.isMesh)o.material=goldMat()})}}
let GOLDM=null;const goldMat=()=>GOLDM||(GOLDM=new THREE.MeshStandardMaterial({color:'#ffcf3a',metalness:.9,roughness:.25,emissive:C3('#4a3000'),emissiveIntensity:.4}));
const brokenIdx=i=>W.carts.slice(0,i).filter(c=>!c.own).length;
function cartLook(m,ok){m.rotation.z=ok?0:.12;m.traverse(o=>{if(o.isMesh&&o.material&&o.material.color){if(!o.userData.c0)o.userData.c0=o.material;o.material=ok?o.userData.c0:(o.userData.dm||(o.userData.dm=(()=>{const x=o.userData.c0.clone();x.color=x.color.clone().multiplyScalar(.45);return x})()))}})}
function stoneLit(i,on,quiet){const m=SC.stones[i];const r=m.userData.rune;r.material=on?(GLOWM||(GLOWM=new THREE.MeshStandardMaterial({color:'#e0a0ff',emissive:C3('#b060ff'),emissiveIntensity:3}))):M.runeOff;
 if(on&&!m.userData.light){const l=new THREE.Mesh(new THREE.SphereGeometry(.28,12,8),new THREE.MeshBasicMaterial({color:'#b070ff',transparent:true,opacity:.3,depthWrite:false,blending:THREE.AdditiveBlending}));l.position.set(0,.85,.16);m.add(l);m.userData.light=l}
 if(!quiet&&on){sfx.soul();big('UN\'ANIMA IN PIÙ!',RAC.cnt(gs.stones)+' pietre accese su '+W.stones.length)}}
let GLOWM=null;
function onZone(z){const zz=z&&ZONES[z];if(zz){if(RAC.zoneOpen(gs,z)){lastPlantZone=z;setRobZone(z)}zoneBanner(zz.n)}
 setLight(z===ZI('grotta')?'cave':'day')}
let LIGHT='day';
function setLight(mode){if(mode===LIGHT)return;LIGHT=mode;if(mode==='cave'){SC.grade.uniforms.warm.value=.55;hemi.intensity=1.1;hemi.color.set('#a8b4d0');scene.environmentIntensity=.42;sun.intensity=.35;scene.fog.color.set('#1a1812');scene.fog.near=8;scene.fog.far=42;scene.backgroundIntensity=.15;torchesOn(true)}
 else{SC.grade.uniforms.warm.value=1;hemi.intensity=.35;hemi.color.set('#dfe8f0');scene.environmentIntensity=.75;sun.intensity=3.2;scene.fog.color.set('#c8d4de');scene.fog.near=45;scene.fog.far=190;scene.backgroundIntensity=1;torchesOn(false)}}
const TORCH=[];let TORCHM=null;
function torchesOn(on){if(!TORCHM){TORCHM=[];const z=ZONES[ZI('grotta')],r=rng(77);for(let i=0;i<110;i++){const x=z.x0+2+Math.floor(r()*(z.x1-z.x0-4)),y=z.y0+2+Math.floor(r()*(z.y1-z.y0-4)),k=y*WW+x;if(W.T[k]!==TT.CAVE)continue;
   const g=new THREE.Group();const p=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1.2,6),M.woodDark);p.position.y=.6;g.add(p);const f=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),new THREE.MeshBasicMaterial({color:'#ffc060'}));f.position.y=1.25;g.add(f);
   g.position.set((x+.5)*U,W.H[k],(y+.5)*U);scene.add(g);TORCHM.push(g)}}
 if(!TORCH.length){for(let i=0;i<6;i++){const l=new THREE.PointLight('#ffb060',0,13,1.4);scene.add(l);TORCH.push(l)}LANT=new THREE.PointLight('#ffd8a0',0,12,1.2);LANT.position.set(.3,.2,-.4);camera.add(LANT)}
 TORCH.on=on;LANT.intensity=on?3.5:0;if(!on)TORCH.forEach(l=>l.intensity=0)}
let LANT=null;
function updateTorches(t){if(!TORCH.on)return;const s=TORCHM.map(g=>[g,(g.position.x-PL.x)**2+(g.position.z-PL.z)**2]).sort((a,b)=>a[1]-b[1]);TORCH.forEach((l,i)=>{const g=s[i]&&s[i][0];if(!g)return;l.position.set(g.position.x,g.position.y+1.3,g.position.z);l.intensity=8+Math.sin(t*13+i*2)*1.2+Math.random()*.6})}

/* --- cosa hai davanti (per il tasto E) --- */
function nearInter(){const fx=-Math.sin(PL.yaw),fz=-Math.cos(PL.yaw);let best=null,bs=1e9;const tst=(x,z,r,o)=>{const dx=x-PL.x,dz=z-PL.z,d=Math.hypot(dx,dz);if(d>r)return;const s=d-(dx*fx+dz*fz)/(d||1)*.6;if(s<bs){bs=s;best=o}};
 W.chests.forEach((c,i)=>{if(!gs.chests[i])tst((c.x+.5)*U,(c.y+.5)*U,1.9,{k:'chest',i,t:'Apri il forziere'})});
 W.fountains.forEach((f,i)=>tst((f.x+1)*U,(f.y+.5)*U,2.2,{k:'fount',i,t:'Bevi: '+FOUNT_K[f.k][0]}));
 W.stones.forEach((s,i)=>{if(!gs.stones[i])tst((s.x+.5)*U,(s.y+.5)*U,1.9,{k:'stone',i,t:gs.mandBag>0?'Offri la mandragola alla pietra':'Pietra spenta: serve una mandragola'})});
 W.carts.forEach((c,i)=>{if(c.own)return;const j=brokenIdx(i);if(!gs.carts[j])tst((c.x+1.5)*U,(c.y+1)*U,2.4,{k:'cart',i,j,t:'Ripara il carretto ('+RAC.fmt(cartPrice(c))+' rape): +2 robot'})});
 if(W.juice)tst((W.juice.x+2.5)*U,(W.juice.y+2)*U,2.8,{k:'juice',t:gs.secRw.fin?'Bevi il succo di rapa':'Il torchio è vuoto: ripulisci il Giardino d\'oro a est'});
 W.gates.forEach((gt,i)=>{if(gs.gates[gt.key]||gt.auto)return;const x=(gt.x+gt.w/2)*U,z=(gt.y+gt.h/2)*U;tst(x,z,2.6,{k:'gate',i,t:gateMsg(gt)})});
 if(W.rock&&!gs.rock)tst((W.rock.x+1)*U,(W.rock.y+.5)*U,2.6,{k:'rock',t:'Tieni premuto per strappare la rapa nella roccia'});
 return best}
function gateMsg(gt){if(gt.grande){const n=RAC.cnt(gs.stones),need=W.stones.length;if(!gs.keys.includes('pietre'))return 'Chiuso: serve la chiave (campo «'+((W.secs.find(s=>s.z===ZONES.length-2&&s.rw==='key')||{}).n||'')+'») e '+need+' pietre accese ('+n+')';return 'Chiuso: accendi tutte le pietre con le mandragole ('+n+'/'+need+')'}
 const s=gateKeySection(gt.key);return 'Chiuso: la chiave è il premio del campo «'+(s?s.n:'?')+'»'}
const cartPrice=c=>Math.round(RAC.ZV[c.z]*2500*Math.pow(1.4,c.z));
function interact(){if(PAUSED&&!TOUCH)return;const o=nearInter();if(!o)return;
 if(o.k==='chest'){const c=W.chests[o.i],m=SC.chests[o.i];gs.chests[o.i]=1;gs.cnt.chests++;const z=c.z||Math.max(1,RAC.zonesOpen(gs)-1);
  const zc=Math.max(z,RAC.zonesOpen(gs)-1);const v=RAC.ZV[zc]*ST.V*(120+80*c.lv)*(1+.5*ST.luck);gs.r+=v;gs.earned+=v;gs.cnt.tot+=v;RAC.sess().earned+=v;
  chestAnim.push({m,t:0});sfx.chest();coinsFX(m.position,18);floatText('+'+RAC.fmt(v)+' rape','gold');toast('Forziere aperto! '+RAC.cnt(gs.chests)+'/'+W.chests.length,'chest');
  if(RAC.cnt(gs.chests)>=W.chests.length)award('forzieri');RAC.save()}
 else if(o.k==='fount'){const f=W.fountains[o.i];if(FOUNT_CD[o.i]>TIME){toast('La fontana si sta riempiendo: torna tra '+Math.ceil(FOUNT_CD[o.i]-TIME)+' s.','info');return}
  FOUNT_CD[o.i]=TIME+240;BUFF[f.k]=TIME+90;gs.founts[o.i]=1;sfx.drink();big(FOUNT_K[f.k][0].toUpperCase(),FOUNT_K[f.k][1]);if(RAC.cnt(gs.founts)>=W.fountains.length)award('fontane')}
 else if(o.k==='stone'){if(!(gs.mandBag>0)){toast('Per accendere la pietra serve una mandragola: ce ne sono 3 nei campi di ogni zona dalla Radura alle Terrazze (puntini viola sulla mappa).','mand');return}
  gs.mandBag--;carryMandrake(gs.mandBag>0);gs.stones[o.i]=1;gs.cnt.mand++;stoneLit(o.i,true);award('mandragola');if(RAC.cnt(gs.stones)>=W.stones.length){award('anime');toast('Tutte le pietre sono accese: il Grande Cancello sente le trenta anime.','mand')}RAC.save()}
 else if(o.k==='cart'){const c=W.carts[o.i],p=cartPrice(c);if(gs.r<p){toast('Ti servono '+RAC.fmt(p)+' rape per riparare il carretto.','info');sfx.no();return}
  gs.r-=p;gs.carts[o.j]=1;cartLook(SC.carts[o.i],true);refreshST();sfx.buy();big('CARRETTO RIPARATO!','+2 robot strappatori');if(RAC.cnt(gs.carts)>=W.carts.filter(c=>!c.own).length)award('carretti');RAC.save()}
 else if(o.k==='juice'){if(!gs.secRw.fin){toast(o.t,'info');return}startFinale()}
 else if(o.k==='gate'){toast(o.t,'info')}}
const chestAnim=[];
function updateWorld(dt,t){
 for(let i=GATE_ANIM.length-1;i>=0;i--){const a=GATE_ANIM[i];a.t+=dt/1.4;gateOpenPose(SC.gates[a.i],W.gates[a.i],Math.min(1,1-Math.pow(1-Math.min(1,a.t),3)));if(a.t>=1)GATE_ANIM.splice(i,1)}
 // apri i cancelli quando arrivi con la chiave
 W.gates.forEach((gt,i)=>{if(gs.gates[gt.key]||gt.auto)return;if(!gateCanOpen(gt))return;const x=(gt.x+gt.w/2)*U,z=(gt.y+gt.h/2)*U;if(Math.hypot(x-PL.x,z-PL.z)<5)openGate(i)});
 for(let i=chestAnim.length-1;i>=0;i--){const a=chestAnim[i];a.t+=dt;a.m.userData.lid.rotation.x=-Math.min(1.9,a.t*4);if(a.t>.6)chestAnim.splice(i,1)}
 // statuine: si prendono passandoci sopra
 W.statues.forEach((s,i)=>{const m=SC.statues[i];if(gs.statues[i])return;m.userData.spin.rotation.y=t*1.5;m.userData.spin.position.y=.4+Math.sin(t*2+i)*.05;
  if(Math.hypot((s.x+.5)*U-PL.x,(s.y+.5)*U-PL.z)<1){gs.statues[i]=1;m.visible=false;refreshST();sfx.statue();sparkFX(m.position,'#ffd23f');big('STATUINA D\'ORO!',RAC.cnt(gs.statues)+'/'+W.statues.length+' · ogni rapa vale il 5% in più');if(RAC.cnt(gs.statues)>=W.statues.length)award('statuine');RAC.save()}});
 for(const f of SC.fount){f.userData.jet.scale.y=.4+Math.sin(t*6)*.08}
 if(SC.juice&&gs.secRw.fin){SC.juice.userData.jet.scale.set(1.6+Math.sin(t*4)*.2,.6+Math.sin(t*6)*.2,1.6)}
 // la rapa nella roccia
 if(W.rock&&!gs.rock){const x=(W.rock.x+1)*U,z=(W.rock.y+.5)*U,d=Math.hypot(x-PL.x,z-PL.z);
  if(d<2.6&&FIRE()){const lv=toolLv(gs.tool),tp=toolDef(gs.tool).p*RAC.toolLvMul(lv);ROCK.dmg+=powNow()*tp*2.6*dt;sfx.tug(ROCK.dmg/ROCK.HP);SC.rock.children[1].position.y=SC.rock.children[2].position.y=.95+ROCK.dmg/ROCK.HP*.3+(Math.random()-.5)*.02}
  ROCK.dmg=Math.max(0,ROCK.dmg-ROCK.HP*.08*dt);if(d<2.6)AIM.rock=ROCK.dmg/ROCK.HP;else AIM.rock=-1;if(ROCK.dmg>=ROCK.HP){gs.rock=true;SC.rock.visible=false;startSecret()}}
 // mandragola che urla
 if(Math.random()<dt*.35){let bd=1e9;for(const[k]of SPECM){if(PS.spec[k]!==2)continue;const v=plantPos(k,_pp);bd=Math.min(bd,Math.hypot(v.x-PL.x,v.z-PL.z))}if(bd<30)sfx.scream(Math.max(.05,1-bd/30))}
 if(gs.mandBag>0&&Math.random()<dt*.12)sfx.scream(.25)}
/* bersagli colpiti */
function hitTargets(p,r){W.targets.forEach((tg,j)=>{if(gs.targets[j])return;const d=SC.targets[j].userData.disc.getWorldPosition(_pp);if(d.distanceTo(p)<=r+.35){gs.targets[j]=1;tgtAnim.push({m:SC.targets[j],t:0});
  const v=RAC.ZV[Math.max(1,RAC.zonesOpen(gs)-1)]*ST.V*400*(1+.5*ST.luck);gs.r+=v;gs.earned+=v;gs.cnt.tot+=v;sfx.ding();floatText('Bersaglio! +'+RAC.fmt(v),'gold');toast('Bersaglio colpito! '+RAC.cnt(gs.targets)+'/'+W.targets.length,'target');if(RAC.cnt(gs.targets)>=W.targets.length)award('bersagli')}})}
const tgtAnim=[];
function updateTgt(dt){for(let i=tgtAnim.length-1;i>=0;i--){const a=tgtAnim[i];a.t+=dt;a.m.userData.disc.rotation.z=Math.min(1.4,a.t*5);if(a.t>.4)tgtAnim.splice(i,1)}}

/* --- la mandragola in mano --- */
let MANDVM=null;
function carryMandrake(on){if(MANDVM){camera.remove(MANDVM);MANDVM=null}if(!on)return;MANDVM=mandrakeModel();MANDVM.scale.setScalar(.9);MANDVM.position.set(-.28,-.32,-.55);MANDVM.rotation.set(.2,.5,.25);MANDVM.traverse(o=>{if(o.isMesh){o.castShadow=false;o.renderOrder=10}});camera.add(MANDVM)}
function animMandVM(t){if(!MANDVM)return;MANDVM.rotation.z=.25+Math.sin(t*9)*.15;const L=MANDVM.userData.limbs;if(L)L.forEach((l,i)=>l.rotation.x=Math.sin(t*14+i*1.7)*.9)}

/* --- biplano --- */
const PLANE={on:false,t:0,m:null,p0:new THREE.Vector3(),f:new THREE.Vector3(),cd:0,drop:0,bombs:[]};
function planeModel(){const g=new THREE.Group();const red=paintMat('#d8402e'),cream=paintMat('#f2e6c8'),dark=new THREE.MeshStandardMaterial({color:'#2a2a2a',roughness:.5});
 const fus=new THREE.Mesh(new THREE.CylinderGeometry(.35,.18,3.2,14),red);fus.rotation.x=Math.PI/2;g.add(fus);
 for(const y of[-.25,.55]){const w=new THREE.Mesh(new RoundedBoxGeometry(5.2,.08,.9,2,.03),cream);w.position.set(0,y,-.3);g.add(w)}
 for(const x of[-1.8,1.8])for(const z of[-.6,0]){const s=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.8,5),dark);s.position.set(x,.15,z-.1);g.add(s)}
 const tail=new THREE.Mesh(new RoundedBoxGeometry(1.6,.06,.5,2,.02),cream);tail.position.set(0,.1,1.5);g.add(tail);const fin=new THREE.Mesh(new RoundedBoxGeometry(.06,.6,.5,2,.02),red);fin.position.set(0,.4,1.5);g.add(fin);
 const prop=new THREE.Mesh(new THREE.BoxGeometry(1.4,.12,.03),dark);prop.position.z=-1.65;g.add(prop);g.userData.prop=prop;
 const nose=new THREE.Mesh(new THREE.SphereGeometry(.2,12,8),dark);nose.position.z=-1.6;g.add(nose);
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function callPlane(){if(!ST.plane){toast('Il biplano si compra nei Potenziamenti (B).','info');return}if(PLANE.cd>TIME){toast('Il biplano torna tra '+Math.ceil(PLANE.cd-TIME)+' s.','info');return}if(PLANE.on)return;
 if(!PLANE.m){PLANE.m=planeModel();}scene.add(PLANE.m);const f=new THREE.Vector3(-Math.sin(PL.yaw),0,-Math.cos(PL.yaw));PLANE.f.copy(f);PLANE.p0.set(PL.x,0,PL.z).addScaledVector(f,-30);PLANE.on=true;PLANE.t=0;PLANE.drop=0;PLANE.cd=TIME+ST.planeCd;gs.cnt.plane++;award('biplano');sfx.plane()}
function updatePlane(dt){if(PLANE.on){PLANE.t+=dt;const d=PLANE.t*22,p=PLANE.p0.clone().addScaledVector(PLANE.f,d);const m=PLANE.m;m.position.set(p.x,Math.max(groundAt(p.x,p.z),PL.y)+11,p.z);m.lookAt(m.position.clone().sub(PLANE.f));m.rotation.z=Math.sin(PLANE.t*2)*.08;m.userData.prop.rotation.z+=dt*60;
  // bombe dal metro 24 al metro 58 (cioè da 6 m dietro di te a 28 m davanti)
  const n=8+ST.plane*2;while(PLANE.drop<n&&d>=24+PLANE.drop*(34/n)){PLANE.drop++;const b=new THREE.Mesh(new THREE.SphereGeometry(.14,10,8),new THREE.MeshStandardMaterial({color:'#333',metalness:.5,roughness:.4}));b.position.copy(m.position);b.position.y-=.5;scene.add(b);PLANE.bombs.push({m:b,v:PLANE.f.clone().multiplyScalar(14)})}
  if(PLANE.t>4.5){PLANE.on=false;scene.remove(m)}}
 for(let i=PLANE.bombs.length-1;i>=0;i--){const b=PLANE.bombs[i];b.v.y-=12*dt;b.v.x*=.98;b.v.z*=.98;b.m.position.addScaledVector(b.v,dt);const g=groundAt(b.m.position.x,b.m.position.z);
  if(b.m.position.y<=g){b.m.position.y=g;explode(b.m.position,2.6*(1+.15*ST.plane),ST.P*60,'b');sfx.boom(near(b.m.position.x,b.m.position.z,30)?1:.4);scene.remove(b.m);PLANE.bombs.splice(i,1)}}}
