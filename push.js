/* Locorent: Push-Mitteilungen aufs Handy (Web-Push)
   Stellt window.lrPush bereit: state(), enable(), disable(), test().
   Läuft auf allen Seiten (wird von site.js geladen) und meldet das Gerät ab, wenn sich jemand anderes einloggt oder ausloggt. */
(() => {
  if (window.lrPush) return;
  const FN = 'https://flnjalgqtkqycsaymmbd.supabase.co/functions/v1/push';
  const TOKEN_KEY = 'sb-flnjalgqtkqycsaymmbd-auth-token';
  const OWNER_KEY = 'lr_push_uid';
  const ls = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* egal */ } },
    del: (k) => { try { localStorage.removeItem(k); } catch { /* egal */ } }
  };
  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;

  function uid() {
    try { const t = JSON.parse(ls.get(TOKEN_KEY) || 'null'); return (t && t.user && t.user.id) || null; } catch { return null; }
  }
  const client = () => (typeof sb !== 'undefined' && sb && sb.rpc ? sb : null);
  const anonKey = () => { const c = client(); return (c && c.supabaseKey) || ''; };

  function b64ToBytes(b64) {
    const pad = '='.repeat((4 - (b64.length % 4)) % 4);
    const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(raw, (c) => c.charCodeAt(0));
  }
  async function registration() {
    if (!supported) return null;
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 5000))]);
    return reg || (await navigator.serviceWorker.getRegistration()) || null;
  }
  async function current() { const reg = await registration(); return reg ? reg.pushManager.getSubscription() : null; }

  // 'unsupported' | 'ios-install' | 'denied' | 'on' | 'off'
  async function state() {
    if (!supported) return isIOS && !standalone ? 'ios-install' : 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    const sub = await current().catch(() => null);
    return sub && ls.get(OWNER_KEY) && ls.get(OWNER_KEY) === uid() ? 'on' : 'off';
  }

  async function enable() {
    if (!supported) throw new Error(isIOS && !standalone ? 'ios-install' : 'unsupported');
    const me = uid(); const c = client();
    if (!me || !c) throw new Error('login');
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new Error('denied');
    const reg = await registration();
    if (!reg) throw new Error('sw');
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const res = await fetch(FN, { headers: { apikey: anonKey(), Authorization: 'Bearer ' + anonKey() } });
      const { publicKey } = res.ok ? await res.json() : {};
      if (!publicKey) throw new Error('setup');
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) });
    }
    const j = sub.toJSON();
    const { error } = await c.rpc('push_subscribe', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
    if (error) throw new Error(/push_subscribe|does not exist|schema cache/i.test(error.message || '') ? 'setup' : 'save');
    ls.set(OWNER_KEY, me);
    return true;
  }

  async function disable() {
    const sub = await current().catch(() => null);
    ls.del(OWNER_KEY);
    if (!sub) return true;
    const c = client();
    if (c) { try { await c.rpc('push_unsubscribe', { p_endpoint: sub.endpoint }); } catch { /* egal */ } }
    try { await sub.unsubscribe(); } catch { /* egal */ }
    return true;
  }

  async function test() {
    const c = client(); if (!c) throw new Error('login');
    const { data } = await c.auth.getSession();
    const token = data && data.session && data.session.access_token;
    if (!token) throw new Error('login');
    const res = await fetch(FN, { method: 'POST', headers: { apikey: anonKey(), Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ art: 'test' }) });
    const r = await res.json().catch(() => ({}));
    if (!res.ok || !r.ok) throw new Error(r.info || 'test');
    return r;
  }

  // Jemand anderes eingeloggt oder ausgeloggt? Dann dieses Gerät abmelden, damit keine fremden Mitteilungen ankommen.
  const check = () => { const owner = ls.get(OWNER_KEY); if (owner && owner !== uid()) setTimeout(() => { disable(); }, 800); };
  if (document.readyState === 'complete') check(); else window.addEventListener('load', check);

  window.lrPush = { supported, isIOS, standalone, state, enable, disable, test };
})();
