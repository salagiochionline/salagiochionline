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
function decoLOD(px,pz){const sh=!!SC.Q.sh;for(const d of DECO){if(d.cx==null)continue;const dist=Math.hypot(d.cx-px,d.cz-pz);const big=d.r>1.2;d.m.visible=dist<(d.tree==='cards'?85:d.tree?140:big?100:32);d.m.castShadow=sh&&d.cast&&dist<(big?30:16)}}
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
