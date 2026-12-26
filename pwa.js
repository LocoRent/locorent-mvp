// Locorent als App: Service Worker anmelden und dezent anbieten, Locorent auf den Startbildschirm zu legen.
(() => {
  // Tablets: Bis 1000 px Breite passt das Menü nicht in eine Zeile, dann wie am Handy über ☰ öffnen
  try {
    const css = document.createElement('style');
    css.textContent = '@media (min-width: 761px) and (max-width: 1000px) {'
      + ' header.site .bar { flex-wrap: wrap; }'
      + ' #nav-toggle { display: block !important; }'
      + ' nav#nav-links { display: none !important; width: 100%; flex-direction: column; align-items: stretch; padding-bottom: 0.5rem; }'
      + ' nav#nav-links.show { display: flex !important; }'
      + ' nav#nav-links a { padding: 0.75rem 1rem; } }';
    document.head.appendChild(css);
  } catch { /* egal */ }
  // Anonyme Besucherzählung ohne Cookies: gezählt wird nur pro Tag, welche Seite, woher (z. B. Instagram)
  // und ob Handy oder PC. Nichts wird auf dem Gerät gespeichert, keine IP, kein Profil.
  try {
    const ua = navigator.userAgent || '';
    let off = false;
    try { off = localStorage.getItem('locorent_no_stats') === '1'; } catch { /* egal */ } // nur im Admin-Bereich gesetzt
    const live = location.protocol === 'https:' && /(^|\.)locorent\.de$/.test(location.hostname);
    if (live && !off && !navigator.webdriver && !/bot|crawl|spider|slurp|lighthouse|headless|preview|facebookexternalhit|whatsapp\//i.test(ua)) {
      const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
      const q = new URLSearchParams(location.search);
      let ref = '';
      try { ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch { /* egal */ }
      const internal = /(^|\.)locorent\.de$/.test(ref);
      const tag = (q.get('quelle') || q.get('utm_source') || '').toLowerCase();
      let src;
      if (tag) src = /insta|^ig$/.test(tag) ? 'instagram' : /face|^fb$/.test(tag) ? 'facebook' : /whats|^wa$/.test(tag) ? 'whatsapp'
        : /tiktok/.test(tag) ? 'tiktok' : /qr|aushang|flyer/.test(tag) ? 'qr' : /mail|news/.test(tag) ? 'email' : 'andere';
      else if (internal) src = 'intern';
      else if (!ref) src = 'direkt';
      else if (/instagram\.com$/.test(ref)) src = 'instagram';
      else if (/(facebook\.com|fb\.com|fb\.me)$/.test(ref)) src = 'facebook';
      else if (/whatsapp\.(com|net)$/.test(ref)) src = 'whatsapp';
      else if (/tiktok\.com$/.test(ref)) src = 'tiktok';
      else if (/(^|\.)google\.[a-z.]+$/.test(ref)) src = 'google';
      else if (/(bing\.com|duckduckgo\.com|ecosia\.org|yahoo\.com|startpage\.com|qwant\.com|web\.de|gmx\.net|t-online\.de)$/.test(ref)) src = 'andere-suche';
      else src = 'andere';
      const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZsbmphbGdxdGtxeWNzYXltbWJkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg4NTkwOTAsImV4cCI6MjA2NDQzNTA5MH0.pPDeWCrjDrOGeHVJy5YmMQFYUGl7nvAyx3uxhQYNH_Q';
      fetch('https://flnjalgqtkqycsaymmbd.supabase.co/rest/v1/rpc/track', {
        method: 'POST', keepalive: true,
        headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_path: page, p_source: src, p_device: /mobi|android|iphone|ipad/i.test(ua) ? 'mobil' : 'desktop', p_entry: !internal })
      }).catch(() => {});
    }
  } catch { /* Zählung ist nie wichtiger als die Seite */ }

  // Hinweis-Banner aus dem Admin-Bereich (wird höchstens alle 10 Minuten neu geladen)
  (async () => {
    try {
      const SB = 'https://flnjalgqtkqycsaymmbd.supabase.co';
      const AK = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZsbmphbGdxdGtxeWNzYXltbWJkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg4NTkwOTAsImV4cCI6MjA2NDQzNTA5MH0.pPDeWCrjDrOGeHVJy5YmMQFYUGl7nvAyx3uxhQYNH_Q';
      let b = null;
      try { const c = JSON.parse(sessionStorage.getItem('lr_banner') || 'null'); if (c && Date.now() - c.t < 600000) b = c.v; } catch { /* egal */ }
      if (!b) {
        const r = await fetch(SB + '/rest/v1/site_settings?key=eq.banner&select=value', { headers: { apikey: AK, Authorization: 'Bearer ' + AK } });
        if (!r.ok) return;
        const j = await r.json();
        b = (j[0] && j[0].value) || { an: false };
        try { sessionStorage.setItem('lr_banner', JSON.stringify({ t: Date.now(), v: b })); } catch { /* egal */ }
      }
      if (!b.an || !b.text) return;
      try { if (sessionStorage.getItem('lr_banner_x') === b.text) return; } catch { /* egal */ }
      const show = () => {
        if (document.getElementById('lr-banner')) return;
        const st = document.createElement('style');
        st.textContent = '#lr-banner{display:flex;align-items:center;justify-content:center;gap:.6rem;background:#c8ea6a;color:#12392a;font:600 .93rem/1.35 Figtree,system-ui,sans-serif;padding:.55rem 2.8rem .55rem 1rem;text-align:center;position:relative}'
          + '#lr-banner a{color:#12392a;font-weight:800}#lr-banner button{position:absolute;right:.4rem;top:50%;transform:translateY(-50%);border:0;background:none;font-size:1.1rem;width:40px;height:40px;cursor:pointer;color:#12392a}';
        document.head.appendChild(st);
        const d = document.createElement('div');
        d.id = 'lr-banner'; d.setAttribute('role', 'note');
        const txt = document.createElement('span');
        const okLink = /^(https:\/\/|[a-z0-9_-]+\.html)/i.test(b.link || '');
        if (okLink) { const a = document.createElement('a'); a.href = b.link; a.textContent = b.text; txt.appendChild(a); } else txt.textContent = b.text;
        const x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', 'Hinweis schließen'); x.textContent = '✕';
        x.addEventListener('click', () => { d.remove(); try { sessionStorage.setItem('lr_banner_x', b.text); } catch { /* egal */ } });
        d.append(txt, x);
        document.body.prepend(d);
      };
      if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
    } catch { /* Banner ist nie wichtiger als die Seite */ }
  })();

  if ('serviceWorker' in navigator) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch((e) => console.warn('Service Worker:', e)));
  }

  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (standalone) return; // läuft schon als App

  const KEY = 'locorent_app_hint';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
  const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* egal */ } };
  const st = read();
  st.visits = (st.visits || 0) + 1;
  write(st);

  const ua = navigator.userAgent;
  const isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isMobile = isIOS || /android/i.test(ua);
  // Nicht im Chat (Eingabefeld unten) und nicht beim Anmelden stören
  const quiet = /(nachrichten|login|register|reset-password|update-password|bewertung-schreiben)\.html$/i.test(location.pathname);
  const snoozed = st.never || (st.dismissed && Date.now() - st.dismissed < 30 * 864e5);
  let deferred = null, shown = false;

  function dismiss(forever) {
    const s = read(); s.dismissed = Date.now(); if (forever) s.never = true; write(s);
    const el = document.getElementById('lr-app');
    if (el) { el.classList.remove('lr-in'); setTimeout(() => el.remove(), 250); }
  }

  function show(mode) {
    if (shown || quiet || snoozed || !isMobile || st.visits < 2) return;
    shown = true;
    const css = document.createElement('style');
    css.textContent = `
      #lr-app{position:fixed;left:12px;right:12px;bottom:12px;z-index:550;max-width:460px;margin:0 auto;background:#fff;color:#14281c;border:1px solid rgba(20,40,28,.12);border-radius:20px;box-shadow:0 18px 44px rgba(18,57,42,.25);padding:14px 14px 14px 12px;display:flex;gap:12px;align-items:center;font-family:'Figtree',system-ui,sans-serif;transform:translateY(130%);transition:transform .3s ease}
      #lr-app.lr-in{transform:none}
      #lr-app img{width:52px;height:52px;border-radius:13px;flex:none}
      #lr-app .lr-t{flex:1;min-width:0;font-size:.9rem;line-height:1.35}
      #lr-app .lr-t b{display:block;font-size:1rem}
      #lr-app .lr-t svg{width:16px;height:16px;vertical-align:-3px}
      #lr-app .lr-go{border:0;border-radius:999px;background:#1e5a3a;color:#fff;font:inherit;font-weight:700;padding:.6rem 1rem;cursor:pointer;flex:none}
      #lr-app .lr-x{position:absolute;top:4px;right:6px;border:0;background:none;color:#52675a;font-size:1.25rem;line-height:1;padding:6px;cursor:pointer}
      @media (prefers-reduced-motion: reduce){#lr-app{transition:none}}`;
    document.head.appendChild(css);
    const share = '<svg viewBox="0 0 24 24" fill="none" stroke="#1e5a3a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 11v9h14v-9"/></svg>';
    const box = document.createElement('div');
    box.id = 'lr-app';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Locorent als App installieren');
    box.innerHTML = `<img src="icon-192.png" alt="" />
      <div class="lr-t"><b>Locorent als App</b>${mode === 'ios'
        ? `Tippe auf ${share} <i>Teilen</i> und dann auf <i>„Zum Home-Bildschirm“</i>.`
        : 'Schneller dabei, direkt vom Startbildschirm.'}</div>
      ${mode === 'ios' ? '' : '<button type="button" class="lr-go">Installieren</button>'}
      <button type="button" class="lr-x" aria-label="Schließen">×</button>`;
    document.body.appendChild(box);
    requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('lr-in')));
    box.querySelector('.lr-x').addEventListener('click', () => dismiss(false));
    const go = box.querySelector('.lr-go');
    if (go) go.addEventListener('click', async () => {
      if (!deferred) return dismiss(false);
      deferred.prompt();
      const choice = await deferred.userChoice.catch(() => null);
      deferred = null;
      dismiss(choice && choice.outcome === 'accepted');
    });
  }

  // Android/Chrome: der Browser meldet, dass die Installation möglich ist
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; setTimeout(() => show('android'), 4000); });
  addEventListener('appinstalled', () => dismiss(true));
  // Für das Menü: Installation anstoßen (Android) oder Anleitung (iPhone)
  window.lrInstall = async () => {
    if (deferred) { deferred.prompt(); const c = await deferred.userChoice.catch(() => null); deferred = null; if (c && c.outcome === 'accepted') dismiss(true); return c && c.outcome === 'accepted' ? 'ok' : 'abgebrochen'; }
    return isIOS ? 'ios' : 'menu';
  };
  window.lrInstalled = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  // iPhone/iPad: dort gibt es keine Installations-Meldung, also eine kurze Anleitung zeigen
  if (isIOS) addEventListener('load', () => setTimeout(() => show('ios'), 4000));
})();

// Ungelesene Nachrichten: Zahl am Menüpunkt „Nachrichten“, am Menü-Knopf (Handy) und am App-Symbol
(() => {
  const client = () => { try { return typeof sb !== 'undefined' && sb && sb.auth ? sb : null; } catch { return null; } };
  let count = 0, timer = null, busy = false;

  const css = document.createElement('style');
  css.textContent = `
    .lr-badge{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 6px;margin-left:6px;border-radius:999px;background:#d93025;color:#fff;font:700 .74rem/1 'Figtree',system-ui,sans-serif;vertical-align:2px}
    #nav-toggle{position:relative}
    .lr-dot{position:absolute;top:-6px;right:-6px;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:#d93025;color:#fff;font:700 .72rem/20px 'Figtree',system-ui,sans-serif;text-align:center;box-shadow:0 0 0 2px #f4f7f2}
    .lr-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}`;
  document.head.appendChild(css);

  function paint() {
    const label = count > 99 ? '99+' : String(count);
    const text = count === 1 ? '1 Unterhaltung mit neuen Nachrichten' : `${count} Unterhaltungen mit neuen Nachrichten`;
    document.querySelectorAll('header a[href^="nachrichten-inbox.html"]').forEach(a => {
      let b = a.querySelector('.lr-badge');
      if (!count) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement('span'); b.className = 'lr-badge'; a.appendChild(b); }
      if (b.dataset.n !== label) { b.dataset.n = label; b.innerHTML = `<span aria-hidden="true">${label}</span><span class="lr-sr">, ${text}</span>`; }
    });
    const t = document.getElementById('nav-toggle');
    if (t) {
      let d = t.querySelector('.lr-dot');
      if (!count) { if (d) d.remove(); }
      else {
        if (!d) { d = document.createElement('span'); d.className = 'lr-dot'; t.appendChild(d); }
        if (d.dataset.n !== label) { d.dataset.n = label; d.innerHTML = `<span aria-hidden="true">${label}</span><span class="lr-sr">, ${text}</span>`; }
      }
    }
  }

  let appBadge = -1;
  function set(n) {
    count = Math.max(0, Number(n) || 0);
    paint();
    // Zahl am App-Symbol (Android, iPhone ab iOS 16.4 als installierte App)
    if (count !== appBadge) {
      appBadge = count;
      try { if (navigator.setAppBadge) (count ? navigator.setAppBadge(count) : navigator.clearAppBadge()).catch(() => {}); } catch { /* egal */ }
    }
  }
  async function refresh() {
    const c = client();
    if (!c || busy) return;
    busy = true;
    try {
      const { data: { session } } = await c.auth.getSession();
      if (!session) { set(0); return; }
      const { data, error } = await c.rpc('unread_chat_count');
      if (!error && typeof data === 'number') set(data);
    } catch { /* offline oder Funktion fehlt: still bleiben */ }
    finally { busy = false; }
  }
  function schedule() {
    clearInterval(timer);
    if (document.visibilityState === 'visible') timer = setInterval(refresh, 45000);
  }

  // Seiten können die Zahl direkt melden oder neu laden lassen
  window.lrSetUnread = set;
  window.lrRefreshUnread = refresh;

  // Das Menü wird nach dem Login-Check neu aufgebaut: dann erneut einzeichnen
  document.querySelectorAll('header').forEach(h => new MutationObserver(() => { if (count) paint(); }).observe(h, { childList: true, subtree: true }));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(); schedule(); });
  // Im Chat erst zählen, nachdem die Unterhaltung als gelesen markiert wurde
  setTimeout(refresh, /nachrichten\.html$/i.test(location.pathname) ? 2500 : 600);
  schedule();
})();
