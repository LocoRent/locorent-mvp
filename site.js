// Locorent: gemeinsame Kopfzeile, Menü, untere Leiste und Fußzeile.
// Erkennt am gespeicherten Login, ob jemand eingeloggt ist (ohne Datenbankabfrage).
(() => {
  const $ = (id) => document.getElementById(id);
  const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const here = encodeURIComponent(page + location.search);

  // Eingeloggt? Supabase legt das Login in localStorage ab.
  let loggedIn = false, userId = '';
  try {
    const raw = localStorage.getItem('sb-flnjalgqtkqycsaymmbd-auth-token');
    if (raw) {
      const s = JSON.parse(raw);
      const sess = s && (s.currentSession || s);
      if (sess && (sess.refresh_token || sess.access_token)) { loggedIn = true; userId = (sess.user && sess.user.id) || ''; }
    }
  } catch { /* egal */ }
  // Gerade auf den Link in der Bestätigungs-Mail getippt? Dann steht das Login noch in der Adresse und ist gleich gespeichert
  if (!loggedIn) try {
    const at = (location.hash.match(/access_token=([^&]+)/) || [])[1];
    if (at) { userId = JSON.parse(atob(at.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || ''; loggedIn = !!userId; }
  } catch { /* egal */ }

  /* ---------- Konto: Fenster für Besucher ohne Login, Name und Ort aus der Registrierung ---------- */
  const kEsc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Weiterleitungsziel: nur Seiten dieser Website (gleiche Prüfung wie auf der Login-Seite)
  const kZiel = (raw) => {
    const v = String(raw || '').trim().replace(/^\.?\//, '');
    return v.length <= 300 && !/^(login|register)\.html/i.test(v) && /^[A-Za-z0-9_-]+\.html(\?[A-Za-z0-9_\-=&%.~+]*)?(#[A-Za-z0-9_\-]*)?$/.test(v) ? v : '';
  };
  const kTage = (von, bis) => {
    const W = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], M = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
    if (![von, bis].every(x => /^\d{4}-\d{2}-\d{2}$/.test(x || ''))) return '';
    const a = new Date(von + 'T12:00:00'), b = new Date(bis + 'T12:00:00'), d = (x) => `${W[x.getDay()]}., ${x.getDate()}.`;
    if (von === bis) return `${d(a)} ${M[a.getMonth()]}`;
    return `${d(a)}${a.getMonth() === b.getMonth() ? '' : ' ' + M[a.getMonth()]} – ${d(b)} ${M[b.getMonth()]}`;
  };
  // Was wollte der Besucher gerade tun? Steht im Ziel der Weiterleitung, gespeichert wird dafür nichts
  const kWas = (raw) => {
    const ziel = kZiel(raw), f = ziel.split(/[?#]/)[0].toLowerCase(), q = new URLSearchParams(ziel.split('#')[0].split('?')[1] || '');
    const tage = kTage(q.get('from'), q.get('to'));
    const art = f === 'nachrichten.html' ? (q.get('gesuch') ? 'anbieten' : tage ? 'anfrage' : 'nachricht')
      : f === 'mietobjekt.html' ? (q.get('merken') === '1' ? 'merken' : 'angebot') : f === 'inserate.html' ? 'inserat'
      : f === 'gesuche.html' && /[?&]neu=1|#g-/.test(ziel) ? 'gesuch' : f === 'gewinnspiel.html' ? 'gewinnspiel' : '';
    return { ziel, art, tage, id: (f === 'nachrichten.html' ? q.get('listing_id') : f === 'mietobjekt.html' ? q.get('id') : '') || '' };
  };
  const kBild = (u) => (/^https:\/\//.test(u || '') ? `<img src="${kEsc(u)}" alt="" />` : (window.lrIcon ? window.lrIcon('package') : ''));
  const kKarte = (o) => (o.titel ? `<div class="lr-gm"><span class="lr-gm-p">${kBild(o.bild)}</span><span><b>${kEsc(o.titel)}</b>${o.zeile ? `<small>${kEsc(o.zeile)}</small>` : ''}</span></div>` : '');
  const kText = (art, wer) => ({
    anfrage: ['Fast geschafft!', `Deine Anfrage ist gemerkt. Damit ${wer || 'der Vermieter'} dir antworten kann, fehlt nur noch ein kostenloses Konto.`],
    nachricht: [wer ? `Schreib ${wer} direkt` : 'Schreib direkt', 'Für den Chat brauchst du nur ein kostenloses Konto. Das dauert etwa eine Minute.'],
    merken: ['Angebot merken', 'Mit einem kostenlosen Konto findest du es jederzeit in deinen Favoriten wieder.'],
    inserat: ['Deine Sachen verleihen', 'Inserieren kostet nichts. Leg kurz ein Konto an, danach geht es direkt zu deinem Inserat.']
  }[art] || ['Fast geschafft!', 'Dafür brauchst du nur noch ein kostenloses Konto.']);
  let kJob = null, kReihe = Promise.resolve();
  // Nach der Übernahme braucht das Login diese Angaben nicht mehr (nacheinander, damit sich zwei Änderungen nicht überschreiben)
  const kWeg = (db, data) => (kReihe = kReihe.then(() => db.auth.updateUser({ data })).catch(() => {}));
  window.lrKonto = {
    was: kWas, karte: kKarte, tage: kTage,
    // Adresse für Links in Mails: Supabase hängt das Login mit # an, ein eigenes #… würde es unlesbar machen
    mailZiel(raw) {
      const [a, h] = String(raw || '').split('#');
      if (!h) return a;
      return a + (a.includes('?') ? '&' : '?') + (/^inserate\.html/.test(a) && h === 'neu' ? 'neu=1' : 'zu=' + encodeURIComponent(h));
    },
    // o: art, ziel, titel, bild, zeile, wer. Gibt true zurück, wenn sich etwas geöffnet hat
    fenster(o) {
      const z = kZiel(o.ziel); if (!z) return false;
      const zu = '?redirect=' + encodeURIComponent(z), last = document.activeElement;
      if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) { location.href = 'register.html' + zu; return true; }
      const [h, t] = kText(o.art, o.wer), d = document.createElement('dialog');
      d.className = 'lr-kt'; d.setAttribute('aria-labelledby', 'lr-kt-h');
      d.innerHTML = `<div class="lr-kt-b"><button type="button" class="lr-kt-x" aria-label="Schließen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        <h2 id="lr-kt-h">${kEsc(h)}</h2><p>${kEsc(t)}</p>${kKarte(o)}
        <a class="lr-kt-go" href="register.html${zu}">Kostenlos registrieren</a><a class="lr-kt-in" href="login.html${zu}">Ich habe schon ein Konto</a>
        <small class="lr-kt-s">Ohne Abo. Deine E-Mail-Adresse bleibt privat.</small></div>`;
      d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('.lr-kt-x')) d.close(); });
      d.addEventListener('close', () => { d.remove(); if (last && last.focus) last.focus({ preventScroll: true }); });
      document.body.appendChild(d); d.showModal(); d.querySelector('.lr-kt-go').focus({ preventScroll: true });
      return true;
    },
    // Herz auf einer Angebots-Karte: nach dem Registrieren ist das Angebot automatisch gemerkt
    merken(l) {
      const pr = Number(l && l.price_per_day);
      return !!(l && l.id) && this.fenster({ art: 'merken', ziel: `mietobjekt.html?id=${encodeURIComponent(l.id)}&merken=1`, titel: l.title || 'Angebot', bild: Array.isArray(l.image_urls) ? l.image_urls[0] : '',
        zeile: [String(l.city || l.location || '').split(',')[0].trim(), l.price_per_day != null && pr > 0 ? pr.toLocaleString('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: pr % 1 ? 2 : 0 }) + ' / Tag' : ''].filter(Boolean).join(' · ') });
    },
    // Name und Ort aus der Registrierung ins Profil übernehmen, falls dort noch etwas fehlt. Gibt das ergänzte Profil zurück
    profil(db, p) {
      const v = (x) => String(x || '').trim();
      if (!kJob) kJob = (async () => {
        const { data } = await db.auth.getSession(), u = data && data.session && data.session.user, m = (u && u.user_metadata) || {};
        if (!u || !(m.name || m.city)) return null;
        const neu = {}, fertig = () => kWeg(db, { name: null, city: null, ref: null });
        if (!v(p && p.name) && v(m.name).length > 1) neu.name = v(m.name).slice(0, 40);
        if (!v(p && p.city) && v(m.city).length > 1) neu.city = v(m.city).slice(0, 80);
        if (!Object.keys(neu).length) { fertig(); return null; }
        const ref = /^[0-9a-f-]{36}$/.test(m.ref || '') && m.ref !== u.id ? { referred_by: m.ref } : {};
        let r = await db.from('profiles').upsert({ id: u.id, ...neu, ...ref });
        if (r.error && ref.referred_by) r = await db.from('profiles').upsert({ id: u.id, ...neu });
        if (r.error) { console.error(r.error); return null; }
        fertig();
        try { if (ref.referred_by) localStorage.removeItem('lr_ref'); if (neu.name) sessionStorage.setItem('lr_name_' + u.id, neu.name.split(' ')[0]); } catch { /* egal */ }
        return neu;
      })().catch((e) => { console.error(e); return null; });
      return kJob.then((neu) => (neu ? { ...(p || {}), ...neu } : p));
    }
  };
  // „Inserat aufgeben“ ohne Login: Fenster statt Login-Seite
  if (!loggedIn) document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="inserate.html"]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (window.lrKonto.fenster({ art: 'inserat', ziel: a.getAttribute('href') === 'inserate.html' ? 'inserate.html#neu' : a.getAttribute('href') })) e.preventDefault();
  });
  // Nach dem Bestätigen der Mail: an die richtige Stelle springen (…&zu=lose) und gemerktes Ziel nachholen, falls man woanders gelandet ist
  if (loggedIn) window.addEventListener('load', async () => {
    try {
      const u = new URL(location.href), zu = u.searchParams.get('zu');
      if (zu && /^[A-Za-z0-9_-]+$/.test(zu)) {
        if (typeof sb !== 'undefined' && sb && sb.auth) await sb.auth.getSession(); // erst das Login aus der Adresse lesen lassen
        u.searchParams.delete('zu'); history.replaceState(null, '', u.pathname + u.search); location.hash = zu;
      }
      if (typeof sb === 'undefined' || !sb || !sb.auth) return;
      const { data } = await sb.auth.getSession(), me = data && data.session && data.session.user, w = kZiel(me && me.user_metadata && me.user_metadata.weiter);
      if (!w) return;
      await kWeg(sb, { weiter: null });
      const frisch = Date.now() - Date.parse(me.email_confirmed_at || me.confirmed_at || 0) < 15 * 60000;
      if (frisch && w.split(/[?#]/)[0].toLowerCase() !== page) location.replace(w);
    } catch { /* nur Komfort */ }
  });

  /* ---------- Fotos füllen ihr Feld ganz aus und sind trotzdem vollständig zu sehen ---------- */
  // Hat ein Foto eine andere Form als das Feld, läuft es am Rand einfach weiter: Der äußerste Streifen wird gespiegelt, auf den
  // freien Platz gezogen und nach außen immer weicher. Gezeichnet wird klein (120 bis 240 Punkte breit), das geht schnell.
  const FOTO = '.oc-img img, .stage .main-img, .p-inserate .thumb img, .p-bearbeiten .thumb img';
  const leinwand = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; };
  const STUFEN = [[35, -0.12, 0.02], [18, 0.02, 0.3], [9, 0.2, 0.7]]; // [Breite der weichen Fassung in Punkten, ab wo, ab wo voll] – gezählt von der Foto-Kante nach außen, minus = innen
  const fKlein = STUFEN.map(leinwand), fWeich = leinwand(); // Hilfsflächen, werden wiederverwendet
  // Platz des ganzen Fotos im Feld W × H, unten = Streifen, den am Handy das weiße Blatt verdeckt
  const fotoPlatz = (r, W, H, unten = 0) => { const h0 = H - unten, w = Math.min(W, h0 * r), h = Math.min(h0, W / r); return [(W - w) / 2, (h0 - h) / 2, w, h]; };
  function fotoGrund(img, W, H, [l, t, w, h], c) {
    c = c || document.createElement('canvas'); c.width = W; c.height = H;
    w = Math.min(W, Math.ceil(l + w) - (l = Math.floor(l))); h = Math.min(H, Math.ceil(t + h) - (t = Math.floor(t))); // ganze Punkte, sonst bleibt an der Kante ein heller Strich
    const x = c.getContext('2d'), re = W - l - w, u = H - t - h, streifen = (n) => Math.max(1, n * 0.25), fein = W > 200 ? 'high' : 'medium'; x.imageSmoothingQuality = 'high';
    x.drawImage(img, l, t, w, h); x.imageSmoothingQuality = fein;
    // links, rechts, dann oben und unten: jeweils den äußersten Streifen des Fotos gespiegelt nach außen ziehen
    if (l) { const p = streifen(l); x.setTransform(-1, 0, 0, 1, l, 0); x.drawImage(c, l + 1, t, p, h, 0, t, l, h); }
    if (re) { const p = streifen(re); x.setTransform(-1, 0, 0, 1, W, 0); x.drawImage(c, l + w - 1 - p, t, p, h, 0, t, re, h); }
    if (t) { const p = streifen(t); x.setTransform(1, 0, 0, -1, 0, t); x.drawImage(c, 0, t + 1, W, p, 0, 0, W, t); }
    if (u) { const p = streifen(u); x.setTransform(1, 0, 0, -1, 0, H); x.drawImage(c, 0, t + h - 1 - p, W, p, 0, 0, W, u); }
    x.setTransform(1, 0, 0, 1, 0, 0);
    let vor = c; // jede weichere Fassung entsteht aus der vorigen
    STUFEN.forEach(([k, a, b], i) => {
      const [s, sx] = fKlein[i]; s.width = k; s.height = Math.max(3, Math.round(k * H / W)); sx.imageSmoothingQuality = fein; sx.drawImage(vor, 0, 0, k, s.height); vor = s;
      [[l, re, W, 0], [t, u, 0, H]].forEach(([v, n, bw, bh]) => { // erst links und rechts, dann oben und unten
        if (!v && !n) return; const L = bw || bh, [f, fx] = fWeich; f.width = W; f.height = H; fx.imageSmoothingQuality = fein; fx.drawImage(s, 0, 0, W, H);
        const g = fx.createLinearGradient(0, 0, bw, bh); [[0, v ? 1 : 0], [v * (1 - b), v ? 1 : 0], [v * (1 - a), 0], [L - n * (1 - a), 0], [L - n * (1 - b), n ? 1 : 0], [L, n ? 1 : 0]].forEach(([d, o]) => g.addColorStop(Math.max(0, Math.min(1, d / L)), `rgba(0,0,0,${o})`));
        fx.globalCompositeOperation = 'destination-in'; fx.fillStyle = g; fx.fillRect(0, 0, W, H); x.drawImage(f, 0, 0);
      });
    });
    return c;
  }
  // Beim Scrollen kommen oft mehrere Fotos auf einmal: pro Bild nur eins zeichnen, dann ruckelt nichts
  const fotoReihe = []; let fotoLaeuft = false;
  const fotoWeiter = () => { const j = fotoReihe.shift(); fotoLaeuft = !!j; if (!j) return; try { fotoGrund(...j); } catch { /* dann bleibt die helle Fläche */ } requestAnimationFrame(fotoWeiter); };
  // Jedes Feld wird beobachtet: Handy gedreht, Fenster schmaler oder Karte höher geworden → das Foto wird neu eingepasst
  const fotoStand = new WeakMap(); // Feld → zuletzt gezeichneter Stand
  const fotoAuge = 'ResizeObserver' in window ? new ResizeObserver((l) => l.forEach((e) => { const i = e.target.querySelector(':scope > img'); if (i && i.complete) ganzesFoto(i); })) : null;
  function ganzesFoto(img) {
    try {
      const box = img.parentElement, r = img.naturalWidth / img.naturalHeight, bh = box.clientHeight, bw = box.clientWidth;
      if (!(r > 0) || img.currentSrc.startsWith('data:image/svg')) return; // noch nicht geladen oder nur das Platzhalter-Bild
      const zu = parseFloat(getComputedStyle(box).getPropertyValue('--blatt')) || 0; // so viel verdeckt am Handy das weiße Blatt unten
      const f = bw / bh, q = f > 0 && f < 20 ? f : 0.8, stand = `${img.currentSrc}|${q.toFixed(3)}|${zu}`;
      if (fotoAuge && !fotoStand.has(box)) fotoAuge.observe(box);
      if (fotoStand.get(box) === stand) return;
      fotoStand.set(box, stand);
      const W = bw > 420 ? 240 : 120, H = Math.round(W / q), Z = zu && bh ? zu / bh * H : 0, P = fotoPlatz(r, W, H, Z); let c = box.querySelector('canvas.fg');
      if (P[2] > W * 0.985 && P[3] > (H - Z) * 0.985) { box.classList.remove('ganz'); if (c) c.remove(); return; } // passt (fast) genau
      if (!c) { c = document.createElement('canvas'); c.className = 'fg'; c.setAttribute('aria-hidden', 'true'); box.insertBefore(c, img); }
      const quer = P[0] > P[1], frei = quer ? P[0] / W : P[1] / (H - Z); // freier Rand je Seite; die Foto-Kante geht auf den letzten Punkten sanft über
      box.style.setProperty('--rand', (frei * 100).toFixed(2) + '%'); box.style.setProperty('--zu', quer ? 'to right' : 'to bottom'); box.style.setProperty('--sanft', Math.min(18, frei * (quer ? bw : bh - zu) * 0.12).toFixed(1) + 'px');
      box.classList.add('ganz'); fotoReihe.push([img, W, H, P, c]); if (!fotoLaeuft) fotoWeiter();
    } catch { /* dann bleibt das Foto wie bisher */ }
  }
  window.lrFoto = { platz: fotoPlatz, grund: fotoGrund };
  document.addEventListener('load', (e) => { if (e.target.matches && e.target.matches(FOTO)) ganzesFoto(e.target); }, true);
  document.querySelectorAll(FOTO).forEach((i) => { if (i.complete) ganzesFoto(i); });

  const HEART = '<svg class="lr-i lr-hrt" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-9.5-9.2C1 7.4 2.8 4 6.1 4c2 0 3.3 1.1 4.1 2.4h1.6C12.6 5.1 14 4 16 4c3.3 0 5 3.4 3.5 6.8C19.5 15.4 12 20 12 20z"/></svg>';

  // ---------- Gewinnspiel: nur im Aktionszeitraum sichtbar ----------
  const GW_START = Date.parse('2027-01-05T00:00:00+01:00'), GW_END = Date.parse('2027-01-19T23:59:59+01:00');
  window.lrGw = {
    active: () => { const n = Date.now(); return n >= GW_START && n <= GW_END; },
    daysLeft: () => Math.max(0, Math.floor((GW_END - Date.now()) / 86400000))
  };
  if (window.lrGw.active() && page === 'index.html') {
    let hide = false; try { hide = localStorage.getItem('lr_gw_hide') === '2027'; } catch { /* egal */ }
    const head = document.querySelector('.lr-head');
    if (!hide && head) {
      const d = window.lrGw.daysLeft();
      const b = document.createElement('div');
      b.className = 'lr-gwbar'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Gewinnspiel');
      b.innerHTML = `<a href="gewinnspiel.html"><span class="lr-gw-dot" aria-hidden="true"></span><b>Gewinne AirPods Pro 3</b><span class="lr-gw-s">+ 2 × 50 € Gutschein · ${d >= 1 ? 'noch ' + d + (d === 1 ? ' Tag' : ' Tage') : 'nur noch heute'}</span><span class="lr-gw-go">Mitmachen<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></a><button type="button" aria-label="Hinweis ausblenden"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
      b.querySelector('button').addEventListener('click', () => { b.remove(); try { localStorage.setItem('lr_gw_hide', '2027'); } catch { /* egal */ } });
      head.insertAdjacentElement('afterend', b);
    }
  }

  // Breite der Bildlaufleiste (für Kopfbereiche über die volle Breite ohne seitliches Scrollen)
  const sbw = () => document.documentElement.style.setProperty('--sbw', (window.innerWidth - document.documentElement.clientWidth) + 'px');
  sbw(); window.addEventListener('resize', sbw); window.addEventListener('load', sbw);
  // Grüner Kopfbereich am PC: Blätter am Seitenrand (wie auf der Startseite)
  if (document.querySelector('.lr-band, .lx-head, .lx-hero') && !document.querySelector('.deko-wrap')) {
    const d = document.createElement('div');
    d.className = 'lr-deko'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<img src="deko-blatt-links.svg" alt="" class="l" /><img src="deko-blatt-rechts.svg" alt="" class="r" />';
    document.body.appendChild(d);
    document.body.classList.add('lr-has-band');
  }
  // Listen-Seiten: am PC volle Breite
  if (['favoriten.html', 'kategorien.html', 'search_results.html', 'gesuche.html', 'inserate.html', 'angebote_neueste.html', 'angebote_beliebte.html', 'mieten.html', 'vermieter-profil.html', 'agb.html', 'datenschutz.html', 'kontakt.html', 'hilfe-faq.html', 'mission.html', 'sicher-mieten.html', 'so-funktionierts.html', 'social-media.html', 'vermieter-tipps.html', 'vermieter-werden.html', 'verleiher.html', 'anlaesse.html', 'aushang.html', 'steuern-versicherung.html', 'gewinnspiel.html', 'buchungen.html', 'bewertungen.html', 'bewertung-schreiben.html', 'bearbeiten.html', '404.html'].includes(page)) document.body.classList.add('lr-wide');
  // Seiten mit eigener Suchleiste brauchen die Lupe oben nicht
  if (page === 'index.html' || page === '' || page === 'search_results.html') document.body.classList.add('lr-own-search');

  /* ---------- Menü ---------- */
  const nav = $('lr-nav');
  if (nav) {
    // PC: nur wenige Punkte in der Leiste. Handy/Tablet: aufgeräumtes Menü-Blatt (wird beim ersten Öffnen gebaut)
    nav.innerHTML = (loggedIn
      ? `<a href="kategorien.html" class="lr-dk lr-kat">Kategorien<svg class="lr-car" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></a>
         <a href="gesuche.html" class="lr-dk">Gesuche</a>
         <a href="hilfe-faq.html" class="lr-dk">Hilfe</a>`
      : `<a href="kategorien.html" class="lr-dk lr-kat">Kategorien<svg class="lr-car" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></a>
         <a href="gesuche.html" class="lr-dk">Gesuche</a>
         <a href="so-funktionierts.html" class="lr-dk">So funktioniert's</a>
         <a href="hilfe-faq.html" class="lr-dk">Hilfe</a>`)
      + '<div class="lr-sheet" id="lr-sheet"></div>';
    nav.querySelectorAll('a').forEach(a => {
      const h = (a.getAttribute('href') || '').split('?')[0].split('#')[0].toLowerCase();
      if (h && h === page) a.setAttribute('aria-current', 'page');
    });
    // Tipp auf einen Menüpunkt: Menü immer schließen (wichtig bei Sprüngen innerhalb derselben Seite, z. B. profil.html#einstellungen)
    nav.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || a.id === 'lr-logout' || !nav.classList.contains('lr-open')) return;
      nav.classList.remove('lr-open'); document.body.classList.remove('lr-menu-open');
      const tg = $('lr-toggle'); if (tg) tg.setAttribute('aria-expanded', 'false');
      try {
        const u = new URL(a.href, location.href);
        if (u.pathname === location.pathname && u.hash) {
          if (u.hash === location.hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
          setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 30);
        }
      } catch { /* egal */ }
    });
    nav.addEventListener('click', async (e) => {
      const out = e.target.closest('#lr-logout');
      if (!out) return;
      e.preventDefault();
      const old = $('logout-link');                 // Abmelden der Seite selbst, falls vorhanden
      if (old) { old.click(); return; }
      try { if (typeof sb !== 'undefined' && sb && sb.auth) await sb.auth.signOut(); } catch { /* egal */ }
      try { localStorage.removeItem('sb-flnjalgqtkqycsaymmbd-auth-token'); } catch { /* egal */ }
      location.href = 'index.html';
    });
  }

  let sheetBuilt = false;
  function buildSheet() {
    const box = $('lr-sheet'); if (!box || sheetBuilt) return;
    sheetBuilt = true;
    const I = (n) => (window.lrIcon ? window.lrIcon(n) : '');
    const chev = '<svg class="lr-sh-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
    const row = (href, icon, t, cls = '') => `<a href="${href}" class="${cls}"><span class="lr-sh-ic">${I(icon)}</span><span class="lr-sh-t">${t}</span>${chev}</a>`;
    const uid = (() => { try { const t = JSON.parse(localStorage.getItem('sb-flnjalgqtkqycsaymmbd-auth-token') || 'null'); return t && t.user && t.user.id; } catch { return null; } })();
    let name = ''; try { name = sessionStorage.getItem('lr_name_' + uid) || ''; } catch { /* egal */ }
    // Wer beim Stöbern „Registrieren“ antippt, kommt danach auf dieselbe Seite zurück
    const zurueck = /^(mietobjekt|vermieter-profil|search_results|gesuche|gewinnspiel|mieten|anlaesse|kategorien|angebote_\w+)\.html$/.test(page) ? '?redirect=' + here : '';
    const avImg = av && av.querySelector('img') ? `<img src="${av.querySelector('img').src}" alt="" />` : '';
    const ini = (name || 'Ich').split(/\s+/).map(w => w[0] || '').join('').slice(0, 2).toUpperCase();
    const head = loggedIn
      ? `<a class="lr-sh-me" href="profil.html"><span class="lr-sh-av">${avImg || ini.replace(/[<>&"]/g, '')}</span><span><b>${(name || 'Mein Profil').replace(/[<>&"]/g, '')}</b><small>Mein Profil ansehen</small></span>${chev}</a>`
      : `<div class="lr-sh-in"><b>Willkommen bei Locorent</b><span>Mieten statt kaufen, in deiner Nähe.</span><div><a class="lr-sh-btn" href="login.html?redirect=${here}">Einloggen</a><a class="lr-sh-btn alt" href="register.html${zurueck}">Registrieren</a></div></div>`;
    const main = loggedIn
      ? `<div class="lr-sh-g lr-sh-main"><h4>Menü</h4>${row('index.html', 'home', 'Start')}${row('nachrichten-inbox.html', 'chat', 'Nachrichten')}${row('favoriten.html', 'heart', 'Favoriten')}${row('inserate.html#neu', 'package', 'Inserat aufgeben')}</div>`
      : `<div class="lr-sh-g lr-sh-main"><h4>Menü</h4>${row('index.html', 'home', 'Start')}${row('inserate.html#neu', 'package', 'Inserat aufgeben')}</div>`;
    const discover = `<div class="lr-sh-g"><h4>Entdecken</h4>${row('kategorien.html', 'grid', 'Kategorien')}${row('anlaesse.html', 'clipboard', 'Was hast du vor?')}${row('gesuche.html', 'search', 'Gesuche')}${row('angebote_neueste.html', 'sparkles', 'Neu eingestellt')}${row('angebote_beliebte.html', 'star', 'Beliebt')}${window.lrGw && window.lrGw.active() ? row('gewinnspiel.html', 'gift', 'Gewinnspiel <em class="lr-sh-new">Live</em>') : ''}</div>`;
    const mine = loggedIn ? `<div class="lr-sh-g"><h4>Mein Bereich</h4>${row('buchungen.html', 'calendar', 'Meine Buchungen')}${row('profil.html#statistik', 'award', 'Statistik &amp; Abzeichen')}${row('profil.html#einstellungen', 'settings', 'Einstellungen')}</div>` : '';
    const rent = `<div class="lr-sh-g"><h4>Vermieten</h4>${row('vermieter-tipps.html', 'bulb', 'Tipps für Vermieter')}${row('aushang.html', 'qr', 'Aushang mit QR-Code')}${row('verleiher.html', 'building', 'Für Verleiher &amp; Vereine')}${row('steuern-versicherung.html', 'file', 'Steuern &amp; Versicherung')}</div>`;
    const help = `<div class="lr-sh-g"><h4>Hilfe &amp; Infos</h4>${row('so-funktionierts.html', 'info', 'So funktioniert’s')}${row('sicher-mieten.html', 'shield', 'Sicher mieten')}${row('hilfe-faq.html', 'help', 'Hilfe &amp; FAQ')}${row('kontakt.html', 'mail', 'Kontakt')}</div>`;
    const appRow = (window.lrInstalled && window.lrInstalled()) ? '' : `<button type="button" class="lr-sh-app" id="lr-sh-app"><span class="lr-sh-ic">${I('phone')}</span><span><b>Locorent als App installieren</b><small id="lr-sh-app-t">Mit Push-Mitteilungen bei neuen Nachrichten</small></span></button>`;
    const out = loggedIn ? `<a href="#" class="lr-sh-out" id="lr-logout">${I('logout')}Abmelden</a>` : '';
    box.innerHTML = head + main + discover + mine + rent + help + appRow + out;
    box.querySelectorAll('a[href]').forEach(a => {
      const h = (a.getAttribute('href') || '').split('?')[0].split('#')[0].toLowerCase();
      if (h && h === page && !a.classList.contains('lr-sh-me') && !(a.getAttribute('href') || '').includes('#')) a.setAttribute('aria-current', 'page');
    });
    const ap = $('lr-sh-app');
    if (ap) ap.addEventListener('click', async () => {
      const r = window.lrInstall ? await window.lrInstall() : 'menu';
      const t = $('lr-sh-app-t');
      if (r === 'ios') t.innerHTML = 'In Safari unten auf <b>Teilen</b> tippen, dann <b>„Zum Home-Bildschirm“</b>.';
      else if (r === 'menu') t.innerHTML = 'Im Browser-Menü (⋮) auf <b>„App installieren“</b> bzw. <b>„Zum Startbildschirm“</b> tippen.';
      else if (r === 'ok') ap.remove();
    });
  }

  const toggle = $('lr-toggle');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      buildSheet();
      const open = nav.classList.toggle('lr-open');
      document.body.classList.toggle('lr-menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    });
    document.addEventListener('click', (e) => {
      if (nav.classList.contains('lr-open') && !nav.contains(e.target) && !toggle.contains(e.target)) {
        nav.classList.remove('lr-open'); document.body.classList.remove('lr-menu-open'); toggle.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('lr-open')) { nav.classList.remove('lr-open'); document.body.classList.remove('lr-menu-open'); toggle.setAttribute('aria-expanded', 'false'); toggle.focus(); }
    });
  }

  /* ---------- Knöpfe je nach Login ---------- */
  const cta = $('lr-cta');
  const av = $('lr-avatar');
  const tAdd = $('lr-tab-add'), tProf = $('lr-tab-profile');
  if (loggedIn) {
    if (cta) cta.href = 'inserate.html#neu';
    if (tAdd) tAdd.href = 'inserate.html#neu';
    if (tProf) tProf.href = 'profil.html';
    if (av) { av.href = 'profil.html'; av.setAttribute('aria-label', 'Mein Profil'); }
  } else if (av) {
    av.href = 'login.html?redirect=' + here;
    av.classList.add('lr-login');
    av.insertAdjacentHTML('beforeend', '<span class="lr-login-t">Einloggen</span>');
    if (tProf) tProf.href = av.href;
  }

  /* ---------- Profil-Menü am PC: Klick aufs Profilbild öffnet alle Profil-Punkte ---------- */
  const wide = window.matchMedia('(min-width: 1025px)');
  let pmenu = null;
  const ic = (n) => (window.lrIcon ? window.lrIcon(n) : '');
  function buildPmenu() {
    pmenu = document.createElement('div');
    pmenu.className = 'lr-pmenu'; pmenu.id = 'lr-pmenu'; pmenu.setAttribute('role', 'menu'); pmenu.hidden = true;
    let name = '';
    try { name = sessionStorage.getItem('lr_name_' + userId) || ''; } catch { /* egal */ }
    const item = (href, icon, label, extra = '') => `<a role="menuitem" href="${href}"${extra}>${ic(icon)}<span>${label}</span></a>`;
    pmenu.innerHTML = `
      <a class="lr-pm-head" role="menuitem" href="profil.html"><span class="lr-pm-av" aria-hidden="true">${av.innerHTML}</span><span><b id="lr-pm-name">${name ? name.replace(/[<>&"]/g, '') : 'Mein Profil'}</b><small>Profil ansehen &amp; bearbeiten</small></span></a>
      <div class="lr-pm-hint" id="lr-pm-hint" hidden></div>
      <div class="lr-pm-sep"></div>
      ${item('inserate.html', 'package', 'Meine Inserate')}
      ${item('buchungen.html', 'calendar', 'Meine Buchungen')}
      ${item('nachrichten-inbox.html', 'chat', 'Nachrichten')}
      ${item('favoriten.html', 'heart', 'Favoriten')}
      ${item('profil.html#gesuche', 'search', 'Meine Gesuche')}
      ${item('profil.html#statistik', 'award', 'Statistik &amp; Abzeichen')}
      <div class="lr-pm-sep"></div>
      ${item('profil.html#einstellungen', 'settings', 'Einstellungen')}
      ${item('profil.html#konto', 'lock', 'Konto &amp; Daten')}
      ${item('hilfe-faq.html', 'info', 'Hilfe &amp; Support')}
      <div class="lr-pm-sep"></div>
      <a role="menuitem" href="#" class="lr-pm-out" id="lr-pm-out">${ic('logout')}<span>Abmelden</span></a>`;
    av.parentElement.appendChild(pmenu);
    if (window.lrPaintDotHint) window.lrPaintDotHint();
    pmenu.querySelectorAll('a[href]').forEach(a => {
      const h = a.getAttribute('href').split('#')[0].toLowerCase();
      if (h === page && !a.getAttribute('href').includes('#') && !a.classList.contains('lr-pm-head')) a.setAttribute('aria-current', 'page');
    });
    pmenu.querySelector('#lr-pm-out').addEventListener('click', (e) => { e.preventDefault(); closePm(); const o = $('lr-logout'); if (o) o.click(); });
    pmenu.addEventListener('click', (e) => { if (e.target.closest('a[href]:not(#lr-pm-out)')) closePm(); });
  }
  function openPm() { if (!pmenu) buildPmenu(); pmenu.hidden = false; av.setAttribute('aria-expanded', 'true'); const f = pmenu.querySelector('a'); if (f) f.focus(); }
  function closePm() { if (pmenu && !pmenu.hidden) { pmenu.hidden = true; av.setAttribute('aria-expanded', 'false'); } }
  if (loggedIn && av) {
    av.setAttribute('aria-haspopup', 'menu'); av.setAttribute('aria-expanded', 'false');
    av.addEventListener('click', (e) => {
      if (!wide.matches) return;                     // Handy: einfach zum Profil
      e.preventDefault();
      if (pmenu && !pmenu.hidden) closePm(); else openPm();
    });
    document.addEventListener('click', (e) => { if (pmenu && !pmenu.hidden && !pmenu.contains(e.target) && !av.contains(e.target)) closePm(); });
    document.addEventListener('keydown', (e) => {
      if (!pmenu || pmenu.hidden) return;
      if (e.key === 'Escape') { closePm(); av.focus(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const items = [...pmenu.querySelectorAll('a')]; const i = items.indexOf(document.activeElement);
        items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
      }
    });
    wide.addEventListener ? wide.addEventListener('change', closePm) : wide.addListener(closePm);
  }


  /* ---------- Kategorien-Menü am PC (Maus über „Kategorien“) ---------- */
  const CATS = [['audio-dj-equipment', 'Audio & DJ-Equipment', 'headphones'], ['auto-suv', 'Auto & SUV', 'car'], ['baby-kind', 'Baby & Kind', 'baby'],
    ['basteln-diy', 'Basteln & DIY', 'scissors'], ['beauty-wellness', 'Beauty & Wellness', 'spa'], ['boote-wassersport', 'Boote & Wassersport', 'wave'],
    ['camping-wandern', 'Camping & Wandern', 'tent'], ['computer-laptops', 'Computer & Laptops', 'laptop'], ['drohnen-modellbau', 'Drohnen & Modellbau', 'drone'],
    ['event-partyausstattung', 'Event- & Partyausstattung', 'party'], ['fahrrad-ebike', 'Fahrrad & E-Bike', 'bike'], ['fitnessgeraete', 'Fitnessgeräte', 'dumbbell'],
    ['foto-film-kameraequipment', 'Foto, Film & Kamera', 'camera'], ['gaming-unterhaltung', 'Gaming & Unterhaltung', 'game'], ['garten-aussenbereich', 'Garten & Außenbereich', 'leaf'],
    ['haushalt-kueche', 'Haushalt & Küche', 'pan'], ['mode-accessoires', 'Mode & Accessoires', 'shirt'], ['motorrad-roller', 'Motorrad & Roller', 'bikeMotor'],
    ['musikinstrumente', 'Musikinstrumente', 'guitar'], ['praesentation-workshop', 'Präsentation & Workshop', 'projector'], ['raeume-flaechen', 'Räume & Flächen', 'building'],
    ['reise-urlaub', 'Reise & Urlaub', 'suitcase'], ['smartphones-tablets', 'Smartphones & Tablets', 'phone'], ['spiele-buecher-filme', 'Spiele, Bücher & Filme', 'dice'],
    ['sport', 'Sport', 'ball'], ['tierbedarf', 'Tierbedarf', 'paw'], ['transport-umzug', 'Transport & Umzug', 'van'], ['werkzeuge-maschinen', 'Werkzeuge & Maschinen', 'wrench'],
    ['wintersport', 'Wintersport', 'ski'], ['wohnmobil-camper', 'Wohnmobil & Camper', 'van'], ['sonstiges', 'Sonstiges', 'package']];
  const katLink = nav && nav.querySelector('a[href="kategorien.html"]');
  const bar = document.querySelector('.lr-bar');
  if (katLink && bar) {
    let mega = null, tOpen = 0, tClose = 0;
    const build = () => {
      mega = document.createElement('div');
      mega.className = 'lr-mega'; mega.id = 'lr-mega'; mega.hidden = true;
      mega.innerHTML = `<div class="lr-mega-grid">${CATS.map(([k, l, i]) => `<a href="search_results.html?category=${k}">${window.lrIcon ? window.lrIcon(i) : ''}<span>${l.replace(/&/g, '&amp;')}</span></a>`).join('')}</div>
        <div class="lr-mega-foot"><a href="kategorien.html">Alle Kategorien mit Fotos →</a><a href="anlaesse.html">Checklisten: Was hast du vor? →</a><a href="gesuche.html">Nichts dabei? Gesuch aufgeben →</a></div>`;
      bar.appendChild(mega);
      mega.addEventListener('mouseenter', () => clearTimeout(tClose));
      mega.addEventListener('mouseleave', () => { tClose = setTimeout(close, 220); });
    };
    const open = () => { if (!wideNav.matches) return; if (!mega) build(); clearTimeout(tClose); mega.hidden = false; katLink.setAttribute('aria-expanded', 'true'); };
    const close = () => { if (mega && !mega.hidden) { mega.hidden = true; katLink.setAttribute('aria-expanded', 'false'); } };
    const wideNav = window.matchMedia('(min-width: 1025px)');
    katLink.setAttribute('aria-haspopup', 'true'); katLink.setAttribute('aria-expanded', 'false'); katLink.setAttribute('aria-controls', 'lr-mega');
    katLink.addEventListener('mouseenter', () => { clearTimeout(tClose); tOpen = setTimeout(open, 120); });
    katLink.addEventListener('mouseleave', () => { clearTimeout(tOpen); tClose = setTimeout(close, 260); });
    katLink.addEventListener('click', (e) => { if (!wideNav.matches) return; e.preventDefault(); (mega && !mega.hidden) ? close() : open(); });
    document.addEventListener('click', (e) => { if (mega && !mega.hidden && !mega.contains(e.target) && !katLink.contains(e.target)) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && mega && !mega.hidden) { close(); katLink.focus(); } });
    wideNav.addEventListener ? wideNav.addEventListener('change', close) : wideNav.addListener(close);
  }

  /* ---------- Glocke: was gerade zu tun ist + roter Punkt am Profilbild ---------- */
  const bell = document.createElement('button');
  if (loggedIn && av) {
    bell.type = 'button'; bell.className = 'lr-icon lr-bell'; bell.id = 'lr-bell';
    let dkHolder = null;
    if (!$('lr-ifav')) {
      const mk = (id, href, label, d) => `<a class="lr-icon lr-dkic" id="${id}" href="${href}" aria-label="${label}" title="${label}"><svg class="lr-i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg></a>`;
      const holder = document.createElement('span'); holder.className = 'lr-dkicons';
      holder.innerHTML = mk('lr-ifav', 'favoriten.html', 'Favoriten', '<path d="M12 20s-7.5-4.6-9.2-9.2C1.6 7.4 3.8 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.2 0 5.4 2.9 4.2 6.3C19.5 15.4 12 20 12 20z"/>')
        + mk('lr-imsg', 'nachrichten-inbox.html', 'Nachrichten', '<path d="M4 18.5V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8z"/>');
      holder.querySelectorAll('a').forEach(a => { if (a.getAttribute('href') === page) a.setAttribute('aria-current', 'page'); });
      dkHolder = holder;
    }
    bell.setAttribute('aria-label', 'Hinweise'); bell.setAttribute('aria-haspopup', 'true'); bell.setAttribute('aria-expanded', 'false');
    bell.innerHTML = '<svg class="lr-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>';
    const cta2 = $('lr-cta');
    (cta2 || av).parentElement.insertBefore(bell, cta2 || av);
    if (dkHolder) bell.parentElement.insertBefore(dkHolder, bell);
    const box = document.createElement('div');
    box.className = 'lr-bellbox'; box.id = 'lr-bellbox'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Hinweise');
    box.innerHTML = '<p class="lr-bb-h">Hinweise</p><div class="lr-bb-list"><p class="lr-bb-empty">Wird geladen …</p></div>';
    bell.parentElement.appendChild(box);
    const setOpen = (o) => { box.hidden = !o; bell.setAttribute('aria-expanded', String(o)); if (o) { closePm(); const f = box.querySelector('a'); if (f) f.focus(); } };
    bell.addEventListener('click', (e) => { e.stopPropagation(); setOpen(box.hidden); });
    document.addEventListener('click', (e) => { if (!box.hidden && !box.contains(e.target) && !bell.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) { setOpen(false); bell.focus(); } });
    av.addEventListener('click', () => setOpen(false));

    const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    function paint(items, profileTodo) {
      const n = items.reduce((a, it) => a + (it.n || 1), 0);
      let b = bell.querySelector('.lr-bell-n');
      if (n) { if (!b) { b = document.createElement('span'); b.className = 'lr-bell-n'; bell.appendChild(b); } b.textContent = n > 9 ? '9+' : n; }
      else if (b) b.remove();
      bell.setAttribute('aria-label', n ? `Hinweise: ${n} offen` : 'Hinweise: nichts offen');
      const all = items.concat(profileTodo);
      box.querySelector('.lr-bb-list').innerHTML = all.length
        ? all.map(it => `<a href="${esc(it.href)}" class="lr-bb-it${it.hot ? ' hot' : ''}">${window.lrIcon ? window.lrIcon(it.icon) : ''}<span><b>${esc(it.t)}</b><small>${esc(it.s || '')}</small></span></a>`).join('')
        : '<p class="lr-bb-empty">Alles erledigt – gerade ist nichts zu tun.</p>';
      // Roter Punkt am Profilbild und am Profil-Symbol unten: Anfrage wartet oder Profil unvollständig
      const req = items.filter(i => i.kind === 'anfrage');
      const why = (req.length ? [{ t: req.length === 1 ? '1 Buchungsanfrage wartet' : req.length + ' Buchungsanfragen warten', s: 'Bitte zusagen oder ablehnen', href: 'buchungen.html' }] : []).concat(profileTodo.map(t => ({ t: t.t, s: t.s, href: t.href })));
      const dot = why.length > 0;
      window.__lrDotWhy = why;
      [av, $('lr-tab-profile')].forEach(el => {
        if (!el) return;
        let d = el.querySelector('.lr-pdot');
        if (dot && !d) { d = document.createElement('span'); d.className = 'lr-pdot'; d.setAttribute('aria-hidden', 'true'); el.appendChild(d); }
        if (!dot && d) d.remove();
        if (el === av) { if (dot) el.title = 'Mein Profil – ' + why.map(w => w.t).join(', '); else el.removeAttribute('title'); }
        if (el.id === 'lr-tab-profile') el.setAttribute('aria-label', dot ? 'Profil, Hinweis: ' + why.map(w => w.t).join(', ') : 'Profil');
      });
      window.lrPaintDotHint();
    }
    window.lrPaintDotHint = () => {
      const h = $('lr-pm-hint'); if (!h) return;
      const why = window.__lrDotWhy || [];
      h.hidden = !why.length;
      h.innerHTML = why.map(w => `<a role="menuitem" href="${esc(w.href)}"><i class="lr-pm-rd" aria-hidden="true"></i><span><b>${esc(w.t)}</b><small>${esc(w.s || '')}</small></span></a>`).join('');
    };
    window.addEventListener('load', async () => {
      if (typeof sb === 'undefined' || !sb || !sb.from) { paint([], []); return; }
      const today = new Date(); today.setHours(12, 0, 0, 0);
      const tom = new Date(today); tom.setDate(today.getDate() + 1);
      const T = iso(today), M = iso(tom);
      const items = [], todo = [];
      try {
        const [bk, ro, pr, ms] = await Promise.all([
          sb.from('bookings').select('id, listing_title, owner_id, renter_id, status, date_from, date_to').or(`owner_id.eq.${userId},renter_id.eq.${userId}`).in('status', ['angefragt', 'bestaetigt', 'uebergeben']).limit(100),
          sb.rpc('review_open').then(r => r, () => ({ data: [] })),
          sb.from('profiles').select('name, city, avatar_url').eq('id', userId).maybeSingle(),
          sb.from('messages').select('listing_id, sender_id, receiver_id, created_at').or(`sender_id.eq.${userId},receiver_id.eq.${userId}`).order('created_at', { ascending: false }).limit(400)
        ]);
        // Unterhaltungen, in denen die letzte Nachricht vom Gegenüber kommt (archivierte nicht mitzählen)
        let arch = {}; try { arch = JSON.parse(localStorage.getItem('locorent_archived_' + userId) || '{}') || {}; } catch { /* egal */ }
        const seen = new Set(); let waiting = 0;
        (ms && !ms.error && Array.isArray(ms.data) ? ms.data : []).forEach(m => {
          const other = m.sender_id === userId ? m.receiver_id : m.sender_id, key = `${m.listing_id}_${other}`;
          if (seen.has(key)) return; seen.add(key);
          if (m.sender_id !== userId && !(arch[key] !== undefined && arch[key] >= new Date(m.created_at).getTime())) waiting++;
        });
        window.__lrWaiting = waiting;
        (bk && !bk.error && Array.isArray(bk.data) ? bk.data : []).forEach(b => {
          const title = b.listing_title || 'Miete', own = b.owner_id === userId;
          const from = String(b.date_from || '').slice(0, 10), to = String(b.date_to || '').slice(0, 10);
          if (b.status === 'angefragt' && own && (!to || to >= T)) items.push({ kind: 'anfrage', hot: true, icon: 'calendar', t: 'Neue Anfrage: ' + title, s: 'Bitte zusagen oder ablehnen', href: 'buchungen.html' });
          if (b.status === 'bestaetigt' && from === T) items.push({ icon: 'handshake', t: 'Übergabe heute: ' + title, s: own ? 'Du gibst heute ab' : 'Du holst heute ab', href: 'buchungen.html' });
          if (b.status === 'bestaetigt' && from === M) items.push({ icon: 'handshake', t: 'Übergabe morgen: ' + title, s: 'Denk ans Übergabeprotokoll', href: 'buchungen.html' });
          if (b.status === 'uebergeben' && to && to < T) items.push({ hot: true, icon: 'alert', t: 'Rückgabe überfällig: ' + title, s: own ? 'Frag nach, wann es zurückkommt' : 'Bitte zurückgeben', href: 'buchungen.html' });
          if (b.status === 'uebergeben' && to === T) items.push({ icon: 'repeat', t: 'Rückgabe heute: ' + title, s: own ? 'Du bekommst es heute zurück' : 'Bitte heute zurückgeben', href: 'buchungen.html' });
        });
        (ro && Array.isArray(ro.data) ? ro.data : []).filter(o => o.my_rating == null).forEach(o => items.push({ icon: 'star', t: 'Bewerte deine Miete: ' + (o.listing_title || 'Miete'), s: o.ends ? 'Noch bis ' + new Date(o.ends + 'T12:00:00').toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) : '', href: 'buchungen.html' }));
        const p = pr && !pr.error ? await window.lrKonto.profil(sb, pr.data) : pr && pr.data;
        const miss = p ? [!(p.name || '').trim() && 'Name', !(p.city || '').trim() && 'Ort'].filter(Boolean) : [];
        if (miss.length) todo.push({ icon: 'user', t: 'Profil vervollständigen', s: miss.join(' und ') + (miss.length > 1 ? ' fehlen' : ' fehlt') + ' noch – sonst kannst du keine Nachrichten schreiben', href: 'profil.html#profil' });
        else if (p && !p.avatar_url) todo.push({ icon: 'camera', t: 'Profilbild hinzufügen', s: 'Mit Foto bekommst du mehr Anfragen', href: 'profil.html#profil' });
        // Gewerbe-Angaben abgelehnt (SQL Gewerbe-Prüfung; fehlt es, einfach ohne)
        const bz = await sb.from('profiles').select('account_type, biz_status, biz_note').eq('id', userId).maybeSingle().then(r => r, () => ({}));
        if (bz && bz.data && bz.data.account_type === 'gewerblich' && bz.data.biz_status === 'abgelehnt') todo.push({ hot: true, icon: 'alert', t: 'Gewerbe-Angaben prüfen', s: (bz.data.biz_note ? bz.data.biz_note + ' – ' : '') + 'bitte korrigieren und neu speichern', href: 'profil.html#profil' });
      } catch { /* nur Hinweise */ }
      const unread = document.querySelector('.lr-head .lr-badge');
      const un = unread ? parseInt(unread.dataset.n, 10) || 0 : 0;
      const wt = window.__lrWaiting || 0;
      if (wt > 0) items.unshift({ n: wt, hot: true, icon: 'chat', t: wt === 1 ? '1 Unterhaltung wartet auf deine Antwort' : wt + ' Unterhaltungen warten auf deine Antwort', s: (un ? (un === 1 ? '1 davon ungelesen · ' : un + ' Nachrichten ungelesen · ') : '') + 'Schnelle Antworten bringen mehr Vermietungen', href: 'nachrichten-inbox.html' });
      else if (un > 0) items.unshift({ n: un, icon: 'chat', t: un === 1 ? '1 ungelesene Nachricht' : un + ' ungelesene Nachrichten', s: 'Antworte schnell, das bringt mehr Vermietungen', href: 'nachrichten-inbox.html' });
      paint(items, todo);
    });
  }

  // Profilbild oben rechts: einmal pro Sitzung laden, dann aus dem Zwischenspeicher
  function showAvatar(url) {
    if (!av || !/^https:\/\//.test(url || '')) return;
    const img = new Image();
    img.alt = ''; img.src = url;
    img.addEventListener('load', () => { av.innerHTML = ''; av.appendChild(img); const pa = document.querySelector('.lr-pm-av'); if (pa) pa.innerHTML = img.outerHTML; }, { once: true });
  }
  if (loggedIn && av && userId) {
    let cached = null;
    try { cached = sessionStorage.getItem('lr_avatar_' + userId); } catch { /* egal */ }
    if (cached !== null) showAvatar(cached);
    else window.addEventListener('load', async () => {
      try {
        if (typeof sb === 'undefined' || !sb || !sb.from) return;
        const q = await sb.from('profiles').select('avatar_url, name, city').eq('id', userId).maybeSingle();
        const data = q.error ? q.data : await window.lrKonto.profil(sb, q.data);
        try { sessionStorage.setItem('lr_pc_' + userId, data && data.name && data.city ? '1' : '0'); } catch { /* egal */ }
        const u = (data && data.avatar_url) || '';
        try { sessionStorage.setItem('lr_avatar_' + userId, u); if (data && data.name) sessionStorage.setItem('lr_name_' + userId, String(data.name).split(' ')[0]); } catch { /* egal */ }
        const pn = $('lr-pm-name'); if (pn && data && data.name) pn.textContent = String(data.name).split(' ')[0];
        showAvatar(u);
      } catch { /* nur Optik */ }
    });
  }

  /* ---------- Push-Mitteilungen: Helfer laden (für Einstellungen und zum Abmelden fremder Geräte) ---------- */
  if (!document.querySelector('script[src^="push.js"]')) { const ps = document.createElement('script'); ps.src = 'push.js'; ps.defer = true; document.head.appendChild(ps); }

  /* ---------- Untere Leiste ---------- */
  const tabs = document.querySelector('.lr-tabbar');
  if (tabs) {
    document.body.classList.add('lr-tabs');
    tabs.querySelectorAll('a').forEach(a => {
      const h = (a.getAttribute('href') || '').split('?')[0].split('#')[0].toLowerCase();
      if (h === page && !a.classList.contains('lr-add')) a.setAttribute('aria-current', 'page');
    });
  }

  // Ungelesene Nachrichten: pwa.js malt die Zahl in den Kopfzeilen-Link, wir spiegeln sie
  function mirror() {
    const src = document.querySelector('.lr-head .lr-badge');
    const n = src ? src.dataset.n : '';
    const tab = $('lr-tab-msg');
    if (tab) {
      let b = tab.querySelector('.lr-tb');
      if (n) { if (!b) { b = document.createElement('span'); b.className = 'lr-tb'; b.setAttribute('aria-hidden', 'true'); tab.appendChild(b); } if (b.textContent !== n) b.textContent = n; }
      else if (b) b.remove();
    }
    if (toggle) {
      let d = toggle.querySelector('.lr-dot2');
      if (n) { if (!d) { d = document.createElement('span'); d.className = 'lr-dot2'; d.setAttribute('aria-hidden', 'true'); toggle.appendChild(d); } if (d.textContent !== n) d.textContent = n; }
      else if (d) d.remove();
    }
  }
  const head = document.querySelector('.lr-head');
  if (head) new MutationObserver(mirror).observe(head, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-n'] });

  const y = $('lr-year');
  if (y) y.textContent = new Date().getFullYear();
})();
