/* ===================== MODELLI 3D ===================== */
const C3=h=>new THREE.Color(h);
function vcol(geo,fn){const p=geo.attributes.position,n=p.count,a=new Float32Array(n*3),c=new THREE.Color();for(let i=0;i<n;i++){fn(c,p.getX(i),p.getY(i),p.getZ(i),i);a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}geo.setAttribute('color',new THREE.BufferAttribute(a,3));return geo}
function solid(geo,hex){const c=C3(hex);return vcol(geo,o=>o.copy(c))}
function strip(geo){/* tieni solo position, normal, uv, color per poter unire */for(const k of Object.keys(geo.attributes))if(!['position','normal','uv','color'].includes(k))geo.deleteAttribute(k);if(!geo.attributes.uv){geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count*2),2))}if(!geo.attributes.color){geo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count*3).fill(1),3))}return geo.index?geo.toNonIndexed():geo}
function merge(list){return mergeGeometries(list.map(strip),false)}
const M={};
function mats(){
 M.vc=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:0});
 M.vcFlat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:0,flatShading:true});
 M.leaf=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,metalness:0,side:THREE.DoubleSide});
 M.gold=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.75,emissive:C3('#5a3a00'),emissiveIntensity:.35});
 M.dark=new THREE.MeshStandardMaterial({color:'#2a2430',roughness:.6});
 M.metal=new THREE.MeshStandardMaterial({color:'#a8aeb6',roughness:.42,metalness:.85});
 M.eye=new THREE.MeshStandardMaterial({color:'#8fffd0',emissive:C3('#5fffc0'),emissiveIntensity:1.6});
 M.rune=new THREE.MeshStandardMaterial({color:'#8fe3ff',emissive:C3('#4fc8ff'),emissiveIntensity:2.2});
 M.runeOff=new THREE.MeshStandardMaterial({color:'#4a4656',roughness:.9});
 M.wood=PT.brown_planks_05?new THREE.MeshStandardMaterial({map:PT.brown_planks_05.diff,normalMap:PT.brown_planks_05.nor,color:'#c89868',roughness:.85}):new THREE.MeshStandardMaterial({map:canvasTex(woodCanvas('#a8743e',3),true),roughness:.85});
 M.woodDark=PT.brown_planks_05?new THREE.MeshStandardMaterial({map:PT.brown_planks_05.diff,normalMap:PT.brown_planks_05.nor,color:'#8a6040',roughness:.9}):new THREE.MeshStandardMaterial({map:canvasTex(woodCanvas('#7a4e2a',4),true),roughness:.9});
 M.water=new THREE.MeshStandardMaterial({color:'#3f9ad6',roughness:.08,metalness:.1,transparent:true,opacity:.82});
 M.glass=new THREE.MeshStandardMaterial({color:'#9ad6ff',roughness:.1,metalness:.3,emissive:C3('#203040'),emissiveIntensity:.4});
}
/* ---------- foglia piegata ---------- */
function leafGeo(len,wid,bend,seg,c0,c1,jag){const g=new THREE.PlaneGeometry(1,1,2,seg),p=g.attributes.position,a=C3(c0),b=C3(c1);
 for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getY(i)+.5;const w=Math.pow(Math.sin(Math.PI*Math.min(1,v*1.05+.02)),.7)*wid*(jag?(1+.35*Math.sin(v*40)):1);
  p.setXYZ(i,u*w,v*len,bend*v*v*len+(u===0?-.004:0))}
 g.computeVertexNormals();vcol(g,(c,x,y)=>c.copy(a).lerp(b,clamp(y/len,0,1)));return g}
function rosette(n,len,wid,tilt0,tilt1,bend,c0,c1,seed,jag){const r=rng(seed),list=[];
 for(let i=0;i<n;i++){const l=len*(.8+r()*.35),g=leafGeo(l,wid*(.85+r()*.3),bend,5,c0,c1,jag);g.rotateX(-(tilt0+r()*(tilt1-tilt0)));g.rotateY(i/n*Math.PI*2+r()*.5);list.push(g)}return merge(list)}
function lathe(pts,seg){return new THREE.LatheGeometry(pts.map(([x,y])=>new THREE.Vector2(x,y)),seg||14)}
const BULB={
 tonda:[[0,-.2],[.01,-.15],[.035,-.1],[.068,-.05],[.085,-.005],[.08,.035],[.055,.065],[.022,.082],[0,.086]],
 cipolla:[[0,-.075],[.03,-.07],[.068,-.035],[.082,.005],[.066,.045],[.032,.085],[.014,.115],[0,.12]],
 lunga:[[0,-.34],[.008,-.27],[.02,-.17],[.035,-.07],[.048,.01],[.046,.045],[.024,.064],[0,.068]],
};
const PLANT_BMAT=[],PLANT_LMAT=[];const PLANT=[];// per tipo: {leaves,bulb,hairs,top,lmat,bmat}
function leafPlane(len,wid,bend,c0,c1,twist){const seg=6,g=new THREE.PlaneGeometry(wid,len,2,seg);g.translate(0,len/2,0);const p=g.attributes.position,a=C3(c0),b=C3(c1);
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),v=y/len;p.setXYZ(i,x,y*(1-v*.15),bend*v*v*len+Math.abs(x)*.25*(1-v)+(twist||0)*x*v)}g.computeVertexNormals();vcol(g,(c,x,y)=>c.copy(a).lerp(b,clamp(y/len,0,1)));return g}
function rosette2(n,len,wid,tilt0,tilt1,bend,c0,c1,seed){const r=rng(seed),list=[];
 for(let i=0;i<n;i++){const l=len*(.78+r()*.4),g=leafPlane(l,wid*(.85+r()*.3),bend*(.8+r()*.4),c0,c1,(r()-.5)*.6);g.rotateX(-(tilt0+r()*(tilt1-tilt0)));g.rotateY(i/n*Math.PI*2+r()*.6);list.push(g)}return merge(list)}
const BTEX={};
function buildPlants(){BTEX.bulb=canvasTex(bulbTexture(5),true);
 for(let z=1;z<VEG.length;z++){const v=VEG[z],seed=z*17;let leaves,bulb,top;const cb=C3(v.bulb),ct=C3(v.top);
 const lmat=new THREE.MeshStandardMaterial({map:canvasTex(leafTexture(v.lk,seed,v.vein)),alphaTest:.45,side:THREE.DoubleSide,vertexColors:true,roughness:.45,emissive:C3('#1a3a08'),emissiveIntensity:.35});
 const bmat=v.gold?new THREE.MeshStandardMaterial({vertexColors:true,map:BTEX.bulb,roughness:.25,metalness:.8,emissive:C3('#5a3a00'),emissiveIntensity:.3}):new THREE.MeshStandardMaterial({vertexColors:true,map:BTEX.bulb,roughness:.5});
 if(v.shape==='patata'){bulb=new THREE.SphereGeometry(.08,16,12);bulb.scale(1.2,.85,.95);const p=bulb.attributes.position;for(let i=0;i<p.count;i++){const k=1+(hash2(Math.round(p.getX(i)*300),Math.round(p.getY(i)*300+p.getZ(i)*100))-.5)*.1;p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k)}bulb.computeVertexNormals();
  vcol(bulb,(c)=>c.copy(cb));top=.04;
  leaves=merge([rosette2(9,.26,.17,.75,1.15,.1,v.leaf,v.leaf2,seed),rosette2(6,.22,.15,.3,.55,.08,v.leaf,v.leaf2,seed+1).translate(0,.05,0)])}
 else{const prof=BULB[v.shape];bulb=lathe(prof,22);top=prof[prof.length-1][1];var bulbLo=lathe(prof,9);
  vcol(bulbLo,(c,x,y)=>{const t=clamp(y/.07,0,1);c.copy(cb).lerp(ct,Math.pow(t,.7))});
  vcol(bulb,(c,x,y)=>{const t=clamp((y-(v.shape==='lunga'?-.02:.0))/.07,0,1);c.copy(cb).lerp(ct,v.shape==='tonda'?Math.pow(t,.7):t*.6)});
  if(v.shape==='cipolla'){const tubes=[];const r=rng(seed);for(let i=0;i<7;i++){const h=.36+r()*.16,g=new THREE.CylinderGeometry(.007,.013,h,7,5);g.translate(0,h/2,0);const p=g.attributes.position;for(let k=0;k<p.count;k++){const y=p.getY(k);p.setX(k,p.getX(k)+y*y*.55*Math.cos(i*1.1));p.setZ(k,p.getZ(k)+y*y*.55*Math.sin(i*1.1))}g.computeVertexNormals();vcol(g,(c,x,y)=>c.copy(C3(v.leaf)).lerp(C3(v.leaf2),y/h));g.rotateY(i);tubes.push(g)}leaves=merge(tubes);lmat.map=null;lmat.alphaTest=0}
  else if(v.shape==='lunga')leaves=rosette2(7,.4,.16,.15,.45,.1,v.leaf,v.leaf2,seed);
  else if(z===3)leaves=rosette2(6,.36,.2,.45,.9,.16,v.leaf,v.leaf2,seed);
  else leaves=rosette2(z===2?6:7,z===2?.3:.36,z===2?.15:.2,.5,1.0,.18,v.leaf,v.leaf2,seed)}
 bulb.translate(0,-top,0);if(typeof bulbLo!=='undefined'&&bulbLo)bulbLo.translate(0,-top,0);
 if(false&&ASSET[z===5?'sweet_potato':'yellow_onion']){const pp=partsOf(z===5?'sweet_potato':'yellow_onion')[0];const g=pp.geo.clone();g.computeBoundingBox();const bb=g.boundingBox,sz=bb.getSize(new THREE.Vector3());const sc=(z===5?.2:.15)/Math.max(sz.x,sz.y,sz.z);g.translate(-(bb.min.x+bb.max.x)/2,-bb.max.y,-(bb.min.z+bb.max.z)/2);g.scale(sc,sc,sc);if(z===5)g.rotateZ(1.3);g.translate(0,.03,0);bulb=g;vcol(bulb,c=>c.setRGB(1,1,1));PLANT_BMAT[z]=pp.mat}
 // radichette per quando è fuori dalla terra
 const hl=[];const rr=rng(seed+3);const bot=v.shape==='patata'?-.07:BULB[v.shape][0][1]-top;for(let i=0;i<7;i++){const l=.04+rr()*.07,g=new THREE.CylinderGeometry(.0018,.0012,l,3);g.translate(0,-l/2,0);g.rotateZ((rr()-.5)*1.6);g.rotateY(rr()*6.28);g.translate(0,bot*(.35+rr()*.6),0);solid(g,'#c8b090');hl.push(g)}
 const SCAN=['celandine_01',1,2.6];
 if(SCAN){const pl=splitCached(SCAN[0]);const p=pl[SCAN[1]]||pl[0];if(p){leaves=p.geo.clone();leaves.scale(SCAN[2],SCAN[2],SCAN[2]);leaves.translate(0,-.012,0);if(!leaves.attributes.color)vcol(leaves,c=>c.setRGB(1,1,1));
  const sm=p.mat.clone();sm.side=THREE.DoubleSide;sm.vertexColors=false;if(z===3)sm.color=new THREE.Color('#ffd8d8');if(z===7)sm.color=new THREE.Color('#fff2a0');if(z===2)sm.color=new THREE.Color('#e8ffd8');lmat.dispose();PLANT_LMAT[z]=sm}}
 {const sp=partsOf('sweet_potato')[0];if(sp&&sp.mat.normalMap&&!PLANT_BMAT[z]){bmat.normalMap=sp.mat.normalMap;bmat.normalScale=new THREE.Vector2(1,1);bmat.roughness=.68;if(sp.mat.roughnessMap){bmat.roughnessMap=sp.mat.roughnessMap}}}
 PLANT[z]={leaves,bulb,bulbLo:(typeof bulbLo!=='undefined'?bulbLo:null),hairs:merge(hl),top,lmat:PLANT_LMAT[z]||lmat,bmat:PLANT_BMAT[z]||bmat}}}
const SPLITC={};function splitCached(n){return SPLITC[n]||(SPLITC[n]=splitModel(n,.03))}
function itemMesh(z){const P_=PLANT[z],g=new THREE.Group();const b=new THREE.Mesh(P_.bulb,P_.bmat),l=new THREE.Mesh(P_.leaves,P_.lmat),h=new THREE.Mesh(P_.hairs,M.vc);l.scale.setScalar(.8);g.add(b,l,h);g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
/* ---------- alberi ---------- */
function blob(r,det,seed,amp,smooth){let g=new THREE.IcosahedronGeometry(r,det);if(smooth){g.deleteAttribute('normal');g.deleteAttribute('uv');g=mergeVertices(g)}const p=g.attributes.position,rr=rng(seed),v=new THREE.Vector3();const map=new Map();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const key=v.x.toFixed(3)+v.y.toFixed(3)+v.z.toFixed(3);let k=map.get(key);if(k==null){k=1+(rr()-.5)*amp;map.set(key,k)}p.setXYZ(i,v.x*k,v.y*k,v.z*k)}g.computeVertexNormals();return g}
function treeGeo(kind,seed){const r=rng(seed),parts=[];const bark=C3('#6b4426'),bark2=C3('#8a5a36');
 const h=kind==='pino'?1.6:1.4+r()*.6;const tr=new THREE.CylinderGeometry(.09,.16,h,7,3);tr.translate(0,h/2,0);vcol(tr,(c,x,y)=>c.copy(bark).lerp(bark2,(x+.16)*2.5));parts.push(tr);
 if(kind==='pino'){for(let i=0;i<4;i++){const rad=1.15-i*.24,ch=1.1-i*.12,co=new THREE.ConeGeometry(rad,ch,9,2);co.translate(0,h*.55+i*.62+ch/2,0);const a=C3('#1f5a34'),b=C3('#3d8f55');vcol(co,(c,x,y)=>c.copy(a).lerp(b,clamp((y-h*.55-i*.62)/ch,0,1)*.9+hash2(Math.round(x*50),Math.round(y*50))*.12));parts.push(co)}}
 else{const g1=C3(kind==='frutto'?'#3f8a35':'#2f7a2f'),g2=C3(kind==='frutto'?'#7ccc4c':'#6cbf45');const n=4+Math.floor(r()*3);
  for(let i=0;i<n;i++){const rad=.55+r()*.4,b=blob(rad,2,seed+i,.22,true),a=i/n*6.28;b.translate(Math.cos(a)*.45*(i?1:0),h+.3+r()*.5+(i?0:.35),Math.sin(a)*.45*(i?1:0));
   vcol(b,(c,x,y,z)=>{c.copy(g1).lerp(g2,clamp((y-h)/1.4,0,1));c.offsetHSL(0,0,(hash2(Math.round(x*9),Math.round(z*9+y*7))-.5)*.06)});parts.push(b)}
  if(kind==='frutto'){for(let i=0;i<9;i++){const s=new THREE.SphereGeometry(.07,7,5),a=r()*6.28,y=h+.2+r()*.9;s.translate(Math.cos(a)*.75,y,Math.sin(a)*.75);solid(s,r()<.5?'#e8473a':'#ff8a3d');parts.push(s)}}}
 return merge(parts)}
function rockGeo(seed,s){const g=blob(1,1,seed,.45);g.scale(s,s*.7,s);g.translate(0,s*.35,0);const a=C3('#8a8076'),b=C3('#a89c90');vcol(g,(c,x,y)=>c.copy(a).lerp(b,clamp(y/s,0,1)));return g}
/* ---------- robot ---------- */
const PAINT={};function paintMat(col){if(PAINT[col])return PAINT[col];const S=256,c=mk(S,S),g=c.getContext('2d'),r=rng(col.length*7);g.fillStyle=col;g.fillRect(0,0,S,S);
 for(let i=0;i<900;i++){g.fillStyle=`rgba(0,0,0,${r()*.05})`;g.fillRect(r()*S,r()*S,2+r()*6,1+r()*3)}for(let i=0;i<60;i++){g.fillStyle=`rgba(200,200,210,${.3+r()*.4})`;g.fillRect(r()*S,r()*S,1+r()*3,1)}
 for(let i=0;i<14;i++){const x=r()*S;const gr=g.createLinearGradient(0,0,0,S);gr.addColorStop(0,'rgba(60,40,20,0)');gr.addColorStop(1,'rgba(60,40,20,.25)');g.fillStyle=gr;g.fillRect(x,S*.5,3+r()*8,S*.5)}
 const t=canvasTex(c,true);const rg=mk(64,64),rx=rg.getContext('2d');for(let i=0;i<64*64;i++){const v=110+r()*90;rx.fillStyle=`rgb(${v},${v},${v})`;rx.fillRect(i%64,Math.floor(i/64),1,1)}const rt=canvasTex(rg,true);rt.colorSpace=THREE.NoColorSpace;
 return PAINT[col]=new THREE.MeshStandardMaterial({map:t,roughnessMap:rt,roughness:.75,metalness:.35})}
const ROBOT_COL=[['#ff5a4a','#b8302a'],['#4a9cff','#2a5fae'],['#ffc23a','#c08a1a']];

function robotModel(k){const grp=new THREE.Group(),col=ROBOT_COL[k];
 const body=new THREE.Mesh(new RoundedBoxGeometry(.5,.42,.4,4,.09),paintMat(col[0]));body.position.y=.42;grp.add(body);
 const band=new THREE.Mesh(new RoundedBoxGeometry(.52,.08,.42,2,.03),paintMat(col[1]));band.position.y=.27;grp.add(band);
 const face=new THREE.Mesh(new RoundedBoxGeometry(.34,.2,.04,2,.02),M.dark);face.position.set(0,.47,.2);grp.add(face);
 const e1=new THREE.Mesh(new THREE.BoxGeometry(.05,.07,.02),M.eye),e2=e1.clone();e1.position.set(-.07,.48,.225);e2.position.set(.07,.48,.225);grp.add(e1,e2);grp.userData.eyes=[e1,e2];
 const ant=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.16,5),M.metal);ant.position.set(0,.7,0);grp.add(ant);const tip=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),new THREE.MeshStandardMaterial({color:col[0],emissive:C3(col[0]),emissiveIntensity:.8}));tip.position.set(0,.79,0);grp.add(tip);
 const wg=new THREE.CylinderGeometry(.09,.09,.07,12);wg.rotateZ(Math.PI/2);const wm=new THREE.MeshStandardMaterial({color:'#2a2430',roughness:.7});
 const wheels=[];for(const[x,z]of[[-.24,.13],[.24,.13],[-.24,-.13],[.24,-.13]]){const w=new THREE.Mesh(wg,wm);w.position.set(x,.1,z);grp.add(w);wheels.push(w)}grp.userData.wheels=wheels;
 if(k===0){const arms=[];for(const s of[-1,1]){const a=new THREE.Group();const arm=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.25,6),M.metal);arm.rotation.z=Math.PI/2;arm.position.x=s*.12;a.add(arm);
   const cl1=new THREE.Mesh(new THREE.BoxGeometry(.03,.12,.03),M.metal);cl1.position.set(s*.25,.05,0);const cl2=cl1.clone();cl2.position.set(s*.25,-.05,0);a.add(cl1,cl2);a.position.set(s*.25,.42,.05);grp.add(a);arms.push(a)}grp.userData.arms=arms}
 if(k===1){const bk=new THREE.Group();const base=new THREE.Mesh(new THREE.BoxGeometry(.44,.04,.34),M.wood);bk.add(base);for(const[x,z,w,d]of[[0,.17,.44,.03],[0,-.17,.44,.03],[.22,0,.03,.34],[-.22,0,.03,.34]]){const s=new THREE.Mesh(new THREE.BoxGeometry(w,.16,d),M.wood);s.position.set(x,.08,z);bk.add(s)}
  bk.position.y=.64;grp.add(bk);grp.userData.basket=bk}
 if(k===2){const rack=new THREE.Mesh(new THREE.BoxGeometry(.46,.03,.36),M.metal);rack.position.y=.65;grp.add(rack);const cr=crateModel(2);cr.position.y=.67;cr.visible=false;grp.add(cr);grp.userData.crate=cr}
 grp.traverse(o=>{if(o.isMesh){o.castShadow=true}});return grp}
/* ---------- cassetta ---------- */
function crateModel(z){const g=new THREE.Group();for(const[x,y,zz,w,h,d]of[[0,.02,0,.42,.04,.32],[0,.11,.15,.42,.14,.02],[0,.11,-.15,.42,.14,.02],[.2,.11,0,.02,.14,.32],[-.2,.11,0,.02,.14,.32]]){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),M.wood);m.position.set(x,y,zz);g.add(m)}
 const vm=M.vc;for(let i=0;i<6;i++){const b=new THREE.Mesh(PLANT[Math.max(1,z)].bulb,PLANT[Math.max(1,z)].bmat);b.position.set(-.12+(i%3)*.12,.14,(i<3?-.07:.07));b.rotation.set(Math.PI/2+.4,i,0);b.scale.setScalar(.8);g.add(b)}
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
/* ---------- mandragola ---------- */
function mandrakeModel(){const g=new THREE.Group();const body=new THREE.Mesh(lathe([[0,-.18],[.03,-.12],[.07,-.03],[.085,.06],[.075,.14],[.04,.19],[0,.2]],12),new THREE.MeshStandardMaterial({color:'#d8b080',roughness:.8}));body.position.y=.24;g.add(body);
 const lv=new THREE.Mesh(rosette2(6,.26,.12,.1,.45,.15,'#3f9a3f','#8fe06a',5),PLANT[1].lmat);lv.position.y=.43;g.add(lv);
 const eg=new THREE.SphereGeometry(.018,8,6);for(const s of[-1,1]){const e=new THREE.Mesh(eg,M.dark);e.position.set(s*.032,.33,.072);g.add(e)}
 const mo=new THREE.Mesh(new THREE.SphereGeometry(.024,8,6),new THREE.MeshStandardMaterial({color:'#5a1a22'}));mo.scale.set(1,1.4,.5);mo.position.set(0,.27,.078);g.add(mo);
 const lm=new THREE.MeshStandardMaterial({color:'#b88a5a',roughness:.85}),lg=new THREE.CylinderGeometry(.014,.01,.14,5);lg.translate(0,-.07,0);const limbs=[];
 for(const[x,y,rz]of[[-.035,.1,0],[.035,.1,0],[-.08,.27,.6],[.08,.27,-.6]]){const l=new THREE.Mesh(lg,lm);l.position.set(x,y,0);l.rotation.z=rz;g.add(l);limbs.push(l)}g.userData.limbs=limbs;
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
/* ---------- carretto del mercato ---------- */
function cartModel(){const g=new THREE.Group();const box=new THREE.Mesh(new THREE.BoxGeometry(1.3,.45,.8),M.wood);box.position.y=.6;g.add(box);
 const rim=new THREE.Mesh(new THREE.BoxGeometry(1.36,.06,.86),M.woodDark);rim.position.y=.84;g.add(rim);
 const wg=new THREE.CylinderGeometry(.3,.3,.08,16);wg.rotateX(Math.PI/2);for(const x of[-.42,.42]){for(const z of[-.45,.45]){const w=new THREE.Mesh(wg,M.woodDark);w.position.set(x,.3,z);g.add(w)}}
 const r=rng(8);for(let i=0;i<14;i++){const z=1+Math.floor(r()*6),b=itemMesh(z);b.position.set(-.5+r()*1,.86,-.28+r()*.56);b.rotation.set(r()*3,r()*3,r()*3);b.scale.setScalar(1.3);g.add(b)}
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1.3,6),M.woodDark);pole.position.set(.6,1.1,-.35);g.add(pole);
 const sign=new THREE.Mesh(new THREE.CircleGeometry(.24,20),new THREE.MeshStandardMaterial({map:canvasTex(signCanvas()),roughness:.6}));sign.position.set(.6,1.7,-.32);g.add(sign);
 const awn=new THREE.Mesh(new THREE.CylinderGeometry(.72,.72,1.5,16,1,true,0,Math.PI),new THREE.MeshStandardMaterial({map:canvasTex(stripeCanvas()),side:THREE.DoubleSide,roughness:.8}));awn.rotation.z=Math.PI/2;awn.rotation.y=0;awn.scale.set(1,1,.35);awn.position.set(0,1.55,0);
 const sticks=[];for(const x of[-.62,.62])for(const z of[-.38,.38]){const s=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.75,5),M.woodDark);s.position.set(x,1.2,z);g.add(s)}
 g.add(awn);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});return g}
function signCanvas(){const c=mk(64,64),g=c.getContext('2d');g.fillStyle='#f6ead8';g.beginPath();g.arc(32,32,31,0,7);g.fill();g.fillStyle='#ffd23f';g.beginPath();g.arc(32,32,22,0,7);g.fill();g.fillStyle='#c08a1a';g.font='bold 30px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('€',32,34);return c}
function stripeCanvas(){const c=mk(64,64),g=c.getContext('2d');for(let i=0;i<8;i++){g.fillStyle=i%2?'#f6ead8':'#3f9a48';g.fillRect(i*8,0,8,64)}return c}
/* ---------- forziere, pietre, fontane, bersagli, statuine ---------- */
function chestModel(){const g=new THREE.Group();const b=new THREE.Mesh(new THREE.BoxGeometry(.6,.36,.4),M.wood);b.position.y=.18;g.add(b);
 const lidG=new THREE.CylinderGeometry(.2,.2,.6,12,1,false,0,Math.PI);lidG.rotateZ(Math.PI/2);lidG.translate(0,0,0);const lid=new THREE.Mesh(lidG,M.woodDark);const lp=new THREE.Group();lid.position.set(0,0,.2);lp.add(lid);lp.position.set(0,.36,-.2);g.add(lp);g.userData.lid=lp;
 const gm=new THREE.MeshStandardMaterial({color:'#ffd23f',metalness:.7,roughness:.3});for(const x of[-.22,.22]){const s=new THREE.Mesh(new THREE.BoxGeometry(.05,.38,.42),gm);s.position.set(x,.19,0);g.add(s)}const lock=new THREE.Mesh(new THREE.BoxGeometry(.08,.1,.04),gm);lock.position.set(0,.3,.21);g.add(lock);
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function stoneModel(seed){const g=new THREE.Group();const s=new THREE.Mesh(blob(1,1,seed,.25).scale(.22,.75,.16).translate(0,.7,0),new THREE.MeshStandardMaterial({color:'#8a8696',roughness:.95,flatShading:true}));g.add(s);
 const rn=new THREE.Mesh(new THREE.TorusGeometry(.07,.018,6,14),M.runeOff);rn.position.set(0,.85,.16);g.add(rn);g.userData.rune=rn;g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function fountainModel(col){const g=new THREE.Group(),st=new THREE.MeshStandardMaterial({color:'#b8b4c4',roughness:.8});
 const ring=new THREE.Mesh(new THREE.CylinderGeometry(.8,.85,.35,24,1,true),st);ring.position.y=.18;g.add(ring);const rim=new THREE.Mesh(new THREE.TorusGeometry(.8,.07,8,24),st);rim.rotation.x=Math.PI/2;rim.position.y=.35;g.add(rim);
 const wat=new THREE.Mesh(new THREE.CircleGeometry(.78,24),new THREE.MeshStandardMaterial({color:col,roughness:.1,metalness:.2,emissive:C3(col),emissiveIntensity:.35,transparent:true,opacity:.9}));wat.rotation.x=-Math.PI/2;wat.position.y=.28;g.add(wat);g.userData.water=wat;
 const col1=new THREE.Mesh(new THREE.CylinderGeometry(.1,.14,.8,10),st);col1.position.y=.55;g.add(col1);const bowl=new THREE.Mesh(new THREE.SphereGeometry(.28,14,8,0,6.3,0,1.4),st);bowl.rotation.x=Math.PI;bowl.position.y=1.08;g.add(bowl);
 const jet=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),wat.material);jet.position.y=1.12;jet.scale.set(1.6,.4,1.6);g.add(jet);g.userData.jet=jet;
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});return g}
function targetModel(){const g=new THREE.Group();const p=new THREE.Mesh(new THREE.CylinderGeometry(.04,.05,1.3,6),M.woodDark);p.position.y=.65;g.add(p);
 const c=mk(64,64),x=c.getContext('2d');['#e8473a','#fff6ec','#e8473a','#fff6ec','#e8473a'].forEach((col,i)=>{x.fillStyle=col;x.beginPath();x.arc(32,32,31-i*6.5,0,7);x.fill()});
 const d=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,.05,24),[new THREE.MeshStandardMaterial({color:'#f6ead8'}),new THREE.MeshStandardMaterial({map:canvasTex(c)}),new THREE.MeshStandardMaterial({map:canvasTex(c)})]);d.rotation.x=Math.PI/2;d.position.y=1.3;g.add(d);g.userData.disc=d;
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function statueModel(){const g=new THREE.Group();const ped=new THREE.Mesh(new THREE.CylinderGeometry(.13,.15,.18,8),new THREE.MeshStandardMaterial({color:'#9a98a8',roughness:.8}));ped.position.y=.09;g.add(ped);
 const s=new THREE.Mesh(PLANT[7].bulb,PLANT[7].bmat);const sl=new THREE.Mesh(PLANT[7].leaves,PLANT[7].lmat);sl.scale.setScalar(.7);s.add(sl);s.position.y=.4;s.scale.setScalar(1.6);g.add(s);g.userData.spin=s;g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
/* ---------- cascina ---------- */
function houseModel(){const g=new THREE.Group(),W_=5.6,D=4,H_=2.8;
 const pl=new THREE.MeshStandardMaterial({map:PT.plastered_wall.diff,normalMap:PT.plastered_wall.nor,color:'#f4e6cc',roughness:.95});
 const walls=new THREE.Mesh(new THREE.BoxGeometry(W_,H_,D),pl);walls.position.y=H_/2;g.add(walls);
 const base=new THREE.Mesh(new THREE.BoxGeometry(W_+.1,.35,D+.1),new THREE.MeshStandardMaterial({color:'#8a8070',roughness:.9}));base.position.y=.17;g.add(base);
 const rf=new THREE.MeshStandardMaterial({map:PT.clay_roof_tiles.diff,normalMap:PT.clay_roof_tiles.nor,roughness:.85,side:THREE.DoubleSide});
 const half=Math.hypot(D/2+.35,1.3);for(const s of[-1,1]){const r=new THREE.Mesh(new THREE.PlaneGeometry(W_+.6,half),rf);r.rotation.x=-Math.PI/2+s*(Math.PI/2-Math.atan2(1.3,D/2+.35));r.position.set(0,H_+.65,s*(D/4+.17));if(s<0)r.rotation.x=Math.PI/2+Math.atan2(1.3,D/2+.35)-Math.PI;g.add(r)}
 const tri=new THREE.Shape();tri.moveTo(-D/2,0);tri.lineTo(D/2,0);tri.lineTo(0,1.3);const tg=new THREE.ExtrudeGeometry(tri,{depth:W_-.02,bevelEnabled:false});tg.rotateY(Math.PI/2);tg.translate(-(W_-.02)/2,H_,0);g.add(new THREE.Mesh(tg,pl));
 const ch=new THREE.Mesh(new THREE.BoxGeometry(.45,1.2,.45),new THREE.MeshStandardMaterial({color:'#b8a890'}));ch.position.set(1.6,H_+1.2,-.6);g.add(ch);
 const door=new THREE.Mesh(new THREE.BoxGeometry(.9,1.7,.08),M.woodDark);door.position.set(0,.95,D/2+.02);g.add(door);
 for(const x of[-1.8,1.8]){const win=new THREE.Mesh(new THREE.BoxGeometry(.7,.6,.06),M.glass);win.position.set(x,1.55,D/2+.02);g.add(win);
  for(const s of[-1,1]){const sh=new THREE.Mesh(new THREE.BoxGeometry(.32,.66,.05),new THREE.MeshStandardMaterial({color:'#3f7a3a',roughness:.8}));sh.position.set(x+s*.52,1.55,D/2+.04);g.add(sh)}
  const fb=new THREE.Mesh(new THREE.BoxGeometry(.8,.14,.18),M.woodDark);fb.position.set(x,1.17,D/2+.1);g.add(fb);for(let i=0;i<5;i++){const f=new THREE.Mesh(new THREE.SphereGeometry(.055,6,5),new THREE.MeshStandardMaterial({color:['#ff6f91','#ffd23f','#ffffff','#b07aff','#ff6f91'][i]}));f.position.set(x-.3+i*.15,1.3,D/2+.12);g.add(f)}}
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});return g}
/* ---------- mani e attrezzi (in prima persona) ---------- */
let HANDMAT=null;
function handMats(){if(HANDMAT)return HANDMAT;const[lc,ln]=leatherTex();let lt=canvasTex(lc,true),nt=canvasTex(ln,true);nt.colorSpace=THREE.NoColorSpace;const gp=[];if(gp.length&&gp[0].mat.map){lt=gp[0].mat.map.clone();lt.wrapS=lt.wrapT=THREE.RepeatWrapping;lt.repeat.set(1.6,1.6);lt.needsUpdate=true;if(gp[0].mat.normalMap){nt=gp[0].mat.normalMap.clone();nt.wrapS=nt.wrapT=THREE.RepeatWrapping;nt.repeat.set(1.6,1.6);nt.needsUpdate=true}}
 HANDMAT={glove:new THREE.MeshStandardMaterial({map:lt,color:'#b08a5e',normalMap:nt,normalScale:new THREE.Vector2(.3,.3),roughness:.7}),palm:new THREE.MeshStandardMaterial({map:lt,color:'#a0825a',roughness:.85}),
  skin:new THREE.MeshStandardMaterial({color:'#e8b08a',roughness:.55}),sleeveG:new THREE.MeshStandardMaterial({map:canvasTex(fabricTex('#5a6a3a',3),true),roughness:.95}),sleeveB:new THREE.MeshStandardMaterial({map:canvasTex(fabricTex('#c8b48c',4),true),roughness:.95})};return HANDMAT}
function finger(len,rad,curl,mat){const root=new THREE.Group();let cur=root;const segs=[.42,.33,.25];for(let i=0;i<3;i++){const l=len*segs[i];const m=new THREE.Mesh(new THREE.CapsuleGeometry(rad*(1-i*.08),l,4,8),mat);m.rotation.x=-Math.PI/2;m.position.z=-l/2;const j=new THREE.Group();j.add(m);j.rotation.x=-curl*(i?1.1:.7);cur.add(j);const nx=new THREE.Group();nx.position.z=-l;j.add(nx);cur=nx}return root}
function handModel(curl,sleeve){curl=curl==null?.5:curl;const H=handMats(),g=new THREE.Group();
 const sl=new THREE.Mesh(new THREE.CylinderGeometry(.075,.08,.3,16),sleeve==='b'?H.sleeveB:H.sleeveG);sl.rotation.x=Math.PI/2;sl.position.z=.32;g.add(sl);
 const roll=new THREE.Mesh(new THREE.TorusGeometry(.074,.02,8,18),sleeve==='b'?H.sleeveB:H.sleeveG);roll.position.z=.18;g.add(roll);
 const gaunt=new THREE.Mesh(new THREE.CylinderGeometry(.068,.05,.17,18,1,true),H.cuff||(H.cuff=new THREE.MeshStandardMaterial({map:H.glove.map,color:'#e8dcc4',roughness:.85,side:THREE.DoubleSide})));gaunt.material.side=THREE.DoubleSide;gaunt.rotation.x=Math.PI/2;gaunt.position.z=.1;g.add(gaunt);
 const seam=new THREE.Mesh(new THREE.TorusGeometry(.067,.012,6,18),new THREE.MeshStandardMaterial({color:'#6e4a2a',roughness:.8}));seam.position.z=.18;g.add(seam);
 const wrist=new THREE.Mesh(new THREE.CylinderGeometry(.05,.047,.05,16),H.glove);wrist.rotation.x=Math.PI/2;wrist.position.z=.0;g.add(wrist);
 const palm=new THREE.Mesh(new RoundedBoxGeometry(.1,.048,.105,3,.02),H.glove);palm.position.set(0,0,-.055);g.add(palm);
 for(let i=0;i<4;i++){const f=finger([.075,.085,.08,.065][i],.0145,curl,H.glove);f.position.set(-.036+i*.024,0,-.1);f.rotation.y=(i-1.5)*.05;g.add(f)}
 const th=finger(.065,.016,curl*.6,H.glove);th.position.set(.05,-.006,-.04);th.rotation.set(0,-.9,-.5);g.add(th);
 g.traverse(o=>{if(o.isMesh)o.castShadow=false});return g}
function toolModel(id){const g=new THREE.Group();const handle=(len)=>{const h=new THREE.Mesh(new THREE.CylinderGeometry(.02,.022,len,8),M.wood);h.rotation.x=Math.PI/2;h.position.z=-len/2+.2;g.add(h)};
 if(id==='paletta'&&ASSET.trowel_01){const t=modelClone('trowel_01');t.scale.setScalar(1.1);t.rotation.y=Math.PI;t.position.set(0,0,-.08);g.add(t);return g}
 if(id==='paletta'){const h=new THREE.Mesh(new THREE.CylinderGeometry(.016,.019,.13,10),M.wood);h.rotation.x=Math.PI/2;g.add(h);const nk=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.06,6),M.metal);nk.rotation.x=Math.PI/2;nk.position.z=-.09;g.add(nk);
  const bl=new THREE.Shape();bl.moveTo(-.035,0);bl.quadraticCurveTo(-.04,.08,0,.13);bl.quadraticCurveTo(.04,.08,.035,0);bl.lineTo(-.035,0);const bg=new THREE.ExtrudeGeometry(bl,{depth:.004,bevelEnabled:false});bg.rotateX(-Math.PI/2);const b=new THREE.Mesh(bg,M.metal);b.position.set(0,0,-.115);b.rotation.x=.15;g.add(b);const dirt=new THREE.Mesh(new THREE.CircleGeometry(.025,8),new THREE.MeshStandardMaterial({color:'#4a2e18',roughness:1}));dirt.rotation.x=-Math.PI/2+.15;dirt.position.set(0,.006,-.2);g.add(dirt)}
 if(id==='forcone'){handle(1.1);for(let i=0;i<3;i++){const p=new THREE.Mesh(new THREE.CylinderGeometry(.008,.004,.3,6),M.metal);p.rotation.x=Math.PI/2;p.position.set(-.06+i*.06,0,-.98);g.add(p)}const b=new THREE.Mesh(new THREE.BoxGeometry(.16,.025,.03),M.metal);b.position.z=-.84;g.add(b)}
 if(id==='rastrello'){handle(1.2);const b=new THREE.Mesh(new THREE.BoxGeometry(.5,.035,.04),M.metal);b.position.z=-.9;g.add(b);for(let i=0;i<9;i++){const p=new THREE.Mesh(new THREE.CylinderGeometry(.007,.004,.12,5),M.metal);p.position.set(-.22+i*.055,-.06,-.9);g.add(p)}}
 if(id==='aspira'){const red=paintMat('#c8402e'),dk=new THREE.MeshStandardMaterial({color:'#2a2a30',roughness:.6});
  const body=new THREE.Mesh(new RoundedBoxGeometry(.13,.15,.26,3,.04),red);body.position.set(0,0,-.02);g.add(body);
  const tank=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.2,16),M.glass);tank.rotation.x=Math.PI/2;tank.position.set(0,.1,-.02);g.add(tank);
  const grip=new THREE.Mesh(new RoundedBoxGeometry(.035,.12,.05,2,.012),dk);grip.position.set(0,-.1,.06);grip.rotation.x=.3;g.add(grip);
  const noz=new THREE.Mesh(new THREE.CylinderGeometry(.06,.035,.3,18,1,true),M.metal);noz.material=noz.material.clone();noz.material.side=THREE.DoubleSide;noz.rotation.x=Math.PI/2;noz.position.set(0,.0,-.3);g.add(noz);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.06,.008,8,20),dk);ring.position.z=-.45;g.add(ring)}
 if(id==='zolle'){const tube=new THREE.Mesh(new THREE.CylinderGeometry(.05,.06,.5,20),paintMat('#3f6a3a'));tube.rotation.x=Math.PI/2;tube.position.z=-.25;g.add(tube);
  const drum=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.12,16),M.woodDark);drum.rotation.z=Math.PI/2;drum.position.set(0,-.02,-.05);g.add(drum);const mz=new THREE.Mesh(new THREE.TorusGeometry(.055,.014,6,16),M.metal);mz.position.z=-.5;g.add(mz)}
 if(id==='boomerang'){const s=new THREE.Shape();s.moveTo(0,0);s.quadraticCurveTo(.25,.05,.4,.3);s.lineTo(.33,.33);s.quadraticCurveTo(.22,.12,0,.08);s.quadraticCurveTo(-.22,.12,-.33,.33);s.lineTo(-.4,.3);s.quadraticCurveTo(-.25,.05,0,0);
  const b=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.03,bevelEnabled:true,bevelSize:.01,bevelThickness:.01,bevelSegments:1}),new THREE.MeshStandardMaterial({color:'#d98a3a',roughness:.6}));b.rotation.x=-Math.PI/2;b.position.set(0,0,-.25);g.add(b)}
 return g}
