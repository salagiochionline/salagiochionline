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
