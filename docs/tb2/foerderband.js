/* KB I · TB 2 – „Sicher oder unsicher? – Das Befund-Förderband“ (kb1ab09, Raum kb1w3).
 * Teil 1 – ruhige Runde (Pflicht, AA1 auf dem AB): Die 8 Befunde aus der Fallsituation liegen nacheinander als Paket
 *   auf dem stehenden Band. Kein Zeitdruck, keine Herzen. Falsch → Erklärung lesen, das Paket kommt später noch einmal.
 *   Nur diese Runde geht an die Lehrerseite (Name, Medaillen, „Oft falsch“):
 *   geloest = richtig sortierte Karten · erster = davon ohne Fehler · neu = 0 · falsch = je Karte die zuerst gewählte falsche Antwort („2-S“).
 *   Der Stand bleibt beim Neuladen erhalten (localStorage).
 * Teil 2 – Turbo (freiwillig, „Für die Schnellen“): andere Befunde fahren auf dem Band nach unten, jedes richtige Paket
 *   macht das Band schneller. Fehler oder zu spät: ein Herz weg, Erklärung, Paket kommt später noch einmal. Alle Herzen weg:
 *   Pause (herzenPauseSekunden in einstellungen.js), dann neue Runde. Punkte und Bestleistung nur auf dem Handy.
 * Texte, Karten und Tempo stehen in inhalte.js (kb1ab09: ruhig, spiel, karten, turbo.karten). */
(function () {
  'use strict';

  var A = INHALTE.allgemein;
  var E = window.EINSTELLUNGEN || {};
  var id = document.body.getAttribute('data-uebung');
  var U = INHALTE[id];
  var T = U.spiel || {};
  var R = U.ruhig || {};
  var TK = (U.turbo && U.turbo.karten) || U.karten;
  var PRAEFIX = 'kb1-tb2-';
  var GEMEINSAM = 'kb2-notfall-';
  var SPEICHER = PRAEFIX + id;
  var SERVER = String(E.serverAdresse || '').replace(/\/+$/, '');
  var KLASSEN = E.klassen || [];
  var PAUSE_MS = 1000 * (typeof E.herzenPauseSekunden === 'number' ? Math.max(0, E.herzenPauseSekunden) : 15);
  var PAUSE = SPEICHER + '-turbo-pause';
  var BEST = SPEICHER + '-turbo-bestwert';
  var RUHIG = SPEICHER + '-ruhig';
  var HERZEN = T.herzen || 3;
  var START_MS = 1000 * (T.startSekunden || 11);
  var MIN_MS = 1000 * (T.minSekunden || 5);
  var SCHRITT_MS = 1000 * (T.schnellerSekunden || 0.6);
  var N = U.karten.length;
  var NT = TK.length;

  // ---------- Hilfsfunktionen ----------
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fmt(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>'); }
  function ersetze(s, w) { return String(s).replace(/\{(\w)\}/g, function (m, k) { return w[k] !== undefined ? w[k] : m; }); }
  function lokal() { try { return window.localStorage; } catch (e) { return null; } }
  function lies(k) { var l = lokal(); try { return l ? l.getItem(k) : null; } catch (e) { return null; } }
  function schreib(k, v) { var l = lokal(); try { if (l) l.setItem(k, String(v)); } catch (e) { /* egal */ } }
  function mische(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function knopfText(k) { return (U.knoepfe.filter(function (b) { return b.kuerzel === k; })[0] || {}).text || k; }
  function jetzt() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  function anzahl(o) { return Object.keys(o).length; }
  function reihe(n) { var r = []; for (var i = 0; i < n; i++) r.push(i); return mische(r); }
  // falsches Paket später noch einmal (nicht sofort als Nächstes, wenn es geht)
  function spaeter(schlange, i) {
    var pos = schlange.length < 2 ? schlange.length : 2 + Math.floor(Math.random() * (schlange.length - 1));
    schlange.splice(pos, 0, i);
  }

  // ---------- Ruhige Runde (zählt für die Lehrerseite) ----------
  function neuRuhig() { return { n: N, schlange: reihe(N), richtig: {}, fehler: {}, falsch: {}, fertig: false }; }
  function ladeRuhig() {
    try {
      var o = JSON.parse(lies(RUHIG) || 'null');
      if (o && o.n === N && Array.isArray(o.schlange) && o.richtig && o.fehler && o.falsch &&
          o.schlange.every(function (i) { return i >= 0 && i < N; }) &&
          o.schlange.length + anzahl(o.richtig) >= N) return o;
    } catch (e) { /* neu anfangen */ }
    return neuRuhig();
  }
  var ruhig = ladeRuhig();
  function merkeRuhig() { schreib(RUHIG, JSON.stringify(ruhig)); }
  function stand() {
    var erster = Object.keys(ruhig.richtig).filter(function (i) { return !ruhig.fehler[i]; }).length;
    return {
      uebung: id, geloest: anzahl(ruhig.richtig), gesamt: N, erster: erster, neu: 0,
      falsch: Object.keys(ruhig.falsch).map(function (i) { return U.karten[i].nummer + '-' + ruhig.falsch[i]; })
    };
  }
  var anmeldung = null;
  function sende() { if (anmeldung) anmeldung.sende(); }

  // ---------- Turbo-Runde (freiwillig, nur auf dem Handy) ----------
  var bestwert = Math.max(0, Number(lies(BEST)) || 0);
  var runde;
  function neueRunde() { runde = { schlange: reihe(NT), richtig: {}, herzen: HERZEN, punkte: 0, dauer: START_MS }; }
  neueRunde();
  function pauseRest() { var bis = Number(lies(PAUSE)) || 0, r = bis - Date.now(); return r > 0 ? Math.min(r, PAUSE_MS) : 0; }

  // ---------- Seite ----------
  document.title = U.titel + ' – ' + A.kopfzeile;
  document.getElementById('kopfzeile').textContent = A.kopfzeile + ' · ' + U.ab;
  document.getElementById('titel').textContent = U.titel;
  var buehne = document.getElementById('fb-buehne');
  var uhr = null, rahmen = null, warte = null;
  function stoppe() { if (rahmen) cancelAnimationFrame(rahmen); rahmen = null; clearInterval(uhr); clearTimeout(warte); }

  function herzenHtml() {
    var h = '';
    for (var i = 0; i < HERZEN; i++) h += '<span class="' + (i < runde.herzen ? '' : 'fb-herz-weg') + '">❤️</span>';
    return h;
  }
  function leisteHtml(turbo) {
    if (!turbo) {
      return '<div class="fb-leiste" id="fb-leiste"><span class="fb-zahl">' + esc(ersetze(T.zaehler, { x: anzahl(ruhig.richtig), y: N })) + '</span>' +
        '<span class="fb-ruhig-marke">⏸️ ohne Zeitdruck</span></div>';
    }
    return '<div class="fb-leiste" id="fb-leiste"><span class="fb-herzen" aria-label="' + runde.herzen + ' Herzen">' + herzenHtml() + '</span>' +
      '<span class="fb-zahl">' + esc(ersetze(T.zaehler, { x: anzahl(runde.richtig), y: NT })) + '</span>' +
      '<span class="fb-punkte">' + runde.punkte.toLocaleString('de-DE') + ' P.</span></div>';
  }
  function legendeHtml() {
    return '<div class="fb-legende"><span class="fb-sicher">◀ ' + esc(knopfText('S')) + '</span><span class="fb-unsicher">' + esc(knopfText('U')) + ' ▶</span></div>';
  }
  function knoepfeHtml() {
    return '<div class="fb-knoepfe">' +
      '<button type="button" class="fb-knopf fb-sicher" data-k="S">◀ ' + esc(knopfText('S')) + '</button>' +
      '<button type="button" class="fb-knopf fb-unsicher" data-k="U">' + esc(knopfText('U')) + ' ▶</button></div>';
  }

  // Start: ruhige Runde (oder, wenn schon geschafft, die Übersicht mit Turbo)
  function zeigeStart() {
    stoppe();
    if (ruhig.fertig) return zeigeRuhigFertig();
    var begonnen = anzahl(ruhig.richtig) > 0 || anzahl(ruhig.fehler) > 0;
    buehne.innerHTML = '<p class="fb-text">' + fmt(R.start) + '</p>' + legendeHtml() +
      '<button type="button" class="knopf" id="fb-los">' + esc(begonnen ? R.weiterKnopf : R.startKnopf) + '</button>';
    document.getElementById('fb-los').addEventListener('click', spieleRuhig);
  }

  // Ein Paket liegt auf dem stehenden Band und wartet
  function spieleRuhig() {
    stoppe();
    if (!ruhig.schlange.length) return ruhigEnde();
    var i = ruhig.schlange[0], k = U.karten[i];
    buehne.innerHTML = leisteHtml(false) +
      '<div class="fb-band fb-band-ruhig" id="fb-band"><div class="fb-paket" id="fb-paket">' + fmt(k.text) + '</div></div>' +
      knoepfeHtml() + '<div id="fb-rueck"></div>';
    var paket = document.getElementById('fb-paket'), entschieden = false;
    var knoepfe = buehne.querySelectorAll('.fb-knopf');
    Array.prototype.forEach.call(knoepfe, function (b) {
      b.addEventListener('click', function () { antwort(b.getAttribute('data-k')); });
    });
    function antwort(wahl) {
      if (entschieden) return;
      entschieden = true;
      Array.prototype.forEach.call(knoepfe, function (b) { b.disabled = true; });
      var rueck = document.getElementById('fb-rueck');
      ruhig.schlange.shift();
      if (wahl === k.richtig) {
        ruhig.richtig[i] = true;
        merkeRuhig(); sende();
        paket.classList.add(wahl === 'S' ? 'links' : 'rechts');
        var leiste = document.getElementById('fb-leiste');
        if (leiste) leiste.outerHTML = leisteHtml(false);
        rueck.innerHTML = '<div class="fb-rueck fb-rueck-ok"><p class="fb-rueck-titel">' + esc(T.richtig) + '</p><p>' + fmt(k.erklaerung) + '</p></div>';
        warte = setTimeout(spieleRuhig, 1700);
        return;
      }
      ruhig.fehler[i] = true;
      if (ruhig.falsch[i] === undefined) ruhig.falsch[i] = wahl;
      spaeter(ruhig.schlange, i);
      merkeRuhig(); sende();
      paket.style.setProperty('--y', '0px');
      paket.classList.add('kaputt');
      rueck.innerHTML = '<div class="fb-rueck fb-rueck-nein"><p class="fb-rueck-titel">' + esc(T.falsch) + '</p>' +
        '<p>' + fmt(k.erklaerung) + '</p><p class="hinweis-klein">Das Paket kommt später noch einmal.</p>' +
        '<button type="button" class="knopf" id="fb-weiter">' + esc(T.weiter) + '</button></div>';
      var weiter = document.getElementById('fb-weiter');
      weiter.focus();
      weiter.addEventListener('click', spieleRuhig);
    }
  }

  function ruhigEnde() {
    ruhig.fertig = true;
    merkeRuhig(); sende();
    zeigeRuhigFertig();
  }

  // Geschafft + Merksatz + Hinweis aufs AB + freiwilliger Turbo
  function zeigeRuhigFertig() {
    stoppe();
    var rest = pauseRest();
    buehne.innerHTML = '<div class="fb-ende"><h2>' + esc(R.fertigTitel) + '</h2></div>' +
      '<div class="merksatz"><h2>' + esc(A.merksatzUeberschrift) + '</h2><p class="merksatz-text">' + fmt(U.merksatz) + '</p>' +
      (U.danach ? '<p class="merksatz-hinweis fb-danach">' + fmt(U.danach) + '</p>' : '') + '</div>' +
      '<div class="fb-turbo"><h2>' + esc(T.turboTitel) + '</h2><p class="fb-text">' + fmt(T.start) + '</p>' +
      '<p class="fb-text hinweis-klein">' + esc(ersetze(T.herzenText, { x: HERZEN })) + '</p>' +
      (bestwert ? '<p class="fb-text"><strong>' + esc(ersetze(T.bestwertText, { x: bestwert.toLocaleString('de-DE') })) + '</strong></p>' : '') +
      '<button type="button" class="knopf" id="fb-turbo"' + (rest ? ' disabled' : '') + '>' +
      esc(rest ? ersetze(T.pauseKnopf, { s: Math.ceil(rest / 1000) }) : T.startKnopf) + '</button></div>';
    var los = document.getElementById('fb-turbo');
    los.addEventListener('click', starteTurbo);
    if (rest) warteAufPause(los);
  }
  function starteTurbo() { if (!pauseRest()) { neueRunde(); spiele(); } }
  function warteAufPause(knopf) {
    clearInterval(uhr);
    uhr = setInterval(function () {
      var r = pauseRest();
      if (!document.body.contains(knopf)) { clearInterval(uhr); return; }
      if (r) { knopf.textContent = ersetze(T.pauseKnopf, { s: Math.ceil(r / 1000) }); return; }
      clearInterval(uhr); knopf.disabled = false; knopf.textContent = T.startKnopf;
    }, 250);
  }

  // Turbo: ein Paket fährt los
  function spiele() {
    stoppe();
    if (!runde.schlange.length) return ende();
    var i = runde.schlange[0], k = TK[i];
    buehne.innerHTML = leisteHtml(true) +
      '<div class="fb-band laeuft" id="fb-band"><div class="fb-zeit"><div class="fb-zeit-balken" id="fb-zeit"></div></div>' +
      '<div class="fb-paket" id="fb-paket">' + fmt(k.text) + '</div></div>' +
      knoepfeHtml() + '<div id="fb-rueck"></div>';
    var paket = document.getElementById('fb-paket'), zeit = document.getElementById('fb-zeit'), band = document.getElementById('fb-band');
    var weg = Math.max(60, band.clientHeight - paket.offsetHeight - 30);
    var t0 = jetzt(), dauer = runde.dauer, entschieden = false;
    function schritt() {
      var p = Math.min(1, (jetzt() - t0) / dauer);
      paket.style.transform = 'translateY(' + Math.round(p * weg) + 'px)';
      zeit.style.transform = 'scaleX(' + (1 - p) + ')';
      if (p >= 1) return antwort(null, p);
      rahmen = requestAnimationFrame(schritt);
    }
    rahmen = requestAnimationFrame(schritt);
    var knoepfe = buehne.querySelectorAll('.fb-knopf');
    Array.prototype.forEach.call(knoepfe, function (b) {
      b.addEventListener('click', function () { antwort(b.getAttribute('data-k'), Math.min(1, (jetzt() - t0) / dauer)); });
    });

    function antwort(wahl, p) {
      if (entschieden) return;
      entschieden = true;
      stoppe();
      band.classList.remove('laeuft');
      Array.prototype.forEach.call(knoepfe, function (b) { b.disabled = true; });
      var rueck = document.getElementById('fb-rueck');
      runde.schlange.shift();
      if (wahl === k.richtig) {
        runde.richtig[i] = true;
        runde.punkte += 100 + Math.round(100 * (1 - p)) + 10 * anzahl(runde.richtig);
        runde.dauer = Math.max(MIN_MS, runde.dauer - SCHRITT_MS);
        paket.classList.add(wahl === 'S' ? 'links' : 'rechts');
        rueck.innerHTML = '<div class="fb-rueck fb-rueck-ok"><p class="fb-rueck-titel">' + esc(T.richtig) + '</p></div>';
        warte = setTimeout(spiele, 650);
        return;
      }
      // falsch oder zu spät
      runde.herzen -= 1;
      spaeter(runde.schlange, i);
      paket.style.setProperty('--y', Math.round(p * weg) + 'px');
      paket.classList.add('kaputt');
      var leiste = document.getElementById('fb-leiste');
      if (leiste) { leiste.outerHTML = leisteHtml(true); document.getElementById('fb-leiste').classList.add('wackeln'); }
      var letzt = runde.herzen <= 0;
      rueck.innerHTML = '<div class="fb-rueck fb-rueck-nein"><p class="fb-rueck-titel">' + esc(wahl ? T.falsch : T.zuSpaet) + '</p>' +
        '<p>' + fmt(k.erklaerung) + '</p>' +
        '<button type="button" class="knopf" id="fb-weiter">' + esc(letzt ? T.weiterLetzt : T.weiter) + '</button></div>';
      var weiter = document.getElementById('fb-weiter');
      weiter.focus();
      weiter.addEventListener('click', function () {
        if (letzt) return keineHerzen();
        spiele();
      });
    }
  }

  function keineHerzen() {
    stoppe();
    schreib(PAUSE, Date.now() + PAUSE_MS);
    neueRunde();
    buehne.innerHTML = '<div class="fb-ende"><h2>' + esc(A.herzenWegTitel) + '</h2><p>' + fmt(T.herzenWeg) + '</p>' +
      '<button type="button" class="knopf" id="fb-turbo" disabled></button>' +
      '<button type="button" class="knopf knopf-zweit" id="fb-zurueck">' + esc(T.zurueckKnopf) + '</button></div>';
    var los = document.getElementById('fb-turbo');
    los.textContent = ersetze(T.pauseKnopf, { s: Math.ceil(PAUSE_MS / 1000) });
    los.addEventListener('click', starteTurbo);
    document.getElementById('fb-zurueck').addEventListener('click', zeigeRuhigFertig);
    if (pauseRest()) warteAufPause(los); else { los.disabled = false; los.textContent = T.startKnopf; }
  }

  function ende() {
    stoppe();
    var neuerBestwert = runde.punkte > bestwert;
    if (neuerBestwert) { bestwert = runde.punkte; schreib(BEST, bestwert); }
    buehne.innerHTML = '<div class="fb-ende"><h2>' + esc(T.fertigTitel) + '</h2>' +
      '<p class="fb-gross">' + runde.punkte.toLocaleString('de-DE') + ' P.</p>' +
      '<p>' + esc(neuerBestwert ? T.neuerBestwert : ersetze(T.bestwertText, { x: bestwert.toLocaleString('de-DE') })) + '</p>' +
      '<button type="button" class="knopf" id="fb-nochmal">' + esc(T.nochmalKnopf) + '</button>' +
      '<button type="button" class="knopf knopf-zweit" id="fb-zurueck">' + esc(T.zurueckKnopf) + '</button></div>';
    document.getElementById('fb-nochmal').addEventListener('click', starteTurbo);
    document.getElementById('fb-zurueck').addEventListener('click', zeigeRuhigFertig);
  }

  zeigeStart();

  // ---------- Namenseingabe mit Klassenwahl (anmeldung.js), gleiche Schlüssel wie app.js ----------
  anmeldung = KB1Anmeldung({
    server: SERVER, raum: U.raum, texte: A, sperrwoerter: E.sperrwoerter, klassen: KLASSEN,
    schluessel: { name: GEMEINSAM + 'name', geraet: GEMEINSAM + 'geraet', klasse: GEMEINSAM + 'klasse', bestaetigt: GEMEINSAM + 'bestaetigt' },
    bereich: document.getElementById('name-bereich'), zeile: document.getElementById('name-zeile'),
    uebung: document.getElementById('uebung-teil'), stand: stand
  });
})();
