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

  /* ---------- Menü ---------- */
  const nav = $('lr-nav');
  if (nav) {
    nav.innerHTML = loggedIn
      ? `<a href="index.html">Start</a>
         <a href="profil.html">Profil</a>
         <a href="nachrichten-inbox.html">Nachrichten</a>
         <a href="favoriten.html">Favoriten ${HEART}</a>
         <a href="inserate.html">Inserate <span class="lr-plus" aria-hidden="true">+</span></a>
         <a href="buchungen.html">Buchungen</a>
         <a href="gesuche.html" class="lr-m">Gesuche</a>
         <a href="kategorien.html" class="lr-m">Kategorien</a>
         <a href="#" class="lr-m" id="lr-logout">Logout</a>`
      : `<a href="index.html">Start</a>
         <a href="kategorien.html">Kategorien</a>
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
    if (tProf) tProf.href = av.href;
  }

  // Profilbild oben rechts: einmal pro Sitzung laden, dann aus dem Zwischenspeicher
  function showAvatar(url) {
    if (!av || !/^https:\/\//.test(url || '')) return;
    const img = new Image();
    img.alt = ''; img.src = url;
    img.addEventListener('load', () => { av.innerHTML = ''; av.appendChild(img); }, { once: true });
  }
  if (loggedIn && av && userId) {
    let cached = null;
    try { cached = sessionStorage.getItem('lr_avatar_' + userId); } catch { /* egal */ }
    if (cached !== null) showAvatar(cached);
    else window.addEventListener('load', async () => {
      try {
        if (typeof sb === 'undefined' || !sb || !sb.from) return;
        const { data } = await sb.from('profiles').select('avatar_url').eq('id', userId).maybeSingle();
        const u = (data && data.avatar_url) || '';
        try { sessionStorage.setItem('lr_avatar_' + userId, u); } catch { /* egal */ }
        showAvatar(u);
      } catch { /* nur Optik */ }
    });
  }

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
