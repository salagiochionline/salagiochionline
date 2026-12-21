/* ===================== EFFETTI: rape che volano, terra, esplosioni, suoni, musica ===================== */
const FLY=[];const FLYPOOL=[];
function flyItem(){const m=FLYPOOL.pop()||itemMesh(1);m.visible=true;scene.add(m);return m}
let floatAcc=0,floatAccT=0,floatCrit=false;
function harvestFX(k,src,v,crit){const p=plantPos(k,new THREE.Vector3());
 if(src==='r'){if(FLY.length<40){const m=flyItem();m.position.copy(p);m.scale.setScalar(.9);FLY.push({m,v:new THREE.Vector3((Math.random()-.5)*.6,2.6,(Math.random()-.5)*.6),t:0,life:.55,rob:true})}dirtFX(p,.15,3);sfx.pop(.35);return}
 if(FLY.length<60){const m=flyItem();m.position.copy(p);m.scale.setScalar(1);m.rotation.set(0,Math.random()*6,0);FLY.push({m,v:new THREE.Vector3((Math.random()-.5)*1.2,3.6+Math.random(),(Math.random()-.5)*1.2),t:0,life:.75,rob:false})}
 dirtFX(p,.2,6);sfx.pop(1);
 floatAcc+=v;if(crit)floatCrit=true;
 if(crit){sfx.crit();floatText('STRAPPO CRITICO! x5','crit');award('critico')}}
function updateFX(dt){for(let i=FLY.length-1;i>=0;i--){const f=FLY[i];f.t+=dt;const m=f.m;
  if(!f.rob&&f.t>.32){const tgt=camera.position.clone();tgt.y-=.35;const u=Math.min(1,(f.t-.32)/.4);m.position.lerp(tgt,u*.35);m.scale.setScalar(Math.max(.05,1-u))}
  else{f.v.y-=9*dt;m.position.addScaledVector(f.v,dt);m.rotation.x+=dt*7;m.rotation.z+=dt*4}
  if(f.t>=f.life){scene.remove(m);FLYPOOL.push(m);FLY.splice(i,1)}}
 floatAccT+=dt;if(floatAccT>.18){floatAccT=0;if(floatAcc>0){floatText('+'+RAC.fmt(floatAcc)+' rape',floatCrit?'gold':'');floatAcc=0;floatCrit=false}}
 updateDirt(dt);
 for(let i=FLASH.length-1;i>=0;i--){const f=FLASH[i];f.t+=dt;const u=f.t/f.life;f.m.scale.setScalar(f.r*(.5+u*1.3));f.m.material.opacity=.7*(1-u);if(f.l)f.l.intensity=f.i*(1-u);if(u>=1){scene.remove(f.m);if(f.l)f.l.intensity=0;FLASH.splice(i,1)}}}
/* terra che schizza: una sola InstancedMesh con 500 sassolini */
const DIRT={n:500,p:[],im:null,i:0};
function initDirt(){const g=new THREE.IcosahedronGeometry(.03,0),m=new THREE.MeshStandardMaterial({map:PT.farm_soil.diff,color:'#8a6a4a',roughness:1,flatShading:true});
 DIRT.im=new THREE.InstancedMesh(g,m,DIRT.n);DIRT.im.frustumCulled=false;for(let i=0;i<DIRT.n;i++){DIRT.p.push({x:0,y:-99,z:0,vx:0,vy:0,vz:0,life:0,s:1});DIRT.im.setMatrixAt(i,ZERO)}scene.add(DIRT.im)}
function dirtFX(p,spread,n,pow){for(let j=0;j<n;j++){const d=DIRT.p[DIRT.i];DIRT.i=(DIRT.i+1)%DIRT.n;const a=Math.random()*6.28,s=Math.random()*spread;d.x=p.x+Math.cos(a)*s*.3;d.y=p.y+.05;d.z=p.z+Math.sin(a)*s*.3;
  const sp=(pow||1)*(1+Math.random()*2);d.vx=Math.cos(a)*sp*.8;d.vz=Math.sin(a)*sp*.8;d.vy=(pow||1)*(1.5+Math.random()*2.5);d.life=.5+Math.random()*.5;d.s=.6+Math.random()*1.4}}
const _m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_s=new THREE.Vector3();
function updateDirt(dt){let any=false;for(let i=0;i<DIRT.n;i++){const d=DIRT.p[i];if(d.life<=0)continue;any=true;d.life-=dt;d.vy-=12*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;const g=groundAt(d.x,d.z);if(d.y<g){d.y=g;d.vy*=-.3;d.vx*=.5;d.vz*=.5}
  if(d.life<=0)DIRT.im.setMatrixAt(i,ZERO);else{_s.setScalar(d.s*Math.min(1,d.life*3));_v.set(d.x,d.y,d.z);_m4.compose(_v,_q,_s);DIRT.im.setMatrixAt(i,_m4)}}
 if(any||DIRT.was)DIRT.im.instanceMatrix.needsUpdate=true;DIRT.was=any}
const FLASH=[];
/* luci fisse create all'inizio: aggiungere o togliere luci fa ricompilare tutti i materiali (scatti) */
const LPOOL=[];let lpi=0;function initLights(){for(let i=0;i<3;i++){const l=new THREE.PointLight('#ffb050',0,8,1.6);scene.add(l);LPOOL.push(l)}}
function poolLight(col,dist){const l=LPOOL[lpi++%LPOOL.length];l.color.set(col);l.distance=dist;return l}
function boomFX(p,r){const m=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),new THREE.MeshBasicMaterial({color:'#ffd890',transparent:true,opacity:.7,depthWrite:false}));m.position.copy(p);m.position.y+=.3;
 const l=poolLight('#ffb050',r*4);l.position.copy(p);l.position.y+=1;scene.add(m);FLASH.push({m,l,t:0,life:.45,r,i:18});dirtFX(p,r,Math.min(60,20+r*12),1.6);
 const d=Math.hypot(p.x-PL.x,p.z-PL.z);if(d<12)shake=Math.max(shake,(1-d/12)*.25)}
function sparkFX(p,col){const m=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.6,depthWrite:false,blending:THREE.AdditiveBlending}));m.position.copy(p);m.position.y+=.5;
 const l=poolLight(col,5);l.position.copy(m.position);scene.add(m);FLASH.push({m,l,t:0,life:.6,r:.6,i:6})}
function coinsFX(p,n){const q=p.clone();q.y+=.4;dirtFX(q,.3,n,1.2);sparkFX(p,'#ffd23f')}
function puffFX(x,z){const p=new THREE.Vector3(x,groundAt(x,z),z);const m=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.6,depthWrite:false}));m.position.copy(p);m.position.y+=.3;scene.add(m);FLASH.push({m,l:null,t:0,life:.5,r:.5,i:0})}
let shake=0;

/* ===== SUONI (generati dal codice) ===== */
let AC=null,SFXG=null,VAC=null;
function initAudio(){if(AC)return;try{AC=new (window.AudioContext||window.webkitAudioContext)();SFXG=AC.createGain();SFXG.connect(AC.destination);applyVol()}catch(e){AC=null}}
function applyVol(){if(SFXG)SFXG.gain.value=(gs.set.sfx/100)*.8;if(MUS.el)MUS.el.volume=Math.min(1,(gs.set.mus/100)*.55)}
let NOISE=null;function noiseBuf(){if(NOISE)return NOISE;const b=AC.createBuffer(1,AC.sampleRate*1,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return NOISE=b}
function tone(f,dur,o){if(!AC)return;o=o||{};const t=AC.currentTime+(o.at||0),osc=AC.createOscillator(),g=AC.createGain();osc.type=o.type||'sine';osc.frequency.setValueAtTime(f,t);if(o.to)osc.frequency.exponentialRampToValueAtTime(o.to,t+dur);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(o.v||.2,t+(o.a||.005));g.gain.exponentialRampToValueAtTime(.0008,t+dur);osc.connect(g);g.connect(o.dest||SFXG);osc.start(t);osc.stop(t+dur+.05)}
function noise(dur,o){if(!AC)return;o=o||{};const t=AC.currentTime+(o.at||0),s=AC.createBufferSource();s.buffer=noiseBuf();const f=AC.createBiquadFilter();f.type=o.ft||'bandpass';f.frequency.setValueAtTime(o.f||1000,t);if(o.to)f.frequency.exponentialRampToValueAtTime(o.to,t+dur);f.Q.value=o.q||1;
 const g=AC.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(o.v||.2,t+(o.a||.005));g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(f);f.connect(g);g.connect(SFXG);s.start(t,Math.random()*.5);s.stop(t+dur+.05)}
let lastPop=0,lastTug=0,lastSwish=0;
const sfx={
 pop(v){if(!AC||AC.currentTime-lastPop<.035)return;lastPop=AC.currentTime;const f=380+Math.random()*160;tone(f,.12,{to:f*.45,v:.22*v,type:'sine'});noise(.08,{f:900,v:.12*v,q:.8})},
 tug(t){if(!AC||AC.currentTime-lastTug<.11)return;lastTug=AC.currentTime;noise(.09,{f:180+t*500,v:.07+t*.08,q:3})},
 whoosh(){noise(.22,{f:600,to:2400,v:.12,q:.7})},
 swish(){if(!AC||AC.currentTime-lastSwish<.12)return;lastSwish=AC.currentTime;noise(.1,{f:1500,to:600,v:.05,q:1})},
 throw_(){noise(.3,{f:500,to:2000,v:.14})},catch_(){tone(220,.08,{v:.15,type:'triangle'});noise(.05,{f:2000,v:.08})},
 launch(){tone(140,.18,{to:60,v:.3,type:'triangle'});noise(.12,{f:400,v:.15,q:.6})},
 boom(v){v=v||1;noise(.7,{ft:'lowpass',f:900,to:80,v:.45*v,q:.5});tone(70,.5,{to:35,v:.35*v})},
 vacuum(on){if(!AC)return;if(on&&!VAC){const s=AC.createBufferSource();s.buffer=noiseBuf();s.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=700;f.Q.value=1.2;const g=AC.createGain();g.gain.value=0;g.gain.linearRampToValueAtTime(.12,AC.currentTime+.15);
   const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=95;const og=AC.createGain();og.gain.value=.03;o.connect(og);og.connect(g);s.connect(f);f.connect(g);g.connect(SFXG);s.start();o.start();VAC={s,o,g}}
  if(!on&&VAC){const v=VAC;v.g.gain.linearRampToValueAtTime(0,AC.currentTime+.12);setTimeout(()=>{try{v.s.stop();v.o.stop()}catch(e){}},200);VAC=null}},
 crit(){[880,1320,1760].forEach((f,i)=>tone(f,.18,{at:i*.04,v:.12,type:'triangle'}))},
 ding(){tone(1046,.4,{v:.18,type:'triangle'});tone(1568,.5,{at:.06,v:.12,type:'sine'})},
 chest(){[523,659,784,1046,1318].forEach((f,i)=>tone(f,.25,{at:i*.07,v:.14,type:'triangle'}))},
 statue(){[784,988,1175,1568].forEach((f,i)=>tone(f,.4,{at:i*.09,v:.13,type:'sine'}))},
 fanfare(){[523,659,784,1046].forEach((f,i)=>tone(f,.35,{at:i*.11,v:.16,type:'square'}));tone(1046,.8,{at:.45,v:.12,type:'triangle'})},
 soul(){tone(220,1.2,{to:440,v:.15,type:'sine'});tone(330,1.4,{to:660,v:.1,type:'triangle',at:.1});noise(1,{f:3000,v:.03,q:4})},
 scream(v){if(!AC)return;const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain(),f=AC.createBiquadFilter();o.type='sawtooth';const b=500+Math.random()*200;o.frequency.setValueAtTime(b,t);o.frequency.linearRampToValueAtTime(b*1.8,t+.25);o.frequency.linearRampToValueAtTime(b*1.3,t+.6);
  f.type='bandpass';f.frequency.value=1400;f.Q.value=3;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.09*v,t+.05);g.gain.linearRampToValueAtTime(0,t+.65);const lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=28;lg.gain.value=40;lfo.connect(lg);lg.connect(o.frequency);
  o.connect(f);f.connect(g);g.connect(SFXG);o.start(t);lfo.start(t);o.stop(t+.7);lfo.stop(t+.7)},
 drink(){for(let i=0;i<6;i++)tone(300+Math.random()*500,.08,{at:i*.07,v:.1,type:'sine',to:600+Math.random()*400})},
 gate(){noise(1,{f:300,to:120,v:.12,q:6});tone(90,.9,{v:.12,type:'triangle'})},
 buy(){tone(660,.1,{v:.14,type:'triangle'});tone(990,.18,{at:.08,v:.14,type:'triangle'})},
 no(){tone(200,.18,{v:.15,type:'square',to:150})},
 swap(){noise(.06,{f:2500,v:.06});tone(500,.05,{v:.05})},
 beacon(){[440,880,440,880].forEach((f,i)=>tone(f,.12,{at:i*.13,v:.12,type:'square'}))},
 plane(){if(!AC)return;const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.type='sawtooth';o.frequency.setValueAtTime(70,t);o.frequency.linearRampToValueAtTime(95,t+2);o.frequency.linearRampToValueAtTime(60,t+4.5);const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=500;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+1.5);g.gain.linearRampToValueAtTime(.12,t+2.6);g.gain.linearRampToValueAtTime(0,t+4.5);o.connect(f);f.connect(g);g.connect(SFXG);o.start(t);o.stop(t+4.6)},
 trophy(){[784,988,1175,1568,1975].forEach((f,i)=>tone(f,.5,{at:i*.08,v:.11,type:'triangle'}))},
};
/* ===== MUSICA: le canzoni lo-fi di HoliznaCC0 (CC0) ===== */
const MUS={el:null,i:-1,on:false};
function startMusic(){if(MUS.on)return;MUS.on=true;if(MUS.i<0)MUS.i=Math.floor(Math.random()*RAC.TRACKS.length);playSong()}
function playSong(){const tr=RAC.TRACKS[MUS.i];if(!MUS.el){MUS.el=new Audio();MUS.el.addEventListener('ended',nextSong)}MUS.el.src=RAC.MUSIC_DIR+tr.f+'.mp3';applyVol();const p=MUS.el.play();if(p&&p.catch)p.catch(()=>{});nowPlaying(tr.t)}
function nextSong(){MUS.i=(MUS.i+1)%RAC.TRACKS.length;if(MUS.on)playSong()}
function stopMusic(){MUS.on=false;if(MUS.el)MUS.el.pause()}
document.addEventListener('visibilitychange',()=>{if(!MUS.el)return;if(document.hidden)MUS.el.pause();else if(MUS.on&&RUN){const p=MUS.el.play();if(p&&p.catch)p.catch(()=>{})}});
