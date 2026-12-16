/* =========================================================
   STICKER E GIF DEL FORUM (16/12/2026)
   Usato da bacheca/index.html (scrivere e leggere) e dalla home (ultimi messaggi).
   Niente campi nuovi su Firestore: lo sticker o la GIF va in fondo al testo del messaggio,
   su una riga a parte:  [sticker:ciao]   oppure   [gif:https://static.klipy.com/…]
   - sticker: disegni nostri ("Dadino", il dado del logo) in bacheca/sticker/<it|en>/<id>.webp,
     ognuno vede la scritta nella sua lingua;
   - GIF: cercate con KLIPY (klipy.com, gratis); si mostrano solo indirizzi https di klipy.com.
   ========================================================= */
(function () {
  'use strict';

  /* Chiave KLIPY (pannello partner.klipy.com → API Keys). Con null la scheda GIF non compare. */
  const KLIPY = null;

  const STICKER = [
    { id: 'ciao', it: 'Ciao!', en: 'Hi!' },
    { id: 'gg', it: 'GG!', en: 'GG!' },
    { id: 'bravo', it: 'Bravo!', en: 'Well played!' },
    { id: 'tocca', it: 'Tocca a te!', en: 'Your turn!' },
    { id: 'rivincita', it: 'Rivincita?', en: 'Rematch?' },
    { id: 'sigioca', it: 'Si gioca?', en: 'Wanna play?' },
    { id: 'pronto', it: 'Pronto!', en: 'Ready!' },
    { id: 'attimo', it: 'Un attimo!', en: 'One sec!' },
    { id: 'fortuna', it: 'Che fortuna!', en: 'So lucky!' },
    { id: 'vinto', it: 'Ho vinto!', en: 'I won!' },
    { id: 'perso', it: 'Ho perso…', en: 'I lost…' },
    { id: 'rosico', it: 'Che rosicata!', en: 'So salty!' },
    { id: 'ahah', it: 'Ahah!', en: 'Haha!' },
    { id: 'ops', it: 'Ops!', en: 'Oops!' },
    { id: 'wow', it: 'Wow!', en: 'Wow!' },
    { id: 'pensa', it: 'Ci penso…', en: 'Hmm…' },
    { id: 'bluff', it: 'Bluff?', en: 'Bluffing?' },
    { id: 'fuoco', it: 'Sono on fire!', en: "I'm on fire!" },
    { id: 'dai', it: 'Dai, dai!', en: 'Come on!' },
    { id: 'grazie', it: 'Grazie!', en: 'Thank you!' },
    { id: 'scusa', it: 'Scusa!', en: 'Sorry!' },
    { id: 'benvenuto', it: 'Benvenuto!', en: 'Welcome!' },
    { id: 'notte', it: 'Buonanotte', en: 'Good night' },
    { id: 'carta', it: 'Carta in tòea no se descòea', en: 'Carta in tòea no se descòea' }
  ];

  const RX = /(?:^|\n)\[(sticker|gif):([^\]\s]{1,700})\]\s*$/;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const lingua = () => { const l = (window.Tavolata && Tavolata.lingua) || 'it'; return l === 'it' ? 'it' : 'en'; };

  function gifOk(u) {
    try { const x = new URL(u); return x.protocol === 'https:' && (x.hostname === 'klipy.com' || x.hostname.endsWith('.klipy.com')); }
    catch (e) { return false; }
  }
  /* testo del messaggio → { testo (senza lo sticker/GIF), media: {tipo, val} | null } */
  function leggi(t) {
    t = String(t || '');
    const m = t.match(RX); if (!m) return { testo: t, media: null };
    const tipo = m[1], val = m[2];
    if (tipo === 'sticker' && !STICKER.some(s => s.id === val)) return { testo: t, media: null };
    if (tipo === 'gif' && !gifOk(val)) return { testo: t, media: null };
    return { testo: t.slice(0, m.index).trim(), media: { tipo, val } };
  }
  const token = media => '[' + media.tipo + ':' + media.val + ']';
  const unisci = (testo, media) => media ? (testo ? testo + '\n' : '') + token(media) : testo;
  const nome = id => { const s = STICKER.find(x => x.id === id); return s ? s[lingua()] : ''; };
  const src = (id, base) => (base || '') + 'bacheca/sticker/' + lingua() + '/' + id + '.webp';
  /* immagine pronta: base = percorso fino alla radice del sito ('../' dalla bacheca, './' dalla home) */
  function html(media, base, cls) {
    if (!media) return '';
    if (media.tipo === 'sticker') {
      const n = nome(media.val);
      return `<img class="${cls || 'stk'} tv-notr" src="${esc(src(media.val, base))}" alt="${esc('Sticker: ' + n)}" title="${esc(n)}" width="256" height="256" loading="lazy" decoding="async" draggable="false">`;
    }
    return `<img class="${cls || 'gif'} tv-notr" src="${esc(media.val)}" alt="GIF" loading="lazy" decoding="async" referrerpolicy="no-referrer" draggable="false">`;
  }
  /* breve descrizione per anteprime di solo testo */
  const descrivi = media => !media ? '' : media.tipo === 'sticker' ? '🖼️ ' + nome(media.val) : '🎞️ GIF';

  /* ---------- ricerca GIF con KLIPY ---------- */
  function urlFile(it, taglie, formati) {
    const f = it && it.file; if (!f) return '';
    for (const t of taglie) for (const fo of formati) { const u = f[t] && f[t][fo] && f[t][fo].url; if (u && gifOk(u)) return u; }
    return '';
  }
  /* q vuota = GIF di tendenza; risponde { gif: [{anteprima, url, titolo}], altre } */
  async function cercaGif(q, pagina, segnale) {
    if (!KLIPY) throw new Error('senza chiave');
    const p = new URLSearchParams({ page: String(pagina || 1), per_page: '24', content_filter: 'high', format_filter: 'webp,gif', locale: lingua() === 'it' ? 'it' : 'us' });
    if (q) p.set('q', q);
    const r = await fetch(`https://api.klipy.com/api/v1/${encodeURIComponent(KLIPY)}/gifs/${q ? 'search' : 'trending'}?${p}`, { signal: segnale });
    if (!r.ok) throw new Error('klipy ' + r.status);
    const j = await r.json(); const d = (j && j.data) || {};
    const gif = (Array.isArray(d.data) ? d.data : []).filter(x => x && x.type !== 'ad').map(x => ({
      anteprima: urlFile(x, ['sm', 'xs', 'md'], ['webp', 'gif']),
      url: urlFile(x, ['md', 'sm', 'hd'], ['webp', 'gif']),
      titolo: typeof x.title === 'string' ? x.title.slice(0, 80) : 'GIF'
    })).filter(x => x.anteprima && x.url);
    return { gif, altre: !!d.has_next };
  }

  window.TavolataMedia = { STICKER, KLIPY, gifAttive: !!KLIPY, leggi, unisci, token, nome, src, html, descrivi, cercaGif, gifOk };
})();
