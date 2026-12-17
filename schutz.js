// Locorent Schutz: blockt Beleidigungen in Texten und prüft Fotos vor dem Hochladen auf Nacktheit/Pornografie.
// Die Fotoprüfung läuft komplett im Browser. Das Bild verlässt dafür nicht das Gerät.
// Die Datenbank prüft Texte zusätzlich selbst (SQL „Schutz“), dieser Teil ist nur für schnelle, freundliche Hinweise.
(() => {
  // Gleiche Liste wie in der Datenbank. Ganze Wörter (\b) oder eindeutige Wortteile.
  const WORDS = [
    /hurens[oö]hn/, /\bhuren?\b/, /\bnutten?\b/, /\bschlampen?\b/, /fotzen?/, /wichser/, /arschl[oö]ch/, /arschgeige/,
    /missgeburt/, /\bspast(i|is|en)?\b/, /\bmongos?\b/, /schwuchteln?/, /\bkanaken?\b/, /\bneger/, /nigg(er|a)/, /judensau/,
    /untermensch/, /\bvergas(en|t)\b/, /sieg ?heil/, /heil ?hitler/, /kinderporn/, /\bp[aä]do(phil)?\b/, /\bporno/, /\bfick/, /gefickt/,
    /drecks?(sau|schwein|fotze|hure|kanake|n[ue]tte)/, /verpiss dich/, /halt (die|deine) fresse/, /bring dich um/,
    /schwanzlutscher/, /\bpisser\b/, /\bfuck/, /motherfuck/, /\bcunts?\b/, /\bbitch/, /\bwhores?\b/, /\bfaggots?\b/, /\bretards?\b/
  ];
  // Einfache Verschleierung zurückdrehen (F1ck, @rschloch, s.c.h.l.a.m.p.e bleibt erkennbar genug über die Datenbank)
  function norm(s) {
    return String(s || '').toLowerCase().replace(/ß/g, 'ss')
      .replace(/[0134578@$€]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '€': 'e' }[c]))
      .replace(/(.)\1{2,}/g, '$1');
  }
  function textOk(...texts) {
    for (const t of texts) {
      const n = norm(t);
      if (WORDS.some((w) => w.test(n))) return false;
    }
    return true;
  }
  const TEXT_MSG = 'Bitte bleib freundlich: Beleidigungen und anstößige Wörter sind auf Locorent nicht erlaubt.';
  const PHOTO_MSG = 'Dieses Foto können wir nicht annehmen. Nacktbilder und anstößige Inhalte sind auf Locorent nicht erlaubt.';
  const isLangError = (e) => /LOCORENT_SPRACHE/.test(String(e?.message || e || ''));

  /* ---------- Fotos: NSFW-Modell (MobileNetV2, ca. 2,6 MB, wird nur beim ersten Foto geladen) ---------- */
  const TF = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js';
  const MODEL = 'https://cdn.jsdelivr.net/gh/infinitered/nsfwjs@master/models/mobilenet_v2/model.json';
  const CLASSES = ['Drawing', 'Hentai', 'Neutral', 'Porn', 'Sexy'];
  let modelP = null;
  function loadScript(src) {
    return new Promise((res, rej) => {
      if (window.tf) return res();
      const s = document.createElement('script');
      s.src = src; s.async = true; s.crossOrigin = 'anonymous';
      s.onload = () => res(); s.onerror = () => rej(new Error('Skript nicht geladen'));
      document.head.appendChild(s);
    });
  }
  function getModel() {
    if (!modelP) {
      modelP = (async () => {
        await loadScript(TF);
        window.tf.enableProdMode();
        return window.tf.loadLayersModel(MODEL);
      })();
      modelP.catch(() => { modelP = null; }); // beim nächsten Foto neu versuchen
    }
    return modelP;
  }
  // Schon im Hintergrund laden, sobald jemand ein Foto auswählt (spart Wartezeit)
  function warmUp() { getModel().catch(() => {}); }

  function toImage(src) {
    return new Promise((res, rej) => {
      if (src instanceof HTMLCanvasElement || src instanceof HTMLImageElement) return res(src);
      const url = URL.createObjectURL(src);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); res(img); };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Bild nicht lesbar')); };
      img.src = url;
    });
  }
  // Ergebnis: { ok: true } oder { ok: false, msg }. Kann das Modell nicht geladen werden (kein Netz, Seite blockiert),
  // wird das Foto nicht blockiert: Meldungen und Admin bleiben dann der Schutz.
  async function checkImage(src, timeoutMs = 15000) {
    try {
      const timer = new Promise((_, rej) => setTimeout(() => rej(new Error('Zeit abgelaufen')), timeoutMs));
      const [model, img] = await Promise.race([Promise.all([getModel(), toImage(src)]), timer]);
      const tf = window.tf;
      const c = document.createElement('canvas');
      c.width = 224; c.height = 224;
      c.getContext('2d').drawImage(img, 0, 0, 224, 224);
      const scores = tf.tidy(() => {
        const x = tf.browser.fromPixels(c).toFloat().div(tf.scalar(255)).expandDims(0);
        return model.predict(x).dataSync();
      });
      const p = Object.fromEntries(CLASSES.map((k, i) => [k, scores[i] || 0]));
      const bad = p.Porn + p.Hentai >= 0.7 || p.Porn >= 0.6 || p.Hentai >= 0.6;
      return bad ? { ok: false, msg: PHOTO_MSG, scores: p } : { ok: true, scores: p };
    } catch (e) {
      console.warn('Fotoprüfung nicht möglich:', e?.message || e);
      return { ok: true, unchecked: true };
    }
  }

  window.lrSchutz = { textOk, TEXT_MSG, PHOTO_MSG, isLangError, checkImage, warmUp, norm };
})();
