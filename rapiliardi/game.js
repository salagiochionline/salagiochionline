import * as THREE from 'three';
import {mergeGeometries,mergeVertices} from './BufferGeometryUtils.js';
import {RoundedBoxGeometry} from './RoundedBoxGeometry.js';
import {EffectComposer} from './jsm/postprocessing/EffectComposer.js';
import {RenderPass} from './jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from './jsm/postprocessing/UnrealBloomPass.js';
import {BokehPass} from './jsm/postprocessing/BokehPass.js';
import {OutputPass} from './jsm/postprocessing/OutputPass.js';
import {ShaderPass} from './jsm/postprocessing/ShaderPass.js';
import {GTAOPass} from './jsm/postprocessing/GTAOPass.js';
import {Sky} from './jsm/objects/Sky.js';
import {GLTFLoader} from './jsm/loaders/GLTFLoader.js';
import {RGBELoader} from './jsm/loaders/RGBELoader.js';
import {MarchingCubes} from './jsm/objects/MarchingCubes.js';
/* ===================== RAPILIARDI 3D ===================== */
const U=.5;                 // lato di una casella in metri
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash2(x,y){let h=(x*374761393+y*668265263)^0x5bd1e995;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const TT={GRASS:0,SOIL:1,PATH:2,FENCE:3,HEDGE:4,ROCK:5,WATER:6,TREE:7,CAVE:8,GATE:9,HOUSE:10,WALL:11,SAND:12,MESA:13,STEP:14,CWALL:15,BRIDGE:16,DECO:17,STAIR:18};
const BLOCK=new Uint8Array(32);[3,4,5,6,7,9,10,11,13,15,17].forEach(t=>BLOCK[t]=1);
const PLANTABLE=new Uint8Array(32);[1,8,12].forEach(t=>PLANTABLE[t]=1);
const VEG=[null,
 {n:'Rapa',np:'Rape',leaf:'#4a9a38',leaf2:'#9ad860',bulb:'#f1e8f2',top:'#9b4fc9',shape:'tonda',lk:'lobi'},
 {n:'Ravanello',np:'Ravanelli',leaf:'#3fa03a',leaf2:'#95dd6a',bulb:'#e8344a',top:'#c41f38',shape:'tonda',lk:'ovale'},
 {n:'Barbabietola',np:'Barbabietole',leaf:'#2f7a34',leaf2:'#c0304e',bulb:'#7a1230',top:'#5a0a22',shape:'tonda',lk:'largo',vein:'#e0405a'},
 {n:'Cipolla',np:'Cipolle',leaf:'#4fa23f',leaf2:'#a2e27a',bulb:'#e0a64a',top:'#b8782a',shape:'cipolla',lk:'ovale'},
 {n:'Patata',np:'Patate',leaf:'#3a8434',leaf2:'#6fc055',bulb:'#c08a52',top:'#a06c3a',shape:'patata',lk:'largo'},
 {n:'Pastinaca',np:'Pastinache',leaf:'#4a8e3a',leaf2:'#a8dc78',bulb:'#f2e6bf',top:'#d8c48c',shape:'lunga',lk:'piuma'},
 {n:"Rapa d'oro",np:"Rape d'oro",leaf:'#4aa84e',leaf2:'#b0f080',bulb:'#ffd23f',top:'#e0a018',shape:'tonda',gold:true,lk:'lobi'},
];
for(let z=2;z<VEG.length;z++)VEG[z]=Object.assign({},VEG[1]); // un solo ortaggio: la rapa
/* ===================== RISORSE (Poly Haven, CC0) ===================== */
const ASSET={},PT={};
const MODELS=['barrel_03','celandine_01','compost_bags','dandelion_01','fern_02','garden_gnome','grass_bermuda_01','grass_medium_01','grass_medium_02','namaqualand_boulder_02','namaqualand_boulder_04','namaqualand_cliff_01','nettle_plant','rusted_spade_01','shrub_04','sweet_potato','tree_stump_01','watering_can_metal_01','weed_plant_02','wicker_basket_01','wooden_bucket_01','wooden_crate_01','wooden_crate_02'];
const PTEX=['brown_leather','rusty_metal_02','rough_wood','wood_table_worn','farm_soil','rocky_terrain_02','dry_ground_rocks','red_sand','forest_ground_04','plastered_wall','clay_roof_tiles','brown_planks_05','old_stone_wall','bark_brown_02'];
let ENVTEX=null,SKYTEX=null;
async function loadAssets(onProg){const gl=new GLTFLoader(),tl=new THREE.TextureLoader();let done=0;const tot=MODELS.length+PTEX.length*3+2;const tick=()=>{done++;onProg&&onProg(done/tot)};
 const jobs=[];
 for(const m of MODELS)jobs.push(gl.loadAsync('assets/'+m+'.glb').then(g=>{ASSET[m]=g.scene;g.scene.updateMatrixWorld(true);tick()}).catch(e=>{console.warn('modello',m,e);tick()}));
 for(const t of PTEX)for(const k of['diff','nor','arm'])jobs.push(tl.loadAsync(`assets/tex/${t}_${k}.webp`).then(x=>{x.wrapS=x.wrapT=THREE.RepeatWrapping;x.colorSpace=k==='diff'?THREE.SRGBColorSpace:THREE.NoColorSpace;x.anisotropy=8;(PT[t]=PT[t]||{})[k]=x;tick()}).catch(()=>tick()));
 jobs.push(new RGBELoader().loadAsync('assets/cielo.hdr').then(h=>{h.mapping=THREE.EquirectangularReflectionMapping;ENVTEX=h;tick()}).catch(()=>tick()));
 jobs.push(tl.loadAsync('assets/cielo.jpg').then(t=>{t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;SKYTEX=t;tick()}).catch(()=>tick()));
 await Promise.all(jobs)}
/* pezzi di un modello: geometria già messa nella posizione del modello + materiale */
function partsOf(name){const s=ASSET[name];if(!s)return[];const out=[];s.traverse(o=>{if(o.isMesh){const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);out.push({geo:g,mat:o.material})}});return out}
function modelClone(name){const s=ASSET[name];if(!s)return new THREE.Group();const c=s.clone(true);c.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});return c}
/* tante copie dello stesso modello: un InstancedMesh per pezzo. list = [{x,y,z,ry,s,sy}] */
function instAsset(name,list,opt){opt=opt||{};const parts=partsOf(name),out=[];if(!parts.length||!list.length)return out;const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),s=new THREE.Vector3(),p=new THREE.Vector3();
 for(const pt of parts){let mat=pt.mat;if(opt.tint){mat=mat.clone();mat.color=new THREE.Color(opt.tint)}if(opt.mat)mat=opt.mat(mat);const im=new THREE.InstancedMesh(pt.geo,mat,list.length);
  list.forEach((o,i)=>{e.set(o.rx||0,o.ry||0,o.rz||0);q.setFromEuler(e);s.set(o.s*(o.sx||1),o.s*(o.sy||1),o.s*(o.sz||1));p.set(o.x,o.y,o.z);m4.compose(p,q,s);im.setMatrixAt(i,m4)});
  im.castShadow=opt.cast!==false;im.receiveShadow=true;im.computeBoundingSphere();scene.add(im);out.push(im)}return out}
/* divide un modello "set" (più piante in fila) nelle singole piante */
function splitModel(name,gap){const parts=partsOf(name);if(!parts.length)return[];const out=[];
 for(const pt of parts){let g=pt.geo;if(!g.index){const a=[];for(let i=0;i<g.attributes.position.count;i++)a.push(i);g.setIndex(a)}const pos=g.attributes.position,n=pos.count;
  const key=new Map(),wid=new Int32Array(n);for(let i=0;i<n;i++){const k=Math.round(pos.getX(i)*1e4)+','+Math.round(pos.getY(i)*1e4)+','+Math.round(pos.getZ(i)*1e4);if(!key.has(k))key.set(k,i);wid[i]=key.get(k)}
  const idx=Array.from(g.index.array);const par=new Int32Array(n).map((_,i)=>i);const f=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i]}return i};
  for(let i=0;i<idx.length;i+=3){const a=f(wid[idx[i]]),b=f(wid[idx[i+1]]);par[b]=a;const c=f(wid[idx[i+2]]);par[c]=f(a)}
  const comp=new Map();for(let i=0;i<idx.length;i+=3){const r=f(wid[idx[i]]);if(!comp.has(r))comp.set(r,[]);comp.get(r).push(i)}
  // raggruppa i pezzi per posizione x (ogni pianta è una colonna)
  const cs=[...comp.values()].map(tris=>{let mn=1e9,mx=-1e9,cz=0;for(const t of tris)for(let k=0;k<3;k++){const x=pos.getX(idx[t+k]);mn=Math.min(mn,x);mx=Math.max(mx,x)}return{tris,mn,mx,c:(mn+mx)/2}}).sort((a,b)=>a.c-b.c);
  const groups=[];for(const c of cs){const gg=groups[groups.length-1];if(gg&&c.mn<gg.mx+(gap||.02))gg.list.push(c),gg.mx=Math.max(gg.mx,c.mx);else groups.push({list:[c],mn:c.mn,mx:c.mx})}
  for(const gr of groups){const ix=[];for(const c of gr.list)for(const t of c.tris)ix.push(idx[t],idx[t+1],idx[t+2]);const ng=g.clone();ng.setIndex(ix);const nn=ng.toNonIndexed();nn.computeBoundingBox();const bb=nn.boundingBox;const cx=(bb.min.x+bb.max.x)/2,cz=(bb.min.z+bb.max.z)/2;
   const ng2=nn.clone();ng2.translate(-cx,-bb.min.y,-cz);ng2.computeBoundingBox();out.push({geo:ng2,mat:pt.mat,size:ng2.boundingBox.getSize(new THREE.Vector3())})}}
 return out}
/* ===================== MONDO (versione 2, 21/12 sera: 12 zone, mappa circa 4 volte più grande) =====================
   Moira: "il gioco dura troppo poco. aggiungi più zone, più rape, le zone più grandi".
   La mappa è una griglia di 4×3 riquadri separati da strade, più un parco con lo stagno in basso.
   Ogni riquadro contiene una zona; il numero della zona è l'ordine in cui si aprono. */
const WW=448,WH=352;
const COLS=[[3,110],[115,222],[227,334],[339,444]],ROWS=[[3,100],[105,204],[209,296]];
const cellZ=(c,r)=>({x0:COLS[c][0]+3,x1:COLS[c][1]-3,y0:ROWS[r][0]+3,y1:ROWS[r][1]-3});
const ZONES=[
 null,
 {id:'cortile',n:'Il Cortile',...cellZ(1,2)},
 {id:'radura',n:'La Radura',...cellZ(0,2)},
 {id:'bosco',n:'Il Bosco',...cellZ(0,1)},
 {id:'labirinto',n:'Il Labirinto',...cellZ(1,1)},
 {id:'palude',n:'La Palude',...cellZ(2,2)},
 {id:'filari',n:'I Filari',...cellZ(3,2)},
 {id:'dune',n:'Le Dune',...cellZ(3,1)},
 {id:'grotta',n:'La Grotta',...cellZ(2,1)},
 {id:'altopiano',n:"L'Altopiano",...cellZ(3,0)},
 {id:'frutteto',n:'Il Frutteto',...cellZ(2,0)},
 {id:'terrazze',n:'Le Terrazze',...cellZ(0,0)},
 {id:'cancello',n:'Il Grande Cancello',...cellZ(1,0)},
];
const ZI=id=>ZONES.findIndex(z=>z&&z.id===id);
const W={w:WW,h:WH,H:new Float32Array(WW*WH),T:new Uint8Array(WW*WH),Z:new Uint8Array(WW*WH),S:new Uint8Array(WW*WH).fill(255),P:new Uint8Array(WW*WH),
 PL:[],trees:[],carts:[],chests:[],stones:[],fountains:[],targets:[],statues:[],gates:[],secs:[],zoneTot:[],rock:null,juice:null,deco:[],start:null,ver:2};
function buildWorld(){
 const T=W.T,Z=W.Z,S=W.S,r=rng(20261221);
 const id=(x,y)=>y*WW+x,inb=(x,y)=>x>=0&&y>=0&&x<WW&&y<WH;
 const set=(x,y,t)=>{if(inb(x,y))T[id(x,y)]=t};
 const rect=(x0,y0,x1,y1,t)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)set(x,y,t)};
 const frame=(x0,y0,x1,y1,t)=>{for(let x=x0;x<=x1;x++){set(x,y0,t);set(x,y1,t)}for(let y=y0;y<=y1;y++){set(x0,y,t);set(x1,y,t)}};
 const zrect=(x0,y0,x1,y1,z)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(inb(x,y))Z[id(x,y)]=z};
 const ell=(cx,cy,rx,ry,t,only)=>{for(let y=Math.floor(cy-ry);y<=Math.ceil(cy+ry);y++)for(let x=Math.floor(cx-rx);x<=Math.ceil(cx+rx);x++){const dx=(x-cx)/rx,dy=(y-cy)/ry;if(dx*dx+dy*dy<=1&&(!only||only(x,y)))set(x,y,t)}};
 // sezioni: lista di [nome, premio, funzione(x,y)→vero se la casella è di quella sezione]
 const sections=(z,list)=>{const Zr=ZONES[z];list.forEach(([n,rw,f])=>{const si=W.secs.length;W.secs.push({z,n,rw});for(let y=Zr.y0;y<=Zr.y1;y++)for(let x=Zr.x0;x<=Zr.x1;x++)if(S[id(x,y)]===255&&f(x,y))S[id(x,y)]=si})};
 const thirdsX=(z,names,rws)=>{const Zr=ZONES[z],w=(Zr.x1-Zr.x0+1)/3;sections(z,names.map((n,i)=>[n,rws[i],(x)=>x<Zr.x0+w*(i+1)||i===2]))};
 const thirdsY=(z,names,rws)=>{const Zr=ZONES[z],h=(Zr.y1-Zr.y0+1)/3;sections(z,names.map((n,i)=>[n,rws[i],(x,y)=>y<Zr.y0+h*(i+1)||i===2]))};
 // cancello di una zona: side 'n' (lato in alto) o 's' (in basso); dbl = muro doppio; inner = lunghezza del vialetto dentro
 const gate=(z,gx,side,key,o)=>{o=o||{};const Zr=ZONES[z],w=o.w||3,y=side==='n'?Zr.y0:Zr.y1,dir=side==='n'?-1:1;
  for(let k=1;k<=3;k++)rect(gx,y+dir*k,gx+w-1,y+dir*k,TT.PATH);// verso la strada
  for(let k=1;k<=(o.inner||0);k++)rect(gx,y-dir*k,gx+w-1,y-dir*k,o.innerT==null?TT.PATH:o.innerT);
  W.gates.push(Object.assign({x:gx,y,w,h:1,key,z},o.extra||{}))};
 T.fill(TT.GRASS);
 for(let y=0;y<WH;y++)for(let x=0;x<WW;x++)if(x<3||y<3||x>=WW-3||y>=WH-3)T[id(x,y)]=TT.DECO;
 // strade
 for(const[a,b]of[[101,104],[205,208],[297,300]])rect(3,a,WW-4,b,TT.PATH);
 for(const[a,b]of[[111,114],[223,226],[335,338]])rect(a,3,b,300,TT.PATH);
 ZONES.forEach((z,i)=>{if(z)zrect(z.x0,z.y0,z.x1,z.y1,i)});

 // ---------- 1 Il Cortile ----------
 {const z=1,Zr=ZONES[z];frame(Zr.x0,Zr.y0,Zr.x1,Zr.y1,TT.FENCE);
  rect(124,220,135,228,TT.HOUSE);W.deco.push({k:'house',x:124,y:219});
  rect(150,240,185,259,TT.SOIL);
  rect(167,213,169,239,TT.PATH);rect(136,229,169,231,TT.PATH);
  gate(z,167,'n','cortile',{extra:{auto:true}});
  W.carts.push({x:141,y:244,z,own:1});rect(141,244,143,245,TT.PATH);
  W.start={x:147.5,y:249.5};
  W.deco.push({k:'hay',x:200,y:222},{k:'hay',x:203,y:223},{k:'well',x:190,y:224},{k:'flowers',x:126,y:272},{k:'flowers',x:131,y:284});
  [[200,222],[201,222],[203,223],[204,223],[190,224],[191,224]].forEach(([x,y])=>set(x,y,TT.DECO));
  sections(z,[['Il campo di rape','key',()=>true]])}
 // ---------- 2 La Radura ----------
 {const z=2,Zr=ZONES[z];frame(Zr.x0,Zr.y0,Zr.x1,Zr.y1,TT.FENCE);
  rect(9,215,104,290,TT.SOIL);rect(55,213,57,290,TT.PATH);rect(9,251,104,252,TT.PATH);
  ell(56,251.5,6,4.5,TT.GRASS);
  gate(z,55,'n','radura');
  W.carts.push({x:59,y:214,z,own:1},{x:24,y:251,z,own:0});rect(59,214,61,215,TT.PATH);
  W.stones.push({x:52,y:250,z},{x:60,y:250,z},{x:56,y:254,z});
  sections(z,[['Il prato a nord-ovest','spd',(x,y)=>x<56&&y<252],['Il prato a nord-est','inc',(x,y)=>x>=56&&y<252],['Il prato a sud-ovest','mag',(x,y)=>x<56],['Il prato a sud-est','key',()=>true]])}
 // ---------- 3 Il Bosco: radure di rape tra macchie di alberi ----------
 {const z=3,Zr=ZONES[z];frame(Zr.x0,Zr.y0,Zr.x1,Zr.y1,TT.FENCE);rect(Zr.x0+2,Zr.y0+2,Zr.x1-2,Zr.y1-2,TT.SOIL);
  const cx=56,cy=152;ell(cx,cy,7,6,TT.GRASS);W.stones.push({x:cx-4,y:cy-2,z},{x:cx+4,y:cy-2,z},{x:cx,y:cy+3,z});
  let placed=0;for(let t=0;t<400&&placed<22;t++){const x=12+Math.floor(r()*88),y=114+Math.floor(r()*76),rc=2+r()*2.2;
   if(Math.hypot(x-cx,y-cy)<rc+12||Math.abs(x-56)<rc+6&&y>180||Math.hypot(x-20,y-130)<rc+6)continue;
   let ok=true;for(const t2 of W.trees)if(t2.cl&&Math.hypot(t2.x-x,t2.y-y)<rc+t2.rc+8){ok=false;break}if(!ok)continue;
   ell(x,y,rc+3,rc+3,TT.GRASS);const n=1+Math.floor(rc/1.6);for(let i=0;i<n;i++){const a=r()*6.28,d=i?rc*.6:0,tx=Math.round(x+Math.cos(a)*d),ty=Math.round(y+Math.sin(a)*d);
    if(T[id(tx,ty)]!==TT.GRASS)continue;set(tx,ty,TT.TREE);W.trees.push({x:tx,y:ty,k:r()<.35?'pino':'tondo',cl:i===0,rc})}placed++}
  rect(19,128,23,131,TT.GRASS);
  gate(z,55,'s','bosco',{inner:7});
  W.carts.push({x:59,y:195,z,own:1},{x:19,y:129,z,own:0});rect(59,195,61,196,TT.PATH);
  thirdsX(z,['Il bosco a ovest','Il cuore del bosco','Il bosco a est'],['pull','rob','key'])}
 // ---------- 4 Il Labirinto ----------
 {const z=4,Zr=ZONES[z];rect(Zr.x0,Zr.y0,Zr.x1,Zr.y1,TT.HEDGE);
  const X0=120,Y0=110,CW=25,CH=21,P_=4;const vis=new Uint8Array(CW*CH),stack=[[12,CH-1]];vis[(CH-1)*CW+12]=1;
  const cell=(cx,cy)=>rect(X0+cx*P_,Y0+cy*P_,X0+cx*P_+2,Y0+cy*P_+2,TT.SOIL);
  const open=(ax,ay,bx,by)=>{if(ax===bx){const y=Y0+Math.max(ay,by)*P_-1;rect(X0+ax*P_,y,X0+ax*P_+2,y,TT.SOIL)}else{const x=X0+Math.max(ax,bx)*P_-1;rect(x,Y0+ay*P_,x,Y0+ay*P_+2,TT.SOIL)}};
  cell(12,CH-1);
  while(stack.length){const[cx,cy]=stack[stack.length-1];const nb=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[cx+dx,cy+dy]).filter(([x,y])=>x>=0&&y>=0&&x<CW&&y<CH&&!vis[y*CW+x]);
   if(!nb.length){stack.pop();continue}const[nx,ny]=nb[Math.floor(r()*nb.length)];vis[ny*CW+nx]=1;cell(nx,ny);open(cx,cy,nx,ny);stack.push([nx,ny])}
  for(let k=0;k<90;k++){const cx=Math.floor(r()*(CW-1)),cy=Math.floor(r()*(CH-1));if(r()<.5)open(cx,cy,cx+1,cy);else open(cx,cy,cx,cy+1)}
  // stanza centrale con le pietre
  rect(X0+10*P_,Y0+7*P_,X0+14*P_+2,Y0+11*P_+2,TT.SOIL);const mx=X0+12*P_+1,my=Y0+9*P_+1;rect(mx-4,my-3,mx+4,my+3,TT.GRASS);
  W.stones.push({x:mx-3,y:my-2,z},{x:mx+3,y:my-2,z},{x:mx,y:my+2,z});
  // cortiletto d'ingresso in basso
  const ex=X0+12*P_;rect(ex-6,Y0+CH*P_-1,ex+8,Zr.y1-1,TT.PATH);
  gate(z,ex,'s','labirinto');
  W.carts.push({x:ex+4,y:Zr.y1-3,z,own:1},{x:mx-8,y:my+4,z,own:0});rect(mx-8,my+4,mx-6,my+5,TT.PATH);
  thirdsX(z,['Il labirinto a ovest','Il cuore del labirinto','Il labirinto a est'],['inc','spd','key'])}
 // ---------- 5 La Palude: isolotti tra l'acqua, uniti da ponticelli ----------
 {const z=5,Zr=ZONES[z];frame(Zr.x0,Zr.y0,Zr.x1,Zr.y1,TT.FENCE);rect(Zr.x0+1,Zr.y0+1,Zr.x1-1,Zr.y1-1,TT.WATER);
  const NI=6,NJ=4,isl=[];for(let j=0;j<NJ;j++)for(let i=0;i<NI;i++){const cx=Zr.x0+9+i*16.8+(r()-.5)*5,cy=Zr.y0+13+j*19+(r()-.5)*4,rx=6.5+r()*2.2,ry=6+r()*2;isl.push([cx,cy,rx,ry]);ell(cx,cy,rx,ry,TT.SOIL)}
  const bridge=(a,b)=>{const[x0,y0]=a,[x1,y1]=b;const n=Math.ceil(Math.hypot(x1-x0,y1-y0));for(let s=0;s<=n;s++){const x=Math.round(x0+(x1-x0)*s/n),y=Math.round(y0+(y1-y0)*s/n);for(let d=0;d<=1;d++){const xx=Math.abs(x1-x0)>Math.abs(y1-y0)?x:x+d,yy=Math.abs(x1-x0)>Math.abs(y1-y0)?y+d:y;if(T[id(xx,yy)]===TT.WATER)set(xx,yy,TT.BRIDGE)}}};
  for(let j=0;j<NJ;j++)for(let i=0;i<NI;i++){const a=isl[j*NI+i];if(i<NI-1)bridge(a,isl[j*NI+i+1]);if(j<NJ-1&&(i%2===j%2||i===2||i===3))bridge(a,isl[(j+1)*NI+i])}
  // l'isolotto delle pietre
  const si=isl[NI+2];ell(si[0],si[1],3.6,3,TT.GRASS);W.stones.push({x:Math.round(si[0])-3,y:Math.round(si[1])-1,z},{x:Math.round(si[0])+3,y:Math.round(si[1])-1,z},{x:Math.round(si[0]),y:Math.round(si[1])+2,z});
  // pontile d'ingresso
  const gx=279;rect(gx-5,Zr.y0+1,gx+7,Zr.y0+4,TT.PATH);for(let y=Zr.y0+5;y<Zr.y1;y++){let land=false;for(let x=gx;x<=gx+2;x++){if(T[id(x,y)]===TT.WATER)set(x,y,TT.BRIDGE);else land=true}if(land)break}
  gate(z,gx,'n','palude');
  W.carts.push({x:gx+4,y:Zr.y0+2,z,own:1});
  {const b=isl[NI*3+4];rect(Math.round(b[0])-1,Math.round(b[1])-1,Math.round(b[0])+1,Math.round(b[1]),TT.PATH);W.carts.push({x:Math.round(b[0])-1,y:Math.round(b[1])-1,z,own:0})}
  thirdsX(z,['Gli isolotti a ovest','Gli isolotti di mezzo','Gli isolotti a est'],['inc','pull','key'])}
 // ---------- 6 I Filari: file lunghe divise da staccionate, si gira in fondo ----------
 {const z=6,Zr=ZONES[z];frame(Zr.x0,Zr.y0,Zr.x1,Zr.y1,TT.FENCE);rect(Zr.x0+2,Zr.y0+2,Zr.x1-2,Zr.y1-2,TT.SOIL);
  const px0=380,px1=402,py0=249,py1=256;
  let k=0;for(let y=Zr.y0+8;y<Zr.y1-3;y+=6,k++){for(let x=Zr.x0+2;x<=Zr.x1-2;x++){const gapEnd=k%2?x<=Zr.x0+4:x>=Zr.x1-4;const gapMid=x>=389&&x<=393;if(gapEnd||gapMid)continue;if(x>=px0-1&&x<=px1+1&&y>=py0-1&&y<=py1+1)continue;set(x,y,TT.FENCE)}}
  rect(px0,py0,px1,py1,TT.GRASS);W.stones.push({x:385,y:251,z},{x:397,y:251,z},{x:391,y:255,z});
  gate(z,390,'n','filari');
  W.carts.push({x:394,y:Zr.y0+2,z,own:1},{x:px1-3,y:py0+1,z,own:0});rect(394,Zr.y0+2,396,Zr.y0+3,TT.PATH);rect(390,Zr.y0+1,392,Zr.y0+3,TT.PATH);
  thirdsY(z,['I filari a nord','I filari di mezzo','I filari a sud'],['spd','rob','key'])}
 // ---------- 7 Le Dune: sabbia, sassi e un'oasi ----------
 {const z=7,Zr=ZONES[z];frame(Zr.x0,Zr.y0,Zr.x1,Zr.y1,TT.FENCE);rect(Zr.x0+1,Zr.y0+1,Zr.x1-1,Zr.y1-1,TT.SAND);
  const ox=391,oy=150;ell(ox,oy,8,6.5,TT.GRASS);ell(ox,oy,2.6,1.8,TT.WATER);W.stones.push({x:ox-6,y:oy,z},{x:ox+6,y:oy,z},{x:ox,y:oy+5,z});
  for(let t=0,n=0;t<300&&n<34;t++){const x=Zr.x0+6+Math.floor(r()*(Zr.x1-Zr.x0-12)),y=Zr.y0+6+Math.floor(r()*(Zr.y1-Zr.y0-12));if(Math.hypot(x-ox,y-oy)<14||Math.abs(x-391)<8&&y>Zr.y1-14||Math.hypot(x-360,y-125)<6)continue;
   const rx=1+r()*2.4,ry=1+r()*1.8;let ok=true;for(let yy=Math.floor(y-ry-3);yy<=y+ry+3&&ok;yy++)for(let xx=Math.floor(x-rx-3);xx<=x+rx+3;xx++)if(T[id(xx,yy)]===TT.ROCK){ok=false;break}if(!ok)continue;ell(x,y,rx,ry,TT.ROCK);n++}
  rect(358,124,362,127,TT.SAND);
  gate(z,390,'s','dune',{inner:6});
  W.carts.push({x:394,y:Zr.y1-6,z,own:1},{x:359,y:124,z,own:0});rect(394,Zr.y1-6,396,Zr.y1-5,TT.PATH);
  thirdsX(z,['Le dune a ovest','Le dune di mezzo','Le dune a est'],['mag','inc','key'])}
 // ---------- 8 La Grotta ----------
 {const z=8,Zr=ZONES[z];const gw=Zr.x1-Zr.x0+1,gh=Zr.y1-Zr.y0+1;let m=new Uint8Array(gw*gh);
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)m[y*gw+x]=(x<2||y<2||x>=gw-2||y>=gh-2)?1:(r()<.44?1:0);
  for(let it=0;it<5;it++){const n=new Uint8Array(gw*gh);for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){let c=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;c+=(xx<0||yy<0||xx>=gw||yy>=gh)?1:m[yy*gw+xx]}n[y*gw+x]=(x<2||y<2||x>=gw-2||y>=gh-2)?1:(c>=5?1:0)}m=n}
  const gx=280,ex=gx-Zr.x0;for(let y=gh-16;y<gh;y++)for(let x=ex-2;x<=ex+4;x++)m[y*gw+x]=0;
  const seen=new Uint8Array(gw*gh),dist=new Int32Array(gw*gh).fill(-1),q=[(gh-1)*gw+ex+1];seen[q[0]]=1;dist[q[0]]=0;
  for(let i=0;i<q.length;i++){const c=q[i],x=c%gw,y=(c-x)/gw;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=gw||yy>=gh)continue;const k=yy*gw+xx;if(!seen[k]&&!m[k]){seen[k]=1;dist[k]=dist[c]+1;q.push(k)}}}
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const t=(m[y*gw+x]||!seen[y*gw+x])?TT.CWALL:TT.CAVE;set(Zr.x0+x,Zr.y0+y,t)}
  // stanza delle pietre: il posto aperto più lontano dall'ingresso
  let best=null,bd=-1;for(let y=4;y<gh-4;y++)for(let x=4;x<gw-4;x++){let ok=true;for(let dy=-2;dy<=2&&ok;dy++)for(let dx=-2;dx<=2;dx++)if(m[(y+dy)*gw+x+dx]||!seen[(y+dy)*gw+x+dx]){ok=false;break}if(ok&&dist[y*gw+x]>bd){bd=dist[y*gw+x];best=[Zr.x0+x,Zr.y0+y]}}
  if(!best)best=[280,120];rect(best[0]-3,best[1]-2,best[0]+3,best[1]+2,TT.CAVE);
  W.stones.push({x:best[0]-3,y:best[1]-2,z},{x:best[0]+3,y:best[1]-2,z},{x:best[0],y:best[1]+2,z});W.caveRoom=best;
  W.carts.push({x:best[0]-1,y:best[1]-6,z,own:0});rect(best[0]-1,best[1]-6,best[0]+1,best[1]-5,TT.CAVE);
  rect(gx-2,Zr.y1-6,gx+4,Zr.y1-1,TT.PATH);gate(z,gx,'s','grotta');
  W.carts.push({x:gx+2,y:Zr.y1-5,z,own:1});
  thirdsY(z,['Il cuore della grotta','Le gallerie','La grotta d\'ingresso'],['mag','pull','key'])}
 // ---------- 9 L'Altopiano ----------
 {const z=9,Zr=ZONES[z];rect(Zr.x0,Zr.y0,Zr.x1,Zr.y1,TT.SAND);frame(Zr.x0,Zr.y0,Zr.x1,Zr.y1,TT.MESA);frame(Zr.x0+1,Zr.y0+1,Zr.x1-1,Zr.y1-1,TT.MESA);
  const gx=390,sx=366,sy=40;
  for(let k=0;k<34;k++){const cx=Zr.x0+6+Math.floor(r()*(Zr.x1-Zr.x0-12)),cy=Zr.y0+6+Math.floor(r()*(Zr.y1-Zr.y0-12)),rx=2+Math.floor(r()*4),ry=2+Math.floor(r()*3);if(Math.abs(cx-gx-1)<rx+5&&cy>Zr.y1-18||Math.hypot(cx-sx,cy-sy)<rx+9)continue;
   for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++)if(x*x/(rx*rx)+y*y/(ry*ry)<=1)set(cx+x,cy+y,TT.MESA)}
  rect(sx-4,sy-3,sx+4,sy+3,TT.SAND);W.stones.push({x:sx-3,y:sy-2,z},{x:sx+3,y:sy-2,z},{x:sx,y:sy+3,z});
  rect(gx,Zr.y1-6,gx+2,Zr.y1-1,TT.PATH);gate(z,gx,'s','altopiano');
  W.carts.push({x:gx+3,y:Zr.y1-6,z,own:1},{x:420,y:12,z,own:0});rect(gx+3,Zr.y1-6,gx+5,Zr.y1-5,TT.PATH);rect(420,12,422,13,TT.SAND);
  const seen=new Set(),q=[[gx+1,Zr.y1-2]];seen.add(id(gx+1,Zr.y1-2));while(q.length){const[x,y]=q.pop();for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,k=id(xx,yy);if(Z[k]!==z||seen.has(k)||BLOCK[T[k]])continue;seen.add(k);q.push([xx,yy])}}
  for(let y=Zr.y0;y<=Zr.y1;y++)for(let x=Zr.x0;x<=Zr.x1;x++){const k=id(x,y);if(!BLOCK[T[k]]&&!seen.has(k)&&T[k]!==TT.PATH)T[k]=TT.MESA}
  thirdsX(z,['Le mesas a ovest','Il canyon','Le mesas a est'],['rob','inc','key'])}
 // ---------- 10 Il Frutteto: file di alberi da frutto tra le file di rape ----------
 {const z=10,Zr=ZONES[z];frame(Zr.x0,Zr.y0,Zr.x1,Zr.y1,TT.FENCE);rect(Zr.x0+2,Zr.y0+2,Zr.x1-2,Zr.y1-2,TT.SOIL);
  const gx=279;const strips=[];for(let y=Zr.y0+10;y+6<Zr.y1-6;y+=15)strips.push(y);
  strips.forEach((y0,si)=>{rect(Zr.x0+2,y0,Zr.x1-2,y0+6,TT.GRASS);const yc=y0+3;for(let x=Zr.x0+5+(si%2)*3;x<=Zr.x1-5;x+=6){if(si===2&&x>=gx-12&&x<=gx+14)continue;set(x,yc,TT.TREE);W.trees.push({x,y:yc,k:'frutto'})}});
  const sy=strips[2]+3;W.stones.push({x:gx-5,y:sy-1,z},{x:gx+7,y:sy-1,z},{x:gx+1,y:sy+2,z});
  rect(gx,Zr.y1-12,gx+2,Zr.y1-1,TT.PATH);gate(z,gx,'s','frutteto');
  W.carts.push({x:gx+4,y:strips[strips.length-1]+2,z,own:1},{x:Zr.x0+6,y:strips[0]+2,z,own:0});
  thirdsX(z,['I meli a ovest','I peri di mezzo','I ciliegi a est'],['spd','inc','key'])}
 // ---------- 11 Le Terrazze ----------
 {const z=11,Zr=ZONES[z];frame(Zr.x0,Zr.y0,Zr.x1,Zr.y1,TT.ROCK);frame(Zr.x0+1,Zr.y0+1,Zr.x1-1,Zr.y1-1,TT.ROCK);
  rect(Zr.x0+2,Zr.y0+2,Zr.x1-2,Zr.y1-2,TT.SOIL);
  const ledges=[19,30,41,52,63,74,85];W.terr={ledges,x0:Zr.x0,x1:Zr.x1,y0:Zr.y0,y1:Zr.y1};
  ledges.forEach((y,k)=>{rect(Zr.x0+2,y,Zr.x1-2,y,TT.STEP);const gx=k%2?Zr.x0+6:Zr.x1-8;rect(gx,y,gx+2,y,TT.STAIR)});
  rect(50,44,62,49,TT.GRASS);W.stones.push({x:51,y:45,z},{x:61,y:45,z},{x:56,y:48,z});
  for(let k=0;k<26;k++){const x=Zr.x0+4+Math.floor(r()*(Zr.x1-Zr.x0-8)),y=Zr.y0+4+Math.floor(r()*(Zr.y1-Zr.y0-8));if(T[id(x,y)]===TT.SOIL&&T[id(x,y-1)]!==TT.STEP&&T[id(x,y+1)]!==TT.STEP&&Math.abs(x-56)>4)set(x,y,TT.ROCK)}
  rect(55,Zr.y1-9,57,Zr.y1-1,TT.PATH);gate(z,55,'s','terrazze');
  W.carts.push({x:59,y:Zr.y1-8,z,own:1},{x:30,y:9,z,own:0});rect(59,Zr.y1-8,61,Zr.y1-7,TT.PATH);rect(30,9,32,10,TT.PATH);
  thirdsY(z,['Le terrazze alte','Le terrazze di mezzo','Le terrazze basse'],['inc','spd','key'])}
 // ---------- 12 Il Grande Cancello ----------
 {const z=12,Zr=ZONES[z];frame(Zr.x0,Zr.y0,Zr.x1,Zr.y1,TT.WALL);frame(Zr.x0+1,Zr.y0+1,Zr.x1-1,Zr.y1-1,TT.WALL);
  for(let y=Zr.y0+2;y<=Zr.y1-2;y++)for(let x=Zr.x0+2;x<=Zr.x1-2;x++){const bx=(x-Zr.x0-3)%8,by=(y-Zr.y0-3)%7;set(x,y,(bx>=0&&by>=0&&bx<6&&by<5&&x>=Zr.x0+3&&x<=Zr.x1-3&&y>=Zr.y0+3&&y<=Zr.y1-3)?TT.SOIL:TT.PATH)}
  const jx=166,jy=46;rect(jx-10,jy-9,jx+14,jy+12,TT.PATH);W.juice={x:jx,y:jy};rect(jx,jy,jx+4,jy+3,TT.DECO);
  rect(166,Zr.y1-1,170,Zr.y1-1,TT.PATH);gate(z,166,'s','pietre',{w:5,extra:{grande:true}});
  W.carts.push({x:150,y:Zr.y1-4,z,own:1});rect(150,Zr.y1-4,152,Zr.y1-3,TT.PATH);
  sections(z,[['Il giardino d\'oro a ovest','inc',(x)=>x<168],['Il giardino d\'oro a est','fin',()=>true]])}

 // ---------- il parco con lo stagno (fuori dalle zone) ----------
 {const cx=224,cy=326;ell(cx,cy,40,15,TT.WATER);ell(cx,cy,6.5,4.5,TT.GRASS);
  for(let x=cx-42;x<=cx-6;x++)for(let y=cy-1;y<=cy+1;y++)if(T[id(x,y)]===TT.WATER)set(x,y,TT.BRIDGE);
  W.rock={x:cx,y:cy-1};set(cx,cy-1,TT.DECO);set(cx+1,cy-1,TT.DECO)}
 // alberi sparsi fuori dalle zone
 const nearRoad=(x,y)=>{for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const t=T[id(x+dx,y+dy)];if(t===TT.PATH||t===TT.GATE||t===TT.BRIDGE||t===TT.WATER)return true}return false};
 for(let y=4;y<WH-4;y++)for(let x=4;x<WW-4;x++){const k=id(x,y);if(Z[k]||T[k]!==TT.GRASS||nearRoad(x,y))continue;const ok=r()<(y>300?.022:.032);if(ok){T[k]=TT.TREE;W.trees.push({x,y,k:r()<.3?'pino':'tondo'})}}
 for(let y=0;y<WH;y+=2)for(let x=0;x<WW;x+=2)if(T[id(x,y)]===TT.DECO&&(x<3||y<3||x>=WW-3||y>=WH-3))W.trees.push({x:x+(hash2(x,y)<.5?0:1),y,k:hash2(y,x)<.35?'pino':'tondo'});
 W.gates.forEach(g=>{for(let y=g.y;y<g.y+g.h;y++)for(let x=g.x;x<g.x+g.w;x++)T[id(x,y)]=TT.GATE});
 W.carts.forEach(c=>{for(let y=c.y;y<c.y+2;y++)for(let x=c.x;x<c.x+3;x++)T[id(x,y)]=TT.DECO});
 W.stones.forEach(s=>set(s.x,s.y,TT.DECO));
 // piante
 for(let k=0;k<WW*WH;k++)if(PLANTABLE[T[k]]&&Z[k]){const x=k%WW,y=(k-x)/WW;let nearCart=false;for(const c of W.carts)if(x>=c.x-1&&x<=c.x+3&&y>=c.y-1&&y<=c.y+2){nearCart=true;break}if(nearCart)continue;if(S[k]===255)continue;W.PL.push(k)}
 W.PL.forEach(k=>{W.P[k]=1});
 W.zoneTot=new Array(ZONES.length).fill(0);W.secTot=new Array(W.secs.length).fill(0);W.PL.forEach(k=>{W.zoneTot[Z[k]]++;W.secTot[S[k]]++});
 // oggetti sparsi: forzieri, statuine, bersagli, fontane (nelle strisce d'erba tra zone e strade e nel parco)
 const free=(x,y)=>inb(x,y)&&!BLOCK[T[id(x,y)]]&&!W.P[id(x,y)]&&T[id(x,y)]!==TT.WATER;
 const notRoad=(x,y)=>T[id(x,y)]!==TT.PATH&&T[id(x,y)]!==TT.BRIDGE&&!Z[id(x,y)];
 const pickIn=(x0,y0,x1,y1,f)=>{for(let t=0;t<600;t++){const x=x0+Math.floor(r()*(x1-x0+1)),y=y0+Math.floor(r()*(y1-y0+1));if(free(x,y)&&(!f||f(x,y)))return[x,y]}return null};
 const strips=[];for(const[c0,c1]of COLS)for(const[r0,r1]of ROWS){strips.push([c0,r0,c1,r0+2],[c0,r1-2,c1,r1],[c0,r0,c0+2,r1],[c1-2,r0,c1,r1])}
 const park=[6,302,WW-7,WH-6];
 const spot=(i,n)=>{const s=i%3===2?park:strips[Math.floor(hash2(i,n)*strips.length)];return pickIn(s[0],s[1],s[2],s[3],notRoad)};
 for(let i=0;i<10;i++){const p=spot(i,1);if(p)W.chests.push({x:p[0],y:p[1],lv:1+i%3})}
 for(let z=2;z<=11;z++){const Zr=ZONES[z];for(let t=0;t<3000;t++){const x=Zr.x0+2+Math.floor(r()*(Zr.x1-Zr.x0-3)),y=Zr.y0+2+Math.floor(r()*(Zr.y1-Zr.y0-3)),k=id(x,y);if(W.P[k]&&!BLOCK[T[k]]){W.P[k]=0;W.PL.splice(W.PL.indexOf(k),1);W.zoneTot[z]--;W.secTot[S[k]]--;W.chests.push({x,y,lv:5,z});break}}}
 W.chests.push({x:224,y:329,lv:4});
 for(let i=0;i<20;i++){const p=spot(i+40,2);if(p)W.statues.push({x:p[0],y:p[1]})}
 for(let i=0;i<20;i++){let p=spot(i+80,3);if(i<4){const a=i/4*6.28;p=[Math.round(224+Math.cos(a)*22),Math.round(326+Math.sin(a)*9)]}if(p)W.targets.push({x:p[0],y:p[1]})}
 [['spd',113,60],['pull',224,150],['oro',337,250],['mag',113,250],['spd',300,320],['oro',140,320]].forEach(([k,x,y])=>{const p=pickIn(x-6,y-6,x+6,y+6,(a,b)=>notRoad(a,b)&&free(a+1,b))||[x,y];W.fountains.push({x:p[0],y:p[1],k});set(p[0],p[1],TT.DECO);set(p[0]+1,p[1],TT.DECO)});
 W.PL.sort((a,b)=>a-b);
 // altezze: le terrazze salgono di 1 m per gradone (in alto le più alte)
 {const t=W.terr;for(let y=t.y0;y<=t.y1;y++)for(let x=t.x0;x<=t.x1;x++){const k=id(x,y);let h=0;for(const L of t.ledges)if(y<=L)h++;W.H[k]=h;if(T[k]===TT.STAIR)W.H[k]=h-.5}}
 for(let k=0;k<WW*WH;k++){if(T[k]===TT.WATER)W.H[k]=-.45}
}
/* ===================== TEXTURE DIPINTE NEL CODICE ===================== */
function valueNoise(w,h,cell,seed){const r=rng(seed),gw=Math.ceil(w/cell)+2,gh=Math.ceil(h/cell)+2,g=new Float32Array(gw*gh);for(let i=0;i<g.length;i++)g[i]=r();
 const out=new Float32Array(w*h),sm=t=>t*t*(3-2*t);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const fx=x/cell,fy=y/cell,ix=Math.floor(fx),iy=Math.floor(fy),tx=sm(fx-ix),ty=sm(fy-iy);
  const a=g[iy*gw+ix],b=g[iy*gw+ix+1],c=g[(iy+1)*gw+ix],d=g[(iy+1)*gw+ix+1];out[y*w+x]=lerp(lerp(a,b,tx),lerp(c,d,tx),ty)}return out}
function canvasTex(c,rep){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping}t.anisotropy=4;return t}
const hexRGB=h=>{const n=parseInt(h.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255]};
/* terreno: 8 pixel per casella */
const GPX=8;
function groundCanvas(){const w=WW*GPX,h=WH*GPX;
 const small=mk(WW,WH),sg=small.getContext('2d'),id=sg.createImageData(WW,WH);
 const COL={0:'#5cae45',1:'#7a4d2c',2:'#c9a06a',3:'#5cae45',4:'#3e7f3a',5:'#7d736c',6:'#4a8a5a',7:'#4f9e3e',8:'#4a3b33',9:'#c9a06a',10:'#5cae45',11:'#8a8696',12:'#d29a5e',13:'#b4583c',14:'#9a8a78',15:'#3a2e2c',16:'#c9a06a',17:'#4f9e3e',18:'#9a8a78'};
 for(let k=0;k<WW*WH;k++){const c=hexRGB(COL[W.T[k]]||'#5cae45');id.data.set([c[0],c[1],c[2],255],k*4)}
 sg.putImageData(id,0,0);
 const c=mk(w,h),g=c.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(small,0,0,w,h);
 const im=g.getImageData(0,0,w,h),d=im.data,n1=valueNoise(w,h,48,11),n2=valueNoise(w,h,9,12),r=rng(5);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,tx=Math.floor(x/GPX),ty=Math.floor(y/GPX),t=W.T[ty*WW+tx];let m=1+(n1[i]-.5)*.22+(n2[i]-.5)*.12+(r()-.5)*.08;
  if(t===TT.SOIL){const fy=(y%GPX)/GPX;m*=fy<.18?.78:fy>.55&&fy<.75?1.1:1}
  if(t===TT.SAND){const fy=(y%GPX)/GPX;m*=fy<.15?.9:1}
  if(t===TT.PATH||t===TT.GATE)m*=r()<.06?.82:r()<.05?1.12:1;
  if(t===TT.GRASS&&n1[i]>.62){d[i*4]*=.96;d[i*4+2]*=.9}
  d[i*4]=clamp(d[i*4]*m,0,255);d[i*4+1]=clamp(d[i*4+1]*m,0,255);d[i*4+2]=clamp(d[i*4+2]*m,0,255)}
 g.putImageData(im,0,0);return c}
function detailCanvas(){const s=256,c=mk(s,s),g=c.getContext('2d'),im=g.createImageData(s,s),n=valueNoise(s,s,8,3),r=rng(9);
 for(let i=0;i<s*s;i++){const v=Math.round(128+(n[i]-.5)*70+(r()-.5)*40);im.data.set([v,v,v,255],i*4)}g.putImageData(im,0,0);return c}
function leafCanvas(base,hi,dark,seed){const s=128,c=mk(s,s),g=c.getContext('2d'),r=rng(seed);g.fillStyle=dark;g.fillRect(0,0,s,s);
 for(let i=0;i<1100;i++){const x=r()*s,y=r()*s,a=r()*6.28,l=4+r()*6,col=r()<.5?base:r()<.6?hi:dark;g.fillStyle=col;
  for(const dx of[-s,0,s])for(const dy of[-s,0,s]){g.beginPath();g.ellipse(x+dx,y+dy,l,l*.45,a,0,6.28);g.fill()}}
 return c}
function rockCanvas(base,seed,cracks){const s=128,c=mk(s,s),g=c.getContext('2d'),im=g.createImageData(s,s),n=valueNoise(s,s,16,seed),n2=valueNoise(s,s,4,seed+1),b=hexRGB(base);
 for(let i=0;i<s*s;i++){const m=.78+n[i]*.32+(n2[i]-.5)*.18;im.data.set([b[0]*m,b[1]*m,b[2]*m,255],i*4)}g.putImageData(im,0,0);
 if(cracks){const r=rng(seed+3);g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1;for(let i=0;i<14;i++){let x=r()*s,y=r()*s;g.beginPath();g.moveTo(x,y);for(let k=0;k<5;k++){x+=(r()-.5)*24;y+=(r()-.5)*24;g.lineTo(x,y)}g.stroke()}}
 return c}
function woodCanvas(base,seed){const s=64,c=mk(s,s),g=c.getContext('2d'),r=rng(seed),b=hexRGB(base);
 for(let x=0;x<s;x++){const m=.8+.25*Math.sin(x*.7+Math.sin(x*.13)*3)+(r()-.5)*.12;g.fillStyle=`rgb(${b[0]*m|0},${b[1]*m|0},${b[2]*m|0})`;g.fillRect(x,0,1,s)}
 for(let i=0;i<6;i++){g.fillStyle='rgba(40,20,10,.35)';g.fillRect(Math.floor(r()*s),Math.floor(r()*s),1,6+r()*10)}return c}
function brickCanvas(){const s=128,c=mk(s,s),g=c.getContext('2d'),r=rng(4);g.fillStyle='#6c6a7a';g.fillRect(0,0,s,s);
 for(let y=0;y<8;y++)for(let x=-1;x<5;x++){const ox=(y%2)*16;const v=150+Math.floor(r()*40);g.fillStyle=`rgb(${v},${v-4},${v+10})`;g.fillRect(x*32+ox+1,y*16+1,30,14)}return c}
function plasterCanvas(){const s=128,c=mk(s,s),g=c.getContext('2d'),im=g.createImageData(s,s),n=valueNoise(s,s,10,21),r=rng(2);for(let i=0;i<s*s;i++){const m=.92+n[i]*.1+(r()-.5)*.04;im.data.set([240*m,226*m,196*m,255],i*4)}g.putImageData(im,0,0);return c}
function roofCanvas(){const s=128,c=mk(s,s),g=c.getContext('2d');g.fillStyle='#a8452a';g.fillRect(0,0,s,s);for(let y=0;y<s;y+=16)for(let x=0;x<s;x+=16){const o=(y/16)%2*8;g.fillStyle='#c4572e';g.fillRect(x+o,y,12,14);g.fillStyle='#d8703e';g.fillRect(x+o+2,y,4,14);g.fillStyle='#8a3420';g.fillRect(x+o,y+13,12,2)}return c}
function grassBladeTex(){const c=mk(16,64),g=c.getContext('2d'),gr=g.createLinearGradient(0,64,0,0);gr.addColorStop(0,'#3a7f2c');gr.addColorStop(.6,'#6cbf4a');gr.addColorStop(1,'#b6e878');g.fillStyle=gr;g.beginPath();g.moveTo(1,64);g.quadraticCurveTo(6,30,8,0);g.quadraticCurveTo(10,30,15,64);g.fill();return c}
function hayCanvas(){const s=64,c=mk(s,s),g=c.getContext('2d'),r=rng(6);g.fillStyle='#d8b048';g.fillRect(0,0,s,s);for(let i=0;i<500;i++){g.strokeStyle=['#f0cc60','#b88e30','#e8c050','#c8a040'][i%4];g.beginPath();const x=r()*s,y=r()*s;g.moveTo(x,y);g.lineTo(x+(r()-.5)*4,y+6+r()*8);g.stroke()}return c}
/* ===================== TEXTURE "VERE" RIPETIBILI ===================== */
function pnoise(S,cells,seed){const r=rng(seed),g=new Float32Array(cells*cells);for(let i=0;i<g.length;i++)g[i]=r();const out=new Float32Array(S*S),sm=t=>t*t*(3-2*t);
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const fx=x/S*cells,fy=y/S*cells,ix=Math.floor(fx),iy=Math.floor(fy),tx=sm(fx-ix),ty=sm(fy-iy),x1=(ix+1)%cells,y1=(iy+1)%cells;
  out[y*S+x]=lerp(lerp(g[iy*cells+ix],g[iy*cells+x1],tx),lerp(g[y1*cells+ix],g[y1*cells+x1],tx),ty)}return out}
function fbm(S,seed,oct){const o=new Float32Array(S*S);let amp=.5,tot=0;for(let i=0;i<oct.length;i++){const n=pnoise(S,oct[i],seed+i*7);for(let k=0;k<o.length;k++)o[k]+=n[k]*amp;tot+=amp;amp*=.55}for(let k=0;k<o.length;k++)o[k]/=tot;return o}
/* disegna una macchia con rilievo (altezza + colore), ripetendola sui bordi */
function bump(S,H,Cl,cx,cy,rx,ry,hgt,col,mix_){const x0=Math.floor(cx-rx-1),x1=Math.ceil(cx+rx+1),y0=Math.floor(cy-ry-1),y1=Math.ceil(cy+ry+1);
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const dx=(x-cx)/rx,dy=(y-cy)/ry,d=dx*dx+dy*dy;if(d>1)continue;const xx=((x%S)+S)%S,yy=((y%S)+S)%S,i=yy*S+xx,h=Math.sqrt(1-d)*hgt;
  H[i]+=h*.6;if(col){const m=mix_*(1-d*.5);Cl[i*3]=lerp(Cl[i*3],col[0],m);Cl[i*3+1]=lerp(Cl[i*3+1],col[1],m);Cl[i*3+2]=lerp(Cl[i*3+2],col[2],m)}}}
function finishTex(S,H,Cl,shade){const c=mk(S,S),g=c.getContext('2d'),im=g.createImageData(S,S),nc=mk(S,S),ng=nc.getContext('2d'),nim=ng.createImageData(S,S);
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x,hl=H[y*S+(x+S-1)%S],hr=H[y*S+(x+1)%S],hu=H[((y+S-1)%S)*S+x],hd=H[((y+1)%S)*S+x];
  const nx=(hl-hr)*shade,ny=(hu-hd)*shade,l=Math.hypot(nx,ny,1);const lit=1+(nx*-.55+ny*-.55)/l*.9;
  im.data[i*4]=clamp(Cl[i*3]*lit,0,255);im.data[i*4+1]=clamp(Cl[i*3+1]*lit,0,255);im.data[i*4+2]=clamp(Cl[i*3+2]*lit,0,255);im.data[i*4+3]=255;
  nim.data[i*4]=(nx/l*.5+.5)*255;nim.data[i*4+1]=(ny/l*.5+.5)*255;nim.data[i*4+2]=(1/l*.5+.5)*255;nim.data[i*4+3]=255}
 g.putImageData(im,0,0);ng.putImageData(nim,0,0);return[c,nc]}
function soilTex(S,seed,base,hi,lo,stones){S=S||512;const r=rng(seed),H=new Float32Array(S*S),Cl=new Float32Array(S*S*3),n=fbm(S,seed,[4,8,16,32,64]),m=fbm(S,seed+50,[3,6]);
 const B=hexRGB(base),Hi=hexRGB(hi),Lo=hexRGB(lo);
 for(let i=0;i<S*S;i++){H[i]=n[i]*2;const t=clamp((n[i]-.3)*1.6,0,1),w=clamp((m[i]-.45)*3,0,1);for(let c=0;c<3;c++)Cl[i*3+c]=lerp(lerp(Lo[c],B[c],t),Lo[c]*.8,w*.6)}
 for(let k=0;k<900;k++){const rr=1.5+r()*r()*8;bump(S,H,Cl,r()*S,r()*S,rr,rr*(.6+r()*.4),.6+rr*.18,r()<.4?Hi:B,.35)}
 for(let k=0;k<(stones||40);k++){const rr=1.5+r()*4;const v=150+r()*60;bump(S,H,Cl,r()*S,r()*S,rr,rr*.75,3+rr*.5,[v,v*.95,v*.88],.9)}
 return finishTex(S,H,Cl,2.2)}
function grassTex(S,seed){S=S||512;const r=rng(seed),H=new Float32Array(S*S),Cl=new Float32Array(S*S*3),n=fbm(S,seed,[4,8,32]);
 const A=hexRGB('#4f8f2e'),B=hexRGB('#7fbf45'),Y=hexRGB('#b8c860');for(let i=0;i<S*S;i++){H[i]=n[i];for(let c=0;c<3;c++)Cl[i*3+c]=lerp(A[c],B[c],n[i])}
 const[c0]=finishTex(S,H,Cl,1);const g=c0.getContext('2d');
 for(let k=0;k<9000;k++){const x=r()*S,y=r()*S,l=4+r()*9,a=-1.57+(r()-.5)*1.1;const col=r()<.08?'#c8d870':r()<.5?'#5f9f35':r()<.6?'#8fd055':'#3f7a25';g.strokeStyle=col;g.lineWidth=1+r()*1.2;
  for(const dx of[-S,0,S])for(const dy of[-S,0,S]){g.beginPath();g.moveTo(x+dx,y+dy);g.lineTo(x+dx+Math.cos(a)*l,y+dy+Math.sin(a)*l);g.stroke()}}
 for(let k=0;k<60;k++){const x=r()*S,y=r()*S;g.fillStyle=r()<.5?'#f6f0d0':'#ffe36a';g.beginPath();g.arc(x,y,1.6,0,7);g.fill()}
 const nc=mk(4,4);nc.getContext('2d').fillStyle='rgb(128,128,255)';nc.getContext('2d').fillRect(0,0,4,4);return[c0,nc]}
function sandTex(S,seed){S=S||512;const r=rng(seed),H=new Float32Array(S*S),Cl=new Float32Array(S*S*3),n=fbm(S,seed,[4,8,16,64]);const A=hexRGB('#c98a50'),B=hexRGB('#e8b47a');
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x;const rip=Math.sin((y+n[i]*60)/S*Math.PI*2*14)*.5+.5;H[i]=n[i]*1.5+rip*.6;for(let c=0;c<3;c++)Cl[i*3+c]=lerp(A[c],B[c],n[i]*.7+rip*.3)}
 for(let k=0;k<70;k++){const rr=1.5+r()*4;bump(S,H,Cl,r()*S,r()*S,rr,rr*.7,2+rr*.4,[170,110,80],.8)}return finishTex(S,H,Cl,2.5)}
/* splat: quanta terra / sentiero / sabbia / grotta c'è in ogni punto */
function splatCanvases(){const SP=4,w=WW*SP,h=WH*SP;const a=mk(WW,WH),b=mk(WW,WH),ga=a.getContext('2d'),gb=b.getContext('2d'),ia=ga.createImageData(WW,WH),ib=gb.createImageData(WW,WH);
 for(let k=0;k<WW*WH;k++){const t=W.T[k];let s=0,p=0,sa=0,cv=0;
  if(t===TT.SOIL||t===TT.ROCK&&W.Z[k]===ZI('terrazze'))s=255;else if(t===TT.PATH||t===TT.GATE||t===TT.BRIDGE||t===TT.STAIR||t===TT.STEP||t===TT.HOUSE)p=255;else if(t===TT.SAND||t===TT.MESA||t===TT.ROCK&&W.Z[k]===ZI('dune'))sa=255;else if(t===TT.CAVE||t===TT.CWALL)cv=255;else if(t===TT.WATER)s=160;
  if(t===TT.DECO&&W.Z[k])p=200;
  ia.data.set([s,p,sa,255],k*4);ib.data.set([cv,0,0,255],k*4)}
 ga.putImageData(ia,0,0);gb.putImageData(ib,0,0);
 const up=src=>{const c=mk(w,h),g=c.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.filter='blur(1.4px)';g.drawImage(src,0,0,w,h);return c};return[up(a),up(b)]}
function leafTexture(kind,seed,vein){const S=256,c=mk(S,S),g=c.getContext('2d'),r=rng(seed);g.clearRect(0,0,S,S);
 const shape=(w)=>{g.beginPath();g.moveTo(S/2,S-4);if(kind==='lobiX'){for(let i=0;i<=30;i++){const t=i/30,y=S-4-t*(S-12),ww=Math.sin(Math.PI*Math.min(1,t*1.05))*w*(1+.14*Math.sin(t*22));g.lineTo(S/2+ww,y)}for(let i=30;i>=0;i--){const t=i/30,y=S-4-t*(S-12),ww=Math.sin(Math.PI*Math.min(1,t*1.05))*w*(1+.14*Math.sin(t*22+1));g.lineTo(S/2-ww,y)}}
  else if(kind==='piuma'){for(let i=0;i<=24;i++){const t=i/24,y=S-4-t*(S-12),ww=(t>.1?Math.sin(Math.PI*t)*w*(i%2?1:.45):6);g.lineTo(S/2+ww,y)}for(let i=24;i>=0;i--){const t=i/24,y=S-4-t*(S-12),ww=(t>.1?Math.sin(Math.PI*t)*w*(i%2?1:.45):6);g.lineTo(S/2-ww,y)}}
  else{g.bezierCurveTo(S/2+w*1.25,S*.72,S/2+w*.9,S*.18,S/2,6);g.bezierCurveTo(S/2-w*.9,S*.18,S/2-w*1.25,S*.72,S/2,S-4)}g.closePath()};
 const w=kind==='largo'?S*.46:kind==='piuma'?S*.4:S*.4;shape(w);const gr=g.createLinearGradient(0,S,0,0);gr.addColorStop(0,'#cfe8b0');gr.addColorStop(.5,'#ffffff');gr.addColorStop(1,'#e8f6d0');g.fillStyle=gr;g.fill();
 g.save();g.clip();const gr2=g.createLinearGradient(0,0,S,0);gr2.addColorStop(0,'rgba(0,40,0,.28)');gr2.addColorStop(.5,'rgba(0,0,0,0)');gr2.addColorStop(1,'rgba(0,40,0,.28)');g.fillStyle=gr2;g.fillRect(0,0,S,S);
 g.strokeStyle=vein||'rgba(255,255,230,.85)';g.lineWidth=5;g.beginPath();g.moveTo(S/2,S);g.lineTo(S/2,8);g.stroke();
 g.lineWidth=2.2;g.strokeStyle=vein||'rgba(255,255,220,.6)';for(let i=1;i<9;i++){const y=S-10-i*(S-30)/9;for(const s of[-1,1]){g.beginPath();g.moveTo(S/2,y);g.quadraticCurveTo(S/2+s*w*.35,y-18,S/2+s*w*.85,y-34);g.stroke()}}
 for(let i=0;i<400;i++){g.fillStyle=`rgba(0,30,0,${r()*.06})`;g.fillRect(r()*S,r()*S,2,2)}
 g.restore();g.strokeStyle='rgba(0,50,0,.35)';g.lineWidth=2;shape(w);g.stroke();return c}
function bulbTexture(seed){const S=128,c=mk(S,S),g=c.getContext('2d'),r=rng(seed);g.fillStyle='#ffffff';g.fillRect(0,0,S,S);
 for(let i=0;i<120;i++){g.fillStyle=`rgba(60,30,10,${.08+r()*.18})`;g.beginPath();g.ellipse(r()*S,r()*S,1+r()*2,.6+r(),0,0,7);g.fill()}
 for(let i=0;i<30;i++){g.strokeStyle='rgba(80,50,20,.25)';g.beginPath();const x=r()*S,y=r()*S;g.moveTo(x,y);g.lineTo(x+(r()-.5)*10,y+4+r()*8);g.stroke()}return c}
function leatherTex(){const S=256,H=new Float32Array(S*S),Cl=new Float32Array(S*S*3),n=fbm(S,71,[4,8,16]),m=fbm(S,72,[3,6,12]),r=rng(73);const A=hexRGB('#c8a272'),B=hexRGB('#dcc094'),D=hexRGB('#6e5034');
 for(let i=0;i<S*S;i++){H[i]=n[i];const wear=clamp((m[i]-.5)*3,0,1);for(let c=0;c<3;c++)Cl[i*3+c]=lerp(lerp(A[c],B[c],n[i]),D[c],wear*.55)}
 return finishTex(S,H,Cl,1.5)}
function fabricTex(base,seed){const S=128,c=mk(S,S),g=c.getContext('2d'),r=rng(seed);g.fillStyle=base;g.fillRect(0,0,S,S);for(let y=0;y<S;y+=2){g.fillStyle=`rgba(0,0,0,${.05+r()*.05})`;g.fillRect(0,y,S,1)}for(let x=0;x<S;x+=2){g.fillStyle=`rgba(255,255,255,${.03+r()*.04})`;g.fillRect(x,0,1,S)}
 for(let i=0;i<30;i++){g.fillStyle=`rgba(70,45,20,${.05+r()*.1})`;g.beginPath();g.ellipse(r()*S,r()*S,4+r()*12,3+r()*8,r()*3,0,7);g.fill()}return c}
function wheatTex(){const S=256,c=mk(S,S),g=c.getContext('2d'),r=rng(88);g.fillStyle='#d8b058';g.fillRect(0,0,S,S);for(let i=0;i<3000;i++){g.strokeStyle=['#f0d080','#c89a40','#e8c060','#b88a30'][i%4];g.beginPath();const x=r()*S,y=r()*S;g.moveTo(x,y);g.lineTo(x+(r()-.5)*2,y-4-r()*6);g.stroke()}
 for(let y=0;y<S;y+=16){g.fillStyle='rgba(120,80,20,.12)';g.fillRect(0,y,S,3)}return c}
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
/* ===================== COSTRUZIONE DELLA SCENA ===================== */
let renderer,scene,camera,sun,hemi,amb,clock;
const SC={};// riferimenti a mesh, istanze ecc.
const TEX={};
const floorH=k=>W.T[k]===TT.BRIDGE?.06:W.H[k];
function tileOf(x,z){const tx=Math.floor(x/U),ty=Math.floor(z/U);if(tx<0||ty<0||tx>=WW||ty>=WH)return -1;return ty*WW+tx}
function groundAt(x,z){const k=tileOf(x,z);return k<0?0:floorH(k)}
function texRep(c,r){const t=canvasTex(c,true);if(r)t.repeat.set(r,r);return t}
function addDetail(mat,tex,scale){mat.onBeforeCompile=s=>{s.uniforms.detail={value:tex};
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform sampler2D detail;').replace('#include <map_fragment>',`#include <map_fragment>
 float dt=texture2D(detail,vWP.xz*${(scale||.55).toFixed(3)}).r*.6+texture2D(detail,vWP.xz*.11).r*.4;diffuseColor.rgb*=mix(.74,1.26,dt);`)}}
/* scatola con UV in metri (per texture ripetute) */
function boxM(w,h,d,sx,sy,sz){const g=new THREE.BoxGeometry(w,h,d,sx||1,sy||1,sz||1),uv=g.attributes.uv,n=g.attributes.normal;
 for(let i=0;i<uv.count;i++){const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));let a,b;if(nx>.5){a=d;b=h}else if(ny>.5){a=w;b=d}else{a=w;b=h}uv.setXY(i,uv.getX(i)*a,uv.getY(i)*b)}return g}
function jitter(g,amt,seed,keepBottom){const p=g.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);if(keepBottom&&v.y<.01)continue;const kx=Math.round(v.x*20),ky=Math.round(v.y*20),kz=Math.round(v.z*20);
  p.setXYZ(i,v.x+(hash2(kx*3+ky,kz+seed)-.5)*amt,v.y+(hash2(kz+ky*5,kx+seed*3)-.5)*amt*.5,v.z+(hash2(kx+seed,kz*7+ky)-.5)*amt)}g.computeVertexNormals();return g}
const QUAL=[{pr:1.25,sh:2048,soft:true,ao:false,bloom:true},{pr:1,sh:1024,soft:false,ao:false,bloom:true},{pr:.75,sh:0,soft:false,ao:false,bloom:false},{pr:1.5,sh:2048,soft:true,ao:true,bloom:true}];
function buildScene(container,q){const Q=QUAL[q||0];SC.Q=Q;
 renderer=new THREE.WebGLRenderer({antialias:q!==2,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,Q.pr));
 renderer.shadowMap.enabled=!!Q.sh;renderer.shadowMap.type=Q.soft?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;renderer.outputColorSpace=THREE.SRGBColorSpace;
 container.appendChild(renderer.domElement);renderer.domElement.id='cv3';
 scene=new THREE.Scene();scene.fog=new THREE.Fog('#c8d4de',45,190);
 camera=new THREE.PerspectiveCamera(72,1,.04,420);scene.add(camera);
 hemi=new THREE.HemisphereLight('#dfe8f0','#6a5a40',.35);scene.add(hemi);amb=new THREE.AmbientLight('#fff4e0',.0);scene.add(amb);
 sun=new THREE.DirectionalLight('#fff0dc',3.2);sun.castShadow=true;sun.shadow.mapSize.set(Q.sh||512,Q.sh||512);sun.castShadow=!!Q.sh;const sc=sun.shadow.camera;sc.left=-22;sc.right=22;sc.top=22;sc.bottom=-22;sc.near=1;sc.far=90;sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;scene.add(sun);scene.add(sun.target);
 mats();buildPlants();
 SC.composer=new EffectComposer(renderer);SC.composer.addPass(new RenderPass(scene,camera));if(Q.ao){SC.gtao=new GTAOPass(scene,camera,512,512);SC.gtao.updateGtaoMaterial({radius:.6,distanceExponent:1.5,thickness:1.5,scale:1.2,samples:8});SC.gtao.blendIntensity=.85;SC.composer.addPass(SC.gtao)}SC.bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.42,.7,.78);SC.bloom.enabled=Q.bloom;SC.composer.addPass(SC.bloom);SC.composer.addPass(new OutputPass());
 SC.grade=new ShaderPass({uniforms:{tDiffuse:{value:null},warm:{value:1}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform sampler2D tDiffuse;uniform float warm;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);vec3 col=c.rgb;float l=dot(col,vec3(.299,.587,.114));col=mix(vec3(l),col,1.08);col=(col-.5)*1.05+.5;col*=mix(vec3(1.),vec3(1.07,1.01,.88),warm);col+=vec3(.025,.012,0.)*warm;float v=distance(vUv,vec2(.5));col*=1.-smoothstep(.45,.9,v)*.38;gl_FragColor=vec4(col,c.a);}'});SC.composer.addPass(SC.grade);
 TEX.detail=canvasTex(detailCanvas(),true);TEX.detail.colorSpace=THREE.NoColorSpace;
 const nt=c=>{const t=canvasTex(c,true);t.colorSpace=THREE.NoColorSpace;return t};
 TEX.grass=PT.rocky_terrain_02.diff;TEX.grassN=PT.rocky_terrain_02.nor;TEX.soil=PT.farm_soil.diff;TEX.soilN=PT.farm_soil.nor;TEX.path=PT.dry_ground_rocks.diff;TEX.pathN=PT.dry_ground_rocks.nor;TEX.sand=PT.red_sand.diff;TEX.sandN=PT.red_sand.nor;TEX.cave=PT.forest_ground_04.diff;TEX.caveN=PT.forest_ground_04.nor;
 if(0){{const[a,b]=soilTex(512,1,'#6e4a30','#93684a','#3e2818',14);TEX.soil=canvasTex(a,true);TEX.soilN=nt(b)}
 {const[a,b]=soilTex(512,3,'#b8946a','#d8b88a','#8a6a48',420);TEX.path=canvasTex(a,true);TEX.pathN=nt(b)}{const[a,b]=sandTex(512,4);TEX.sand=canvasTex(a,true);TEX.sandN=nt(b)}
 }
 {const[a,b]=splatCanvases();TEX.splatA=canvasTex(a);TEX.splatA.colorSpace=THREE.NoColorSpace;TEX.splatB=canvasTex(b);TEX.splatB.colorSpace=THREE.NoColorSpace}
 TEX.leaf=texRep(leafCanvas('#3f9a48','#6cc868','#256b2f',4),2.5);TEX.rock=texRep(rockCanvas('#8f857c',31,true));TEX.crock=texRep(rockCanvas('#4a3c38',33,true));TEX.brick=texRep(brickCanvas());
 buildSky();SC.sky.visible=false;buildSkyHDR();buildTerrain();buildBlocks();buildRockWalls();fitTrees();buildTreesAsset();buildRocksAsset();buildPlantsInst();buildObjects();buildWater();buildDecoAsset();buildHedgeCards();
 SC.grass=new Map();SC.grassMat=grassMaterial();
}
function buildSkyHDR(){const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromEquirectangular(ENVTEX).texture;scene.environmentIntensity=.75;scene.background=SKYTEX;scene.backgroundIntensity=1;
 SC.sunDir=new THREE.Vector3(.553,.743,.377).normalize();SC.sky2={position:new THREE.Vector3(),visible:true}}
function buildSkyPhys(){const sky=new Sky();sky.scale.setScalar(4000);const u=sky.material.uniforms;u.turbidity.value=3.5;u.rayleigh.value=1.2;u.mieCoefficient.value=.004;u.mieDirectionalG.value=.86;
 const sd=new THREE.Vector3().setFromSphericalCoords(1,THREE.MathUtils.degToRad(76),THREE.MathUtils.degToRad(210));u.sunPosition.value.copy(sd);SC.sunDir=sd.clone();
 const pm=new THREE.PMREMGenerator(renderer);const es=new THREE.Scene();es.add(sky.clone());const rt=pm.fromScene(es,0,.1,1000);scene.environment=rt.texture;scene.environmentIntensity=.55;SC.sky2=sky;scene.add(sky)}
function buildSky(){const g=new THREE.SphereGeometry(400,32,16),m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:C3('#5a96d8')},hor:{value:C3('#ffd9a0')},sunDir:{value:new THREE.Vector3(.6,.32,.45).normalize()},night:{value:0}},
 vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 top,hor,sunDir;uniform float night;varying vec3 vP;void main(){float h=max(vP.y,0.);vec3 c=mix(hor,top,pow(h,.55));float s=max(dot(vP,sunDir),0.);c+=vec3(1.,.9,.7)*(pow(s,600.)*3.+pow(s,8.)*.25);c=mix(c,vec3(.03,.04,.1)+vec3(.05,.06,.12)*(1.-h),night);gl_FragColor=vec4(c,1.);}'});
 SC.sky=new THREE.Mesh(g,m);SC.sky.renderOrder=-1;scene.add(SC.sky)}
function groundMat(force){const m=new THREE.MeshStandardMaterial({roughness:.96});m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{nG:{value:TEX.grassN},nC:{value:TEX.caveN},tG:{value:TEX.grass},tS:{value:TEX.soil},tP:{value:TEX.path},tA:{value:TEX.sand},tC:{value:TEX.cave},nS:{value:TEX.soilN},nP:{value:TEX.pathN},nA:{value:TEX.sandN},spA:{value:TEX.splatA},spB:{value:TEX.splatB},detail:{value:TEX.detail}});
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>','#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform sampler2D tG,tS,tP,tA,tC,nS,nP,nA,nG,nC,spA,spB,detail;vec3 gSpl;float gCv;vec2 gUv;')
 .replace('#include <map_fragment>',`gUv=vWP.xz*.42;vec2 su=vec2(vWP.x/${(WW*U).toFixed(1)},1.-vWP.z/${(WH*U).toFixed(1)});gSpl=texture2D(spA,su).rgb;gCv=texture2D(spB,su).r;${force?'gSpl=vec3(1.,0.,0.);gCv=0.;':''}
 float mac=texture2D(detail,vWP.xz*.035).r;float mac2=texture2D(detail,vWP.xz*.011+.3).r;
 vec3 cg=mix(texture2D(tG,gUv*.7).rgb,texture2D(tG,gUv.yx*.23+.37).rgb,.35)*vec3(1.05,1.08,.9)*mix(.85,1.12,mac);vec3 cs=texture2D(tS,gUv*1.25).rgb*vec3(.82,.74,.66);vec3 cp=texture2D(tP,gUv*.9).rgb;vec3 ca=texture2D(tA,gUv*.7).rgb*vec3(1.08,.95,.85);vec3 cc=texture2D(tC,gUv).rgb*.75;
 float edge=texture2D(detail,vWP.xz*.9).r;float ws=smoothstep(.3,.7,gSpl.r+(edge-.5)*.5);float wp=smoothstep(.3,.7,gSpl.g+(edge-.5)*.5);float wa=smoothstep(.3,.7,gSpl.b+(edge-.5)*.4);float wc=smoothstep(.3,.7,gCv);
 vec3 col=mix(cg,cs*mix(.9,1.08,mac),ws);col=mix(col,cp,wp);col=mix(col,ca,wa);col=mix(col,cc,wc);diffuseColor.rgb*=col;`)
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 vec3 tn=(texture2D(nG,gUv*.7).xyz*2.-1.)*(1.-max(max(ws,wp),max(wa,wc)));tn+=(texture2D(nS,gUv*1.25).xyz*2.-1.)*ws*1.6;tn+=(texture2D(nC,gUv).xyz*2.-1.)*wc;tn+=(texture2D(nP,gUv*.9).xyz*2.-1.)*wp;tn+=(texture2D(nA,gUv*.7).xyz*2.-1.)*wa;normal=normalize(normal+(viewMatrix*vec4(tn.x*1.2,0.,tn.y*1.2,0.)).xyz);`)};return m}
/* terreno a blocchi di 32×32 caselle (mappa grande, 21/12 sera): ogni blocco ha una versione con i solchi
   (vicino) e una piatta (lontano); si disegnano solo i blocchi inquadrati. Le pareti tra caselle a quote diverse sono un pezzo solo. */
const TCH=32,GROUND=[];
function buildTerrain(){const CP=[],CN=[],CU=[],CI=[];
 const quad=(arr,nar,uvr,ia,a,b,c,d,n,uvs)=>{const o=arr.length/3;arr.push(...a,...b,...c,...d);for(let i=0;i<4;i++)nar.push(...n);uvr.push(...uvs);ia.push(o,o+2,o+1,o+1,o+2,o+3)};
 const PROF=[[0,0],[.18,.02],[.35,.07],[.5,.09],[.65,.07],[.82,.02],[1,0]],FLAT=[[0,0],[1,0]];
 const furrow=k=>{const t=W.T[k];return (t===TT.SOIL||t===TT.SAND||t===TT.CAVE)&&W.Z[k]};
 const mkGeo=(p,n,u,i)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(i);g.computeBoundingSphere();return g};
 const gm=groundMat(false);
 const chunkGeo=(cx0,cy0,hi,sz)=>{const P=[],N=[],UV=[],I=[];
  for(let y=cy0;y<Math.min(WH,cy0+sz);y++)for(let x=cx0;x<Math.min(WW,cx0+sz);x++){const k=y*WW+x,h=W.H[k],x0=x*U,x1=(x+1)*U,z0=y*U,z1=(y+1)*U;
   if(hi&&furrow(k)){const prof=PROF;const o=P.length/3;
    for(const[fz,dh]of prof){const zz=z0+fz*U;P.push(x0,h+dh,zz,x1,h+dh,zz);UV.push(x/WW,1-(y+fz)/WH,(x+1)/WW,1-(y+fz)/WH)}
    for(let i=0;i<prof.length;i++){const a=prof[Math.max(0,i-1)],b=prof[Math.min(prof.length-1,i+1)];const dz=(b[0]-a[0])*U,dy=b[1]-a[1];const l=Math.hypot(dz,dy);N.push(0,dz/l,-dy/l,0,dz/l,-dy/l)}
    for(let i=0;i<prof.length-1;i++){const a=o+i*2;I.push(a,a+2,a+1,a+1,a+2,a+3)}
    // fianchi del solco verso caselle che non sono solco: chiudono il buco sotto la cresta
    for(const[sx,xx]of[[-1,x0],[1,x1]]){const kn=k+sx;if(x+sx>=0&&x+sx<WW&&furrow(kn)&&Math.abs(W.H[kn]-h)<.01)continue;
     for(let i=0;i<prof.length-1;i++){const[f0,d0]=prof[i],[f1,d1]=prof[i+1];if(d0<=0&&d1<=0)continue;const oo=P.length/3,za=z0+f0*U,zb=z0+f1*U;
      P.push(xx,h+Math.max(0,d0),za,xx,h+Math.max(0,d1),zb,xx,h-.05,za,xx,h-.05,zb);for(let q=0;q<4;q++)N.push(sx,0,0);UV.push(x/WW,1-(y+f0)/WH,x/WW,1-(y+f1)/WH,x/WW,1-(y+f0)/WH,x/WW,1-(y+f1)/WH);I.push(oo,oo+2,oo+1,oo+1,oo+2,oo+3)}}}
   else quad(P,N,UV,I,[x0,h,z0],[x1,h,z0],[x0,h,z1],[x1,h,z1],[0,1,0],[x/WW,1-y/WH,(x+1)/WW,1-y/WH,x/WW,1-(y+1)/WH,(x+1)/WW,1-(y+1)/WH])}
  return mkGeo(P,N,UV,I)};
 // blocchi piatti da 64 caselle (pochi oggetti da disegnare); vicino, i 4 quarti da 32 con i solchi
 for(let cy0=0;cy0<WH;cy0+=TCH*2)for(let cx0=0;cx0<WW;cx0+=TCH*2){const lo=new THREE.Mesh(chunkGeo(cx0,cy0,false,TCH*2),gm);lo.receiveShadow=true;scene.add(lo);const subs=[];
  for(let sy=cy0;sy<Math.min(WH,cy0+TCH*2);sy+=TCH)for(let sx=cx0;sx<Math.min(WW,cx0+TCH*2);sx+=TCH){const hi=new THREE.Mesh(chunkGeo(sx,sy,true,TCH),gm);hi.receiveShadow=true;hi.visible=false;scene.add(hi);subs.push({cx:(sx+TCH/2)*U,cz:(sy+TCH/2)*U,hi})}
  GROUND.push({lo,subs,near:false})}
 SC.ground=GROUND[0].lo;
 // pareti verso le caselle più basse
 for(let y=0;y<WH;y++)for(let x=0;x<WW;x++){const k=y*WW+x,h=W.H[k],x0=x*U,x1=(x+1)*U,z0=y*U,z1=(y+1)*U;
  const nb=[[0,-1,[x0,z0],[x1,z0],[0,0,-1]],[0,1,[x1,z1],[x0,z1],[0,0,1]],[-1,0,[x0,z1],[x0,z0],[-1,0,0]],[1,0,[x1,z0],[x1,z1],[1,0,0]]];
  for(const[dx,dy,a,b,n]of nb){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=WW||yy>=WH)continue;const hn=W.H[yy*WW+xx];if(hn>=h-.01)continue;
   quad(CP,CN,CU,CI,[a[0],h,a[1]],[b[0],h,b[1]],[a[0],hn,a[1]],[b[0],hn,b[1]],n,[0,h,U*2,h,0,hn,U*2,hn])}}
 if(CP.length){const cm=new THREE.MeshStandardMaterial({map:PT.old_stone_wall.diff,normalMap:PT.old_stone_wall.nor,roughness:.95,side:THREE.DoubleSide});const cl=new THREE.Mesh(mkGeo(CP,CN,CU,CI),cm);cl.receiveShadow=true;cl.castShadow=true;scene.add(cl)}}
/* solchi solo entro ~40 m */
function groundLOD(px,pz){for(const c of GROUND){const near=c.subs.some(s=>Math.hypot(s.cx-px,s.cz-pz)-TCH*U*.7<34);if(near===c.near)continue;c.near=near;c.lo.visible=!near;for(const s of c.subs)s.hi.visible=near}}
function buildBlocks(){const hedge=[],rock=[],rockV=[],crock=[],mesa=[],wall=[],fence=[],curb=[];const T=W.T;
 // distanza dal bordo delle mesas (più alte al centro)
 const md=new Float32Array(WW*WH);{const q=[];for(let k=0;k<WW*WH;k++){if(T[k]===TT.MESA){const x=k%WW,y=(k-x)/WW;let edge=false;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const t=T[(y+dy)*WW+x+dx];if(t!==TT.MESA)edge=true}md[k]=edge?1:0;if(edge)q.push(k)}else md[k]=-1}
  for(let i=0;i<q.length;i++){const k=q[i],x=k%WW,y=(k-x)/WW;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const kk=(y+dy)*WW+x+dx;if(md[kk]===0){md[kk]=md[k]+1;q.push(kk)}}}}
 const STRATA=['#a8644a','#bc7a58','#8e4e3a','#c88c64','#9a5a44','#b06e50'].map(C3),MTOP=C3('#8a9a50');
 for(let y=0;y<WH;y++)for(let x=0;x<WW;x++){const k=y*WW+x,t=T[k],cx=(x+.5)*U,cz=(y+.5)*U,h0=W.H[k];
  if(t===TT.HEDGE){const h=1.85+hash2(x,y)*.1;const g=boxM(U,h,U,1,2,1);g.translate(cx,h0+h/2,cz);hedge.push(g)}
  else if(t===TT.ROCK){const z=W.Z[k];const border=z===4&&(x<=7||y<=7||x>=69||y>=43);if(border){if(false){const h=(y>=43?1.3:y<=7?5.5:W.H[k]+2.2)+hash2(x,y)*1.2;const g=blob(.6+hash2(y,x)*.25,2,x*5+y*3,.35,true);g.scale(1,h/1.2,1);g.translate(cx,h*.42,cz);const a=C3('#8a8076'),b=C3('#b0a496');vcol(g,(c,xx,yy)=>c.copy(a).lerp(b,clamp(yy/h,0,1)));rockV.push(g)}}}
  else if(t===TT.CWALL){if(false){const z=ZONES[5],outer=x<=z.x0+1||x>=z.x1-1||y<=z.y0+1||y>=z.y1-1;const hh=outer?4.2+hash2(x,y)*1.2:3.9;const g=blob(.62+hash2(y,x)*.25,2,x*7+y,.35,true);g.scale(1,hh/1.3,1);g.translate(cx,hh*.42,cz);
    const a=C3(outer?'#8a7e74':'#4a4448'),b=C3(outer?'#a89a8c':'#6a6264');vcol(g,(c,xx,yy,zz)=>{c.copy(a).lerp(b,clamp(yy/hh,0,1));c.offsetHSL(0,0,(hash2(Math.round(xx*8),Math.round(zz*8+yy*6))-.5)*.08)});crock.push(g)}}
  else if(t===TT.MESA){if(false){const d=md[k];const hh=Math.min(7.2,2.4+d*1.1)+hash2(x,y)*.8;const g=blob(.7+hash2(y,x)*.3,2,x*13+y,.3,true);g.scale(1,hh/1.4,1);g.translate(cx,hh*.45,cz);
    vcol(g,(c,xx,yy,zz)=>{if(yy>hh*.86){c.copy(MTOP);return}const b=Math.floor((yy+Math.sin(xx*.9+zz*.5)*.2)/.42);c.copy(STRATA[((b%6)+6)%6]);c.offsetHSL(0,0,(hash2(Math.round(xx*10),Math.round(zz*10))-.5)*.05)});mesa.push(g)}}
  else if(t===TT.WALL){const h=2.8;const g=boxM(U,h,U);g.translate(cx,h/2,cz);wall.push(g);const cap=boxM(U+.06,.14,U+.06);cap.translate(cx,h+.07,cz);wall.push(cap)}
  else if(t===TT.FENCE){const isV=T[k-WW]===TT.FENCE||T[k+WW]===TT.FENCE,isH=T[k-1]===TT.FENCE||T[k+1]===TT.FENCE;
   if((x+y)%2===0||(isV&&isH)){const p=boxM(.09,.85,.09);p.translate(cx,.42,cz);fence.push(p);const cp=boxM(.12,.05,.12);cp.translate(cx,.87,cz);fence.push(cp)}
   const R_=T[k+1],D_=T[k+WW];if(R_===TT.FENCE||R_===TT.GATE){for(const hy of[.38,.66]){const r=boxM(U,.07,.04);r.translate(cx+U/2,hy,cz);fence.push(r)}}
   if(D_===TT.FENCE||D_===TT.GATE){for(const hy of[.38,.66]){const r=boxM(.04,.07,U);r.translate(cx,hy,cz+U/2);fence.push(r)}}}
  else if(t===TT.STEP){const g=boxM(U,.12,U);g.translate(cx,h0+.06,cz);curb.push(g)}
  else if(t===TT.STAIR){const g=boxM(U,.08,U*.5);g.translate(cx,h0+.04,cz-U*.25);curb.push(g)}}
 const add=(list,mat,cast)=>{if(!list.length)return null;const m=new THREE.Mesh(merge(list),mat);m.castShadow=cast!==false;m.receiveShadow=true;scene.add(m);return m};
 const hm=new THREE.MeshStandardMaterial({map:TEX.leaf,roughness:.9,color:'#ffffff'});SC.hedge=add(hedge,hm);
 add(rock,new THREE.MeshStandardMaterial({map:TEX.rock,roughness:.95,vertexColors:rock.some(g=>g.attributes.color),color:'#ffffff'}));
 add(crock,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}));add(rockV,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}));
 add(mesa,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}));
 add(wall,new THREE.MeshStandardMaterial({map:TEX.brick,roughness:.9}));
 add(fence,M.wood);add(curb,new THREE.MeshStandardMaterial({map:TEX.rock,roughness:.9,color:'#d8d0c4'}));
 // tetto della grotta (da fuori sembra una collina di roccia)
 const z=ZONES[ZI('grotta')];const w=(z.x1-z.x0+1)*U,d=(z.y1-z.y0+1)*U;const slab=new THREE.Mesh(boxM(w,.5,d),new THREE.MeshStandardMaterial({map:TEX.rock,roughness:1,color:'#8fb070'}));slab.position.set((z.x0*U+w/2),3.6+.25,z.y0*U+d/2);slab.castShadow=true;slab.receiveShadow=true;scene.add(slab);SC.caveRoof=slab;
 const r=rng(42);
 const bush=[];for(let i=0;i<90;i++){const g=blob(.5+r()*.5,2,i+400,.3,true);g.scale(1,.7,1);g.translate(z.x0*U+r()*w,4.1,z.y0*U+r()*d);vcol(g,(c,x,y)=>c.copy(C3('#3f8a35')).lerp(C3('#7ccc4c'),clamp((y-4.1)/.6,0,1)));bush.push(g)}add(bush,M.vc);
}
function buildTrees(){const protos={tondo:[],pino:[],frutto:[]};for(let i=0;i<3;i++){protos.tondo.push(treeGeo('tondo',100+i));protos.pino.push(treeGeo('pino',200+i));protos.frutto.push(treeGeo('frutto',300+i))}
 const buckets=new Map();for(const t of W.trees){const v=Math.floor(hash2(t.x,t.y)*3),key=t.k+v;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(t)}
 const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),s=new THREE.Vector3(),p=new THREE.Vector3(),e=new THREE.Euler();
 for(const[key,list]of buckets){const kind=key.slice(0,-1),v=+key.slice(-1),geo=protos[kind][v];const im=new THREE.InstancedMesh(geo,M.vc,list.length);
  list.forEach((t,i)=>{const border=t.x<3||t.y<3||t.x>=WW-3||t.y>=WH-3;const sc=(border?1.45:1)*(.85+hash2(t.y,t.x)*.45);e.set(0,hash2(t.x+1,t.y)*6.28,0);q.setFromEuler(e);s.set(sc,sc*(.9+hash2(t.x,t.y+3)*.25),sc);p.set((t.x+.5)*U,W.H[t.y*WW+t.x],(t.y+.5)*U);m4.compose(p,q,s);im.setMatrixAt(i,m4)});
  im.castShadow=true;im.receiveShadow=true;scene.add(im)}
 // colline oltre il bordo
 const hills=[];const r=rng(9);for(let i=0;i<60;i++){const side=i%4,a=r();let x,z;if(side===0){x=a*WW*U;z=-6-r()*10}else if(side===1){x=a*WW*U;z=WH*U+6+r()*10}else if(side===2){x=-6-r()*10;z=a*WH*U}else{x=WW*U+6+r()*10;z=a*WH*U}
  const g=blob(8+r()*8,2,i,.15);g.scale(1,.45,1);g.translate(x,-1,z);vcol(g,(c,xx,yy)=>c.copy(C3('#3f8a35')).lerp(C3('#86c95a'),clamp(yy/6,0,1)));hills.push(g)}
 const hm=new THREE.Mesh(merge(hills),M.vc);scene.add(hm)}
/* piante a blocchi di 16x16 caselle: così si disegnano solo quelle vicine e inquadrate */
const PCH=16;
function plantMatrix(k,m4,sc0){const x=k%WW,y=(k-x)/WW;const q=new THREE.Quaternion(),s=new THREE.Vector3(),p=new THREE.Vector3(),e=new THREE.Euler();
 const sc=(1.35+hash2(x*3,y)*.45)*(sc0==null?1:sc0);e.set((hash2(x,y*3)-.5)*.15,hash2(x,y)*6.28,(hash2(y,x*5)-.5)*.15);q.setFromEuler(e);s.set(sc,sc,sc);
 p.set((x+.5+(hash2(x+9,y)-.5)*.2)*U,W.H[k]+.1,(y+.5+(hash2(x,y+9)-.5)*.12)*U);return m4.compose(p,q,s)}
function plantPos(k,v){const x=k%WW,y=(k-x)/WW;return v.set((x+.5+(hash2(x+9,y)-.5)*.2)*U,W.H[k]+.1,(y+.5+(hash2(x,y+9)-.5)*.12)*U)}
function buildPlantsInst(){const P_=PLANT[1];const cw=Math.ceil(WW/PCH),chs=new Map();
 SC.pidx=new Int32Array(WW*WH).fill(-1);SC.pch=new Int32Array(WW*WH).fill(-1);SC.chunks=[];
 for(const k of W.PL){const x=k%WW,y=(k-x)/WW,c=Math.floor(y/PCH)*cw+Math.floor(x/PCH);if(!chs.has(c))chs.set(c,[]);chs.get(c).push(k)}
 const lo=P_.bulbLo||P_.bulb,m4=new THREE.Matrix4();
 for(const[c,list]of chs){const lm=new THREE.InstancedMesh(P_.leaves,P_.lmat,list.length),bm=new THREE.InstancedMesh(lo,P_.bmat,list.length);
  lm.castShadow=bm.castShadow=true;lm.receiveShadow=bm.receiveShadow=true;lm.userData.plant=bm.userData.plant=true;
  list.forEach((k,i)=>{SC.pidx[k]=i;SC.pch[k]=SC.chunks.length;plantMatrix(k,m4);lm.setMatrixAt(i,m4);bm.setMatrixAt(i,m4)});
  lm.computeBoundingSphere();bm.computeBoundingSphere();lm.boundingSphere.radius+=.6;bm.boundingSphere.radius+=.6;
  scene.add(lm,bm);const cx=(c%cw+.5)*PCH*U,cz=(Math.floor(c/cw)+.5)*PCH*U;SC.chunks.push({lm,bm,cx,cz,dirty:false,list})}}
const ZERO=new THREE.Matrix4().makeScale(0,0,0);
function setPlantMatrix(k,m4){const ch=SC.chunks[SC.pch[k]],i=SC.pidx[k];if(!ch)return;ch.lm.setMatrixAt(i,m4);ch.bm.setMatrixAt(i,m4);ch.dirty=true}
function hidePlant(k){setPlantMatrix(k,ZERO)}
function showPlant(k,sc){const m4=new THREE.Matrix4();setPlantMatrix(k,plantMatrix(k,m4,sc))}
function flushPlants(){for(const ch of SC.chunks)if(ch.dirty){ch.dirty=false;ch.lm.instanceMatrix.needsUpdate=true;ch.bm.instanceMatrix.needsUpdate=true}}
/* lontano: niente rape (si vedono solo le foglie), ancora più lontano niente piante; ombre solo vicino */
function plantLOD(px,pz){const sh=!!SC.Q.sh;for(const ch of SC.chunks){const d=Math.hypot(ch.cx-px,ch.cz-pz);ch.lm.visible=d<52;ch.bm.visible=d<22;ch.lm.castShadow=sh&&d<12;ch.bm.castShadow=sh&&d<8}decoLOD(px,pz);groundLOD(px,pz);if(typeof objLOD==='function')objLOD(px,pz)}
/* le copie di modelli sparse per tutta la mappa (rocce, erbe, alberi) divise a blocchi di 20 m:
   così si disegnano solo quelle vicine e inquadrate, e fanno ombra solo quelle vicine */
const DECO=[];
/* unisce i pezzi fermi di un gruppo che hanno lo stesso materiale: meno oggetti da disegnare.
   I pezzi che si muovono (quelli citati in userData: coperchi, ruote, occhi…) restano separati. */
function bakeGroup(root){const keep=new Set();const mark=o=>{if(!o||!o.isObject3D)return;o.traverse(c=>keep.add(c))};
 for(const k in root.userData){const v=root.userData[k];if(Array.isArray(v))v.forEach(mark);else mark(v)}
 root.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(root.matrixWorld).invert();const groups=new Map(),done=[];
 root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||keep.has(o)||o===root)return;if(Array.isArray(o.material))return;let p=o.parent,ok=true;while(p&&p!==root){if(keep.has(p)){ok=false;break}p=p.parent}if(!ok)return;
  const g=o.geometry;const sig=o.material.uuid+'|'+Object.keys(g.attributes).sort().join(',')+'|'+(o.castShadow?1:0);if(!groups.has(sig))groups.set(sig,[]);groups.get(sig).push(o)});
 for(const[sig,list]of groups){if(list.length<2)continue;const geos=[];for(const o of list){let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();for(const k of Object.keys(g.morphAttributes||{}))delete g.morphAttributes[k];g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));geos.push(g)}
  let mg=null;try{mg=mergeGeometries(geos,false)}catch(e){mg=null}if(!mg)continue;const m=new THREE.Mesh(mg,list[0].material);m.castShadow=list[0].castShadow;m.receiveShadow=list[0].receiveShadow;m.renderOrder=list[0].renderOrder;
  root.add(m);list.forEach(o=>{o.parent.remove(o);done.push(o)})}
 return root}
function bakeScene(){for(const c of scene.children.slice()){if(c.isGroup&&!c.userData.noBake)bakeGroup(c)}(SC.gates||[]).forEach(g=>{if(g.userData.planks)bakeGroup(g.userData.planks)})}
function chunkInstances(){const list=[];scene.traverse(o=>{if(o.isInstancedMesh&&o.count>12&&!o.userData.plant)list.push(o)});
 for(const im of list){const C=im.userData.tree?40:20;if(!im.geometry.boundingSphere)im.geometry.computeBoundingSphere();const gr=im.geometry.boundingSphere.radius;const cells=new Map(),m4=new THREE.Matrix4(),v=new THREE.Vector3();
  for(let i=0;i<im.count;i++){im.getMatrixAt(i,m4);v.setFromMatrixPosition(m4);const key=Math.floor(v.x/C)+','+Math.floor(v.z/C);if(!cells.has(key))cells.set(key,[]);cells.get(key).push(m4.clone())}
  if(cells.size<2){DECO.push({m:im,cx:null,r:gr,cast:im.castShadow});continue}
  for(const[key,ms]of cells){const n=new THREE.InstancedMesh(im.geometry,im.material,ms.length);ms.forEach((m,i)=>n.setMatrixAt(i,m));n.castShadow=im.castShadow;n.receiveShadow=im.receiveShadow;n.computeBoundingSphere();
   const[a,b]=key.split(',').map(Number);scene.add(n);DECO.push({m:n,cx:(a+.5)*C,cz:(b+.5)*C,r:gr,cast:im.castShadow,tree:im.userData.tree})}
  scene.remove(im)}}
function decoLOD(px,pz){const sh=!!SC.Q.sh;for(const d of DECO){if(d.cx==null)continue;const dist=Math.hypot(d.cx-px,d.cz-pz);const big=d.r>1.2;d.m.visible=dist<(d.tree==='cards'?72:d.tree?130:big?100:32);d.m.castShadow=sh&&d.cast&&dist<(big?30:16)}}
function moundGeo(){const g=new THREE.SphereGeometry(.24,16,7,0,Math.PI*2,0,Math.PI/2);g.scale(1,.2,1);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i);const n=(hash2(Math.round(x*40),Math.round(z*40))-.5)*.06;p.setXYZ(i,x+n,y+(y>.001?n*.6:0)-.012,z+n)}g.computeVertexNormals();return g}
function buildObjects(){SC.carts=[];SC.chests=[];SC.stones=[];SC.fount=[];SC.targets=[];SC.statues=[];SC.gates=[];
 const at=(o,x,y,ry)=>{o.position.set(x*U,W.H[Math.floor(y)*WW+Math.floor(x)]||0,y*U);if(ry)o.rotation.y=ry;scene.add(o);return o};
 for(const d of W.deco){if(d.k==='house'){at(houseModel(),d.x+6,d.y+5.6)}
  if(d.k==='hay'){const h=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.9,20),new THREE.MeshStandardMaterial({map:TEX.hay||(TEX.hay=texRep(hayCanvas())),roughness:1}));h.rotation.z=Math.PI/2;h.castShadow=true;const g=new THREE.Group();h.position.y=.5;g.add(h);at(g,d.x+1,d.y+.5,hash2(d.x,d.y)*3)}
  if(d.k==='well'){const g=new THREE.Group(),st=new THREE.MeshStandardMaterial({map:TEX.rock,color:'#c8c0d0'});const ring=new THREE.Mesh(new THREE.CylinderGeometry(.55,.6,.7,16,1,true),st);ring.position.y=.35;g.add(ring);
   const wt=new THREE.Mesh(new THREE.CircleGeometry(.52,16),M.water);wt.rotation.x=-Math.PI/2;wt.position.y=.2;g.add(wt);for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.08,1.4,.08),M.woodDark);p.position.set(s*.55,.7,0);g.add(p)}
   const rf=new THREE.Mesh(new THREE.ConeGeometry(.85,.55,4),new THREE.MeshStandardMaterial({map:TEX.roof||canvasTex(roofCanvas(),true)}));rf.position.y=1.62;rf.rotation.y=Math.PI/4;g.add(rf);g.traverse(o=>{if(o.isMesh)o.castShadow=true});at(g,d.x+1,d.y+.5)}}
 for(const c of W.carts){const m=cartModel();at(m,c.x+1.5,c.y+1,Math.PI);m.visible=!!c.own;SC.carts.push(m)}
 for(const c of W.chests){SC.chests.push(at(chestModel(),c.x+.5,c.y+.5,hash2(c.x,c.y)*6.28))}
 W.stones.forEach((s,i)=>SC.stones.push(at(stoneModel(i*7+1),s.x+.5,s.y+.5,hash2(s.x,s.y)*6.28)));
 const FC={spd:'#5fd0ff',pull:'#ff8a5a',oro:'#ffd23f',mag:'#c98bff'};
 for(const f of W.fountains){const m=fountainModel(FC[f.k]);m.scale.setScalar(.75);SC.fount.push(at(m,f.x+1,f.y+.5))}
 if(W.juice){const m=fountainModel('#b06bd6');m.scale.setScalar(1.6);SC.juice=at(m,W.juice.x+2.5,W.juice.y+2)}
 for(const t of W.targets){const m=targetModel();SC.targets.push(at(m,t.x+.5,t.y+.5,hash2(t.x,t.y)*6.28));if(W.T[t.y*WW+t.x]===TT.WATER)m.position.y=-.3}
 for(const s of W.statues)SC.statues.push(at(statueModel(),s.x+.5,s.y+.5));
 // la rapa nella roccia
 {const g=new THREE.Group();const b=new THREE.Mesh(rockGeo(77,1.2),M.vcFlat);g.add(b);const lv=new THREE.Mesh(PLANT[1].leaves,PLANT[1].lmat);lv.scale.setScalar(4.2);lv.position.y=.95;g.add(lv);const bu=new THREE.Mesh(PLANT[1].bulb,PLANT[1].bmat);bu.scale.setScalar(4.2);bu.position.y=.95;g.add(bu);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});SC.rock=at(g,W.rock.x+1,W.rock.y+.5)}
 for(const gt of W.gates){const g=gateModel(gt);scene.add(g);SC.gates.push(g)}
 // ponte
 const pl=[];for(let k=0;k<WW*WH;k++)if(W.T[k]===TT.BRIDGE){const x=k%WW,y=(k-x)/WW;const b=boxM(U*.98,.08,U);b.translate((x+.5)*U,.02,(y+.5)*U);pl.push(b)}
 if(pl.length){const m=new THREE.Mesh(merge(pl),M.wood);m.receiveShadow=true;m.castShadow=true;scene.add(m)}}
function gateModel(gt){const g=new THREE.Group(),len=(gt.h>1?gt.h:gt.w)*U;
 if(gt.grande){const bars=new THREE.MeshStandardMaterial({color:'#2a2a36',metalness:.6,roughness:.4}),gold=new THREE.MeshStandardMaterial({color:'#ffd23f',metalness:.8,roughness:.25});
  for(let i=0;i<=12;i++){const b=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,3.2,6),bars);b.position.set(-len/2+i*len/12,1.6,0);g.add(b);const tip=new THREE.Mesh(new THREE.ConeGeometry(.06,.16,6),gold);tip.position.set(b.position.x,3.28,0);g.add(tip)}
  for(const y of[.4,1.6,2.9]){const r=new THREE.Mesh(new THREE.BoxGeometry(len,.08,.06),bars);r.position.y=y;g.add(r)}
  const em=new THREE.Mesh(PLANT[7].bulb,PLANT[7].bmat);em.scale.setScalar(3.2);em.position.set(0,2.05,.08);g.add(em);const el=new THREE.Mesh(PLANT[7].leaves,PLANT[7].lmat);el.scale.setScalar(3.2);el.position.set(0,2.05,.08);g.add(el)}
 else{const planks=new THREE.Group();for(let i=0;i<Math.round(len/.16);i++){const p=new THREE.Mesh(boxM(.13,1.15,.05),M.wood);p.position.set(-len/2+.08+i*.16,.65,0);planks.add(p)}
  for(const y of[.35,.95]){const r=new THREE.Mesh(boxM(len,.1,.06),M.woodDark);r.position.set(0,y,.04);planks.add(r)}const d=new THREE.Mesh(boxM(len*1.05,.08,.06),M.woodDark);d.rotation.z=Math.atan2(.6,len);d.position.set(0,.65,.05);planks.add(d);g.add(planks);g.userData.planks=planks}
 for(const s of[-1,1]){const p=new THREE.Mesh(boxM(.16,gt.grande?3.5:1.5,.16),gt.grande?new THREE.MeshStandardMaterial({map:TEX.brick}):M.woodDark);p.position.set(s*(len/2+.08),gt.grande?1.75:.75,0);g.add(p)}
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 g.position.set((gt.x+gt.w/2)*U,0,(gt.y+gt.h/2)*U);if(gt.h>1)g.rotation.y=Math.PI/2;return g}
function buildWater(){let z=[WW,WH,0,0];for(let k=0;k<WW*WH;k++)if(W.T[k]===TT.WATER||W.T[k]===TT.BRIDGE){const x=k%WW,y=(k-x)/WW;z[0]=Math.min(z[0],x);z[1]=Math.min(z[1],y);z[2]=Math.max(z[2],x+1);z[3]=Math.max(z[3],y+1)}const g=new THREE.PlaneGeometry((z[2]-z[0])*U,(z[3]-z[1])*U,1,1);g.rotateX(-Math.PI/2);
 const m=new THREE.MeshStandardMaterial({color:'#3a9ad8',roughness:.05,metalness:.2,transparent:true,opacity:.86});m.onBeforeCompile=s=>{s.uniforms.time=SC.wtime={value:0};
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float time;').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nvec3 wp=vViewPosition;normal=normalize(normal+vec3(sin(gl_FragCoord.x*.05+time*1.3)*.04,0.,cos(gl_FragCoord.y*.07+time)*.04));')};
 SC.water=new THREE.Mesh(g,m);SC.water.position.set((z[0]+z[2])/2*U,-.14,(z[1]+z[3])/2*U);SC.water.receiveShadow=true;scene.add(SC.water)}
function buildClouds(){const list=[];const r=rng(12);for(let i=0;i<60;i++){const cx=-40+r()*(WW*U+80),cz=-40+r()*(WH*U+80),cy=38+r()*14;for(let j=0;j<5;j++){const b=blob(3+r()*3,1,i*9+j,.2);b.scale(1.4,.55,1);b.translate(cx+(j-2)*3.4,cy+r()*1.5,cz+(r()-.5)*3);solid(b,'#ffffff');list.push(b)}}
 const m=new THREE.Mesh(merge(list),new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,emissive:C3('#d8e4f0'),emissiveIntensity:.55,fog:false}));scene.add(m);SC.clouds=m}
/* erba a ciuffi: pezzi da 16x16 caselle vicino alla telecamera */
function grassMaterial(){const m=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.85});m.onBeforeCompile=s=>{s.uniforms.time=SC.gtime={value:0};
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float time;').replace('#include <begin_vertex>',`#include <begin_vertex>
 vec3 ip=vec3(instanceMatrix[3][0],instanceMatrix[3][1],instanceMatrix[3][2]);float hh=position.y;float sw=sin(time*1.6+ip.x*.7+ip.z*.45)*.5+sin(time*2.7+ip.x*1.3)*.25;transformed.x+=sw*hh*hh*1.6;transformed.z+=sw*hh*hh*.8;`);
 s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);')};return m}
let BLADE=null;
function bladeGeo(){if(BLADE)return BLADE;const ps=[],cs=[],a=C3('#4a8a2a'),b=C3('#c2e27a');const w=.055,h=.24,segs=3;const tris=[];
 const g=new THREE.BufferGeometry();const P=[],Cc=[];for(let s=0;s<segs;s++){const y0=s/segs*h,y1=(s+1)/segs*h,w0=w*(1-s/segs),w1=w*(1-(s+1)/segs);const c0=a.clone().lerp(b,s/segs),c1=a.clone().lerp(b,(s+1)/segs);
  P.push(-w0/2,y0,0,w0/2,y0,0,w1/2,y1,0,-w0/2,y0,0,w1/2,y1,0,-w1/2,y1,0);for(const c of[c0,c0,c1,c0,c1,c1])Cc.push(c.r,c.g,c.b)}
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(Cc,3));g.computeVertexNormals();BLADE=g;return g}
const GCH=16;
function grassChunk(cx,cy){const list=[];for(let y=cy*GCH;y<(cy+1)*GCH&&y<WH;y++)for(let x=cx*GCH;x<(cx+1)*GCH&&x<WW;x++){const k=y*WW+x,t=W.T[k];if(t!==TT.GRASS&&t!==TT.TREE&&t!==TT.DECO&&t!==TT.FENCE)continue;
  const n=t===TT.GRASS?7:4;for(let i=0;i<n;i++)list.push([(x+hash2(x*7+i,y))*U,W.H[k],(y+hash2(x,y*7+i))*U,hash2(i,x+y)*6.28,.55+hash2(x+i,y)*.6])}
 if(!list.length)return null;const im=new THREE.InstancedMesh(bladeGeo(),SC.grassMat,list.length);const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),s=new THREE.Vector3(),p=new THREE.Vector3();
 list.forEach((b,i)=>{e.set(0,b[3],0);q.setFromEuler(e);s.set(1,b[4],1);p.set(b[0],b[1],b[2]);m4.compose(p,q,s);im.setMatrixAt(i,m4)});im.receiveShadow=true;im.frustumCulled=true;im.computeBoundingSphere();return im}
function updateGrass(px,pz,rad){const cx0=Math.floor((px/U-rad/U)/GCH),cx1=Math.floor((px/U+rad/U)/GCH),cy0=Math.floor((pz/U-rad/U)/GCH),cy1=Math.floor((pz/U+rad/U)/GCH);const want=new Set();
 for(let cy=Math.max(0,cy0);cy<=cy1;cy++)for(let cx=Math.max(0,cx0);cx<=cx1;cx++){const key=cy*100+cx;want.add(key);if(!SC.grass.has(key)){const m=grassChunk(cx,cy);SC.grass.set(key,m);if(m)scene.add(m)}}
 for(const[key,m]of SC.grass)if(!want.has(key)){if(m){scene.remove(m);m.dispose()}SC.grass.delete(key)}}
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
/* ===================== PARETI DI ROCCIA E COSE CHE NON DEVONO INVADERE I CAMPI (21/12 sera) =====================
   Moira: "nelle grotte le rocce certe si trapassano, certe no, in certi spazi non puoi accedere",
   "nelle terrazze ci sono dei fori", "quel cespuglio è in tutte le zone".
   Regola: quello che si vede deve coincidere con quello che blocca (le caselle BLOCK).
   - Le caselle di roccia (grotta, mesas, bordo e sassi delle terrazze) diventano una parete continua
     (un rilievo fatto a 3 campioni per casella) che sale proprio sul bordo della casella bloccata.
   - Massi, alberi ed erbe alte si rimpiccioliscono (o spariscono) se sporgerebbero su caselle dove si cammina. */
const WALL_S=3;// campioni per casella
function vnoise(x,z){const xi=Math.floor(x),zi=Math.floor(z),fx=x-xi,fz=z-zi,sx=fx*fx*(3-2*fx),sz=fz*fz*(3-2*fz);
 const a=hash2(xi,zi),b=hash2(xi+1,zi),c=hash2(xi,zi+1),d=hash2(xi+1,zi+1);return lerp(lerp(a,b,sx),lerp(c,d,sx),sz)}
function wfbm(x,z){return vnoise(x,z)*.6+vnoise(x*2.3+17,z*2.3+5)*.28+vnoise(x*5.1+3,z*5.1+11)*.12}
/* casella su cui si può stare (o vedere fino a terra): quella che una roccia non deve coprire */
function openTile(k){const t=W.T[k];return !BLOCK[t]&&t!==TT.WATER}
/* distanza (m) da (px,pz) alla casella aperta più vicina, cercando fino a rad caselle */
function distOpen(px,pz,rad){const tx=Math.floor(px/U),tz=Math.floor(pz/U);let best=rad*U;
 for(let dy=-rad;dy<=rad;dy++)for(let dx=-rad;dx<=rad;dx++){const x=tx+dx,y=tz+dy;if(x<0||y<0||x>=WW||y>=WH)continue;if(!openTile(y*WW+x))continue;
  const qx=clamp(px,x*U,(x+1)*U),qz=clamp(pz,y*U,(y+1)*U);const d=Math.hypot(px-qx,pz-qz);if(d<best)best=d}return best}
/* distanza (m) dalla casella con una rapa più vicina */
function distPlant(px,pz,rad){const tx=Math.floor(px/U),tz=Math.floor(pz/U);let best=rad*U;
 for(let dy=-rad;dy<=rad;dy++)for(let dx=-rad;dx<=rad;dx++){const x=tx+dx,y=tz+dy;if(x<0||y<0||x>=WW||y>=WH)continue;const k=y*WW+x;if(!W.P[k]&&W.T[k]!==TT.SOIL)continue;
  const qx=clamp(px,x*U,(x+1)*U),qz=clamp(pz,y*U,(y+1)*U);const d=Math.hypot(px-qx,pz-qz);if(d<best)best=d}return best}
const _radC={};function assetRadius(name){if(_radC[name]!=null)return _radC[name];let r=0;for(const p of partsOf(name)){const a=p.geo.attributes.position;for(let i=0;i<a.count;i++)r=Math.max(r,Math.hypot(a.getX(i),a.getZ(i)))}return _radC[name]=r||1}
/* tiene solo i massi che stanno dentro la roccia: li rimpicciolisce finché non toccano caselle aperte */
function fitRocks(name,list,slack){const R=assetRadius(name),out=[];slack=slack||1.25;
 for(const o of list){const free=distOpen(o.x,o.z,10);const sMax=free*slack/R;const s=Math.min(o.s,sMax);if(s<o.s*.4||s<.05)continue;const f=s/o.s;o.s=s;if(o.sy)o.sy=o.sy;out.push(o)}return out}

/* il rilievo: types = funzione (k)→true se la casella fa parte della parete; hw(k,d,x,z) altezza sopra il pavimento */
function rockWall(isW,hw,col,zone,mat){const z=zone,X0=Math.max(0,z.x0-1),Y0=Math.max(0,z.y0-1),X1=Math.min(WW-1,z.x1+1),Y1=Math.min(WH-1,z.y1+1);
 const nx=(X1-X0+1)*WALL_S,ny=(Y1-Y0+1)*WALL_S,S=WALL_S,du=U/S;const kind=new Int8Array(nx*ny);// 0 niente, 1 parete, 2 anello (bordo sepolto)
 const tileAt=(i,j)=>(Y0+Math.floor(j/S))*WW+X0+Math.floor(i/S);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(isW(tileAt(i,j)))kind[j*nx+i]=1;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(kind[j*nx+i])continue;let nb=false;for(let b=-1;b<=1&&!nb;b++)for(let a=-1;a<=1;a++){const ii=i+a,jj=j+b;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;if(kind[jj*nx+ii]===1){nb=true;break}}if(nb)kind[j*nx+i]=2}
 const idx=new Int32Array(nx*ny).fill(-1),P=[],C=[],I=[],c=new THREE.Color();
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const q=j*nx+i;if(!kind[q])continue;const k=tileAt(i,j);let px=X0*U+(i+.5)*du,pz=Y0*U+(j+.5)*du,py;
  if(kind[q]===1){const d=distOpen(px,pz,7);const h=hw(k,d,px,pz);const prof=.55+.45*Math.min(1,d/.7);py=W.H[k]+h*prof+(wfbm(px*1.7,pz*1.7)-.5)*.35*Math.min(1,d/.35);
   if(d>.3){px+=(hash2(i*3+1,j*7)-.5)*.09;pz+=(hash2(i*5,j*3+2)-.5)*.09}col(c,k,d,py-W.H[k],px,pz)}
  else{py=W.H[k]-.06;col(c,k,0,0,px,pz)}
  idx[q]=P.length/3;P.push(px,py,pz);C.push(c.r,c.g,c.b)}
 for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=idx[j*nx+i],b=idx[j*nx+i+1],d=idx[(j+1)*nx+i],e=idx[(j+1)*nx+i+1];if(a<0||b<0||d<0||e<0)continue;
  // niente quadrati fatti solo di anello (sono sotto terra)
  if(kind[j*nx+i]===2&&kind[j*nx+i+1]===2&&kind[(j+1)*nx+i]===2&&kind[(j+1)*nx+i+1]===2)continue;I.push(a,d,b,b,d,e)}
 if(!I.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
 const m=new THREE.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m}
function rockMat(tex,col,scale){const m=new THREE.MeshStandardMaterial({map:(PT[tex]||{}).diff||null,vertexColors:true,roughness:.95,color:col||'#ffffff'});if(m.map)triplanar(m,scale||.45);return m}
function buildRockWalls(){
 // grotta
 {const z=ZONES[ZI('grotta')];rockWall(k=>W.T[k]===TT.CWALL,(k,d,x,zz)=>{const tx=k%WW,ty=(k-tx)/WW;const outer=tx<=z.x0+1||tx>=z.x1-1||ty<=z.y0+1||ty>=z.y1-1;return (outer?4.4:3.3)+wfbm(x*.35,zz*.35)*1.3+Math.min(1,d/1.2)*.6},
  (c,k,d,h,x,zz)=>{const n=wfbm(x*.9+3,zz*.9);c.setRGB(.42+n*.18,.39+n*.16,.37+n*.14);if(h>2.6)c.lerp(C3('#6d6a5c'),clamp((h-2.6)/1.5,0,1)*.5)},z,rockMat('rocky_terrain_02','#c8beb2',.42))}
 // mesas dell'altopiano: strati rossi, cima verdina
 {const z=ZONES[ZI('altopiano')],STR=['#a8644a','#bc7a58','#8e4e3a','#c88c64','#9a5a44','#b06e50'].map(C3),TOP=C3('#9a9a5a');
  rockWall(k=>W.T[k]===TT.MESA,(k,d,x,zz)=>Math.min(6.8,2.3+d*1.9)+wfbm(x*.3,zz*.3)*.9,
  (c,k,d,h,x,zz)=>{const b=Math.floor((h+Math.sin(x*.9+zz*.5)*.18)/.45);c.copy(STR[((b%6)+6)%6]);c.offsetHSL(0,0,(wfbm(x*3,zz*3)-.5)*.08);if(d>.9&&h>2.4)c.lerp(TOP,clamp((d-.9)/.6,0,1)*.7)},z,rockMat('dry_ground_rocks','#e8d8c8',.4))}
 // dune: sassi di arenaria
 {const zi=ZI('dune'),z=ZONES[zi];rockWall(k=>W.T[k]===TT.ROCK&&W.Z[k]===zi,(k,d,x,zz)=>1.1+d*1.6+wfbm(x*.6,zz*.6)*.8,
  (c,k,d,h,x,zz)=>{const n=wfbm(x*1.3,zz*1.3);c.setRGB(.78+n*.12,.62+n*.1,.44+n*.08)},z,rockMat('dry_ground_rocks','#f0e0c8',.45))}
 // terrazze: bordo e sassi
 {const zi=ZI('terrazze'),z=ZONES[zi],tr=W.terr;rockWall(k=>W.T[k]===TT.ROCK&&W.Z[k]===zi,(k,d,x,zz)=>{const tx=k%WW,ty=(k-tx)/WW;const border=tx<=tr.x0+1||ty<=tr.y0+1||tx>=tr.x1-1||ty>=tr.y1-1;return border?1.5+wfbm(x*.5,zz*.5)*1.1:.7+wfbm(x*.8,zz*.8)*.5},
  (c,k,d,h,x,zz)=>{const n=wfbm(x*1.1,zz*1.1);c.setRGB(.6+n*.18,.56+n*.16,.5+n*.14);if(h>1.4)c.lerp(C3('#7a8a50'),clamp((h-1.4)/1,0,1)*.4)},z,rockMat('rocky_terrain_02','#e0d6ca',.45))}
}
/* alberi: la chioma non deve coprire le rape. Raggio della chioma ≈ 1,6 m × scala */
function fitTrees(){const keep=[];for(const t of W.trees){const border=t.x<3||t.y<3||t.x>=WW-3||t.y>=WH-3;let sc=(border?1.5:1.05)*(.85+hash2(t.y,t.x)*.45);
  const cx=(t.x+.5)*U,cz=(t.y+.5)*U,free=distPlant(cx,cz,14)-.35;const sMax=free/1.6;if(sc>sMax)sc=sMax;
  if(sc<.55){if(!border&&W.T[t.y*WW+t.x]===TT.TREE)W.T[t.y*WW+t.x]=TT.GRASS;continue}t.sc=sc;keep.push(t)}W.trees=keep}
/* ===================== GIOCO: stato delle piante, raccolto, valori ===================== */
const RAC=window.RAC;
let gs=RAC.gs,ST=RAC.derive(gs);
const NOW=()=>performance.now()/1000;
let TIME=0;                                   // secondi di gioco (fermo in pausa)
const PS={ripe:new Uint8Array(WW*WH),dmg:new Float32Array(WW*WH),spec:new Uint8Array(WW*WH),harv:new Uint8Array(WW*WH),q:[],qi:0,grow:[]};
const SEC={cnt:[],tot:[],first:[]};
let ZONE=1,lastPlantZone=1;                   // zona dove sei / ultima zona con piante
function refreshST(){ST=RAC.derive(gs)}
const zoneAt=k=>k<0?0:W.Z[k];
const hpOf=k=>RAC.ZH[W.Z[k]]*(PS.spec[k]===2?2.5:1);
const valOf=k=>RAC.ZV[W.Z[k]]*ST.V;

/* --- bitset dei campi già raccolti almeno una volta (si salva come testo base64) --- */
function harvPack(){const n=W.PL.length,b=new Uint8Array(Math.ceil(n/8));W.PL.forEach((k,i)=>{if(PS.harv[k])b[i>>3]|=1<<(i&7)});let s='';for(let i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);return btoa(s)}
function harvUnpack(str){PS.harv.fill(0);if(!str)return;let s='';try{s=atob(str)}catch(e){return}W.PL.forEach((k,i)=>{const c=s.charCodeAt(i>>3)||0;if(c&(1<<(i&7)))PS.harv[k]=1})}
function initPlants(){PS.ripe.fill(0);PS.dmg.fill(0);PS.spec.fill(0);PS.q.length=0;PS.qi=0;PS.grow.length=0;
 harvUnpack(gs.harv);
 SEC.cnt=new Array(W.secs.length).fill(0);SEC.tot=W.secTot.slice();
 for(const k of W.PL){if(PS.harv[k]){PS.ripe[k]=0;hidePlant(k);SEC.cnt[W.S[k]]++}else{PS.ripe[k]=1;showPlant(k)}}
 for(const[k]of SPECM)clearSpecial(k);
 // in ogni zona tante mandragole quante pietre spente ci sono ancora
 for(const z of [...new Set(W.stones.map(s=>s.z))]){let need=W.stones.filter((s,i)=>s.z===z&&!gs.stones[i]).length;for(const k of mandPlaces()){if(need<=0)break;if(W.Z[k]===z&&!PS.harv[k]){setSpecial(k,2);need--}}}
 for(const c of W.chests)if(c.z){const k=c.y*WW+c.x;PS.ripe[k]=0}
 flushPlants()}

/* --- ricrescita --- */
/* niente ricrescita: resta solo la piccola animazione delle rape che spuntano (nuova stagione) */
function updateRegrow(){for(let i=PS.grow.length-1;i>=0;i--){const[k,t0]=PS.grow[i];const t=(TIME-t0)/.45;if(!PS.ripe[k]){PS.grow.splice(i,1);continue}
  if(t>=1){showPlant(k);PS.grow.splice(i,1)}else showPlant(k,.15+.85*(1-Math.pow(1-t,3)))}}
/* le mandragole stanno sempre negli stessi posti: 3 per ogni zona con le pietre, lontane tra loro */
let MANDK=null;
function mandPlaces(){if(MANDK)return MANDK;MANDK=[];for(const z of [...new Set(W.stones.map(s=>s.z))]){const l=W.PL.filter(k=>W.Z[k]===z).sort((a,b)=>hash2(a,777)-hash2(b,777));const got=[];
  for(const k of l){if(got.length>=3)break;const x=k%WW,y=(k-x)/WW;if(got.every(g=>{const gx=g%WW,gy=(g-gx)/WW;return Math.hypot(gx-x,gy-y)>14}))got.push(k)}MANDK.push(...got)}return MANDK}
/* --- rape speciali: 1 = rapa-bomba, 2 = mandragola --- */
const SPECM=new Map();
function setSpecial(k,t){PS.spec[k]=t;const v=plantPos(k,new THREE.Vector3());let m;
 if(t===1){m=bombModel()}else{m=mandrakeModel();m.scale.setScalar(1.25);const gl=new THREE.Mesh(new THREE.SphereGeometry(.45,14,10),new THREE.MeshBasicMaterial({color:'#b050ff',transparent:true,opacity:.22,depthWrite:false,blending:THREE.AdditiveBlending}));gl.position.y=.35;m.add(gl);const bm=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,14,8,1,true),new THREE.MeshBasicMaterial({color:'#c070ff',transparent:true,opacity:.28,depthWrite:false,blending:THREE.AdditiveBlending}));bm.position.y=7;m.add(bm);m.userData.beam=bm}
 m.position.copy(v);m.position.y-=.12;scene.add(m);SPECM.set(k,m);
 if(t===1)showPlant(k);else hidePlant(k)}
function clearSpecial(k){const m=SPECM.get(k);if(m){scene.remove(m);SPECM.delete(k)}PS.spec[k]=0}
let BOMBG=null;
function bombModel(){const g=new THREE.Group();if(!BOMBG){BOMBG={fuse:new THREE.CylinderGeometry(.008,.008,.12,5),spark:new THREE.SphereGeometry(.03,8,6),mat:new THREE.MeshStandardMaterial({color:'#2a2020',roughness:.6}),
  sm:new THREE.MeshBasicMaterial({color:'#ffcc55'}),ring:new THREE.MeshBasicMaterial({color:'#ff4a2a',transparent:true,opacity:.45,depthWrite:false})}}
 const f=new THREE.Mesh(BOMBG.fuse,BOMBG.mat);f.position.y=.3;f.rotation.z=.4;g.add(f);const s=new THREE.Mesh(BOMBG.spark,BOMBG.sm);s.position.set(-.025,.36,0);g.add(s);g.userData.spark=s;
 const r=new THREE.Mesh(new THREE.RingGeometry(.16,.22,24),BOMBG.ring);r.rotation.x=-Math.PI/2;r.position.y=.14;g.add(r);g.userData.ring=r;return g}
function animSpecials(t){for(const[k,m]of SPECM){if(PS.spec[k]===1){const s=m.userData.spark;s.scale.setScalar(.7+Math.random()*.8);m.userData.ring.material.opacity=.25+.25*Math.sin(t*8)}
 else{const far=Math.hypot(m.position.x-PL.x,m.position.z-PL.z)>50;if(m.userData.far!==far){m.userData.far=far;m.children.forEach(c=>{if(c!==m.userData.beam)c.visible=!far})}if(far)continue;/* lontane: si vede solo la colonna di luce */
  m.rotation.y=Math.sin(t*3)*.4;m.position.y=W.H[k]+.0+Math.abs(Math.sin(t*5))*.05;const L=m.userData.limbs;if(L)L.forEach((l,i)=>l.rotation.x=Math.sin(t*9+i)*.6)}}}

/* --- raccolto --- */
let combo=0,comboT=-9;
const MAND={active:-1,carry:false,since:0,zone:0};
// src: 'p' = te, 'r' = robot, 'b' = esplosione/biplano (conta come te)
function harvest(k,src,fx){if(!PS.ripe[k])return 0;PS.ripe[k]=0;PS.dmg[k]=0;const sp=PS.spec[k];
 if(sp)clearSpecial(k);hidePlant(k);mapMark(k);
 const z=W.Z[k];let v=valOf(k),crit=false;
 if(src!=='r'){if(TIME-comboT<ST.comboWin)combo=Math.min(ST.comboMax,combo+1);else combo=1;comboT=TIME;
  if(combo>gs.cnt.combo){gs.cnt.combo=combo}
  v*=1+ST.comboStep*(combo-1);if(Math.random()<ST.crit){crit=true;v*=5;gs.cnt.crit++}
  gs.cnt.pulled++;RAC.sess().pulled++}
 else{gs.cnt.robo++;v*=.8}
 if(BUFF.oro>TIME)v*=3;if(ST.twin&&Math.random()<ST.twin)v*=2;
 gs.r+=v;gs.earned+=v;gs.cnt.tot+=v;RAC.sess().earned+=v;earnLog.push(TIME,v);
 if(!PS.harv[k]){PS.harv[k]=1;const s=W.S[k];SEC.cnt[s]++;if(SEC.cnt[s]>=SEC.tot[s])sectionDone(s)}
 if(fx!==false)harvestFX(k,src,v,crit);
 if(src!=='b'&&ST.bomb>0&&Math.random()<ST.bomb){gs.cnt.bombs++;explode(plantPos(k,new THREE.Vector3()),2.6,ST.P*25,'b');sfx.boom(src==='r'&&!near(plantPos(k,_pp).x,_pp.z,20)?.2:.7)}
 if(sp===2){gs.mandBag=(gs.mandBag||0)+1;MAND.zone=z;carryMandrake(true);const nz=nextStoneZone();toast(nz?(nz===ZONE?'Hai strappato la mandragola! Portala su una pietra spenta qui vicino e premi E.':'Hai strappato la mandragola! Le pietre spente più vicine sono in '+RAC.ZN[nz]+': la tieni nel sacco finché non ci arrivi.'):'Hai strappato la mandragola! Tienila nel sacco: le prossime pietre sono in una zona che devi ancora aprire.','mand');RAC.save()}

 return v}
// danno a una pianta: se supera la durezza, si strappa
function hit(k,amount,src,fx){if(k<0||!PS.ripe[k])return false;if(PS.spec[k]===2&&src==='r')return false;PS.dmg[k]+=amount;if(PS.dmg[k]>=hpOf(k)){harvest(k,src,fx);return true}return false}
// tutte le piante in un cerchio (in metri)
function plantsInCircle(x,z,r,cb){const x0=Math.max(0,Math.floor((x-r)/U)),x1=Math.min(WW-1,Math.floor((x+r)/U)),y0=Math.max(0,Math.floor((z-r)/U)),y1=Math.min(WH-1,Math.floor((z+r)/U));let n=0;
 for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const k=ty*WW+tx;if(!PS.ripe[k])continue;const px=(tx+.5)*U-x,pz=(ty+.5)*U-z;if(px*px+pz*pz<=r*r){cb(k);n++}}return n}
function explode(p,r,dmg,src){let n=0;plantsInCircle(p.x,p.z,r,k=>{if(hit(k,dmg,src,n<14))n++});boomFX(p,r);hitTargets(p,r+.4);return n}

/* --- campi finiti --- */
function sectionDone(s){if(gs.secDone[s])return;gs.secDone[s]=1;const sc=W.secs[s],rw=sc.rw;
 if(rw==='key'){const key=RAC.GATEZ[sc.z];if(key)gs.keys.push(key)}else gs.secRw[rw]=(gs.secRw[rw]||0)+1;
 refreshST();sfx.fanfare();
 big('CAMPO RIPULITO!',sc.n+' · premio: '+(rw==='key'?(sc.z===ZONES.length-2?'la chiave del Grande Cancello':'la chiave del cancello di '+RAC.ZN[sc.z+1]):RAC.SECRW[rw]));
 if(rw==='fin')toast('Il torchio del succo nel Grande Cancello è pronto. Vai a berlo!','fin');
 if(Object.keys(gs.secDone).length>=W.secs.length)award('campi');RAC.save()}

/* --- mandragola --- */
// zona aperta con pietre spente: prima quella dove sei, poi la più bassa
function nextStoneZone(){const zs=[];W.stones.forEach((s,i)=>{if(!gs.stones[i]&&RAC.zoneOpen(gs,s.z))zs.push(s.z)});if(!zs.length)return 0;return zs.includes(ZONE)?ZONE:Math.min(...zs)}
function trySpawnMandrake(){}

/* --- guadagno al secondo (media degli ultimi 20 s) --- */
const earnLog=[];
function perSec(){while(earnLog.length&&earnLog[0]<TIME-20)earnLog.splice(0,2);let s=0;for(let i=1;i<earnLog.length;i+=2)s+=earnLog[i];return s/Math.min(20,Math.max(5,TIME))}
const BUFF={spd:0,pull:0,oro:0,mag:0,call:0};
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
  if(FIRE()&&k>=0){if(pullK!==k){pullK=k}const rate=powNow()*2.6*(id==='mani'?1:Math.max(1,t.p*RAC.toolLvMul(lv)*.6));
   const done=hit(k,rate*dt,'p');if(!done){AIM.tension=PS.dmg[k]/hpOf(k);pullAnim(k,AIM.tension);sfx.tug(AIM.tension)}else{pullK=-1;vmKick=1}}
  else{if(pullK>=0&&PS.ripe[pullK]){showPlant(pullK)}pullK=-1;if(k>=0)AIM.tension=PS.dmg[k]/hpOf(k)}
  if(id==='mani')return}
 if(id==='forcone'||id==='rastrello'){if(FIRE()&&toolCd<=0){toolCd=t.cd;vmSwing=1;sfx.whoosh();
   let n=0;if(id==='forcone'){const c=AIM.ok?AIM.p:AIM.p;n=plantsInCircle(c.x,c.z,area,k=>{hit(k,pw,'p')});dirtFX(c,.35,10);hitTargets(c,area+.2)}
   else{camera.getWorldDirection(_d);_d.y=0;_d.normalize();const a=new THREE.Vector3(PL.x,0,PL.z).addScaledVector(_d,.5),L=1.6+1.4*area,b=a.clone().addScaledVector(_d,L);
    const mid=a.clone().lerp(b,.5);plantsInCircle(mid.x,mid.z,L/2+.6,k=>{plantPos(k,_pp);const t_=clamp((( _pp.x-a.x)*_d.x+(_pp.z-a.z)*_d.z)/L,0,1);const qx=a.x+_d.x*L*t_,qz=a.z+_d.z*L*t_;if(Math.hypot(_pp.x-qx,_pp.z-qz)<=.45*area){hit(k,pw,'p');n++}});
    for(let i=0;i<4;i++){const c=a.clone().lerp(b,i/3);c.y=groundAt(c.x,c.z);dirtFX(c,.25,4)}hitTargets(mid,L/2)}
   if(AIM.k>=0)AIM.tension=PS.ripe[AIM.k]?PS.dmg[AIM.k]/hpOf(AIM.k):1}
  else if(AIM.k>=0)AIM.tension=PS.dmg[AIM.k]/hpOf(AIM.k);return}
 if(id==='aspira'){const on=FIRE();if(VMG&&VMG.userData.suck)VMG.userData.suck.visible=on;sfx.vacuum(on);
  if(on){camera.getWorldDirection(_d);_d.y=0;_d.normalize();const L=area,cosA=Math.cos(.42);let n=0;
   plantsInCircle(PL.x,PL.z,L,k=>{plantPos(k,_pp);const dx=_pp.x-PL.x,dz=_pp.z-PL.z,dl=Math.hypot(dx,dz)||1;if((dx*_d.x+dz*_d.z)/dl<cosA||n>40)return;n++;hit(k,pw*dt*1.8,'p',Math.random()<.5);if(PS.ripe[k])pullAnim(k,PS.dmg[k]/hpOf(k))});
   vmKick=Math.max(vmKick,.15);if(AIM.k>=0)AIM.tension=PS.ripe[AIM.k]?PS.dmg[AIM.k]/hpOf(AIM.k):1}return}
 if(id==='zolle'){if(FIRE()&&toolCd<=0){toolCd=t.cd;vmKick=1;sfx.launch();fireClod(pw,area)}return}
 if(id==='boomerang'){if(FIRE()&&!BOOM.on){throwBoomerang(pw,area)}}}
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
/* ===================== ROBOT STRAPPATORI ===================== */
const ROB=[];let robZone=1;const RES=new Uint8Array(WW*WH);
const CALL={on:0,x:0,z:0,cd:0,mesh:null};
const robEarn=[];
function walkableR(k){if(k<0)return false;const t=W.T[k];return !BLOCK[t]&&t!==TT.WATER}
function zoneHome(z){const c=W.carts.find(c=>c.z===z&&c.own)||W.carts.find(c=>c.z===z);if(c)return[(c.x+1.5)*U,(c.y+2.6)*U];const zz=ZONES[z];return[((zz.x0+zz.x1)/2)*U,((zz.y0+zz.y1)/2)*U]}
function syncRobots(){const want=Math.min(40,ST.robots);
 while(ROB.length<want){const m=bakeGroup(robotModel(0));m.scale.setScalar(1.15);scene.add(m);const[hx,hz]=zoneHome(robZone);const a=Math.random()*6.28;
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

 if(CALL.mesh){CALL.mesh.visible=CALL.on>TIME;if(CALL.mesh.visible){CALL.mesh.rotation.y=t*2;CALL.mesh.children[1].material.opacity=.35+.2*Math.sin(t*6)}}}
const near=(x,z,d)=>Math.hypot(x-PL.x,z-PL.z)<d;
function callRobots(){if(!ST.call){toast('Il Richiamo si compra nei Potenziamenti (B).','info');return}if(CALL.cd>TIME){toast('Il Richiamo è pronto tra '+Math.ceil(CALL.cd-TIME)+' s.','info');return}
 CALL.on=TIME+30+10*ST.call;CALL.cd=TIME+ST.callCd;CALL.x=PL.x;CALL.z=PL.z;gs.cnt.call++;
 if(!CALL.mesh){const g=new THREE.Group();const p=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,1.6,8),new THREE.MeshStandardMaterial({color:'#ddd',metalness:.6,roughness:.3}));p.position.y=.8;g.add(p);
  const b=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,40,16,1,true),new THREE.MeshBasicMaterial({color:'#5fd0ff',transparent:true,opacity:.4,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));b.position.y=20;g.add(b);
  CALL.mesh=g;scene.add(g)}
 CALL.mesh.position.set(PL.x,groundAt(PL.x,PL.z),PL.z);ROB.forEach(r=>{if(r.k>=0)RES[r.k]=0;r.k=-1;r.st='idle';r.wait=Math.random()*.3});
 sfx.beacon();toast('Richiamo! I robot corrono da te e lavorano al doppio per '+Math.round(CALL.on-TIME)+' s.','robot')}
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
/* ===================== INTERFACCIA: HUD, negozio, mappa, pausa, trofei ===================== */
const $=id=>document.getElementById(id);
const UI={open:null};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let TR=null;
function thumb(obj,opts){opts=opts||{};if(!TR){TR=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});TR.setSize(128,128);TR.outputColorSpace=THREE.SRGBColorSpace;TR.toneMapping=THREE.ACESFilmicToneMapping}
 const s=new THREE.Scene();s.add(new THREE.HemisphereLight('#ffffff','#806040',2.4));s.add(new THREE.AmbientLight('#ffffff',.6));const d=new THREE.DirectionalLight('#fff0d0',3);d.position.set(2,3,4);s.add(d);
 const o=obj;s.add(o);if(opts.rot)o.rotation.set(...opts.rot);o.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(o),c=box.getCenter(new THREE.Vector3()),sz=box.getSize(new THREE.Vector3()).length();
 const cam=new THREE.PerspectiveCamera(30,1,.01,100);const dir=new THREE.Vector3(...(opts.dir||[.6,.5,1])).normalize();cam.position.copy(c).add(dir.multiplyScalar(sz*(opts.z||1.25)));cam.lookAt(c);TR.render(s,cam);const u=TR.domElement.toDataURL();s.remove(o);return u}
const ICONS={};
function buildIcons(){ICONS.mani=thumb(itemMesh(1),{rot:[0,0,.5],dir:[.2,.3,1]});
 ICONS.forcone=thumb(pitchforkR(),{rot:[0,0,-.7],dir:[0,.2,1],z:.75});ICONS.rastrello=thumb(rakeR(),{rot:[0,0,-.7],dir:[0,.2,1],z:.75});ICONS.aspira=thumb(vacuumR(),{rot:[0,1.9,0],dir:[.3,.4,1]});ICONS.zolle=thumb(launcherR(),{rot:[0,1.6,0],dir:[.2,.4,1]});ICONS.boomerang=thumb(boomerangR(),{rot:[0,0,0],dir:[0,.2,1]});
 ICONS.rapa=ICONS.mani;ICONS.robot=thumb(robotModel(0),{dir:[.6,.4,1]});const sack=new THREE.Group();const sm=new THREE.Mesh(blob(.4,2,5,.15,true).scale(1,1.3,.9),new THREE.MeshStandardMaterial({color:'#c8a46a',roughness:.95}));sack.add(sm);const lf=new THREE.Mesh(PLANT[1].leaves,PLANT[1].lmat);lf.scale.setScalar(1.3);lf.position.y=.45;sack.add(lf);ICONS.concime=thumb(sack,{dir:[.5,.4,1]});{const tw=new THREE.Group();const a=itemMesh(1),b=itemMesh(1);a.position.x=-.07;a.rotation.z=.3;b.position.x=.07;b.rotation.z=-.3;tw.add(a,b);ICONS.gemelle=thumb(tw,{dir:[.2,.3,1]})}
 const gb=itemMesh(1);gb.traverse(o=>{if(o.isMesh)o.material=goldMat()});ICONS.oro=thumb(gb,{rot:[0,0,.4],dir:[.2,.3,1]});ICONS.chest=thumb(chestModel(),{dir:[.6,.6,1]});ICONS.mand=thumb(mandrakeModel(),{dir:[0,.2,1]});
 const bm=itemMesh(1);bm.add(bombModel());ICONS.bomba=thumb(bm,{dir:[.2,.4,1]});ICONS.biplano=thumb(planeModel(),{rot:[.3,2.4,0],dir:[.3,.5,1]})}
const UPICON={forza:'forcone',grosse:'rapa',ricresce:'gemelle',passo:'👢',critico:'⚡',combo:'🎵',robot:'robot',robotv:'💨',portata:'🖐️',bomba:'bomba',fiuto:'mand',richiamo:'📡',biplano:'biplano'};
const icHTML=k=>ICONS[k]?`<img src="${ICONS[k]}" alt="">`:`<span class="emo">${k}</span>`;

/* --- HUD fisso --- */
function buildHUD(){const h=$('hud');h.innerHTML=`
 <div class="top"><div class="money wood"><div class="n"><img src="${ICONS.rapa}" alt=""><span class="gold" id="hMoney">0</span></div><div class="ps" id="hPs">+0/s</div></div>
  <div class="field wood" id="hField"><div class="t ol" id="hZone">IL CORTILE</div><div class="lv">ZONA<b class="gold" id="hLv">1</b></div><div class="bar"><i id="hBar"></i><span id="hProg"></span></div></div></div>
 <div class="side wood" id="hSide"><h4 class="ol">Potenziamenti <span class="kb">B</span></h4><div id="hUps"></div></div>
 <div class="chips"><canvas id="mini" width="200" height="143"></canvas><div class="buffs" id="hBuffs"></div><div class="np ol" id="hNp"></div></div>
 <div class="tens" id="hTens"><div class="lb ol">TENSIONE</div><div class="pc gold" id="hTp">0%</div><div class="tube"><i id="hTi"></i></div><div class="combo ol" id="hCombo">Combo<b class="gold">x1</b></div></div>
 <div class="bottom wood" id="hTools"></div>
 <div class="cross" id="hCross"></div>
 <div class="prompt ol" id="hPrompt"></div>
 <div class="toasts" id="hToasts"></div>
 <div class="bigmsg" id="hBig"><b class="gold"></b><span class="ol"></span></div>
 <div class="zban gold" id="hZban"></div>
 <div class="floats" id="hFloats"></div>
 <div class="trophy wood" id="hTrophy"></div>
 <div class="carry wood" id="hCarry"><img src="${ICONS.mand}" alt=""><span class="ol" id="hCarryT"></span></div>`;
 hudTools();hudUps();$('hSide').onclick=()=>openShop()}
function hudTools(){const h=$('hTools');if(!h)return;const own=ownedTools();
 h.innerHTML=RAC.TOOLS.map((t,i)=>{const o=own.includes(t.id),lv=toolLv(t.id);return `<div class="slot ${gs.tool===t.id?'on':''} ${o?'':'lock'}" data-i="${i}"><span class="k">${i+1}</span>${icHTML(t.id)}<span class="ol">${t.n}</span>${o&&t.id!=='mani'?`<i class="lvp">${'●'.repeat(lv)}${'○'.repeat(RAC.TOOL_MAX-lv)}</i>`:''}</div>`}).join('')+
 `<div class="sep"></div><div class="slot ab ${ST.plane?'':'lock'}" id="hPlane"><span class="k">Q</span>${icHTML('biplano')}<span class="ol">Biplano</span><i class="cd"></i></div><div class="slot ab ${ST.call?'':'lock'}" id="hCall"><span class="k">F</span>${icHTML('📡')}<span class="ol">Richiamo</span><i class="cd"></i></div>`;
 h.querySelectorAll('.slot[data-i]').forEach(s=>{s.onclick=()=>selectTool(+s.dataset.i);s.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();selectTool(+s.dataset.i)},{passive:false})});const p=$('hPlane'),c=$('hCall');if(p)p.onclick=()=>callPlane();if(c)c.onclick=()=>callRobots()}
function cheapest(){const l=[];for(const u of RAC.UPG){const lv=gs.up[u.id]||0;if(lv>=u.max)continue;l.push({u,lv,c:RAC.upCost(u,lv)})}l.sort((a,b)=>a.c-b.c);return l}
let hudUpsT=0;
function hudUps(){const el=$('hUps');if(!el)return;const l=cheapest().slice(0,3);
 // anche il prossimo attrezzo, se c'è
 const nt=RAC.TOOLS.find(t=>t.id!=='mani'&&!(gs.tools[t.id]>0));
 let h=l.map(x=>`<div class="up ${gs.r>=x.c?'can':''}"><div class="ic">${icHTML(UPICON[x.u.id])}</div><div><b class="ol">${esc(x.u.n)}</b><small>Liv ${x.lv} → ${x.lv+1} · ${RAC.fmt(x.c)}</small></div></div>`).join('');
 if(nt)h+=`<div class="up ${gs.r>=nt.c?'can':''}"><div class="ic">${icHTML(nt.id)}</div><div><b class="ol">${esc(nt.n)}</b><small>Nuovo attrezzo · ${RAC.fmt(nt.c)}</small></div></div>`;
 if(_ht.ups!==h){_ht.ups=h;el.innerHTML=h}}
const _ht={};function sT(id,v){if(_ht[id]===v)return;_ht[id]=v;const e=$(id);if(e)e.textContent=v}function sH(id,v){if(_ht['h'+id]===v)return;_ht['h'+id]=v;const e=$(id);if(e)e.innerHTML=v}function sW(id,v){if(_ht['w'+id]===v)return;_ht['w'+id]=v;const e=$(id);if(e)e.style.width=v}
function updateHUD(dt){if(!$('hMoney'))return;
 sT('hMoney',RAC.fmt(gs.r));sT('hPs','+'+RAC.fmt(perSec())+'/s');
 // campo dove sei
 const k=tileOf(PL.x,PL.z),s=k>=0?W.S[k]:255,z=k>=0?W.Z[k]:0;
 if(z&&s!==255&&W.secs[s]){const sc=W.secs[s];sT('hZone',(ZONES[z].n+' · '+sc.n).toUpperCase());sT('hLv',String(z));const pc=Math.min(100,SEC.cnt[s]/SEC.tot[s]*100);sW('hBar',pc.toFixed(1)+'%');
  sT('hProg',gs.secDone[s]?'Campo ripulito ✓':RAC.fmt(SEC.cnt[s])+' / '+RAC.fmt(SEC.tot[s])+' zolle ripulite · premio: '+(sc.rw==='key'?'chiave':RAC.SECRW[sc.rw]))}
 else if(z){sT('hZone',ZONES[z].n.toUpperCase());sT('hLv',String(z));sW('hBar','0%');sT('hProg','')}
 else{sT('hZone','IN GIRO PER LA CAMPAGNA');sT('hLv','–');sW('hBar','0%');sT('hProg',RAC.cnt(gs.statues)+'/'+W.statues.length+' statuine · '+RAC.cnt(gs.chests)+'/'+W.chests.length+' forzieri')}
 // tensione
 const tn=AIM.rock>=0&&AIM.rock!=null?AIM.rock:AIM.tension;const show=(AIM.k>=0&&(gs.tool==='mani'||PS.spec[AIM.k]===2))||tn>0||combo>1&&TIME-comboT<ST.comboWin;
 $('hTens').classList.toggle('on',!!show);sT('hTp',Math.round(Math.min(1,tn)*100)+'%');$('hTi').style.height=Math.min(100,tn*100)+'%';
 const cv=TIME-comboT<ST.comboWin?combo:0;sH('hCombo','Combo<b class="gold">x'+Math.max(1,cv)+'</b>');$('hCombo').style.opacity=cv>1?1:.35;
 // mirino e scritta del tasto E
 const o=nearInter();const pr=$('hPrompt');if(o){sH('hPrompt',(TOUCH?'':'<span class="kb">E</span> ')+esc(o.t));pr.classList.add('on')}else pr.classList.remove('on');
 if(TOUCH){const b=$('tuse');if(b)b.classList.toggle('on',!!o)}
 $('hCross').classList.toggle('aim',AIM.k>=0);
 // abilità
 const cd=(el,on,cdT,tot)=>{const e=$(el);if(!e)return;const i=e.querySelector('.cd');const left=cdT-TIME;i.style.height=on&&left>0?Math.min(100,left/tot*100)+'%':'0%';e.classList.toggle('lock',!on)};
 cd('hPlane',ST.plane,PLANE.cd,ST.planeCd||1);cd('hCall',ST.call,CALL.cd,ST.callCd||1);
 // buff
 const bl=[];if(BUFF.spd>TIME)bl.push('💨 Corsa '+Math.ceil(BUFF.spd-TIME)+'s');if(BUFF.pull>TIME)bl.push('💪 Forza x2 '+Math.ceil(BUFF.pull-TIME)+'s');if(BUFF.oro>TIME)bl.push('✨ Rape x3 '+Math.ceil(BUFF.oro-TIME)+'s');if(BUFF.mag>TIME)bl.push('🖐️ Braccia lunghe '+Math.ceil(BUFF.mag-TIME)+'s');
 if(CALL.on>TIME)bl.push('📡 Richiamo '+Math.ceil(CALL.on-TIME)+'s');bl.push('🤖 '+ROB.length+' robot');sH('hBuffs',bl.map(b=>`<div class="ol">${b}</div>`).join(''));
 $('hCarry').classList.toggle('on',gs.mandBag>0);if(gs.mandBag>0){const nz=nextStoneZone();sT('hCarryT',(gs.mandBag>1?gs.mandBag+' mandragole nel sacco':'1 mandragola nel sacco')+(nz?' · pietre spente in '+RAC.ZN[nz]:' · le prossime pietre sono in una zona ancora chiusa'))}
 hudUpsT+=dt;if(hudUpsT>.5){hudUpsT=0;hudUps()}
 drawMini()}

/* --- minimappa --- */
let MAPC=null;
function mapCanvas(){if(MAPC)return MAPC;const c=mk(WW,WH),g=c.getContext('2d'),img=g.createImageData(WW,WH);
 const col={0:[86,130,60],1:[120,86,56],2:[196,170,120],3:[110,80,50],4:[46,92,40],5:[120,116,110],6:[70,130,190],7:[50,100,45],8:[60,52,46],9:[160,110,60],10:[190,120,90],11:[140,130,120],12:[200,120,80],13:[150,96,70],14:[110,80,50],15:[34,30,28],16:[160,120,80],17:[70,110,50],18:[150,140,120]};
 for(let k=0;k<WW*WH;k++){const c_=W.P[k]&&PS.ripe[k]?LEAFC:col[W.T[k]]||[90,90,90];img.data[k*4]=c_[0];img.data[k*4+1]=c_[1];img.data[k*4+2]=c_[2];img.data[k*4+3]=255}g.putImageData(img,0,0);return MAPC=c}
/* sulla mappa le zolle con le rape sono verdi, quelle già ripulite marroni */
const LEAFC=[96,168,64];function mapMark(k){if(!MAPC)return;const g=MAPC.getContext('2d');g.fillStyle='rgb(120,86,56)';g.fillRect(k%WW,Math.floor(k/WW),1,1)}
function drawMini(){const c=$('mini');if(!c)return;const g=c.getContext('2d'),w=c.width,h=c.height;const s=3;const px=PL.x/U,py=PL.z/U;
 g.save();g.fillStyle='#1a120c';g.fillRect(0,0,w,h);g.translate(w/2,h/2);g.scale(s,s);g.translate(-px,-py);g.imageSmoothingEnabled=false;g.drawImage(mapCanvas(),0,0);markers(g,1/s*1.4);g.restore();
 g.save();g.translate(w/2,h/2);g.rotate(-PL.yaw);g.fillStyle='#fff';g.strokeStyle='#3a2410';g.lineWidth=2;g.beginPath();g.moveTo(0,-8);g.lineTo(5.5,6);g.lineTo(0,3);g.lineTo(-5.5,6);g.closePath();g.stroke();g.fill();g.restore()}
function markers(g,sc){const dot=(x,y,col,r)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r*sc*3,0,7);g.fill();g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=sc;g.stroke()};
 W.chests.forEach((c,i)=>{if(!gs.chests[i])dot(c.x+.5,c.y+.5,'#ffcf3a',1.2)});
 W.statues.forEach((s,i)=>{if(!gs.statues[i]&&Math.hypot(s.x*U-PL.x,s.y*U-PL.z)<14)dot(s.x+.5,s.y+.5,'#fff3a0',1)});
 W.stones.forEach((s,i)=>dot(s.x+.5,s.y+.5,gs.stones[i]?'#c070ff':'#5a5068',1));
 W.fountains.forEach(f=>dot(f.x+1,f.y+.5,'#5fd0ff',1.2));
 W.gates.forEach(gt=>{if(!gs.gates[gt.key]&&!gt.auto){g.fillStyle='#e8473a';g.fillRect(gt.x,gt.y,gt.w,gt.h)}});
 for(const[k]of SPECM){if(PS.spec[k]!==2)continue;const x=k%WW,y=Math.floor(k/WW);if(RAC.zoneOpen(gs,W.Z[k]))dot(x+.5,y+.5,'#d060ff',1.8)}
 if(W.juice&&gs.secRw.fin)dot(W.juice.x+2.5,W.juice.y+2,'#b06bd6',2);
 for(const r of ROB)dot(r.x/U,r.z/U,'#ff6a4a',.7)}
function toggleMap(){if(UI.open==='map'){closePanels();return}openPanel('map');const c=$('bigmap'),g=c.getContext('2d');const s=Math.min((c.parentElement.clientWidth-20)/WW,(innerHeight*.72)/WH);c.width=WW*s;c.height=WH*s;
 g.imageSmoothingEnabled=false;g.scale(s,s);g.drawImage(mapCanvas(),0,0);markers(g,.8);
 g.font='bold '+(14/s).toFixed(1)+'px system-ui';g.textAlign='center';for(let z=1;z<ZONES.length;z++){const zz=ZONES[z];const open=RAC.zoneOpen(gs,z);g.fillStyle=open?'#fff':'rgba(255,255,255,.55)';g.strokeStyle='#000';g.lineWidth=2;const t=zz.n+(open?'':' 🔒');g.strokeText(t,(zz.x0+zz.x1)/2,(zz.y0+zz.y1)/2);g.fillText(t,(zz.x0+zz.x1)/2,(zz.y0+zz.y1)/2)}
 g.save();g.translate(PL.x/U,PL.z/U);g.rotate(-PL.yaw);g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=1;g.beginPath();g.moveTo(0,-4);g.lineTo(3,3);g.lineTo(-3,3);g.closePath();g.fill();g.stroke();g.restore()}

/* --- scritte --- */
const toastEl=[];
function toast(t,kind){const el=document.createElement('div');el.className='toast wood';el.innerHTML=`<span class="ol">${esc(t)}</span>`;$('hToasts').appendChild(el);requestAnimationFrame(()=>el.classList.add('on'));
 setTimeout(()=>{el.classList.remove('on');setTimeout(()=>el.remove(),400)},5200);while($('hToasts').children.length>4)$('hToasts').firstChild.remove()}
let bigT=null;
function big(a,b){const el=$('hBig');if(!el)return;el.querySelector('b').textContent=a;el.querySelector('span').textContent=b||'';el.classList.remove('on');void el.offsetWidth;el.classList.add('on');clearTimeout(bigT);bigT=setTimeout(()=>el.classList.remove('on'),3600)}
let zbT=null;function zoneBanner(n){const el=$('hZban');if(!el)return;el.textContent=n;el.classList.remove('on');void el.offsetWidth;el.classList.add('on');clearTimeout(zbT);zbT=setTimeout(()=>el.classList.remove('on'),2600)}
function floatText(t,cls){const f=$('hFloats');if(!f)return;const el=document.createElement('div');el.className='fl '+(cls||'');el.innerHTML=`<span class="${cls==='crit'?'c':'gold'}">${esc(t)}</span>`;el.style.left=(50+(Math.random()-.5)*10)+'%';f.appendChild(el);setTimeout(()=>el.remove(),1300);while(f.children.length>8)f.firstChild.remove()}
function nowPlaying(t){const el=$('hNp');if(el)el.innerHTML='♪ '+esc(t)+' <small>— HoliznaCC0 · N</small>'}

/* --- trofei --- */
const TQ=[];let TON=false;
function award(id,quiet){if(gs.ach[id])return;gs.ach[id]=Date.now();RAC.save();if(quiet)return;const t=RAC.TROFEI.find(x=>x[0]===id);if(!t)return;TQ.push(t);if(!TON)nextTrophy();setTimeout(checkPlat,1500)}
function nextTrophy(){const t=TQ.shift();if(!t){TON=false;return}TON=true;const el=$('hTrophy');if(!el){TON=false;return}el.innerHTML=`<div class="tc">🏆</div><div><small class="ol">TROFEO SBLOCCATO</small><b class="gold">${esc(t[1])}</b><span class="ol">${esc(t[2])}</span></div>`;
 el.classList.add('on');sfx.trophy();setTimeout(()=>{el.classList.remove('on');setTimeout(nextTrophy,500)},3600)}
function checkTrophies(quiet){const c=gs.cnt,q=!!quiet;const A=(id,ok)=>{if(ok)award(id,q)};
 A('prima',c.pulled>=1);A('cento',c.pulled>=100);A('diecimila',c.pulled>=1e3);A('centomila',c.pulled>=1e5);A('gruzzolo',c.tot>=1e3);A('milione',c.tot>=1e6);A('miliardo',c.tot>=1e9);A('bilione',c.tot>=5e14);
 for(const t of['forcone','rastrello','aspira','zolle','boomerang'])A(t,(gs.tools[t]||0)>0);A('attrezzi',RAC.toolsMax(gs));A('robot1',(gs.up.robot||0)>0);A('robot15',ST.robots>=25);
 A('critico',c.crit>0);A('combo25',c.combo>=25);A('combo60',c.combo>=60);for(let z=2;z<RAC.ZN.length;z++)A('z_'+RAC.ZID[z],RAC.zoneOpen(gs,z));A('mandragola',c.mand>0);A('anime',RAC.cnt(gs.stones)>=W.stones.length);
 A('forzieri',RAC.cnt(gs.chests)>=W.chests.length);A('statuine',RAC.cnt(gs.statues)>=W.statues.length);A('bersagli',RAC.cnt(gs.targets)>=W.targets.length);A('fontane',RAC.cnt(gs.founts)>=W.fountains.length);
 A('carretti',RAC.cnt(gs.carts)>=W.carts.filter(x=>!x.own).length);A('biplano',c.plane>0);A('boom',c.bombs>0);A('campi',Object.keys(gs.secDone).length>=W.secs.length);A('fine',!!gs.fin.fine);A('roccia',!!gs.rock);A('camminatore',c.walk>=1e4)}
let platShow=false;
function checkPlat(){if(gs.plat||!RAC.platOk(gs))return;gs.plat=Date.now();RAC.save();RAC.syncSave(true);if(window.Tavolata&&Tavolata.platino)Tavolata.platino.segna('rapiliardi',RAC.myName());
 const vai=()=>{if(window.RAPI_HOME)window.RAPI_HOME()};stopGame();if(window.Tavolata&&Tavolata.platino)Tavolata.platino.mostra({gioco:'rapiliardi',nome:'Rapiliardi',testo:'Hai comprato tutti i potenziamenti, portato tutti gli attrezzi al massimo e preso tutti i trofei.',casa:vai});else vai()}

/* --- pannelli --- */
function setPaused(p){if(!RUN)return;PAUSED=p;$('pause').classList.toggle('on',p&&!UI.open&&!FIN.on);if(p){INP.fire=false;sfx.vacuum(false)}if(!p){$('pause').classList.remove('on')}}
function openPanel(name){UI.open=name;INP.fire=false;sfx.vacuum(false);PAUSED=true;if(document.pointerLockElement)document.exitPointerLock();document.querySelectorAll('.panel3').forEach(p=>p.classList.toggle('on',p.id==='p-'+name));$('pause').classList.remove('on')}
function closePanels(){UI.open=null;document.querySelectorAll('.panel3').forEach(p=>p.classList.remove('on'));if(TOUCH){PAUSED=false}else{$('pause').classList.add('on');PAUSED=true;lockMouse()}}
function toggleShop(){if(UI.open==='shop'){closePanels();return}openShop()}
let SHOPTAB='up';
function openShop(){openPanel('shop');renderShop()}
function renderShop(){const el=$('shopBody');if(!el)return;$('shopMoney').innerHTML=`<img src="${ICONS.rapa}" alt=""> <b class="gold">${RAC.fmt(gs.r)}</b> rape`;
 document.querySelectorAll('#p-shop .tab').forEach(t=>t.classList.toggle('on',t.dataset.t===SHOPTAB));
 if(SHOPTAB==='up'){el.innerHTML=RAC.UPG.map(u=>{const lv=gs.up[u.id]||0,mx=lv>=u.max,c=mx?0:RAC.upCost(u,lv),ok=!mx&&gs.r>=c;
   return `<div class="card ${mx?'max':ok?'can':'no'}" data-u="${u.id}"><div class="ic">${icHTML(UPICON[u.id])}</div><div class="tx"><b>${esc(u.n)}</b><small>${esc(u.d)}</small><div class="pips">${pips(lv,u.max)}</div></div><button class="buy" ${ok?'':'disabled'}>${mx?'AL MASSIMO':RAC.fmt(c)}</button></div>`}).join('')}
 else{el.innerHTML=RAC.TOOLS.filter(t=>t.id!=='mani').map(t=>{const lv=gs.tools[t.id]||0,mx=lv>=RAC.TOOL_MAX,c=mx?0:RAC.toolLvCost(t,lv+1),ok=!mx&&gs.r>=c;
   return `<div class="card ${mx?'max':ok?'can':'no'}" data-t="${t.id}"><div class="ic">${icHTML(t.id)}</div><div class="tx"><b>${esc(t.n)}${lv?` <span class="lvl">Liv ${lv}</span>`:''}</b><small>${esc(t.d)}${lv?` Forza x${RAC.fmt(t.p*RAC.toolLvMul(lv))}.`:''}</small><div class="pips">${pips(lv,RAC.TOOL_MAX)}</div></div><button class="buy" ${ok?'':'disabled'}>${mx?'AL MASSIMO':(lv?'':'Compra · ')+RAC.fmt(c)}</button></div>`}).join('')}
 el.querySelectorAll('.card').forEach(c=>{const b=c.querySelector('.buy');b.onclick=()=>{if(c.dataset.u)buyUp(c.dataset.u);else buyTool(c.dataset.t)}})}
const pips=(l,m)=>{let s='';for(let i=0;i<m;i++)s+=`<i class="${i<l?'on':''}"></i>`;return s};
function buyUp(id){const u=RAC.UPG.find(x=>x.id===id),lv=gs.up[id]||0;if(lv>=u.max)return;const c=RAC.upCost(u,lv);if(gs.r<c){sfx.no();return}gs.r-=c;gs.up[id]=lv+1;refreshST();sfx.buy();RAC.save();renderShop();hudTools();hudUps();
 const card=document.querySelector(`.card[data-u="${id}"]`);if(card){card.classList.remove('pop');void card.offsetWidth;card.classList.add('pop')}checkTrophies();setTimeout(checkPlat,1200)}
function buyTool(id){const t=toolDef(id),lv=gs.tools[id]||0;if(lv>=RAC.TOOL_MAX)return;const c=RAC.toolLvCost(t,lv+1);if(gs.r<c){sfx.no();return}gs.r-=c;gs.tools[id]=lv+1;sfx.buy();if(!lv){selectToolId(id);toast('Hai comprato '+t.n.toLowerCase()+'! Tasto '+(RAC.TOOLS.indexOf(t)+1)+' per prenderlo.','info')}
 RAC.save();renderShop();hudTools();hudUps();const card=document.querySelector(`.card[data-t="${id}"]`);if(card){card.classList.remove('pop');void card.offsetWidth;card.classList.add('pop')}checkTrophies();setTimeout(checkPlat,1200)}
function renderTrophies(){const el=$('trofList');if(!el)return;el.innerHTML=RAC.TROFEI.map(t=>{const ok=!!gs.ach[t[0]],sec=t[3]&&!ok;return `<div class="tro ${ok?'ok':''}"><span>${ok?'🏆':sec?'❔':'🔒'}</span><div><b>${esc(sec?'Segreto':t[1])}</b><small>${esc(sec?'Un trofeo segreto...':t[2])}</small>${!ok&&RAC.trophyProg(t[0],gs)?`<small class="prog">${esc(RAC.trophyProg(t[0],gs))}</small>`:''}</div></div>`}).join('');$('trofN').textContent=RAC.trophyCount(gs)+'/'+RAC.TROFEI.length}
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
 const l=poolLight('#ffd060',14);l.intensity=30;l.position.copy(g.position);l.position.y+=1;FIN.light=l;boomFX(g.position,2);sfx.fanfare();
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
function endFinale(noResume){FIN.on=false;FIN.end=false;if(FIN.me)scene.remove(FIN.me);if(FIN.light){FIN.light.intensity=0;FIN.light=null}FIN.me=null;$('fin').classList.remove('on');$('fin').innerHTML='';$('hud').classList.remove('hide');if(VM)VM.visible=true;
 camera.fov=72;camera.updateProjectionMatrix();SC.grade.uniforms.warm.value=LIGHT==='cave'?.25:1;const bk=FIN.back||FIN.cam0;placePlayer(bk.x,bk.z,bk.yaw);PL.pitch=bk.pitch;PL.cy=null;startMusic();setTimeout(checkPlat,800);if(!noResume){if(TOUCH)setPaused(false);else{setPaused(true)}}}
function skipFinale(){if(!FIN.on||FIN.end)return;FIN.t=FIN.kind==='fine'?20.9:12.9;FIN.li=FIN.lines.length;if(FIN.kind==='fine'){FIN.me.scale.setScalar(6.5)}}
addEventListener('keydown',e=>{if(FIN.on&&(e.code==='Space'||e.code==='Enter'||e.code==='Escape')){skipFinale()}});
addEventListener('dblclick',()=>{if(FIN.on)skipFinale()});
let lastTap=0;addEventListener('touchend',()=>{if(!FIN.on)return;const n=Date.now();if(n-lastTap<350)skipFinale();lastTap=n});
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
