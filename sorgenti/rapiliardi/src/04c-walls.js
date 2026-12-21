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
