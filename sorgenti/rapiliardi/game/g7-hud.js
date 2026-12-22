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
