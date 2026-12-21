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
