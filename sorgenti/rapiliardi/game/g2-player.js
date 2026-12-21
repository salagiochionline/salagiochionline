/* ===================== GIOCATORE: comandi, movimento, telecamera ===================== */
const PL={x:0,z:0,y:0,vy:0,yaw:0,pitch:-.25,onGround:true,bob:0,moving:false};
const KEY={};const FIRE=()=>INP.fire||INP.efire;const INP={efire:false,fire:false,fireT:0,look:{dx:0,dy:0},move:{x:0,y:0}};
const TOUCH=matchMedia('(pointer:coarse)').matches||('ontouchstart' in window&&navigator.maxTouchPoints>0);
let PAUSED=true,LOCKED=false;
const EYE=1.6,RAD=.22;
function tileBlocked(k,footY){if(k<0)return true;const t=W.T[k];if(BLOCK[t])return true;if(t===TT.WATER)return true;return floorH(k)-footY>.55}
function canStand(x,z,footY){for(const[dx,dz]of[[0,0],[RAD,0],[-RAD,0],[0,RAD],[0,-RAD],[RAD*.7,RAD*.7],[-RAD*.7,RAD*.7],[RAD*.7,-RAD*.7],[-RAD*.7,-RAD*.7]])if(tileBlocked(tileOf(x+dx,z+dz),footY))return false;return true}
function placePlayer(x,z,yaw){PL.x=x;PL.z=z;PL.y=groundAt(x,z);PL.vy=0;if(yaw!=null)PL.yaw=yaw}
function updatePlayer(dt){
 // guarda
 const sens=.0022*(.4+(gs.set.sens||50)/50*.8);
 PL.yaw-=INP.look.dx*sens;PL.pitch-=INP.look.dy*sens*(gs.set.inv?-1:1);INP.look.dx=INP.look.dy=0;
 PL.pitch=clamp(PL.pitch,-1.45,1.3);
 // muoviti
 let mx=(KEY.KeyD||KEY.ArrowRight?1:0)-(KEY.KeyA||KEY.ArrowLeft?1:0)+INP.move.x,my=(KEY.KeyW||KEY.ArrowUp?1:0)-(KEY.KeyS||KEY.ArrowDown?1:0)+INP.move.y;
 const ml=Math.hypot(mx,my);if(ml>1){mx/=ml;my/=ml}
 const sp=ST.speed*(BUFF.spd>TIME?1.6:1)*(KEY.ShiftLeft||KEY.ShiftRight?1.35:1);
 const fx=-Math.sin(PL.yaw),fz=-Math.cos(PL.yaw),rx=Math.cos(PL.yaw),rz=-Math.sin(PL.yaw);
 const vx=(fx*my+rx*mx)*sp,vz=(fz*my+rz*mx)*sp;
 const ox=PL.x,oz=PL.z;
 if(vx){const nx=PL.x+vx*dt;if(canStand(nx,PL.z,PL.y))PL.x=nx}
 if(vz){const nz=PL.z+vz*dt;if(canStand(PL.x,nz,PL.y))PL.z=nz}
 const moved=Math.hypot(PL.x-ox,PL.z-oz);PL.moving=moved>.001;gs.cnt.walk+=moved;
 if(gs.cnt.walk>=10000)award('camminatore');
 // salto e gravità
 const g=groundAt(PL.x,PL.z);
 if((KEY.Space||INP.jump)&&PL.onGround){PL.vy=4.6;PL.onGround=false;INP.jump=false}
 PL.vy-=13*dt;PL.y+=PL.vy*dt;
 if(PL.y<=g){PL.y=g;PL.vy=0;PL.onGround=true}else PL.onGround=PL.y-g<.02;
 PL.cy=PL.cy==null?PL.y:(Math.abs(PL.cy-PL.y)>2?PL.y:lerp(PL.cy,PL.y,Math.min(1,dt*16)));
 // telecamera
 PL.bob+=PL.moving&&PL.onGround?dt*sp*2.2:0;
 camera.position.set(PL.x,PL.cy+EYE+(PL.moving&&PL.onGround?Math.sin(PL.bob)*.025:0),PL.z);
 camera.rotation.order='YXZ';camera.rotation.set(PL.pitch,PL.yaw,0);
 // in che zona sei
 const k=tileOf(PL.x,PL.z);const z=k<0?0:W.Z[k];if(z!==ZONE){ZONE=z;onZone(z)}}

/* --- tastiera e mouse --- */
const TOOLKEYS={Digit1:0,Digit2:1,Digit3:2,Digit4:3,Digit5:4,Digit6:5};
addEventListener('keydown',e=>{if(!RUN)return;if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'))return;
 KEY[e.code]=true;
 if(e.code==='Escape'){if(UI.open){closePanels();e.preventDefault();return}}
 if(PAUSED&&e.code!=='KeyB'&&e.code!=='KeyM')return;
 if(e.code in TOOLKEYS){selectTool(TOOLKEYS[e.code]);e.preventDefault()}
 if(e.code==='KeyE'&&!e.repeat){if(nearInter())interact();else INP.efire=true}
 if(e.code==='KeyQ')callPlane();
 if(e.code==='KeyF')callRobots();
 if(e.code==='KeyB'||e.code==='Tab'){e.preventDefault();toggleShop()}
 if(e.code==='KeyM'){toggleMap()}
 if(e.code==='KeyN'){nextSong()}
 if(e.code==='Space')e.preventDefault()});
addEventListener('keyup',e=>{KEY[e.code]=false;if(e.code==='KeyE')INP.efire=false});
addEventListener('blur',()=>{for(const k in KEY)KEY[k]=false;INP.fire=false;INP.efire=false});
function lockMouse(){if(TOUCH)return;const c=renderer.domElement;if(document.pointerLockElement!==c){try{const p=c.requestPointerLock({unadjustedMovement:true});if(p&&p.catch)p.catch(()=>{try{c.requestPointerLock()}catch(e){}})}catch(e){try{c.requestPointerLock()}catch(e2){}}}}
document.addEventListener('pointerlockchange',()=>{LOCKED=document.pointerLockElement===renderer.domElement;
 if(!RUN)return;if(LOCKED){setPaused(false);if(FIRSTP){FIRSTP=false;const h=document.querySelector('#pause h2');if(h)h.textContent='PAUSA';const b=$('pResume');if(b)b.textContent='▶ Riprendi'}}else if(!UI.open&&!FIN.on&&!TOUCH){setPaused(true)}});
addEventListener('mousemove',e=>{if(LOCKED){INP.look.dx+=e.movementX;INP.look.dy+=e.movementY}});
addEventListener('mousedown',e=>{if(!RUN||TOUCH)return;if(e.target!==renderer.domElement&&!LOCKED)return;
 if(!LOCKED){if(!UI.open&&!FIN.on)lockMouse();return}
 if(e.button===0)INP.fire=true;if(e.button===2)interact()});
addEventListener('mouseup',e=>{if(e.button===0)INP.fire=false});
addEventListener('contextmenu',e=>{if(RUN)e.preventDefault()});
addEventListener('wheel',e=>{if(!RUN||!LOCKED)return;const own=ownedTools();const i=own.indexOf(gs.tool);if(i<0)return;const n=own[(i+(e.deltaY>0?1:-1)+own.length)%own.length];selectToolId(n)},{passive:true});

/* --- comandi sul telefono: levetta a sinistra, guardi trascinando a destra, pulsanti --- */
function buildTouch(){if(!TOUCH)return;document.body.classList.add('touch');const el=document.getElementById('touch');el.style.display='block';
 const stick=document.getElementById('tstick'),knob=document.getElementById('tknob');let sid=null,sx=0,sy=0,lid=null,lx=0,ly=0;
 const area=document.getElementById('tlook');
 stick.addEventListener('touchstart',e=>{const t=e.changedTouches[0];sid=t.identifier;const r=stick.getBoundingClientRect();sx=r.left+r.width/2;sy=r.top+r.height/2;e.preventDefault()},{passive:false});
 area.addEventListener('touchstart',e=>{const t=e.changedTouches[0];lid=t.identifier;lx=t.clientX;ly=t.clientY;e.preventDefault()},{passive:false});
 addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(t.identifier===sid){let dx=(t.clientX-sx)/50,dy=(t.clientY-sy)/50;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l}INP.move.x=dx;INP.move.y=-dy;knob.style.transform=`translate(${dx*38}px,${dy*38}px)`}
  if(t.identifier===lid){INP.look.dx+=(t.clientX-lx)*1.6;INP.look.dy+=(t.clientY-ly)*1.6;lx=t.clientX;ly=t.clientY}}},{passive:false});
 const end=e=>{for(const t of e.changedTouches){if(t.identifier===sid){sid=null;INP.move.x=INP.move.y=0;knob.style.transform=''}if(t.identifier===lid)lid=null}};
 addEventListener('touchend',end);addEventListener('touchcancel',end);
 const hold=(id,on,off)=>{const b=document.getElementById(id);b.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();on()},{passive:false});b.addEventListener('touchend',e=>{e.preventDefault();off&&off()});b.addEventListener('touchcancel',()=>off&&off())};
 hold('tfire',()=>{INP.fire=true},()=>{INP.fire=false});
 hold('tuse',()=>interact());hold('tjump',()=>{INP.jump=true});
 hold('tplane',()=>callPlane());hold('tcall',()=>callRobots());
 hold('tshop',()=>toggleShop());hold('tpause',()=>setPaused(true))}
