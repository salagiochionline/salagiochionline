/* =========================================================
   TAVOLATA — account, amici, inviti e stanze pubbliche
   File comune a tutti i giochi e alla home.
   - Profilo unico (nome, foto o emoji) usato in ogni gioco.
   - Codice amico, richieste di amicizia, amici online, inviti.
   - Stanze: privata (solo amici invitati), su richiesta (chi entra
     deve essere accettato), pubblica (entra chiunque).
   - Elenco delle partite pubbliche in avvio.
   - Statistiche di tutti i giochi copiate (cifrate) sul server,
     così si ritrovano anche sugli altri dispositivi collegati.
   Niente password: l'account vive sul dispositivo e si collega
   ad altri dispositivi con un link segreto.
   ========================================================= */
(function () {
  'use strict';
  if (window.Tavolata) return;

  /* 📱 TASTIERA DEL TELEFONO (18/12/2026)
     Sul telefono, quando si tocca una casella di testo si apre la tastiera e la pagina
     cambia altezza: il browser manda "resize". Molti giochi a ogni resize ridisegnano la
     partita, compresa la casella in cui si sta scrivendo: la tastiera si chiudeva e si
     riapriva, lo schermo "tremava" e non si riusciva a scrivere (Doppione!, forum 18/12).
     Qui, finché si scrive e la larghezza non cambia, il resize non arriva ai giochi;
     quando si esce dalla casella ne mandiamo uno solo, così il gioco si risistema.
     (Gli ascoltatori "in cattura" sulla finestra partono prima di tutti gli altri.) */
  (function () {
    let largo = window.innerWidth, inSospeso = false, prova = 0;
    const scrive = () => { const a = document.activeElement; if (!a || a === document.body) return false; if (a.isContentEditable) return true; const t = a.tagName; if (t === 'TEXTAREA') return true; if (t !== 'INPUT') return false; return !/^(button|submit|checkbox|radio|range|color|file|image|reset)$/i.test(a.type || ''); };
    const tocco = () => { try { return matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window; } catch (e) { return false; } };
    window.addEventListener('resize', e => {
      if (e.tvRifatto) return;
      if (window.innerWidth === largo && tocco() && scrive()) { inSospeso = true; e.stopImmediatePropagation(); return; }
      largo = window.innerWidth;
    }, true);
    document.addEventListener('focusout', () => {
      if (!inSospeso) return;
      clearTimeout(prova);
      prova = setTimeout(() => { if (scrive() || !inSospeso) return; inSospeso = false; largo = window.innerWidth; const ev = new Event('resize'); ev.tvRifatto = true; window.dispatchEvent(ev); }, 450);
    }, true);
  })();

  /* 📱 TELEFONO: stile comune (18/12/2026)
     - iPhone/iPad: le caselle di testo sotto i 16 px fanno ingrandire la pagina quando le tocchi
       (e la pagina "salta"): con maximum-scale=1 Safari non lo fa più (lo zoom con due dita resta);
     - home e stanza d'attesa dei giochi più compatte sugli schermi stretti (meno spazi vuoti,
       logo e titoli più piccoli), stesso stile;
     - niente evidenziazione grigia al tocco e niente doppio tocco = zoom sui pulsanti. */
  try {
    const st = document.createElement('style'); st.id = 'tv-telefono';
    st.textContent = `
@media (pointer:coarse){
  button,.btn,a,[role=button]{-webkit-tap-highlight-color:transparent;touch-action:manipulation}
}
` + (/\/(prato|lustro|sgasata|rapiliardi)\//.test(location.pathname) ? '' : `
@media (max-width:600px){
  .home{padding:12px 12px 36px!important;gap:12px!important}
  .home .panel{padding:14px!important;border-radius:16px!important}
  .home .panel h3{margin-bottom:8px!important;font-size:1.05rem!important}
  .home .hero .logo:not(.xs):not(.sm){font-size:clamp(2rem,10.5vw,2.6rem)!important}
  .home .hero .gamepill{margin-bottom:10px!important}
  .home .tagline{font-size:.93rem!important;margin-top:10px!important;line-height:1.4}
  .home .seat{padding:8px 10px!important}
  .home .bigcode{font-size:2rem!important;letter-spacing:6px!important}
  .home .tiles{grid-template-columns:repeat(auto-fill,minmax(92px,1fr))!important}
  .home .tile{padding:8px!important}
}
`);
    (document.head || document.documentElement).appendChild(st);
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const vp = document.querySelector('meta[name=viewport]');
    if (ios && vp && !/maximum-scale/.test(vp.content)) vp.content += ',maximum-scale=1';
  } catch (e) { }

  /* ---------------- impostazioni ---------------- */
  const SCRIPT = document.currentScript;
  const BASE = (() => { try { return new URL('..', SCRIPT.src).href; } catch (e) { return location.origin + '/'; } })();
  const QS = (() => { try { const q = new URLSearchParams(location.search); return q.get('broker') ? '?broker=' + encodeURIComponent(q.get('broker')) : ''; } catch (e) { return ''; } })();
  /* Server multiplayer (dal 24/11/2026): il nostro, sullo stesso indirizzo del sito (/mqtt, vedi server/worker.js).
     Fuori dal sito (GitHub Pages, file aperti dal computer) si usa ancora il server pubblico di prova.
     Per le prove: ?broker=ws://… nell'indirizzo. */
  const BROKER_PROVA = (() => { try { return new URLSearchParams(location.search).get('broker') || ''; } catch (e) { return ''; } })();
  const BROKER_NOSTRO = (() => {
    try { if (!/^https?:$/.test(location.protocol) || /(^|\.)github\.io$/.test(location.hostname)) return ''; return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/mqtt'; } catch (e) { return ''; }
  })();
  const BROKER = BROKER_PROVA || BROKER_NOSTRO || 'wss://test.mosquitto.org:8081/mqtt';
  const PING = 'tavolata/v1/ping';

  /* ---------------------------------------------------------
     CONNESSIONI SEMPRE VIVE (per tutti i giochi e per il modulo)
     Ogni pagina usa mqtt.connect: qui lo "avvolgiamo" così che
     - tutti vadano sullo stesso server (BROKER);
     - una connessione morta venga scoperta in pochi secondi:
       MQTT.js da solo non se ne accorge finché la pagina continua
       a spedire messaggi (non manda più i "ping"), e sul telefono,
       dopo aver cambiato app anche per un attimo, la pagina restava
       collegata solo in apparenza → partita bloccata fino a ricaricare;
     - al ritorno sulla pagina si controlla subito la linea e, se serve,
       ci si ricollega: il server rimanda lo stato aggiornato.
     --------------------------------------------------------- */
  const CLIENTI = new Set();
  function sorveglia(c) {
    const S = c.tvS = { rx: Date.now(), attesa: 0, prova: null };
    c.on('packetreceive', () => { S.rx = Date.now(); S.attesa = 0; });
    c.on('packetsend', p => { if (!S.attesa && p && (p.cmd === 'pingreq' || p.cmd === 'subscribe' || (p.cmd === 'publish' && p.qos > 0))) S.attesa = Date.now(); });
    c.on('connect', () => { S.rx = Date.now(); S.attesa = 0; });
    c.on('end', () => CLIENTI.delete(c));
    const rifai = () => {           // chiude la linea morta: MQTT.js si ricollega da solo
      if (!c.connected) return;
      S.attesa = 0;
      try { if (typeof c._cleanUp === 'function') c._cleanUp(true); else c.stream && c.stream.destroy(); } catch (e) { }
    };
    c.tvRifai = rifai;
    c.tvControlla = (subito) => {
      if (c.disconnecting || c.disconnected) return;
      if (!c.connected) { try { if (!c.reconnecting && typeof c._reconnect === 'function' && !c.reconnectTimer) c._reconnect(); } catch (e) { } return; }
      if (subito) return rifai();
      if (S.prova) return;
      const t0 = Date.now(); let fatto = false;
      S.prova = setTimeout(() => { S.prova = null; if (!fatto && S.rx < t0) rifai(); }, 2500);
      try { c.publish(PING, '', { qos: 1 }, () => { fatto = true; }); } catch (e) { }
    };
    CLIENTI.add(c);
    return c;
  }
  (function avvolgi() {
    if (typeof window.mqtt === 'undefined' || !window.mqtt.connect || window.mqtt.tvAvvolto) return;
    const orig = window.mqtt.connect;
    window.mqtt.connect = function (url, opts) {
      if (typeof url === 'object' && url && !opts) { opts = url; url = BROKER; }
      if (!BROKER_PROVA) url = BROKER;
      opts = Object.assign({}, opts);
      if (!opts.keepalive || opts.keepalive > 20) opts.keepalive = 20;
      if (!opts.connectTimeout || opts.connectTimeout > 10000) opts.connectTimeout = 10000;
      if (!opts.reconnectPeriod || opts.reconnectPeriod > 2000) opts.reconnectPeriod = 2000;
      return sorveglia(orig.call(this, url, opts));
    };
    window.mqtt.tvAvvolto = true;
  })();
  /* ogni 2 s: se abbiamo spedito qualcosa che aspetta risposta e da 6 s non arriva niente, la linea è morta;
     se è tutto tranquillo da 15 s, una piccola prova (il server risponde subito) */
  setInterval(() => {
    const ora = Date.now();
    CLIENTI.forEach(c => {
      try {
        const S = c.tvS; if (!S || !c.connected) return;
        if (S.attesa && S.rx < S.attesa && ora - S.attesa > 6000) c.tvRifai();
        else if (ora - S.rx > 15000) c.tvControlla(false);
      } catch (e) { }
    });
  }, 2000);
  let nascostaDa = 0;
  function tornato() {
    const fuori = nascostaDa ? Date.now() - nascostaDa : 0; nascostaDa = 0;
    CLIENTI.forEach(c => { try { c.tvControlla(fuori > 60000); } catch (e) { } });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) nascostaDa = Date.now(); else tornato(); });
  addEventListener('online', () => CLIENTI.forEach(c => { try { c.tvControlla(true); } catch (e) { } }));
  addEventListener('pageshow', e => { if (e.persisted) CLIENTI.forEach(c => { try { c.tvControlla(true); } catch (e2) { } }); });
  const TP = 'tavolata/v1/';
  const ONLINE_MS = 75000;          // un amico è online se ha dato segni di vita da meno di così
  const STANZA_MS = 50000;          // una stanza pubblica sparisce se chi l'ha creata non si fa sentire
  const INVITO_MS = 20 * 60000;     // un invito vale 20 minuti

  const GIOCHI = [
    { id: 'crazymonopolio', nome: 'Crazy Monopolio', colore: '#ffcf4a', ico: '🏠', stats: 'gm-stats', nomeK: 'gm-name', tp: 'giramondo-xl/v1/' },
    { id: 'ultima', nome: 'Ultima!', colore: '#ff6b6b', ico: '🃏', stats: 'ul-stats', nomeK: 'ul-name' },
    { id: 'machiavelli', nome: 'Machiavelli', colore: '#4dabf7', ico: '♠️', stats: 'mv-stats', nomeK: 'mv-name' },
    { id: 'scala40', nome: 'Scala 40', colore: '#3ddc84', ico: '🂡', stats: 's40-stats', nomeK: 's40-name' },
    { id: 'yatzy', nome: 'Yatzy', colore: '#b197fc', ico: '🎲', stats: 'yz-stats', nomeK: 'yz-name' },
    { id: 'chiechi', nome: 'Chi è Chi?', colore: '#ff922b', ico: '🕵️', stats: 'cc-stats', nomeK: 'cc-name' },
    { id: 'impostore', nome: 'Impostore', colore: '#f06595', ico: '🎭', stats: 'imp-stats', nomeK: 'imp-name' },
    { id: 'battaglianavale', nome: 'Battaglia Navale', colore: '#22b8cf', ico: '🚢', stats: 'bn-stats', nomeK: 'bn-name' },
    { id: 'paroleincodice', nome: 'Parole in Codice', colore: '#748ffc', ico: '🔎', stats: 'pc-stats', nomeK: 'pc-name' },
    { id: 'chepiccioni', nome: 'Che Piccioni!', colore: '#a9e34b', ico: '🐦', stats: 'cp-stats', nomeK: 'cp-name' },
    { id: 'letteralesta', nome: 'Lettera Lesta', colore: '#ff8a65', ico: '🔤', stats: 'll-stats', nomeK: 'll-name' },
    { id: 'doppione', nome: 'Doppione!', colore: '#7ad1ff', ico: '✍️', stats: 'dp-stats', nomeK: 'dp-name' },
    { id: 'altobasso', nome: 'Alto Basso', colore: '#38d9a9', ico: '↕️', stats: 'ab-stats', nomeK: 'ab-name' },
    { id: 'lamente', nome: 'La Mente', colore: '#da77f2', ico: '🧠', stats: 'lm-stats', nomeK: 'lm-name' },
    { id: 'nomicosecitta', nome: 'Nomi, Cose, Città', colore: '#ffe066', ico: '✏️', stats: 'ncc-stats', nomeK: 'ncc-name' },
    { id: 'texasholdem', nome: "Texas Hold'em", colore: '#51cf66', ico: '♣️', stats: 'th-stats', nomeK: 'th-name', max: 300 },
    { id: 'blackjack', nome: 'Blackjack', colore: '#fab005', ico: '🂱', stats: 'bj-stats', nomeK: 'bj-name' },
    { id: 'solitario', nome: 'Solitario', colore: '#ff8c69', ico: '🂮', stats: 'so-stats', nomeK: 'so-name' },
    { id: 'rosicando', nome: 'Rosicando', colore: '#d4a373', ico: '🗺️', stats: 'rk-stats', nomeK: 'rk-name' },
    { id: 'oca', nome: "L'Oca Forviante", colore: '#f1e3c6', ico: '🦆', stats: 'oc-stats', nomeK: 'oc-name' },
    /* Prato: gioco incrementale. Ogni "partita" è una sessione di gioco; inc = niente vittorie */
    { id: 'prato', nome: 'Prato', colore: '#7fdc5a', ico: '🌱', stats: 'pr-stats', nomeK: 'pr-name', inc: true },
    /* Lustro: gioco incrementale da solo (9/12/2026) */
    { id: 'lustro', nome: 'Lustro', colore: '#ffb84d', ico: '✨', stats: 'lu-stats', nomeK: 'lu-name', inc: true },
    /* Sgasata: gioco di corse (21/12/2026). plat = si può platinare anche se non è incrementale */
    { id: 'sgasata', nome: 'Sgasata', colore: '#ff4d3d', ico: '🏎️', stats: 'sg-stats', nomeK: 'sg-name', plat: true, max: 260 },
    /* Rapiliardi: gioco incrementale in 3D da solo (21/12/2026) */
    { id: 'rapiliardi', nome: 'Rapiliardi', colore: '#b45ad8', ico: '🥕', stats: 'ra-stats', nomeK: 'ra-name', inc: true }
  ];
  const GIOCO = id => GIOCHI.find(g => g.id === id) || null;

  /* =========================================================
     LINGUE (dal 24/11/2026)
     Il sito è scritto in italiano. In un'altra lingua il modulo traduce
     il testo che compare sulla pagina usando i dizionari in
     lingue/<lingua>/comune.js + lingue/<lingua>/<pagina>.js
     (pagina = cartella del gioco, "home", "profilo", "privacy", "bacheca").
     Un dizionario fa: (window.TV_LINGUA = window.TV_LINGUA || []).push({
       lingua: 'en', testi: { 'Testo italiano': 'English text', … },
       schemi: [[/^Turno di (.+)$/, 'Turn: $1'], [/^(\d+) punti$/, (m, n) => n + ' points'], …] });
     Le chiavi si confrontano senza spazi doppi; emoji e simboli all'inizio
     e la punteggiatura alla fine restano quelli dell'originale.
     Non si traduce: <script>, <style>, <textarea>, campi di testo, e
     tutto ciò che sta dentro translate="no" o class="tv-notr" (nomi, chat…).
     ========================================================= */
  const LINGUE = { it: 'Italiano', en: 'English' };
  const BANDIERE = { it: '🇮🇹', en: '🇬🇧' };
  const LINGUA = (() => {
    try { const q = new URLSearchParams(location.search).get('lingua'); if (q && LINGUE[q]) { localStorage.setItem('tavolata-lingua', q); return q; } } catch (e) { }
    try { const s = localStorage.getItem('tavolata-lingua'); if (s && LINGUE[s]) return s; } catch (e) { }
    const L = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || 'it'];
    for (const l of L) { const c = String(l).slice(0, 2).toLowerCase(); if (LINGUE[c]) return c; }
    return 'en';
  })();
  const PAGINA = (() => {
    try { const base = new URL(BASE).pathname; const p = location.pathname; const r = p.startsWith(base) ? p.slice(base.length) : p.replace(/^\//, ''); return (r.split('/')[0] || 'home').replace(/\.html?$/, '').replace(/^index$/, 'home') || 'home'; } catch (e) { return 'home'; }
  })();
  const TR = { on: LINGUA !== 'it', testi: new Map(), schemi: [], parole: new Map(), inverso: new Map(), letti: 0, cache: new Map(), pronto: false, fre: null };
  const trNorm = s => s.replace(/\s+/g, ' ').trim();
  function trCarica() {
    const a = window.TV_LINGUA || [];
    if (TR.letti === a.length) return;
    while (TR.letti < a.length) {
      const d = a[TR.letti++]; if (!d || d.lingua !== LINGUA) continue;
      for (const k in (d.testi || {})) TR.testi.set(trNorm(k), d.testi[k]);
      /* parole: solo parole intere (es. le parole segrete dei giochi), mai dentro le frasi */
      for (const k in (d.parole || {})) { const v = d.parole[k]; TR.parole.set(k.toLowerCase(), v); if (!TR.inverso.has(v.toLowerCase())) TR.inverso.set(v.toLowerCase(), k); }
      (d.schemi || []).forEach(s => TR.schemi.push(s));
    }
    TR.cache.clear(); TR.fre = null;
  }
  /* pezzi di frase: per le frasi composte (es. "Moira pesca 2 carte"), sostituisce i pezzi conosciuti.
     Vale per le chiavi di almeno 4 lettere; le più lunghe hanno la precedenza. */
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function trPezzi(t) {
    if (!TR.fre) {
      const k = [...TR.testi.keys()].filter(x => x.length >= 3 && /\p{L}{3}/u.test(x) && TR.testi.get(x) !== x).sort((a, b) => b.length - a.length);
      TR.fre = k.length ? new RegExp('(?<![\\p{L}\\p{N}])(' + k.map(reEsc).join('|') + ')(?![\\p{L}\\p{N}])', 'gu') : /$^/;
    }
    return t.replace(TR.fre, x => TR.testi.get(x));
  }
  function trNucleo(t) {
    let r = TR.testi.get(t);
    if (r != null) return r;
    r = TR.parole.get(t.toLowerCase());
    if (r != null) return (t.length > 1 && t === t.toUpperCase() && t !== t.toLowerCase()) ? r.toUpperCase() : t.charAt(0) !== t.charAt(0).toLowerCase() ? r.charAt(0).toUpperCase() + r.slice(1) : r;
    for (const [re, rep] of TR.schemi) {
      const m = t.match(re);
      if (m && m[0] === t) { const r2 = typeof rep === 'function' ? rep.apply(null, m.concat([trFrase])) : t.replace(re, rep); if (r2 != null) return r2; }
    }
    return null;
  }
  /* traduce una frase: null se non la conosce */
  function trFrase(s) {
    if (!TR.on || s == null) return null;
    const t = trNorm(String(s));
    if (!t || !/\p{L}/u.test(t)) return null;
    if (TR.cache.has(t)) return TR.cache.get(t);
    let r = trNucleo(t);
    if (r == null) {
      /* simboli/emoji davanti e punteggiatura in fondo restano dell'originale */
      const m = t.match(/^([^\p{L}\p{N}¿¡]*)(.*?)([\s:!?.…,;)\]»"]*)$/su);
      if (m && (m[1] || m[3])) {
        let c = trNucleo(m[2]);
        if (c == null && m[3]) { const c2 = trNucleo(m[2] + m[3]); if (c2 != null) { c = c2; m[3] = ''; } }
        if (c == null && m[1]) { const c3 = trNucleo((m[2] + m[3]).trim()); if (c3 != null) { c = c3; m[3] = ''; } }
        /* domanda mostrata senza "?" (es. "✕ Ha gli occhi verdi") */
        if (c == null && !m[3]) { const c4 = trNucleo(m[2] + '?'); if (c4 != null) c = c4.replace(/\?$/, ''); }
        if (c != null) r = m[1] + c + m[3];
      }
    }
    if (r == null && t.length > 1 && t === t.toUpperCase() && /\p{Lu}/u.test(t)) {
      /* testo tutto in maiuscolo (es. "GIOCO DI CARTE"): cerco la versione normale */
      const low = t.toLowerCase(), cap = low.charAt(0).toUpperCase() + low.slice(1);
      const u = (cap !== t ? trFrase(cap) : null) || (low !== t ? trFrase(low) : null);
      if (u != null) r = u.toUpperCase();
    }
    if (r == null) { const p = trPezzi(t); if (p !== t) r = p; }
    if (TR.cache.size > 4000) TR.cache.clear();
    TR.cache.set(t, r);
    return r;
  }
  /* traduce un testo (anche su più righe); se non lo conosce lo lascia com'è */
  function traduci(s) {
    if (!TR.on || s == null) return s;
    s = String(s);
    if (s.includes('\n')) return s.split('\n').map(x => traduci(x)).join('\n');
    const r = trFrase(s); if (r == null) return s;
    return (s.match(/^\s*/)[0]) + r + (s.match(/\s*$/)[0]);
  }
  const TR_SALTA = /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT|CODE|PRE)$/;
  const TR_ATTR = ['placeholder', 'title', 'aria-label', 'alt'];
  /* .msg.chat = messaggi scritti dai giocatori nella chat dei giochi: restano come sono */
  function trSalta(el) { return TR_SALTA.test(el.tagName) || el.getAttribute('translate') === 'no' || (el.classList && (el.classList.contains('tv-notr') || (el.classList.contains('chat') && el.classList.contains('msg')))) || el.isContentEditable; }
  function trFuori(n) { const p = n.nodeType === 1 ? n : n.parentElement; return !p || !!p.closest('[translate="no"],.tv-notr,.msg.chat,script,style,textarea,noscript,code,pre,[contenteditable="true"]'); }
  function trTesto(n) {
    const v = n.nodeValue; if (!v || v.length > 2000 || !/\p{L}/u.test(v)) return;
    const r = traduci(v); if (r !== v) n.nodeValue = r;
  }
  function trAttr(el) {
    for (const a of TR_ATTR) { const v = el.getAttribute(a); if (v) { const r = traduci(v); if (r !== v) el.setAttribute(a, r); } }
    if (el.tagName === 'INPUT' && /^(button|submit|reset)$/i.test(el.type) && el.value) { const r = traduci(el.value); if (r !== el.value) el.value = r; }
    if (el.tagName === 'OPTION' && el.parentElement && el.parentElement.tagName === 'DATALIST' && el.value) { const r = traduci(el.value); if (r !== el.value) el.value = r; }
  }
  function trAlbero(root) {
    if (!TR.on || !root) return;
    trCarica();
    if (root.nodeType === 3) { if (!trFuori(root)) trTesto(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    const el = root.nodeType === 9 ? root.documentElement : root;
    if (trFuori(el) && el !== document.documentElement) return;
    trAttr(el);
    const w = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeType === 1 && trSalta(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    let n; while ((n = w.nextNode())) { if (n.nodeType === 3) trTesto(n); else trAttr(n); }
  }
  function trAvvia() {
    document.documentElement.lang = LINGUA;
    try { document.documentElement.classList.add('tv-trad'); } catch (e) { }
    const st = document.createElement('style'); st.textContent = 'html.tv-trad body{visibility:hidden}'; (document.head || document.documentElement).appendChild(st);
    /* i dizionari: caricati subito, prima che la pagina finisca di comparire */
    const files = [BASE + 'lingue/' + LINGUA + '/comune.js', BASE + 'lingue/' + LINGUA + '/' + PAGINA + '.js'];
    if (document.readyState === 'loading') files.forEach(f => document.write('<script src="' + f + '" onerror="0"><\/script>'));
    else files.forEach(f => { const s = document.createElement('script'); s.src = f; s.onload = () => trAlbero(document); document.head.appendChild(s); });
    new MutationObserver(lista => {
      if (!TR.on) return;
      trCarica();
      for (const m of lista) {
        if (m.type === 'childList') m.addedNodes.forEach(n => trAlbero(n));
        else if (m.type === 'characterData') { if (!trFuori(m.target)) trTesto(m.target); }
        else if (m.type === 'attributes' && !trFuori(m.target)) trAttr(m.target);
      }
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: TR_ATTR.concat(['value']) });
    const mostra = () => { trAlbero(document); TR.pronto = true; document.documentElement.classList.remove('tv-trad'); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mostra); else setTimeout(mostra, 0);
    setTimeout(() => document.documentElement.classList.remove('tv-trad'), 2500);   // in ogni caso, mai pagina vuota
    /* finestre del browser (alert / confirm / prompt) */
    ['alert', 'confirm'].forEach(f => { const o = window[f]; if (o) window[f] = function (m) { return o.call(window, traduci(m)); }; });
    const op = window.prompt; if (op) window.prompt = function (m, d) { return op.call(window, traduci(m), d); };
  }
  /* blocchi scritti a mano per ogni lingua: <div data-lingua="en">…</div> (si vede solo in quella lingua) */
  try { const st = document.createElement('style'); st.textContent = '[data-lingua]:not([data-lingua="' + LINGUA + '"]){display:none!important}'; (document.head || document.documentElement).appendChild(st); } catch (e) { }
  if (TR.on) trAvvia(); else try { document.documentElement.classList.remove('tv-trad'); } catch (e) { }
  function linguaHTML(cls) {
    return `<select class="tv-lingua ${cls || ''}" translate="no" aria-label="Lingua / Language" title="Lingua / Language">${Object.keys(LINGUE).map(l => `<option value="${l}"${l === LINGUA ? ' selected' : ''}>${BANDIERE[l] || ''} ${LINGUE[l]}</option>`).join('')}</select>`;
  }
  document.addEventListener('change', e => {
    const s = e.target.closest && e.target.closest('select.tv-lingua'); if (!s) return;
    try { localStorage.setItem('tavolata-lingua', s.value); } catch (e) { }
    let u = location.href.replace(/([?&])lingua=[a-z]+&?/, '$1').replace(/[?&]$/, '');
    if (u === location.href) location.reload(); else location.replace(u);
  });

  /* ---------------- piccoli aiuti ---------------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ALF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const rid = (n, a) => { a = a || 'abcdefghijkmnpqrstuvwxyz23456789'; let s = ''; const r = new Uint32Array(n); try { crypto.getRandomValues(r); } catch (e) { for (let i = 0; i < n; i++) r[i] = Math.random() * 1e9; } for (let i = 0; i < n; i++) s += a[r[i] % a.length]; return s; };
  const lsg = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lss = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  const jget = k => { try { return JSON.parse(lsg(k) || 'null'); } catch (e) { return null; } };
  const jset = (k, v) => lss(k, JSON.stringify(v));
  const uniq = a => [...new Set(a.filter(Boolean))];
  const hashStr = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + ':' + s.length; };
  const emit = (n, d) => { try { dispatchEvent(new CustomEvent('tavolata:' + n, { detail: d })); } catch (e) { } };
  const COLORI = ['#ef6b94', '#6db4e8', '#63cba8', '#fddc6e', '#e386e6', '#f09a57', '#9e9cd9', '#8fcc5f', '#ff6b6b', '#4dabf7'];
  const EMOJI = ['🐶', '🐱', '🦊', '🐼', '🐨', '🐯', '🦁', '🐸', '🐵', '🦄', '🐙', '🦉', '🐢', '🐧', '🐰', '🐻', '🐝', '🦖', '🌵', '🌻', '🍕', '🍩', '⚽', '🎸', '🚀', '👑', '😎', '🤠', '👻', '🤖'];
  const okFoto = f => typeof f === 'string' && f.length < 70000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(f);
  const okEmoji = e => typeof e === 'string' && e.length > 0 && e.length <= 8 && !/[<>&"']/.test(e);
  const okCol = c => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
  const pulisciNome = n => String(n || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 16);
  const pulisciProfilo = d => d && typeof d === 'object' ? {
    nome: pulisciNome(d.nome), foto: okFoto(d.foto) ? d.foto : '', emoji: okEmoji(d.emoji) ? d.emoji : '',
    colore: okCol(d.colore) ? d.colore : '#9e9cd9', t: +d.t || 0
  } : null;
  const codiceAmico = id => (id || '').replace(/^u-/, '').replace(/^(....)(....)$/, '$1-$2');
  const idDaCodice = s => { const x = String(s || '').toUpperCase().replace(/^.*[#/]/, '').replace(/^U-/, '').replace(/[^A-Z0-9]/g, ''); return /^[A-Z0-9]{8}$/.test(x) && [...x].every(c => ALF.includes(c)) ? 'u-' + x : null; };
  const quando = t => { const s = Math.round((Date.now() - t) / 1000); if (s < 60) return 'adesso'; const m = Math.round(s / 60); if (m < 60) return m + ' min fa'; const h = Math.round(m / 60); if (h < 24) return h + (h === 1 ? ' ora fa' : ' ore fa'); return new Date(t).toLocaleDateString(LINGUA === 'it' ? 'it-IT' : LINGUA, { day: 'numeric', month: 'short' }); };

  /* =========================================================
     ACCOUNT (sul dispositivo)
     ========================================================= */
  const K = { conto: 'tavolata-conto', amici: 'tavolata-amici', profili: 'tavolata-profili', vis: 'tavolata-vis', sync: 'tavolata-sync', visti: 'tavolata-visti' };
  function nomiTrovati() {
    const n = [];
    GIOCHI.forEach(g => { const v = pulisciNome(lsg(g.nomeK)); if (v) n.push(v); });
    return uniq(n);
  }
  /* TRASLOCO (dal 19/11/2026): il sito si sposta su un nuovo indirizzo.
     Sul vecchio indirizzo una schermata porta al nuovo con l'account nel frammento
     (#trasloco=ID.SEG, come il link segreto: il frammento non arriva a nessun server).
     Sul nuovo indirizzo, se il dispositivo non ha ancora un account suo, lo prende in silenzio;
     nome, amici e statistiche arrivano poi dal server cifrato (o da Google). */
  /* DONAZIONI (Ko-fi): con KOFI = null il pulsante c'è ma è grigio, "presto disponibile".
     Per attivarlo basta mettere il link della pagina, es. 'https://ko-fi.com/tavolata'. */
  const KOFI = 'https://ko-fi.com/tavolatateam';
  /* STATISTICHE VISITE (Cloudflare Web Analytics, gratis e senza cookie): con null sono spente.
     Per attivarle: il "token" che Cloudflare dà in Web Analytics → Add a site (solo le lettere e numeri). */
  const STATISTICHE = 'a043090f27224bd3bed72cda2a8db292';
  const NUOVO_SITO = 'https://salagiochionline.tavolata.workers.dev/';                                // es. 'https://tavolata.pages.dev/'
  const VECCHI_SITI = ['salagiochionline.github.io'];
  const DA_TRASLOCARE = !!NUOVO_SITO && VECCHI_SITI.includes(location.host);
  const TRASLOCO = (() => {
    const m = location.hash.match(/(?:^#|&)trasloco=([A-Z0-9]{8})\.([a-z0-9]{16,40})(?:&h=([^&]*))?/);
    if (!m) return null;
    let h = ''; try { h = m[3] ? decodeURIComponent(m[3]) : ''; } catch (e) { }
    try { history.replaceState(null, '', location.pathname + location.search + (h ? '#' + h : '')); } catch (e) { }
    return { id: 'u-' + m[1], seg: m[2] };
  })();
  let C = jget(K.conto);
  if (TRASLOCO && (!C || !C.id || (C.id !== TRASLOCO.id && !C.nome && (C.t || 0) <= 1 && !((jget(K.amici) || {}).lista || []).length))) {
    C = { id: TRASLOCO.id, seg: TRASLOCO.seg, nome: '', foto: '', emoji: '', colore: (C && C.colore) || COLORI[0], t: 0, nomi: (C && C.nomi) || [], creato: Date.now() };
    jset(K.conto, C); jset(K.amici, { t: 0, lista: [], uscite: [] }); jset(K.sync, null);
    TRASLOCO.fatto = true;
  }
  if (!C || !/^u-[A-Z0-9]{8}$/.test(C.id) || !C.seg) {
    const trovati = nomiTrovati();
    C = { id: 'u-' + rid(8, ALF), seg: rid(22), nome: trovati[0] || '', foto: '', emoji: '', colore: COLORI[Math.floor(Math.random() * COLORI.length)], t: 1, nomi: trovati, creato: Date.now() };
    jset(K.conto, C);
  }
  C.nomi = uniq([...(C.nomi || []), C.nome]);
  let A = jget(K.amici) || {};
  /* bloccati (10/12/2026): A.bloc = [{ id, nome, t }], salvati con gli amici (dispositivi e Google) */
  const pulisciBloc = l => (Array.isArray(l) ? l : []).filter(b => b && /^u-[A-Z0-9]{8}$/.test(b.id)).slice(-300).map(b => ({ id: b.id, nome: pulisciNome(b.nome), t: +b.t || 0 }));
  const unisciBloc = (a, b) => { const m = new Map(); [...pulisciBloc(a), ...pulisciBloc(b)].forEach(x => m.set(x.id, x)); return [...m.values()]; };
  A = { t: A.t || 0, lista: Array.isArray(A.lista) ? A.lista : [], uscite: Array.isArray(A.uscite) ? A.uscite : [], bloc: pulisciBloc(A.bloc) };
  const bloccato = id => A.bloc.some(b => b.id === id);
  const salvaConto = () => jset(K.conto, C);
  const salvaAmici = (cambio) => { if (cambio) A.t = Date.now(); jset(K.amici, A); emit('amici'); if (cambio) { syncConto(); ggPresto(); } render(); };

  const PROF = Object.assign({}, jget(K.profili) || {});   // profili conosciuti (amici: anche sul dispositivo)
  const salvaProfili = () => { const o = {}; A.lista.forEach(a => { if (PROF[a.id]) o[a.id] = PROF[a.id]; }); jset(K.profili, o); };
  const PRES = {};         // presenza degli amici
  const RIEP = {};         // riepiloghi pubblici (statistiche) di altri
  const STANZE = {};       // stanze pubbliche conosciute: gioco/codice -> dati
  const POSTA = {};        // messaggi ricevuti: tipo/da -> dati
  const chiesti = new Set();

  const eAmico = id => A.lista.some(a => a.id === id);
  function profiloDi(id) {
    if (!id) return null;
    if (id === C.id) return { nome: C.nome, foto: C.foto, emoji: C.emoji, colore: C.colore, t: C.t };
    if (!PROF[id]) chiediProfilo(id);
    const a = A.lista.find(x => x.id === id);
    return PROF[id] || (a ? { nome: a.nome, foto: '', emoji: '', colore: '#9e9cd9' } : null);
  }
  function chiediProfilo(id) { if (!/^u-[A-Z0-9]{8}$/.test(id) || chiesti.has(id)) return; chiesti.add(id); sub('utenti/' + id + '/profilo'); }

  function salvaProfilo(p) {
    const n = {};
    if ('nome' in p) { const v = pulisciNome(p.nome); if (v) n.nome = v; }
    if ('foto' in p) n.foto = okFoto(p.foto) ? p.foto : '';
    if ('emoji' in p) n.emoji = okEmoji(p.emoji) ? p.emoji : '';
    if ('colore' in p && okCol(p.colore)) n.colore = p.colore;
    if (n.foto) n.emoji = '';
    if (n.emoji) n.foto = '';
    Object.assign(C, n); C.t = Date.now();
    if (C.nome && !C.nomi.includes(C.nome)) { C.nomi.push(C.nome); syncConto(); }
    salvaConto();
    GIOCHI.forEach(g => { if (C.nome) lss(g.nomeK, C.nome); });
    pubProfilo(); emit('profilo', profiloDi(C.id)); aggiornaDom(C.id); render(); ggPresto();
    G && G.impostaNome && C.nome && G.impostaNome(C.nome);
  }
  function impostaNome(n) { n = pulisciNome(n); if (n && n !== C.nome) salvaProfilo({ nome: n }); }

  /* foto: ritaglio quadrato 160×160, JPEG leggero */
  function fotoDaFile(file) {
    return new Promise((res, rej) => {
      if (!file || !/^image\//.test(file.type)) return rej(new Error('Scegli un\'immagine'));
      const url = URL.createObjectURL(file); const img = new Image();
      img.onload = () => {
        const s = Math.min(img.naturalWidth, img.naturalHeight), N = 160;
        const cv = document.createElement('canvas'); cv.width = cv.height = N;
        const cx = cv.getContext('2d'); cx.fillStyle = '#2b2647'; cx.fillRect(0, 0, N, N);
        cx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, N, N);
        URL.revokeObjectURL(url);
        let q = 0.85, d = cv.toDataURL('image/jpeg', q);
        while (d.length > 60000 && q > 0.4) { q -= 0.1; d = cv.toDataURL('image/jpeg', q); }
        res(d);
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Immagine non valida')); };
      img.src = url;
    });
  }

  /* =========================================================
     RETE: server MQTT pubblico (lo stesso dei giochi)
     ========================================================= */
  const Net = { c: null, ok: false, subs: new Set() };
  function connetti() {
    if (Net.c || typeof window.mqtt === 'undefined') return;
    try {
      Net.c = mqtt.connect(BROKER, {
        clientId: 'tv_' + rid(12), keepalive: 30, reconnectPeriod: 3000, connectTimeout: 10000, clean: true,
        will: { topic: TP + 'presenza/' + C.id, payload: JSON.stringify({ on: false, t: Date.now() }), qos: 0, retain: true }
      });
    } catch (e) { Net.c = null; return; }
    Net.c.on('connect', () => { Net.ok = true; Net.subs.forEach(t => Net.c.subscribe(TP + t, { qos: 0 })); alCollegamento(); render(); });
    Net.c.on('offline', () => { Net.ok = false; render(); });
    Net.c.on('close', () => { Net.ok = false; });
    Net.c.on('error', () => { });
    Net.c.on('message', (topic, payload) => {
      if (!topic.startsWith(TP)) { try { corsoArrivo(topic, payload); } catch (e) { } return; }
      let d = null;
      if (payload && payload.length) { try { d = JSON.parse(payload.toString()); } catch (e) { return; } }
      try { arrivo(topic.slice(TP.length), d); } catch (e) { console.warn('tavolata', e); }
    });
  }
  function sub(t) { if (Net.subs.has(t)) return; Net.subs.add(t); if (Net.ok) Net.c.subscribe(TP + t, { qos: 0 }); }
  function unsub(t) { if (!Net.subs.delete(t)) return; try { Net.ok && Net.c.unsubscribe(TP + t); } catch (e) { } }
  function pub(t, obj, retain) {
    if (!Net.c) return;
    try { Net.c.publish(TP + t, obj == null ? '' : JSON.stringify(obj), { qos: 1, retain: retain !== false }); } catch (e) { }
  }

  let primoCollegamento = true;
  function alCollegamento() {
    // alla prima connessione della pagina si ripubblica tutto; dopo una ricollegata basta quello che è cambiato
    const primo = primoCollegamento; primoCollegamento = false;
    pubProfilo(); pubPresenza(true);
    if (primo) { syncConto(); controllaStats(true); pubRiepilogo(true); } else { controllaStats(false); pubRiepilogo(false); }
  }
  function pubProfilo() { if (!C.nome || !C.t) return; pub('utenti/' + C.id + '/profilo', { id: C.id, nome: C.nome, foto: C.foto, emoji: C.emoji, colore: C.colore, t: C.t }); }

  /* ---------------- presenza ---------------- */
  let ultimaPres = '', presT = 0;
  function dove() {
    if (G) {
      const st = statoGioco();
      const S = st && st.S;
      const stanza = st && st.view === 'game' && st.code && S && S.status === 'lobby' && S.vis !== 'privata'
        ? { gioco: G.id, code: st.code, vis: S.vis || 'pubblica' } : null;
      return { dove: G.id, stanza, gioca: !!(st && st.view === 'game' && S && S.status === 'playing') };
    }
    return { dove: (document.body && document.body.dataset.tvPagina) || 'home', stanza: null, gioca: false };
  }
  function pubPresenza(forza) {
    if (!Net.ok) return;
    const d = dove(); const key = JSON.stringify(d);
    if (!forza && key === ultimaPres && Date.now() - presT < 25000) return;
    ultimaPres = key; presT = Date.now();
    pub('presenza/' + C.id, Object.assign({ on: true, t: Date.now() }, d));
  }
  const online = id => { const p = PRES[id]; return !!(p && p.on && Date.now() - p.t < ONLINE_MS); };

  /* ---------------- messaggi in arrivo ---------------- */
  function arrivo(t, d) {
    const p = t.split('/');
    if (p[0] === 'utenti' && p[2] === 'profilo') {
      const id = p[1];
      const pr = pulisciProfilo(d);
      if (id === C.id) {
        if (pr && pr.t > C.t && pr.nome) { Object.assign(C, { nome: pr.nome, foto: pr.foto, emoji: pr.emoji, colore: pr.colore, t: pr.t }); C.nomi = uniq([...C.nomi, pr.nome]); salvaConto(); GIOCHI.forEach(g => lss(g.nomeK, C.nome)); emit('profilo', profiloDi(C.id)); G && G.impostaNome && G.impostaNome(C.nome); aggiornaDom(C.id); render(); }
        else if (!pr || pr.t < C.t) pubProfilo();
        return;
      }
      if (!pr || !pr.nome) return;
      PROF[id] = pr;
      const a = A.lista.find(x => x.id === id);
      if (a && a.nome !== pr.nome) { a.nome = pr.nome; jset(K.amici, A); }
      if (a) salvaProfili();
      aggiornaDom(id); emit('profili', { id }); render();
    } else if (p[0] === 'utenti' && p[2] === 'riepilogo') {
      if (d && typeof d === 'object') { RIEP[p[1]] = d; emit('riepilogo', { id: p[1] }); }
    } else if (p[0] === 'lega' && p[1] === 'classifica') {
      impostaLega(d);
    } else if (p[0] === 'presenza') {
      if (p[1] === C.id) { if (d && !d.on && Net.ok) pubPresenza(true); return; }
      PRES[p[1]] = d && typeof d === 'object' ? { on: !!d.on, t: +d.t || 0, dove: String(d.dove || ''), gioca: !!d.gioca, stanza: d.stanza && typeof d.stanza === 'object' ? { gioco: String(d.stanza.gioco || ''), code: String(d.stanza.code || '').slice(0, 5), vis: String(d.stanza.vis || '') } : null } : null;
      emit('presenza', { id: p[1] }); render();
    } else if (p[0] === 'posta' && p[1] === C.id) {
      riceviPosta(p[2], p[3], d);
    } else if (p[0] === 'privato') {
      riceviPrivato(p.slice(2).join('/'), d);
    } else if (p[0] === 'stanze') {
      const k = p[1] + '/' + p[2];
      if (d && typeof d === 'object' && d.code) STANZE[k] = {
        gioco: p[1], code: String(d.code).slice(0, 5), host: String(d.host || ''), hostNome: pulisciNome(d.hostNome), vis: d.vis === 'richiesta' ? 'richiesta' : 'pubblica',
        n: +d.n || 0, max: +d.max || 0, t: +d.t || 0
      };
      else delete STANZE[k];
      if (STANZE[k]) chiediProfilo(STANZE[k].host);
      emit('stanze'); render();
    }
  }

  /* =========================================================
     AMICI, RICHIESTE, INVITI (posta: tavolata/v1/posta/<a chi>/<tipo>/<da chi>)
     ========================================================= */
  function svuota(tipo, da) { delete POSTA[tipo + '/' + da]; pub('posta/' + C.id + '/' + tipo + '/' + da, null); }
  function riceviPosta(tipo, da, d) {
    if (!/^u-[A-Z0-9]{8}$/.test(da || '') || da === C.id) return;
    const key = tipo + '/' + da;
    if (!d) { delete POSTA[key]; render(); return; }
    /* da chi hai bloccato non arrivano né richieste di amicizia né inviti (non risponde niente) */
    if (bloccato(da) && (tipo === 'amicizia' || tipo === 'invito')) { svuota(tipo, da); return; }
    if (tipo === 'amicizia') {
      if (eAmico(da)) { svuota(tipo, da); rispondi(da, true); return; }
      if (A.uscite.some(u => u.id === da)) { aggiungiAmico(da, d.nome); svuota(tipo, da); rispondi(da, true); return; }
      POSTA[key] = { tipo, da, nome: pulisciNome(d.nome) || 'Qualcuno', t: +d.t || Date.now() };
      chiediProfilo(da);
    } else if (tipo === 'risposta') {
      const era = A.uscite.find(u => u.id === da);
      A.uscite = A.uscite.filter(u => u.id !== da);
      if (d.ok) { if (!eAmico(da)) { aggiungiAmico(da, d.nome, true); avviso(`🎉 ${pulisciNome(d.nome) || 'Un amico'} ha accettato la tua amicizia`); } }
      else if (era) salvaAmici(true);
      svuota(tipo, da); return;
    } else if (tipo === 'nuovoid') {
      /* un amico è passato a un altro account (accesso con Google o link segreto): si aggiorna la lista */
      const nuovo = d && String(d.nuovo || '');
      if (/^u-[A-Z0-9]{8}$/.test(nuovo) && nuovo !== C.id && (eAmico(da) || A.uscite.some(u => u.id === da))) {
        const v = A.lista.find(a => a.id === da);
        A.lista = A.lista.filter(a => a.id !== da);
        A.uscite = A.uscite.filter(u => u.id !== da);
        if (!eAmico(nuovo)) A.lista.push({ id: nuovo, nome: pulisciNome(d.nome) || (v && v.nome) || 'Amico', da: (v && v.da) || Date.now() });
        unsub('presenza/' + da); sub('presenza/' + nuovo); chiediProfilo(nuovo); salvaAmici(true); salvaProfili();
      }
      svuota(tipo, da); return;
    } else if (tipo === 'rimozione') {
      if (eAmico(da)) { A.lista = A.lista.filter(a => a.id !== da); salvaAmici(true); }
      svuota(tipo, da); return;
    } else if (tipo === 'invito') {
      const gi = GIOCO(d.gioco); const code = String(d.code || '').toUpperCase();
      if (!gi || !/^[A-Z0-9]{5}$/.test(code) || Date.now() - (+d.t || 0) > INVITO_MS) { svuota(tipo, da); return; }
      /* già accettato/rifiutato, oppure sei già in quella stanza: si cancella senza mostrarlo */
      const stG = statoGioco();
      if (invitoUsato(da, code, +d.t) || (G && G.id === gi.id && stG && stG.code === code)) { if (POSTA[key]) { delete POSTA[key]; render(); } svuota(tipo, da); return; }
      const nuovo = !POSTA[key] || POSTA[key].code !== code;
      POSTA[key] = { tipo, da, nome: pulisciNome(d.nome) || 'Un amico', gioco: gi.id, code, t: +d.t };
      if (nuovo) { suona(); vibra(); }
    } else return;
    render(); emit('posta');
  }
  function aggiungiAmico(id, nome, giaSalva) {
    if (id === C.id) return;
    if (!eAmico(id)) A.lista.push({ id, nome: pulisciNome(nome) || 'Amico', da: Date.now() });
    A.uscite = A.uscite.filter(u => u.id !== id);
    sub('presenza/' + id); chiediProfilo(id); salvaAmici(true); salvaProfili();
  }
  function rispondi(id, ok) { pub('posta/' + id + '/risposta/' + C.id, { ok, nome: C.nome, t: Date.now() }); }
  function chiediAmicizia(idOCodice) {
    const id = idDaCodice(idOCodice) || (/^u-[A-Z0-9]{8}$/.test(idOCodice) ? idOCodice : null);
    if (!id) return { ok: false, msg: 'Il codice amico ha 8 caratteri (per esempio ABCD-EF23).' };
    if (id === C.id) return { ok: false, msg: 'Questo è il tuo codice!' };
    if (eAmico(id)) return { ok: false, msg: 'Siete già amici.' };
    if (bloccato(id)) return { ok: false, msg: 'Hai bloccato questa persona: sbloccala prima dal menu Amici.' };
    if (!C.nome) return { ok: false, msg: 'Prima scegli il tuo nome.' };
    if (POSTA['amicizia/' + id]) { accettaAmicizia(id); return { ok: true, msg: 'Ora siete amici!' }; }
    if (!A.uscite.some(u => u.id === id)) A.uscite.push({ id, t: Date.now() });
    pub('posta/' + id + '/amicizia/' + C.id, { nome: C.nome, t: Date.now() });
    chiediProfilo(id); salvaAmici(true);
    return { ok: true, msg: 'Richiesta inviata: quando la accetta, la trovi tra gli amici.' };
  }
  function accettaAmicizia(id) { const m = POSTA['amicizia/' + id]; aggiungiAmico(id, m ? m.nome : ''); rispondi(id, true); svuota('amicizia', id); render(); }
  function rifiutaAmicizia(id) { rispondi(id, false); svuota('amicizia', id); render(); }
  function annullaRichiesta(id) { A.uscite = A.uscite.filter(u => u.id !== id); pub('posta/' + id + '/amicizia/' + C.id, null); salvaAmici(true); }
  function rimuoviAmico(id) { A.lista = A.lista.filter(a => a.id !== id); pub('posta/' + id + '/rimozione/' + C.id, { t: Date.now() }); unsub('presenza/' + id); salvaAmici(true); salvaProfili(); }

  /* invito a una stanza: chi crea la partita lo aggiunge anche agli ammessi */
  const invitati = {};
  function invita(id) {
    const st = statoGioco(); if (!st || !st.code || !st.S) return;
    const S = st.S;
    if (S.host === C.id && S.vis && S.vis !== 'pubblica' && !(S.allow || []).includes(id)) G.act(N => { N.allow = uniq([...(N.allow || []), id]); });
    pub('posta/' + id + '/invito/' + C.id, { nome: C.nome, gioco: G.id, code: st.code, t: Date.now() });
    invitati[st.code + '/' + id] = Date.now();
    avviso('📨 Invito mandato a ' + ((profiloDi(id) || {}).nome || 'un amico'));
    render();
  }
  function rifiutaInvito(da) { const m = POSTA['invito/' + da]; if (m) invitoUsato(da, m.code, m.t, true); svuota('invito', da); render(); }
  /* inviti già accettati o rifiutati (questo browser): se il messaggio conservato sul server torna
     (per esempio perché la pagina è cambiata prima che la cancellazione arrivasse), non ricompare */
  function invitoUsato(da, code, t, segna) {
    let u = {}; try { u = JSON.parse(localStorage.getItem('tavolata-inviti-usati') || '{}') || {}; } catch (e) { }
    const k = da + '/' + code, ora = Date.now();
    if (!segna) return !!u[k] && +u[k] >= +t;   // un invito nuovo (mandato dopo) passa
    Object.keys(u).forEach(x => { if (ora - u[x] > INVITO_MS * 2) delete u[x]; });
    u[k] = +t || ora; try { localStorage.setItem('tavolata-inviti-usati', JSON.stringify(u)); } catch (e) { }
  }
  function accettaInvito(da) {
    const m = POSTA['invito/' + da];
    if (m) invitoUsato(da, m.code, m.t, true);
    delete POSTA['invito/' + da]; render(); emit('posta');
    if (!m) { svuota('invito', da); return; }
    /* la cancellazione dell'invito deve arrivare al server prima di cambiare pagina */
    let fatto = false; const parti = () => { if (fatto) return; fatto = true; vai(m.gioco, m.code); };
    try { if (Net.c) Net.c.publish(TP + 'posta/' + C.id + '/invito/' + da, '', { qos: 1, retain: true }, parti); } catch (e) { }
    setTimeout(parti, Net.c && Net.ok ? 900 : 0);
  }

  /* andare a una partita (anche in un altro gioco) */
  function vai(gioco, code) {
    const gi = GIOCO(gioco); if (!gi) return;
    chiudiPannello();
    const st = statoGioco();
    const fai = () => {
      if (G && G.id === gioco) { G.entra(code); }
      else location.href = BASE + gi.id + '/' + QS + '#' + code;
    };
    if (st && st.view === 'game' && st.S && st.S.status === 'playing' && st.code !== code) {
      conferma('Stai giocando una partita', 'Se esci adesso, la partita continua senza di te. Vuoi andare lo stesso?', 'Vai', fai);
    } else fai();
  }

  /* =========================================================
     LEGA TAVOLATA (1/12/2026)
     La classifica la calcola il server (server/worker.js) dai riepiloghi pubblici
     e la pubblica su tavolata/v1/lega/classifica: [id, nome, punti, vittorie, partite, giochi].
     Punti = 3 per ogni vittoria + 1 per ogni partita. La posizione dà la medaglia,
     che compare in basso a sinistra della foto profilo in tutta Tavolata.
     ========================================================= */
  const LEGA = { doc: null, pos: new Map(), riga: new Map() };
  const MEDAGLIE = [
    { k: 'oro', fino: 1, nome: 'Medaglia d\'oro', desc: '1° posto', c: ['#fff6b0', '#ffcf4a', '#a5670a'], n: ['#e2453c', '#ff8a6a'], tx: '1' },
    { k: 'argento', fino: 2, nome: 'Medaglia d\'argento', desc: '2° posto', c: ['#ffffff', '#d5d9ea', '#6f7590'], n: ['#3f8fe0', '#7cc0ff'], tx: '2' },
    { k: 'bronzo', fino: 3, nome: 'Medaglia di bronzo', desc: '3° posto', c: ['#ffe0c2', '#e08a4a', '#83431a'], n: ['#2fbf8f', '#6fe0b6'], tx: '3' },
    { k: 'top10', fino: 10, nome: 'Medaglia Top 10', desc: 'dal 4° al 10° posto', c: ['#f0dcff', '#b07ae6', '#4f2186'], n: ['#a05ad8', '#d0a2ff'], tx: '10' },
    { k: 'top25', fino: 25, nome: 'Medaglia Top 25', desc: 'dall\'11° al 25° posto', c: ['#dff4ff', '#5bb6f7', '#1a5690'], n: ['#4dabf7', '#a5d8ff'], tx: '25' },
    { k: 'top50', fino: 50, nome: 'Medaglia Top 50', desc: 'dal 26° al 50° posto', c: ['#e2f9d8', '#66cc66', '#226b33'], n: ['#5ac85a', '#a9e89a'], tx: '50' }
  ];
  const medagliaPos = pos => pos ? MEDAGLIE.find(m => pos <= m.fino) || null : null;
  const medagliaDi = id => medagliaPos(LEGA.pos.get(id));
  function impostaLega(d) {
    if (!d || typeof d !== 'object' || !Array.isArray(d.l)) return;
    const prima = new Map(LEGA.pos);
    LEGA.doc = d; LEGA.pos = new Map(); LEGA.riga = new Map();
    d.l.forEach((r, i) => { if (Array.isArray(r) && /^u-[A-Z0-9]{8}$/.test(r[0])) { LEGA.pos.set(r[0], i + 1); LEGA.riga.set(r[0], r); } });
    /* ridisegna solo gli avatar la cui medaglia è cambiata */
    new Set([...prima.keys(), ...LEGA.pos.keys()]).forEach(id => { if ((medagliaPos(prima.get(id)) || {}).k !== (medagliaDi(id) || {}).k) aggiornaAv(id); });
    emit('lega', d); render();
  }
  function medagliaSVG(m) {
    return `<svg viewBox="0 0 24 28" aria-hidden="true"><path d="M4 0h7l3 10-6 3z" fill="${m.n[0]}"/><path d="M20 0h-7l-3 10 6 3z" fill="${m.n[1]}"/><circle cx="12" cy="17.5" r="10.2" fill="#1d1a2f"/><circle cx="12" cy="17.5" r="8.8" fill="${m.c[1]}"/><circle cx="12" cy="17.5" r="6.6" fill="none" stroke="${m.c[2]}" stroke-opacity=".55" stroke-width="1.2"/><path d="M6.6 14.4a6.4 6.4 0 0 1 6-3.6" stroke="${m.c[0]}" stroke-width="1.8" fill="none" stroke-linecap="round"/><text x="12" y="${m.tx.length > 1 ? 20.4 : 21.2}" text-anchor="middle" font-size="${m.tx.length > 1 ? 8.2 : 10.5}" font-weight="900" font-family="system-ui,-apple-system,Segoe UI,sans-serif" fill="${m.c[2]}">${m.tx}</text></svg>`;
  }
  /* medaglia dentro l'avatar: il disco sta sul bordo della foto, in basso a sinistra (metà fuori, metà sopra) */
  function medagliaAv(id, size) {
    const m = medagliaDi(id); if (!m || size < 24) return '';
    const w = Math.max(16, Math.round(size * 0.5)), h = Math.round(w * 28 / 24);
    const x = Math.round(size * 0.146 - w / 2), y = Math.round(size * 0.854 - h * 17.5 / 28);
    return `<i class="tv-med tv-med-${m.k}" style="width:${w}px;height:${h}px;left:${x}px;top:${y}px" title="${esc('Lega Tavolata: ' + LEGA.pos.get(id) + '° posto')}">${medagliaSVG(m)}</i>`;
  }
  function legaDi(id) {
    const r = LEGA.riga.get(id); if (!r) return null;
    return { id, nome: r[1], punti: r[2], vittorie: r[3], partite: r[4], giochi: r[5], platini: +r[6] || 0, pos: LEGA.pos.get(id), medaglia: medagliaDi(id) };
  }
  const legaNum = (pu, v, pa) => `${it(pu)} ${pu === 1 ? 'punto' : 'punti'} · ${it(v)} ${v === 1 ? 'vittoria' : 'vittorie'} · ${it(pa)} ${pa === 1 ? 'partita' : 'partite'}`;
  /* riquadro della Lega nella home di Tavolata */
  function legaHomeHTML() {
    if (!LEGA.doc) return `<div class="tv-mut tv-small">Caricamento della classifica…</div>`;
    const io = legaDi(C.id), top = LEGA.doc.l.slice(0, 3);
    const riga = (r, i) => `<div class="tv-item">${avatarHTML(r[0], 36)}<div class="tv-tx"><b><span>${LINGUA === 'it' ? (i + 1) + '°' : '#' + (i + 1)}</span> <span translate="no">${esc((profiloDi(r[0]) || {}).nome || r[1])}</span>${r[0] === C.id ? ' <span class="tv-on tv-small">· tu</span>' : ''}</b><small>${legaNum(r[2], r[3], r[4])}</small></div></div>`;
    const mio = io ? `<div class="tv-note" style="margin:0 0 8px">🏆 <b>${io.pos}° posto su ${LEGA.doc.n}</b> · <b>${it(io.punti)} punti</b>${io.medaglia ? `<br><span class="tv-small">${esc(io.medaglia.nome)}</span>` : ''}</div>`
      : `<div class="tv-small tv-mut" style="margin-bottom:8px">${C.nome ? 'Gioca una partita per entrare in classifica: 1 punto per ogni partita, 3 in più per ogni vittoria.' : 'Scegli un nome e gioca una partita per entrare in classifica.'}</div>`;
    return mio + (top.length ? `<div class="tv-list">${top.map(riga).join('')}</div>` : '') + `<div style="margin-top:10px"><a class="tv-btn tv-sm tv-pri" href="${BASE}lega/${QS}">🏆 Tutta la classifica</a></div>`;
  }

  /* =========================================================
     STATISTICHE: riepilogo per gioco + copia cifrata sul server
     ========================================================= */
  const n0 = v => +v || 0;
  const maxOf = (rs, f) => rs.reduce((a, r) => { const v = f(r); return typeof v === 'number' && isFinite(v) ? Math.max(a, v) : a; }, -Infinity);
  const minOf = (rs, f) => rs.reduce((a, r) => { const v = f(r); return typeof v === 'number' && isFinite(v) ? Math.min(a, v) : a; }, Infinity);
  const sumOf = (rs, f) => rs.reduce((a, r) => a + n0(f(r)), 0);
  const fin = v => isFinite(v) ? v : '–';
  const it = n => Math.round(n).toLocaleString('it-IT');
  const RIASSUNTI = {
    crazymonopolio: rs => ({ vinte: rs.filter(r => r.won).length, conAltri: rs.length, extra: [['💰 Patrimonio record', fin(maxOf(rs, r => r.st && r.st.peak)), v => v === '–' ? v : it(v) + ' €'], ['🏨 Hotel costruiti', sumOf(rs, r => r.st && r.st.ho)]] }),
    ultima: rs => ({ extra: [['🃏 Mani vinte', sumOf(rs, r => r.roundsWon)]] }),
    machiavelli: rs => ({ extra: [['🃏 Mani vinte', sumOf(rs, r => r.roundsWon)]] }),
    scala40: rs => ({ extra: [['🃏 Mani vinte', sumOf(rs, r => r.roundsWon)]] }),
    yatzy: rs => ({ extra: [['🏆 Record di punti', fin(maxOf(rs, r => Math.max(0, ...(r.scores || [0]))))], ['🎲 Yatzy fatti', sumOf(rs, r => r.st && r.st.yatzy)]] }),
    altobasso: rs => ({ extra: [['⬇️ Punteggio più basso', fin(minOf(rs.filter(r => !r.removed && r.rounds <= 1), r => r.total))]] }),
    blackjack: rs => ({ extra: [['🪙 Record di fiches', fin(maxOf(rs, r => r.chips)), v => v === '–' ? v : it(v)]] }),
    solitario: rs => ({ extra: [['🏁 Smazzate finite', rs.filter(r => r.done).length], ['⏱ Record di tempo', fin(minOf(rs.filter(r => r.done && r.time > 0), r => r.time)), v => { if (v === '–') return v; const x = Math.round(v / 1000); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); }]] }),
    battaglianavale: rs => ({ extra: [['🚢 Navi affondate', sumOf(rs, r => r.st && r.st.sinks)], ['🛡️ Vittorie perfette', sumOf(rs, r => r.st && r.st.perfect)]] }),
    paroleincodice: rs => ({ extra: [['🤝 Pareggi', rs.filter(r => r.draw).length]] }),
    rosicando: rs => ({ vinte: rs.filter(r => r.champ || (r.rounds && r.rounds.length === 1 && r.rounds[0].won)).length, extra: [['🗺️ Territori conquistati', sumOf(rs, r => r.st && r.st.conq)], ['💀 Eliminazioni', sumOf(rs, r => r.st && r.st.elims)]] }),
    oca: rs => ({ vinte: rs.filter(r => r.champ || (r.rounds && r.rounds.length === 1 && r.rounds[0].won)).length, extra: [['🦆 Oche prese', sumOf(rs, r => r.st && r.st.geese)], ['💀 Scheletri', sumOf(rs, r => r.st && r.st.morte)]] }),
    doppione: rs => ({ extra: [['🎯 Parole indovinate', sumOf(rs, r => r.st && r.st.ok)], ['🏆 Record su 13', fin(maxOf(rs.filter(r => !r.removed && (r.mode === 'classica' || r.mode === 'serie')), r => Math.max(-Infinity, ...(r.games || []).filter(g => g.cards === 13).map(g => g.pile))))]] }),
    letteralesta: rs => ({ vinte: rs.filter(r => r.champ && !r.removed).length, extra: [['🔤 Manche vinte', sumOf(rs, r => (r.rounds || []).filter(x => x.won).length)], ['✅ Risposte valide', sumOf(rs, r => r.st && r.st.ok)]] }),
    chepiccioni: rs => ({ vinte: rs.filter(r => r.champ || (r.rounds && r.rounds.length === 1 && r.rounds[0].won)).length, extra: [['🐦 Manche vinte', sumOf(rs, r => (r.rounds || []).filter(x => x.won).length)]] }),
    chiechi: rs => ({ extra: [['🤝 Pareggi', rs.filter(r => r.draw).length]] }),
    impostore: rs => ({ extra: [['⭐ Punti fatti', sumOf(rs, r => r.pts)]] }),
    lamente: rs => ({ extra: [['🧠 Livello più alto', fin(maxOf(rs, r => r.best))]] }),
    nomicosecitta: rs => ({ extra: [['🏆 Record di punti', fin(maxOf(rs, r => r.total))]] }),
    texasholdem: rs => ({ vinte: rs.filter(r => r.place === 1 && r.n > 1).length, extra: [['🪙 Record di fiches', fin(maxOf(rs, r => r.chips)), v => v === '–' ? v : it(v)]] }),
    prato: rs => ({ vinte: 0, conAltri: rs.filter(r => r.coop).length, extra: [['💰 Monete guadagnate', fin(maxOf(rs, r => r.tot)), v => v === '–' ? v : it(v)], ['⭐ Livello', fin(maxOf(rs, r => r.lv))], ['🌱 Ciuffi tagliati', sumOf(rs, r => r.cells)]] }),
    sgasata: rs => ({ conAltri: rs.filter(r => (r.h || 1) > 1).length, extra: [['💜 Sgommate viola', sumOf(rs, r => r.viola)], ['🎯 Colpi a segno', sumOf(rs, r => r.colpi)], ['🏆 Podi', rs.filter(r => r.pos && r.pos <= 3).length]] }),
    lustro: rs => ({ vinte: 0, extra: [['💰 Monete guadagnate', fin(maxOf(rs, r => r.tot)), v => v === '–' ? v : it(v)], ['🧽 Oggetti restaurati', sumOf(rs, r => r.objs)], ['🏛️ Luoghi sbloccati', fin(maxOf(rs, r => r.loc))]] }),
    rapiliardi: rs => ({ vinte: 0, extra: [['🥕 Rape guadagnate', fin(maxOf(rs, r => r.tot)), v => v === '–' ? v : it(v)], ['✊ Rape strappate', sumOf(rs, r => r.pulled)], ['🚪 Zone aperte', fin(maxOf(rs, r => r.zone))]] })
  };
  function partiteDi(g, nomi) {
    let rs = jget(g.stats); if (!Array.isArray(rs)) return [];
    rs = rs.filter(r => r && typeof r === 'object' && r.st !== true);
    if (nomi) { const s = new Set(nomi); rs = rs.filter(r => s.has(r.name)); }
    return rs.sort((a, b) => (b.t || 0) - (a.t || 0));
  }
  function riassunto(g, rs) {
    const base = { partite: rs.length, vinte: rs.filter(r => r.won).length, conAltri: rs.filter(r => (r.n || 2) > 1 && !r.removed).length, ultima: rs.length ? rs[0].t : 0, extra: [] };
    let x = {}; try { x = (RIASSUNTI[g.id] || (() => ({})))(rs) || {}; } catch (e) { }
    const out = Object.assign(base, x);
    out.extra = (out.extra || []).map(([l, v, f]) => [l, f ? f(v) : (typeof v === 'number' ? it(v) : v)]);
    return out;
  }
  function riepilogoLocale() {
    const giochi = {};
    GIOCHI.forEach(g => { const rs = partiteDi(g, C.nomi); if (rs.length) { const r = riassunto(g, rs); const pt = g.inc || g.plat ? platinoDi(g.id) : 0; if (pt) r.extra.unshift(['🏆 Platinato', new Date(pt).toLocaleDateString('it-IT')]); giochi[g.id] = { p: r.partite, v: r.vinte, a: r.conAltri, u: r.ultima, x: r.extra, pl: pt ? 1 : 0 }; } });
    return giochi;
  }
  /* ---- ULTIMI GIOCATI (10/12/2026) ----
     Ogni pagina di gioco segna l'ora in localStorage['tavolata-ultimi'] = { <gioco>: t }.
     La home unisce queste visite con l'ultima partita delle statistiche
     (che arrivano anche dagli altri dispositivi dell'account con Google). */
  const ULTIMI_K = 'tavolata-ultimi';
  function segnaUltimo(id) { if (!GIOCO(id)) return; const u = jget(ULTIMI_K) || {}; u[id] = Date.now(); jset(ULTIMI_K, u); }
  function ultimiGiocati() {
    const u = jget(ULTIMI_K) || {};
    return GIOCHI.map(g => { const rs = partiteDi(g); const ts = rs.length ? (+rs[0].t || 0) : 0; return { id: g.id, t: Math.max(+u[g.id] || 0, Math.min(ts, Date.now())) }; })
      .filter(x => x.t > 0).sort((a, b) => b.t - a.t);
  }
  /* ---- I PREFERITI DELLA COMMUNITY (10/12/2026) ----
     Il server, insieme alla Lega, somma i riepiloghi pubblici di tutti: lega/classifica.g = { <gioco>: [partite, giocatori] }.
     In ordine di giocatori diversi, poi di partite. */
  function giochiComunita() {
    const g = LEGA.doc && LEGA.doc.g; if (!g || typeof g !== 'object') return null;
    return GIOCHI.filter(x => Array.isArray(g[x.id]) && +g[x.id][0] > 0)
      .map(x => ({ id: x.id, partite: +g[x.id][0] || 0, giocatori: +g[x.id][1] || 0 }))
      .sort((a, b) => b.giocatori - a.giocatori || b.partite - a.partite);
  }

  let riepHash = '', riepT = 0;
  function pubRiepilogo(forza) {
    if (!Net.ok || !C.nome) return;
    if (!forza && Date.now() - riepT < 20000) return;
    riepT = Date.now();
    const g = riepilogoLocale(); const h = hashStr(JSON.stringify(g));
    if (h === riepHash && !forza) return;
    riepHash = h;
    pub('utenti/' + C.id + '/riepilogo', { t: Date.now(), giochi: g });
  }

  /* ---- copia privata (cifrata con la chiave dell'account) ---- */
  const CR = { key: null, topic: null, pronto: null };
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function streamBytes(u8, Stream, mode) { const s = new Blob([u8]).stream().pipeThrough(new Stream(mode)); return new Uint8Array(await new Response(s).arrayBuffer()); }
  function preparaCifra() {
    if (CR.pronto) return CR.pronto;
    CR.pronto = (async () => {
      if (!(window.crypto && crypto.subtle)) return false;
      const enc = new TextEncoder();
      const kraw = await crypto.subtle.digest('SHA-256', enc.encode('tavolata-chiave:' + C.seg));
      CR.key = await crypto.subtle.importKey('raw', kraw, 'AES-GCM', false, ['encrypt', 'decrypt']);
      const th = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('tavolata-posto:' + C.id + ':' + C.seg)));
      CR.topic = 'privato/' + [...th.slice(0, 12)].map(b => b.toString(16).padStart(2, '0')).join('');
      sub(CR.topic + '/#');
      return true;
    })().catch(() => false);
    return CR.pronto;
  }
  async function cifra(obj) {
    let u8 = new TextEncoder().encode(JSON.stringify(obj)); let z = false;
    if (typeof CompressionStream !== 'undefined') { try { u8 = await streamBytes(u8, CompressionStream, 'gzip'); z = true; } catch (e) { } }
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, CR.key, u8));
    const all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12);
    return { v: 1, z, d: b64(all) };
  }
  async function decifra(m) {
    const all = unb64(m.d); let u8 = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12) }, CR.key, all.slice(12)));
    if (m.z) u8 = await streamBytes(u8, DecompressionStream, 'gzip');
    return JSON.parse(new TextDecoder().decode(u8));
  }
  async function pubPrivato(nome, obj) {
    if (!(await preparaCifra()) || !Net.ok) return false;
    pub(CR.topic + '/' + nome, await cifra(obj)); return true;
  }
  async function riceviPrivato(nome, m) {
    if (!m || !m.d || !(await preparaCifra())) return;
    let d; try { d = await decifra(m); } catch (e) { return; }
    if (nome === 'conto') {
      C.nomi = uniq([...C.nomi, ...(Array.isArray(d.nomi) ? d.nomi.map(pulisciNome) : [])]); salvaConto();
      if ((+d.t || 0) > A.t) {
        A = { t: +d.t, lista: (d.lista || []).filter(a => a && /^u-[A-Z0-9]{8}$/.test(a.id)).map(a => ({ id: a.id, nome: pulisciNome(a.nome), da: +a.da || 0 })), uscite: (d.uscite || []).filter(u => u && /^u-[A-Z0-9]{8}$/.test(u.id)), bloc: Array.isArray(d.bloc) ? pulisciBloc(d.bloc) : A.bloc };
        jset(K.amici, A); A.lista.forEach(a => { sub('presenza/' + a.id); chiediProfilo(a.id); });
        emit('amici'); render();
      } else if ((+d.t || 0) < A.t) syncConto();
    } else if (nome.startsWith('stats/')) {
      uniscStats(nome.slice(6), d);
    }
  }
  function syncConto() { if (!Net.ok) return; pubPrivato('conto', { t: A.t, lista: A.lista, uscite: A.uscite, bloc: A.bloc, nomi: C.nomi }); }

  let SY = jget(K.sync) || {};
  const salvaSY = () => jset(K.sync, SY);
  function controllaStats(forza) {
    if (!Net.ok) return;
    GIOCHI.forEach(g => {
      let rs = jget(g.stats); if (!Array.isArray(rs)) rs = [];
      const keys = rs.map(r => r && r.k).filter(Boolean);
      const s = SY[g.stats] || (SY[g.stats] = { last: [], tomb: [], inviato: '' });
      const set = new Set(keys);
      const tolte = (s.last || []).filter(k => !set.has(k));
      if (tolte.length) s.tomb = uniq([...(s.tomb || []), ...tolte]).slice(-600);
      s.last = keys;
      const h = hashStr(keys.join('|') + '#' + (s.tomb || []).length);
      if ((forza && keys.length) || h !== s.inviato) {
        if (!keys.length && !(s.tomb || []).length) { s.inviato = h; return; }
        s.inviato = h;
        pubPrivato('stats/' + g.stats, { t: Date.now(), recs: rs, tomb: s.tomb || [] });
      }
    });
    salvaSY();
  }
  let statsEmitT = null;
  function uniscStats(key, d) {
    const g = GIOCHI.find(x => x.stats === key); if (!g || !d || !Array.isArray(d.recs)) return;
    const s = SY[key] || (SY[key] = { last: [], tomb: [], inviato: '' });
    const tomb = new Set([...(s.tomb || []), ...(Array.isArray(d.tomb) ? d.tomb : [])]);
    let rs = jget(key); if (!Array.isArray(rs)) rs = [];
    const map = new Map();
    rs.forEach(r => { if (r && r.k && !tomb.has(r.k)) map.set(r.k, r); });
    const prima = rs.length;
    d.recs.forEach(r => { if (r && typeof r === 'object' && typeof r.k === 'string' && !tomb.has(r.k) && !map.has(r.k)) map.set(r.k, r); });
    const tutti = [...map.values()].sort((a, b) => (a.t || 0) - (b.t || 0)), pl = tutti.filter(r => r.plat);
    const out = pl.concat(tutti.filter(r => !r.plat).slice(-((g.max || 200) - pl.length))).sort((a, b) => (a.t || 0) - (b.t || 0));
    s.tomb = [...tomb].slice(-600);
    const keys = out.map(r => r.k);
    const remKeys = new Set(d.recs.map(r => r && r.k));
    const cambiato = out.length !== prima || keys.some((k, i) => !rs[i] || rs[i].k !== k);
    if (cambiato) lss(key, JSON.stringify(out));
    s.last = keys;
    if (keys.length === remKeys.size && keys.every(k => remKeys.has(k))) s.inviato = hashStr(keys.join('|') + '#' + s.tomb.length);
    salvaSY();
    if (cambiato) { clearTimeout(statsEmitT); statsEmitT = setTimeout(() => { emit('stats'); render(); }, 300); }
  }

  /* dopo un cambio di account: gli amici del vecchio account passano al nuovo */
  function avvisaCambioId(vecchioId, amici) {
    amici.forEach(a => { if (a && /^u-[A-Z0-9]{8}$/.test(a.id) && a.id !== C.id) pub('posta/' + a.id + '/nuovoid/' + vecchioId, { nuovo: C.id, nome: C.nome, t: Date.now() }); });
  }
  /* ---- collegare un altro dispositivo ---- */
  function linkDispositivo() { return BASE + 'profilo/' + QS + '#collega=' + C.id.slice(2) + '.' + C.seg; }
  function collegaDa(testo) {
    const m = String(testo || '').match(/([A-Z0-9]{8})\.([a-z0-9]{16,40})/);
    if (!m) return { ok: false, msg: 'Il link non è giusto: copialo di nuovo dall\'altro dispositivo.' };
    const id = 'u-' + m[1];
    if (id === C.id) return { ok: true, msg: 'Questo dispositivo è già collegato a questo account.' };
    try { pub('presenza/' + C.id, { on: false, t: Date.now() }); } catch (e) { }
    const vecchiNomi = C.nomi, vecchioId = C.id;
    C = { id, seg: m[2], nome: C.nome, foto: C.foto, emoji: C.emoji, colore: C.colore, t: 0, nomi: uniq([...vecchiNomi]), creato: Date.now() };
    salvaConto();
    A = { t: 0, lista: A.lista.filter(a => a.id !== id), uscite: A.uscite, bloc: A.bloc }; jset(K.amici, A);
    avvisaCambioId(vecchioId, A.lista);
    SY = {}; salvaSY();
    return { ok: true, msg: 'Fatto! Questo dispositivo ora usa lo stesso account.', ricarica: true };
  }

  /* =========================================================
     PARTITE IN CORSO: nella home di ogni gioco, per rientrare
     se ci si è disconnessi o si è chiusa la pagina.
     - Si segna la partita mentre ci sei dentro (in attesa o in corso).
     - Quando finisce (status 'ended') sparisce; prima di mostrarla si
       controlla sul server che esista ancora, non sia finita e ci sia tu.
     - Le statistiche non c'entrano: restano come sono.
     ========================================================= */
  K.corso = 'tavolata-in-corso';
  const CORSO_MAX = 3 * 864e5;                 // dopo 3 giorni una partita si considera abbandonata
  const VER = {};                              // gioco/codice -> { ok, stato, doc, mio, t }
  const RAW = {};                              // argomento MQTT del gioco -> gioco/codice
  const tpDi = g => (GIOCO(g) && GIOCO(g).tp) || ('tavolata-' + g + '/v1/');
  function corsoTutte() { const o = jget(K.corso); return o && typeof o === 'object' ? o : {}; }
  function corsoLista(g) { const now = Date.now(); return (corsoTutte()[g] || []).filter(e => e && /^[A-Z0-9]{4,8}$/.test(e.code) && now - (e.t || 0) < CORSO_MAX); }
  function corsoSalva(g, L) { const o = corsoTutte(); if (L.length) o[g] = L; else delete o[g]; jset(K.corso, o); }
  function corsoServe(g, code, stato) { const e = corsoLista(g).find(x => x.code === code); return !e || e.stato !== stato || Date.now() - e.t > 60000; }
  function segnaCorso(g, code, stato) {
    const L = corsoLista(g).filter(x => x.code !== code);
    corsoSalva(g, [{ code, t: Date.now(), stato }, ...L].slice(0, 6));
    const v = VER[g + '/' + code]; VER[g + '/' + code] = Object.assign(v || {}, { ok: true, stato, t: Date.now() });
  }
  function togliCorso(g, code) {
    const L = corsoLista(g); delete VER[g + '/' + code];
    if (!L.some(x => x.code === code)) return;
    corsoSalva(g, L.filter(x => x.code !== code)); render();
  }
  /* controllo sul server: documento della partita + posti */
  function verificaCorso(g) {
    if (!Net.ok || !Net.c) return;
    corsoLista(g).forEach(e => {
      const k = g + '/' + e.code; const v = VER[k];
      if (v && (v.verifica || Date.now() - v.t < 60000)) return;
      const base = tpDi(g) + 'games/' + e.code;
      VER[k] = { ok: v ? v.ok : null, verifica: true, stato: v && v.stato, host: v && v.host, doc: undefined, mio: false, t: Date.now() };
      RAW[base] = k;
      try { Net.c.subscribe([base, base + '/seats/+'], { qos: 0 }); } catch (err) { }
      setTimeout(() => valutaCorso(g, e.code, base), 3500);
    });
  }
  function corsoArrivo(topic, payload) {
    let base = null;
    if (RAW[topic]) base = topic;
    else { const i = topic.indexOf('/seats/'); if (i > 0 && RAW[topic.slice(0, i)]) base = topic.slice(0, i); }
    if (!base) return;
    const v = VER[RAW[base]]; if (!v || !v.verifica) return;
    let d = null; if (payload && payload.length) { try { d = JSON.parse(payload.toString()); } catch (e) { return; } }
    if (base === topic) v.doc = d;
    else if (d && topic.endsWith('/seats/' + C.id)) v.mio = true;
  }
  function valutaCorso(g, code, base) {
    try { Net.c && Net.c.unsubscribe([base, base + '/seats/+']); } catch (e) { }
    delete RAW[base];
    const k = g + '/' + code; const v = VER[k]; if (!v || !v.verifica) return;
    v.verifica = false;
    if (!Net.ok) { v.ok = null; v.t = 0; return; }          // senza connessione non si decide niente
    const d = v.doc;
    let ok;
    if (!d || typeof d !== 'object') ok = false;           // partita sparita dal server
    else if (d.status === 'ended') ok = false;             // finita
    else if (cacciatoDa(d, C.id)) ok = false;              // chi l'ha creata ti ha tolto dalla partita
    else if (d.status === 'lobby') ok = v.mio || d.host === C.id;
    else ok = JSON.stringify(d).includes(C.id);           // in corso: ci sei ancora tra i giocatori?
    v.ok = ok; v.stato = d && d.status; v.host = d && (d.hostName || ''); v.doc = undefined; v.t = Date.now();
    if (!ok) togliCorso(g, code); else render();
  }
  function corsoHTML(g) {
    const L = corsoLista(g).filter(e => VER[g + '/' + e.code] && VER[g + '/' + e.code].ok === true);
    if (!L.length) return '';
    return `<h3>🔄 Le tue partite in corso</h3>
      <div class="tv-small tv-mut" style="margin-bottom:8px">Ti sei disconnesso o hai chiuso la pagina? Rientra da qui. Quando la partita finisce, sparisce da sola.</div>
      <div class="tv-list">${L.map(e => { const v = VER[g + '/' + e.code]; return `<div class="tv-item"><div class="tv-tx"><b>Partita ${esc(e.code)}${v.host ? ' di ' + esc(v.host) : ''}</b><small>${v.stato === 'lobby' ? 'In attesa di iniziare' : '🎮 In corso'} · ${esc(quando(e.t))}</small></div><button class="tv-btn tv-sm tv-pri" data-tv="unisciti" data-g="${esc(g)}" data-c="${esc(e.code)}">Rientra</button></div>`; }).join('')}</div>`;
  }

  /* =========================================================
     ACCESSO CON GOOGLE (Firebase) — copia dell'account nel cloud
     - Facoltativo: chi non accede continua come prima (account sul dispositivo).
     - Su Firestore, nel documento utenti/<uid Google>: id e chiave dell'account
       Tavolata, profilo, nomi usati, amici. Nella sottocartella stats/ una copia
       delle statistiche di ogni gioco. Le regole di Firestore permettono a
       ciascuno di leggere e scrivere solo i propri documenti.
     - Accedendo su un altro dispositivo (o su un altro indirizzo del sito)
       si ritrova lo stesso account; le statistiche di quel dispositivo si sommano.
     ========================================================= */
  const FIREBASE = {       // progetto Firebase "Tavolata" (questi dati non sono segreti: proteggono le regole di Firestore)
    apiKey: 'AIzaSyApcqPk0l86K8pNnSZ3EZlZpWmwwZMXVSY',
    authDomain: 'tavolata-b9f07.firebaseapp.com',
    projectId: 'tavolata-b9f07',
    storageBucket: 'tavolata-b9f07.firebasestorage.app',
    messagingSenderId: '191403562558',
    appId: '1:191403562558:web:ed4d00cc2fef7e370ba36f'
  };
  const FB_VER = '13.3.0';
  const FB_URL = 'https://www.gstatic.com/firebasejs/' + FB_VER + '/';
  K.google = 'tavolata-google';
  const GG = { m: null, auth: null, db: null, user: null, pronto: null, stato: FIREBASE ? 'fuori' : 'assente', msg: '', ultimo: 0, occupato: false, blocco: false, popup: false, hash: {}, presto: null,
    /* allineato: in questa pagina abbiamo già letto da Google l'account salvato (finché non succede, NON si scrive niente:
       prima, se la lettura falliva o era lenta, il salvataggio automatico copriva l'account su Google con quello nuovo
       del dispositivo, e chi accedeva da un altro dispositivo ripartiva da capo).
       cloudId: id dell'account che c'è su Google (null = ancora niente). */
    allineato: false, cloudId: undefined, tentativi: 0, riprova: null };
  const ggInfo = () => jget(K.google);
  function ggCambio() { emit('google', ggStato()); render(); }
  function ggStato() {
    const i = ggInfo() || {};
    return { disponibile: !!FIREBASE, stato: GG.stato, email: GG.user ? GG.user.email : i.email || '', nome: GG.user ? GG.user.displayName : i.nome || '', ultimo: GG.ultimo || i.ultimo || 0, msg: GG.msg };
  }
  function ggErrore(e) {
    const c = (e && e.code) || '';
    if (/popup-closed-by-user|cancelled-popup-request|user-cancelled/.test(c)) return '';
    if (/popup-blocked/.test(c)) return 'Il browser ha bloccato la finestra di Google: permetti i popup per questo sito e riprova.';
    if (/unauthorized-domain/.test(c)) return 'Questo indirizzo del sito non è ancora autorizzato in Firebase (Authentication → Impostazioni → Domini autorizzati).';
    if (/network-request-failed|unavailable/.test(c)) return 'Problema di connessione: riprova tra poco.';
    if (/operation-not-supported|web-storage-unsupported|disallowed/.test(c)) return 'Questo browser non permette l\'accesso con Google: apri il sito in Chrome, Safari o Firefox (non dentro WhatsApp o Instagram).';
    if (/permission-denied/.test(c)) return 'Firebase ha rifiutato il salvataggio: controlla le regole di Firestore.';
    if (/operation-not-allowed|configuration-not-found/.test(c)) return 'L\'accesso con Google non è attivo in Firebase (Authentication → Metodo di accesso → Google).';
    return 'Qualcosa non ha funzionato con Google' + (c ? ' (' + c + ')' : '') + '. Riprova.';
  }
  /* carica Firebase solo quando serve (chi non usa Google non scarica nulla) */
  function ggCarica() {
    if (!FIREBASE) return Promise.resolve(false);
    if (GG.pronto) return GG.pronto;
    GG.pronto = Promise.all([import(FB_URL + 'firebase-app.js'), import(FB_URL + 'firebase-auth.js'), import(FB_URL + 'firebase-firestore.js')])
      .then(([app, au, fs]) => {
        const a = app.initializeApp(FIREBASE, 'tavolata');
        GG.m = { au, fs }; GG.auth = au.getAuth(a); GG.db = fs.getFirestore(a);
        au.onAuthStateChanged(GG.auth, u => { ggUtente(u); });
        return true;
      })
      .catch(e => { console.warn('tavolata google', e); GG.pronto = null; GG.msg = 'Non riesco a caricare l\'accesso con Google: controlla la connessione.'; ggCambio(); return false; });
    return GG.pronto;
  }
  async function ggAccedi() {
    if (!FIREBASE || GG.occupato) return;
    GG.msg = '';
    if (!GG.m) { GG.stato = 'carico'; ggCambio(); const ok = await ggCarica(); if (!ok) { GG.stato = 'fuori'; return ggCambio(); } }
    const { au } = GG.m;
    try {
      const prov = new au.GoogleAuthProvider(); prov.setCustomParameters({ prompt: 'select_account' });
      GG.stato = 'carico'; GG.popup = true; ggCambio();
      await au.signInWithPopup(GG.auth, prov);   // poi pensa a tutto onAuthStateChanged
      GG.popup = false;
    } catch (e) { GG.popup = false; GG.stato = GG.user ? 'dentro' : 'fuori'; GG.msg = ggErrore(e); ggCambio(); }
  }
  async function ggEsci() {
    try { await ggInvia(); } catch (e) { }
    try { if (GG.m) await GG.m.au.signOut(GG.auth); } catch (e) { }
    jset(K.google, null); GG.user = null; GG.stato = FIREBASE ? 'fuori' : 'assente'; GG.hash = {}; GG.ultimo = 0; ggCambio();
    avviso('Sei uscito da Google. Su questo dispositivo continui a giocare con lo stesso account.');
  }
  async function ggElimina() {
    if (!GG.user) return;
    const { fs } = GG.m; const uid = GG.user.uid;
    try {
      const qs = await fs.getDocs(fs.collection(GG.db, 'utenti', uid, 'stats'));
      await Promise.all(qs.docs.map(d => fs.deleteDoc(d.ref)));
      await fs.deleteDoc(fs.doc(GG.db, 'utenti', uid));
    } catch (e) { GG.msg = ggErrore(e); ggCambio(); return; }
    try { await GG.m.au.signOut(GG.auth); } catch (e) { }
    jset(K.google, null); GG.user = null; GG.stato = 'fuori'; GG.hash = {}; GG.ultimo = 0; ggCambio();
    avviso('🗑️ Dati cancellati da Google. Su questo dispositivo l\'account resta.');
  }
  async function ggUtente(u) {
    GG.allineato = false; GG.cloudId = undefined; clearTimeout(GG.riprova); GG.tentativi = 0;
    if (!u) {
      GG.user = null;
      if (ggInfo()) jset(K.google, null);
      if (!GG.popup) { GG.stato = 'fuori'; ggCambio(); }
      return;
    }
    GG.user = u; GG.stato = 'dentro';
    const i = ggInfo() || {};
    const nuovo = i.uid !== u.uid;
    if (nuovo) GG.hash = {}; else GG.hash = i.hash || {};
    jset(K.google, { uid: u.uid, email: u.email || '', nome: u.displayName || '', ultimo: nuovo ? 0 : i.ultimo || 0, hash: GG.hash });
    ggCambio();
    await ggAllinea(nuovo);
  }
  /* il contenuto del documento principale */
  function ggDati() {
    return { v: 1, id: C.id, seg: C.seg, creato: C.creato || 0, nomi: C.nomi, profilo: { nome: C.nome, foto: C.foto, emoji: C.emoji, colore: C.colore, t: C.t }, amici: { t: A.t, lista: A.lista, uscite: A.uscite, bloc: A.bloc } };
  }
  function ggUnisci(x) {
    let cambio = false;
    const p = pulisciProfilo(x.profilo);
    if (p && p.t > C.t) {
      if (p.nome) C.nome = p.nome;
      C.foto = p.foto; C.emoji = p.emoji; C.colore = p.colore; C.t = p.t; cambio = true;
      GIOCHI.forEach(g => { if (C.nome) lss(g.nomeK, C.nome); });
      pubProfilo(); emit('profilo', profiloDi(C.id)); aggiornaDom(C.id);
      G && G.impostaNome && C.nome && G.impostaNome(C.nome);
    }
    const nomi = uniq([...C.nomi, ...(Array.isArray(x.nomi) ? x.nomi.map(pulisciNome) : [])]);
    if (nomi.length !== C.nomi.length) { C.nomi = nomi; cambio = true; }
    if (cambio) salvaConto();
    const am = x.amici || {};
    if ((+am.t || 0) > A.t) {
      A = { t: +am.t, lista: (am.lista || []).filter(a => a && /^u-[A-Z0-9]{8}$/.test(a.id)).map(a => ({ id: a.id, nome: pulisciNome(a.nome), da: +a.da || 0 })), uscite: (am.uscite || []).filter(u => u && /^u-[A-Z0-9]{8}$/.test(u.id)), bloc: Array.isArray(am.bloc) ? pulisciBloc(am.bloc) : A.bloc };
      jset(K.amici, A); A.lista.forEach(a => { sub('presenza/' + a.id); chiediProfilo(a.id); });
      emit('amici');
    }
  }
  async function ggScaricaStats() {
    const { fs } = GG.m;
    const qs = await fs.getDocs(fs.collection(GG.db, 'utenti', GG.user.uid, 'stats'));
    qs.forEach(d => { let x = null; try { x = JSON.parse(d.data().dati); } catch (e) { } if (x && Array.isArray(x.recs)) uniscStats(d.id, { recs: x.recs, tomb: x.tomb || [] }); });
  }
  /* manda solo quello che è cambiato dall'ultima volta */
  async function ggInvia() {
    if (!GG.user || !GG.m || GG.blocco || !GG.allineato) return;
    if (GG.cloudId && GG.cloudId !== C.id) return;      // mai coprire su Google un account diverso da quello letto
    const { fs } = GG.m; const uid = GG.user.uid; const lavori = [];
    const dati = JSON.stringify(ggDati()); const h0 = hashStr(dati);
    if (GG.hash.main !== h0) { const mio = C.id; lavori.push(fs.setDoc(fs.doc(GG.db, 'utenti', uid), { v: 1, id: mio, t: Date.now(), dati }).then(() => { GG.hash.main = h0; GG.cloudId = mio; })); }
    GIOCHI.forEach(g => {
      let rs = jget(g.stats); if (!Array.isArray(rs)) rs = [];
      const tomb = (SY[g.stats] && SY[g.stats].tomb) || [];
      if (!rs.length && !tomb.length && !GG.hash[g.stats]) return;
      let s = JSON.stringify({ recs: rs, tomb });
      while (s.length > 900000 && rs.length > 10) { rs = rs.slice(Math.ceil(rs.length / 4)); s = JSON.stringify({ recs: rs, tomb }); }
      const h = hashStr(s);
      if (GG.hash[g.stats] !== h) lavori.push(fs.setDoc(fs.doc(GG.db, 'utenti', uid, 'stats', g.stats), { t: Date.now(), dati: s }).then(() => { GG.hash[g.stats] = h; }));
    });
    if (!lavori.length) return;
    await Promise.all(lavori);
    GG.ultimo = Date.now();
    const i = ggInfo(); if (i && i.uid === uid) jset(K.google, Object.assign(i, { ultimo: GG.ultimo, hash: GG.hash }));
  }
  /* all'accesso (e a ogni apertura di pagina): unisce cloud e dispositivo */
  async function ggAllinea(primaVolta) {
    if (!GG.user || GG.occupato) return;
    GG.occupato = true; clearTimeout(GG.riprova);
    const { fs } = GG.m; const uid = GG.user.uid;
    try {
      const snap = await fs.getDoc(fs.doc(GG.db, 'utenti', uid));
      if (!GG.user || GG.user.uid !== uid) { GG.occupato = false; return; }
      if (!snap.exists()) {
        GG.hash = {}; GG.cloudId = null; GG.allineato = true;
        await ggInvia();
        if (primaVolta) avviso('☁️ Fatto! Il tuo account ora è salvato con Google: su un altro dispositivo ti basta accedere.');
      } else {
        let x = null; try { x = JSON.parse(snap.data().dati); } catch (e) { }
        if (x && /^u-[A-Z0-9]{8}$/.test(x.id) && x.seg && x.id !== C.id) { GG.cloudId = x.id; GG.occupato = false; GG.blocco = true; ggCambio(); return ggAdotta(x); }
        GG.cloudId = x && x.id ? x.id : null; GG.allineato = true;
        if (x) ggUnisci(x);
        await ggScaricaStats();
        await ggInvia();
        if (primaVolta) avviso('☁️ Bentornato! Account recuperato da Google.');
      }
      GG.tentativi = 0;
      GG.ultimo = GG.ultimo || Date.now(); GG.msg = '';
      const i = ggInfo(); if (i && i.uid === uid) jset(K.google, Object.assign(i, { ultimo: GG.ultimo, hash: GG.hash }));
    } catch (e) {
      console.warn('tavolata google', e);
      if (!GG.allineato) {
        // lettura non riuscita (rete lenta, telefono appena tornato…): si riprova da soli, senza scrivere nulla
        GG.msg = 'Non riesco ancora a leggere il tuo account da Google: riprovo da solo…';
        const attesa = Math.min(60000, 4000 * Math.pow(2, GG.tentativi++));
        GG.riprova = setTimeout(() => ggAllinea(primaVolta), attesa);
      } else GG.msg = ggErrore(e);
    }
    GG.occupato = false; ggCambio(); render();
  }
  /* su Google c'è un account diverso da quello del dispositivo: si uniscono in uno solo.
     Si tiene l'account con più amici (così cambiano id meno persone); a parità quello di Google.
     Amici, nomi e statistiche di tutti e due restano; gli amici dell'account lasciato vengono avvisati. */
  function ggAdotta(x) {
    const p = pulisciProfilo(x.profilo) || {};
    const am = x.amici || {};
    const listaSu = (am.lista || []).filter(a => a && /^u-[A-Z0-9]{8}$/.test(a.id));
    const usciteSu = (am.uscite || []).filter(u => u && /^u-[A-Z0-9]{8}$/.test(u.id));
    const fine = async (msg, ricarica) => {
      SY = {}; salvaSY();
      GG.occupato = true; GG.blocco = false; GG.allineato = true;
      try { await ggScaricaStats(); GG.hash = {}; await ggInvia(); } catch (e) { console.warn('tavolata google', e); }
      GG.occupato = false;
      avviso(msg);
      if (ricarica) setTimeout(() => location.reload(), 1800); else { ggCambio(); render(); }
    };
    /* si usa l'account di Google su questo dispositivo */
    const usaGoogle = async () => {
      try { pub('presenza/' + C.id, { on: false, t: Date.now() }); } catch (e) { }
      const vecchiNomi = C.nomi, vecchioId = C.id, vecchiAmici = A.lista.slice(), vecchieUscite = A.uscite.slice();
      C = { id: x.id, seg: x.seg, nome: p.nome || C.nome, foto: p.foto || '', emoji: p.emoji || '', colore: p.colore || C.colore, t: p.t || 1, nomi: uniq([...(x.nomi || []).map(pulisciNome), ...vecchiNomi]), creato: +x.creato || Date.now() };
      salvaConto();
      GIOCHI.forEach(g => { if (C.nome) lss(g.nomeK, C.nome); });
      const lista = listaSu.filter(a => a.id !== vecchioId);
      vecchiAmici.forEach(a => { if (a && a.id !== C.id && !lista.some(b => b.id === a.id)) lista.push(a); });
      const uscite = usciteSu.slice();
      vecchieUscite.forEach(u => { if (u && u.id !== C.id && !uscite.some(b => b.id === u.id) && !lista.some(b => b.id === u.id)) uscite.push(u); });
      A = { t: Date.now(), lista, uscite, bloc: unisciBloc(A.bloc, (x.amici || {}).bloc) };
      jset(K.amici, A);
      avvisaCambioId(vecchioId, vecchiAmici);
      GG.cloudId = C.id;
      await fine('☁️ Account recuperato da Google: ricarico la pagina…', true);
    };
    /* si tiene l'account di questo dispositivo e ci si aggiunge quello che c'era su Google */
    const tieniQuesto = async () => {
      const vecchioId = x.id;
      if (p.t && p.t > C.t) { if (p.nome) C.nome = p.nome; C.foto = p.foto; C.emoji = p.emoji; C.colore = p.colore; C.t = p.t; }
      C.nomi = uniq([...C.nomi, ...(x.nomi || []).map(pulisciNome)]);
      salvaConto(); pubProfilo(); emit('profilo', profiloDi(C.id)); aggiornaDom(C.id);
      GIOCHI.forEach(g => { if (C.nome) lss(g.nomeK, C.nome); });
      const lista = A.lista.slice();
      listaSu.forEach(a => { if (a.id !== C.id && !lista.some(b => b.id === a.id)) lista.push({ id: a.id, nome: pulisciNome(a.nome), da: +a.da || 0 }); });
      const uscite = A.uscite.slice();
      usciteSu.forEach(u => { if (u.id !== C.id && !uscite.some(b => b.id === u.id) && !lista.some(b => b.id === u.id)) uscite.push(u); });
      A = { t: Date.now(), lista, uscite, bloc: unisciBloc(A.bloc, (x.amici || {}).bloc) };
      jset(K.amici, A); A.lista.forEach(a => { sub('presenza/' + a.id); chiediProfilo(a.id); }); emit('amici');
      avvisaCambioId(vecchioId, listaSu);
      try { pub('presenza/' + vecchioId, { on: false, t: Date.now() }); } catch (e) { }
      GG.cloudId = C.id;           // da ora su Google c'è l'account unito
      await fine('☁️ Account uniti e salvati con Google: amici e statistiche sono tutti qui.', false);
    };
    const tengoQui = A.lista.length > listaSu.length;
    if (!A.lista.length && C.t <= 1) return usaGoogle();       // dispositivo nuovo: si prende quello di Google senza chiedere
    const qui = C.nome || 'senza nome', su = p.nome || 'senza nome';
    const n = k => k + (k === 1 ? ' amico' : ' amici');
    conferma('Unire i due account?',
      `Su Google è salvato l'account "${su}" (${n(listaSu.length)}), su questo dispositivo c'è "${qui}" (${n(A.lista.length)}). Se sono tutti e due tuoi li unisco in uno solo: amici e statistiche restano tutti, e i tuoi amici vengono avvisati da soli. Se questo dispositivo è di un'altra persona, premi Annulla.`,
      'Unisci', tengoQui ? tieniQuesto : usaGoogle,
      async () => { try { await GG.m.au.signOut(GG.auth); } catch (e) { } jset(K.google, null); GG.user = null; GG.blocco = false; GG.allineato = false; GG.stato = 'fuori'; ggCambio(); });
  }
  function ggPresto() { if (!GG.user) return; clearTimeout(GG.presto); GG.presto = setTimeout(() => { ggInvia().catch(e => { GG.msg = ggErrore(e); ggCambio(); }); }, 2500); }
  setInterval(() => { if (GG.user && !GG.occupato) ggInvia().catch(() => { }); }, 30000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && GG.user && !GG.occupato) ggInvia().catch(() => { });
    if (!document.hidden && GG.user && !GG.allineato && !GG.blocco && !GG.occupato) ggAllinea(false);
  });
  addEventListener('online', () => { if (GG.user && !GG.allineato && !GG.blocco && !GG.occupato) ggAllinea(false); });
  function ggHTML(compatto) {
    if (!FIREBASE) return '';
    const s = ggStato();
    const gIco = '<svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true" style="flex:none"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.3-.4-3.5z"/></svg>';
    const err = s.msg ? `<div class="tv-small" style="color:#ff8787;margin-top:6px">${esc(s.msg)}</div>` : '';
    if (s.stato === 'carico') return `<div class="tv-small tv-mut">☁️ Mi collego a Google…</div>${err}`;
    if (s.stato === 'dentro') {
      if (compatto) return `<div class="tv-small tv-on">☁️ Salvato con Google${s.email ? ' · ' + esc(s.email) : ''}</div>${err}`;
      return `<div class="tv-row" style="gap:8px">${gIco}<b>${esc(s.email || s.nome || 'Account Google')}</b></div>
        <div class="tv-small tv-mut" style="margin-top:4px">${GG.occupato ? 'Sto sincronizzando…' : s.ultimo ? 'Ultimo salvataggio ' + esc(quando(s.ultimo)) : 'Salvataggio in corso…'}</div>${err}
        <div class="tv-row" style="margin-top:10px"><button class="tv-btn tv-sm" data-tv="g-salva">Salva adesso</button><button class="tv-btn tv-sm tv-gh" data-tv="g-esci">Esci da Google</button><button class="tv-btn tv-sm tv-gh" data-tv="g-elimina">Cancella i dati da Google</button></div>`;
    }
    return `<button class="tv-btn ${compatto ? 'tv-sm' : 'tv-pri'}" data-tv="g-accedi" style="gap:8px;${compatto ? '' : 'background:#fff;color:#1f1f1f'}">${gIco}Accedi con Google</button>${err}`;
  }

  /* =========================================================
     COLLEGAMENTO CON IL GIOCO APERTO
     ========================================================= */
  let G = null;
  const R = { code: null, uns: [], bussate: [], mia: null, bloccato: null, visInit: null, allowKey: '', pubblicata: null, pubKey: '', pubT: 0, bussato: {}, rawPosti: [], avvisati: {} };
  function statoGioco() { if (!G) return null; try { return G.stato(); } catch (e) { return null; } }
  function collegaGioco(g) {
    G = g;
    setInterval(tick, 1000);
    tick();
    osserva();
  }
  const cacciatoDa = (S, id) => !!(S && Array.isArray(S.ban) && S.ban.includes(id) && (S.host !== id || (Array.isArray(S.banV) && S.banV.includes(id))));
  const ammesso = (S, id) => !cacciatoDa(S, id) && (!S || !S.vis || S.vis === 'pubblica' || S.host === id || (S.allow || []).includes(id));
  function puoEntrare(d) {
    if (d && cacciatoDa(d, C.id)) { R.bloccato = { code: d.code, vis: 'ban' }; setTimeout(render, 0); return false; }
    if (!d || ammesso(d, C.id)) return true;
    R.bloccato = { code: d.code, vis: d.vis };
    if (d.vis === 'richiesta') bussa(d.code);
    setTimeout(render, 0);
    return false;
  }
  function bussa(code) {
    const st = statoGioco(); if (!st || !st.DB || R.bussato[code]) return;
    R.bussato[code] = true;
    st.DB.doc(`games/${code}/bussa/${C.id}`).set({ id: C.id, nome: C.nome || 'Giocatore', t: Date.now() }).catch(() => { R.bussato[code] = false; });
  }
  function posti(raw) {
    R.rawPosti = raw;
    const st = statoGioco(); const S = st && st.S;
    if (!S || S.status !== 'lobby') return raw;
    if (!S.vis || S.vis === 'pubblica') return raw.filter(s => s && !cacciatoDa(S, s.id));
    return raw.filter(s => s && ammesso(S, s.id));
  }
  function apriStanza(code, st) {
    chiudiStanza();
    R.code = code; R.bussate = []; R.mia = null; R.allowKey = '';
    if (!st.DB) return;
    try {
      R.uns.push(st.DB.collection(`games/${code}/bussa`).onSnapshot(s => {
        R.bussate = s.docs.map(d => d.data()).filter(x => x && /^u-[A-Z0-9]{8}$/.test(x.id));
        R.bussate.forEach(b => chiediProfilo(b.id));
        const nuove = R.bussate.filter(b => !b.no && !b.visto);
        // chi crea la stanza fa entrare da solo i suoi amici; per gli altri compare un avviso ben visibile
        const sg = statoGioco();
        if (sg && sg.S && sg.S.host === C.id && sg.S.status === 'lobby') {
          nuove.filter(b => bloccato(b.id)).forEach(b => rifiutaBussata(b.id));
          nuove.filter(b => eAmico(b.id)).forEach(b => accettaBussata(b.id));
          nuove.filter(b => !eAmico(b.id) && !bloccato(b.id) && !R.avvisati[code + '/' + b.id]).forEach(b => {
            R.avvisati[code + '/' + b.id] = true;
            avviso('🚪 ' + (pulisciNome(b.nome) || 'Qualcuno') + ' chiede di entrare: premi Accetta nel riquadro "Chi può entrare".');
          });
        }
        render();
        if (nuove.length) suona();
      }, () => { }));
      R.uns.push(st.DB.doc(`games/${code}/bussa/${C.id}`).onSnapshot(s => { R.mia = s.exists ? s.data() : null; render(); }, () => { }));
    } catch (e) { }
  }
  function chiudiStanza() {
    R.uns.forEach(u => { try { u(); } catch (e) { } }); R.uns = [];
    togliPubblica();
    R.code = null; R.bussate = []; R.mia = null;
  }
  function togliPubblica() { if (R.pubblicata) { pub('stanze/' + G.id + '/' + R.pubblicata, null); delete STANZE[G.id + '/' + R.pubblicata]; R.pubblicata = null; R.pubKey = ''; } }
  function visPreferita() { const v = lsg(K.vis); return ['privata', 'richiesta', 'pubblica'].includes(v) ? v : 'richiesta'; }
  function cambiaVis(v) {
    const st = statoGioco(); if (!st || !st.S || st.S.host !== C.id || !['privata', 'richiesta', 'pubblica'].includes(v)) return;
    lss(K.vis, v);
    const dentro = (R.rawPosti || []).filter(s => ammesso(st.S, s.id)).map(s => s.id);
    G.act(N => { N.vis = v; N.allow = uniq([N.host, ...(N.allow || []), ...dentro]); });
  }
  function accettaBussata(id) {
    const st = statoGioco(); if (!st || !st.S || st.S.host !== C.id) return;
    G.act(N => { N.allow = uniq([...(N.allow || []), id]); });
    try { st.DB.doc(`games/${st.code}/bussa/${id}`).delete(); } catch (e) { }
    R.bussate = R.bussate.filter(b => b.id !== id); render();
  }
  function rifiutaBussata(id) {
    const st = statoGioco(); if (!st || !st.S || st.S.host !== C.id) return;
    const b = R.bussate.find(x => x.id === id);
    try { st.DB.doc(`games/${st.code}/bussa/${id}`).set(Object.assign({}, b || { id }, { no: true, t: Date.now() })); } catch (e) { }
    render();
  }
  function maxGiocatori(st) { try { const m = G.max && G.max(); if (m) return m; } catch (e) { } return (st.S && st.S.settings && +st.S.settings.max) || 0; }

  function tick() {
    const st = statoGioco(); if (!st) return;
    const S = st.S;
    const inStanza = st.view === 'game' && st.code && S;
    if ((inStanza ? st.code : null) !== R.code) { if (inStanza) apriStanza(st.code, st); else chiudiStanza(); }
    if (R.bloccato && (!inStanza || st.code !== R.bloccato.code)) R.bloccato = null;
    if (inStanza && cacciatoDa(S, C.id)) { seiCacciato(st.code); return; }
    { const vk = inStanza && S.voti ? JSON.stringify(S.voti) + (S.ban || []).join() : ''; if (vk !== R.votiKey) { R.votiKey = vk; renderAvvisi(); } }
    if (inStanza && S.host === C.id && S.status === 'lobby') (R.rawPosti || []).forEach(x => { if (x && bloccato(x.id) && !cacciatoDa(S, x.id)) caccia(x.id, true); });
    if (inStanza && S.status === 'lobby') {
      /* chi crea la stanza: scelta iniziale di chi può entrare */
      if (S.host === C.id && !S.vis && R.visInit !== st.code && Date.now() - (S.created || 0) < 120000) {
        R.visInit = st.code;
        const v = visPreferita();
        G.act(N => { if (!N.vis) { N.vis = v; N.allow = uniq([N.host, ...(N.allow || []), ...(R.rawPosti || []).map(s => s.id)]); } });
      }
      /* elenco dei posti ricalcolato quando cambiano gli ammessi */
      const ak = (S.vis || '') + '|' + (S.allow || []).join(',') + '|' + (S.ban || []).join(',');
      if (ak !== R.allowKey) { const prima = R.allowKey; R.allowKey = ak; if (prima) { try { G.impostaPosti(posti(R.rawPosti || [])); G.ridisegna(); } catch (e) { } render(); } }
      /* chi era in attesa ed è stato accettato entra da solo */
      if (R.bloccato && ammesso(S, C.id)) { R.bloccato = null; avviso('✅ Sei dentro!'); try { G.riapri(); } catch (e) { } }
      /* stanza nell'elenco delle partite pubbliche */
      if (S.host === C.id && (S.vis === 'pubblica' || S.vis === 'richiesta')) {
        const n = posti(R.rawPosti || []).length + ((S.extras || []).length);
        const e = { code: st.code, host: C.id, hostNome: C.nome, vis: S.vis, n, max: maxGiocatori(st), t: Date.now() };
        const key = JSON.stringify([e.vis, e.n, e.max, e.hostNome]);
        if (key !== R.pubKey || Date.now() - R.pubT > 15000) { R.pubKey = key; R.pubT = Date.now(); R.pubblicata = st.code; pub('stanze/' + G.id + '/' + st.code, e); STANZE[G.id + '/' + st.code] = Object.assign({ gioco: G.id }, e); }
      } else togliPubblica();
    } else if (R.pubblicata) togliPubblica();
    if (inStanza) {
      if (S.status === 'ended') togliCorso(G.id, st.code);
      else if ((S.status === 'lobby' || S.status === 'playing') && corsoServe(G.id, st.code, S.status) && !cacciatoDa(S, C.id)) {
        if (S.host === C.id || (R.rawPosti || []).some(x => x && x.id === C.id) || (S.status !== 'lobby' && JSON.stringify(S).includes(C.id))) segnaCorso(G.id, st.code, S.status);
      }
      R.eraInGioco = { g: G.id, code: st.code };
    } else if (R.eraInGioco) {
      /* appena tornato alla home: ricontrolla subito quella partita (magari ne sei uscito) */
      const k = R.eraInGioco.g + '/' + R.eraInGioco.code; if (VER[k]) { VER[k].ok = null; VER[k].t = 0; }
      R.eraInGioco = null; render();
    }
    pubPresenza(false);
    if (Date.now() - (tick.s || 0) > 15000) { tick.s = Date.now(); controllaStats(false); pubRiepilogo(false); }
  }

  /* =========================================================
     INTERFACCIA
     ========================================================= */
  const CSS = `
  .tv-btn{font:inherit;font-weight:700;font-size:14px;cursor:pointer;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.07);color:#f4f1ff;padding:8px 13px;border-radius:12px;display:inline-flex;align-items:center;gap:6px;line-height:1.2;text-decoration:none;transition:background .15s,transform .1s}
  .tv-btn:hover{background:rgba(255,255,255,.13)}.tv-btn:active{transform:translateY(1px)}.tv-btn:disabled{opacity:.45;cursor:default}
  .tv-btn.tv-pri{background:#ffcf4a;color:#1d1a2f;border-color:#ffcf4a}.tv-btn.tv-pri:hover{background:#ffd966}
  .tv-btn.tv-ok{background:#3ddc84;color:#0d3320;border-color:#3ddc84}.tv-btn.tv-sm{font-size:13px;padding:6px 10px;border-radius:10px}
  .tv-btn.tv-gh{background:transparent}.tv-badge{min-width:19px;height:19px;padding:0 5px;border-radius:99px;background:#ff6b6b;color:#fff;font-size:12px;font-weight:800;display:inline-grid;place-items:center}
  .tv-av{flex:none;border-radius:50%;display:inline-grid;place-items:center;overflow:visible;color:#1d1a2f;font-weight:800;position:relative;font-family:inherit}
  .tv-av img{width:100%;height:100%;object-fit:cover;display:block;border-radius:50%}
  .tv-med{position:absolute;z-index:1;display:block;line-height:0;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.55))}
  .tv-med svg{width:100%;height:100%;display:block}
  .tv-med-oro svg{animation:tvOro 2.6s ease-in-out infinite}
  @keyframes tvOro{0%,100%{filter:none}50%{filter:brightness(1.25) drop-shadow(0 0 3px #ffcf4a)}}
  .tv-medi{display:inline-block;width:18px;height:21px;vertical-align:-5px;line-height:0}.tv-medi svg{width:100%;height:100%}
  .tv-voci{display:flex;flex-direction:column;gap:4px;margin:0 0 12px}
  .tv-voce{font:inherit;width:100%;display:flex;align-items:center;gap:12px;padding:11px 12px;border-radius:14px;border:1px solid transparent;background:rgba(255,255,255,.045);color:#f4f1ff;text-decoration:none;cursor:pointer;text-align:left;font-weight:700;font-size:15px;line-height:1.25}
  .tv-voce:hover{background:rgba(255,255,255,.09)}
  .tv-voce .tv-vi{width:24px;text-align:center;font-size:18px;flex:none}
  .tv-voce .tv-vt{flex:1;min-width:0}.tv-voce .tv-vt small{display:block;font-weight:600;font-size:12px;color:#a9a3c9}
  .tv-voce .tv-vf{color:#a9a3c9;font-size:18px;flex:none;transition:transform .2s}
  .tv-tend.on > .tv-voce{background:rgba(255,207,74,.1);border-color:rgba(255,207,74,.35)}
  .tv-tend.on > .tv-voce .tv-vf{transform:rotate(180deg)}
  .tv-tend-c{padding:10px 4px 6px 10px;margin:4px 0 6px 18px;border-left:2px solid rgba(255,207,74,.35)}
  .tv-voce select.tv-lingua{flex:none}
  .tv-conto-btn{padding:5px 12px 5px 5px!important;border-radius:99px!important}
  #tv-conto:not(:empty){display:flex;align-items:center;gap:8px}
  .tv-fs{padding:0!important;width:40px;height:40px;justify-content:center;border-radius:99px!important;flex:none}.tv-fs.tv-sm{width:32px;height:32px;border-radius:10px!important}.tv-fs svg{display:block}
  .tv-conto-btn .tv-mn{font-size:17px;line-height:1;opacity:.85;margin-left:2px}
  .tv-dot{position:absolute;right:-1px;bottom:-1px;width:30%;height:30%;min-width:9px;min-height:9px;border-radius:50%;background:#3ddc84;border:2px solid #1d1a2f}
  [data-tv-id] > img.tv-foto{width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block}
  [data-tv-id] > .tv-emo{font-size:1.05em;line-height:1}
  .tv-barra{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:16px;padding:8px 10px;margin:0 0 14px;color:#f4f1ff;text-align:left}
  .tv-barra .tv-chi{display:flex;align-items:center;gap:9px;flex:1;min-width:150px;cursor:pointer;background:none;border:0;color:inherit;font:inherit;text-align:left;padding:0}
  .tv-barra .tv-chi b{font-size:15px}.tv-barra .tv-chi small{display:block;color:#a9a3c9;font-size:12px;font-weight:600}
  .tv-panel{background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.1);border-radius:18px;padding:16px;margin:0 0 14px;color:#f4f1ff;text-align:left}
  .tv-panel h3,.tv-dr h3{margin:0 0 10px;font-size:17px;font-weight:800;display:flex;align-items:center;gap:8px}
  .tv-mut{color:#a9a3c9}.tv-small{font-size:13px}.tv-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.tv-between{justify-content:space-between}
  .tv-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .tv-seg button{font:inherit;cursor:pointer;text-align:left;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:#f4f1ff;border-radius:14px;padding:10px 11px;display:flex;flex-direction:column;gap:2px}
  .tv-seg button b{font-size:14px}.tv-seg button small{color:#a9a3c9;font-size:12px;line-height:1.3}
  .tv-seg button.on{border-color:#ffcf4a;background:rgba(255,207,74,.13);box-shadow:0 0 0 1px #ffcf4a inset}
  .tv-seg button:disabled{cursor:default}.tv-seg button:disabled:not(.on){opacity:.45}
  @media (max-width:560px){.tv-seg{grid-template-columns:1fr}.tv-seg button{flex-direction:row;align-items:baseline;gap:8px}}
  .tv-list{display:flex;flex-direction:column;gap:6px;margin-top:8px}
  .tv-item{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.04);min-width:0}.tv-item>.tv-btn{flex:none}
  .tv-list,.tv-panel{min-width:0;max-width:100%}
  .tv-item .tv-tx{flex:1;min-width:0}.tv-item .tv-tx b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tv-item .tv-tx small{color:#a9a3c9;font-size:12px}
  .tv-on{color:#3ddc84!important}.tv-sep{height:1px;background:rgba(255,255,255,.09);margin:14px 0}
  .tv-note{border-radius:12px;padding:10px 12px;background:rgba(255,207,74,.12);border:1px solid rgba(255,207,74,.35);margin-top:10px;font-size:14px}
  .tv-note.tv-ko{background:rgba(255,107,107,.12);border-color:rgba(255,107,107,.4)}
  .tv-in{font:inherit;font-size:15px;color:#f4f1ff;background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.15);border-radius:12px;padding:9px 12px;min-width:0}
  #tv-avvisi{position:fixed;right:14px;bottom:14px;z-index:9400;display:flex;flex-direction:column;gap:10px;width:min(360px,calc(100vw - 28px));pointer-events:none}
  .tv-card{pointer-events:auto;background:#2b2647;border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:12px;box-shadow:0 14px 34px -10px rgba(0,0,0,.6);color:#f4f1ff;font-family:Nunito,system-ui,sans-serif;animation:tvIn .35s cubic-bezier(.2,.8,.3,1.2)}
  .tv-card .tv-row{flex-wrap:nowrap}.tv-card p{margin:0;font-size:14px;line-height:1.35}.tv-card .tv-acts{display:flex;gap:8px;justify-content:flex-end;margin-top:10px}
  .tv-card.tv-toast{padding:10px 14px;font-weight:700;font-size:14px}
  @keyframes tvIn{from{opacity:0;transform:translateY(16px) scale(.97)}to{opacity:1;transform:none}}
  #tv-velo{position:fixed;inset:0;z-index:9500;background:rgba(10,8,20,.55);backdrop-filter:blur(2px);opacity:0;pointer-events:none;transition:opacity .2s}
  #tv-velo.on{opacity:1;pointer-events:auto}
  .tv-dr{position:fixed;top:0;right:0;bottom:0;z-index:9501;width:min(420px,100vw);background:#211d36;border-left:1px solid rgba(255,255,255,.1);color:#f4f1ff;font-family:Nunito,system-ui,sans-serif;transform:translateX(105%);transition:transform .25s cubic-bezier(.2,.8,.3,1);overflow-y:auto;padding:18px 18px 40px;box-sizing:border-box}
  .tv-dr.on{transform:none}.tv-dr *{box-sizing:border-box}
  .tv-dr .tv-x{position:absolute;top:12px;right:12px}
  .tv-codice{font-family:ui-monospace,Menlo,monospace;font-size:20px;font-weight:800;letter-spacing:2px;color:#ffcf4a}
  .tv-modal{position:fixed;inset:0;z-index:9600;display:grid;place-items:center;background:rgba(10,8,20,.6);padding:16px}
  .tv-modal .tv-panel{background:#2b2647;max-width:420px;width:100%;margin:0}
  .tv-plat .tv-panel{animation:tvPlat .6s cubic-bezier(.2,1.4,.4,1);font-family:Nunito,system-ui,sans-serif;color:#f4f1ff}
  .tv-plat h3{font-family:Nunito,system-ui,sans-serif;font-weight:800}
  .tv-plat-ico{display:inline-grid;place-items:center;width:96px;height:96px;border-radius:50%;background:radial-gradient(circle,#4a4660,#2b2647 70%);box-shadow:0 0 0 3px #8e96a3,0 0 30px rgba(220,226,235,.35)}
  .tv-plat-ico svg{width:64px;height:64px}
  @keyframes tvPlat{from{opacity:0;transform:scale(.7) translateY(20px)}}
  .tv-stanze-vuote{padding:10px 2px}
  @media (prefers-reduced-motion:reduce){.tv-card,.tv-dr{animation:none!important;transition:none!important}}
  
.tv-dona-riga{margin-top:8px;display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap}
.tv-lingua{font:700 13px/1.2 system-ui,-apple-system,'Segoe UI',sans-serif;color:#f4f1ff;background:rgba(255,255,255,.08) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23f4f1ff' stroke-width='1.6'/%3E%3C/svg%3E") no-repeat right 10px center;border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:8px 28px 8px 12px;cursor:pointer;-webkit-appearance:none;appearance:none}
.tv-lingua:hover{border-color:rgba(255,255,255,.35)}
.tv-lingua option{background:#262240;color:#f4f1ff}
.tv-bach-link{display:inline-block;padding:6px 13px;border-radius:999px;border:1px solid rgba(255,255,255,.2);color:inherit !important;text-decoration:none;font:700 12.5px/1.2 system-ui,-apple-system,'Segoe UI',sans-serif}
.tv-bach-link:hover{border-color:rgba(255,255,255,.4)}
.tv-forum-btn{text-decoration:none;display:inline-flex;align-items:center;gap:4px;background:rgba(77,171,247,.16)!important;border-color:rgba(77,171,247,.5)!important;color:#d0ebff!important}
.tv-forum-btn:hover{background:rgba(77,171,247,.28)!important}
.tv-opz-b{min-width:32px;justify-content:center;font-size:16px!important;line-height:1!important;padding:4px 8px!important}
.tv-opz .tv-panel{max-width:400px;max-height:calc(100vh - 32px);overflow-y:auto;color:#f4f1ff;font-family:inherit}
.tv-opz .tv-voci{margin:0 0 12px}
.tv-opz .tv-voce.tv-ko{color:#ffa8a8}
.tv-motivi{display:flex;flex-direction:column;gap:4px}
.tv-motivi .tv-voce{padding:8px 10px}
.tv-motivi input{accent-color:#ffcf4a;margin:0}
.tv-bloc{margin-top:14px}.tv-bloc summary{cursor:pointer;font-weight:800;font-size:14px;color:#a9a3c9;padding:6px 0}
#tv-gioc{position:fixed;left:0;top:42%;z-index:9300;width:34px;height:46px;border:1px solid rgba(255,255,255,.18);border-left:0;border-radius:0 14px 14px 0;background:rgba(29,26,47,.82);color:#fff;font-size:18px;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.35);backdrop-filter:blur(4px);padding:0;opacity:.8;transition:opacity .15s,width .15s}
#tv-gioc:hover{opacity:1;width:40px}
.tv-lingua-sm{padding:6px 26px 6px 10px;font-size:12.5px}
.tv-dona{display:inline-block;padding:7px 14px;border-radius:999px;background:#ffcf4a;color:#1d1a2f !important;font:800 12.5px/1.2 system-ui,-apple-system,'Segoe UI',sans-serif;text-decoration:none;border:0;cursor:pointer;opacity:1}
.tv-dona-sm{display:inline-flex;align-items:center;padding:6px 12px;font-size:13px;box-shadow:0 3px 0 #c99a17;white-space:nowrap}
.tv-dona:hover{filter:brightness(1.06)}
.tv-dona-off{box-shadow:none;background:transparent;color:inherit !important;border:1px dashed currentColor;opacity:.75;font-weight:700}
`;
  function stile() { if (document.getElementById('tv-css')) return; const s = document.createElement('style'); s.id = 'tv-css'; s.textContent = CSS; document.head.appendChild(s); }

  function iniziale(n) { return esc((String(n || '?').trim().charAt(0) || '?').toUpperCase()); }
  function avatarHTML(id, size, punto) {
    const p = profiloDi(id) || { nome: '?', colore: '#9e9cd9' };
    size = size || 36;
    const inner = p.foto ? `<img src="${p.foto}" alt="">` : p.emoji ? `<span style="font-size:${Math.round(size * .55)}px">${esc(p.emoji)}</span>` : `<span style="font-size:${Math.round(size * .45)}px">${iniziale(p.nome)}</span>`;
    return `<span class="tv-av" data-tv-av="${esc(id)}" style="width:${size}px;height:${size}px;background:${okCol(p.colore) ? p.colore : '#9e9cd9'}">${inner}${punto && online(id) ? '<i class="tv-dot"></i>' : ''}${medagliaAv(id, size)}</span>`;
  }
  /* foto/emoji del profilo dentro l'avatar disegnato dal gioco */
  function conFoto(html, p) {
    if (!p || p.bot || typeof html !== 'string' || !/^u-[A-Z0-9]{8}$/.test(p.id || '')) return html;
    const pr = profiloDi(p.id);
    let out = html.replace(/^(\s*<[a-zA-Z]+)/, `$1 data-tv-id="${p.id}"`);
    const inner = innerFoto(pr);
    if (inner) out = out.replace(/^(\s*<[^>]+>)[\s\S]*(<\/[a-zA-Z]+>\s*)$/, `$1${inner}$2`);
    return out;
  }
  const innerFoto = pr => pr && pr.foto ? `<img class="tv-foto" src="${pr.foto}" alt="">` : pr && pr.emoji ? `<span class="tv-emo">${esc(pr.emoji)}</span>` : '';
  function aggiornaDom(id) {
    const pr = profiloDi(id); const inner = innerFoto(pr);
    if (inner) document.querySelectorAll(`[data-tv-id="${id}"]`).forEach(el => { if (el.innerHTML !== inner) el.innerHTML = inner; });
    aggiornaAv(id);
  }
  function aggiornaAv(id) {
    document.querySelectorAll(`[data-tv-av="${id}"]`).forEach(el => { const w = parseInt(el.style.width) || 36; const tmp = document.createElement('div'); tmp.innerHTML = avatarHTML(id, w, !!el.querySelector('.tv-dot')); el.replaceWith(tmp.firstChild); });
  }

  function suona() { try { const a = new (window.AudioContext || window.webkitAudioContext)(); const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(880, a.currentTime); o.frequency.setValueAtTime(1320, a.currentTime + .09); g.gain.setValueAtTime(.0001, a.currentTime); g.gain.exponentialRampToValueAtTime(.12, a.currentTime + .02); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + .3); o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + .32); setTimeout(() => a.close(), 600); } catch (e) { } }
  function vibra() { try { navigator.vibrate && navigator.vibrate([60, 40, 60]); } catch (e) { } }

  /* ---- avvisi in basso a destra ---- */
  const toasts = [];
  function avviso(msg) { toasts.push({ id: rid(6), msg }); renderAvvisi(); const t = toasts[toasts.length - 1]; setTimeout(() => { const i = toasts.indexOf(t); if (i >= 0) toasts.splice(i, 1); renderAvvisi(); }, 3500); }
  function renderAvvisi() {
    let box = document.getElementById('tv-avvisi');
    if (!box) { if (!document.body) return; box = document.createElement('div'); box.id = 'tv-avvisi'; document.body.appendChild(box); }
    const carte = [];
    Object.values(POSTA).forEach(m => {
      const pr = profiloDi(m.da); const nome = esc((pr && pr.nome) || m.nome);
      if (m.tipo === 'invito') {
        if (Date.now() - m.t > INVITO_MS) return;
        const stI = statoGioco();
        if (G && G.id === m.gioco && stI && stI.code === m.code) { invitoUsato(m.da, m.code, m.t, true); setTimeout(() => { if (POSTA['invito/' + m.da] === m) { svuota('invito', m.da); renderAvvisi(); } }, 0); return; }
        const gi = GIOCO(m.gioco);
        carte.push(`<div class="tv-card" data-k="i-${m.da}-${m.code}"><div class="tv-row">${avatarHTML(m.da, 40)}<p><b>${nome}</b> ti invita a giocare a <b>${esc(gi.ico + ' ' + gi.nome)}</b></p></div><div class="tv-acts"><button class="tv-btn tv-sm tv-gh" data-tv="no-inv" data-id="${m.da}">No grazie</button><button class="tv-btn tv-sm tv-pri" data-tv="si-inv" data-id="${m.da}">Entra ▶</button></div></div>`);
      } else if (m.tipo === 'amicizia') {
        carte.push(`<div class="tv-card" data-k="a-${m.da}"><div class="tv-row">${avatarHTML(m.da, 40)}<p><b>${nome}</b> vuole essere tuo amico su Tavolata</p></div><div class="tv-acts"><button class="tv-btn tv-sm tv-gh" data-tv="no-am" data-id="${m.da}">Rifiuta</button><button class="tv-btn tv-sm tv-ok" data-tv="si-am" data-id="${m.da}">Accetta</button></div></div>`);
      }
    });
    const st = statoGioco();
    if (st && st.S && st.S.status === 'lobby' && st.S.host === C.id && !pannelloVisibile()) {
      R.bussate.filter(b => !b.no && !(st.S.allow || []).includes(b.id)).forEach(b => {
        carte.push(`<div class="tv-card" data-k="b-${b.id}"><div class="tv-row">${avatarHTML(b.id, 40)}<p><b>${esc((profiloDi(b.id) || {}).nome || b.nome)}</b> chiede di entrare nella tua stanza</p></div><div class="tv-acts"><button class="tv-btn tv-sm tv-gh" data-tv="no-bus" data-id="${b.id}">Rifiuta</button><button class="tv-btn tv-sm tv-ok" data-tv="si-bus" data-id="${b.id}">Accetta</button></div></div>`);
      });
    }
    if (st && st.S && st.S.status === 'playing' && st.S.voti && st.code && !cacciatoDa(st.S, C.id)) {
      Object.keys(st.S.voti).forEach(chi => {
        const v = votoAperto(st.S, chi); if (!v || chi === C.id) return;
        if ((v.da || []).includes(C.id) || (v.no || []).includes(C.id) || (R.votoVisto || {})[st.code + '/' + chi + '/' + v.t]) return;
        if (!votanti(st.S, chi).includes(C.id)) return;
        carte.push(`<div class="tv-card" data-k="v-${chi}-${v.t}"><div class="tv-row">${avatarHTML(chi, 40)}<p><b translate="no">${esc(nomeDi(chi))}</b><br><span>🗳️ Votazione per toglierlo dalla partita</span><br><span class="tv-small tv-mut">${(v.da || []).length} sì su ${votiServono(st.S, chi)} che servono</span></p></div><div class="tv-acts"><button class="tv-btn tv-sm tv-gh" data-tv="no-voto" data-id="${chi}">No, resta</button><button class="tv-btn tv-sm tv-pri" data-tv="si-voto" data-id="${chi}">Sì, toglilo</button></div></div>`);
      });
    }
    toasts.forEach(t => carte.push(`<div class="tv-card tv-toast" data-k="t-${t.id}">${esc(t.msg)}</div>`));
    // aggiorna senza rifare le carte già presenti (niente animazione ripetuta)
    const voluti = new Map(carte.map(h => { const m = h.match(/data-k="([^"]+)"/); return [m[1], h]; }));
    [...box.children].forEach(el => { if (!voluti.has(el.dataset.k)) el.remove(); });
    voluti.forEach((h, k) => {
      const ex = box.querySelector(`[data-k="${CSS_ESC(k)}"]`);
      if (ex) { if (ex.dataset.h !== hashStr(h)) { const t = document.createElement('div'); t.innerHTML = h; t.firstChild.style.animation = 'none'; t.firstChild.dataset.h = hashStr(h); ex.replaceWith(t.firstChild); } }
      else { const t = document.createElement('div'); t.innerHTML = h; t.firstChild.dataset.h = hashStr(h); box.appendChild(t.firstChild); }
    });
  }
  const CSS_ESC = s => (window.CSS && CSS.escape) ? CSS.escape(s) : s.replace(/[^a-zA-Z0-9_-]/g, '\\$&');

  /* ---- clic su tutti i pulsanti del modulo ---- */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-tv]'); if (!b) return;
    const a = b.dataset.tv, id = b.dataset.id;
    e.preventDefault();
    if (a === 'si-inv') accettaInvito(id);
    else if (a === 'si-voto') votaFuori(id, true);
    else if (a === 'no-voto') votaFuori(id, false);
    else if (a === 'no-inv') rifiutaInvito(id);
    else if (a === 'si-am') { accettaAmicizia(id); avviso('🎉 Ora siete amici!'); }
    else if (a === 'no-am') rifiutaAmicizia(id);
    else if (a === 'si-bus') accettaBussata(id);
    else if (a === 'no-bus') rifiutaBussata(id);
    else if (a === 'vis') cambiaVis(b.dataset.v);
    else if (a === 'invita') invita(id);
    else if (a === 'aggiungi') { const r = chiediAmicizia(id); avviso(r.ok ? '📨 Richiesta di amicizia mandata' : r.msg); render(); }
    else if (a === 'annulla') annullaRichiesta(id);
    else if (a === 'rimuovi') conferma('Togliere questo amico?', 'Non vi vedrete più tra gli amici (potrete sempre tornare amici).', 'Togli', () => rimuoviAmico(id));
    else if (a === 'unisciti') vai(b.dataset.g, b.dataset.c);
    else if (a === 'opz') opzioniPersona(id);
    else if (a === 'sblocca') sblocca(id);
    else if (a === 'riammetti') riammetti(id);
    else if (a === 'entra-pub') vai(b.dataset.g, b.dataset.c);
    else if (a === 'conto') apriPannello();
    else if (a === 'schermo') schermoCambia();
    else if (a === 'amici') apriPannello('amici');
    else if (a === 'tendina') { APERTE[b.dataset.s] = !APERTE[b.dataset.s]; renderPannello(); }
    else if (a === 'chiudi') chiudiPannello();
    else if (a === 'copia') copia(b.dataset.txt, b.dataset.ok || 'Copiato');
    else if (a === 'dona-presto') avviso('☕ Le donazioni arriveranno presto. Grazie del pensiero!');
    else if (a === 'g-accedi') ggAccedi();
    else if (a === 'g-esci') conferma('Uscire da Google?', 'Su questo dispositivo continui a giocare con lo stesso account, ma le modifiche non verranno più salvate su Google finché non accedi di nuovo.', 'Esci da Google', ggEsci);
    else if (a === 'g-elimina') conferma('Cancellare i dati da Google?', 'Cancello la copia del tuo account salvata con Google (nome, amici, statistiche) ed esco. Su questo dispositivo l\'account resta com\'è.', 'Cancella', ggElimina);
    else if (a === 'g-salva') { ggInvia().then(() => { GG.ultimo = Date.now(); avviso('☁️ Salvato'); ggCambio(); }).catch(e => { GG.msg = ggErrore(e); ggCambio(); }); }
    else if (a === 'agg-codice') {
      const inp = document.getElementById('tv-codice-in'); const r = chiediAmicizia(inp ? inp.value : '');
      const out = document.getElementById('tv-codice-esito'); if (out) { out.textContent = r.msg; out.className = 'tv-small ' + (r.ok ? 'tv-on' : 'tv-mut'); }
      if (r.ok && inp) inp.value = '';
      avviso((r.ok ? '📨 ' : '') + r.msg);
    }
  });
  function copia(txt, ok) {
    const fatto = () => avviso('📋 ' + ok);
    try { navigator.clipboard.writeText(txt).then(fatto, () => { prompt('Copia questo testo:', txt); }); } catch (e) { prompt('Copia questo testo:', txt); }
  }
  function conferma(tit, testo, si, fn, no) {
    const m = document.createElement('div'); m.className = 'tv-modal';
    m.innerHTML = `<div class="tv-panel"><h3>${esc(tit)}</h3><p class="tv-mut" style="margin:0 0 14px">${esc(testo)}</p><div class="tv-row" style="justify-content:flex-end"><button class="tv-btn tv-gh" data-x>Annulla</button><button class="tv-btn tv-pri" data-y>${esc(si)}</button></div></div>`;
    document.body.appendChild(m);
    m.querySelector('[data-x]').onclick = () => { m.remove(); no && no(); };
    m.querySelector('[data-y]').onclick = () => { m.remove(); fn(); };
    m.onclick = e => { if (e.target === m) { m.remove(); no && no(); } };
  }


  /* =========================================================
     BLOCCA, SEGNALA, CACCIA (10/12/2026)
     - Bloccare: toglie l'amicizia; da quella persona non arrivano più richieste né inviti,
       le sue partite pubbliche spariscono, e se entra in una tua stanza viene tolta da sola.
       La lista sta nel menu Amici (con "Sblocca") e segue l'account (anche con Google).
     - Segnalare: va al server (tavolata/v1/segnala/<chi segnala>, mai pubblico) e lo staff
       la legge da /mqtt/segnalazioni?chiave=… (vedi server/worker.js).
     - Cacciare (solo chi ha creato la partita): l'id va in S.ban, il posto in lobby si libera,
       chi è cacciato esce da solo e non può più rientrare (né da "Rientra").
     ========================================================= */
  const nomeDi = id => (profiloDi(id) || {}).nome || (A.lista.find(a => a.id === id) || {}).nome || ((R.rawPosti || []).find(s => s && s.id === id) || {}).name || (A.bloc.find(b => b.id === id) || {}).nome || 'Giocatore';
  function blocca(id, silenzioso) {
    if (!/^u-[A-Z0-9]{8}$/.test(id) || id === C.id || bloccato(id)) return;
    if (eAmico(id)) { A.lista = A.lista.filter(a => a.id !== id); pub('posta/' + id + '/rimozione/' + C.id, { t: Date.now() }); unsub('presenza/' + id); }
    if (A.uscite.some(u => u.id === id)) { A.uscite = A.uscite.filter(u => u.id !== id); pub('posta/' + id + '/amicizia/' + C.id, null); }
    ['amicizia', 'invito'].forEach(t => { if (POSTA[t + '/' + id]) svuota(t, id); });
    A.bloc.push({ id, nome: pulisciNome(nomeDi(id)), t: Date.now() });
    salvaAmici(true); salvaProfili();
    const st = statoGioco(); if (st && st.S && st.S.host === C.id && st.S.status === 'lobby' && (R.rawPosti || []).some(x => x && x.id === id)) caccia(id, true);
    if (!silenzioso) avviso('🚫 ' + nomeDi(id) + ' è bloccato');
  }
  function sblocca(id) { if (!bloccato(id)) return; A.bloc = A.bloc.filter(b => b.id !== id); salvaAmici(true); avviso('✅ ' + nomeDi(id) + ' è sbloccato'); }
  function caccia(id, silenzioso) {
    const st = statoGioco(); if (!st || !st.S || st.S.host !== C.id || id === C.id || !st.code) return;
    R.cacciati = R.cacciati || {}; const k = st.code + '/' + id;
    if (R.cacciati[k] && Date.now() - R.cacciati[k] < 5000) return; R.cacciati[k] = Date.now();
    G.act(N => { N.ban = uniq([...(N.ban || []), id]); if (Array.isArray(N.allow)) N.allow = N.allow.filter(x => x !== id); });
    if (st.DB) {
      if (st.S.status === 'lobby') { try { st.DB.doc(`games/${st.code}/seats/${id}`).delete(); } catch (e) { } }
      try { st.DB.doc(`games/${st.code}/bussa/${id}`).delete(); } catch (e) { }
    }
    R.bussate = R.bussate.filter(b => b.id !== id);
    if (!silenzioso) avviso('🚪 ' + nomeDi(id) + ' è stato tolto dalla partita');
    render();
  }
  function riammetti(id) {
    const st = statoGioco(); if (!st || !st.S || st.S.host !== C.id) return;
    G.act(N => { N.ban = (N.ban || []).filter(x => x !== id); if (N.vis && N.vis !== 'pubblica') N.allow = uniq([...(N.allow || []), id]); });
    avviso('✅ ' + nomeDi(id) + ' può di nuovo entrare');
  }
  /* ---- votazione per togliere un giocatore (dal 14/12/2026, richiesta nel forum) ----
     Durante la partita chiunque può proporre di togliere un giocatore (per esempio chi è andato via
     e non torna): se la maggioranza degli altri giocatori veri vota sì, esce subito come se fosse
     stato cacciato e il gioco lo toglie senza aspettare i secondi della disconnessione.
     Nel documento della partita: N.voti = { <chi>: { t, da: [id che hanno votato sì], no: [id] } },
     N.banV = chi è uscito per votazione (vale anche per chi ha creato la partita). */
  const VOTO_MS = 3 * 60000;
  function votanti(S, chi) {
    const ids = new Set((R.rawPosti || []).map(x => x && x.id));
    if (S && S.host) ids.add(S.host);
    return [...ids].filter(id => /^u-[A-Z0-9]{8}$/.test(id || '') && id !== chi && !cacciatoDa(S, id) && (id === C.id || JSON.stringify(S.game || S).includes(id)));
  }
  const votiServono = (S, chi) => Math.floor(votanti(S, chi).length / 2) + 1;
  function votoAperto(S, chi) { const v = S && S.voti && S.voti[chi]; return v && Date.now() - (+v.t || 0) < VOTO_MS && !cacciatoDa(S, chi) ? v : null; }
  function votaFuori(chi, si) {
    const st = statoGioco(); if (!st || !st.S || !st.code || chi === C.id || st.S.status !== 'playing') return;
    let uscito = false;
    G.act(N => {
      N.voti = N.voti || {};
      let v = N.voti[chi];
      if (!v || Date.now() - (+v.t || 0) > VOTO_MS) v = N.voti[chi] = { t: Date.now(), da: [], no: [] };
      v.da = (v.da || []).filter(x => x !== C.id); v.no = (v.no || []).filter(x => x !== C.id);
      (si === false ? v.no : v.da).push(C.id);
      const serve = votiServono(N, chi);
      if (v.da.length >= serve) {
        N.ban = uniq([...(N.ban || []), chi]); N.banV = uniq([...(N.banV || []), chi]);
        if (Array.isArray(N.allow)) N.allow = N.allow.filter(x => x !== chi);
        delete N.voti[chi]; uscito = true;
      } else if (v.no.length > votanti(N, chi).length - serve) delete N.voti[chi];   // la maggioranza non si può più raggiungere
      Object.keys(N.voti).forEach(k => { if (Date.now() - (+N.voti[k].t || 0) > VOTO_MS) delete N.voti[k]; });
    });
    R.votoVisto = R.votoVisto || {}; R.votoVisto[st.code + '/' + chi] = true;
    avviso(uscito ? '🗳️ ' + nomeDi(chi) + ' è stato tolto dalla partita' : si === false ? '🗳️ Hai votato per farlo restare' : '🗳️ Voto registrato');
    render();
  }
  function proponiFuori(chi) {
    const st = statoGioco(); if (!st || !st.S) return;
    const n = nomeDi(chi), serve = votiServono(st.S, chi);
    conferma('Votare per togliere ' + n + '?', serve <= 1 ? n + ' esce subito dalla partita e non può più rientrare: il gioco lo tratta come un giocatore che se n\'è andato.' : 'Gli altri giocatori ricevono la proposta. Se almeno ' + serve + ' giocatori votano sì (tu compreso), ' + n + ' esce subito dalla partita e non può più rientrare.', 'Vota sì', () => votaFuori(chi, true));
  }

  function seiCacciato(code) {
    if (R.fuori === code) return; R.fuori = code;
    togliCorso(G.id, code);
    const vai = () => { location.href = BASE + G.id + '/' + QS; };
    const m = document.createElement('div'); m.className = 'tv-modal'; m.style.zIndex = 9700;
    m.innerHTML = `<div class="tv-panel" style="text-align:center"><div style="font-size:2.2rem">🚪</div><h3 style="margin:6px 0">Sei stato tolto dalla partita</h3><p class="tv-mut" style="margin:0 0 14px">${(() => { const st = statoGioco(); return st && st.S && Array.isArray(st.S.banV) && st.S.banV.includes(C.id); })() ? 'Gli altri giocatori hanno votato per farti uscire' : 'Chi ha creato la partita ti ha fatto uscire'}: non puoi rientrare in questa stanza. Puoi giocare in un'altra partita quando vuoi.</p><button class="tv-btn tv-pri" data-y style="margin:auto">OK</button></div>`;
    document.body.appendChild(m);
    m.querySelector('[data-y]').onclick = vai;
    setTimeout(vai, 6000);
  }
  const MOTIVI = [['offese', '🤬', 'Insulti o comportamento offensivo'], ['nome', '🪪', 'Nome o foto inappropriati'], ['imbroglia', '🃏', 'Imbroglia o rovina le partite'], ['spam', '📢', 'Spam o pubblicità'], ['altro', '❓', 'Altro']];
  function segnala(id) {
    if (!/^u-[A-Z0-9]{8}$/.test(id) || id === C.id) return;
    const nome = nomeDi(id);
    const m = document.createElement('div'); m.className = 'tv-modal tv-opz';
    m.innerHTML = `<div class="tv-panel"><h3 style="margin:0 0 4px">🚩 Segnala <span translate="no">${esc(nome)}</span></h3>
      <p class="tv-small tv-mut" style="margin:0 0 12px">La segnalazione arriva solo allo staff di Tavolata, non a ${esc(nome)}. Cosa è successo?</p>
      <div class="tv-motivi">${MOTIVI.map(([k, i, t], j) => `<label class="tv-voce"><input type="radio" name="tv-mot" value="${k}"${j ? '' : ' checked'}><span class="tv-vi">${i}</span><span class="tv-vt">${t}</span></label>`).join('')}</div>
      <textarea class="tv-in" id="tv-seg-nota" maxlength="500" rows="3" placeholder="Racconta cosa è successo (facoltativo)" style="width:100%;margin-top:10px;resize:vertical"></textarea>
      ${bloccato(id) ? '' : `<label class="tv-row tv-small" style="margin-top:10px;gap:8px;flex-wrap:nowrap;cursor:pointer"><input type="checkbox" id="tv-seg-bl"> <span>🚫 Blocca anche questa persona</span></label>`}
      <div class="tv-row" style="justify-content:flex-end;margin-top:14px"><button class="tv-btn tv-gh" data-x>Annulla</button><button class="tv-btn tv-pri" data-y>Invia segnalazione</button></div></div>`;
    document.body.appendChild(m);
    const chiudi = () => m.remove();
    m.querySelector('[data-x]').onclick = chiudi;
    m.onclick = e => { if (e.target === m) chiudi(); };
    m.querySelector('[data-y]').onclick = () => {
      if (!Net.ok) { avviso('Non sei collegato: riprova tra poco.'); return; }
      const st = statoGioco();
      const motivo = (m.querySelector('input[name="tv-mot"]:checked') || {}).value || 'altro';
      const nota = (m.querySelector('#tv-seg-nota').value || '').replace(/\r/g, '').trim().slice(0, 500);
      pub('segnala/' + C.id, { chi: id, nomeChi: nome, motivo, nota, da: C.id, nomeDa: C.nome || '', gioco: G ? G.id : PAGINA, code: (st && st.code) || '', stato: (st && st.S && st.S.status) || '', lingua: LINGUA, t: Date.now() }, false);
      const bl = m.querySelector('#tv-seg-bl'); if (bl && bl.checked) blocca(id, true);
      chiudi();
      avviso(bl && bl.checked ? '🚩 Segnalazione inviata e persona bloccata. Grazie!' : '🚩 Segnalazione inviata. Grazie: la controlliamo il prima possibile.');
    };
  }
  /* finestrella con le azioni su una persona (amico, giocatore nella stanza, profilo) */
  function opzioniPersona(id) {
    if (!/^u-[A-Z0-9]{8}$/.test(id) || id === C.id) return;
    const st = statoGioco(), S = st && st.S;
    const host = !!(S && S.host === C.id && st.code), nellaStanza = host && ((R.rawPosti || []).some(x => x && x.id === id) || JSON.stringify(S).includes(id));
    const puoVotare = !host && !!(S && st.code && S.status === 'playing' && giocatoriAltri().includes(id));
    const vAp = puoVotare && votoAperto(S, id), gia = vAp && (vAp.da || []).includes(C.id);
    const voce = (az, ico, t, sotto, cls) => `<button type="button" class="tv-voce ${cls || ''}" data-az="${az}"><span class="tv-vi">${ico}</span><span class="tv-vt">${t}${sotto ? `<small>${sotto}</small>` : ''}</span></button>`;
    const blo = bloccato(id);
    const m = document.createElement('div'); m.className = 'tv-modal tv-opz';
    m.innerHTML = `<div class="tv-panel">
      <div class="tv-row" style="gap:12px;margin:0 0 14px;flex-wrap:nowrap">${avatarHTML(id, 48)}<div style="min-width:0"><div style="font-size:18px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" translate="no">${esc(nomeDi(id))}</div><div class="tv-small tv-mut">${eAmico(id) ? 'Tuo amico' : blo ? 'Bloccato' : 'Codice amico ' + codiceAmico(id)}</div></div></div>
      <div class="tv-voci">
        ${voce('profilo', '👤', 'Vedi il profilo')}
        ${eAmico(id) ? voce('togli', '➖', 'Togli dagli amici') : (!blo && !A.uscite.some(u => u.id === id) ? voce('aggiungi', '➕', 'Aggiungi agli amici') : '')}
        ${nellaStanza ? voce('caccia', '🚪', 'Caccia dalla partita', 'Esce subito e non può più rientrare', 'tv-ko') : ''}
        ${puoVotare && !gia ? voce('vota', '🗳️', vAp ? 'Vota sì per toglierlo' : 'Vota per toglierlo dalla partita', vAp ? (vAp.da || []).length + ' voti su ' + votiServono(S, id) + ' che servono' : 'Se la maggioranza dei giocatori è d\'accordo, esce subito', 'tv-ko') : ''}
        ${voce('segnala', '🚩', 'Segnala', 'Per insulti, imbrogli, nomi o foto inappropriati')}
        ${blo ? voce('sblocca', '✅', 'Sblocca') : voce('blocca', '🚫', 'Blocca', 'Niente più richieste, inviti e partite insieme', 'tv-ko')}
      </div>
      <div class="tv-row" style="justify-content:flex-end"><button class="tv-btn tv-gh" data-x>Chiudi</button></div></div>`;
    document.body.appendChild(m);
    const chiudi = () => m.remove();
    m.querySelector('[data-x]').onclick = chiudi;
    m.onclick = e => {
      if (e.target === m) return chiudi();
      const b = e.target.closest('[data-az]'); if (!b) return;
      const az = b.dataset.az; chiudi();
      const n = nomeDi(id);
      if (az === 'profilo') location.href = BASE + 'profilo/' + QS + '#' + id.slice(2);
      else if (az === 'aggiungi') { const r = chiediAmicizia(id); avviso(r.ok ? '📨 Richiesta di amicizia mandata' : r.msg); render(); }
      else if (az === 'togli') conferma('Togliere ' + n + ' dagli amici?', 'Non vi vedrete più tra gli amici (potrete sempre tornare amici).', 'Togli', () => { rimuoviAmico(id); avviso('➖ ' + n + ' non è più tra i tuoi amici'); render(); });
      else if (az === 'vota') { if (votoAperto((statoGioco() || {}).S, id)) votaFuori(id, true); else proponiFuori(id); }
      else if (az === 'caccia') conferma('Cacciare ' + n + ' dalla partita?', S && S.status === 'lobby' ? 'Esce subito dalla stanza e non può più rientrare in questa partita.' : 'Esce subito dalla partita e non può più rientrare: il gioco lo tratta come un giocatore che se n\'è andato.', 'Caccia', () => caccia(id));
      else if (az === 'segnala') segnala(id);
      else if (az === 'blocca') conferma('Bloccare ' + n + '?', 'Smettete di essere amici, non ti arrivano più sue richieste né inviti, non vedi più le sue partite pubbliche e, se entra in una tua stanza, esce da solo. Puoi sbloccarlo quando vuoi dal menu Amici.', 'Blocca', () => blocca(id));
      else if (az === 'sblocca') sblocca(id);
    };
  }
  /* giocatori della partita in corso (pulsante sul bordo dello schermo durante la partita) */
  function giocatoriAltri() {
    const st = statoGioco(); if (!st || !st.S) return [];
    const ids = new Set((R.rawPosti || []).map(x => x && x.id));
    return [...ids].filter(id => /^u-[A-Z0-9]{8}$/.test(id || '') && id !== C.id && !cacciatoDa(st.S, id));
  }
  function apriGiocatori() {
    const st = statoGioco(); if (!st || !st.S) return;
    const L = giocatoriAltri(), host = st.S.host === C.id;
    const m = document.createElement('div'); m.className = 'tv-modal tv-opz';
    m.innerHTML = `<div class="tv-panel"><h3 style="margin:0 0 4px">👥 Giocatori della partita</h3>
      <p class="tv-small tv-mut" style="margin:0 0 12px">${host ? 'Hai creato tu la partita: puoi cacciare chi si comporta male o chi è andato via.' : 'Premi ⋯ accanto a un giocatore per aggiungerlo, segnalarlo o bloccarlo. Se qualcuno è andato via e non torna, potete votare per toglierlo dalla partita.'}</p>
      ${L.length ? `<div class="tv-list">${L.map(id => `<div class="tv-item">${avatarHTML(id, 36)}<div class="tv-tx"><b translate="no">${esc(nomeDi(id))}</b><small>${votoAperto(st.S, id) ? '🗳️ Votazione aperta: ' + (votoAperto(st.S, id).da || []).length + '/' + votiServono(st.S, id) : id === st.S.host ? 'Ha creato la partita' : eAmico(id) ? 'Tuo amico' : bloccato(id) ? 'Bloccato' : ''}</small></div>${!host && st.S.status === 'playing' && !(votoAperto(st.S, id) && (votoAperto(st.S, id).da || []).includes(C.id)) ? `<button class="tv-btn tv-sm tv-gh" data-vota="${id}" title="Vota per toglierlo dalla partita">🗳️ Togli</button>` : ''}<button class="tv-btn tv-sm" data-opz="${id}" aria-label="Opzioni">⋯</button></div>`).join('')}</div>` : '<div class="tv-small tv-mut">In questa partita ci sei solo tu (e i bot).</div>'}
      <div class="tv-row" style="justify-content:flex-end;margin-top:14px"><button class="tv-btn tv-gh" data-x>Chiudi</button></div></div>`;
    document.body.appendChild(m);
    m.onclick = e => { if (e.target === m || e.target.closest('[data-x]')) return m.remove(); const v = e.target.closest('[data-vota]'); if (v) { m.remove(); const id = v.dataset.vota; if (votoAperto((statoGioco() || {}).S, id)) votaFuori(id, true); else proponiFuori(id); return; } const b = e.target.closest('[data-opz]'); if (b) { m.remove(); opzioniPersona(b.dataset.opz); } };
  }
  function linguettaGiocatori() {
    const st = statoGioco();
    const serve = !!(st && st.view === 'game' && st.S && st.S.status === 'playing' && giocatoriAltri().length);
    let b = document.getElementById('tv-gioc');
    if (!serve) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('button'); b.id = 'tv-gioc'; b.type = 'button'; b.title = 'Giocatori: aggiungi, segnala, blocca' + (st.S.host === C.id ? ', caccia' : ', vota per togliere'); b.setAttribute('aria-label', 'Giocatori della partita'); b.innerHTML = '👥'; b.onclick = apriGiocatori; document.body.appendChild(b); }
  }

  /* ---- descrizione di dove si trova un amico ---- */
  function statoAmico(id) {
    const p = PRES[id];
    if (!online(id)) return { txt: 'Offline', on: false };
    const gi = GIOCO(p.dove);
    if (p.stanza && GIOCO(p.stanza.gioco)) return { txt: 'In una stanza di ' + GIOCO(p.stanza.gioco).nome, on: true, stanza: p.stanza };
    if (gi) return { txt: (p.gioca ? 'Sta giocando a ' : 'Su ') + gi.nome, on: true };
    if (p.dove === 'profilo') return { txt: 'Online · sul profilo', on: true };
    return { txt: 'Online · nella sala giochi', on: true };
  }
  const amiciOrdinati = () => [...A.lista].sort((a, b) => (online(b.id) - online(a.id)) || String((profiloDi(a.id) || a).nome).localeCompare(String((profiloDi(b.id) || b).nome)));
  const quantiOnline = () => A.lista.filter(a => online(a.id)).length;
  const richiesteInArrivo = () => Object.values(POSTA).filter(m => m.tipo === 'amicizia');
  const nonLette = () => Object.values(POSTA).filter(m => m.tipo === 'amicizia' || (m.tipo === 'invito' && Date.now() - m.t < INVITO_MS)).length;

  /* ---- menu del profilo (pannello laterale) ----
     Dal 1/12/2026: premendo il profilo si apre un menu con tutto (amici in una tendina, Lega,
     profilo, Google, domande, Ko-fi, lingua). Sostituisce i tanti pulsanti nelle intestazioni. */
  let pannelloAperto = false;
  const APERTE = { amici: false, google: false, bloc: false };
  document.addEventListener('toggle', e => { if (e.target && e.target.classList && e.target.classList.contains('tv-bloc')) APERTE.bloc = e.target.open; }, true);
  function apriPannello(sez) {
    pannelloAperto = true;
    /* gli amici si aprono da soli se c'è qualcosa da fare lì (richieste, inviti dalla stanza) */
    APERTE.amici = sez === 'amici' || puoInvitare() || richiesteInArrivo().length > 0;
    if (sez === 'google') APERTE.google = true;
    ensureDrawer(); renderPannello();
    requestAnimationFrame(() => { document.getElementById('tv-velo').classList.add('on'); document.getElementById('tv-dr').classList.add('on'); });
  }
  function chiudiPannello() { pannelloAperto = false; const v = document.getElementById('tv-velo'), d = document.getElementById('tv-dr'); if (v) v.classList.remove('on'); if (d) d.classList.remove('on'); }
  function ensureDrawer() {
    if (document.getElementById('tv-dr')) return;
    const v = document.createElement('div'); v.id = 'tv-velo'; v.onclick = chiudiPannello; document.body.appendChild(v);
    const d = document.createElement('aside'); d.id = 'tv-dr'; d.className = 'tv-dr'; d.setAttribute('aria-label', 'Menu'); document.body.appendChild(d);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && pannelloAperto) chiudiPannello(); });
  }
  function rigaAmico(a, conInvita) {
    const s = statoAmico(a.id); const pr = profiloDi(a.id) || a;
    const st = statoGioco(); const code = st && st.code;
    const giaInv = code && invitati[code + '/' + a.id] && Date.now() - invitati[code + '/' + a.id] < 60000;
    let bt = '';
    if (conInvita) bt = `<button class="tv-btn tv-sm ${s.on ? 'tv-pri' : ''}" data-tv="invita" data-id="${a.id}" ${giaInv ? 'disabled' : ''}>${giaInv ? 'Invitato ✓' : 'Invita'}</button>`;
    else if (s.stanza && !(st && st.code === s.stanza.code)) bt = `<button class="tv-btn tv-sm tv-pri" data-tv="unisciti" data-g="${esc(s.stanza.gioco)}" data-c="${esc(s.stanza.code)}">Unisciti</button>`;
    return `<div class="tv-item">${avatarHTML(a.id, 38, true)}<div class="tv-tx"><b>${esc(pr.nome || a.nome)}</b><small class="${s.on ? 'tv-on' : ''}">${esc(s.txt)}</small></div>${bt}<button class="tv-btn tv-sm tv-gh tv-opz-b" data-tv="opz" data-id="${a.id}" aria-label="Opzioni" title="Togli, segnala o blocca">⋯</button></div>`;
  }
  function puoInvitare() {
    const st = statoGioco();
    return !!(st && st.view === 'game' && st.code && st.S && st.S.status === 'lobby' && (st.S.host === C.id || !st.S.vis || st.S.vis === 'pubblica'));
  }
  function amiciHTML(inv, ric, usc) {
    return `<div class="tv-panel" style="margin-bottom:12px"><div class="tv-small tv-mut">Il tuo codice amico</div><div class="tv-row tv-between"><span class="tv-codice">${codiceAmico(C.id)}</span><span class="tv-row"><button class="tv-btn tv-sm" data-tv="copia" data-txt="${codiceAmico(C.id)}" data-ok="Codice copiato">Copia</button><button class="tv-btn tv-sm" data-tv="copia" data-txt="${esc(BASE + 'profilo/#' + C.id.slice(2))}" data-ok="Link copiato: mandalo a chi vuoi aggiungere">Link</button></span></div>
      <div class="tv-small tv-mut" style="margin-top:6px">Dallo agli amici: con questo codice ti aggiungono e potete invitarvi a giocare senza mandarvi codici di partita.</div></div>
      ${inv ? `<div class="tv-note" style="margin:0 0 10px">Sei in una stanza: premi <b>Invita</b> accanto a un amico e gli arriva l'invito, ovunque sia nella sala giochi.</div>` : ''}
      ${ric.length ? `<h3 style="margin-top:6px">Richieste di amicizia <span class="tv-badge">${ric.length}</span></h3><div class="tv-list">${ric.map(m => `<div class="tv-item">${avatarHTML(m.da, 38)}<div class="tv-tx"><b>${esc((profiloDi(m.da) || m).nome)}</b><small>${quando(m.t)}</small></div><button class="tv-btn tv-sm tv-gh" data-tv="no-am" data-id="${m.da}">No</button><button class="tv-btn tv-sm tv-ok" data-tv="si-am" data-id="${m.da}">Accetta</button></div>`).join('')}</div>` : ''}
      ${A.lista.length ? `<div class="tv-list">${amiciOrdinati().map(a => rigaAmico(a, inv)).join('')}</div>` : `<div class="tv-mut tv-small">Non hai ancora amici qui. Scrivi sotto il codice amico di qualcuno, oppure mandagli il tuo.</div>`}
      <h3 style="margin-top:16px">Aggiungi un amico</h3>
      <div class="tv-row" style="flex-wrap:nowrap"><input id="tv-codice-in" class="tv-in" style="flex:1;min-width:0;text-transform:uppercase;letter-spacing:1px" maxlength="20" placeholder="Codice amico (ABCD-EF23)"><button class="tv-btn tv-pri" data-tv="agg-codice">Aggiungi</button></div>
      <div id="tv-codice-esito" class="tv-small tv-mut" style="margin-top:6px"></div>
      ${usc.length ? `<div class="tv-list">${usc.map(u => `<div class="tv-item">${avatarHTML(u.id, 32)}<div class="tv-tx"><b>${esc((profiloDi(u.id) || {}).nome || codiceAmico(u.id))}</b><small>Richiesta mandata · in attesa</small></div><button class="tv-btn tv-sm tv-gh" data-tv="annulla" data-id="${u.id}">Annulla</button></div>`).join('')}</div>` : ''}
      ${A.bloc.length ? `<details class="tv-bloc"${APERTE.bloc ? ' open' : ''}><summary>🚫 Persone bloccate (${A.bloc.length})</summary><div class="tv-list">${A.bloc.slice().reverse().map(b => `<div class="tv-item">${avatarHTML(b.id, 32)}<div class="tv-tx"><b translate="no">${esc((profiloDi(b.id) || {}).nome || b.nome || codiceAmico(b.id))}</b><small>Bloccato ${esc(quando(b.t))}</small></div><button class="tv-btn tv-sm" data-tv="sblocca" data-id="${b.id}">Sblocca</button></div>`).join('')}</div></details>` : ''}`;
  }
  function renderPannello() {
    const d = document.getElementById('tv-dr'); if (!d || !pannelloAperto) return;
    if (FIREBASE && !GG.user) ggCarica();
    const inv = puoInvitare();
    const ric = richiesteInArrivo();
    const usc = A.uscite;
    const sc = d.scrollTop;
    const inp = document.getElementById('tv-codice-in'); const val = inp ? inp.value : ''; const foc = document.activeElement === inp;
    const io = legaDi(C.id), on = quantiOnline();
    const freccia = '<span class="tv-vf">›</span>';
    const voce = (ico, testo, sotto, href, extra, nuovaScheda) => `<a class="tv-voce" href="${href}"${nuovaScheda ? ' target="_blank" rel="noopener"' : ''}><span class="tv-vi">${ico}</span><span class="tv-vt">${testo}${sotto ? `<small>${sotto}</small>` : ''}</span>${extra || ''}${freccia}</a>`;
    const tendina = (k, ico, testo, sotto, extra, corpo) => `<div class="tv-tend ${APERTE[k] ? 'on' : ''}"><button type="button" class="tv-voce" data-tv="tendina" data-s="${k}" aria-expanded="${APERTE[k] ? 'true' : 'false'}"><span class="tv-vi">${ico}</span><span class="tv-vt">${testo}${sotto ? `<small>${sotto}</small>` : ''}</span>${extra || ''}<span class="tv-vf">▾</span></button>${APERTE[k] ? `<div class="tv-tend-c">${corpo()}</div>` : ''}</div>`;
    const gs = FIREBASE ? ggStato() : null;
    d.innerHTML = `<button class="tv-btn tv-sm tv-gh tv-x" data-tv="chiudi" aria-label="Chiudi">✕</button>
      <div class="tv-row" style="gap:14px;margin:6px 0 16px;flex-wrap:nowrap">${avatarHTML(C.id, 62)}<div style="min-width:0"><div style="font-size:20px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(C.nome || 'Senza nome')}</div>
        <div class="tv-small tv-mut">${io ? `🏆 ${io.pos}° nella Lega · ${it(io.punti)} punti` : 'Codice amico ' + codiceAmico(C.id)}</div></div></div>
      <nav class="tv-voci" aria-label="Menu">
        ${tendina('amici', '👥', 'Amici', A.lista.length ? `${on} online su ${A.lista.length}` : 'Aggiungi i tuoi amici', ric.length ? `<span class="tv-badge">${ric.length}</span>` : on ? `<span class="tv-small tv-on">● ${on}</span>` : '', () => amiciHTML(inv, ric, usc))}
        ${voce('🏆', 'Lega Tavolata', io ? `${io.pos}° posto su ${LEGA.doc.n}${io.medaglia ? ' · ' + io.medaglia.nome : ''}` : 'Classifica e medaglie', `${BASE}lega/${QS}`, io && io.medaglia ? `<span class="tv-medi">${medagliaSVG(io.medaglia)}</span>` : '')}
        ${voce('📊', 'Profilo e statistiche', 'Nome, foto e partite di tutti i giochi', `${BASE}profilo/${QS}`)}
        ${FIREBASE ? tendina('google', '☁️', 'Salva con Google', gs.stato === 'dentro' ? 'Salvato' + (gs.email ? ' · ' + esc(gs.email) : '') : 'Ritrovi tutto su ogni dispositivo', '', () => (gs.stato === 'dentro' ? '' : `<div class="tv-small tv-mut" style="margin-bottom:8px">Salva nome, amici e statistiche: li ritrovi su ogni dispositivo.</div>`) + ggHTML(false)) : ''}
        ${voce('💬', 'Forum', 'Domande, idee e commenti', `${BASE}bacheca/${GIOCO(PAGINA) ? '?gioco=' + PAGINA : ''}`)}
        ${KOFI ? voce('☕', 'Sostieni Tavolata', 'Offrici un caffè su Ko-fi', esc(KOFI), '', true) : ''}
        ${PAGINA !== 'home' ? voce('🎲', 'Tutti i giochi', '', `${BASE}${QS}`) : ''}
        <div class="tv-voce" style="cursor:default"><span class="tv-vi">🌐</span><span class="tv-vt">Lingua</span>${linguaHTML('tv-lingua-sm')}</div>
      </nav>
      <div class="tv-small tv-mut tv-row tv-between"><span>${Net.ok ? '🟢 Collegato' : '🟠 Mi sto collegando…'}</span><a href="${BASE}privacy/" style="color:inherit">Privacy</a></div>`;
    d.scrollTop = sc;
    const ni = document.getElementById('tv-codice-in');
    if (ni) { ni.value = val; if (foc) ni.focus(); ni.onkeydown = e => { if (e.key === 'Enter') d.querySelector('[data-tv="agg-codice"]').click(); }; }
  }

  /* ---- barra in cima alla home di ogni gioco ---- */
  function barraHTML() {
    const n = nonLette(), on = quantiOnline();
    return `<button class="tv-chi" data-tv="conto">${avatarHTML(C.id, 40)}<span><b>${esc(C.nome || 'Scegli il tuo nome')}</b><small>${A.lista.length ? (on ? `🟢 ${on} ${on === 1 ? 'amico online' : 'amici online'}` : `${A.lista.length} ${A.lista.length === 1 ? 'amico' : 'amici'} · nessuno online`) : 'Aggiungi gli amici per invitarli a giocare'}</small></span></button>
      ${schermoHTML('tv-sm')}<a class="tv-btn tv-sm tv-forum-btn" href="${BASE}bacheca/${GIOCO(PAGINA) ? '?gioco=' + PAGINA : ''}" title="Forum: domande, idee e commenti">💬 Forum</a><button class="tv-btn tv-sm" data-tv="conto" aria-label="Menu">☰ Menu ${n ? `<span class="tv-badge">${n}</span>` : ''}</button>`;
  }
  /* ---- partite pubbliche in avvio ---- */
  function stanzeAttive(gioco) {
    const now = Date.now();
    return Object.values(STANZE).filter(s => GIOCO(s.gioco) && (!gioco || s.gioco === gioco) && now - s.t < STANZA_MS && !bloccato(s.host))
      .sort((a, b) => ((b.host === C.id) - (a.host === C.id)) || (eAmico(b.host) - eAmico(a.host)) || (b.t - a.t));
  }
  function stanzeHTML(gioco, conGioco) {
    const L = stanzeAttive(gioco);
    if (!L.length) return `<div class="tv-mut tv-small tv-stanze-vuote">Nessuna partita pubblica in avvio adesso. Crea una partita e scegli <b>Pubblica</b> o <b>Su richiesta</b>: comparirà qui per tutti.</div>`;
    return `<div class="tv-list">${L.map(s => {
      const gi = GIOCO(s.gioco); const mia = s.host === C.id; const piena = s.max && s.n >= s.max;
      const nome = (profiloDi(s.host) || {}).nome || s.hostNome || 'Qualcuno';
      return `<div class="tv-item">${avatarHTML(s.host, 38)}<div class="tv-tx"><b>${conGioco ? esc(gi.ico + ' ' + gi.nome) + ' · ' : ''}Partita di ${esc(nome)}${eAmico(s.host) ? ' <span class="tv-on tv-small">· amico</span>' : ''}</b><small>${s.n}${s.max ? '/' + s.max : ''} giocatori · ${s.vis === 'richiesta' ? '✋ su richiesta' : '🌍 pubblica'} · codice ${esc(s.code)}</small></div>${mia ? '<span class="tv-small tv-mut">la tua</span>' : `<button class="tv-btn tv-sm ${piena ? '' : 'tv-pri'}" data-tv="entra-pub" data-g="${esc(s.gioco)}" data-c="${esc(s.code)}" ${piena ? 'disabled' : ''}>${piena ? 'Piena' : s.vis === 'richiesta' ? 'Chiedi' : 'Entra'}</button>`}</div>`;
    }).join('')}</div>`;
  }

  /* ---- pannello "Chi può entrare" nella stanza ---- */
  const VIS = {
    privata: ['🔒 Privata', 'Solo gli amici che inviti'],
    richiesta: ['✋ Su richiesta', 'Visibile a tutti, accetti tu chi entra'],
    pubblica: ['🌍 Pubblica', 'Visibile a tutti, entra chi vuole']
  };
  function pannelloVisibile() { const p = document.getElementById('tv-stanza'); if (!p) return false; const r = p.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }
  function stanzaHTML() {
    const st = statoGioco(); if (!st || !st.S) return '';
    const S = st.S, host = S.host === C.id, vis = S.vis || 'pubblica';
    let h = `<h3>Chi può entrare</h3><div class="tv-seg">${Object.entries(VIS).map(([k, [t, d]]) => `<button type="button" data-tv="vis" data-v="${k}" class="${vis === k ? 'on' : ''}" ${host ? '' : 'disabled'}><b>${t}</b><small>${d}</small></button>`).join('')}</div>`;
    if (!host) h += `<div class="tv-small tv-mut" style="margin-top:8px">Lo decide chi ha creato la partita.</div>`;
    if (!S.vis && host) h += `<div class="tv-small tv-mut" style="margin-top:8px">Preparo la stanza…</div>`;
    /* chi non è ancora dentro */
    if (R.bloccato && !ammesso(S, C.id)) {
      if (R.mia && R.mia.no) h += `<div class="tv-note tv-ko">La tua richiesta di entrare non è stata accettata.</div>`;
      else if (vis === 'richiesta') h += `<div class="tv-note">⏳ Hai chiesto di entrare: aspetta che <b>${esc(S.hostName || 'chi ha creato la partita')}</b> ti accetti. Entri da solo appena dice sì.</div>`;
      else if (R.bloccato.vis === 'ban') h += `<div class="tv-note tv-ko">🚪 Chi ha creato questa partita ti ha tolto: non puoi rientrare.</div>`;
      else h += `<div class="tv-note tv-ko">🔒 Questa stanza è privata: entri solo se chi l'ha creata ti invita dalla lista amici.</div>`;
    }
    /* richieste da accettare */
    if (host) {
      const att = R.bussate.filter(b => !b.no && !(S.allow || []).includes(b.id));
      if (att.length) h += `<div class="tv-sep"></div><h3>Chiedono di entrare <span class="tv-badge">${att.length}</span></h3><div class="tv-list">${att.map(b => `<div class="tv-item">${avatarHTML(b.id, 36)}<div class="tv-tx"><b>${esc((profiloDi(b.id) || {}).nome || b.nome)}</b><small>${eAmico(b.id) ? 'Tuo amico' : 'Non è tra i tuoi amici'}</small></div><button class="tv-btn tv-sm tv-gh" data-tv="no-bus" data-id="${b.id}">Rifiuta</button><button class="tv-btn tv-sm tv-ok" data-tv="si-bus" data-id="${b.id}">Accetta</button></div>`).join('')}</div>`;
    }
    /* invita gli amici */
    if (puoInvitare()) {
      const seduti = new Set((R.rawPosti || []).map(s => s.id));
      const L = amiciOrdinati().filter(a => !seduti.has(a.id));
      h += `<div class="tv-sep"></div><h3>Invita gli amici</h3>`;
      h += L.length ? `<div class="tv-list">${L.slice(0, 8).map(a => rigaAmico(a, true)).join('')}</div>${L.length > 8 ? `<div style="margin-top:8px"><button class="tv-btn tv-sm" data-tv="amici">Tutti gli amici (${L.length})</button></div>` : ''}`
        : `<div class="tv-small tv-mut">${A.lista.length ? 'Tutti i tuoi amici sono già qui!' : 'Non hai ancora amici: aggiungili con il loro codice amico e potrai invitarli con un clic.'} <button class="tv-btn tv-sm" data-tv="amici" style="margin-left:4px">👥 Amici</button></div>`;
    }
    /* chi è nella stanza: aggiungi amico + ⋯ (togli, segnala, blocca; chi ha creato la partita può cacciare) */
    const altri = (R.rawPosti || []).filter(s => s && /^u-[A-Z0-9]{8}$/.test(s.id) && s.id !== C.id && ammesso(S, s.id));
    if (altri.length) h += `<div class="tv-sep"></div><div class="tv-small tv-mut" style="margin-bottom:4px">Nella stanza${host ? ' · premi ⋯ per cacciare o segnalare' : ''}</div><div class="tv-list">${altri.map(s => { const inv = A.uscite.some(u => u.id === s.id); const am = eAmico(s.id); return `<div class="tv-item">${avatarHTML(s.id, 32)}<div class="tv-tx"><b>${esc((profiloDi(s.id) || {}).nome || s.name)}</b>${am ? '<small class="tv-on">Tuo amico</small>' : s.id === S.host ? '<small>Ha creato la partita</small>' : ''}</div>${am || bloccato(s.id) ? '' : `<button class="tv-btn tv-sm" data-tv="aggiungi" data-id="${s.id}" ${inv ? 'disabled' : ''}>${inv ? 'Richiesta mandata' : '➕ Amico'}</button>`}<button class="tv-btn tv-sm tv-gh tv-opz-b" data-tv="opz" data-id="${s.id}" aria-label="Opzioni" title="${host ? 'Caccia, segnala o blocca' : 'Segnala o blocca'}">⋯</button></div>`; }).join('')}</div>`;
    if (host && Array.isArray(S.ban) && S.ban.filter(x => x !== C.id).length) h += `<div class="tv-sep"></div><div class="tv-small tv-mut" style="margin-bottom:4px">🚪 Cacciati da questa partita</div><div class="tv-list">${S.ban.filter(x => x !== C.id).map(id => `<div class="tv-item">${avatarHTML(id, 28)}<div class="tv-tx"><b translate="no">${esc(nomeDi(id))}</b></div><button class="tv-btn tv-sm tv-gh" data-tv="riammetti" data-id="${id}">Riammetti</button></div>`).join('')}</div>`;
    return h;
  }

  /* ---- inserisce barra/pannelli nelle pagine del gioco ---- */
  let osservatore = null;
  function osserva() {
    const app = document.getElementById('app') || document.body;
    if (osservatore) return;
    let q = false;
    osservatore = new MutationObserver(() => { if (q) return; q = true; Promise.resolve().then(() => { q = false; inserisci(); }); });
    osservatore.observe(app, { childList: true, subtree: true });
    inserisci();
  }
  function inserisci() {
    if (!G) return;
    const st = statoGioco();
    const jc = document.getElementById('jc');
    if (st && st.view === 'home' && jc) {
      const home = jc.closest('.home') || document.querySelector('#app .home');
      if (home && !document.getElementById('tv-barra')) {
        const b = document.createElement('div'); b.id = 'tv-barra'; b.className = 'tv-barra'; b.innerHTML = barraHTML();
        const hub = home.querySelector(':scope > .hubbtn, :scope > .hubrow');
        if (hub) hub.insertAdjacentElement('afterend', b); else home.prepend(b);
      }
      const box = jc.closest('.panel, .card');
      if (box && !document.getElementById('tv-pubbliche')) {
        sub('stanze/' + G.id + '/+');
        const p = document.createElement('div'); p.id = 'tv-pubbliche'; p.className = 'tv-panel';
        p.innerHTML = `<h3>🌍 Partite pubbliche in avvio</h3><div id="tv-pubbliche-l">${stanzeHTML(G.id)}</div>`;
        box.insertAdjacentElement('afterend', p);
      }
      if (box && !document.getElementById('tv-corso')) {
        const p = document.createElement('div'); p.id = 'tv-corso'; p.className = 'tv-panel';
        const h = corsoHTML(G.id); p.innerHTML = h; p.dataset.h = hashStr(h); p.style.display = h ? '' : 'none';
        box.insertAdjacentElement('afterend', p);
      }
    }
    if (st && st.view === 'game' && st.S && st.S.status === 'lobby') {
      const bc = document.querySelector('#app .bigcode');
      const box = bc && bc.closest('.panel, .card');
      if (box && !document.getElementById('tv-stanza')) {
        const p = document.createElement('div'); p.id = 'tv-stanza'; p.className = 'tv-panel'; p.innerHTML = stanzaHTML();
        box.insertAdjacentElement('afterend', p);
      }
    }
  }

  /* ---- ridisegno di tutto ciò che è del modulo ---- */
  let rq = false;
  function render() {
    if (rq) return; rq = true;
    requestAnimationFrame(() => {
      rq = false;
      if (!document.body) return;
      stile();
      const b = document.getElementById('tv-barra'); if (b) { const h = barraHTML(); if (b.dataset.h !== hashStr(h)) { b.dataset.h = hashStr(h); b.innerHTML = h; } }
      const pl = document.getElementById('tv-pubbliche-l'); if (pl) pl.innerHTML = stanzeHTML(G ? G.id : null);
      const ps = document.getElementById('tv-stanza'); if (ps) { const h = stanzaHTML(); if (ps.dataset.h !== hashStr(h)) { ps.dataset.h = hashStr(h); ps.innerHTML = h; } }
      const conto = document.getElementById('tv-conto'); if (conto) { const h = `${schermoHTML()}<button class="tv-btn tv-conto-btn" data-tv="conto" aria-label="Menu del profilo">${avatarHTML(C.id, 34)}<span>${esc(C.nome || 'Il mio profilo')}</span>${nonLette() ? `<span class="tv-badge">${nonLette()}</span>` : quantiOnline() ? `<span class="tv-small tv-on">● ${quantiOnline()}</span>` : ''}<span class="tv-mn" aria-hidden="true">☰</span></button>`; if (conto.dataset.h !== hashStr(h)) { conto.dataset.h = hashStr(h); conto.innerHTML = h; } }
      const lh = document.getElementById('tv-lega-home'); if (lh) { const h = legaHomeHTML(); if (lh.dataset.h !== hashStr(h)) { lh.dataset.h = hashStr(h); lh.innerHTML = h; } }
      const tutte = document.getElementById('tv-stanze-tutte'); if (tutte) tutte.innerHTML = stanzeHTML(null, true);
      const co = document.getElementById('tv-corso');
      if (co && G) { verificaCorso(G.id); const h = corsoHTML(G.id); if (co.dataset.h !== hashStr(h)) { co.dataset.h = hashStr(h); co.innerHTML = h; co.style.display = h ? '' : 'none'; } }
      const ao = document.getElementById('tv-amici-online');
      if (ao) { const L = amiciOrdinati().filter(a => online(a.id)); ao.innerHTML = L.length ? `<div class="tv-list">${L.map(a => rigaAmico(a, false)).join('')}</div>` : `<div class="tv-mut tv-small">${A.lista.length ? 'Nessun amico online in questo momento.' : 'Aggiungi i tuoi amici con il loro codice: qui vedrai chi è online e dove sta giocando.'} <button class="tv-btn tv-sm" data-tv="amici" style="margin-left:4px">👥 Amici</button></div>`; }
      renderAvvisi();
      renderPannello();
      linguettaGiocatori();
    });
  }
  setInterval(() => { render(); }, 10000);   // aggiorna "online/offline" e stanze scadute

  /* ---------------- avvio ---------------- */
  function urlNuovoSito() {
    let rel = '';
    try { const base = new URL(BASE); if (location.pathname.startsWith(base.pathname)) rel = location.pathname.slice(base.pathname.length); } catch (e) { }
    const h = location.hash.replace(/^#/, '');
    return NUOVO_SITO + rel + location.search + '#trasloco=' + C.id.slice(2) + '.' + C.seg + (h ? '&h=' + encodeURIComponent(h) : '');
  }
  function mostraTrasloco() {
    const m = document.createElement('div'); m.className = 'tv-modal'; m.style.zIndex = 100000;
    const dove = NUOVO_SITO.replace(/^https?:\/\//, '').replace(/\/$/, '');
    m.innerHTML = `<div class="tv-panel" style="max-width:420px;text-align:center;margin:auto">
      <div style="font-size:2.4rem">🏠➡️🏡</div>
      <h3 style="margin:8px 0">Tavolata ha cambiato casa!</h3>
      <p class="tv-small" style="margin:0 0 6px">Il nuovo indirizzo è <b>${esc(dove)}</b>. Salvalo nei preferiti!</p>
      <p class="tv-small tv-mut" style="margin:0 0 14px">Porti con te nome, foto, amici e statistiche. <span id="tv-tras-st">Preparo il tuo account…</span></p>
      <a class="tv-btn tv-pri" id="tv-tras-vai" href="#" style="display:inline-flex">Vai al nuovo sito →</a></div>`;
    const via = () => { try { pubProfilo(); syncConto(); controllaStats(true); } catch (e) { } location.replace(urlNuovoSito()); };
    m.querySelector('#tv-tras-vai').onclick = e => { e.preventDefault(); via(); };
    (document.body || document.documentElement).appendChild(m);
    /* prima di partire salva sul server le ultime modifiche (amici, statistiche), poi va da solo */
    let fatto = false;
    const parti = () => { if (fatto) return; fatto = true; const st = document.getElementById('tv-tras-st'); if (st) st.textContent = 'Ti porto lì…'; setTimeout(via, 2500); };
    const aspetta = setInterval(() => { if (Net.ok) { clearInterval(aspetta); try { pubProfilo(); syncConto(); controllaStats(true); } catch (e) { } parti(); } }, 300);
    setTimeout(() => { clearInterval(aspetta); parti(); }, 9000);
  }
  function donaHTML() {
    return KOFI
      ? `<a class="tv-dona" href="${esc(KOFI)}" target="_blank" rel="noopener">☕ Ti piace Tavolata? Offrici un caffè su Ko-fi</a>`
      : `<button type="button" class="tv-dona tv-dona-off" data-tv="dona-presto" title="Le donazioni non sono ancora attive">☕ Sostieni Tavolata · presto disponibile</button>`;
  }
  /* versione corta del pulsante, per le barre in alto (giochi e home) */
  function donaBreveHTML(testo) {
    return KOFI
      ? `<a class="tv-dona tv-dona-sm" href="${esc(KOFI)}" target="_blank" rel="noopener" title="Sostieni Tavolata su Ko-fi">${esc(testo || '☕ Sostienici')}</a>`
      : `<button type="button" class="tv-dona tv-dona-sm tv-dona-off" data-tv="dona-presto">☕ Presto</button>`;
  }
  function mettiDona() {
    /* le pagine possono preparare un posto: <span class="tv-dona-slot" data-testo="…"></span> */
    document.querySelectorAll('.tv-dona-slot').forEach(f => { if (!f.firstChild) f.innerHTML = donaBreveHTML(f.dataset.testo); });
    document.querySelectorAll('.tv-lingua-slot').forEach(f => { if (!f.firstChild) f.innerHTML = linguaHTML(f.dataset.cls); });
    document.querySelectorAll('.tv-schermo-slot').forEach(f => { if (!f.firstChild) f.innerHTML = schermoHTML(f.dataset.cls); });
    document.querySelectorAll('.tv-copy, .tv-copy-home').forEach(f => {
      if (f.querySelector('.tv-dona')) return;
      const bach = PAGINA !== 'bacheca' ? ` <a class="tv-bach-link" href="${BASE}bacheca/${GIOCO(PAGINA) ? '?gioco=' + PAGINA : ''}">💬 Forum</a>` : '';
      const d = document.createElement('div'); d.className = 'tv-dona-riga'; d.innerHTML = donaHTML() + bach + (f.classList.contains('tv-copy') ? ' ' + linguaHTML('tv-lingua-sm') : ''); f.appendChild(d);
    });
  }
  /* conta le visite solo sul sito vero (non nelle prove in locale né sul vecchio indirizzo) */
  function contaVisite() {
    if (!STATISTICHE || !NUOVO_SITO || location.host !== new URL(NUOVO_SITO).host || document.querySelector('script[data-cf-beacon]')) return;
    const sc = document.createElement('script'); sc.defer = true;
    sc.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    sc.setAttribute('data-cf-beacon', JSON.stringify({ token: STATISTICHE }));
    document.head.appendChild(sc);
  }
  function avvio() {
    stile();
    try { contaVisite(); } catch (e) { }
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', mettiDona); else mettiDona();
    if (DA_TRASLOCARE) { connetti(); preparaCifra(); if (document.body) mostraTrasloco(); else addEventListener('DOMContentLoaded', mostraTrasloco); return; }
    if (TRASLOCO && TRASLOCO.fatto) setTimeout(() => avviso('🏡 Benvenuto nel nuovo indirizzo di Tavolata: il tuo account è arrivato!'), 1200);
    else if (TRASLOCO && TRASLOCO.id !== C.id) setTimeout(() => conferma('Portare qui l\'account del vecchio indirizzo?',
      'Su questo dispositivo, nel nuovo indirizzo, c\'è già un altro account. Vuoi usare quello che avevi sul vecchio sito? Gli amici di questo dispositivo restano e vengono uniti.',
      'Sì, usa quello vecchio', () => { const r = collegaDa(TRASLOCO.id.slice(2) + '.' + TRASLOCO.seg); if (r.ricarica) setTimeout(() => location.reload(), 1200); }), 800);
    if (GIOCO(PAGINA)) { segnaUltimo(PAGINA); document.addEventListener('visibilitychange', () => { if (document.hidden) segnaUltimo(PAGINA); }); }
    A.lista.forEach(a => { sub('presenza/' + a.id); chiediProfilo(a.id); });
    sub('posta/' + C.id + '/#');
    sub('utenti/' + C.id + '/profilo');
    sub('lega/classifica');
    if (document.getElementById('tv-stanze-tutte')) sub('stanze/+/+');
    connetti();
    preparaCifra();
    if (FIREBASE && ggInfo()) { GG.stato = 'carico'; ggCarica(); }
    if (!G) {
      setInterval(() => { pubPresenza(false); if (Date.now() - (avvio.s || 0) > 15000) { avvio.s = Date.now(); controllaStats(false); pubRiepilogo(false); } }, 3000);
    }
    render();
  }
  addEventListener('pagehide', () => { try { if (G && R.pubblicata) togliPubblica(); pub('presenza/' + C.id, { on: false, t: Date.now() }); } catch (e) { } });
  addEventListener('pageshow', e => { if (e.persisted) pubPresenza(true); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { pubPresenza(true); controllaStats(false); } });
  addEventListener('storage', e => {
    if (e.key === K.conto) { const n = jget(K.conto); if (n && n.id && n.id !== C.id) return location.reload(); if (n && n.id === C.id && n.t > C.t) { C = n; emit('profilo', profiloDi(C.id)); G && G.impostaNome && C.nome && G.impostaNome(C.nome); render(); } }
    if (e.key === K.amici) { const n = jget(K.amici); if (n) { A = { t: n.t || 0, lista: n.lista || [], uscite: n.uscite || [] }; A.lista.forEach(a => { sub('presenza/' + a.id); chiediProfilo(a.id); }); render(); } }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvio); else setTimeout(avvio, 0);

  /* ---------------- cosa vedono i giochi e le pagine ---------------- */
  /* =========================================================
     VERSIONE NUOVA DEL SITO
     Chi tiene una pagina aperta a lungo (soprattutto sul telefono) restava con
     la versione vecchia: poteva finire su un server diverso dagli altri e non
     vederli. Ogni 3 minuti (e al ritorno sulla pagina) si controlla se la pagina
     o questo modulo sono cambiati: fuori dalla partita si ricarica da sola,
     durante la partita compare un avviso con il pulsante "Aggiorna".
     ========================================================= */
  const VERS = { base: null, avvisato: false, ultimo: 0 };
  async function etagDi(u) {
    try { const r = await fetch(u, { method: 'HEAD', cache: 'no-store' }); return r.ok ? (r.headers.get('etag') || '').replace(/^W\//, '') || null : null; } catch (e) { return null; }
  }
  async function controllaVersione() {
    if (!/^https?:$/.test(location.protocol) || DA_TRASLOCARE || VERS.avvisato) return;
    VERS.ultimo = Date.now();
    const tags = await Promise.all([location.pathname, SCRIPT && SCRIPT.src].filter(Boolean).map(etagDi));
    if (!tags.length || tags.some(t => !t)) return;
    const k = tags.join('|');
    if (VERS.base === null) { VERS.base = k; return; }
    if (k !== VERS.base) { VERS.avvisato = true; versioneNuova(); }
  }
  function versioneNuova() {
    const st = statoGioco();
    const inPartita = !!(st && st.view === 'game');
    const att = document.activeElement;
    const scrivendo = [...document.querySelectorAll('textarea')].some(el => (el.value || '').trim() && el.offsetParent !== null)
      || !!(att && /^(INPUT|TEXTAREA)$/.test(att.tagName) && (att.value || '').trim());
    let prima = 0; try { prima = +sessionStorage.getItem('tv-aggiornata') || 0; } catch (e) { }
    if (!inPartita && !scrivendo && Date.now() - prima > 10 * 60000) {
      try { sessionStorage.setItem('tv-aggiornata', String(Date.now())); } catch (e) { }
      location.reload(); return;
    }
    if (document.getElementById('tv-versione')) return;
    const b = document.createElement('div');
    b.id = 'tv-versione';
    b.setAttribute('role', 'status');
    b.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:9700;background:#1d2440;color:#fff;border:1px solid rgba(255,255,255,.18);border-radius:14px;padding:10px 12px 10px 14px;display:flex;gap:10px;align-items:center;box-shadow:0 8px 30px rgba(0,0,0,.45);font:600 14px/1.3 system-ui,sans-serif;max-width:calc(100vw - 24px)';
    b.innerHTML = '<span>🔄 È uscita una versione nuova di Tavolata.</span><button type="button" style="border:0;border-radius:10px;padding:7px 12px;font:800 14px system-ui,sans-serif;background:#ffcf4a;color:#1d2440;cursor:pointer">Aggiorna</button><button type="button" aria-label="Chiudi" style="border:0;background:none;color:#fff;font-size:18px;cursor:pointer;opacity:.7">✕</button>';
    const [agg, chiudi] = b.querySelectorAll('button');
    agg.onclick = () => { try { sessionStorage.setItem('tv-aggiornata', String(Date.now())); } catch (e) { } location.reload(); };
    chiudi.onclick = () => b.remove();
    (document.body || document.documentElement).appendChild(b);
  }
  setTimeout(controllaVersione, 1500);
  setInterval(controllaVersione, 3 * 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - VERS.ultimo > 60000) controllaVersione(); });

  /* =========================================================
     SCHERMO INTERO (10/12/2026)
     Tasto F (o il pulsante accanto al profilo / nella barra del gioco) per
     entrare e uscire. F11 resta quello del browser e funziona come sempre.
     Il tasto F non vale mentre si scrive, né con Ctrl/Alt/Cmd, né nei giochi
     che lo usano in partita (il gioco lo dice con tastoF() in collegaGioco).
     Cambiando pagina il browser esce dallo schermo intero: se ci si era
     entrati da qui, si torna a schermo intero al primo clic o tasto.
     ========================================================= */
  const FS = {
    ok: !!(document.fullscreenEnabled || document.webkitFullscreenEnabled),
    vaVia: false,
    K: 'tv-schermo'
  };
  const fsAttivo = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  function fsRicorda(si) { try { si ? sessionStorage.setItem(FS.K, '1') : sessionStorage.removeItem(FS.K); } catch (e) { } }
  function fsVoluto() { try { return sessionStorage.getItem(FS.K) === '1'; } catch (e) { return false; } }
  function schermoEntra() {
    if (!FS.ok || fsAttivo()) return;
    const el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
    try {
      const r = f.call(el, { navigationUI: 'hide' });
      const dopo = () => {
        fsRicorda(true);
        /* su Chrome/Edge Esc arriva al gioco (menu, chiudi…): per uscire si tiene premuto Esc o si preme F */
        try { if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).catch(() => { }); } catch (e) { }
      };
      if (r && r.then) r.then(dopo, () => { }); else dopo();
    } catch (e) { }
  }
  function schermoEsci() {
    fsRicorda(false);
    if (!fsAttivo()) return;
    try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { }
  }
  function schermoCambia() { fsAttivo() ? schermoEsci() : schermoEntra(); }
  function schermoHTML(cls) {
    if (!FS.ok) return '';
    const on = fsAttivo();
    const ico = on
      ? '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'
      : '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>';
    /* già tradotto qui e segnato translate="no": altrimenti i dizionari dei giochi ritraducono
       le parole inglesi (es. in Texas Hold'em "Full" diventava "Full house" all'infinito) */
    if (TR.on) trCarica();
    const t = esc(traduci(on ? 'Esci dallo schermo intero' : 'Schermo intero'));
    return `<button type="button" class="tv-btn tv-fs ${cls || ''}" data-tv="schermo" translate="no" aria-label="${t}" title="${t} (F)"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ico}</svg></button>`;
  }
  function scrive(el) {
    if (!el || el === document.body) return false;
    if (el.isContentEditable) return true;
    if (/^(TEXTAREA|SELECT)$/.test(el.tagName)) return true;
    if (el.tagName === 'INPUT') return !/^(button|submit|reset|checkbox|radio|range|color|file|image)$/i.test(el.type || '');
    return false;
  }
  /* su window (e non su document): parte dopo i tasti dei giochi, che così possono fermarlo con preventDefault */
  addEventListener('keydown', e => {
    if (!FS.ok || e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key !== 'f' && e.key !== 'F') return;
    if (scrive(e.target) || scrive(document.activeElement)) return;
    try { if (G && G.tastoF && G.tastoF()) return; } catch (er) { }
    e.preventDefault();
    schermoCambia();
  });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, () => {
    /* uscito con Esc o dal browser: non rientrare più da solo. Se invece si sta cambiando pagina
       questa pagina sparisce prima che passi il tempo, e nella pagina nuova si rientra al primo clic */
    if (!fsAttivo() && !FS.vaVia) setTimeout(() => { if (!fsAttivo() && !FS.vaVia) fsRicorda(false); }, 700);
    if (!fsAttivo()) { try { navigator.keyboard && navigator.keyboard.unlock && navigator.keyboard.unlock(); } catch (e) { } }
    render();
    document.querySelectorAll('.tv-schermo-slot').forEach(f => { f.innerHTML = schermoHTML(f.dataset.cls); });
  }));
  addEventListener('pagehide', () => { FS.vaVia = true; });
  addEventListener('pageshow', () => { FS.vaVia = false; });
  /* pagina nuova dopo un cambio di pagina a schermo intero: si rientra al primo clic o tasto */
  if (FS.ok && fsVoluto()) {
    const rientra = e => {
      if (e.type === 'keydown') {
        if (e.key === 'Escape') { fsRicorda(false); return togli(); }
        if (e.key === 'f' || e.key === 'F' || e.key === 'F11' || e.ctrlKey || e.metaKey || e.altKey) return togli();
      }
      togli();
      if (fsVoluto() && !fsAttivo()) schermoEntra();
    };
    const togli = () => { removeEventListener('click', rientra); removeEventListener('keydown', rientra); };
    addEventListener('click', rientra);
    addEventListener('keydown', rientra);
  }


  /* =========================================================
     PLATINO dei giochi incrementali (Prato, Lustro): tutti i potenziamenti
     e tutti i trofei. Si segna con un record speciale nelle statistiche del
     gioco ({k:'plat-<gioco>', st:true, plat:true}), così segue l'account e
     non si perde mai. Nella home dei giochi compare una coppa grigia.
     ========================================================= */
  const PLAT_SVG = '<svg viewBox="0 0 16 16" width="16" height="16" shape-rendering="crispEdges" aria-hidden="true"><path fill="#2a2633" d="M3 1h10v1h2v4h-1v1h-1v1h-1v1h-1v2h1v1h1v3H3v-3h1v-1h1V9H4V8H3V7H2V6H1V2h2z"/><path fill="#c9ced6" d="M4 2h8v5h-1v1h-1v1H6V8H5V7H4zM2 3h1v2H2zM13 3h1v2h-1zM7 10h2v1H7zM5 12h6v2H5z"/><path fill="#eef1f5" d="M5 3h2v3H6V4H5z"/><path fill="#8e96a3" d="M10 3h1v4h-1v1H9V7h1zM5 13h6v1H5z"/></svg>';
  const PLAT_PUNTI = { lustro: 100, prato: 200, sgasata: 200, rapiliardi: 200 };   // uguali a quelli del server (server/worker.js)
  function platinoDi(id) { const g = GIOCO(id); if (!g) return 0; const rs = jget(g.stats); if (!Array.isArray(rs)) return 0; const r = rs.find(x => x && x.plat); return r ? (+r.t || 1) : 0; }
  function segnaPlatino(id, nome) {
    const g = GIOCO(id); if (!g || platinoDi(id)) return;
    let rs = jget(g.stats); if (!Array.isArray(rs)) rs = [];
    rs.push({ k: 'plat-' + id, t: Date.now(), st: true, plat: true, name: nome || C.nome || '' });
    jset(g.stats, rs);
    try { controllaStats(true); pubRiepilogo(true); } catch (e) { }
    emit('stats');
  }
  /* schermata "hai platinato": un pulsante che riporta alla home del gioco */
  function mostraPlatino(o) {
    o = o || {}; const g = GIOCO(o.gioco) || {};
    const m = document.createElement('div'); m.className = 'tv-modal tv-plat'; m.style.zIndex = 100001;
    m.innerHTML = `<div class="tv-panel" style="text-align:center;max-width:460px"><div class="tv-plat-ico">${PLAT_SVG}</div>
      <h3 style="font-size:24px;margin:6px 0 8px">Hai platinato ${esc(o.nome || g.nome || '')}!</h3>
      <p class="tv-mut" style="margin:0 0 10px">${esc(o.testo || 'Hai comprato tutti i potenziamenti e preso tutti i trofei.')}</p>
      ${PLAT_PUNTI[o.gioco] ? `<p style="margin:0 0 10px;font-weight:800;color:#ffcf4a">+${PLAT_PUNTI[o.gioco]} punti nella Lega Tavolata</p>` : ''}
      <p class="tv-small tv-mut" style="margin:0 0 16px">In questa partita non c'è più niente da fare: nella home del gioco trovi le statistiche, e accanto al gioco nella sala giochi c'è la tua coppa grigia.</p>
      <button class="tv-btn tv-pri" data-y>Torna alla home del gioco</button></div>`;
    document.body.appendChild(m);
    m.querySelector('[data-y]').onclick = () => { m.remove(); o.casa && o.casa(); };
  }

  /* 🃏 MANO A VENTAGLIO (18/12/2026): sul telefono le carte della mano si sovrappongono quanto
     basta per stare tutte in una fila (al massimo 2-3 file se sono tante), invece di andare a capo
     e finire sotto il bordo dello schermo. Uso: Tavolata.ventaglio('.hand', { larghezza: 600 }).
     Le carte restano grandi: si vede l'angolo con valore e seme, come tenendole in mano. */
  const VENT = [];
  function ventaglio(sel, o) {
    o = Object.assign({ larghezza: 600, max: .74, min: 17, file: 3 }, o || {});
    VENT.push({ sel, o });
    if (!document.getElementById('tv-vent-css')) {
      const st = document.createElement('style'); st.id = 'tv-vent-css';
      st.textContent = '.tv-vent{flex-wrap:wrap!important;justify-content:center!important;overflow-x:hidden!important;padding-left:6px!important;padding-right:calc(6px + var(--tv-sov,0px))!important;max-height:none!important}.tv-vent>*{flex:none;margin-left:0!important;margin-right:calc(-1 * var(--tv-sov,0px))!important}';
      document.head.appendChild(st);
    }
    ventaglioOra();
    if (!ventaglio.oss) {
      let raf = 0; const pianifica = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; ventaglioOra(); }); };
      ventaglio.oss = new MutationObserver(pianifica);
      ventaglio.oss.observe(document.body, { childList: true, subtree: true });
      addEventListener('resize', pianifica);
    }
  }
  function ventaglioOra() {
    VENT.forEach(({ sel, o }) => document.querySelectorAll(sel).forEach(h => {
      const via = () => { if (h.classList.contains('tv-vent')) { h.classList.remove('tv-vent'); h.style.removeProperty('--tv-sov'); } };
      if (innerWidth > o.larghezza) return via();
      const cs = [...h.children].filter(c => c.offsetWidth > 0 && getComputedStyle(c).position !== 'absolute');
      const n = cs.length; if (n < 2) return via();
      const w = Math.max(...cs.map(c => c.offsetWidth));
      const av = h.clientWidth - 12; if (av < w) return via();
      let file = 1, passo = w;
      for (; file <= o.file; file++) {
        const per = Math.ceil(n / file);
        passo = per > 1 ? Math.min(w * o.max, (av - w) / (per - 1)) : w;
        if (passo >= o.min) break;
      }
      passo = Math.max(4, Math.floor(passo));
      const sov = (w - passo) + 'px';
      if (!h.classList.contains('tv-vent')) h.classList.add('tv-vent');
      if (h.style.getPropertyValue('--tv-sov') !== sov) h.style.setProperty('--tv-sov', sov);
    }));
  }

  window.Tavolata = {
    get id() { return C.id; },
    nome: () => C.nome,
    conto: () => ({ id: C.id, nome: C.nome, foto: C.foto, emoji: C.emoji, colore: C.colore, nomi: C.nomi.slice(), codice: codiceAmico(C.id) }),
    impostaNome, salvaProfilo, fotoDaFile, profiloDi, avatarHTML, conFoto,
    amici: () => amiciOrdinati().map(a => Object.assign({}, a, profiloDi(a.id) || {}, { online: online(a.id), stato: statoAmico(a.id) })),
    uscite: () => A.uscite.slice(), richieste: () => richiesteInArrivo(),
    chiediAmicizia, accettaAmicizia, rifiutaAmicizia, rimuoviAmico, annullaRichiesta, eAmico,
    blocca, sblocca, bloccato, bloccati: () => A.bloc.slice(), segnala, opzioni: opzioniPersona, caccia, votaFuori,
    /* true se quel giocatore è stato tolto dalla partita di adesso (cacciato o per votazione):
       i giochi lo considerano subito assente e lo tolgono senza aspettare */
    fuori: id => { const st = statoGioco(); return !!(st && st.S && id && cacciatoDa(st.S, id)); },
    ventaglio,
    collegaGioco, puoEntrare, posti, vai, apriPannello, chiudiPannello, avviso, conferma, copia,
    stanze: stanzeAttive, GIOCHI, GIOCO, partiteDi, riassunto, riepilogoLocale,
    ultimi: ultimiGiocati, comunita: giochiComunita,
    platino: { di: platinoDi, segna: segnaPlatino, mostra: mostraPlatino, svg: PLAT_SVG },
    riepilogoDi: id => { if (id === C.id) return { t: Date.now(), giochi: riepilogoLocale() }; sub('utenti/' + id + '/riepilogo'); return RIEP[id] || null; },
    seguiProfilo: id => { chiediProfilo(id); sub('presenza/' + id); },
    online, statoAmico, linkDispositivo, collegaDa, codiceAmico, idDaCodice, EMOJI, COLORI, BASE, QS,
    collegato: () => Net.ok, esc, quando, render,
    broker: BROKER, controllaVersione, controllaConnessioni: subito => CLIENTI.forEach(c => { try { c.tvControlla(!!subito); } catch (e) { } }),
    kofi: KOFI, donaHTML: donaBreveHTML,
    schermo: { attivo: fsAttivo, entra: schermoEntra, esci: schermoEsci, cambia: schermoCambia, html: schermoHTML, possibile: () => FS.ok },
    lega: { doc: () => LEGA.doc, di: legaDi, posizione: id => LEGA.pos.get(id) || 0, medaglia: medagliaDi, medagliaPos, medagliaSVG, MEDAGLIE },
    lingua: LINGUA, lingue: Object.assign({}, LINGUE), t: traduci, linguaHTML, traduciPagina: () => trAlbero(document),
    /* parola tradotta → parola italiana (per i giochi di parole: i confronti si fanno sempre in italiano) */
    originale: s => { if (!TR.on || s == null) return s; trCarica(); const k = String(s).trim().toLowerCase(); return TR.inverso.get(k) || s; },
    google: {
      stato: ggStato, accedi: ggAccedi, esci: ggEsci, elimina: ggElimina, salva: ggInvia, prepara: ggCarica, html: ggHTML,
      /* per altre pagine (es. la bacheca): Firestore già pronto e l'utente Google attuale */
      database: async () => { const ok = await ggCarica(); return ok && GG.m ? { fs: GG.m.fs, db: GG.db } : null; },
      utente: () => GG.user ? { uid: GG.user.uid, email: GG.user.email || '', nome: GG.user.displayName || '' } : null
    }
  };
})();
