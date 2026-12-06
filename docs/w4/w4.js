/* KB I · Woche 4 – gemeinsame Hilfen der Handy-Übungen (unabhängig von Woche 2).
   - Bausteine für die Oberfläche, Uhr, Fortschritt
   - anonyme Fortschrittsmeldung für die freiwillige Lehreransicht (eigener Worker, siehe config.js):
     kein Raumcode, keine Namen – nur „Schritt x von n, fertig ja/nein“. Ohne Netz laufen alle Übungen allein. */
'use strict';
var A = (function () {
  var CFG = window.W4_CONFIG || { WORKER_URL: '' };

  /* ---------- Oberfläche ---------- */
  function el(tag, attrs) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k === 'fett') e.appendChild(fett(attrs[k]));
      else if (k === 'klasse') e.className = attrs[k];
      else if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    });
    for (var i = 2; i < arguments.length; i++) {
      var k2 = arguments[i];
      if (k2 === null || k2 === undefined || k2 === false) continue;
      if (Array.isArray(k2)) k2.forEach(function (x) { if (x) e.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); });
      else e.appendChild(typeof k2 === 'string' ? document.createTextNode(k2) : k2);
    }
    return e;
  }
  // **fett** → <strong>
  function fett(text) {
    var f = document.createDocumentFragment();
    String(text).split(/(\*\*[^*]+\*\*)/g).forEach(function (t) {
      if (!t) return;
      if (t.indexOf('**') === 0) f.appendChild(el('strong', { text: t.slice(2, -2) }));
      else f.appendChild(document.createTextNode(t));
    });
    return f;
  }
  function leeren(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }
  function mischen(a) {
    var b = a.slice();
    for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t; }
    return b;
  }
  function kopf(titel) {
    document.title = titel + ' – KB I Notfallsituationen';
    document.getElementById('kopfzeile').textContent = W4.kopfzeile;
    document.getElementById('titel').textContent = titel;
  }
  function haupt() { return leeren(document.getElementById('haupt')); }
  function fortschritt(nr, gesamt) {
    return el('div', { klasse: 'fortschritt', role: 'status' },
      el('span', { text: nr + ' / ' + gesamt }),
      el('span', { klasse: 'spur' }, el('span', { klasse: 'balken', style: 'width:' + Math.round(100 * nr / gesamt) + '%' })));
  }
  // Zählt herunter; onTick(rest) jede Sekunde, onEnde() bei 0. Rückgabe: { stop }
  function uhr(sekunden, onTick, onEnde) {
    var rest = sekunden, aus = false;
    var t = setInterval(function () {
      if (aus) return;
      rest--;
      if (onTick) onTick(rest);
      if (rest <= 0) { aus = true; clearInterval(t); if (onEnde) onEnde(); }
    }, 1000);
    if (onTick) onTick(rest);
    return { stop: function () { aus = true; clearInterval(t); } };
  }
  function uhrAnzeige(sekunden) {
    var rest = el('span', { klasse: 'rest' });
    var zahl = el('span', { text: sekunden + ' s' });
    var box = el('div', { klasse: 'uhr', 'aria-live': 'off' }, el('span', { text: '⏱' }), el('span', { klasse: 'spur' }, rest), zahl);
    return { box: box, setzen: function (r) { zahl.textContent = Math.max(0, r) + ' s'; rest.style.width = Math.max(0, 100 * r / sekunden) + '%'; } };
  }

  /* ---------- Speicher (freiwillig, nur Bequemlichkeit) ---------- */
  function lesen(k) { try { return JSON.parse(localStorage.getItem('w4-' + k)); } catch (e) { return null; } }
  function schreiben(k, v) { try { localStorage.setItem('w4-' + k, JSON.stringify(v)); } catch (e) { /* ohne Speicher weiter */ } }
  function geraetId() {
    var id = lesen('geraet');
    if (!id || !/^[a-z0-9]{10,40}$/.test(id)) {
      id = ''; var z = 'abcdefghijkmnpqrstuvwxyz23456789';
      for (var i = 0; i < 16; i++) id += z[Math.floor(Math.random() * z.length)];
      schreiben('geraet', id);
    }
    return id;
  }

  /* ---------- Fortschritt anonym melden (für die freiwillige Lehreransicht) ----------
     Nur Übung, Schritt x von n und „fertig“ – mit einer zufälligen Geräte-ID, ohne Namen. Fehler werden ignoriert. */
  function fortschrittMelden(uebung, schritt, von, fertig) {
    if (!CFG.WORKER_URL || !uebung) return;
    var body = { geraet: geraetId(), uebung: uebung, schritt: Math.max(0, Math.min(schritt, von)), von: von, fertig: !!fertig };
    try {
      fetch(CFG.WORKER_URL + '/api/fortschritt', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true })
        .catch(function () { /* egal */ });
    } catch (e) { /* egal */ }
  }
  function anonymHinweis() {
    return CFG.WORKER_URL ? el('p', { klasse: 'leise klein', text: '🔒 Anonym: Ihr Handy meldet nur, wie weit Sie sind – ohne Namen, ohne Antworten.' }) : null;
  }

  /* ---------- Startbildschirm ---------- */
  function start(o) {
    kopf(o.titel);
    var h = haupt();
    var knopf = el('button', { klasse: 'knopf', type: 'button', text: o.knopf || 'Los geht’s' });
    knopf.addEventListener('click', function () { knopf.disabled = true; o.los(); setTimeout(function () { knopf.disabled = false; }, 1500); });
    h.appendChild(el('section', { klasse: 'karte' },
      el('h2', { text: o.titel }),
      (o.absaetze || []).map(function (t) { return typeof t === 'string' ? el('p', { fett: t }) : t; }),
      o.regel ? el('div', { klasse: 'hinweis', fett: o.regel }) : null,
      knopf,
      o.anonym === false ? null : anonymHinweis()));
  }

  /* ---------- Quiz mit Karten (Schon fertig?) ----------
     o.karten: Liste; o.zeigen(karte, box, fertig) baut die Karte und ruft fertig(richtig, erklaerung) auf.
     Optional: o.beiAntwort({ karte, richtig, beantwortet, punkte, gesamt }) nach jeder Antwort, o.beiNeustart() bei „Noch einmal“,
     o.anonym = false blendet den Hinweis „Anonym …“ aus (wenn die Übung mit Namen an die Beamer-Anzeige meldet).
     o.herzen = n: jeder Fehler kostet ein Herz; ist das letzte weg, beginnt die Übung von vorn – aber erst nach
     o.sperreSekunden (Standard 15) Sekunden Pause (gegen Durchklicken). Die Pause gilt auch nach dem Neuladen der Seite.
     o.beiHerzenWeg() wird aufgerufen, sobald das letzte Herz weg ist. */
  function herzenText(n) { var t = ''; for (var x = 0; x < n; x++) t += '❤️'; return t; }
  function quiz(o) {
    var reihenfolge = o.mischen ? mischen(o.karten) : o.karten.slice();
    var punkte = 0, i = 0, fehler = [];
    var HERZEN = Math.max(0, Number(o.herzen) || 0), herzen = HERZEN;
    var SPERRE_S = Number(o.sperreSekunden) || 15, SPERRE = 'sperre-' + o.uebung;
    function neuBeginnen() {
      reihenfolge = o.mischen ? mischen(o.karten) : o.karten.slice(); punkte = 0; i = 0; fehler = []; herzen = HERZEN;
      fortschrittMelden(o.uebung, 0, reihenfolge.length, false);
      if (o.beiNeustart) o.beiNeustart();
      weiter(); window.scrollTo(0, 0);
    }
    function herzLeiste() {
      if (!HERZEN) return null;
      var r = el('span', { klasse: 'herzen-reihe', role: 'img', 'aria-label': herzen + ' von ' + HERZEN + ' Herzen' });
      for (var x = 0; x < HERZEN; x++) r.appendChild(el('span', { klasse: x < herzen ? 'herz' : 'herz herz-weg', text: x < herzen ? '❤️' : '🤍' }));
      return el('div', { klasse: 'herz-leiste' }, r);
    }
    // Restliche Pause in Sekunden (0 = keine). Steht im Speicher, damit Neuladen die Pause nicht abkürzt.
    function restSperre() {
      var bis = Number(lesen(SPERRE)) || 0, rest = Math.ceil((bis - Date.now()) / 1000);
      return rest > 0 ? Math.min(rest, SPERRE_S) : 0;
    }
    // Knopf „Von vorn beginnen“ – erst nach der Pause antippbar (Countdown im Knopf)
    function neustartKnopf() {
      var k = el('button', { klasse: 'knopf', type: 'button' });
      var rest = restSperre();
      function frei() { k.disabled = false; k.textContent = 'Von vorn beginnen'; }
      if (rest > 0) {
        k.disabled = true;
        uhr(rest, function (r) { k.textContent = 'Von vorn beginnen (noch ' + Math.max(0, r) + ' s)'; }, frei);
      } else frei();
      k.addEventListener('click', function () { if (!k.disabled && restSperre() === 0) neuBeginnen(); });
      return k;
    }
    function herzenWegBox(mitText) {
      return el('div', { klasse: 'herzen-weg', role: 'alert' },
        el('p', { klasse: 'herzen-weg-symbol', 'aria-hidden': 'true', text: '💔' }),
        el('h2', { text: 'Keine Herzen mehr!' }),
        mitText ? el('p', { fett: 'Lesen Sie die Erklärung oben genau. In **' + SPERRE_S + ' Sekunden** können Sie von vorn beginnen.' }) :
          el('p', { fett: 'Sie haben alle Herzen verloren. Gleich können Sie von vorn beginnen.' }),
        neustartKnopf());
    }
    function weiter() {
      var h = haupt();
      if (i >= reihenfolge.length) return ende();
      var karte = reihenfolge[i];
      var box = el('section', { klasse: 'karte' });
      h.appendChild(fortschritt(i + 1, reihenfolge.length));
      var leiste = herzLeiste();
      if (leiste) h.appendChild(leiste);
      h.appendChild(box);
      o.zeigen(karte, box, function (richtig, erklaerung) {
        if (richtig) punkte++; else fehler.push(o.kennung ? o.kennung(karte) : String(i + 1));
        box.appendChild(el('div', { klasse: 'rueck ' + (richtig ? 'ok' : 'nein') },
          el('strong', { text: richtig ? '✓ Richtig' : '✗ Leider nicht richtig' }), el('span', { fett: erklaerung || '' })));
        if (!richtig && HERZEN) {
          herzen = Math.max(0, herzen - 1);
          var neu = herzLeiste();
          if (leiste && neu) { neu.classList.add('wackeln'); leiste.parentNode.replaceChild(neu, leiste); leiste = neu; }
          if (herzen <= 0) {
            schreiben(SPERRE, Date.now() + SPERRE_S * 1000);
            // diese Karte zählt nicht als geschafft (sonst wäre „8 von 8“ trotz verlorener Herzen möglich)
            if (o.beiAntwort) o.beiAntwort({ karte: karte, richtig: richtig, beantwortet: i, punkte: punkte, gesamt: reihenfolge.length, herzenWeg: true });
            if (o.beiHerzenWeg) o.beiHerzenWeg();
            var weg = herzenWegBox(true);
            box.appendChild(weg);
            setTimeout(function () { try { weg.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) { /* egal */ } }, 80);
            return;
          }
        }
        var k = el('button', { klasse: 'knopf', type: 'button', text: i + 1 < reihenfolge.length ? 'Weiter' : 'Ergebnis' });
        k.addEventListener('click', function () { i++; weiter(); window.scrollTo(0, 0); });
        box.appendChild(k);
        k.focus();
        fortschrittMelden(o.uebung, i + 1, reihenfolge.length, false);
        if (o.beiAntwort) o.beiAntwort({ karte: karte, richtig: richtig, beantwortet: i + 1, punkte: punkte, gesamt: reihenfolge.length });
      });
    }
    function ende() {
      var h = haupt();
      var gut = punkte >= Math.ceil(reihenfolge.length * 0.75);
      fortschrittMelden(o.uebung, reihenfolge.length, reihenfolge.length, true);
      h.appendChild(el('section', { klasse: 'karte ergebnis' },
        el('h2', { text: 'Ergebnis' }),
        el('div', { klasse: 'gross ' + (gut ? 'sieg' : 'niederlage'), text: punkte + ' / ' + reihenfolge.length }),
        el('p', { text: gut ? 'Sehr gut! Das sitzt.' : 'Lesen Sie die Erklärungen und den Merksatz noch einmal – dann neu starten.' }),
        el('button', { klasse: 'knopf', type: 'button', text: 'Noch einmal', onclick: neuBeginnen })));
    }
    start({ titel: o.titel, absaetze: [o.einleitung], anonym: o.anonym, knopf: 'Start',
      regel: HERZEN ? '**' + herzenText(HERZEN) + ' ' + ({ 2: 'Zwei', 3: 'Drei', 4: 'Vier', 5: 'Fünf' }[HERZEN] || HERZEN) + ' Herzen:** Ein Fehler kostet ein Herz. ' +
        'Sind ' + (HERZEN === 2 ? 'beide' : 'alle') + ' weg, beginnen Sie von vorn – nach einer Pause von ' + SPERRE_S + ' Sekunden.' : null,
      los: function () { fortschrittMelden(o.uebung, 0, reihenfolge.length, false); weiter(); } });
    // Seite während der Pause neu geladen? Dann zuerst die restliche Pause
    if (HERZEN && restSperre() > 0) haupt().appendChild(el('section', { klasse: 'karte' }, herzenWegBox(false)));
  }

  return { el: el, fett: fett, leeren: leeren, mischen: mischen, kopf: kopf, haupt: haupt, fortschritt: fortschritt, uhr: uhr, uhrAnzeige: uhrAnzeige, start: start, quiz: quiz, fortschrittMelden: fortschrittMelden, anonymHinweis: anonymHinweis, lesen: lesen, schreiben: schreiben, geraetId: geraetId, CFG: CFG };
})();
