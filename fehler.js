// Locorent Fehler-Melder
// Geht auf einer Seite etwas kaputt, landet ein anonymer Hinweis im Admin-Bereich (Meldungen → Fehler).
// Übertragen wird nur: Seite, technischer Fehlertext, Stelle im Code und Art des Browsers.
// Keine IP-Adresse, kein Konto, keine Eingaben. Auf dem Gerät wird nichts gespeichert.
// Muss im <head> vor den anderen Skripten stehen (ohne defer), sonst verpasst es frühe Fehler.
// Bewusst in altem JavaScript geschrieben, damit auch alte Handys melden können, dass etwas nicht läuft.

// Vorab: Links aus unseren Mails, die abgelaufen oder schon benutzt sind (muss vor Supabase laufen).
// Schon eingeloggt (Link zweimal angetippt)? Dann einfach auf der Seite bleiben, sonst meldet Supabase ab.
// Nicht eingeloggt? Dann erklärt die Login-Seite, wie es weitergeht, und merkt sich das Ziel.
(function () {
  try {
    var h = location.hash, seite = location.pathname.split('/').pop() || 'index.html';
    if (seite.indexOf('.') < 0) seite += '.html';
    if (!/[#&]error(_code)?=/.test(h) || /^(login|register|reset-password|update-password)\.html$/i.test(seite)) return;
    if (localStorage.getItem('sb-flnjalgqtkqycsaymmbd-auth-token')) { history.replaceState(null, '', location.pathname + location.search); return; }
    window.lrLinkFehler = h; // Seiten, die selbst zum Login schicken, hängen das an
    location.replace('login.html?redirect=' + encodeURIComponent(seite + location.search) + h);
  } catch (e) { /* egal */ }
})();

// Vorab: Kommt der Supabase-Baustein nicht von jsDelivr (Störung oder Filter im Firmennetz), holt ihn die Seite sofort von unpkg,
// noch bevor ihr nächstes Skript läuft. Das geht nur mit document.write, denn nur darauf wartet der Browser.
(function () {
  function ersatz(e) {
    var el = e.target, u = (el && el.tagName === 'SCRIPT' && el.src) || '';
    if (window.supabase || document.readyState !== 'loading' || u.indexOf('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@') !== 0) return;
    document.write('<script src="' + u.replace('cdn.jsdelivr.net/npm', 'unpkg.com') + '"><\/script>');
  }
  document.addEventListener('error', ersatz, true); // nicht geladen
  document.addEventListener('load', ersatz, true); // etwas anderes geladen, zum Beispiel die Sperrseite eines Filters
})();

(function () {
  'use strict';
  window.lrFehler = function () {};
  var SB = 'https://flnjalgqtkqycsaymmbd.supabase.co';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZsbmphbGdxdGtxeWNzYXltbWJkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg4NTkwOTAsImV4cCI6MjA2NDQzNTA5MH0.pPDeWCrjDrOGeHVJy5YmMQFYUGl7nvAyx3uxhQYNH_Q';
  var ua = navigator.userAgent || '';
  var echt = window.fetch; // das Original: So meldet sich der Melder nie selbst
  // Nur auf der echten Website, nicht bei Suchmaschinen und Vorschau-Robotern
  if (!echt || location.protocol !== 'https:' || !/(^|\.)locorent\.de$/.test(location.hostname) || navigator.webdriver
    || /bot|crawl|spider|slurp|lighthouse|headless|preview|facebookexternalhit|whatsapp\//i.test(ua)) return;

  var HIER = location.origin + '/';
  var CDN = /^https:\/\/(cdn\.jsdelivr\.net|unpkg\.com)\//;
  var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (page.indexOf('.') < 0) page += '.html';
  var me = document.currentScript && document.currentScript.src || '';
  var version = (me.match(/[?&]v=(\w+)/) || [])[1] || '';
  var browser = (function () {
    var ios = (ua.match(/OS (\d+)[_\d]* like Mac/) || [])[1];
    var os = /iPhone|iPod/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows'
      : /Macintosh/.test(ua) ? 'Mac' : /Linux|CrOS/.test(ua) ? 'Linux' : 'Unbekannt';
    var app = [[/Instagram/, 'Instagram-App'], [/FBA[NV]|FB_IAB/, 'Facebook-App'], [/TikTok|musical_ly|Bytedance/i, 'TikTok-App'], [/Edg(A|iOS)?\/(\d+)/, 'Edge'],
      [/SamsungBrowser\/(\d+)/, 'Samsung-Browser'], [/(Firefox|FxiOS)\/(\d+)/, 'Firefox'], [/(OPR|OPT)\/(\d+)/, 'Opera'], [/(CriOS|Chrome)\/(\d+)/, 'Chrome'], [/Version\/(\d+).*Safari/, 'Safari']];
    for (var i = 0; i < app.length; i++) {
      var m = ua.match(app[i][0]);
      if (m) return os + (ios ? ' (iOS ' + ios + ')' : '') + ', ' + app[i][1] + (!ios && /^\d+$/.test(m[m.length - 1]) ? ' ' + m[m.length - 1] : '');
    }
    return os + (ios ? ' (iOS ' + ios + ')' : '');
  })();

  // Bekanntes Rauschen: schwaches Netz, abgebrochene Ladevorgänge, Browser-Erweiterungen, eingebaute App-Browser.
  // „supabase“ fehlt: wird schon als fehlender Baustein gemeldet.
  var LAERM = /ResizeObserver loop|^Script error|AbortError|\babort|cancell?ed|Failed to fetch|Load failed|NetworkError|network (connection|error)|internet connection|timed? ?out|Internetverbindung|Netzwerkverbindung|Zeitüberschreitung|Verbindung zum Server|abgebrochen|NotAllowedError|play\(\) request|messageHandlers|AutofillCallback|Java (object|bridge)|zaloJS|__gCrWeb|instantSearchSDK|ethereum|Object Not Found Matching Id|Non-Error promise|ServiceWorker|supabase is not defined|variable: supabase|reading 'createClient'|supabase\.createClient/i;
  // Antworten der Datenbank, die zum normalen Ablauf gehören: nichts gefunden, schon vorhanden, Anmeldung abgelaufen, eigene Hinweise
  var NORMAL = /^(PGRST(116|103|301|302|303)|P0001|23505)$/;

  function sauber(s, max) {
    s = String(s == null ? '' : s)
      .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '<E-Mail>')
      .replace(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/gi, '<ID>')
      .replace(/eyJ[\w-]+(\.[\w-]+)*/g, '<Schlüssel>')
      .replace(/(invalid input (syntax|value)[^:]*):.*/i, '$1')
      .replace(/"[^"]*"?(\.\.\.)?( is not valid JSON)/, '…$2')
      .replace(/\d{6,}/g, '<Zahl>')
      .replace(/\s+/g, ' ').trim();
    return s.length > max ? s.slice(0, max - 1) + '…' : s;
  }
  // Adresse ohne Zusätze: „inserate.html“ oder „cdn.jsdelivr.net/supabase-js@2“
  function kurz(u) {
    u = String(u || '').replace(/[?#].*$/, '');
    if (u.indexOf(HIER) === 0) return u.slice(HIER.length) || 'index.html';
    var m = u.match(/^https?:\/\/([^\/]+)\/(?:.*\/)?([^\/]*)$/);
    return m ? m[1] + '/' + m[2] : u;
  }
  function eigen(u) { return u.indexOf(HIER) === 0 || CDN.test(u); }

  var rest = 5, gesehen = {}; // höchstens 5 Meldungen pro Seitenaufruf, jede nur einmal
  function senden(art, text, stelle, seite) {
    text = sauber(text, 300); stelle = sauber(stelle, 160);
    var k = art + '|' + text + '|' + stelle;
    if (!text || rest < 1 || gesehen[k]) return;
    gesehen[k] = 1; rest--;
    echt.call(window, SB + '/rest/v1/rpc/report_error', {
      method: 'POST', keepalive: true,
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_page: seite === undefined ? page : seite, p_kind: art, p_text: text, p_place: stelle, p_browser: browser, p_version: version })
    }).catch(function () {});
  }
  function status(u) { return echt.call(window, u, { method: 'HEAD', cache: 'no-store' }).then(function (r) { return r.status; }, function () { return 0; }); }
  // Fehlt die Datei wirklich, oder war nur kurz das Netz weg?
  function dateiFehlt(u) { status(u).then(function (s) { if (s === 404 || s === 403 || s === 410) senden('datei', 'Datei fehlt: ' + kurz(u), '', ''); }); }

  // Nur melden, wenn unsere eigene Seite erreichbar ist, sonst war einfach das Netz weg
  function bausteinFehlt(u, zusatz) { status(HIER + 'favicon-32.png').then(function (s) { if (s === 200) senden('baustein', 'Baustein lädt nicht' + zusatz + ': ' + kurz(u), '', ''); }); }

  // 1. Abgestürzte Skripte und Dateien, die nicht laden
  window.addEventListener('error', function (e) {
    try {
      var el = e.target;
      if (el && el !== window && el.tagName) {
        var u = el.src || el.href || '';
        if (typeof u !== 'string') return;
        if (u.indexOf(HIER) === 0) dateiFehlt(u);
        else if (/\/supabase-js@/.test(u)) return; // siehe Punkt 1b
        else if (CDN.test(u)) bausteinFehlt(u, '');
        return;
      }
      var msg = String(e.message || (e.error && e.error.message) || '').replace(/^Uncaught /, '');
      if (!msg || LAERM.test(msg) || !eigen(e.filename || '')) return;
      senden('skript', msg, kurz(e.filename) + ':' + e.lineno + ':' + e.colno);
    } catch (x) { /* Der Melder darf nie selbst stören */ }
  }, true);

  // 1b. Supabase erst melden, wenn auch der Ersatz von unpkg fehlt. Springt er ein, merkt der Besucher nichts.
  window.addEventListener('load', function () {
    var el = document.querySelector('script[src*="/supabase-js@"]');
    if (el && !window.supabase) bausteinFehlt(el.src, ', auch der Ersatz nicht');
  });

  window.addEventListener('unhandledrejection', function (e) {
    try {
      var r = e.reason;
      if (!r || !r.message || r.code || r.status || r.statusCode) return; // Antworten der Datenbank meldet Punkt 2
      var msg = (r.name && r.name !== 'Error' ? r.name + ': ' : '') + r.message;
      if (LAERM.test(msg)) return;
      var m, rx = /(https?:\/\/[^\s()]+?):(\d+):(\d+)/g, st = String(r.stack || ''), fremd = false;
      while ((m = rx.exec(st))) { if (eigen(m[1])) { senden('skript', msg, kurz(m[1]) + ':' + m[2] + ':' + m[3]); return; } fremd = true; }
      if (!fremd && !/<anonymous>|extension:|masked-url|user-script/.test(st)) senden('skript', msg, '');
    } catch (x) { /* egal */ }
  });

  try {
    document.fonts.addEventListener('loadingerror', function (e) {
      for (var i = 0; i < (e.fontfaces || []).length; i++) {
        var f = e.fontfaces[i], ext = /U\+0?100-/i.test(f.unicodeRange) ? '-ext' : '';
        dateiFehlt(HIER + (/Bricolage/.test(f.family) ? 'schrift-titel' : 'schrift-text-' + f.weight) + ext + '.woff2');
      }
    });
  } catch (x) { /* alte Browser */ }

  // 2. Antworten von Supabase und der Ortssuche mitlesen, aber nur, wenn sie einen Fehler enthalten
  function antwort(u, methode, r) {
    var s = r.status;
    if (u.indexOf(SB) !== 0) { senden('ort', 'Ortsvorschläge antworten nicht (' + s + ')', '', ''); return; }
    var pfad = u.replace(/[?#].*$/, '').slice(SB.length);
    r.text().then(function (t) {
      var j = {};
      try { j = JSON.parse(t) || {}; } catch (x) { /* keine Angaben */ }
      var code = String(j.error_code || j.code || j.error || ''), msg = String(j.message || j.msg || j.error_description || '');
      if (/LOCORENT_|\bjwt\b/i.test(msg) || NORMAL.test(code)) return;
      var text = (code && code !== String(s) ? '[' + code + '] ' : '') + (msg || 'Keine Angaben'), art = 'datenbank';
      if (/^\/auth\//.test(pfad)) {
        // Falsches Passwort, Adresse schon vergeben usw. sind keine Fehler der Website
        if (s < 500 && (s !== 429 || /security purposes/i.test(msg))) return;
        art = /mail|smtp/i.test(text) ? 'mail' : 'konto';
      } else if (/^\/storage\//.test(pfad)) {
        if (methode === 'GET' || methode === 'HEAD' || s === 409 || /already exists|not.?found/i.test(text)) return;
        art = 'foto';
      }
      pfad = pfad.replace(/^\/rest\/v1\//, '').replace(/^\/(auth|storage|functions)\/v1\//, '$1/').replace(/^(storage\/object\/[^\/]+).*/, '$1');
      senden(art, text, methode + ' ' + pfad + ' (' + s + ')');
    }).catch(function () {});
  }
  window.fetch = function (input, init) {
    var p = echt.apply(window, arguments);
    try {
      var u = typeof input === 'string' ? input : String((input && (input.url || input.href)) || '');
      if (u.indexOf(SB + '/') === 0 || u.indexOf('https://photon.komoot.io/') === 0) {
        var methode = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        p.then(function (r) { try { if (r.status >= 400) antwort(u, methode, r.clone()); } catch (x) { /* egal */ } }, function () {});
      }
    } catch (x) { /* egal */ }
    return p;
  };

  // Für andere Seiten: window.lrFehler('datei', 'Seite fehlt: …', 'Link von …')
  window.lrFehler = function (art, text, stelle) { try { senden(art, text, stelle || ''); } catch (x) { /* egal */ } };
  window.lrFehler.an = true;
})();
