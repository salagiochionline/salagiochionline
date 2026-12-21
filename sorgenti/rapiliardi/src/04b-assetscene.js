/* ===================== SCENA CON I MODELLI VERI ===================== */
function leafCardCanvas(seed,greens){const S=256,c=mk(S,S),g=c.getContext('2d'),r=rng(seed);
 for(let i=0;i<170;i++){const a=r()*6.28,d=Math.sqrt(r())*S*.42,x=S/2+Math.cos(a)*d,y=S/2+Math.sin(a)*d*.9,l=9+r()*11,ang=r()*6.28;const col=greens[Math.floor(r()*greens.length)];
  g.save();g.translate(x,y);g.rotate(ang);g.fillStyle=col;g.beginPath();g.moveTo(0,-l);g.quadraticCurveTo(l*.55,0,0,l);g.quadraticCurveTo(-l*.55,0,0,-l);g.fill();g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=1;g.stroke();g.strokeStyle='rgba(255,255,220,.25)';g.beginPath();g.moveTo(0,-l*.8);g.lineTo(0,l*.8);g.stroke();g.restore()}return c}
let TREEMAT=null,FOL=null;
/* foglie vere: fotografo una pianta scansionata (shrub_04) e la uso come texture con trasparenza */
function foliageTex(){if(FOL)return FOL;const R_=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});R_.setSize(512,512);R_.outputColorSpace=THREE.SRGBColorSpace;R_.setClearColor(0x000000,0);
 const s=new THREE.Scene();s.add(new THREE.HemisphereLight('#ffffff','#506030',2.2));const d=new THREE.DirectionalLight('#fff4e0',2.2);d.position.set(1,2,3);s.add(d);
 const pl=splitCached('shrub_04');const out=mk(512,512),og=out.getContext('2d');const cam=new THREE.OrthographicCamera(-.5,.5,.5,-.5,.01,10);
 const shots=[[1,0,.62],[0,1.2,.5],[1,2.4,.55],[0,3.6,.6]];
 shots.forEach(([pi,ry,sc],i)=>{const p=pl[pi]||pl[0];const mm=new THREE.Mesh(p.geo,p.mat.clone());mm.material.side=THREE.DoubleSide;mm.rotation.y=ry;s.add(mm);const bb=new THREE.Box3().setFromObject(mm),c=bb.getCenter(new THREE.Vector3()),sz=bb.getSize(new THREE.Vector3());const h=Math.max(sz.x,sz.y,sz.z)*sc;
  cam.left=-h;cam.right=h;cam.top=h;cam.bottom=-h;cam.position.set(c.x,c.y,c.z+3);cam.lookAt(c);cam.updateProjectionMatrix();R_.render(s,cam);og.drawImage(R_.domElement,(i%2)*256,Math.floor(i/2)*256,256,256);s.remove(mm)});
 // texture piena per le siepi: tante foto sovrapposte
 const dense=mk(512,512),dg=dense.getContext('2d');dg.fillStyle='#2a4a1c';dg.fillRect(0,0,512,512);const r=rng(4);for(let k=0;k<70;k++){const i=Math.floor(r()*4),x=r()*512,y=r()*512,sz=180+r()*120;for(const ox of[-512,0,512])for(const oy of[-512,0,512])dg.drawImage(out,(i%2)*256,Math.floor(i/2)*256,256,256,x-sz/2+ox,y-sz/2+oy,sz,sz)}
 R_.dispose();FOL={atlas:out,dense};return FOL}
function treeMats(){if(TREEMAT)return TREEMAT;const bark=new THREE.MeshStandardMaterial({map:PT.bark_brown_02.diff,normalMap:PT.bark_brown_02.nor,roughness:.95,color:'#b8a898'});
 const F=foliageTex();const ft=canvasTex(F.atlas);const mkm=(col)=>new THREE.MeshStandardMaterial({map:ft,alphaTest:.45,side:THREE.DoubleSide,vertexColors:true,roughness:.75,color:col});
 TREEMAT={bark,leaf:mkm('#d8e8c0'),leafB:mkm('#a8c898'),core:(()=>{const m=new THREE.MeshStandardMaterial({map:canvasTex(F.dense,true),roughness:.9,color:'#8aa078'});m.map.wrapS=m.map.wrapT=THREE.RepeatWrapping;m.normalMap=PT.forest_ground_04?null:null;triplanar(m,.9);return m})(),hedge:new THREE.MeshStandardMaterial({map:canvasTex(F.dense,true),roughness:.85,color:'#c8dcb0'})};return TREEMAT}
function quad(p,i){const uv=p.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,(i%2)*.5+uv.getX(k)*.5,(1-Math.floor(i/2)*.5-.5)+uv.getY(k)*.5)}
function treeGeo2(kind,seed){const r=rng(seed),trunk=[],cards=[],core=[];const h=kind==='pino'?1.4:1.5+r()*.7;
 const tr=new THREE.CylinderGeometry(.08,.17,h+.6,9,4);tr.translate(0,(h+.6)/2,0);jitter(tr,.04,seed,false);trunk.push(tr);
 for(let i=0;i<3;i++){const br=new THREE.CylinderGeometry(.03,.06,.9,6);br.translate(0,.45,0);br.rotateZ(.7+r()*.4);br.rotateY(i*2.1+r());br.translate(0,h*.8+r()*.4,0);trunk.push(br)}
 const lc=C3('#ffffff'),blobs=[];if(kind==='pino'){for(let i=0;i<5;i++)blobs.push([0,h*.6+i*.55,0,1.15-i*.2,.6])}else{const n=5+Math.floor(r()*3);for(let i=0;i<n;i++){const a=i/n*6.28;blobs.push([Math.cos(a)*.55*(i?1:0),h+.4+r()*.6+(i?0:.5),Math.sin(a)*.55*(i?1:0),.65+r()*.35,1])}}
 for(const[bx,by,bz,br,sq]of blobs){const cb=blob(br*.62,1,seed+by*10,.25,true);cb.scale(1,sq*.85,1);cb.translate(bx,by,bz);core.push(cb);
  const nc=Math.round(br*br*80);for(let k=0;k<nc;k++){const u=r()*2-1,a=r()*6.28,rr=Math.sqrt(1-u*u),rad=br*(.72+r()*.3);const px=bx+Math.cos(a)*rr*rad,py=by+u*rad*sq,pz=bz+Math.sin(a)*rr*rad;const sz=.65+r()*.5;
   const p=new THREE.PlaneGeometry(sz,sz);quad(p,Math.floor(r()*4));p.rotateX(r()*6.28);p.rotateY(r()*6.28);p.rotateZ(r()*6.28);p.translate(px,py,pz);const sh=clamp((py-h)/(2.2)+.35,0,1)*.5+.5+(u*.15);vcol(p,c=>c.setRGB(sh,sh,sh*.95));cards.push(p)}}
 return{trunk:merge(trunk),cards:merge(cards),core:merge(core)}}
function buildTreesAsset(){const M_=treeMats();const protos={tondo:[0,1].map(i=>treeGeo2('tondo',100+i*7)),pino:[0].map(i=>treeGeo2('pino',200+i*7)),frutto:[0].map(i=>treeGeo2('tondo',300+i*7))};
 const buckets=new Map();for(const t of W.trees){const n=protos[t.k].length,v=Math.floor(hash2(t.x,t.y)*n),key=t.k+v;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(t)}
 const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new THREE.Vector3(),p=new THREE.Vector3(),e=new THREE.Euler();
 for(const[key,list]of buckets){const kind=key.slice(0,-1),pr=protos[kind][+key.slice(-1)];const ims=[new THREE.InstancedMesh(pr.trunk,M_.bark,list.length),new THREE.InstancedMesh(pr.core,M_.core,list.length),new THREE.InstancedMesh(pr.cards,kind==='pino'?M_.leafB:M_.leaf,list.length)];
  list.forEach((t,i)=>{const border=t.x<3||t.y<3||t.x>=WW-3||t.y>=WH-3;const sc=t.sc||(border?1.5:1.05)*(.85+hash2(t.y,t.x)*.45);e.set(0,hash2(t.x+1,t.y)*6.28,0);q.setFromEuler(e);s.set(sc,sc*(.9+hash2(t.x,t.y+3)*.25),sc);p.set((t.x+.5)*U,W.H[t.y*WW+t.x],(t.y+.5)*U);m4.compose(p,q,s);ims.forEach(im=>im.setMatrixAt(i,m4))});
  ims.forEach((im,j)=>{im.castShadow=true;im.receiveShadow=true;im.userData.tree=['trunk','core','cards'][j];scene.add(im)})}
 // colline oltre il bordo
 const hills=[];const r=rng(9);for(let i=0;i<60;i++){const side=i%4,a=r(),off=r()*10,rad=8+r()*8;const o=rad*1.18+off-.5;/* le colline restano fuori dalla mappa: prima entravano nei campi di bordo */let x,z;if(side===0){x=a*WW*U;z=-o}else if(side===1){x=a*WW*U;z=WH*U+o}else if(side===2){x=-o;z=a*WH*U}else{x=WW*U+o;z=a*WH*U}
  const g=blob(rad,2,i,.15,true);g.scale(1,.45,1);g.translate(x,-1,z);vcol(g,(c,xx,yy)=>c.copy(C3('#4a7a35')).lerp(C3('#86a95a'),clamp(yy/6,0,1)));hills.push(g)}
 {const F=foliageTex();const hm=new THREE.MeshStandardMaterial({map:canvasTex(F.dense,true),vertexColors:true,roughness:.95,color:'#9ab088'});hm.map.wrapS=hm.map.wrapT=THREE.RepeatWrapping;triplanar(hm,.35);scene.add(new THREE.Mesh(merge(hills),hm))}}
/* rocce, mesas, grotta e decorazioni */
function buildRocksAsset(){const T=W.T,r=rng(31);const cliff=[],boulder=[],bould2=[],caveR=[],caveR2=[],smallR=[];
 for(let y=0;y<WH;y++)for(let x=0;x<WW;x++){const k=y*WW+x,t=T[k],cx=(x+.5)*U,cz=(y+.5)*U;
  if(t===TT.MESA&&(x*3+y*7)%11===0){cliff.push({x:cx,y:-.4,z:cz,ry:r()*6.28,s:.24+r()*.14,sy:1.3+r()*.8})}
  else if(t===TT.MESA&&hash2(x,y)<.06)boulder.push({x:cx,y:0,z:cz,ry:r()*6.28,s:.35+r()*.3});
  if(t===TT.CWALL&&x%3===0&&y%3===0){const z=ZONES[ZI('grotta')],outer=x<=z.x0+1||x>=z.x1-1||y<=z.y0+1||y>=z.y1-1;(outer?caveR:caveR2).push({x:cx,y:-.1,z:cz,ry:r()*6.28,s:.75+r()*.3,sy:1.7+r()*.4})}
  if(t===TT.ROCK){const z=W.Z[k],tr=W.terr;const border=z===ZI('terrazze')&&(x<=tr.x0+1||y<=tr.y0+1||x>=tr.x1-1||y>=tr.y1-1);if(border){if(x%4===0&&y%4===0)cliff.push({x:cx,y:W.H[k]-.2,z:cz,ry:r()*6.28,s:.3+r()*.15,sy:1.1})}
   else smallR.push({x:cx,y:W.H[k],z:cz,ry:r()*6.28,s:.22+r()*.12})}}
 instAsset('namaqualand_cliff_01',fitRocks('namaqualand_cliff_01',cliff));instAsset('namaqualand_boulder_04',fitRocks('namaqualand_boulder_04',boulder));
 const dark=m=>{m=m.clone();m.color=new THREE.Color('#8a8580');return m};instAsset('namaqualand_boulder_04',fitRocks('namaqualand_boulder_04',caveR),{mat:m=>{m=m.clone();m.color=new THREE.Color('#b0a89c');return m}});instAsset('namaqualand_boulder_04',fitRocks('namaqualand_boulder_04',caveR2),{mat:dark});
 instAsset('namaqualand_boulder_02',fitRocks('namaqualand_boulder_02',smallR));
 // rocce sul tetto della grotta
 const z=ZONES[ZI('grotta')],top=[];for(let i=0;i<40;i++){const o={x:(z.x0+r()*(z.x1-z.x0))*U,y:3.9,z:(z.y0+r()*(z.y1-z.y0))*U,ry:r()*6.28,s:.6+r()*.6};/* sassi sul tetto: tolti, la parete ora è un rilievo continuo */}
}
function buildDecoAsset(){const T=W.T,r=rng(57);const near=(x,y,d)=>{for(let dy=-d;dy<=d;dy++)for(let dx=-d;dx<=d;dx++){const t=T[(y+dy)*WW+x+dx];if(t===TT.PATH||t===TT.SOIL||t===TT.GATE||t===TT.DECO&&W.Z[(y+dy)*WW+x+dx])return true}return false};
 const L={grass_medium_02:[],fern_02:[],shrub_04:[],dandelion_01:[],nettle_plant:[],weed_plant_02:[],celandine_01:[],grass_bermuda_01:[],grass_medium_01:[]};
 for(let y=3;y<WH-3;y++)for(let x=3;x<WW-3;x++){const k=y*WW+x,t=T[k];if(t!==TT.GRASS&&t!==TT.FENCE)continue;const h=hash2(x*3,y*7)/.62;/* mappa grande: un po' meno ciuffi */
  if(t===TT.FENCE){if(h<.3)L.grass_medium_01.push({x:(x+.5)*U,y:0,z:(y+.5)*U,ry:r()*6.28,s:.35+r()*.2});continue}
  if(near(x,y,1)&&h>.12)continue;if(h<.08&&near(x,y,2))continue;
  const o={x:(x+r())*U,y:W.H[k],z:(y+r())*U,ry:r()*6.28,s:1};
  if(h<.035){o.s=.8+r()*.5;L.grass_medium_02.push(o)}else if(h<.045){o.s=.5+r()*.3;L.fern_02.push(o)}else if(h<.06){o.s=.8+r()*.4;L.dandelion_01.push(o)}else if(h<.068){o.s=.9;L.nettle_plant.push(o)}else if(h<.08){o.s=.8;L.weed_plant_02.push(o)}else if(h<.09){o.s=.9;L.celandine_01.push(o)}else if(h<.11){o.s=1;L.grass_bermuda_01.push(o)}}
 for(const n in L)instAsset(n,L[n],{cast:n==='fern_02'||n==='grass_medium_02'});
 // oggetti della fattoria
 const put=(n,x,y,ry,s,dy)=>{const m=modelClone(n);m.position.set(x*U,(W.H[Math.floor(y)*WW+Math.floor(x)]||0)+(dy||0),y*U);m.rotation.y=ry||0;m.scale.setScalar(s||1);scene.add(m);return m};
 const fill=(m,z,n,w,d,h)=>{for(let i=0;i<n;i++){const it=itemMesh(z);it.position.set((r()-.5)*w,h+r()*.06,(r()-.5)*d);it.rotation.set(r()*3,r()*3,r()*3);it.scale.setScalar(1.15);m.add(it)}};
 const crate=(x,y,ry,z)=>{const m=put('wooden_crate_01',x,y,ry,1);fill(m,z,9,.6,.25,.22);return m};
 // cortile (campo 150..185 × 240..259, partenza a sinistra del campo)
 crate(146,247.5,.3,1);crate(146.5,252,1.4,1);put('wicker_basket_01',148,255.5,.4,1.3);fill(SC_last(),1,5,.25,.2,.08);
 put('wooden_bucket_01',139,248,0,1);put('barrel_03',137,246,0,1);put('rusted_spade_01',187.5,247,.2,1,.45).rotation.z=.15;put('watering_can_metal_01',176,237.5,2,1.2);put('compost_bags',196,236,1,1);put('garden_gnome',136,262,.6,1.2);put('tree_stump_01',196,268,0,.6);
 // fuori dai cancelli: cassette e barili accanto al vialetto
 W.gates.forEach((g,i)=>{if(g.auto)return;const zr=ZONES[g.z],out=g.y===zr.y0?g.y-2:g.y+2;const x=g.x-2.2;if(i%2)crate(x,out+.5,hash2(i,3)*3,1);else{put('barrel_03',x,out+.5,0,1);put('wooden_crate_02',g.x+g.w+1.6,out+.5,hash2(i,5)*3,1)}});
 function SC_last(){return scene.children[scene.children.length-1]}
}

function buildHedgeCards(){const T=W.T,r=rng(77),cards=[];for(let y=0;y<WH;y++)for(let x=0;x<WW;x++){const k=y*WW+x;if(T[k]!==TT.HEDGE)continue;const cx=(x+.5)*U,cz=(y+.5)*U,h=1.9;
  const faces=[];if(T[k-1]!==TT.HEDGE)faces.push([-1,0]);if(T[k+1]!==TT.HEDGE)faces.push([1,0]);if(T[k-WW]!==TT.HEDGE)faces.push([0,-1]);if(T[k+WW]!==TT.HEDGE)faces.push([0,1]);
  for(const[fx,fz]of faces)for(let i=0;i<5;i++){const p=new THREE.PlaneGeometry(.5,.5);quad(p,Math.floor(r()*4));p.rotateY(Math.atan2(fx,fz)+(r()-.5)*.8);p.rotateX((r()-.5)*.8);p.translate(cx+fx*(U/2+.02)+(fz?(r()-.5)*U:0),.2+r()*(h-.2),cz+fz*(U/2+.02)+(fx?(r()-.5)*U:0));const sh=.55+r()*.45;vcol(p,c=>c.setRGB(sh,sh,sh));cards.push(p)}
  for(let i=0;i<3;i++){const p=new THREE.PlaneGeometry(.5,.5);quad(p,Math.floor(r()*4));p.rotateX(-Math.PI/2+(r()-.5)*.9);p.rotateY(r()*6.28);p.translate(cx+(r()-.5)*U,h+.02+r()*.06,cz+(r()-.5)*U);vcol(p,c=>c.setRGB(1,1,1));cards.push(p)}}
 if(!cards.length)return;SC.hedge.material=treeMats().hedge;const m=new THREE.Mesh(merge(cards),treeMats().leaf);m.castShadow=true;m.receiveShadow=true;scene.add(m)}
