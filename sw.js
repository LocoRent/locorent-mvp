// Locorent Service Worker: macht die Seite installierbar und zeigt offline eine freundliche Meldung.
// Seiten kommen immer frisch aus dem Netz (nur ohne Netz aus dem Speicher). Daten von Supabase werden nie gespeichert.
const VERSION = 'locorent-v90';
const CORE = ['./', 'index.html', 'manifest.json', 'pwa.js', 'icon-192.png', 'icon-512.png', 'favicon-32.png', 'apple-touch-icon.png',
  'schrift-titel.woff2', 'schrift-text-400.woff2', 'schrift-text-500.woff2', 'schrift-text-600.woff2', 'schrift-text-700.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('locorent-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const OFFLINE = `<!DOCTYPE html><html lang="de"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#1e5a3a"><title>Offline – Locorent</title></head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;padding:1rem;background:#f4f7f2;color:#14281c;font-family:system-ui,sans-serif;text-align:center">
<div style="max-width:420px"><img src="icon-192.png" alt="" width="88" height="88" style="border-radius:22px;margin-bottom:1rem">
<h1 style="font-size:1.5rem;margin:0 0 .5rem">Du bist gerade offline</h1>
<p style="color:#52675a;margin:0 0 1.4rem">Locorent braucht eine Internetverbindung. Sobald du wieder online bist, geht es weiter.</p>
<button onclick="location.reload()" style="font:inherit;font-weight:700;border:0;border-radius:999px;background:#1e5a3a;color:#fff;padding:.8rem 1.5rem;cursor:pointer">Erneut versuchen</button></div></body></html>`;

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase und Karten: immer direkt aus dem Netz

  // Seiten: zuerst Netz, sonst gespeicherte Version, sonst Offline-Hinweis
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        // immer frisch vom Server holen (nicht aus dem Browser-Zwischenspeicher), damit neue Versionen sofort da sind
        let res = await fetch(url.href, { cache: 'no-cache', credentials: 'same-origin' });
        if (res.redirected) res = await fetch(req);
        if (res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(url.pathname, copy)).catch(() => {});
        }
        return res;
      } catch {
        const hit = await caches.match(url.pathname) || (url.pathname.endsWith('/') ? await caches.match('index.html') : null);
        return hit || new Response(OFFLINE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }

  // Skripte und Stile: immer zuerst frisch aus dem Netz (damit Änderungen sofort ankommen), offline aus dem Speicher
  if (/\.(js|css)$/i.test(url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      try {
        const res = await fetch(req, { cache: 'no-cache' });
        if (res.ok) cache.put(req, res.clone());
        return res;
      } catch {
        return (await cache.match(req)) || new Response('', { status: 504 });
      }
    })());
    return;
  }

  // Schriften ändern sich nicht: sofort aus dem Speicher, nur beim ersten Mal aus dem Netz
  if (/\.woff2$/i.test(url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      const hit = await cache.match(url.pathname, { ignoreVary: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) cache.put(url.pathname, res.clone());
      return res;
    })());
    return;
  }

  // Bilder, Icons, Manifest: aus dem Speicher und im Hintergrund auffrischen
  if (/\.(png|svg|ico|json|webp|jpg)$/i.test(url.pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      const hit = await cache.match(req);
      const net = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
      return hit || (await net) || new Response('', { status: 504 });
    })());
  }
});

// ---------- Push-Mitteilungen ----------
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: 'Locorent', body: e.data ? e.data.text() : '' }; }
  const url = d.url || '/nachrichten-inbox.html';
  e.waitUntil((async () => {
    // Ist genau dieser Chat gerade offen und sichtbar? Dann keine Mitteilung (nicht auf Apple-Geräten, die verlangen immer eine)
    const apple = /iPhone|iPad|Macintosh/.test(self.navigator.userAgent || '');
    if (!apple) {
      const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const target = new URL(url, self.location.origin);
      const open = wins.some((w) => { try { const u = new URL(w.url); return w.visibilityState === 'visible' && w.focused && u.pathname === target.pathname && u.search.includes(target.searchParams.get('with') || '§'); } catch { return false; } });
      if (open) return;
    }
    await self.registration.showNotification(d.title || 'Locorent', {
      body: d.body || '',
      icon: 'icon-192.png',
      badge: 'favicon-32.png',
      tag: d.tag || undefined,
      renotify: !!d.tag,
      data: { url },
      lang: 'de'
    });
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/nachrichten-inbox.html', self.location.origin).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const same = wins.find((w) => w.url === url);
    if (same) return same.focus();
    const any = wins.find((w) => new URL(w.url).origin === self.location.origin);
    if (any && 'navigate' in any) { try { await any.navigate(url); return any.focus(); } catch { /* weiter */ } }
    return self.clients.openWindow(url);
  })());
});
