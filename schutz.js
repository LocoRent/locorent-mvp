// Locorent Schutz: blockt Beleidigungen und anstößige Wörter in Texten.
// Die Datenbank prüft Texte zusätzlich selbst (SQL „Schutz“), dieser Teil ist nur für schnelle, freundliche Hinweise.
(() => {
  // Gleiche Liste wie in der Datenbank. Ganze Wörter (\b) oder eindeutige Wortteile.
  const WORDS = [
    /hurens[oö]hn/, /\bhuren?\b/, /\bnutten?\b/, /\bschlampen?\b/, /fotzen?/, /wichser/, /arschl[oö]ch/, /arschgeige/,
    /missgeburt/, /\bspast(i|is|en)?\b/, /\bmongos?\b/, /schwuchteln?/, /\bkanaken?\b/, /\bneger/, /nigg(er|a)/, /judensau/,
    /untermensch/, /\bvergas(en|t)\b/, /sieg ?heil/, /heil ?hitler/, /kinderporn/, /\bp[aä]do(phil)?\b/, /\bporno/, /\bfick/, /gefickt/,
    /drecks?(sau|schwein|fotze|hure|kanake|n[ue]tte)/, /verpiss dich/, /halt (die|deine) fresse/, /bring dich um/,
    /schwanzlutscher/, /\bpisser\b/, /\bfuck/, /motherfuck/, /\bcunts?\b/, /\bbitch/, /\bwhores?\b/, /\bfaggots?\b/, /\bretards?\b/
  ];
  // Einfache Verschleierung zurückdrehen (F1ck, @rschloch, s.c.h.l.a.m.p.e bleibt erkennbar genug über die Datenbank)
  function norm(s) {
    return String(s || '').toLowerCase().replace(/ß/g, 'ss')
      .replace(/[0134578@$€]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '€': 'e' }[c]))
      .replace(/(.)\1{2,}/g, '$1');
  }
  function textOk(...texts) {
    for (const t of texts) {
      const n = norm(t);
      if (WORDS.some((w) => w.test(n))) return false;
    }
    return true;
  }
  const TEXT_MSG = 'Bitte bleib freundlich: Beleidigungen und anstößige Wörter sind auf Locorent nicht erlaubt.';
  // Freundliche Texte für Sperren, Notbremse und Startbremse (SQL „Kontrolle“)
  function errMsg(e) {
    const m = String(e?.message || e || ''), h = String(e?.hint || '');
    if (/LOCORENT_SPRACHE/.test(m)) return TEXT_MSG;
    if (/LOCORENT_GESPERRT/.test(m)) return 'Dein Konto ist gesperrt. Bei Fragen schreib uns an info@locorent.de.';
    if (/LOCORENT_STOPP/.test(m)) return 'Das geht gerade vorübergehend nicht. Bitte versuch es später noch einmal.';
    if (/LOCORENT_NEU_LIMIT/.test(m)) return /chats/.test(h)
      ? 'Neue Konten können in den ersten 3 Tagen höchstens 10 neue Chats pro Tag beginnen. Morgen geht es weiter.'
      : 'Neue Konten können in den ersten 3 Tagen höchstens 3 Inserate einstellen. Danach entfällt diese Grenze.';
    return null;
  }
  const isLangError = (e) => !!errMsg(e);

  window.lrSchutz = { textOk, TEXT_MSG, isLangError, errMsg, norm };
})();
