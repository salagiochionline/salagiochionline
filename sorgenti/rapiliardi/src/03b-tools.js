/* ===================== MANI E ATTREZZI REALISTICI ===================== */
/* materiale con texture Poly Haven (diff / normal / arm) */
const TM={};
function texMat(name,o){o=o||{};const key=name+JSON.stringify(o);if(TM[key])return TM[key];const t=PT[name]||{};const rp=o.rep||1;
 const cl=x=>{if(!x)return null;const c=x.clone();c.wrapS=c.wrapT=THREE.RepeatWrapping;c.repeat.set(rp*(o.rx||1),rp*(o.ry||1));c.needsUpdate=true;return c};
 const m=new THREE.MeshStandardMaterial({map:cl(t.diff),normalMap:cl(t.nor),roughnessMap:cl(t.arm),metalnessMap:o.metal?cl(t.arm):null,color:o.color||'#ffffff',roughness:o.rough!=null?o.rough:1,metalness:o.metal?1:0,side:o.side||THREE.FrontSide});
 if(o.ns)m.normalScale=new THREE.Vector2(o.ns,o.ns);return TM[key]=m}
/* triplanare: texture applicata dallo spazio dell'oggetto (per forme senza UV buone, es. i guanti) */
function triplanar(m,scale){m.onBeforeCompile=s=>{s.uniforms.tpScale={value:scale};
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;varying vec3 vON;varying mat3 vNM;').replace('#include <begin_vertex>','#include <begin_vertex>\nvOP=position;vON=normal;vNM=normalMatrix;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vOP;varying vec3 vON;varying mat3 vNM;uniform float tpScale;vec3 tpW(){vec3 w=pow(abs(normalize(vON)),vec3(4.));return w/(w.x+w.y+w.z);}')
 .replace('#include <map_fragment>',`{vec3 w=tpW();vec3 p=vOP*tpScale;vec4 c=texture2D(map,p.yz)*w.x+texture2D(map,p.xz)*w.y+texture2D(map,p.xy)*w.z;diffuseColor*=c;}`)
 .replace('#include <roughnessmap_fragment>',!m.roughnessMap?'#include <roughnessmap_fragment>':`float roughnessFactor=roughness;{vec3 w=tpW();vec3 p=vOP*tpScale;float r=texture2D(roughnessMap,p.yz).g*w.x+texture2D(roughnessMap,p.xz).g*w.y+texture2D(roughnessMap,p.xy).g*w.z;roughnessFactor*=r;}`)
 .replace('#include <normal_fragment_maps>',!m.normalMap?'#include <normal_fragment_maps>':`{vec3 w=tpW();vec3 p=vOP*tpScale;vec3 n1=texture2D(normalMap,p.yz).xyz*2.-1.,n2=texture2D(normalMap,p.xz).xyz*2.-1.,n3=texture2D(normalMap,p.xy).xyz*2.-1.;vec3 on=vec3(0.,n1.x,n1.y)*w.x+vec3(n2.x,0.,n2.y)*w.y+vec3(n3.x,n3.y,0.)*w.z;normal=normalize(normal+vNM*on*1.5);}`)}}
/* ---------- forme ---------- */
function taperTube(pts,r0,r1,seg,rad){const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));const g=new THREE.TubeGeometry(curve,seg||16,1,rad||8,false);const p=g.attributes.position,uv=g.attributes.uv;
 const fr=curve.computeFrenetFrames(seg||16,false);const tmp=new THREE.Vector3();for(let i=0;i<p.count;i++){const t=uv.getX(i),k=Math.round(t*(seg||16));const c=curve.getPointAt(t);tmp.fromBufferAttribute(p,i).sub(c);const r=lerp(r0,r1,Math.pow(t,1.3));tmp.multiplyScalar(r);p.setXYZ(i,c.x+tmp.x,c.y+tmp.y,c.z+tmp.z)}
 g.computeVertexNormals();return g}
function capT(geo,at,r){const s=new THREE.SphereGeometry(r,10,8);s.translate(...at);return s}
function dirtClump(seed,s){const g=blob(s,1,seed,.5,true);return g}
/* ---------- guanto con le "metaball": superficie unica e morbida ---------- */
let MCcls=MarchingCubes;
function sdCapsule(px,py,pz,a,b,r){const bax=b[0]-a[0],bay=b[1]-a[1],baz=b[2]-a[2],pax=px-a[0],pay=py-a[1],paz=pz-a[2];const h=clamp((pax*bax+pay*bay+paz*baz)/(bax*bax+bay*bay+baz*baz),0,1);const dx=pax-bax*h,dy=pay-bay*h,dz=paz-baz*h;return Math.sqrt(dx*dx+dy*dy+dz*dz)-lerp(r[0],r[1],h)}
function smin(a,b,k){const h=clamp(.5+.5*(b-a)/k,0,1);return lerp(b,a,h)-k*h*(1-h)}
function rotX(v,a){const c=Math.cos(a),s=Math.sin(a);return[v[0],v[1]*c-v[2]*s,v[1]*s+v[2]*c]}
function rotY(v,a){const c=Math.cos(a),s=Math.sin(a);return[v[0]*c+v[2]*s,v[1],-v[0]*s+v[2]*c]}
const add3=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
/* restituisce i segmenti del guanto (dita piegate di curl) */
function gloveSegs(curl,spread,thumbCurl){const segs=[];// [a,b,[r0,r1]]
 // palmo: tre "cilindri" affiancati + polso
 for(let i=0;i<4;i++){const x=-.031+i*.0205;segs.push([[x,0,.03],[x*1.05,0,-.04],[.016,.0145]])}
 segs.push([[0,0,.045],[0,.002,.095],[.031,.03]]);segs.push([[-.012,0,.045],[-.014,.002,.095],[.026,.026]]);segs.push([[.014,0,.045],[.016,.002,.095],[.026,.026]]);
 const L=[[.042,.028,.022],[.047,.03,.024],[.044,.028,.023],[.035,.022,.019]];
 for(let i=0;i<4;i++){let p=[-.031+i*.0205,0,-.045];let ang=0;const sp=(i-1.5)*(spread||.06);for(let j=0;j<3;j++){ang+=curl*(j===0?.75:1.05);let d=[0,0,-L[i][j]];d=rotX(d,ang);d=rotY(d,sp);const q=add3(p,d);const r0=(.0108-.0008*j)*(i===3?.86:1),r1=(.0101-.0008*j)*(i===3?.86:1);segs.push([p,q,[r0,r1]]);p=q}}
 // pollice
 {let p=[.04,-.004,.02];let d1=rotY(rotX([0,0,-.038],-.15+(thumbCurl||curl)*.3),-.85);let q=add3(p,d1);segs.push([p,q,[.0135,.0122]]);let d2=rotY(rotX([0,0,-.032],(thumbCurl||curl)*.9),-.45);const q2=add3(q,d2);segs.push([q,q2,[.0118,.0105]]);let d3=rotY(rotX([0,0,-.024],(thumbCurl||curl)*1.5),-.3);segs.push([q2,add3(q2,d3),[.0105,.0095]])}
 return segs}
function gloveGeo(curl,spread,thumbCurl){if(!MCcls)return null;const res=64,S=.14;// la griglia copre ±S metri
 const mc=new MCcls(res,new THREE.MeshBasicMaterial(),false,false,60000);mc.isolation=0;const segs=gloveSegs(curl,spread,thumbCurl),N=mc.size,f=mc.field;
 // centro della griglia: un po' avanti, perché le dita stanno davanti
 const oz=-.04;
 for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const px=(x-N/2)/(N/2)*S,py=(y-N/2)/(N/2)*S,pz=(z-N/2)/(N/2)*S+oz;let d=1;
  for(const s of segs){const v=sdCapsule(px,py,pz,s[0],s[1],s[2]);d=d===1?v:smin(d,v,.006)}
  // pieghe e cuciture leggere
  f[z*N*N+y*N+x]=-d*900+(Math.sin(px*900)*Math.sin(pz*700))*.12}
 mc.update();const cnt=mc.count;const pos=mc.geometry.attributes.position.array.slice(0,cnt*3),nor=mc.geometry.attributes.normal.array.slice(0,cnt*3);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));
 g.scale(S,S,S);g.translate(0,0,oz);// da -1..1 a metri
 const n=g.attributes.normal;for(let i=0;i<n.count;i++){const v=new THREE.Vector3(n.getX(i),n.getY(i),n.getZ(i)).normalize();n.setXYZ(i,v.x,v.y,v.z)}
 if(window.__flipw){const p=g.attributes.position.array,nn=n.array;for(let i=0;i<p.length;i+=9){for(let k=0;k<3;k++){let a=p[i+3+k];p[i+3+k]=p[i+6+k];p[i+6+k]=a;a=nn[i+3+k];nn[i+3+k]=nn[i+6+k];nn[i+6+k]=a}}}
 g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(cnt*2),2));mc.geometry.dispose();return g}
let GLOVE_M=null;
function gloveMats(){if(GLOVE_M)return GLOVE_M;const lea=texMat('fabric_leather_02',{rep:1,color:'#e8d0b4',rough:.8});const glove=lea.clone();glove.side=THREE.FrontSide;glove.map=lea.map;glove.normalMap=lea.normalMap;glove.roughnessMap=lea.roughnessMap;triplanar(glove,7);
 const palm=texMat('brown_leather',{rep:1,color:'#c09a78'}).clone();triplanar(palm,9);
 const cuff=texMat('fabric_leather_02',{rep:2,rx:2,color:'#e8dcc8',side:THREE.DoubleSide});
 const sleeveG=texMat('cotton_jersey',{rep:3,color:'#6a7848'});const sleeveB=texMat('cotton_jersey',{rep:3,color:'#8a6a48'});const skin=new THREE.MeshStandardMaterial({color:'#e0a888',roughness:.55});
 return GLOVE_M={glove,palm,cuff,sleeveG,sleeveB,skin}}
const GLOVE_CACHE={};let SLEEVE_G=null;
function sleeveGeo(){if(SLEEVE_G)return SLEEVE_G;const L=1.8,g=new THREE.CylinderGeometry(1,1,L,36,60,true);g.rotateX(Math.PI/2);g.translate(0,0,L/2);const p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(y,x);const u=z/L;let r=.058+.045*Math.min(1,u*3)+.01*Math.sin(z*38+Math.sin(a*2)*2)*Math.min(1,u*5)+.006*Math.sin(a*3+z*12)+.004*Math.sin(a*7-z*20);if(u<.03)r*=.97;p.setXYZ(i,Math.cos(a)*r,Math.sin(a)*r,z)}
 g.computeVertexNormals();return SLEEVE_G=g}
function handModelR(curl,sleeve,opt){opt=opt||{};const key=curl+'|'+(opt.spread||0)+'|'+(opt.thumb||0);const Gm=gloveMats(),g=new THREE.Group();
 let geo=GLOVE_CACHE[key];if(!geo){geo=gloveGeo(curl,opt.spread,opt.thumb);GLOVE_CACHE[key]=geo}
 if(geo){const m=new THREE.Mesh(geo,Gm.glove);g.add(m)}
 // polsino largo (guanto da lavoro) e manica
 const cf=new THREE.Mesh(new THREE.CylinderGeometry(.043,.034,.12,28,3,false),Gm.glove);cf.rotation.x=-Math.PI/2;cf.position.z=.14;g.add(cf);
 const hem=new THREE.Mesh(new THREE.TorusGeometry(.047,.004,8,28),texMat('brown_leather',{color:'#8a6040'}));hem.position.z=.2;hem.scale.setScalar(.9);g.add(hem);
 
 const sl=new THREE.Mesh(sleeveGeo(),sleeve==='b'?Gm.sleeveB:Gm.sleeveG);sl.position.z=.22;g.add(sl);
 const roll=new THREE.Mesh(new THREE.TorusGeometry(.058,.016,10,28),sleeve==='b'?Gm.sleeveB:Gm.sleeveG);roll.position.z=.255;roll.scale.set(1,1,1.4);g.add(roll);
 g.traverse(o=>{if(o.isMesh)o.castShadow=false});return g}
/* ---------- attrezzi ---------- */
function woodMat(c){return texMat('rough_wood',{rep:1,rx:.3,ry:1.4,color:c||'#e8a868'})}
function rustMat(c){return texMat('rusty_metal_02',{rep:.5,metal:1,color:c||'#c8c8c8'})}
function handleGeo(len,r0,r1){const pts=[];for(let i=0;i<=24;i++){const t=i/24,y=t*len;let r=lerp(r0,r1,t);if(t>.96)r*=Math.sqrt(Math.max(0,1-Math.pow((t-.96)/.04,2)))*.6+.4;pts.push(new THREE.Vector2(r,y))}pts.push(new THREE.Vector2(0,len));const g=new THREE.LatheGeometry(pts,20);return g}
function rivet(x,y,z,r){const s=new THREE.Mesh(new THREE.SphereGeometry(r||.0045,8,6,0,Math.PI*2,0,Math.PI/2),rustMat('#9a9a9a'));s.position.set(x,y,z);return s}
function pitchforkR(){const g=new THREE.Group();const wood=woodMat('#e8b480'),rust=rustMat();
 const h=new THREE.Mesh(handleGeo(1.0,.0185,.0165),wood);h.rotation.x=-Math.PI/2;h.position.z=.2;g.add(h);// manico verso -z
 const fer=new THREE.Mesh(new THREE.CylinderGeometry(.021,.019,.1,18),rust);fer.rotation.x=Math.PI/2;fer.position.z=-.82;g.add(fer);
 const neck=new THREE.Mesh(taperTube([[0,0,-.86],[0,0,-.9],[0,.003,-.93]],.017,.012,8,12),rust);g.add(neck);
 for(const s of[-1,1])g.add(rivet(s*.021,0,-.8,.004));g.children[g.children.length-1].rotation.z=Math.PI/2;
 const bar=new THREE.Mesh(taperTube([[-.075,.01,-.945],[-.04,.004,-.94],[0,.002,-.935],[.04,.004,-.94],[.075,.01,-.945]],.0085,.0085,16,8),rust);g.add(bar);
 for(let i=0;i<4;i++){const x=-.075+i*.05;const t=new THREE.Mesh(taperTube([[x,.01,-.945],[x*1.02,.02,-1.0],[x*1.04,.03,-1.12],[x*1.05,.05,-1.25]],.0075,.0022,14,8),rust);g.add(t)}
 const dirt=new THREE.MeshStandardMaterial({color:'#5a3e26',roughness:1});for(let i=0;i<5;i++){const d=new THREE.Mesh(dirtClump(i+3,.008+i%3*.003),dirt);d.position.set(-.07+i*.035,.012,-.95-(i%2)*.04);g.add(d)}
 return g}
function rakeR(){const g=new THREE.Group();const wood=woodMat('#e8c090'),rust=rustMat('#bcbcbc');
 const h=new THREE.Mesh(handleGeo(1.05,.017,.016),wood);h.rotation.x=-Math.PI/2;h.position.z=.2;g.add(h);
 const fer=new THREE.Mesh(new THREE.CylinderGeometry(.02,.018,.09,18),rust);fer.rotation.x=Math.PI/2;fer.position.z=-.88;g.add(fer);g.add(rivet(0,.02,-.88,.004));
 const neck=new THREE.Mesh(taperTube([[0,0,-.92],[0,-.01,-.97],[0,-.035,-1.0],[0,-.06,-1.01]],.013,.011,10,10),rust);g.add(neck);
 const head=new THREE.Mesh(new RoundedBoxGeometry(.32,.022,.026,3,.007),rust);head.position.set(0,-.065,-1.01);g.add(head);
 for(let i=0;i<10;i++){const x=-.145+i*.0322;g.add(new THREE.Mesh(taperTube([[x,-.07,-1.01],[x,-.1,-1.005],[x,-.125,-.99],[x,-.14,-.97]],.0055,.0035,10,7),rust))}
 const dirt=new THREE.MeshStandardMaterial({color:'#6a4a2c',roughness:1});for(let i=0;i<7;i++){const d=new THREE.Mesh(dirtClump(i+11,.009+(i%3)*.004),dirt);d.position.set(-.13+i*.045,-.06,-1.0+(i%2)*.012);d.scale.y=.6;g.add(d)}
 return g}
/* aspiratore stile officina: tamburo arancio, fasce verdi, serbatoio di vetro, tubo corrugato, bocchetta */
function paintWear(base,seed){const t=PT.rusty_metal_02,S=512,c=mk(S,S),g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,S,S);
 if(t&&t.diff&&t.diff.image){g.globalAlpha=.25;g.globalCompositeOperation='multiply';g.drawImage(t.diff.image,0,0,S,S);g.globalCompositeOperation='source-over';g.globalAlpha=1}
 const r=rng(seed);for(let i=0;i<50;i++){g.fillStyle=`rgba(${150+r()*40},${150+r()*40},${150+r()*40},${.5+r()*.4})`;g.beginPath();g.ellipse(r()*S,r()*S,1+r()*7,1+r()*3,r()*3,0,7);g.fill()}
 for(let i=0;i<40;i++){g.fillStyle=`rgba(90,45,15,${.2+r()*.3})`;g.beginPath();g.ellipse(r()*S,r()*S,2+r()*10,1+r()*6,r()*3,0,7);g.fill()}
 const tx=canvasTex(c,true);return new THREE.MeshStandardMaterial({map:tx,normalMap:t&&t.nor,roughnessMap:t&&t.arm,roughness:.85,metalness:.45})}
const PW={};const pw=(c,s)=>PW[c]||(PW[c]=paintWear(c,s||3));
function vacuumR(){const g=new THREE.Group();const orange=pw('#e0a030',3),green=pw('#4a7a3a',5),steel=rustMat('#d0d0d0'),dark=texMat('brown_leather',{color:'#3a3230'}),copper=new THREE.MeshStandardMaterial({color:'#c87a4a',metalness:.9,roughness:.35});
 const drum=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.13,32,1),orange);drum.rotation.x=Math.PI/2;drum.position.z=-.06;g.add(drum);
 for(const z of[-.125,0]){const cap=new THREE.Mesh(new THREE.SphereGeometry(.075,32,16,0,Math.PI*2,0,Math.PI/2),orange);cap.rotation.x=z<0?-Math.PI/2:Math.PI/2;cap.scale.y=.35;cap.position.z=z;g.add(cap)}
 for(const z of[-.115,.0]){const b=new THREE.Mesh(new THREE.TorusGeometry(.076,.008,10,36),green);b.position.z=z;g.add(b)}
 for(let i=0;i<8;i++){const a=i/8*6.28;g.add(rivet(Math.cos(a)*.076,Math.sin(a)*.076,-.115,.0035))}
 const tank=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.17,28,1,true),new THREE.MeshPhysicalMaterial({color:'#e8f4f8',roughness:.05,metalness:0,transmission:.85,thickness:.01,transparent:true,opacity:.5,side:THREE.DoubleSide}));tank.rotation.x=Math.PI/2;tank.position.z=.1;g.add(tank);
 const dirtIn=new THREE.Mesh(new THREE.CylinderGeometry(.052,.052,.15,20,1,false,Math.PI*.6,Math.PI*.8),new THREE.MeshStandardMaterial({color:'#5a3c22',roughness:1}));dirtIn.rotation.x=Math.PI/2;dirtIn.rotation.y=Math.PI;dirtIn.position.z=.1;g.add(dirtIn);
 for(let i=0;i<5;i++){const it=new THREE.Mesh(PLANT[1+(i%3)].bulb,PLANT[1+(i%3)].bmat);it.scale.setScalar(.25);it.position.set(-.02+i*.01,-.025+(i%2)*.01,.05+i*.025);it.rotation.set(i,i*2,0);g.add(it)}
 const rear=new THREE.Mesh(new THREE.TorusGeometry(.058,.012,10,32),copper);rear.position.z=.19;g.add(rear);const grill=new THREE.Mesh(new THREE.CircleGeometry(.05,24),copper);grill.position.z=.192;g.add(grill);
 for(let i=0;i<8;i++){const f=new THREE.Mesh(new THREE.BoxGeometry(.006,.044,.004),new THREE.MeshStandardMaterial({color:'#7a4a2a',metalness:.8,roughness:.4}));f.rotation.z=i/8*Math.PI;f.position.z=.196;g.add(f)}
 // manico in alto
 const hd=new THREE.Mesh(taperTube([[0,.072,-.1],[0,.13,-.07],[0,.14,.0],[0,.13,.07],[0,.075,.11]],.012,.012,18,10),orange);g.add(hd);const grip=new THREE.Mesh(new THREE.CylinderGeometry(.017,.017,.09,16),dark);grip.rotation.x=Math.PI/2;grip.position.set(0,.142,0);g.add(grip);
 // manometro
 const gc=mk(128,128),gx=gc.getContext('2d');gx.fillStyle='#f4efe0';gx.beginPath();gx.arc(64,64,62,0,7);gx.fill();gx.lineWidth=14;[['#4ab04a',.75,1.25],['#e8c040',1.25,1.75],['#e04a3a',1.75,2.25]].forEach(([c,a,b])=>{gx.strokeStyle=c;gx.beginPath();gx.arc(64,64,46,a*Math.PI,b*Math.PI);gx.stroke()});gx.strokeStyle='#222';gx.lineWidth=4;gx.beginPath();gx.moveTo(64,64);gx.lineTo(96,40);gx.stroke();
 const gauge=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.01,24),[steel,new THREE.MeshStandardMaterial({map:canvasTex(gc),roughness:.3}),steel]);gauge.rotation.z=Math.PI/2;gauge.rotation.y=0;gauge.position.set(-.078,.01,-.06);gauge.rotation.set(0,0,Math.PI/2);g.add(gauge);
 // motorino sotto
 const eng=new THREE.Mesh(new RoundedBoxGeometry(.07,.06,.08,3,.012),orange);eng.position.set(.0,-.1,.06);g.add(eng);for(let i=0;i<5;i++){const f=new THREE.Mesh(new THREE.BoxGeometry(.072,.004,.012),steel);f.position.set(0,-.085-i*.009,.105);g.add(f)}
 const frame=new THREE.Mesh(taperTube([[-.03,-.07,-.05],[-.03,-.13,-.02],[-.03,-.13,.12],[-.03,-.08,.15]],.006,.006,12,8),steel);g.add(frame);const frame2=frame.clone();frame2.position.x=.06;g.add(frame2);
 // tubo corrugato e bocchetta
 const hosePts=[[0,0,-.13],[0,-.01,-.2],[0,-.03,-.27],[0,-.05,-.33]];const hc=new THREE.CatmullRomCurve3(hosePts.map(p=>new THREE.Vector3(...p)));const hose=new THREE.TubeGeometry(hc,60,1,16,false);{const p=hose.attributes.position,uv=hose.attributes.uv,tmp=new THREE.Vector3();for(let i=0;i<p.count;i++){const t=uv.getX(i),c=hc.getPointAt(t);tmp.fromBufferAttribute(p,i).sub(c);tmp.multiplyScalar(.036+.004*Math.cos(t*60*Math.PI));p.setXYZ(i,c.x+tmp.x,c.y+tmp.y,c.z+tmp.z)}hose.computeVertexNormals()}
 g.add(new THREE.Mesh(hose,new THREE.MeshStandardMaterial({color:'#2a2624',roughness:.6})));
 const ring=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.03,24),steel);ring.rotation.x=Math.PI/2;ring.position.set(0,-.05,-.34);g.add(ring);
 {const pr=[];for(let i=0;i<=20;i++){const u=i/20;pr.push(new THREE.Vector2(.042+.06*Math.pow(u,2.2),u*.13))}const bell=new THREE.LatheGeometry(pr,40);const nm=orange.clone();nm.side=THREE.DoubleSide;const noz=new THREE.Mesh(bell,nm);noz.rotation.x=-Math.PI/2;noz.position.set(0,-.05,-.35);g.add(noz);
  const lip=new THREE.Mesh(new THREE.TorusGeometry(.102,.007,10,48),steel);lip.position.set(0,-.05,-.48);g.add(lip);
  for(let i=0;i<4;i++){const a=i/4*Math.PI*2+Math.PI/4;const pts=[];for(let k=0;k<=8;k++){const u=k/8,r=.042+.06*Math.pow(u,2.2)+.003;pts.push([Math.cos(a)*r,-.05+Math.sin(a)*r,-.35-u*.13])}const st=new THREE.Mesh(taperTube(pts,.006,.006,10,4),steel);st.scale.set(1,1,1);g.add(st);g.add(rivet(Math.cos(a)*.1,-.05+Math.sin(a)*.1,-.47,.004))}}
 return g}
/* lanciazolle a molla */
function launcherR(){const g=new THREE.Group();const yel=pw('#d8b030',7),grn=pw('#4a6e3a',9),red=pw('#b8503a',11),steel=rustMat('#c8c8c8'),brass=new THREE.MeshStandardMaterial({color:'#c8a050',metalness:.9,roughness:.3}),wood=woodMat('#a86a3a');
 const body=new THREE.Mesh(new RoundedBoxGeometry(.07,.07,.32,3,.012),yel);body.position.set(0,0,0);g.add(body);
 const base=new THREE.Mesh(new RoundedBoxGeometry(.05,.03,.3,2,.008),grn);base.position.set(0,-.045,0);g.add(base);
 const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.28,24),steel);barrel.rotation.x=Math.PI/2;barrel.position.set(0,.06,-.06);g.add(barrel);
 const coil=[];for(let i=0;i<=160;i++){const t=i/160,a=t*Math.PI*2*12;coil.push(new THREE.Vector3(Math.cos(a)*.034,.06+Math.sin(a)*.034,.08-t*.2))}const spring=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil),400,.0045,6,false),steel);g.add(spring);
 const muz=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.03,24),red);muz.rotation.x=Math.PI/2;muz.position.set(0,.06,-.2);g.add(muz);
 // pala davanti con la zolla e il germoglio
 const scm=steel.clone();scm.side=THREE.DoubleSide;const sc=new THREE.Mesh(new THREE.CylinderGeometry(.062,.05,.15,20,1,true,-Math.PI/2,Math.PI),scm);sc.rotation.x=Math.PI/2;sc.position.set(0,.06,-.29);g.add(sc);const scb=new THREE.Mesh(new THREE.CircleGeometry(.05,20,0,Math.PI),scm);scb.rotation.z=Math.PI;scb.position.set(0,.06,-.215);g.add(scb);const scr=new THREE.Mesh(new THREE.TorusGeometry(.062,.004,6,20,Math.PI),steel);scr.rotation.z=Math.PI;scr.position.set(0,.06,-.365);g.add(scr);
 const clod=new THREE.Mesh(dirtClump(21,.05),(()=>{const m=new THREE.MeshStandardMaterial({map:PT.farm_soil.diff,normalMap:PT.farm_soil.nor,roughnessMap:PT.farm_soil.arm,color:'#d0b498',roughness:1});triplanar(m,6);return m})());clod.position.set(0,.05,-.3);clod.scale.set(.95,.7,1.2);g.add(clod);
 const spr=new THREE.Mesh(PLANT[1].leaves,PLANT[1].lmat);spr.scale.setScalar(.16);spr.position.set(0,.075,-.3);g.add(spr);
 // ingranaggi, manovella, manometro
 const gearS=new THREE.Shape();const T_=14;for(let i=0;i<T_*2;i++){const a=i/(T_*2)*Math.PI*2,r=i%2?.028:.034;const x=Math.cos(a)*r,y=Math.sin(a)*r;if(i)gearS.lineTo(x,y);else gearS.moveTo(x,y)}const gearG=new THREE.ExtrudeGeometry(gearS,{depth:.008,bevelEnabled:false});
 const gear=new THREE.Mesh(gearG,brass);gear.rotation.y=Math.PI/2;gear.position.set(.04,.04,.1);g.add(gear);const gear2=new THREE.Mesh(gearG,brass);gear2.scale.setScalar(.7);gear2.rotation.y=Math.PI/2;gear2.position.set(.04,.0,.07);g.add(gear2);
 const crank=new THREE.Mesh(taperTube([[.045,.04,.1],[.06,.09,.12],[.065,.12,.12]],.005,.005,8,6),steel);g.add(crank);const knob=new THREE.Mesh(new THREE.CylinderGeometry(.009,.009,.04,10),red);knob.rotation.z=Math.PI/2;knob.position.set(.08,.12,.12);g.add(knob);
 const gauge=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,.012,20),brass);gauge.rotation.z=Math.PI/2;gauge.position.set(.04,.03,-.04);g.add(gauge);
 // tramoggia con le zolle
 const hop=new THREE.Mesh(new RoundedBoxGeometry(.05,.04,.07,2,.006),red);hop.position.set(-.05,-.03,-.02);g.add(hop);for(let i=0;i<4;i++){const c=new THREE.Mesh(dirtClump(30+i,.012),clod.material);c.position.set(-.05+(i%2)*.012-.006,-.008,-.04+i*.012);g.add(c)}
 // impugnature di legno
 {const gr=new THREE.Mesh(new RoundedBoxGeometry(.034,.13,.045,3,.012),wood);gr.position.set(0,-.09,.15);gr.rotation.x=-.55;g.add(gr);const fg=new THREE.Mesh(new RoundedBoxGeometry(.05,.03,.16,3,.01),wood);fg.position.set(0,-.072,-.08);g.add(fg)}
 const lever=new THREE.Mesh(taperTube([[0,.04,.16],[0,.1,.14],[0,.12,.05]],.006,.006,8,6),steel);g.add(lever);
 for(let i=0;i<6;i++)g.add(rivet(.036,(i%2)*.03-.015,-.12+i*.05,.004));
 return g}
/* boomerang di legno con fasce di metallo, punte e gemma */
function boomerangR(){const g=new THREE.Group();const cl=new THREE.QuadraticBezierCurve(new THREE.Vector2(-.3,-.12),new THREE.Vector2(0,.2),new THREE.Vector2(.3,-.12));const N=40,L=[],Rr=[];
 for(let i=0;i<=N;i++){const t=i/N,p=cl.getPoint(t),d=cl.getTangent(t),n=new THREE.Vector2(-d.y,d.x);const w=.034*(1-Math.pow(Math.abs(t-.5)*2,4)*.35);L.push(p.clone().add(n.clone().multiplyScalar(w)));Rr.push(p.clone().sub(n.clone().multiplyScalar(w)))}
 const s=new THREE.Shape(L);for(let i=N;i>=0;i--)s.lineTo(Rr[i].x,Rr[i].y);
 const geo=new THREE.ExtrudeGeometry(s,{depth:.022,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:3,curveSegments:24});geo.translate(0,0,-.011);
 // texture: legno + decori dipinti
 const S=1024,c=mk(S,S),x=c.getContext('2d');const wi=PT.wood_table_worn&&PT.wood_table_worn.diff.image;if(wi){x.drawImage(wi,0,0,S,S)}else{x.fillStyle='#8a5a32';x.fillRect(0,0,S,S)}
 x.globalCompositeOperation='multiply';x.fillStyle='#e0a070';x.fillRect(0,0,S,S);x.globalCompositeOperation='source-over';
 const toPx=(px,py)=>[(px+.35)/.7*S,(1-(py+.4)/.6)*S];x.lineWidth=10;x.lineCap='round';x.lineWidth=12;x.strokeStyle='rgba(226,190,60,.92)';
 for(const[a,b]of[[-.2,-.02],[.2,-.02]]){const[px,py]=toPx(a,b);x.beginPath();for(let i=0;i<60;i++){const t=i/60*Math.PI*3.2,r=10+i*.75;x.lineTo(px+Math.cos(t)*r,py+Math.sin(t)*r)}x.stroke()}
 x.strokeStyle='rgba(80,150,70,.85)';x.lineWidth=16;{x.beginPath();for(let i=0;i<=30;i++){const p=cl.getPoint(i/30);const[px,py]=toPx(p.x,p.y);if(i)x.lineTo(px,py);else x.moveTo(px,py)}x.stroke()}
 const tx=canvasTex(c);tx.repeat.set(1/.7,1/.6);tx.offset.set(.35/.7,.4/.6);tx.wrapS=tx.wrapT=THREE.ClampToEdgeWrapping;
 const wm=new THREE.MeshStandardMaterial({map:tx,normalMap:PT.wood_table_worn&&PT.wood_table_worn.nor,roughness:.75});const b=new THREE.Mesh(geo,wm);g.add(b);
 const met=rustMat('#b8b8b8');const band=(px,py,ang,w)=>{const m=new THREE.Mesh(new RoundedBoxGeometry(w||.03,.085,.042,2,.004),met);m.position.set(px,py,0);m.rotation.z=ang;g.add(m);for(const s of[-1,1]){const r=rivet(px,py,s*.022,.0045);r.rotation.x=s>0?Math.PI/2:-Math.PI/2;g.add(r)}};
 {const bp=t=>{const p=cl.getPoint(t),d=cl.getTangent(t);return[p.x,p.y,Math.atan2(d.y,d.x)+Math.PI/2]};for(const[tt,w]of[[.08,.05],[.36,.025],[.64,.025],[.92,.05]]){const[x_,y_,a_]=bp(tt);band(x_,y_,a_,w)}}
 for(const tt of[.03,.07,.11,.89,.93,.97]){const p=cl.getPoint(tt),d=cl.getTangent(tt),n=new THREE.Vector2(d.y,-d.x);const sp=new THREE.Mesh(new THREE.ConeGeometry(.007,.028,8),met);sp.position.set(p.x+n.x*.04,p.y+n.y*.04,0);sp.rotation.z=Math.atan2(n.y,n.x)-Math.PI/2;g.add(sp)}
 const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.022,0),new THREE.MeshPhysicalMaterial({color:'#6ae04a',emissive:C3('#2a8a10'),emissiveIntensity:.7,roughness:.05,metalness:.1,transmission:.3,thickness:.02}));gem.scale.set(1,1.4,.5);gem.position.set(0,.04,.024);g.add(gem);
 const bez=new THREE.Mesh(new THREE.TorusGeometry(.026,.005,6,16),new THREE.MeshStandardMaterial({color:'#c8a050',metalness:.9,roughness:.3}));bez.scale.set(1,1.4,1);bez.position.set(0,.04,.022);g.add(bez);
 return g}
