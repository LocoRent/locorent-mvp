// Locorent als App: Service Worker anmelden und dezent anbieten, Locorent auf den Startbildschirm zu legen.
(() => {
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
  // iPhone/iPad: dort gibt es keine Installations-Meldung, also eine kurze Anleitung zeigen
  if (isIOS) addEventListener('load', () => setTimeout(() => show('ios'), 4000));
})();
