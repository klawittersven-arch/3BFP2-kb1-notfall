/* KB I · TB 2 – Spiel „Das Befund-Förderband“ (kb1ab09, Raum kb1w3).
 * Befunde fahren als Pakete auf einem Förderband nach unten. Die SuS tippen rechtzeitig auf
 * „sicheres“ oder „unsicheres Frakturzeichen“. Jeder richtige Befund macht das Band schneller
 * (schnellerFaktor: Fahrzeit × Faktor, sonst schnellerSekunden: Fahrzeit − Sekunden; nie unter minSekunden).
 * Fehler oder zu spät: ein Herz weg, Erklärung lesen, das Paket kommt später noch einmal.
 * Alle Herzen weg: Pause (herzenPauseSekunden in einstellungen.js), dann neue Runde.
 * Fertig, wenn alle Karten einmal richtig sortiert sind.
 *
 * Fortschritt geht wie bei den Karten-Übungen an die Lehrerseite (Name, Medaillen, „Oft falsch“):
 *   geloest = richtig sortierte Karten der Runde · erster = davon ohne Fehler · neu = Neustarts ·
 *   falsch = je Karte die zuerst gewählte falsche Antwort („2-S“). Zu spät zählt als Fehler, aber nicht in „falsch“.
 * Texte, Karten und Tempo stehen in inhalte.js (kb1ab09, Abschnitt „spiel“). */
(function () {
  'use strict';

  var A = INHALTE.allgemein;
  var E = window.EINSTELLUNGEN || {};
  var id = document.body.getAttribute('data-uebung');
  var U = INHALTE[id];
  var T = U.spiel || {};
  var PRAEFIX = 'kb1-tb2-';
  var GEMEINSAM = 'kb2-notfall-';
  var SPEICHER = PRAEFIX + id;
  var SERVER = String(E.serverAdresse || '').replace(/\/+$/, '');
  var KLASSEN = E.klassen || [];
  var PAUSE_MS = 1000 * (typeof E.herzenPauseSekunden === 'number' ? Math.max(0, E.herzenPauseSekunden) : 15);
  var PAUSE = SPEICHER + '-pause';
  var NEUSTARTS = SPEICHER + '-neustarts';
  var BEST = SPEICHER + '-bestwert';
  var HERZEN = T.herzen || 3;
  var START_MS = 1000 * (T.startSekunden || 11);
  var MIN_MS = 1000 * (T.minSekunden || 5);
  var SCHRITT_MS = 1000 * (T.schnellerSekunden || 0.6);
  var FAKTOR = (typeof T.schnellerFaktor === 'number' && T.schnellerFaktor > 0 && T.schnellerFaktor < 1) ? T.schnellerFaktor : 0;
  var N = U.karten.length;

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

  // ---------- Zustand der Runde ----------
  var neustarts = Math.min(99, Math.max(0, Number(lies(NEUSTARTS)) || 0));
  var bestwert = Math.max(0, Number(lies(BEST)) || 0);
  var runde;
  function neueRunde() {
    var reihe = [];
    for (var i = 0; i < N; i++) reihe.push(i);
    runde = { schlange: mische(reihe), richtig: {}, fehler: {}, falsch: {}, herzen: HERZEN, punkte: 0, dauer: START_MS, fertig: false };
  }
  neueRunde();
  function anzahl(o) { return Object.keys(o).length; }
  function stand() {
    var geloest = anzahl(runde.richtig);
    var erster = Object.keys(runde.richtig).filter(function (i) { return !runde.fehler[i]; }).length;
    return {
      uebung: id, geloest: geloest, gesamt: N, erster: erster, neu: neustarts,
      falsch: Object.keys(runde.falsch).map(function (i) { return U.karten[i].nummer + '-' + runde.falsch[i]; })
    };
  }
  var anmeldung = null;
  function sende() { if (anmeldung) anmeldung.sende(); }

  function pauseRest() { var bis = Number(lies(PAUSE)) || 0, r = bis - Date.now(); return r > 0 ? Math.min(r, PAUSE_MS) : 0; }

  // ---------- Seite ----------
  document.title = U.titel + ' – ' + A.kopfzeile;
  document.getElementById('kopfzeile').textContent = A.kopfzeile + ' · ' + U.ab;
  document.getElementById('titel').textContent = U.titel;
  var buehne = document.getElementById('fb-buehne');
  var uhr = null, rahmen = null;

  function herzenHtml() {
    var h = '';
    for (var i = 0; i < HERZEN; i++) h += '<span class="' + (i < runde.herzen ? '' : 'fb-herz-weg') + '">❤️</span>';
    return h;
  }
  function leisteHtml() {
    return '<div class="fb-leiste" id="fb-leiste"><span class="fb-herzen" aria-label="' + runde.herzen + ' Herzen">' + herzenHtml() + '</span>' +
      '<span class="fb-zahl">' + esc(ersetze(T.zaehler, { x: anzahl(runde.richtig), y: N })) + '</span>' +
      '<span class="fb-punkte">' + runde.punkte.toLocaleString('de-DE') + ' P.</span></div>';
  }
  function legendeHtml() {
    return '<div class="fb-legende"><span class="fb-sicher">◀ ' + esc(knopfText('S')) + '</span><span class="fb-unsicher">' + esc(knopfText('U')) + ' ▶</span></div>';
  }

  // Startbildschirm (auch nach der Pause)
  function zeigeStart() {
    stoppe();
    var rest = pauseRest();
    buehne.innerHTML =
      '<p class="fb-text">' + fmt(T.start) + '</p>' + legendeHtml() +
      '<p class="fb-text hinweis-klein">' + esc(ersetze(T.herzenText, { x: HERZEN })) + '</p>' +
      (bestwert ? '<p class="fb-text"><strong>' + esc(ersetze(T.bestwertText, { x: bestwert.toLocaleString('de-DE') })) + '</strong></p>' : '') +
      '<button type="button" class="knopf" id="fb-los"' + (rest ? ' disabled' : '') + '>' +
      esc(rest ? ersetze(T.pauseKnopf, { s: Math.ceil(rest / 1000) }) : T.startKnopf) + '</button>';
    var los = document.getElementById('fb-los');
    los.addEventListener('click', function () { if (!pauseRest()) { neueRunde(); spiele(); } });
    if (rest) warteAufPause(los);
  }
  function warteAufPause(knopf) {
    clearInterval(uhr);
    uhr = setInterval(function () {
      var r = pauseRest();
      if (!document.body.contains(knopf)) { clearInterval(uhr); return; }
      if (r) { knopf.textContent = ersetze(T.pauseKnopf, { s: Math.ceil(r / 1000) }); return; }
      clearInterval(uhr); knopf.disabled = false; knopf.textContent = T.startKnopf;
    }, 250);
  }
  function stoppe() { if (rahmen) cancelAnimationFrame(rahmen); rahmen = null; clearInterval(uhr); }

  // Ein Paket fährt los
  function spiele() {
    stoppe();
    if (!runde.schlange.length) return ende();
    var i = runde.schlange[0], k = U.karten[i];
    buehne.innerHTML = leisteHtml() +
      '<div class="fb-band laeuft" id="fb-band"><div class="fb-zeit"><div class="fb-zeit-balken" id="fb-zeit"></div></div>' +
      '<div class="fb-paket" id="fb-paket">' + fmt(k.text) + '</div></div>' +
      '<div class="fb-knoepfe">' +
      '<button type="button" class="fb-knopf fb-sicher" data-k="S">◀ ' + esc(knopfText('S')) + '</button>' +
      '<button type="button" class="fb-knopf fb-unsicher" data-k="U">' + esc(knopfText('U')) + ' ▶</button></div>' +
      '<div id="fb-rueck"></div>';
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
      if (wahl === k.richtig) {
        runde.schlange.shift();
        runde.richtig[i] = true;
        runde.punkte += 100 + Math.round(100 * (1 - p)) + 10 * anzahl(runde.richtig);
        runde.dauer = Math.max(MIN_MS, FAKTOR ? runde.dauer * FAKTOR : runde.dauer - SCHRITT_MS);
        paket.classList.add(wahl === 'S' ? 'links' : 'rechts');
        rueck.innerHTML = '<div class="fb-rueck fb-rueck-ok"><p class="fb-rueck-titel">' + esc(T.richtig) + '</p></div>';
        sende();
        setTimeout(spiele, 650);
        return;
      }
      // falsch oder zu spät
      runde.schlange.shift();
      runde.fehler[i] = true;
      if (wahl && runde.falsch[i] === undefined) runde.falsch[i] = wahl;
      runde.herzen -= 1;
      // Paket kommt später noch einmal (nicht sofort als Nächstes, wenn es geht)
      var pos = runde.schlange.length < 2 ? runde.schlange.length : 2 + Math.floor(Math.random() * (runde.schlange.length - 1));
      runde.schlange.splice(pos, 0, i);
      paket.style.setProperty('--y', Math.round(p * weg) + 'px');
      paket.classList.add('kaputt');
      var leiste = document.getElementById('fb-leiste');
      if (leiste) { leiste.outerHTML = leisteHtml(); var l2 = document.getElementById('fb-leiste'); l2.classList.add('wackeln'); }
      var titel = wahl ? T.falsch : T.zuSpaet;
      var letzt = runde.herzen <= 0;
      rueck.innerHTML = '<div class="fb-rueck fb-rueck-nein"><p class="fb-rueck-titel">' + esc(titel) + '</p>' +
        '<p>' + fmt(k.erklaerung) + '</p>' +
        '<button type="button" class="knopf" id="fb-weiter">' + esc(letzt ? T.weiterLetzt : T.weiter) + '</button></div>';
      sende();
      var weiter = document.getElementById('fb-weiter');
      weiter.focus();
      weiter.addEventListener('click', function () {
        if (letzt) return keineHerzen();
        spiele();
      });
    }
  }

  function keineHerzen() {
    neustarts = Math.min(99, neustarts + 1);
    schreib(NEUSTARTS, neustarts);
    schreib(PAUSE, Date.now() + PAUSE_MS);
    neueRunde();
    sende();
    buehne.innerHTML = '<div class="fb-ende"><h2>' + esc(A.herzenWegTitel) + '</h2><p>' + fmt(T.herzenWeg) + '</p>' +
      '<button type="button" class="knopf" id="fb-los" disabled></button></div>';
    var los = document.getElementById('fb-los');
    los.textContent = ersetze(T.pauseKnopf, { s: Math.ceil(PAUSE_MS / 1000) });
    los.addEventListener('click', function () { if (!pauseRest()) { neueRunde(); spiele(); } });
    if (pauseRest()) warteAufPause(los); else { los.disabled = false; los.textContent = T.startKnopf; }
  }

  function ende() {
    stoppe();
    runde.fertig = true;
    var neuerBestwert = runde.punkte > bestwert;
    if (neuerBestwert) { bestwert = runde.punkte; schreib(BEST, bestwert); }
    sende();
    buehne.innerHTML = '<div class="fb-ende"><h2>' + esc(T.fertigTitel) + '</h2>' +
      '<p class="fb-gross">' + runde.punkte.toLocaleString('de-DE') + ' P.</p>' +
      '<p>' + esc(neuerBestwert ? T.neuerBestwert : ersetze(T.bestwertText, { x: bestwert.toLocaleString('de-DE') })) + '</p></div>' +
      '<div class="merksatz"><h2>' + esc(A.merksatzUeberschrift) + '</h2><p class="merksatz-text">' + fmt(U.merksatz) + '</p>' +
      (U.danach ? '<p class="merksatz-hinweis">' + fmt(U.danach) + '</p>' : '') + '</div>' +
      '<button type="button" class="knopf knopf-zweit" id="fb-nochmal">' + esc(T.nochmalKnopf) + '</button>';
    document.getElementById('fb-nochmal').addEventListener('click', function () { neueRunde(); spiele(); });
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
