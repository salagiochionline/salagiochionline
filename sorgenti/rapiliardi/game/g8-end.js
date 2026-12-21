/* ===================== FINALI ===================== */
const FIN={on:false,t:0,kind:'',me:null,cam0:null,skip:0,lines:[]};
function rapaMe(){const g=itemMesh(1);g.children[1].scale.setScalar(1);const em=new THREE.MeshStandardMaterial({color:'#fff',roughness:.3}),pm=new THREE.MeshStandardMaterial({color:'#111',roughness:.2});
 for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.018,12,10),em);e.position.set(s*.028,-.03,.07);g.add(e);const p=new THREE.Mesh(new THREE.SphereGeometry(.009,10,8),pm);p.position.set(s*.028,-.03,.086);g.add(p)}
 const m=new THREE.Mesh(new THREE.TorusGeometry(.016,.004,6,12,Math.PI),pm);m.rotation.z=Math.PI;m.position.set(0,-.058,.078);g.add(m);g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function finOverlay(html){const el=$('fin');el.innerHTML=html;el.classList.add('on')}
function finLine(t,cls){const el=$('finTxt');if(!el)return;el.innerHTML=`<p class="${cls||''}">${t}</p>`;el.classList.remove('show');void el.offsetWidth;el.classList.add('show')}
function startFinale(){if(FIN.on)return;FIN.on=true;FIN.kind='fine';FIN.t=0;FIN.skip=0;INP.fire=false;sfx.vacuum(false);if(document.pointerLockElement)document.exitPointerLock();
 {const jx=(W.juice.x+2.5)*U,jz=(W.juice.y+2)*U;let dx=PL.x-jx,dz=PL.z-jz;const dl=Math.hypot(dx,dz)||1;dx/=dl;dz/=dl;const cx=jx+dx*4.2,cz=jz+dz*4.2;FIN.back={x:PL.x,z:PL.z,yaw:PL.yaw,pitch:PL.pitch};FIN.cam0={x:cx,z:cz,y:groundAt(cx,cz),yaw:Math.atan2(dx,dz),pitch:-.12}}FIN.me=rapaMe();FIN.me.scale.setScalar(.01);FIN.me.position.set(FIN.cam0.x,groundAt(FIN.cam0.x,FIN.cam0.z)+.35,FIN.cam0.z);FIN.me.rotation.y=FIN.cam0.yaw+Math.PI;scene.add(FIN.me);
 if(VM)VM.visible=false;$('hud').classList.add('hide');
 finOverlay(`<div class="finTxt" id="finTxt"></div><div class="finSkip">Tocca due volte (o premi Spazio) per saltare</div>`);sfx.drink();stopMusic();
 FIN.lines=[[.5,'Bevi il succo di rapa del Grande Cancello...'],[4,'È dolcissimo. Ti senti... radicato.'],[8.5,'Le gambe diventano radici. Le braccia, foglie.'],[13,'SEI DIVENTATO UNA RAPA.','big'],[17.5,'Ma una rapa da mille miliardi.']];FIN.li=0;
 gs.fin.fine=(gs.fin.fine||0)+1;gs.juice=true;award('fine');RAC.save();RAC.syncSave(true)}
function startSecret(){FIN.back=null;FIN.on=true;FIN.kind='roccia';FIN.t=0;FIN.skip=0;INP.fire=false;if(document.pointerLockElement)document.exitPointerLock();
 FIN.cam0={x:PL.x,z:PL.z,y:PL.cy,yaw:PL.yaw,pitch:PL.pitch};const g=itemMesh(1);g.traverse(o=>{if(o.isMesh)o.material=goldMat()});g.scale.setScalar(4);g.position.set((W.rock.x+1)*U,.9,(W.rock.y+.5)*U);scene.add(g);FIN.me=g;
 const l=new THREE.PointLight('#ffd060',30,14,1.4);l.position.copy(g.position);l.position.y+=1;scene.add(l);FIN.light=l;boomFX(g.position,2);sfx.fanfare();
 if(VM)VM.visible=false;$('hud').classList.add('hide');finOverlay(`<div class="finTxt" id="finTxt"></div><div class="finSkip">Tocca due volte (o premi Spazio) per saltare</div>`);
 FIN.lines=[[.3,'LA RAPA NELLA ROCCIA','big'],[3.5,'Nessuno ci era mai riuscito. Tu sì.'],[7,'Premio: i GUANTI D\'ORO','big'],[10,'Da adesso strappi 5 volte più forte.']];FIN.li=0;
 gs.oro=true;refreshST();award('roccia');RAC.save();RAC.syncSave(true)}
function updateFinale(dt){if(!FIN.on)return;FIN.t+=dt;const t=FIN.t;
 while(FIN.li<FIN.lines.length&&t>=FIN.lines[FIN.li][0]){finLine(FIN.lines[FIN.li][1],FIN.lines[FIN.li][2]);FIN.li++}
 const c=FIN.cam0;
 if(FIN.kind==='fine'){// la telecamera scende fino all'altezza di una rapa, poi si gira e ti guarda
  const u1=clamp(t/9,0,1),e1=u1*u1*(3-2*u1);const me=FIN.me;
  if(t<11){camera.position.set(c.x,lerp(c.y+1.6,groundAt(c.x,c.z)+.3,e1),c.z);camera.rotation.set(lerp(c.pitch,-.05,e1),c.yaw+Math.sin(t*.7)*.08*e1,Math.sin(t*1.3)*.05*e1);camera.fov=lerp(72,95,e1);camera.updateProjectionMatrix();SC.grade.uniforms.warm.value=1+e1*.6}
  else{const u=clamp((t-11)/7,0,1),e=u*u*(3-2*u);me.scale.setScalar(lerp(.01,6.5,Math.min(1,(t-11)/1.5)));me.rotation.y=c.yaw+Math.PI+Math.sin(t*2)*.15;
   const r=lerp(1.6,4.2,e),a=c.yaw+lerp(0,1.1,e);camera.position.set(c.x-Math.sin(a)*r,groundAt(c.x,c.z)+lerp(.4,2.1,e),c.z-Math.cos(a)*r);camera.lookAt(c.x,groundAt(c.x,c.z)+.5,c.z);camera.fov=lerp(95,60,e);camera.updateProjectionMatrix()}
  if(t>21&&!FIN.end){FIN.end=true;finEnd()}}
 else{const g=FIN.me;g.position.y=.9+Math.min(3,t*.6);g.rotation.y=t*1.6;FIN.light.intensity=30+Math.sin(t*6)*8;camera.position.set(c.x,c.y+1.6,c.z);camera.lookAt(g.position);if(t>13&&!FIN.end){FIN.end=true;finEnd()}}}
function finEnd(){const g=gs;const stats=[['Rape guadagnate',RAC.fmt(g.earned)],['Rape strappate',RAC.fmt(g.cnt.pulled)],['Raccolte dai robot',RAC.fmt(g.cnt.robo)],['Tempo di gioco',RAC.fmtTime(g.play)],['Trofei',RAC.trophyCount(g)+'/'+RAC.TROFEI.length],['Stagione',String(g.season||1)]];
 const isFine=FIN.kind==='fine';
 $('fin').innerHTML=`<div class="finBox wood"><h2 class="gold">${isFine?'HAI FINITO RAPILIARDI!':'GUANTI D\'ORO!'}</h2><p class="ol">${isFine?'Sei diventato una rapa. Una rapa leggendaria.':'Ogni attrezzo ora strappa 5 volte più forte.'}</p>
  <div class="finStats">${stats.map(s=>`<div><b class="gold">${esc(s[1])}</b><span>${esc(s[0])}</span></div>`).join('')}</div>
  ${isFine?`<p class="ol small">Puoi continuare questa partita (per i trofei e il platino) oppure iniziare una nuova stagione: si riparte dal Cortile, ma ogni rapa vale il triplo e strappi il triplo più forte. Trofei e statistiche restano.</p>`:''}
  <div class="finBtns"><button class="b3" id="fCont">▶ Continua a giocare</button>${isFine?`<button class="b3 alt" id="fSeason">🌱 Nuova stagione</button>`:''}<button class="b3 alt" id="fHome">🏠 Home del gioco</button></div></div>`;
 $('fCont').onclick=()=>endFinale();const s=$('fSeason');if(s)s.onclick=()=>{const fai=()=>{endFinale(true);RAC.newSeason();location.href=location.pathname+'?gioca=1'};if(window.Tavolata&&Tavolata.conferma)Tavolata.conferma('Iniziare la nuova stagione?','Si riparte dal Cortile con le mani: potenziamenti, attrezzi e zone si azzerano, ma ogni rapa vale il triplo e strappi il triplo più forte. Trofei e statistiche restano.','Nuova stagione',fai);else if(confirm('Iniziare la nuova stagione?'))fai()};
 $('fHome').onclick=()=>{endFinale(true);if(window.RAPI_HOME)window.RAPI_HOME()}}
function endFinale(noResume){FIN.on=false;FIN.end=false;if(FIN.me)scene.remove(FIN.me);if(FIN.light){scene.remove(FIN.light);FIN.light=null}FIN.me=null;$('fin').classList.remove('on');$('fin').innerHTML='';$('hud').classList.remove('hide');if(VM)VM.visible=true;
 camera.fov=72;camera.updateProjectionMatrix();SC.grade.uniforms.warm.value=LIGHT==='cave'?.25:1;const bk=FIN.back||FIN.cam0;placePlayer(bk.x,bk.z,bk.yaw);PL.pitch=bk.pitch;PL.cy=null;startMusic();setTimeout(checkPlat,800);if(!noResume){if(TOUCH)setPaused(false);else{setPaused(true)}}}
function skipFinale(){if(!FIN.on||FIN.end)return;FIN.t=FIN.kind==='fine'?20.9:12.9;FIN.li=FIN.lines.length;if(FIN.kind==='fine'){FIN.me.scale.setScalar(6.5)}}
addEventListener('keydown',e=>{if(FIN.on&&(e.code==='Space'||e.code==='Enter'||e.code==='Escape')){skipFinale()}});
addEventListener('dblclick',()=>{if(FIN.on)skipFinale()});
let lastTap=0;addEventListener('touchend',()=>{if(!FIN.on)return;const n=Date.now();if(n-lastTap<350)skipFinale();lastTap=n});
