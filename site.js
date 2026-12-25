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

  const HEART = '<svg class="lr-i lr-hrt" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-9.5-9.2C1 7.4 2.8 4 6.1 4c2 0 3.3 1.1 4.1 2.4h1.6C12.6 5.1 14 4 16 4c3.3 0 5 3.4 3.5 6.8C19.5 15.4 12 20 12 20z"/></svg>';

  // Breite der Bildlaufleiste (für Kopfbereiche über die volle Breite ohne seitliches Scrollen)
  const sbw = () => document.documentElement.style.setProperty('--sbw', (window.innerWidth - document.documentElement.clientWidth) + 'px');
  sbw(); window.addEventListener('resize', sbw); window.addEventListener('load', sbw);
  // Grüner Kopfbereich am PC: Blätter am Seitenrand (wie auf der Startseite)
  if (document.querySelector('.lr-band') && !document.querySelector('.deko-wrap')) {
    const d = document.createElement('div');
    d.className = 'lr-deko'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<img src="deko-blatt-links.svg" alt="" class="l" /><img src="deko-blatt-rechts.svg" alt="" class="r" />';
    document.body.appendChild(d);
    document.body.classList.add('lr-has-band');
  }
  // Listen-Seiten: am PC volle Breite
  if (['favoriten.html', 'kategorien.html', 'search_results.html', 'gesuche.html', 'inserate.html', 'angebote_neueste.html', 'angebote_beliebte.html', 'mieten.html', 'vermieter-profil.html', 'agb.html', 'datenschutz.html', 'kontakt.html', 'hilfe-faq.html', 'mission.html', 'sicher-mieten.html', 'so-funktionierts.html', 'social-media.html', 'vermieter-tipps.html', 'vermieter-werden.html', 'gewinnspiel.html', 'buchungen.html', 'bewertungen.html', 'bewertung-schreiben.html', 'bearbeiten.html', '404.html'].includes(page)) document.body.classList.add('lr-wide');
  // Seiten mit eigener Suchleiste brauchen die Lupe oben nicht
  if (page === 'index.html' || page === '' || page === 'search_results.html') document.body.classList.add('lr-own-search');

  /* ---------- Menü ---------- */
  const nav = $('lr-nav');
  if (nav) {
    nav.innerHTML = loggedIn
      ? `<a href="index.html" class="lr-tb">Start</a>
         <a href="profil.html" class="lr-m lr-tb">Profil</a>
         <a href="nachrichten-inbox.html" class="lr-tb">Nachrichten</a>
         <a href="favoriten.html" class="lr-tb">Favoriten</a>
         <a href="inserate.html" class="lr-m lr-tb">Inserate <span class="lr-plus" aria-hidden="true">+</span></a>
         <a href="buchungen.html" class="lr-m">Meine Buchungen</a>
         <a href="gesuche.html">Gesuche</a>
         <a href="kategorien.html">Kategorien</a>
         <a href="hilfe-faq.html">Hilfe</a>
         <a href="#" class="lr-m" id="lr-logout">Logout</a>`
      : `<a href="index.html" class="lr-tb">Start</a>
         <a href="kategorien.html">Kategorien</a>
         <a href="hilfe-faq.html">Hilfe</a>
         <a href="so-funktionierts.html">So funktioniert's</a>
         <a href="gesuche.html">Gesuche</a>
         <a href="login.html?redirect=${here}" class="lr-m">Einloggen</a>
         <a href="register.html" class="lr-m">Registrieren</a>`;
    nav.querySelectorAll('a').forEach(a => {
      const h = (a.getAttribute('href') || '').split('?')[0].split('#')[0].toLowerCase();
      if (h && h === page) a.setAttribute('aria-current', 'page');
    });
    const out = $('lr-logout');
    if (out) out.addEventListener('click', async (e) => {
      e.preventDefault();
      const old = $('logout-link');                 // Abmelden der Seite selbst, falls vorhanden
      if (old) { old.click(); return; }
      try { if (typeof sb !== 'undefined' && sb && sb.auth) await sb.auth.signOut(); } catch { /* egal */ }
      try { localStorage.removeItem('sb-flnjalgqtkqycsaymmbd-auth-token'); } catch { /* egal */ }
      location.href = 'index.html';
    });
  }

  const toggle = $('lr-toggle');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('lr-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    });
    document.addEventListener('click', (e) => {
      if (nav.classList.contains('lr-open') && !nav.contains(e.target) && !toggle.contains(e.target)) {
        nav.classList.remove('lr-open'); toggle.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('lr-open')) { nav.classList.remove('lr-open'); toggle.setAttribute('aria-expanded', 'false'); toggle.focus(); }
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
        <div class="lr-mega-foot"><a href="kategorien.html">Alle Kategorien mit Fotos ansehen →</a><a href="gesuche.html">Nichts dabei? Gesuch aufgeben →</a></div>`;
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
    bell.setAttribute('aria-label', 'Hinweise'); bell.setAttribute('aria-haspopup', 'true'); bell.setAttribute('aria-expanded', 'false');
    bell.innerHTML = '<svg class="lr-i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/></svg>';
    const cta2 = $('lr-cta');
    (cta2 || av).parentElement.insertBefore(bell, cta2 || av);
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
        const p = pr && pr.data;
        const miss = p ? [!(p.name || '').trim() && 'Name', !(p.city || '').trim() && 'Ort'].filter(Boolean) : [];
        if (miss.length) todo.push({ icon: 'user', t: 'Profil vervollständigen', s: miss.join(' und ') + (miss.length > 1 ? ' fehlen' : ' fehlt') + ' noch – sonst kannst du keine Nachrichten schreiben', href: 'profil.html#profil' });
        else if (p && !p.avatar_url) todo.push({ icon: 'camera', t: 'Profilbild hinzufügen', s: 'Mit Foto bekommst du mehr Anfragen', href: 'profil.html#profil' });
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
        const { data } = await sb.from('profiles').select('avatar_url, name, city').eq('id', userId).maybeSingle();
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
