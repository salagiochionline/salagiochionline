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
