/* ===================== ROBOT STRAPPATORI ===================== */
const ROB=[];let robZone=1;const RES=new Uint8Array(WW*WH);
const CALL={on:0,x:0,z:0,cd:0,mesh:null};
const robEarn=[];
function walkableR(k){if(k<0)return false;const t=W.T[k];return !BLOCK[t]&&t!==TT.WATER}
function zoneHome(z){const c=W.carts.find(c=>c.z===z&&c.own)||W.carts.find(c=>c.z===z);if(c)return[(c.x+1.5)*U,(c.y+2.6)*U];const zz=ZONES[z];return[((zz.x0+zz.x1)/2)*U,((zz.y0+zz.y1)/2)*U]}
function syncRobots(){const want=Math.min(40,ST.robots);
 while(ROB.length<want){const m=robotModel(0);m.scale.setScalar(1.15);scene.add(m);const[hx,hz]=zoneHome(robZone);const a=Math.random()*6.28;
  const r={m,x:hx+Math.cos(a)*.8,z:hz+Math.sin(a)*.8,path:null,pi:0,k:-1,st:'idle',t:0,yaw:0,wait:Math.random()};ROB.push(r);puffFX(r.x,r.z)}
 while(ROB.length>want){const r=ROB.pop();if(r.k>=0)RES[r.k]=0;scene.remove(r.m)}}
function setRobZone(z){if(z===robZone)return;robZone=z;const[hx,hz]=zoneHome(z);ROB.forEach((r,i)=>{if(r.k>=0)RES[r.k]=0;r.k=-1;r.path=null;r.st='idle';const a=i*2.4;r.x=hx+Math.cos(a)*(.6+i*.08);r.z=hz+Math.sin(a)*(.6+i*.08);puffFX(r.x,r.z)})}
// cammino più corto (per caselle) fino alla rapa matura libera più vicina dentro la zona
const BQ=new Int32Array(WW*WH),BP=new Int32Array(WW*WH),BV=new Uint32Array(WW*WH);let bvGen=1;
function findTarget(r){const start=tileOf(r.x,r.z);if(start<0)return null;bvGen++;let h=0,t=0;BQ[t++]=start;BV[start]=bvGen;BP[start]=-1;const z=robZone;
 const cx=CALL.on>TIME?CALL.x:null,cz=CALL.on>TIME?CALL.z:null;let n=0;
 while(h<t&&n<4000){const k=BQ[h++];n++;
  if(PS.ripe[k]&&!RES[k]&&PS.spec[k]!==2&&W.Z[k]===z){let ok=true;if(cx!=null){const x=(k%WW+.5)*U,zz=(Math.floor(k/WW)+.5)*U;ok=Math.hypot(x-cx,zz-cz)<5}
   if(ok){const path=[];let c=k;while(c>=0){path.push(c);c=BP[c]}path.reverse();return{k,path}}}
  const x=k%WW;for(const d of[1,-1,WW,-WW]){const nk=k+d;if(nk<0||nk>=WW*WH)continue;if(d===1&&x===WW-1||d===-1&&x===0)continue;if(BV[nk]===bvGen)continue;BV[nk]=bvGen;
   if(!walkableR(nk)||(W.Z[nk]!==z&&cx==null&&W.Z[nk]!==0)||Math.abs(floorH(nk)-floorH(k))>.55)continue;if(W.Z[nk]===0&&cx==null)continue;BP[nk]=k;BQ[t++]=nk}}
 return null}
function updateRobots(dt,t){syncRobots();const spd=2.1*ST.robotSpd*(CALL.on>TIME?2:1);const pull=ST.P*1.6*ST.robotSpd*(CALL.on>TIME?2:1);
 for(const r of ROB){const m=r.m;
  if(r.st==='idle'){r.wait-=dt;if(r.wait<=0){const f=findTarget(r);if(f){r.k=f.k;RES[f.k]=1;r.path=f.path;r.pi=0;r.st='move';const v=plantPos(f.k,_pp),pk=f.path.length>1?f.path[f.path.length-2]:tileOf(r.x,r.z);const px=(pk%WW+.5)*U,pz=(Math.floor(pk/WW)+.5)*U;let dx=px-v.x,dz=pz-v.z;const dl=Math.hypot(dx,dz)||1;r.fx=v.x+dx/dl*.3;r.fz=v.z+dz/dl*.3}else r.wait=.6+Math.random()}}
  if(r.st==='move'){if(r.k>=0&&!PS.ripe[r.k]){RES[r.k]=0;r.k=-1;r.st='idle';r.wait=.05}
   else{const k=r.path[r.pi];let tx=(k%WW+.5)*U,tz=(Math.floor(k/WW)+.5)*U;if(r.pi===r.path.length-1){tx=r.fx;tz=r.fz}
    const dx=tx-r.x,dz=tz-r.z,d=Math.hypot(dx,dz);const st=spd*dt;
    if(d<=st+.02){r.x=tx;r.z=tz;r.pi++;if(r.pi>=r.path.length){r.st='pull';r.t=0}}else{r.x+=dx/d*st;r.z+=dz/d*st;const ty=Math.atan2(dx,dz);let dy=ty-r.yaw;while(dy>Math.PI)dy-=6.283;while(dy<-Math.PI)dy+=6.283;r.yaw+=dy*Math.min(1,dt*10)}
    m.userData.wheels.forEach(w=>w.rotation.x+=st*9)}}
  if(r.st==='pull'){if(!PS.ripe[r.k]){RES[r.k]=0;r.k=-1;r.st='idle';r.wait=.05}
   else{const v=plantPos(r.k,_pp);r.yaw=Math.atan2(v.x-r.x,v.z-r.z);r.t+=dt;const need=Math.max(.35,Math.min(5,hpOf(r.k)/pull));const a=m.userData.arms;if(a)a.forEach((x,i)=>x.rotation.x=-.6-Math.sin(r.t*14+i)*.35);
    if(r.t>=need){const v=harvest(r.k,'r',near(r.x,r.z,26));RES[r.k]=0;robEarn.push(TIME,v);r.k=-1;r.st='idle';r.wait=.05;if(a)a.forEach(x=>x.rotation.x=0)}}}
  m.position.set(r.x,groundAt(r.x,r.z),r.z);m.rotation.y=r.yaw;m.userData.eyes&&(m.userData.eyes[0].scale.y=m.userData.eyes[1].scale.y=(Math.sin(t*1.3+r.x)>.97)?.15:1)}
 while(robEarn.length&&robEarn[0]<TIME-30)robEarn.splice(0,2);let s=0;for(let i=1;i<robEarn.length;i+=2)s+=robEarn[i];
 if(TIME>30)gs.rrate=s/30;
 if(CALL.mesh){CALL.mesh.visible=CALL.on>TIME;if(CALL.mesh.visible){CALL.mesh.rotation.y=t*2;CALL.mesh.children[1].material.opacity=.35+.2*Math.sin(t*6)}}}
const near=(x,z,d)=>Math.hypot(x-PL.x,z-PL.z)<d;
function callRobots(){if(!ST.call){toast('Il Richiamo si compra nei Potenziamenti (B).','info');return}if(CALL.cd>TIME){toast('Il Richiamo è pronto tra '+Math.ceil(CALL.cd-TIME)+' s.','info');return}
 CALL.on=TIME+30+10*ST.call;CALL.cd=TIME+ST.callCd;CALL.x=PL.x;CALL.z=PL.z;gs.cnt.call++;
 if(!CALL.mesh){const g=new THREE.Group();const p=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,1.6,8),new THREE.MeshStandardMaterial({color:'#ddd',metalness:.6,roughness:.3}));p.position.y=.8;g.add(p);
  const b=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,40,16,1,true),new THREE.MeshBasicMaterial({color:'#5fd0ff',transparent:true,opacity:.4,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));b.position.y=20;g.add(b);
  const l=new THREE.PointLight('#5fd0ff',4,8,1.5);l.position.y=1.7;g.add(l);CALL.mesh=g;scene.add(g)}
 CALL.mesh.position.set(PL.x,groundAt(PL.x,PL.z),PL.z);ROB.forEach(r=>{if(r.k>=0)RES[r.k]=0;r.k=-1;r.st='idle';r.wait=Math.random()*.3});
 sfx.beacon();toast('Richiamo! I robot corrono da te e lavorano al doppio per '+Math.round(CALL.on-TIME)+' s.','robot')}
