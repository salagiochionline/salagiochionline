/* =====================================================================
   RAPILIARDI — home del gioco, caricamento della parte 3D, Tavolata
   ===================================================================== */
(function(){
'use strict';
const RAC=window.RAC,$=id=>document.getElementById(id);
const HUB_URL='../';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let screen='home',loaded=null;
let myName=(window.Tavolata&&Tavolata.nome())||RAC.lsGet('ra-name')||'';
RAC.load();
function statsHTML(){const g=RAC.gs,recs=RAC.readRecs().filter(r=>!r.st);
 const cells=[['Rape adesso',RAC.fmt(g.r)],['Guadagnate in tutto',RAC.fmt(g.earned)],['Strappate da te',RAC.fmt(g.cnt.pulled)],['Strappate dai robot',RAC.fmt(g.cnt.robo)],['Zone aperte',RAC.zonesOpen(g)+'/'+(RAC.ZN.length-1)],['Stagione',String(g.season||1)],
  ['Strappi critici',RAC.fmt(g.cnt.crit)],['Combo migliore','x'+(g.cnt.combo||0)],['Pietre accese',RAC.cnt(g.stones)+'/'+RAC.STONES],['Forzieri',RAC.cnt(g.chests)+'/'+RAC.CHESTS],['Statuine',RAC.cnt(g.statues)+'/'+RAC.STATUES],['Bersagli',RAC.cnt(g.targets)+'/'+RAC.TARGETS],
  ['Metri camminati',RAC.fmt(Math.round(g.cnt.walk))],['Tempo di gioco',RAC.fmtTime(g.play)],['Sessioni',String(recs.length)],['Trofei',RAC.trophyCount(g)+'/'+RAC.TROFEI.length],['Platino',g.plat?'Platinato':'Non ancora']];
 return `<div class="stats">${cells.map(([l,v])=>`<div class="stat"><b ${/[a-z]{3}/i.test(v)?'':'translate="no"'}>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>`}
function trofeiHTML(){const g=RAC.gs;return RAC.TROFEI.map(t=>{const ok=!!g.ach[t[0]],sec=t[3]&&!ok;return `<div class="tro ${ok?'ok':''}"><span>${ok?'🏆':sec?'❔':'🔒'}</span><div><b>${esc(sec?'Segreto':t[1])}</b><small>${esc(sec?'Un trofeo segreto...':t[2])}</small>${!ok&&RAC.trophyProg(t[0],g)?`<small class="prog">${esc(RAC.trophyProg(t[0],g))}</small>`:''}</div></div>`}).join('')}
function renderHome(){if(screen!=='home')return;const app=$('app');const a=document.activeElement;
 if(a&&a.id==='nm'&&app.contains(a)){const s=$('pstats');if(s)s.innerHTML='<h3>LE TUE STATISTICHE</h3>'+statsHTML();return}
 const g=RAC.gs,has=RAC.hasProgress(),bk=RAC.bkLeggi();
 app.innerHTML=`
 <div class="hubrow"><a class="hb dark" href="${HUB_URL}">🎲 Tutti i giochi</a></div>
 <div id="tv-barra" class="tv-barra"></div>
 <div class="banner"><img src="copertina.jpg" alt=""><div class="tt"><span class="pill">VIDEOGIOCHI · INCREMENTALE 3D</span><p class="logo" translate="no">RAPILIARDI</p><p class="sub">strappa una rapa. Poi un'altra. Poi mille miliardi.</p></div></div>
 <div class="pnl">
  <label class="lb" for="nm">IL TUO NOME</label>
  <input type="text" id="nm" maxlength="16" value="${esc(myName)}" placeholder="Come ti chiami?" autocomplete="off">
  ${g.plat?`<div class="platbox"><span class="pico">${window.Tavolata&&Tavolata.platino?Tavolata.platino.svg:'🏆'}</span><div><b>Partita platinata!</b><span class="mut">Il <span translate="no">${new Date(g.plat).toLocaleDateString('it-IT')}</span> hai comprato tutto e preso tutti i trofei. In questa partita non c'è più niente da fare: guarda le statistiche o inizia una nuova partita.</span></div></div>`:`<button class="hb big" id="bplay">▶ ${has?'CONTINUA LA PARTITA':'GIOCA'}</button>`}
  ${bk&&(+bk.earned||0)>(+g.earned||0)*1.5&&!g.plat?`<button class="hb dark" id="bbk" style="width:100%;margin-top:10px;justify-content:center">↩️ Riprendi la partita di prima <span class="mut" translate="no">(${RAC.fmt(bk.earned)} rape)</span></button>`:''}
  ${has?`<p class="note mut" style="text-align:center">${esc(RAC.ZN[RAC.zonesOpen(g)])} · ${RAC.fmt(g.r)} rape${(g.season||1)>1?' · stagione '+g.season:''}</p><button class="hb dark" id="bnew" style="width:100%;margin-top:10px;justify-content:center">✚ Inizia una nuova partita</button>`:''}
  <p class="note">Sei in prima persona in un orto. Guarda una rapa e tieni premuto per strapparla: ogni rapa vale rape da spendere. Compra forcone, rastrello, aspiratore, lanciazolle e boomerang, robot che raccolgono da soli, e apri le dodici zone fino al Grande Cancello.</p>
 </div>
 <div class="pnl" id="pstats"><h3>LE TUE STATISTICHE</h3>${statsHTML()}${!g.plat&&has?`<p class="note mut">Per il platino ti manca: ${RAC.platMissing(g).map(esc).join(' · ')}</p>`:''}</div>
 <div class="pnl"><h3>TROFEI <span class="mut" translate="no">${RAC.trophyCount(g)}/${RAC.TROFEI.length}</span></h3><div class="trofs">${trofeiHTML()}</div></div>
 <div class="pnl"><h3>COME SI GIOCA</h3><ul class="how">
  <li><b>Computer:</b> clicca nel gioco, WASD per camminare, mouse per guardare, tieni premuto il tasto sinistro (o E) per strappare e usare l'attrezzo. 1–6 cambia attrezzo, E apre e ripara, B il negozio, M la mappa, Q il biplano, F il richiamo dei robot.</li>
  <li><b>Telefono:</b> levetta a sinistra per camminare, trascina a destra per guardare, tieni premuto ✊ per strappare. Meglio in orizzontale.</li>
  <li>Ogni zona ha dei <b>campi</b>: ripulisci ogni zolla almeno una volta e ricevi un premio, anche la chiave per il cancello dopo.</li>
  <li>Nei campi dalla Radura alle Terrazze ci sono le <b>mandragole</b> che urlano (puntini viola sulla mappa): strappale e portale sulle pietre, 3 per zona. Con tutte e 30 le pietre accese si apre il Grande Cancello.</li>
  <li>In giro ci sono forzieri, statuine d'oro, bersagli, fontane e carretti da riparare. E qualcosa in mezzo allo stagno...</li></ul></div>
 <div class="pnl"><h3>MUSICA</h3><p class="note" style="margin-top:0">Le canzoni lo-fi sono di <b>HoliznaCC0</b>, che le ha regalate a tutti in pubblico dominio (licenza CC0). Mentre giochi il titolo è in alto a destra; con N passi alla canzone dopo.</p>
  <p class="note mut" translate="no">${RAC.TRACKS.map(t=>esc(t.t)).join(' · ')}</p>
  <p class="note"><a href="https://freemusicarchive.org/music/holiznacc0/" target="_blank" rel="noopener">Ascolta HoliznaCC0 su Free Music Archive</a></p>
  <p class="note mut">Modelli 3D e texture fotografiche di Poly Haven (CC0). I progressi si salvano da soli su questo dispositivo e, con l'accesso Google di Tavolata, li ritrovi anche sugli altri.</p></div>`;
 const nm=$('nm');const salvaNome=()=>{const v=nm.value.trim().slice(0,16);if(!v)return;myName=v;RAC.lsSet('ra-name',v);if(window.Tavolata)Tavolata.impostaNome(v)};
 nm.onchange=salvaNome;nm.onblur=salvaNome;
 const bp=$('bplay');if(bp)bp.onclick=()=>{salvaNome();if(!myName){myName='Giocatore';RAC.lsSet('ra-name',myName)}play()};
 const b2=$('bbk');if(b2)b2.onclick=()=>{const b=RAC.bkLeggi();if(!b)return;const fai=()=>{RAC.bkRiprendi();msgHome('↩️ Hai ripreso la partita di prima');renderHome()};if(window.Tavolata&&Tavolata.conferma)Tavolata.conferma('Riprendere la partita di prima?','Torni alla partita con '+RAC.fmt(b.earned)+' rape guadagnate. Quella di adesso diventa la nuova copia di sicurezza, quindi puoi sempre tornare indietro.','Riprendi',fai);else fai()};
 const bn=$('bnew');if(bn)bn.onclick=()=>{const fai=()=>{RAC.newGame();play()};if(window.Tavolata&&Tavolata.conferma)Tavolata.conferma('Iniziare una nuova partita?','La partita che puoi continuare adesso si cancella (anche sugli altri dispositivi del tuo account) e si riparte dal Cortile a mani nude. I trofei e le statistiche restano.','Nuova partita',fai);else if(confirm('Iniziare una nuova partita? Quella di adesso si cancella.'))fai()};
 if(window.Tavolata&&Tavolata.render)Tavolata.render()}
function msgHome(t){const d=document.createElement('div');d.className='pnl';d.style.cssText='position:fixed;left:50%;bottom:20px;transform:translateX(-50%);padding:10px 14px;z-index:30;font-size:14px';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),3800)}
/* --- gioco: la parte 3D si scarica solo quando si gioca --- */
function setProg(p){const b=$('loadBar'),t=$('loadPc');if(b)b.style.width=Math.round(p*100)+'%';if(t)t.textContent=Math.round(p*100)+'%'}
window.RAPI_PROG=setProg;
const FRASI=['Preparo l\'orto...','Semino le rape...','Gonfio le ruote dei robot...','Affilo il forcone...','Accendo il sole...'];
function play(){if(RAC.gs.plat){renderHome();return}screen='game';document.body.classList.add('v-game');
 if(loaded){loaded.then(()=>window.RAG.start());return}
 const gl=(()=>{try{const c=document.createElement('canvas');return c.getContext('webgl2')||c.getContext('webgl')}catch(e){return null}})();
 $('load').classList.add('on');if(!gl){$('loadTxt').textContent='Questo browser non riesce a disegnare il 3D (WebGL spento o non disponibile). Prova con Chrome, Edge, Safari o Firefox aggiornati.';$('loadPc').textContent='';return}
 let fi=0;const ft=setInterval(()=>{fi=(fi+1)%FRASI.length;$('loadTxt').textContent=FRASI[fi]},1800);
 loaded=import('./game.js').then(()=>{clearInterval(ft);$('load').classList.remove('on');window.RAG.start()}).catch(e=>{clearInterval(ft);console.error(e);$('loadTxt').textContent='Non sono riuscito a caricare il gioco. Ricarica la pagina e riprova. ('+String(e&&e.message||e).slice(0,140)+')';loaded=null})}
window.RAPI_HOME=function(){if(window.RAG)window.RAG.stop();screen='home';document.body.classList.remove('v-game');RAC.load();renderHome();scrollTo(0,0)};
/* --- Tavolata --- */
if(window.Tavolata){Tavolata.collegaGioco({id:'rapiliardi',stato:()=>({view:screen==='home'?'home':'solo',code:null}),act:()=>{},max:()=>1,entra:()=>{},riapri:()=>{},impostaPosti:()=>{},ridisegna:()=>{},
 impostaNome:n=>{myName=n;const nm=$('nm');if(nm&&document.activeElement!==nm)nm.value=n}})}
function adopt(){if(screen!=='home')return false;const ok=RAC.adoptRemote();if(ok){msgHome('☁️ Ho caricato i progressi del tuo account dall\'altro dispositivo');renderHome();setTimeout(platHome,500)}return ok}
addEventListener('tavolata:stats',()=>{if(!adopt()&&screen==='home')renderHome()});
setTimeout(adopt,2500);
setInterval(()=>{if(screen==='home')adopt();RAC.syncSave(false)},20000);
addEventListener('pagehide',()=>{if(screen==='home'){RAC.save();RAC.syncSave(true)}});
/* platino controllato anche dalla home (come Lustro e Prato) */
function platHome(){const g=RAC.gs;if(g.plat||!RAC.platOk(g))return;g.plat=Date.now();RAC.save();RAC.syncSave(true);if(window.Tavolata&&Tavolata.platino){Tavolata.platino.segna('rapiliardi',RAC.myName());Tavolata.platino.mostra({gioco:'rapiliardi',nome:'Rapiliardi',testo:'Hai comprato tutti i potenziamenti, portato tutti gli attrezzi al massimo e preso tutti i trofei.',casa:()=>renderHome()})}renderHome()}
renderHome();setTimeout(platHome,900);
if(new URLSearchParams(location.search).get('gioca'))setTimeout(play,50);
})();
