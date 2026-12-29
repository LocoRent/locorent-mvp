// Locorent: „Ausschnitt wählen“. Beim Einstellen und Bearbeiten bestimmt man selbst, welcher Teil vom Foto gezeigt wird.
// Eingebunden auf inserate.html und bearbeiten.html. Fehlt die Datei, klappt das Hochladen trotzdem (dann sieht man die Mitte vom Foto).
(() => {
  'use strict';
  const FORM = 3 / 4;       // Breite : Höhe aller Vorschaubilder, genau wie ein Handyfoto im Hochformat
  const KLEIN = 540;        // Breite des kleinen Vorschaubilds für die Karten
  const NAH = 5;            // so weit kann man höchstens heranzoomen

  /* ---------- Rechnen ---------- */
  // Ausschnitt c = [links, oben, Breite, Höhe], gezählt in Teilen vom ganzen Foto (0 bis 1). r = Breite : Höhe vom Foto
  const hoehe = (w, r) => w * r / FORM;
  const voll = (r) => Math.min(1, FORM / r);     // Breite, bei der das Foto den Rahmen gerade noch füllt
  const ganz = (r) => Math.max(1, FORM / r);     // Breite, bei der das ganze Foto zu sehen ist (dann bleibt ein Rand)
  const klemme = (p, g) => (g >= 1 ? (1 - g) / 2 : Math.max(0, Math.min(1 - g, p)));
  const passend = (x, y, w, r) => { const h = hoehe(w, r); return [klemme(x, w), klemme(y, h), w, h]; };
  const mitte = (r) => passend((1 - voll(r)) / 2, (1 - hoehe(voll(r), r)) / 2, voll(r), r);
  // Der Ausschnitt steht im Dateinamen: …_a<links>x<oben>x<Breite>x<Höhe>.jpg, in Zehntausendsteln
  const code = (c) => '_a' + c.map((v) => Math.round(v * 1e4)).join('x');
  const lesen = (u) => { const m = /_a(-?\d{1,5})x(-?\d{1,5})x(\d{1,5})x(\d{1,5})(?:_t)?\.jpg/i.exec(u || ''); return m && +m[3] && +m[4] ? m.slice(1).map((n) => n / 1e4) : null; };
  // Passt der Ausschnitt noch zum Foto? (Sicherheitsnetz, falls ein alter Browser das Foto anders dreht)
  const geprueft = (c, r) => (c && Math.abs(hoehe(c[2], r) / c[3] - 1) < 0.03 ? c : mitte(r));

  /* ---------- Malen ---------- */
  const flaeche = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; return [c, x]; };
  // Farbe vom äußeren Streifen: damit wird der Rand gefüllt, wenn das ganze Foto zu sehen sein soll
  function randFarben(bild, bw, bh) {
    const r = bw / bh, quer = r > FORM, s = 0.05, teile = quer ? [[0, 0, bw, bh * s], [0, bh * (1 - s), bw, bh * s]] : [[0, 0, bw * s, bh], [bw * (1 - s), 0, bw * s, bh]];
    return teile.map(([a, b, w, h]) => {
      try {
        const [, x] = flaeche(16, 16); x.drawImage(bild, a, b, Math.max(1, w), Math.max(1, h), 0, 0, 16, 16);
        const d = x.getImageData(0, 0, 16, 16).data, f = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { f[0] += d[i]; f[1] += d[i + 1]; f[2] += d[i + 2]; }
        return `rgb(${f.map((v) => Math.round(v / 256)).join(',')})`;
      } catch { return '#e4ece0'; }
    });
  }
  // Vorschaubild fertig zugeschnitten malen. bild = Foto (Bitmap, <img> oder Leinwand)
  function malen(bild, bw, bh, c, W = KLEIN) {
    const H = Math.round(W / FORM), [cv, x] = flaeche(W, H), r = bw / bh; c = geprueft(c, r);
    if (c[2] <= 1.0005 && c[3] <= 1.0005) {
      const sx = Math.max(0, c[0] * bw), sy = Math.max(0, c[1] * bh); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
      x.drawImage(bild, sx, sy, Math.min(bw - sx, c[2] * bw), Math.min(bh - sy, c[3] * bh), 0, 0, W, H); return cv;
    }
    const [f1, f2] = randFarben(bild, bw, bh), quer = r > FORM;
    x.fillStyle = f1; x.fillRect(0, 0, W, H); x.fillStyle = f2; if (quer) x.fillRect(0, H / 2, W, H); else x.fillRect(W / 2, 0, W, H);
    const px = W / c[2], py = H / c[3]; x.drawImage(bild, Math.round(-c[0] * px), Math.round(-c[1] * py), Math.round(px), Math.round(py)); return cv;
  }
  const alsJpg = (cv, q) => new Promise((ok, nein) => cv.toBlob((b) => (b ? ok(b) : nein(new Error('Bild konnte nicht gespeichert werden'))), 'image/jpeg', q));
  const lade = (src) => new Promise((ok, nein) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => nein(new Error('Foto nicht lesbar')); i.src = src; });

  // Ganzes Foto verkleinern. Der gewählte Teil bleibt scharf (bis 1280 Punkte hoch), das ganze Foto wird höchstens 1800 Punkte groß
  async function verkleinern(file, c) {
    let b; try { b = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { b = await createImageBitmap(file); }
    const lang = Math.max(b.width, b.height), k = Math.min(1, Math.max(1280 / lang, c ? Math.min(1280 / (Math.min(1, geprueft(c, b.width / b.height)[3]) * b.height), 1800 / lang) : 0));
    const [cv, x] = flaeche(Math.round(b.width * k), Math.round(b.height * k)); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(b, 0, 0, cv.width, cv.height); if (b.close) b.close();
    return alsJpg(cv, 0.78);
  }
  async function vorschau(blob, c) { const b = await createImageBitmap(blob), cv = malen(b, b.width, b.height, c); if (b.close) b.close(); return alsJpg(cv, 0.72); }

  /* ---------- Fenster ---------- */
  const CSS = `
  .au { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; overflow: hidden; background: #fff; color: var(--c-ink); font: 400 1rem/1.45 var(--f-txt); overscroll-behavior: contain; }
  .au::backdrop { background: rgba(10, 31, 22, 0.62); }
  .au[open] { display: grid; grid-template: auto minmax(110px, 1fr) minmax(0, auto) / minmax(0, 1fr); touch-action: none; }
  .au button { font-family: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .au svg { width: 20px; height: 20px; flex: none; fill: none; stroke: currentColor; stroke-width: 2.1; stroke-linecap: round; stroke-linejoin: round; }
  .au-kopf { display: flex; align-items: center; gap: 0.7rem; padding: calc(0.7rem + env(safe-area-inset-top, 0px)) 1rem 0.7rem; }
  .au-kopf div { min-width: 0; flex: 1; }
  .au-kopf h2 { margin: 0; font: 800 1.25rem/1.2 var(--f-dis); letter-spacing: -0.03em; color: var(--c-ink); }
  .au-nr { display: block; margin-top: 0.1rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--t-s); color: var(--c-text); }
  .au-x { display: grid; place-items: center; width: 44px; height: 44px; flex: none; padding: 0; border: 0; border-radius: 50%; background: var(--c-tint); color: var(--c-ink); }
  .au-feld { position: relative; overflow: hidden; min-height: 0; background: #16321f; cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; outline: none; }
  .au-feld.zieht { cursor: grabbing; }
  .au.taste .au-feld:focus .au-rahmen { box-shadow: 0 0 0 4px var(--c-lime), 0 0 0 4000px rgba(14, 38, 25, 0.7); }
  .au-feld img { position: absolute; left: 0; top: 0; max-width: none; pointer-events: none; -webkit-user-drag: none; }
  .au-rand { position: absolute; }
  .au-rahmen { position: absolute; border-radius: 16px; box-shadow: 0 0 0 2px #fff, 0 0 0 4000px rgba(14, 38, 25, 0.7); pointer-events: none; }
  .au-rahmen::before { content: ''; position: absolute; inset: 0; opacity: 0; transition: opacity 0.15s ease; background: linear-gradient(90deg, transparent calc(33.33% - 0.5px), rgba(255, 255, 255, 0.6) 0 calc(33.33% + 0.5px), transparent 0 calc(66.66% - 0.5px), rgba(255, 255, 255, 0.6) 0 calc(66.66% + 0.5px), transparent 0), linear-gradient(transparent calc(33.33% - 0.5px), rgba(255, 255, 255, 0.6) 0 calc(33.33% + 0.5px), transparent 0 calc(66.66% - 0.5px), rgba(255, 255, 255, 0.6) 0 calc(66.66% + 0.5px), transparent 0); }
  .au-feld.zieht .au-rahmen::before { opacity: 1; }
  .au-warte { position: absolute; inset: 0; display: grid; place-items: center; padding: 1rem; background: #16321f; color: #fff; font-weight: 600; text-align: center; }
  .au-warte[hidden] { display: none; }
  .au-unten { display: grid; align-content: start; gap: 0.65rem; overflow-y: auto; touch-action: pan-y; padding: 0.8rem 1rem calc(0.85rem + env(safe-area-inset-bottom, 0px)); }
  .au-tipp { display: none; margin: 0; font-size: var(--t-s); line-height: 1.4; color: var(--c-text); }
  /* Hinweis: am Handy unten auf dem Foto, verschwindet beim Schieben. Am PC steht er in der rechten Spalte (.au-tipp) */
  .au-hin { position: absolute; left: 50%; bottom: 12px; z-index: 2; width: max-content; max-width: calc(100% - 1.6rem); padding: 0.55rem 0.9rem; border-radius: 14px; background: rgba(14, 38, 25, 0.86); color: #fff; font-size: var(--t-s); font-weight: 600; line-height: 1.35; text-align: center; text-wrap: balance; transform: translateX(-50%); transition: opacity 0.2s ease; pointer-events: none; }
  .au-hin.weg { opacity: 0; }
  .au-zoom { display: flex; align-items: center; gap: 0.6rem; }
  .au-zoom button { display: grid; place-items: center; width: 44px; height: 44px; flex: none; padding: 0; border: 0; border-radius: 50%; background: var(--c-tint); color: var(--c-forest); }
  .au-zoom input { flex: 1; min-width: 0; height: 36px; margin: 0; accent-color: var(--c-forest); cursor: pointer; }
  .au-wahl { display: flex; gap: 0.6rem; }
  .au-wahl button { flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 0.45rem; min-height: 44px; padding: 0.4rem 0.8rem; border: 1px solid var(--c-line-f); border-radius: 999px; background: #fff; color: var(--c-ink); font-size: var(--t-s); font-weight: 700; }
  .au-wahl button[aria-pressed="true"] { border-color: var(--c-forest); background: var(--c-soft); color: var(--c-forest); }
  .au-wahl [hidden], .au-ende [hidden] { display: none; }
  .au-ende { display: flex; gap: 0.6rem; }
  .au-ende button { min-height: 54px; padding: 0.7rem 1.2rem; border: 1px solid var(--c-line-f); border-radius: 999px; background: #fff; color: var(--c-ink); font-size: 1rem; font-weight: 700; }
  .au-ende .au-ok { flex: 1; border-color: var(--c-lime); background: var(--c-lime); color: var(--c-forest); font-size: 1.06rem; box-shadow: 0 6px 18px rgba(120, 160, 40, 0.24), inset 0 -3px 0 rgba(0, 0, 0, 0.08); }
  .au-ende .au-ok:hover { background: #e4ff86; }
  .au button:disabled { opacity: 0.55; cursor: default; }
  .au button:focus-visible, .au-zoom input:focus-visible { outline: 3px solid rgba(63, 143, 91, 0.55); outline-offset: 2px; }
  .au-such { display: none; }
  @media (max-height: 600px) { .au-kopf { padding-top: calc(0.35rem + env(safe-area-inset-top, 0px)); padding-bottom: 0.35rem; } .au-unten { gap: 0.4rem; padding-top: 0.5rem; padding-bottom: calc(0.55rem + env(safe-area-inset-bottom, 0px)); } .au-ende button { min-height: 48px; } }
  @media (min-width: 800px), (min-width: 640px) and (max-height: 560px) {
    .au[open] { grid-template: auto minmax(0, 1fr) / minmax(0, 1fr) minmax(280px, 340px); }
    .au-feld { grid-area: 1 / 1 / -1 / 2; }
    .au-kopf { grid-area: 1 / 2; align-items: flex-start; padding: 1.3rem 1.3rem 0.4rem 1.5rem; }
    .au-unten { grid-area: 2 / 2; align-content: stretch; grid-template-rows: auto auto auto minmax(0, 1fr) auto; min-height: 0; padding: 0.4rem 1.5rem 1.5rem; }
    .au-hin { display: none; }
    .au-tipp { display: block; order: -1; }
    .au-ende { order: 9; align-self: end; }
  }
  @media (min-width: 800px) {
    .au { width: min(960px, calc(100vw - 3rem)); height: min(700px, calc(100vh - 3rem)); margin: auto; border-radius: var(--r-big); box-shadow: 0 30px 80px rgba(10, 31, 22, 0.35); }
    .au-kopf h2 { font-size: 1.5rem; }
    .au-nr { white-space: normal; }
  }
  @media (min-width: 800px) and (min-height: 640px) {
    .au-such { display: grid; grid-template-columns: 118px minmax(0, 1fr); gap: 0.9rem; align-items: center; align-self: center; font-size: var(--t-s); color: var(--c-text); }
    .au-such b { display: block; margin-bottom: 0.15rem; color: var(--c-ink); font-size: 1rem; }
    .au-karte { position: relative; aspect-ratio: 3 / 4; overflow: hidden; border-radius: 16px; background: var(--c-tint); box-shadow: 0 6px 20px rgba(18, 57, 42, 0.18); }
    .au-karte img { position: absolute; left: 0; top: 0; max-width: none; }
    .au-karte i { position: absolute; inset: 0; }
    .au-karte span { position: absolute; right: 7px; top: 7px; display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: #fff; color: var(--c-ink); }
    .au-karte span svg { width: 14px; height: 14px; }
  }`;
  const I = {
    zu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', minus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>', plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    drehen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.6-5.9M20 3.5V8h-4.5"/></svg>', ganz: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="3" width="13" height="18" rx="2"/><path d="M5.5 8.5h13M5.5 15.5h13"/></svg>',
    herz: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.8-4.7-9.6-9.4C1.1 7.7 3 4.5 6.3 4.5c2.1 0 3.6 1.1 4.6 2.6h2.2c1-1.5 2.5-2.6 4.6-2.6 3.3 0 5.2 3.2 3.9 6.6-1.8 4.7-9.6 9.4-9.6 9.4z"/></svg>'
  };
  let fenster = null;

  function bauen() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const d = document.createElement('dialog'); d.className = 'au'; d.setAttribute('aria-labelledby', 'au-h');
    d.innerHTML = `
      <div class="au-kopf"><div><h2 id="au-h">Ausschnitt wählen</h2><span class="au-nr" aria-live="polite"></span></div><button type="button" class="au-x" aria-label="Schließen">${I.zu}</button></div>
      <div class="au-feld" tabindex="0" role="group" aria-label="Foto verschieben: ziehen oder mit den Pfeiltasten">
        <div class="au-rand"></div><img alt="" draggable="false" /><div class="au-rahmen"></div><p class="au-hin" role="status" style="margin:0"></p><div class="au-warte" role="status">Foto wird geladen …</div>
      </div>
      <div class="au-unten">
        <div class="au-zoom"><button type="button" data-z="-1" aria-label="Kleiner">${I.minus}</button><input type="range" min="0" max="1000" step="1" aria-label="Größe vom Foto" /><button type="button" data-z="1" aria-label="Größer">${I.plus}</button></div>
        <div class="au-wahl"><button type="button" class="au-dreh">${I.drehen}Drehen</button><button type="button" class="au-ganz" aria-pressed="false">${I.ganz}Ganzes Foto</button></div>
        <p class="au-tipp" role="status"></p>
        <div class="au-such" aria-hidden="true"><div class="au-karte"><i></i><img alt="" /><span>${I.herz}</span></div><div><b>So sehen es andere</b>In der Suche und auf deinem Inserat.</div></div>
        <div class="au-ende"><button type="button" class="au-weg" hidden>Überspringen</button><button type="button" class="au-ok">Passt so</button></div>
      </div>`;
    document.body.appendChild(d);
    return d;
  }

  // fotos: [{ src, c?, titel? }]. Ergebnis: je Foto { c, klein (Adresse vom kleinen Bild), file und src (nur wenn gedreht) } oder null (nicht gewählt).
  // o.serie zeigt „Überspringen“, o.fertig(i, ergebnis) wird nach jedem bestätigten Foto gerufen. ergebnis.durch = alle Fotos wurden gezeigt (nicht vorher geschlossen).
  function waehlen(fotos, o = {}) {
    if (!fotos.length) return Promise.resolve([]);
    if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return Promise.resolve(fotos.map(() => null));
    const d = fenster || (fenster = bauen()), q = (s) => d.querySelector(s);
    const feld = q('.au-feld'), bild = feld.querySelector('img'), rahmen = q('.au-rahmen'), rand = q('.au-rand'), warte = q('.au-warte'), regler = q('.au-zoom input'), tipp = q('.au-tipp'), hin = q('.au-hin'), ok = q('.au-ok'), gz = q('.au-ganz'), karte = q('.au-karte');
    const erg = fotos.map(() => null), ende = new AbortController(), an = (el, art, f, mehr) => el.addEventListener(art, f, { signal: ende.signal, ...mehr });
    let nr = 0, r = 1, c = [0, 0, 1, 1], bw = 1, bh = 1, FL = 0, FT = 0, FW = 1, FH = 1, bereit = false, gedreht = null, eng = 0.2, lauf = 0, ab = null; // ab = Stand beim Anfassen
    const weit = () => ganz(r), passt = () => Math.abs(r / FORM - 1) < 0.03;

    return new Promise((fertig) => {
      const html = document.documentElement, war = html.style.overflow;
      function messen() {
        const sw = feld.clientWidth, sh = feld.clientHeight, m = Math.min(26, sw * 0.06); if (!sw || !sh) return;
        FH = Math.min(sh - 2 * Math.min(m, 14), (sw - 2 * m) / FORM); FW = FH * FORM; FL = (sw - FW) / 2; FT = (sh - FH) / 2;
        [rahmen, rand].forEach((e) => Object.assign(e.style, { left: FL + 'px', top: FT + 'px', width: FW + 'px', height: FH + 'px' })); zeigen();
      }
      function lege(img, l, t, w, h) { const pw = w / c[2], ph = h / c[3]; img.style.width = pw + 'px'; img.style.height = ph + 'px'; img.style.transform = `translate(${l - c[0] * pw}px, ${t - c[1] * ph}px)`; }
      function zeigen() {
        if (!bereit) return;
        lege(bild, FL, FT, FW, FH); const kw = karte.clientWidth; if (kw) lege(karte.querySelector('img'), 0, 0, kw, kw / FORM);
        const w = c[2], v = voll(r), g = w > v * 1.012; gz.setAttribute('aria-pressed', String(g));
        regler.value = Math.round(1000 * Math.log(weit() / w) / Math.log(weit() / eng));
        const t = passt() && w > v * 0.985 ? 'Das Foto passt genau. Du kannst es auch größer ziehen.'
          : g ? (w > weit() * 0.985 ? 'Das ganze Foto ist zu sehen.' : 'Fast alles ist zu sehen.') + ' Der Rand bekommt eine passende Farbe.'
            : r > FORM && w > v * 0.985 ? 'Schieb das Foto, bis alles Wichtige im Rahmen ist. Passt nicht alles rein? Tippe auf „Ganzes Foto“.'
              : w > v * 0.985 ? 'Schieb das Foto nach oben oder unten, bis alles Wichtige im Rahmen ist.' : 'Schieb das Foto, bis alles Wichtige im Rahmen ist.';
        if (tipp.textContent !== t) { tipp.textContent = hin.textContent = t; if (!ab) hin.classList.remove('weg'); }
      }
      const setze = (x, y, w) => { const v = voll(r); w = Math.max(eng, Math.min(weit(), w)); if (Math.abs(w / v - 1) < 0.025) w = v; c = passend(x, y, w, r); zeigen(); };
      const zoom = (w, mx = FL + FW / 2, my = FT + FH / 2) => { // Punkt unter Finger oder Maus bleibt stehen
        const fx = c[0] + (mx - FL) / FW * c[2], fy = c[1] + (my - FT) / FH * c[3]; w = Math.max(eng, Math.min(weit(), w));
        setze(fx - (mx - FL) / FW * w, fy - (my - FT) / FH * hoehe(w, r), w);
      };

      async function oeffne(i) {
        const ich = ++lauf, f = fotos[i]; nr = i; bereit = false; gedreht = null; tipp.textContent = hin.textContent = ''; hin.classList.add('weg'); warte.hidden = false; warte.textContent = 'Foto wird geladen …'; ok.disabled = true; bild.style.visibility = 'hidden';
        q('.au-nr').textContent = [fotos.length > 1 ? `Foto ${i + 1} von ${fotos.length}` : '', f.titel || ''].filter(Boolean).join(' · ') || 'Der helle Rahmen zeigt, was andere sehen.';
        ok.textContent = 'Passt so';
        try { const src = f.src || await f.hole(); if (ich !== lauf) return; f.src = src; await nimm(src, f.c); }
        catch (e) { if (ich !== lauf) return; console.warn('Foto nicht geladen:', e && e.message); if (i + 1 < fotos.length) return oeffne(i + 1); warte.textContent = 'Dieses Foto lässt sich gerade nicht laden.'; setTimeout(() => ich === lauf && d.open && d.close(), 1800); }
      }
      async function nimm(src, start) {
        const ich = lauf, im = await lade(src); if (ich !== lauf) return;
        bw = im.naturalWidth; bh = im.naturalHeight; r = bw / bh; if (!(r > 0)) throw new Error('leer');
        eng = Math.min(voll(r) * 0.95, Math.max(voll(r) / NAH, Math.min(voll(r), 420 / bw)));
        c = start ? geprueft(start, r) : mitte(r);
        bild.src = src; karte.querySelector('img').src = src; try { await bild.decode(); } catch { /* wird gleich gezeichnet */ } if (ich !== lauf) return;
        const [a, b] = randFarben(im, bw, bh), g = `linear-gradient(${r > FORM ? '180deg' : '90deg'}, ${a} 50%, ${b} 50%)`; rand.style.background = g; karte.querySelector('i').style.background = g;
        gz.hidden = passt(); bereit = true; warte.hidden = true; ok.disabled = false; bild.style.visibility = ''; messen();
        const wo = document.activeElement; if (!wo || wo === d || !d.contains(wo)) feld.focus({ preventScroll: true }); // Tastatur: weiter mit Pfeilen und Eingabetaste
      }
      async function drehe() {
        if (!bereit) return; bereit = false; ok.disabled = true; warte.hidden = false; warte.textContent = 'Foto wird gedreht …'; const ich = lauf;
        try {
          const im = await lade(bild.src), k = Math.min(1, 2400 / Math.max(bw, bh)), w = Math.round(bw * k), h = Math.round(bh * k), [cv, x] = flaeche(h, w);
          x.translate(h, 0); x.rotate(Math.PI / 2); x.drawImage(im, 0, 0, w, h); const blob = await alsJpg(cv, 0.92); if (ich !== lauf) return;
          if (gedreht) URL.revokeObjectURL(gedreht.src); gedreht = { file: new File([blob], 'foto.jpg', { type: 'image/jpeg' }), src: URL.createObjectURL(blob) }; await nimm(gedreht.src);
        } catch (e) { console.warn('Drehen ging nicht:', e && e.message); if (ich === lauf) { bereit = true; warte.hidden = true; ok.disabled = false; } }
      }
      async function uebernehmen() {
        if (!bereit) return; bereit = false; ok.disabled = true; // doppeltes Tippen darf kein Foto überspringen
        const i = nr, mein = { c: c.slice(), ...(gedreht || {}) };
        try { mein.klein = URL.createObjectURL(await alsJpg(malen(bild, bw, bh, c, 360), 0.8)); } catch { mein.klein = ''; }
        gedreht = null; erg[i] = mein; if (o.fertig) o.fertig(i, mein); weiter();
      }
      const weiter = () => { if (nr + 1 < fotos.length) oeffne(nr + 1); else { erg.durch = true; d.close(); } };

      /* Ziehen mit einem Finger oder der Maus, mit zwei Fingern größer und kleiner */
      const finger = new Map();
      const lage = () => { const l = [...finger.values()], b = feld.getBoundingClientRect(), p = l.length > 1 ? [(l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2] : l[0]; return { x: p[0] - b.left, y: p[1] - b.top, d: l.length > 1 ? Math.max(20, Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1])) : 0 }; };
      const neu = () => { if (!finger.size) { ab = null; feld.classList.remove('zieht'); return; } const l = lage(); ab = { ...l, c: c.slice(), fx: c[0] + (l.x - FL) / FW * c[2], fy: c[1] + (l.y - FT) / FH * c[3] }; feld.classList.add('zieht'); hin.classList.add('weg'); };
      an(d, 'pointerdown', () => d.classList.remove('taste')); an(d, 'keydown', () => d.classList.add('taste'));   // Rahmen in Lime nur bei Bedienung mit der Tastatur
      an(feld, 'pointerdown', (e) => { if (!bereit || e.button || finger.size > 1) return; try { feld.setPointerCapture(e.pointerId); } catch { /* egal */ } finger.set(e.pointerId, [e.clientX, e.clientY]); neu(); });
      an(feld, 'pointermove', (e) => {
        if (!finger.has(e.pointerId) || !ab || !bereit) return; finger.set(e.pointerId, [e.clientX, e.clientY]);
        const l = lage(), w = Math.max(eng, Math.min(weit(), ab.d ? ab.c[2] * ab.d / l.d : ab.c[2])); setze(ab.fx - (l.x - FL) / FW * w, ab.fy - (l.y - FT) / FH * hoehe(w, r), w);
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((art) => an(feld, art, (e) => { if (finger.delete(e.pointerId)) neu(); }));
      an(feld, 'wheel', (e) => { e.preventDefault(); if (!bereit) return; const b = feld.getBoundingClientRect(); zoom(c[2] * Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * (e.ctrlKey ? 0.012 : 0.003)), e.clientX - b.left, e.clientY - b.top); }, { passive: false });
      an(feld, 'keydown', (e) => {
        const s = e.shiftKey ? 0.1 : 0.02, k = { ArrowLeft: [s, 0], ArrowRight: [-s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key]; if (!bereit) return;
        if (k) { e.preventDefault(); setze(c[0] + k[0] * c[2], c[1] + k[1] * c[3], c[2]); } else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoom(c[2] / 1.08); } else if (e.key === '-') { e.preventDefault(); zoom(c[2] * 1.08); } else if (e.key === 'Enter') { e.preventDefault(); uebernehmen(); }
      });
      an(regler, 'input', () => { if (bereit) zoom(weit() * Math.pow(eng / weit(), regler.value / 1000)); });
      d.querySelectorAll('[data-z]').forEach((b) => an(b, 'click', () => { if (bereit) zoom(c[2] * (b.dataset.z > 0 ? 1 / 1.15 : 1.15)); }));
      an(gz, 'click', () => { if (!bereit) return; const w = c[2] > voll(r) * 1.012 ? voll(r) : weit(), m = [c[0] + c[2] / 2, c[1] + c[3] / 2]; setze(m[0] - w / 2, m[1] - hoehe(w, r) / 2, w); });
      an(q('.au-dreh'), 'click', drehe); an(ok, 'click', uebernehmen); an(q('.au-weg'), 'click', weiter); an(q('.au-x'), 'click', () => d.close());
      const auge = 'ResizeObserver' in window ? new ResizeObserver(messen) : null; if (auge) auge.observe(feld); else an(window, 'resize', messen);
      an(d, 'close', () => {
        lauf++; ende.abort(); if (auge) auge.disconnect(); if (gedreht) URL.revokeObjectURL(gedreht.src); html.style.overflow = war;
        bild.removeAttribute('src'); karte.querySelector('img').removeAttribute('src'); fertig(erg);
      });
      q('.au-weg').hidden = !o.serie; html.style.overflow = 'hidden'; d.showModal(); feld.focus({ preventScroll: true }); messen(); oeffne(0);
    });
  }

  window.lrAusschnitt = { FORM, waehlen, code, lesen, mitte, malen, verkleinern, vorschau };
})();
