/* ===================== MONDO ===================== */
const WW=224,WH=160;
const ZONES=[
 null,
 {id:'cortile',n:'Il Cortile',x0:108,y0:106,x1:148,y1:152,val:1,tough:1},
 {id:'radura',n:'La Radura',x0:6,y0:106,x1:100,y1:154,val:4,tough:2.2},
 {id:'labirinto',n:'Il Labirinto',x0:6,y0:53,x1:100,y1:95,val:15,tough:5},
 {id:'terrazze',n:'Le Terrazze',x0:6,y0:6,x1:70,y1:44,val:60,tough:11},
 {id:'grotta',n:'La Grotta',x0:112,y0:53,x1:218,y1:96,val:250,tough:24},
 {id:'altopiano',n:"L'Altopiano",x0:154,y0:6,x1:218,y1:44,val:1000,tough:50},
 {id:'cancello',n:'Il Grande Cancello',x0:78,y0:6,x1:146,y1:44,val:5000,tough:100},
];
const W={w:WW,h:WH,H:new Float32Array(WW*WH),T:new Uint8Array(WW*WH),Z:new Uint8Array(WW*WH),S:new Uint8Array(WW*WH).fill(255),P:new Uint8Array(WW*WH),
 PL:[],trees:[],carts:[],chests:[],stones:[],fountains:[],targets:[],statues:[],gates:[],secs:[],zoneTot:[],rock:null,juice:null,deco:[],start:null};
function buildWorld(){
 const T=W.T,Z=W.Z,S=W.S,r=rng(20261220);
 const id=(x,y)=>y*WW+x,inb=(x,y)=>x>=0&&y>=0&&x<WW&&y<WH;
 const set=(x,y,t)=>{if(inb(x,y))T[id(x,y)]=t};
 const rect=(x0,y0,x1,y1,t)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)set(x,y,t)};
 const frame=(x0,y0,x1,y1,t)=>{for(let x=x0;x<=x1;x++){set(x,y0,t);set(x,y1,t)}for(let y=y0;y<=y1;y++){set(x0,y,t);set(x1,y,t)}};
 const zrect=(x0,y0,x1,y1,z)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(inb(x,y))Z[id(x,y)]=z};
 T.fill(TT.GRASS);
 // bordo di alberi
 for(let y=0;y<WH;y++)for(let x=0;x<WW;x++)if(x<3||y<3||x>=WW-3||y>=WH-3)T[id(x,y)]=TT.DECO;
 // strade
 rect(3,47,220,50,TT.PATH);rect(3,99,220,102,TT.PATH);rect(102,47,105,102,TT.PATH);
 // ---------- 1 Cortile ----------
 {const z=ZONES[1];zrect(z.x0,z.y0,z.x1,z.y1,1);frame(z.x0,z.y0,z.x1,z.y1,TT.FENCE);
  rect(110,108,121,116,TT.HOUSE);W.deco.push({k:'house',x:110,y:107});
  rect(124,118,143,131,TT.SOIL);
  rect(127,103,129,105,TT.PATH);rect(127,107,129,117,TT.PATH);rect(114,117,129,119,TT.PATH);
  W.gates.push({x:127,y:106,w:3,h:1,key:'cortile',z:1,auto:true});
  W.carts.push({x:115,y:123,z:1,own:1});
  W.start={x:120.5,y:121.5};
  // pagliaio e pozzo
  W.deco.push({k:'hay',x:140,y:110},{k:'hay',x:143,y:111},{k:'well',x:133,y:110},{k:'flowers',x:111,y:136},{k:'flowers',x:114,y:146});
  [[140,110],[141,110],[143,111],[144,111],[133,110],[134,110]].forEach(([x,y])=>set(x,y,TT.DECO));
  W.secs.push({z:1,n:'Il campo di rape',rw:'key'});S.fill(255);
  for(let y=118;y<=131;y++)for(let x=124;x<=143;x++)S[id(x,y)]=0}
 // ---------- 2 Radura ----------
 {const z=ZONES[2];zrect(z.x0,z.y0,z.x1,z.y1,2);frame(z.x0,z.y0,z.x1,z.y1,TT.FENCE);
  rect(9,110,97,151,TT.SOIL);rect(52,107,54,151,TT.PATH);rect(9,129,97,130,TT.PATH);
  for(let y=-3;y<=3;y++)for(let x=-4;x<=4;x++)if(x*x/16+y*y/9<=1.1)set(53+x,129+y,TT.GRASS);
  rect(52,103,54,105,TT.PATH);W.gates.push({x:52,y:106,w:3,h:1,key:'radura',z:2});
  W.carts.push({x:56,y:108,z:2,own:1},{x:24,y:128,z:2,own:0,price:2500});
  // alberelli dentro la radura
  for(let k=0;k<14;k++){const x=12+Math.floor(r()*84),y=113+Math.floor(r()*36);if(Math.abs(x-53)<4||Math.abs(y-129.5)<4)continue;/* tolti (Moira 21/12: cespugli in mezzo al campo che si attraversano); i numeri casuali si consumano lo stesso per non spostare il resto della mappa */}
  const secs=[['Il prato a nord-ovest',0,0],['Il prato a nord-est',1,0],['Il prato a sud-ovest',0,1],['Il prato a sud-est',1,1]];
  const rws=['spd','inc','mag','key'];
  secs.forEach(([n,a,b],k)=>{const si=W.secs.length;W.secs.push({z:2,n,rw:rws[k]});for(let y=110;y<=151;y++)for(let x=9;x<=97;x++)if((x>53)===!!a&&(y>129)===!!b)S[id(x,y)]=si});
  W.stones.push({x:51,y:127,z:2},{x:55,y:127,z:2},{x:53,y:131,z:2})}
 // ---------- 3 Labirinto ----------
 {const z=ZONES[3];zrect(z.x0,z.y0,z.x1,z.y1,3);rect(z.x0,z.y0,z.x1,z.y1,TT.HEDGE);
  const X0=8,Y0=55,CW=23,CH=10,P_=4;const vis=new Uint8Array(CW*CH),stack=[[15,9]];vis[9*CW+15]=1;
  const cell=(cx,cy)=>rect(X0+cx*P_,Y0+cy*P_,X0+cx*P_+2,Y0+cy*P_+2,TT.SOIL);
  const open=(ax,ay,bx,by)=>{if(ax===bx){const y=Y0+Math.max(ay,by)*P_-1;rect(X0+ax*P_,y,X0+ax*P_+2,y,TT.SOIL)}else{const x=X0+Math.max(ax,bx)*P_-1;rect(x,Y0+ay*P_,x,Y0+ay*P_+2,TT.SOIL)}};
  cell(15,9);
  while(stack.length){const[cx,cy]=stack[stack.length-1];const nb=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[cx+dx,cy+dy]).filter(([x,y])=>x>=0&&y>=0&&x<CW&&y<CH&&!vis[y*CW+x]);
   if(!nb.length){stack.pop();continue}const[nx,ny]=nb[Math.floor(r()*nb.length)];vis[ny*CW+nx]=1;cell(nx,ny);open(cx,cy,nx,ny);stack.push([nx,ny])}
  for(let k=0;k<40;k++){const cx=Math.floor(r()*(CW-1)),cy=Math.floor(r()*(CH-1));if(r()<.5)open(cx,cy,cx+1,cy);else open(cx,cy,cx,cy+1)}
  rect(X0+10*P_,Y0+3*P_,X0+12*P_+2,Y0+5*P_+2,TT.SOIL);// stanza centrale
  rect(X0+11*P_-1,Y0+4*P_-1,X0+11*P_+3,Y0+4*P_+3,TT.GRASS);
  W.stones.push({x:X0+11*P_-1,y:Y0+4*P_-1,z:3},{x:X0+11*P_+3,y:Y0+4*P_-1,z:3},{x:X0+11*P_+1,y:Y0+4*P_+3,z:3});
  rect(68,94,70,95,TT.SOIL);rect(68,96,70,98,TT.PATH);W.gates.push({x:68,y:95,w:3,h:1,key:'labirinto',z:3});
  rect(68,89,70,93,TT.PATH);W.carts.push({x:71,y:91,z:3,own:1},{x:X0+11*P_-4,y:Y0+4*P_+4,z:3,own:0,price:40000});
  rect(71,91,73,92,TT.PATH);
  const sx=[[8,37,'Il labirinto a ovest','pull'],[38,68,'Il cuore del labirinto','rob'],[69,99,'Il labirinto a est','key']];
  sx.forEach(([a,b,n,rw])=>{const si=W.secs.length;W.secs.push({z:3,n,rw});for(let y=54;y<=95;y++)for(let x=a;x<=b;x++)S[id(x,y)]=si})}
 // ---------- 4 Terrazze ----------
 {const z=ZONES[4];zrect(z.x0,z.y0,z.x1,z.y1,4);frame(z.x0,z.y0,z.x1,z.y1,TT.ROCK);frame(z.x0+1,z.y0+1,z.x1-1,z.y1-1,TT.ROCK);
  rect(8,8,68,42,TT.SOIL);
  const ledges=[14,21,28,35];ledges.forEach((y,k)=>{rect(8,y,68,y,TT.STEP);const gx=k%2?12:62;rect(gx,y,gx+2,y,TT.STAIR)});
  rect(36,36,38,43,TT.PATH);rect(36,45,38,46,TT.PATH);W.gates.push({x:36,y:44,w:3,h:1,key:'terrazze',z:4});
  W.carts.push({x:39,y:39,z:4,own:1},{x:30,y:9,z:4,own:0,price:600000});rect(39,39,41,40,TT.PATH);rect(30,9,32,10,TT.PATH);
  for(let y=-1;y<=2;y++)for(let x=-3;x<=3;x++)set(56+x,24+y,TT.GRASS);
  W.stones.push({x:53,y:23,z:4},{x:59,y:23,z:4},{x:56,y:26,z:4});
  for(let k=0;k<10;k++){const x=10+Math.floor(r()*57),y=[10,17,24,31,39][k%5]+Math.floor(r()*2);if(T[id(x,y)]===TT.SOIL){set(x,y,TT.ROCK)}}
  const bands=[[8,20,'Le terrazze alte','inc'],[22,34,'Le terrazze di mezzo','spd'],[36,42,'Le terrazze basse','key']];
  bands.forEach(([a,b,n,rw])=>{const si=W.secs.length;W.secs.push({z:4,n,rw});for(let y=a;y<=b;y++)for(let x=8;x<=68;x++)S[id(x,y)]=si})}
 // ---------- 5 Grotta ----------
 {const z=ZONES[5];zrect(z.x0,z.y0,z.x1,z.y1,5);const gw=z.x1-z.x0+1,gh=z.y1-z.y0+1;let m=new Uint8Array(gw*gh);
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)m[y*gw+x]=(x<2||y<2||x>=gw-2||y>=gh-2)?1:(r()<.44?1:0);
  for(let it=0;it<5;it++){const n=new Uint8Array(gw*gh);for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){let c=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,yy=y+dy;c+=(xx<0||yy<0||xx>=gw||yy>=gh)?1:m[yy*gw+xx]}n[y*gw+x]=(x<2||y<2||x>=gw-2||y>=gh-2)?1:(c>=5?1:0)}m=n}
  // corridoio d'ingresso
  for(let x=0;x<14;x++)for(let y=18;y<=22;y++)m[y*gw+x]=0;
  // tieni solo la parte raggiungibile dall'ingresso
  const seen=new Uint8Array(gw*gh),q=[20*gw+0];seen[q[0]]=1;while(q.length){const c=q.pop(),x=c%gw,y=(c-x)/gw;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=gw||yy>=gh)continue;const k=yy*gw+xx;if(!seen[k]&&!m[k]){seen[k]=1;q.push(k)}}}
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){const t=(m[y*gw+x]||!seen[y*gw+x])?TT.CWALL:TT.CAVE;set(z.x0+x,z.y0+y,t)}
  for(let y=71;y<=75;y++)for(let x=106;x<=111;x++)set(x,y,TT.PATH);for(let y=71;y<=75;y++)set(112,y,TT.CAVE);
  W.gates.push({x:112,y:71,w:1,h:5,key:'grotta',z:5});
  for(let y=71;y<=75;y++)for(let x=113;x<=118;x++)set(x,y,TT.PATH);
  W.carts.push({x:115,y:68,z:5,own:1});rect(115,68,117,70,TT.PATH);
  // stanza delle pietre: la più lontana dall'ingresso
  let best=null,bd=-1;for(let y=4;y<gh-4;y++)for(let x=gw-30;x<gw-4;x++){let ok=true;for(let dy=-2;dy<=2&&ok;dy++)for(let dx=-2;dx<=2;dx++)if(m[(y+dy)*gw+x+dx]||!seen[(y+dy)*gw+x+dx]){ok=false;break}if(ok&&x>bd){bd=x;best=[z.x0+x,z.y0+y]}}
  if(!best)best=[200,74];rect(best[0]-3,best[1]-2,best[0]+3,best[1]+2,TT.CAVE);
  W.stones.push({x:best[0]-3,y:best[1]-2,z:5},{x:best[0]+3,y:best[1]-2,z:5},{x:best[0],y:best[1]+2,z:5});W.caveRoom=best;
  W.carts.push({x:best[0]-1,y:best[1]-6,z:5,own:0,price:8e6});rect(best[0]-1,best[1]-6,best[0]+1,best[1]-5,TT.CAVE);
  const sx=[[112,146,'La grotta d\'ingresso','mag'],[147,181,'Le gallerie','pull'],[182,218,'Il cuore della grotta','key']];
  sx.forEach(([a,b,n,rw])=>{const si=W.secs.length;W.secs.push({z:5,n,rw});for(let y=53;y<=96;y++)for(let x=a;x<=b;x++)S[id(x,y)]=si})}
 // ---------- 6 Altopiano ----------
 {const z=ZONES[6];zrect(z.x0,z.y0,z.x1,z.y1,6);rect(z.x0,z.y0,z.x1,z.y1,TT.SAND);frame(z.x0,z.y0,z.x1,z.y1,TT.MESA);frame(z.x0+1,z.y0+1,z.x1-1,z.y1-1,TT.MESA);
  for(let k=0;k<13;k++){const cx=160+Math.floor(r()*54),cy=10+Math.floor(r()*28),rx=2+Math.floor(r()*3),ry=2+Math.floor(r()*2);if(Math.abs(cx-186)<6&&cy>34)continue;
   for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++)if(x*x/(rx*rx)+y*y/(ry*ry)<=1)set(cx+x,cy+y,TT.MESA)}
  rect(185,40,187,43,TT.PATH);rect(185,45,187,46,TT.PATH);W.gates.push({x:185,y:44,w:3,h:1,key:'altopiano',z:6});
  W.carts.push({x:188,y:40,z:6,own:1},{x:205,y:9,z:6,own:0,price:4e7});rect(188,40,190,41,TT.PATH);rect(205,9,207,10,TT.SAND);
  rect(166,20,172,26,TT.SAND);W.stones.push({x:166,y:21,z:6},{x:172,y:21,z:6},{x:169,y:26,z:6});
  // raggiungibilità
  const seen=new Set(),q=[[186,42]];seen.add(id(186,42));while(q.length){const[x,y]=q.pop();for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,k=id(xx,yy);if(Z[k]!==6||seen.has(k)||BLOCK[T[k]])continue;seen.add(k);q.push([xx,yy])}}
  for(let y=z.y0;y<=z.y1;y++)for(let x=z.x0;x<=z.x1;x++){const k=id(x,y);if(!BLOCK[T[k]]&&!seen.has(k))T[k]=TT.MESA}
  const sx=[[154,175,'Le mesas a ovest','rob'],[176,197,'Il canyon','inc'],[198,218,'Le mesas a est','key']];
  sx.forEach(([a,b,n,rw])=>{const si=W.secs.length;W.secs.push({z:6,n,rw});for(let y=6;y<=44;y++)for(let x=a;x<=b;x++)S[id(x,y)]=si})}
 // ---------- 7 Grande Cancello ----------
 {const z=ZONES[7];zrect(z.x0,z.y0,z.x1,z.y1,7);frame(z.x0,z.y0,z.x1,z.y1,TT.WALL);frame(z.x0+1,z.y0+1,z.x1-1,z.y1-1,TT.WALL);
  for(let y=8;y<=42;y++)for(let x=80;x<=144;x++){const bx=(x-81)%8,by=(y-9)%7;set(x,y,(bx<6&&by<5&&x>=81&&x<=143&&y>=9&&y<=41)?TT.SOIL:TT.PATH)}
  rect(106,18,118,30,TT.PATH);W.juice={x:110,y:22};rect(110,22,114,25,TT.DECO);
  rect(110,43,114,43,TT.PATH);rect(110,45,114,46,TT.PATH);W.gates.push({x:110,y:44,w:5,h:1,key:'pietre',z:7,grande:true});
  W.carts.push({x:100,y:42,z:7,own:1});rect(100,42,102,43,TT.PATH);
  const sx=[[80,112,'Il giardino d\'oro a ovest','inc'],[113,144,'Il giardino d\'oro a est','fin']];
  sx.forEach(([a,b,n,rw])=>{const si=W.secs.length;W.secs.push({z:7,n,rw});for(let y=8;y<=42;y++)for(let x=a;x<=b;x++)S[id(x,y)]=si})}
 // ---------- lo Stagno (libero) ----------
 {const cx=186,cy=129;for(let y=106;y<=154;y++)for(let x=152;x<=218;x++){const d=(x-cx)*(x-cx)/(24*24)+(y-cy)*(y-cy)/(15*15);if(d<1)set(x,y,TT.WATER)}
  for(let y=-4;y<=4;y++)for(let x=-6;x<=6;x++)if(x*x/36+y*y/16<=1)set(cx+x,cy+y,TT.GRASS);
  for(let x=160;x<=180;x++)for(let y=128;y<=130;y++)if(T[id(x,y)]===TT.WATER)set(x,y,TT.BRIDGE);
  W.rock={x:186,y:128};set(186,128,TT.DECO);set(187,128,TT.DECO)}
 // alberi sparsi fuori dalle zone
 const nearRoad=(x,y)=>{for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const t=T[id(x+dx,y+dy)];if(t===TT.PATH||t===TT.GATE||t===TT.BRIDGE)return true}return false};
 for(let y=4;y<WH-4;y++)for(let x=4;x<WW-4;x++){const k=id(x,y);if(Z[k]||T[k]!==TT.GRASS||nearRoad(x,y))continue;const ok=r()<.045;if(ok){T[k]=TT.TREE;W.trees.push({x,y,k:r()<.3?'pino':'tondo'})}}
 // bordo: alberi fitti
 for(let y=0;y<WH;y+=2)for(let x=0;x<WW;x+=2)if(T[id(x,y)]===TT.DECO&&(x<3||y<3||x>=WW-3||y>=WH-3))W.trees.push({x:x+(hash2(x,y)<.5?0:1),y,k:hash2(y,x)<.35?'pino':'tondo'});
 // cancelli chiusi
 W.gates.forEach(g=>{for(let y=g.y;y<g.y+g.h;y++)for(let x=g.x;x<g.x+g.w;x++)T[id(x,y)]=TT.GATE});
 // carretti: 3x2 caselle che bloccano
 W.carts.forEach(c=>{for(let y=c.y;y<c.y+2;y++)for(let x=c.x;x<c.x+3;x++)T[id(x,y)]=TT.DECO});
 // pietre: bloccano
 W.stones.forEach(s=>set(s.x,s.y,TT.DECO));
 // piante
 for(let k=0;k<WW*WH;k++)if(PLANTABLE[T[k]]&&Z[k]){const x=k%WW,y=(k-x)/WW;let nearCart=false;W.carts.forEach(c=>{if(x>=c.x-1&&x<=c.x+3&&y>=c.y-1&&y<=c.y+2)nearCart=true});if(nearCart)continue;if(S[k]===255)continue;W.PL.push(k)}
 W.PL.forEach(k=>{W.P[k]=1});
 W.zoneTot=new Array(ZONES.length).fill(0);W.secTot=new Array(W.secs.length).fill(0);W.PL.forEach(k=>{W.zoneTot[Z[k]]++;W.secTot[S[k]]++});
 // oggetti sparsi: forzieri, statuine, bersagli, fontane
 const free=(x,y)=>inb(x,y)&&!BLOCK[T[id(x,y)]]&&!W.P[id(x,y)];
 const pickIn=(x0,y0,x1,y1,f)=>{for(let t=0;t<400;t++){const x=x0+Math.floor(r()*(x1-x0+1)),y=y0+Math.floor(r()*(y1-y0+1));if(free(x,y)&&(!f||f(x,y)))return[x,y]}return null};
 const notRoad=(x,y)=>T[id(x,y)]!==TT.PATH;
 [[150,108,160,118,1],[4,52,6,96,1],[72,8,76,44,2],[148,8,152,44,3],[106,52,110,96,2],[30,40,60,46,2],[195,145,215,155,3],[160,100,175,104,1]].forEach(([a,b,c,d,lv])=>{const p=pickIn(a,b,c,d,notRoad);if(p)W.chests.push({x:p[0],y:p[1],lv})});
 // forzieri dentro le zone, su caselle senza piante
 [[3,6],[5,7],[4,6],[6,7],[2,5]].forEach(([z,lv])=>{const Zr=ZONES[z];for(let t=0;t<2000;t++){const x=Zr.x0+2+Math.floor(r()*(Zr.x1-Zr.x0-3)),y=Zr.y0+2+Math.floor(r()*(Zr.y1-Zr.y0-3)),k=id(x,y);if(W.P[k]&&!BLOCK[T[k]]){W.P[k]=0;W.PL.splice(W.PL.indexOf(k),1);W.zoneTot[z]--;W.secTot[S[k]]--;W.chests.push({x,y,lv,z});break}}});
 W.chests.push({x:cx_(186),y:131,lv:4});
 function cx_(v){return v}
 const st=[[4,100,30,104],[60,51,98,52],[150,100,216,104],[72,8,77,44],[147,8,153,44],[160,108,214,152],[104,104,107,154],[3,104,6,154],[106,52,111,70],[106,78,111,96]];
 st.forEach(([a,b,c,d])=>{const p=pickIn(a,b,c,d,notRoad);if(p)W.statues.push({x:p[0],y:p[1]})});
 const tg=[[20,46],[60,46],[90,51],[100,97],[150,98],[205,98],[176,126],[196,132],[186,116],[186,142],[160,46],[212,51]];
 tg.forEach(([x,y])=>{let p=null;for(let d=0;d<6&&!p;d++)for(let dy=-d;dy<=d&&!p;dy++)for(let dx=-d;dx<=d;dx++)if(inb(x+dx,y+dy)&&(free(x+dx,y+dy)||T[id(x+dx,y+dy)]===TT.WATER)&&T[id(x+dx,y+dy)]!==TT.PATH){p=[x+dx,y+dy];break}if(p)W.targets.push({x:p[0],y:p[1]})});
 [[100,44,'spd'],[107,98,'pull'],[150,103,'oro'],[60,103,'mag']].forEach(([x,y,k])=>{const p=pickIn(x-3,y-2,x+3,y+2,notRoad)||[x,y];W.fountains.push({x:p[0],y:p[1],k});set(p[0],p[1],TT.DECO);set(p[0]+1,p[1],TT.DECO)});
 W.PL.sort((a,b)=>a-b);
 // altezze: le terrazze salgono di 1 m per fascia
 for(let y=6;y<=44;y++)for(let x=6;x<=70;x++){const k=id(x,y);const h=y<=14?4:y<=21?3:y<=28?2:y<=35?1:0;W.H[k]=h;if(T[k]===TT.STAIR)W.H[k]=h-.5}
 for(let k=0;k<WW*WH;k++){if(T[k]===TT.WATER)W.H[k]=-.45}
}
