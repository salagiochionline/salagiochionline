/* Tavolata · English · Rapiliardi
   Il nome del gioco e i titoli delle canzoni restano in italiano. */
(function () {
  const ZONE = {
    'il cortile': 'The Farmyard', 'la radura': 'The Clearing', 'il labirinto': 'The Maze', 'le terrazze': 'The Terraces', 'la grotta': 'The Cave',
    "l'altopiano": 'The Plateau', 'il grande cancello': 'The Great Gate',
    'il campo di rape': 'The turnip field', 'il prato a nord-ovest': 'The north-west meadow', 'il prato a nord-est': 'The north-east meadow',
    'il prato a sud-ovest': 'The south-west meadow', 'il prato a sud-est': 'The south-east meadow', 'il labirinto a ovest': 'The west maze',
    'il cuore del labirinto': 'The heart of the maze', 'il labirinto a est': 'The east maze', 'le terrazze alte': 'The upper terraces',
    'le terrazze di mezzo': 'The middle terraces', 'le terrazze basse': 'The lower terraces', "la grotta d'ingresso": 'The cave entrance',
    'le gallerie': 'The tunnels', 'il cuore della grotta': 'The heart of the cave', 'le mesas a ovest': 'The west mesas', 'il canyon': 'The canyon',
    'le mesas a est': 'The east mesas', "il giardino d'oro a ovest": 'The west golden garden', "il giardino d'oro a est": 'The east golden garden',
    'in giro per la campagna': 'Out in the countryside',
  };
  const z = s => { const v = ZONE[String(s).toLowerCase()]; return v || null; };
  const zUp = s => { const v = z(s); return v ? (s === s.toUpperCase() ? v.toUpperCase() : v) : s; };
  const ATTR = { 'Mani': 'Hands', 'Forcone': 'Pitchfork', 'Rastrello': 'Rake', 'Aspiratore': 'Vacuum', 'Lanciazolle': 'Clod launcher', 'Boomerang': 'Boomerang',
    'forcone': 'pitchfork', 'rastrello': 'rake', 'aspiratore': 'vacuum', 'lanciazolle': 'clod launcher', 'boomerang': 'boomerang' };
  const PREMI = { 'la chiave del cancello': 'the gate key', 'stivali più veloci (+15%)': 'faster boots (+15%)', 'rape più grosse (+30%)': 'bigger turnips (+30%)',
    'braccia più lunghe (+0,5 m)': 'longer arms (+0.5 m)', 'più forza (+40%)': 'more strength (+40%)', '2 robot in più': '2 more robots', 'il torchio del succo': 'the juice press',
    'chiave': 'key', 'la chiave del Grande Cancello': 'the key of the Great Gate' };
  const FONT = { 'Fontana della corsa': 'Fountain of speed', 'Fontana della forza': 'Fountain of strength', "Fontana dell'oro": 'Fountain of gold', 'Fontana delle braccia lunghe': 'Fountain of long arms' };
  const tr = s => ZONE[String(s).toLowerCase()] || ATTR[s] || PREMI[s] || FONT[s] || null;
  const num = s => s.replace(/(\d),(\d)/g, '$1.$2').replace(/ Mln/, ' M').replace(/ Mld/, ' B').replace(/ Bil/, ' T').replace(/ Bld/, ' Qa');
  (window.TV_LINGUA = window.TV_LINGUA || []).push({
    lingua: 'en',
    testi: Object.assign({}, ATTR, FONT, {
      'Rapiliardi · gioco incrementale in 3D: strappa miliardi di rape': 'Rapiliardi · 3D incremental game: pull billions of turnips',
      /* home */
      'VIDEOGIOCHI · INCREMENTALE 3D': 'VIDEO GAMES · 3D INCREMENTAL', "strappa una rapa. Poi un'altra. Poi mille miliardi.": 'pull a turnip. Then another. Then a trillion.',
      'IL TUO NOME': 'YOUR NAME', 'Come ti chiami?': "What's your name?", 'GIOCA': 'PLAY', 'CONTINUA LA PARTITA': 'CONTINUE YOUR GAME',
      'Inizia una nuova partita': 'Start a new game', 'Riprendi la partita di prima': 'Go back to your previous game',
      'Sei in prima persona in un orto. Guarda una rapa e tieni premuto per strapparla: ogni rapa vale rape da spendere. Compra forcone, rastrello, aspiratore, lanciazolle e boomerang, robot che raccolgono da soli, e apri le sette zone fino al Grande Cancello.':
        'You are in a vegetable garden, in first person. Look at a turnip and hold to pull it out: every turnip is worth turnips to spend. Buy a pitchfork, a rake, a vacuum, a clod launcher and a boomerang, robots that harvest on their own, and open the seven zones up to the Great Gate.',
      'LE TUE STATISTICHE': 'YOUR STATS', 'TROFEI': 'TROPHIES', 'COME SI GIOCA': 'HOW TO PLAY', 'MUSICA': 'MUSIC',
      'Computer:': 'Computer:', 'Telefono:': 'Phone:',
      "clicca nel gioco, WASD per camminare, mouse per guardare, tieni premuto il tasto sinistro (o E) per strappare e usare l'attrezzo. 1–6 cambia attrezzo, E apre e ripara, B il negozio, M la mappa, Q il biplano, F il richiamo dei robot.":
        'click in the game, WASD to walk, mouse to look around, hold the left button (or E) to pull and use your tool. 1–6 switches tool, E opens and repairs, B the shop, M the map, Q the biplane, F calls the robots.',
      'levetta a sinistra per camminare, trascina a destra per guardare, tieni premuto ✊ per strappare. Meglio in orizzontale.': 'stick on the left to walk, drag on the right to look around, hold ✊ to pull. Better in landscape.',
      'Ogni zona ha dei': 'Every zone has some', 'campi': 'fields', ': ripulisci ogni zolla almeno una volta e ricevi un premio, anche la chiave per il cancello dopo.': ': clear every plot at least once and get a reward, including the key to the next gate.',
      'Ogni tanto spunta una': 'Every now and then a', 'mandragola': 'mandrake', 'che urla: strappala e portala su una pietra. Con quindici pietre accese si apre il Grande Cancello.': 'pops up, screaming: pull it out and carry it to a stone. With fifteen stones lit, the Great Gate opens.',
      "In giro ci sono forzieri, statuine d'oro, bersagli, fontane e carretti da riparare. E qualcosa in mezzo allo stagno...": 'Around the map there are chests, golden statuettes, targets, fountains and carts to repair. And something in the middle of the pond...',
      'Le canzoni lo-fi sono di': 'The lo-fi songs are by', ', che le ha regalate a tutti in pubblico dominio (licenza CC0). Mentre giochi il titolo è in alto a destra; con N passi alla canzone dopo.': ', who gave them to everyone in the public domain (CC0 licence). While you play the title is at the top right; N skips to the next song.',
      'Ascolta HoliznaCC0 su Free Music Archive': 'Listen to HoliznaCC0 on Free Music Archive',
      "Modelli 3D e texture fotografiche di Poly Haven (CC0). I progressi si salvano da soli su questo dispositivo e, con l'accesso Google di Tavolata, li ritrovi anche sugli altri.": "3D models and photo textures by Poly Haven (CC0). Your progress saves automatically on this device and, with your Tavolata Google sign-in, on your other devices too.",
      'Rape adesso': 'Turnips now', 'Guadagnate in tutto': 'Earned in total', 'Strappate da te': 'Pulled by you', 'Strappate dai robot': 'Pulled by robots', 'Zone aperte': 'Zones open', 'Stagione': 'Season',
      'Strappi critici': 'Critical pulls', 'Combo migliore': 'Best combo', 'Pietre accese': 'Stones lit', 'Forzieri': 'Chests', 'Statuine': 'Statuettes', 'Bersagli': 'Targets',
      'Metri camminati': 'Metres walked', 'Tempo di gioco': 'Play time', 'Sessioni': 'Sessions', 'Trofei': 'Trophies', 'Platino': 'Platinum', 'Platinato': 'Platinum', 'Non ancora': 'Not yet',
      'Partita platinata!': 'Platinum game!', 'Il': 'On',
      "hai comprato tutto e preso tutti i trofei. In questa partita non c'è più niente da fare: guarda le statistiche o inizia una nuova partita.": 'you bought everything and got every trophy. There is nothing left to do in this game: look at your stats or start a new game.',
      'Iniziare una nuova partita?': 'Start a new game?', 'Nuova partita': 'New game', 'Iniziare una nuova partita? Quella di adesso si cancella.': 'Start a new game? The current one will be deleted.',
      'La partita che puoi continuare adesso si cancella (anche sugli altri dispositivi del tuo account) e si riparte dal Cortile a mani nude. I trofei e le statistiche restano.': 'The game you can continue now will be deleted (on your other devices too) and you start again in the Farmyard with bare hands. Trophies and stats stay.',
      'Riprendere la partita di prima?': 'Go back to your previous game?', 'Riprendi': 'Resume',
      '↩️ Hai ripreso la partita di prima': '↩️ You went back to your previous game', "☁️ Ho caricato i progressi del tuo account dall'altro dispositivo": '☁️ Loaded your account progress from your other device',
      "Preparo l'orto...": 'Preparing the garden...', 'Semino le rape...': 'Sowing the turnips...', 'Gonfio le ruote dei robot...': 'Pumping up the robot wheels...', 'Affilo il forcone...': 'Sharpening the pitchfork...', 'Accendo il sole...': 'Switching on the sun...',
      'Non sono riuscito a caricare il gioco. Ricarica la pagina e riprova.': "I couldn't load the game. Reload the page and try again.",
      /* HUD */
      'Potenziamenti': 'Upgrades', 'TENSIONE': 'TENSION', 'ZONA': 'ZONE', 'Combo': 'Combo', 'Biplano': 'Biplane', 'Richiamo': 'Recall',
      'Mandragola in mano: portala su una pietra spenta': 'Mandrake in hand: take it to an unlit stone', 'TROFEO SBLOCCATO': 'TROPHY UNLOCKED', 'Campo ripulito ✓': 'Field cleared ✓',
      'Apri il forziere': 'Open the chest', 'Offri la mandragola alla pietra': 'Offer the mandrake to the stone', 'Pietra spenta: serve una mandragola': 'Unlit stone: you need a mandrake',
      'Bevi il succo di rapa': 'Drink the turnip juice', "Il torchio è vuoto: ripulisci il Giardino d'oro a est": 'The press is empty: clear the east golden garden',
      'Tieni premuto per strappare la rapa nella roccia': 'Hold to pull the turnip out of the rock',
      /* pausa e pannelli */
      'Questo browser non riesce a disegnare il 3D (WebGL spento o non disponibile). Prova con Chrome, Edge, Safari o Firefox aggiornati.': "This browser can't draw 3D (WebGL is off or unavailable). Try an up-to-date Chrome, Edge, Safari or Firefox.",
      'rape': 'turnips', 'rapa': 'turnip', 'PAUSA': 'PAUSED', '▶ Clicca per giocare': '▶ Click to play', 'Clicca per giocare': 'Click to play', 'Clicca su Riprendi (o nel gioco) per tornare a strappare.': 'Click Resume (or in the game) to get back to pulling.', '▶ Riprendi': '▶ Resume',
      'Potenziamenti (B)': 'Upgrades (B)', 'Mappa (M)': 'Map (M)', 'Impostazioni e comandi': 'Settings and controls', 'Home del gioco': 'Game home',
      'Negozio': 'Shop', 'Attrezzi': 'Tools', '✕ Chiudi': '✕ Close', 'Mappa': 'Map', 'Impostazioni': 'Settings', 'AL MASSIMO': 'MAXED',
      'tu': 'you', 'forzieri': 'chests', 'fontane': 'fountains', 'pietre spente': 'unlit stones', 'pietre accese': 'lit stones', 'cancelli chiusi': 'closed gates',
      'Volume della musica': 'Music volume', 'Volume degli effetti': 'Sound effects volume', 'Sensibilità del mouse / del dito': 'Mouse / finger sensitivity', 'Inverti su e giù': 'Invert up and down',
      'Grafica': 'Graphics', 'Alta (computer potente)': 'High (powerful computer)', 'Media': 'Medium', 'Leggera (telefono)': 'Light (phone)', 'Ultra (ombre morbide e occlusione)': 'Ultra (soft shadows and occlusion)', 'Se il gioco va a scatti, la risoluzione si abbassa da sola finché non torna fluido.': 'If the game stutters, the resolution lowers itself until it runs smoothly again.', 'La grafica cambia quando riapri il gioco.': 'Graphics change when you reopen the game.',
      '♪ Musica: canzoni lo-fi di HoliznaCC0 (pubblico dominio, CC0). Tasto N: canzone dopo.': '♪ Music: lo-fi songs by HoliznaCC0 (public domain, CC0). N key: next song.',
      'Comandi al computer': 'Computer controls',
      "WASD / frecce: cammina · Shift: corri · Spazio: salta · mouse: guarda": 'WASD / arrows: walk · Shift: run · Space: jump · mouse: look',
      "Tasto sinistro o E (tieni premuto): strappa e usa l'attrezzo · 1–6 o rotellina: cambia attrezzo": 'Left button or E (hold): pull and use your tool · 1–6 or mouse wheel: switch tool',
      'E o tasto destro: apri, bevi, ripara · Q: biplano · F: richiamo dei robot · B: potenziamenti · M: mappa · Esc: pausa': 'E or right button: open, drink, repair · Q: biplane · F: recall the robots · B: upgrades · M: map · Esc: pause',
      '📱 Gira il telefono in orizzontale per giocare meglio': '📱 Turn your phone sideways to play better', 'SALTA': 'JUMP', 'USA': 'USE', 'NEGOZIO': 'SHOP',
      /* attrezzi e potenziamenti */
      'Tieni premuto su una rapa per strapparla.': 'Hold on a turnip to pull it out.', 'Infilza tutte le rape intorno al punto che guardi.': 'Spears every turnip around the spot you look at.',
      'Una passata strappa una striscia di rape davanti a te.': 'One sweep pulls a strip of turnips in front of you.', 'Tieni premuto: risucchia tutte le rape davanti a te.': 'Hold: sucks up every turnip in front of you.',
      'Spara zolle che esplodono e sradicano tutto intorno.': 'Shoots clods that explode and uproot everything around.', 'Lancialo: va, torna e strappa tutto quello che sfiora.': 'Throw it: it goes, comes back and pulls everything it touches.',
      'Forza': 'Strength', 'Strappi più forte (+40%).': 'You pull harder (+40%).', 'Rape più grosse': 'Bigger turnips', 'Ogni rapa vale il 25% in più.': 'Every turnip is worth 25% more.',
      'Rape gemelle': 'Twin turnips', '+6% di probabilità che una rapa valga doppio.': '+6% chance that a turnip is worth double.',
      '+3% di probabilità che una rapa strappata esploda e sradichi quelle vicine.': '+3% chance that a pulled turnip explodes and uproots the ones nearby.',
      'Forzieri e bersagli più ricchi (+50%).': 'Richer chests and targets (+50%).',
      'Mille rape': 'A thousand turnips', 'Strappa 1.000 rape.': 'Pull 1,000 turnips.', 'Ventimila rape': 'Twenty thousand turnips', 'Strappa 20.000 rape (anche in più stagioni).': 'Pull 20,000 turnips (across seasons too).',
      '(contano tutte le stagioni)': '(all seasons count)',
      'Concime': 'Fertiliser', 'Le rape ricrescono il 12% più in fretta.': 'Turnips grow back 12% faster.', 'Stivali': 'Boots', 'Cammini il 10% più veloce.': 'You walk 10% faster.',
      'Colpo critico': 'Critical pull', '+2% di strappi critici (valgono x5).': '+2% critical pulls (worth x5).', 'Ritmo': 'Rhythm', 'La combo dura di più e sale più in alto.': 'Combos last longer and go higher.',
      'Robot strappatore': 'Puller robot', 'Un robot in più che raccoglie da solo nella zona dove sei.': 'One more robot that harvests on its own in the zone you are in.',
      'Robot veloci': 'Fast robots', 'I robot vanno e strappano il 20% più veloce.': 'Robots move and pull 20% faster.', 'Braccia lunghe': 'Long arms', 'Arrivi più lontano (+0,6 m).': 'You reach further (+0.6 m).',
      'Rape-bomba': 'Bomb turnips', '+0,6% di rape che esplodono e sradicano quelle vicine.': '+0.6% of turnips explode and uproot the ones nearby.', 'Fiuto': 'Nose', 'Mandragole più frequenti e forzieri più ricchi.': 'More frequent mandrakes and richer chests.',
      'Tasto F: i robot corrono da te e lavorano al doppio.': 'F key: robots run to you and work twice as fast.', 'Tasto Q: un biplano bombarda il campo davanti a te.': 'Q key: a biplane bombs the field in front of you.',
      /* finali */
      'Tocca due volte (o premi Spazio) per saltare': 'Tap twice (or press Space) to skip', 'Bevi il succo di rapa del Grande Cancello...': 'You drink the turnip juice of the Great Gate...',
      'È dolcissimo. Ti senti... radicato.': 'It is so sweet. You feel... rooted.', 'Le gambe diventano radici. Le braccia, foglie.': 'Your legs become roots. Your arms, leaves.',
      'SEI DIVENTATO UNA RAPA.': 'YOU HAVE BECOME A TURNIP.', 'Ma una rapa da mille miliardi.': 'But a trillion-turnip turnip.', 'LA RAPA NELLA ROCCIA': 'THE TURNIP IN THE ROCK',
      'Nessuno ci era mai riuscito. Tu sì.': 'Nobody had ever managed it. You did.', "Premio: i GUANTI D'ORO": 'Reward: the GOLDEN GLOVES', 'Da adesso strappi 5 volte più forte.': 'From now on you pull 5 times harder.',
      'HAI FINITO RAPILIARDI!': 'YOU FINISHED RAPILIARDI!', "GUANTI D'ORO!": 'GOLDEN GLOVES!', 'Sei diventato una rapa. Una rapa leggendaria.': 'You have become a turnip. A legendary turnip.',
      'Ogni attrezzo ora strappa 5 volte più forte.': 'Every tool now pulls 5 times harder.', 'Rape guadagnate': 'Turnips earned', 'Rape strappate': 'Turnips pulled', 'Raccolte dai robot': 'Harvested by robots',
      'Puoi continuare questa partita (per i trofei e il platino) oppure iniziare una nuova stagione: si riparte dal Cortile, ma ogni rapa vale il triplo e strappi il triplo più forte. Trofei e statistiche restano.': 'You can keep playing this game (for trophies and platinum) or start a new season: you start again in the Farmyard, but every turnip is worth three times as much and you pull three times harder. Trophies and stats stay.',
      '▶ Continua a giocare': '▶ Keep playing', '🌱 Nuova stagione': '🌱 New season', 'Iniziare la nuova stagione?': 'Start the new season?',
      'Si riparte dal Cortile con le mani: potenziamenti, attrezzi e zone si azzerano, ma ogni rapa vale il triplo e strappi il triplo più forte. Trofei e statistiche restano.': 'You start again in the Farmyard with bare hands: upgrades, tools and zones reset, but every turnip is worth three times as much and you pull three times harder. Trophies and stats stay.',
      'Nuova stagione': 'New season',
      /* messaggi */
      'CAMPO RIPULITO!': 'FIELD CLEARED!', 'CANCELLO APERTO!': 'GATE OPEN!', "STATUINA D'ORO!": 'GOLDEN STATUETTE!', "UN'ANIMA IN PIÙ!": 'ONE MORE SOUL!', 'CARRETTO RIPARATO!': 'CART REPAIRED!', '+2 robot strappatori': '+2 puller robots',
      'BENTORNATO!': 'WELCOME BACK!', 'STRAPPO CRITICO! x5': 'CRITICAL PULL! x5',
      'Hai strappato la mandragola! Portala su una pietra spenta e premi E.': 'You pulled the mandrake! Take it to an unlit stone and press E.',
      'Hai strappato la mandragola! Portala su una pietra spenta qui vicino e premi E.': 'You pulled the mandrake! Take it to an unlit stone nearby and press E.',
      'Hai strappato la mandragola! Tienila nel sacco: le prossime pietre sono in una zona che devi ancora aprire.': 'You pulled the mandrake! Keep it in your bag: the next stones are in a zone you still have to open.',
      'Una mandragola è spuntata nel campo! Segui il lamento (e la luce viola).': 'A mandrake has popped up in the field! Follow the wailing (and the purple light).',
      "Il torchio del succo nel Grande Cancello è pronto. Vai a berlo!": 'The juice press in the Great Gate is ready. Go and drink it!',
      "Per accendere la pietra serve una mandragola: ce ne sono 3 nei campi di ogni zona dalla Radura all'Altopiano (puntini viola sulla mappa).": 'To light a stone you need a mandrake: there are 3 in the fields of every zone from the Clearing to the Plateau (purple dots on the map).',
      'Tutte le pietre sono accese: il Grande Cancello sente le quindici anime.': 'All the stones are lit: the Great Gate feels the fifteen souls.',
      'Il biplano si compra nei Potenziamenti (B).': 'You can buy the biplane in the Upgrades (B).', 'Il Richiamo si compra nei Potenziamenti (B).': 'You can buy the Recall in the Upgrades (B).',
      'Clicca per giocare. WASD per muoverti, mouse per guardare. Tieni premuto il tasto sinistro (o E) guardando una rapa per strapparla.': 'Click to play. WASD to move, mouse to look around. Hold the left button (or E) while looking at a turnip to pull it out.',
      'Muoviti con la levetta, guarda trascinando a destra. Tieni premuto ✊ guardando una rapa per strapparla.': 'Move with the stick, look around by dragging on the right. Hold ✊ while looking at a turnip to pull it out.',
      /* trofei */
      'La prima rapa': 'The first turnip', 'Strappa la tua prima rapa.': 'Pull out your first turnip.', 'Cento rape': 'A hundred turnips', 'Strappa 100 rape con le tue mani (e i tuoi attrezzi).': 'Pull 100 turnips with your hands (and your tools).',
      'Diecimila rape': 'Ten thousand turnips', 'Strappa 10.000 rape.': 'Pull 10,000 turnips.', 'Centomila rape': 'A hundred thousand turnips', 'Strappa 100.000 rape.': 'Pull 100,000 turnips.',
      'Primo gruzzolo': 'First nest egg', 'Guadagna 1.000 rape.': 'Earn 1,000 turnips.', 'Rapionario': 'Turnionaire', 'Guadagna 1 milione di rape.': 'Earn 1 million turnips.',
      'Rapiliardario': 'Turnillionaire', 'Guadagna 1 miliardo di rape.': 'Earn 1 billion turnips.', 'Re delle rape': 'King of turnips', 'Guadagna mille miliardi di rape (contano tutte le stagioni).': 'Earn a trillion turnips (all seasons count)', 'Guadagna mille miliardi di rape.': 'Earn a trillion turnips.',
      'Forcone in spalla': 'Pitchfork on your shoulder', 'Compra il forcone.': 'Buy the pitchfork.', "Pettine dell'orto": 'Garden comb', 'Compra il rastrello.': 'Buy the rake.',
      'Aspira-rape': 'Turnip vacuum', "Compra l'aspiratore.": 'Buy the vacuum.', 'Pioggia di zolle': 'Raining clods', 'Compra il lanciazolle.': 'Buy the clod launcher.',
      'Torna sempre': 'Always comes back', 'Compra il boomerang.': 'Buy the boomerang.', 'Cassetta completa': 'Full toolbox', 'Porta tutti gli attrezzi al livello massimo.': 'Max out every tool.',
      'Il primo robot': 'The first robot', 'Compra un robot strappatore.': 'Buy a puller robot.', 'Fabbrica di robot': 'Robot factory', 'Fai lavorare 25 robot insieme.': 'Have 25 robots working together.',
      'Strappo critico!': 'Critical pull!', 'Fai uno strappo critico.': 'Make a critical pull.', 'In ritmo': 'In rhythm', 'Arriva a una combo x25.': 'Reach a x25 combo.',
      'Inarrestabile': 'Unstoppable', 'Arriva a una combo x60.': 'Reach a x60 combo.',
      'Apri il cancello della Radura.': 'Open the gate of the Clearing.', 'Apri il cancello del Labirinto.': 'Open the gate of the Maze.', 'Apri il cancello delle Terrazze.': 'Open the gate of the Terraces.',
      'Apri il cancello della Grotta.': 'Open the gate of the Cave.', "Apri il cancello dell'Altopiano.": 'Open the gate of the Plateau.', 'Apri il Grande Cancello.': 'Open the Great Gate.',
      'Urla pure': 'Scream all you want', 'Porta una mandragola su una pietra.': 'Take a mandrake to a stone.', 'Le quindici anime': 'The fifteen souls', 'Accendi tutte le 15 pietre.': 'Light all 15 stones.',
      'Caccia al tesoro': 'Treasure hunt', 'Apri tutti i 14 forzieri.': 'Open all 14 chests.', 'Collezionista': 'Collector', "Trova tutte le 10 statuine della rapa d'oro.": 'Find all 10 golden turnip statuettes.',
      'Tiro a segno': 'Sharpshooter', 'Colpisci tutti i 12 bersagli.': 'Hit all 12 targets.', 'Assaggiatore': 'Taster', 'Bevi da tutte e 4 le fontane.': 'Drink from all 4 fountains.',
      'Meccanico': 'Mechanic', 'Ripara tutti i 5 carretti rotti.': 'Repair all 5 broken carts.', 'Bombardamento': 'Air raid', 'Chiama il biplano.': 'Call the biplane.',
      'Boom!': 'Boom!', 'Strappa una rapa-bomba.': 'Pull a bomb turnip.', 'Ogni zolla': 'Every plot', 'Ripulisci tutti i campi almeno una volta.': 'Clear every field at least once.',
      'Sei una rapa': 'You are a turnip', 'Bevi il succo del Grande Cancello.': 'Drink the juice of the Great Gate.', 'La rapa nella roccia': 'The turnip in the rock',
      'Un segreto in mezzo allo stagno...': 'A secret in the middle of the pond...', "Pellegrino dell'orto": 'Garden pilgrim', 'Un segreto per chi ha le gambe buone...': 'A secret for those with good legs...',
      'Segreto': 'Secret', 'Un trofeo segreto...': 'A secret trophy...',
      'Hai comprato tutti i potenziamenti, portato tutti gli attrezzi al massimo e preso tutti i trofei.': 'You bought every upgrade, maxed every tool and got every trophy.',
      /* descrizione per la home Tavolata */
      'Videogioco incrementale in 3D in prima persona: strappa rape a mano, poi con forcone, aspiratore e boomerang. Robot che raccolgono da soli, sette zone, mandragole che urlano e il succo del Grande Cancello.':
        'First-person 3D incremental game: pull turnips by hand, then with a pitchfork, a vacuum and a boomerang. Robots that harvest on their own, seven zones, screaming mandrakes and the juice of the Great Gate.',
    }),
    schemi: [
      [/^(.+) · (.+) rape(?: · stagione (\d+))?$/, (m, a, c, s) => (z(a) || a) + ' · ' + num(c) + ' turnips' + (s ? ' · season ' + s : '')],
      [/^(.+) · (.+)$/, (m, a, b) => { const x = z(a), y = z(b); if (!x && !y) return null; return zUp(a) + ' · ' + zUp(b); }],
      [/^(IL CORTILE|LA RADURA|IL LABIRINTO|LE TERRAZZE|LA GROTTA|L'ALTOPIANO|IL GRANDE CANCELLO|IN GIRO PER LA CAMPAGNA)$/, (m, a) => zUp(a)],
      [/^(Il Cortile|La Radura|Il Labirinto|Le Terrazze|La Grotta|L'Altopiano|Il Grande Cancello)$/, (m, a) => z(a)],
      [/^(.+) \/ (.+) zolle ripulite · premio: (.+)$/, (m, a, b, p) => num(a) + ' / ' + num(b) + ' plots cleared · reward: ' + (tr(p) || p)],
      [/^(\d+)\/(\d+) statuine · (\d+)\/(\d+) forzieri$/, '$1/$2 statuettes · $3/$4 chests'],
      [/^Liv (\d+) → (\d+) · (.+)$/, (m, a, b, c) => 'Lv ' + a + ' → ' + b + ' · ' + num(c)],
      [/^Nuovo attrezzo · (.+)$/, (m, c) => 'New tool · ' + num(c)],
      [/^Non sono riuscito a caricare il gioco\. Ricarica la pagina e riprova\. \((.*)\)$/, "I couldn't load the game. Reload the page and try again. ($1)"],
      [/^Hai strappato la mandragola! Le pietre spente più vicine sono in (.+): la tieni nel sacco finché non ci arrivi\.$/, (m, zz) => 'You pulled the mandrake! The nearest unlit stones are in ' + (z(zz) || zz) + ': it stays in your bag until you get there.'],
      [/^(\d+) mandragol[ae] nel sacco · (?:pietre spente in (.+)|le prossime pietre sono in una zona ancora chiusa)$/, (m, n, zz) => n + (n === '1' ? ' mandrake' : ' mandrakes') + ' in your bag · ' + (zz ? 'unlit stones in ' + (z(zz) || zz) : 'the next stones are in a zone that is still closed')],
      [/^Liv (\d+)$/, 'Lv $1'], [/^Compra · (.+)$/, (m, c) => 'Buy · ' + num(c)], [/^Forza x(.+)\.$/, (m, c) => 'Strength x' + num(c) + '.'],
      [/^\+(.+) rape$/, (m, c) => '+' + num(c) + ' turnips'], [/^(.+) rape$/, (m, c) => /^[\d,. KMlnBidr]+$/.test(c) ? num(c) + ' turnips' : null],
      [/^Bersaglio! \+(.+)$/, (m, c) => 'Target! +' + num(c)], [/^Bersaglio colpito! (\d+)\/(\d+)$/, 'Target hit! $1/$2'], [/^Forziere aperto! (\d+)\/(\d+)$/, 'Chest opened! $1/$2'],
      [/^Bevi: (.+)$/, (m, f) => 'Drink: ' + (FONT[f] || f)],
      [/^Ripara il carretto \((.+) rape\): \+2 robot$/, (m, c) => 'Repair the cart (' + num(c) + ' turnips): +2 robots'],
      [/^Ti servono (.+) rape per riparare il carretto\.$/, (m, c) => 'You need ' + num(c) + ' turnips to repair the cart.'],
      [/^Chiuso: la chiave è il premio del campo «(.+)»$/, (m, s) => 'Closed: the key is the reward of the field «' + (z(s) || s) + '»'],
      [/^Chiuso: serve la chiave \(campo «Le mesas a est»\) e (\d+) pietre accese \((\d+)\)$/, 'Closed: you need the key (field «The east mesas») and $1 lit stones ($2)'],
      [/^Chiuso: accendi tutte le pietre con le mandragole \((\d+)\/(\d+)\)$/, 'Closed: light every stone with the mandrakes ($1/$2)'],
      [/^La fontana si sta riempiendo: torna tra (\d+) s\.$/, 'The fountain is refilling: come back in $1 s.'],
      [/^Il biplano torna tra (\d+) s\.$/, 'The biplane is back in $1 s.'], [/^Il Richiamo è pronto tra (\d+) s\.$/, 'The Recall is ready in $1 s.'],
      [/^Richiamo! I robot corrono da te e lavorano al doppio per (\d+) s\.$/, 'Recall! The robots run to you and work twice as fast for $1 s.'],
      [/^Hai comprato (.+)! Tasto (\d) per prenderlo\.$/, (m, t, k) => 'You bought the ' + (ATTR[t] || t) + '! Press ' + k + ' to pick it up.'],
      [/^Non hai ancora (.+): lo trovi nei Potenziamenti \(B\)\.$/, (m, t) => "You don't have the " + (ATTR[t] || t) + ' yet: you can buy it in the Upgrades (B).'],
      [/^(.+) · premio: (.+)$/, (m, s, p) => (z(s) || s) + ' · reward: ' + (PREMI[p] || p.replace(/^la chiave del cancello di (.+)$/, (q, zz) => 'the key to the gate of ' + (z(zz) || zz)))],
      [/^(\d+)\/(\d+) · ogni rapa vale il 5% in più$/, '$1/$2 · every turnip is worth 5% more'], [/^(\d+) pietre accese su (\d+)$/, '$1 stones lit out of $2'],
      [/^Mentre eri via i robot hanno strappato (.+) rape$/, (m, c) => 'While you were away the robots pulled ' + num(c) + ' turnips'],
      [/^(.+) · il succo di rapa ti aspetta$/, (m, a) => (z(a) || a) + ' · the turnip juice is waiting for you'],
      [/^(💨|💪|✨|🖐️|📡) ?(Corsa|Forza x2|Rape x3|Braccia lunghe|Richiamo) (\d+)s$/, (m, e, w, s) => e + ' ' + ({ 'Corsa': 'Sprint', 'Forza x2': 'Strength x2', 'Rape x3': 'Turnips x3', 'Braccia lunghe': 'Long arms', 'Richiamo': 'Recall' }[w]) + ' ' + s + 's'],
      [/^Corri il 60% più veloce per 90 s\.$/, 'Run 60% faster for 90 s.'], [/^Strappi il doppio più forte per 90 s\.$/, 'Pull twice as hard for 90 s.'],
      [/^Ogni rapa vale il triplo per 90 s\.$/, 'Every turnip is worth triple for 90 s.'], [/^Arrivi 2,5 m più lontano per 90 s\.$/, 'Reach 2.5 m further for 90 s.'],
      [/^Torni alla partita con (.+) rape guadagnate\. (.+)$/, (m, c) => 'You go back to the game with ' + num(c) + ' turnips earned. The current one becomes the new backup copy, so you can always go back.'],
      [/^Per il platino ti manca: (.+)$/, (m, l) => 'For the platinum you still need: ' + l.split(' · ').map(x => {
        let r;
        if ((r = x.match(/^(\d+) livelli di potenziamenti$/))) return r[1] + ' upgrade levels';
        if (x === '1 livello di potenziamento') return '1 upgrade level';
        if ((r = x.match(/^(\d+) livelli degli attrezzi$/))) return r[1] + ' tool levels';
        if (x === '1 livello degli attrezzi') return '1 tool level';
        if ((r = x.match(/^(\d+) trofei segreti$/))) return r[1] + ' secret trophies';
        if (x === '1 trofeo segreto') return '1 secret trophy';
        if ((r = x.match(/^i trofei (.+)$/))) return 'the trophies ' + r[1];
        return x; }).join(' · ')],
    ],
  });
})();
