/* Tavolata · English · Lega (classifica e medaglie) */
(window.TV_LINGUA = window.TV_LINGUA || []).push({
  lingua: 'en',
  testi: {
    'Lega Tavolata · Classifica e medaglie': 'Tavolata League · Leaderboard and medals',
    'La Lega di Tavolata: la classifica di chi vince di più e di chi gioca di più ai giochi da tavolo online. In base alla posizione ricevi una medaglia accanto alla tua foto.': "The Tavolata League: the leaderboard of who wins the most and who plays the most online board games. Your position earns you a medal next to your picture.",
    'Ogni partita che giochi vale': 'Every game you play is worth', '1 punto': '1 point', ', ogni vittoria': ', every win', '3 punti in più': '3 more points',
    ', in tutti i giochi di Tavolata. Più sali in classifica, più preziosa è la medaglia che compare accanto alla tua foto, ovunque nel sito.': ', in every Tavolata game. The higher you climb, the more precious the medal next to your picture, everywhere on the site.',
    'La tua posizione': 'Your position', '🎖️ Le medaglie': '🎖️ The medals', 'Le medaglie': 'The medals',
    'Seguono la classifica generale (punti). La medaglia sta in basso a sinistra della foto profilo.': 'They follow the overall leaderboard (points). The medal sits at the bottom left of your profile picture.',
    '🏅 Classifica': '🏅 Leaderboard', '🏆 Più vittorie': '🏆 Most wins', '🎮 Più partite': '🎮 Most games', 'Classifiche': 'Leaderboards', 'Podio': 'Podium',
    ', in tutti i giochi di Tavolata. Chi': ', in every Tavolata game. Whoever', 'platina': 'gets the platinum in',
    'un videogioco (tutti i trofei e, dove ci sono, tutti i potenziamenti) prende una volta sola': 'a video game (every trophy and, where there are any, every upgrade) gets, only once,',
    '100 punti': '100 points', '200 punti': '200 points', 'per Lustro e': 'for Lustro and',
    'per Prato, per Sgasata e per Rapiliardi. Più sali in classifica, più preziosa è la medaglia che compare accanto alla tua foto, ovunque nel sito.': 'for Prato, Sgasata and Rapiliardi. The higher you climb, the more precious the medal next to your picture, everywhere on the site.',
    'gioco platinato': 'platinum game', 'giochi platinati': 'platinum games', '1 gioco platinato': '1 platinum game',
    'Solo io e i miei amici': 'Only me and my friends', 'tu': 'you', 'amico': 'friend', 'giochi diversi': 'different games',
    'La classifica si aggiorna da sola, qualche secondo dopo la fine delle partite. Contano le partite giocate con un nome scelto; le partite contro i bot contano come le altre.': 'The leaderboard updates by itself, a few seconds after games end. Games played with a chosen name count; games against bots count like the others.',
    'Né tu né i tuoi amici siete ancora in classifica.': "Neither you nor your friends are on the leaderboard yet.",
    'Ancora nessuno in classifica: gioca la prima partita!': 'Nobody on the leaderboard yet: play the first game!',
    'Non sei ancora in classifica': "You're not on the leaderboard yet",
    'Gioca una partita a un gioco qualsiasi: entri nella Lega da solo, qualche secondo dopo la fine.': 'Play a game of anything: you join the League automatically, a few seconds after it ends.',
    'Scegli il tuo nome nel': 'Choose your name in your', 'profilo': 'profile', 'e gioca una partita: entri nella Lega da solo.': 'and play a game: you join the League automatically.',
    '👑 Sei in testa alla Lega!': "👑 You're top of the League!"
  },
  schemi: [
    [/^(\d+) giochi platinati$/, '$1 platinum games'],
    [/^su (\d+)$/, 'of $1'],
    [/^(.+), non sei ancora in classifica$/, "$1, you're not on the leaderboard yet"],
    [/^In classifica ci sono già (\d+) giocator[ei]\.$/, (m, n) => `There ${n === '1' ? 'is already 1 player' : 'are already ' + n + ' players'} on the leaderboard.`],
    [/^(.+) · (Medaglia .+)$/, (m, a, b, tr) => a + ' · ' + (tr(b) || b)],
    [/^👑 Sei in testa alla Lega! Hai ([\d.]+) punt[oi] più di (.+)\.$/, (m, n, a) => `👑 You're top of the League! ${n} ${n === '1' ? 'point' : 'points'} ahead of ${a}.`],
    [/^Ti manca 1 punto per superare$/, "You're 1 point away from passing"],
    [/^Ti mancano ([\d.]+) punti per superare$/, "You're $1 points away from passing"],
    [/^\((\d+)°\): una vittoria vale 4 punti\.$/, '(#$1): a win is worth 4 points.'],
    [/^Mostra altri \((\d+)\)$/, 'Show more ($1)'],
    [/^([\d.]+) (punti|vittorie|partite)$/, (m, n, k) => n + ' ' + ({ punti: 'points', vittorie: 'wins', partite: 'games' })[k]]
  ]
});
