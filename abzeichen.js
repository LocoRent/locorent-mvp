// Locorent: Abzeichen für Profile. Wird im eigenen Profil (alle, mit Fortschritt)
// und im öffentlichen Vermieterprofil (nur erreichte) angezeigt.
// t = Ergebnis von trust_info, info = { listings: Anzahl aktiver Inserate, profile: { name, city, bio, avatar_url } }
window.lrBadges = function (t, info) {
  t = t || {}; info = info || {};
  const n = (x) => Number(x) || 0;
  const v = n(t.vermietet), g = n(t.gemietet), rn = n(t.bewertungen), avg = n(t.schnitt);
  const asks = n(t.anfragen), ans = n(t.beantwortet);
  const mins = t.antwort_min === null || t.antwort_min === undefined ? null : n(t.antwort_min);
  const p = info.profile || {};
  const filled = [p.name, p.city, p.bio, p.avatar_url].filter(x => String(x || '').trim()).length;
  const L = n(info.listings);
  const fast = asks >= 3 && mins !== null && mins <= 180 && ans / asks >= 0.8;
  return [
    { key: 'erste', icon: '🌱', title: 'Erste Vermietung', earned: v >= 1, cur: Math.min(v, 1), max: 1, hint: 'Schließe deine erste Vermietung ab.' },
    { key: 'fuenf', icon: '🤝', title: 'Vermiet-Erfahrung', earned: v >= 5, cur: Math.min(v, 5), max: 5, hint: 'Mindestens 5 abgeschlossene Vermietungen.' },
    { key: 'zwanzig', icon: '🏆', title: 'Vermiet-Profi', earned: v >= 20, cur: Math.min(v, 20), max: 20, hint: 'Mindestens 20 abgeschlossene Vermietungen.' },
    { key: 'top', icon: '⭐', title: 'Top bewertet', earned: rn >= 3 && avg >= 4.7, cur: Math.min(rn, 3), max: 3, hint: 'Mindestens 3 Bewertungen mit Ø 4,7 oder besser.' },
    { key: 'schnell', icon: '⚡', title: 'Schnelle Antworten', earned: fast, cur: Math.min(asks, 3), max: 3, hint: 'Antworte meist innerhalb von 3 Stunden (ab 3 Anfragen).' },
    { key: 'profil', icon: '✅', title: 'Profil komplett', earned: filled === 4, cur: filled, max: 4, hint: 'Name, Ort, „Über mich“ und Profilbild ausfüllen.' },
    { key: 'sortiment', icon: '📦', title: 'Großes Sortiment', earned: L >= 5, cur: Math.min(L, 5), max: 5, hint: 'Mindestens 5 aktive Inserate gleichzeitig.' },
    { key: 'beide', icon: '🔁', title: 'Teilt in beide Richtungen', earned: g >= 1 && v >= 1, cur: (g >= 1 ? 1 : 0) + (v >= 1 ? 1 : 0), max: 2, hint: 'Einmal vermietet und einmal selbst gemietet.' }
  ];
};
