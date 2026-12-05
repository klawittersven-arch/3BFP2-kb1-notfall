/* KB I · Woche 6 – Beamer-Ansicht zur Team-Rallye (freiwillig, nur lesen, ohne Kennwort).
 * Drei feste Spalten, nichts wechselt: Unterwegs · Etappenziel (Einlauf nach dem Ziel-Quiz) · Gesamtwertung (alle Teams,
 * Rallye-Punkte je Teil und Summe; neue Punkte leuchten kurz auf, Aufsteiger bekommen einen Pfeil).
 * Adresse: beamer.html?klasse=k1 (3BFP2/1) bzw. ?klasse=k2 (3BFP2/2) · Probe: ?klasse=probe · Vorschau ohne Netz: ?demo=1
 * AB 1 (Standard): Etappenziel = Ziel-Quiz, Gesamtwertung = Etappenziel + Bonus Wortgitter.
 * Mit &ab=2: Ansicht für AB 2 – Etappenziel = Venn-Diagramm richtig, Gesamtwertung = Venn + Bonus Skalen-Sprint
 * (eigene Wertung, beginnt bei 0); der QR-Code zeigt auf die Handy-Seite von AB 2. */
(function () {
  'use strict';
  var C = window.W6_CONFIG || {};
  var T = window.W6;
  var SERVER = String(C.WORKER_URL || '').replace(/\/+$/, '');
  var params = new URLSearchParams(location.search);
  var klasse = params.get('klasse');
  var demo = params.get('demo') === '1';
  var KLASSEN = C.KLASSEN || [];
  var AB = params.get('ab') === '2' ? 2 : 1;
  var TEILE = AB === 2 ? ['venn', 'sprint'] : ['ziel', 'gitter'];
  if (AB === 2) {
    el('ab-titel').textContent = ' AB 2';
    el('untertitel').textContent = 'Kind oder alter Mensch? – Venn-Diagramm im Team';
    el('l-arbeiten').textContent = 'suchen ein Team';
    el('l-warten').textContent = 'beim Venn-Diagramm';
    el('ziel-info').textContent = 'Einlauf: Venn-Diagramm bei allen im Team richtig';
    el('gesamt-titel').textContent = '🏆 Gesamtwertung AB 2 (mit Bonus: Skalen-Sprint)';
  }
  var alt = null;          // letzter Stand: Platz und Punkte je Team (für ↑ und +N)
  var bekannteZiele = {};
  var erstesMal = true;

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function el(id) { return document.getElementById(id); }
  function mmss(ms) { var s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function klasseName(k) { if (k === 'probe') return 'Probe'; for (var i = 0; i < KLASSEN.length; i++) if (KLASSEN[i].kuerzel === k) return KLASSEN[i].name; return null; }

  if (!demo && !klasseName(klasse)) {
    el('haupt').outerHTML = '<div class="wahl"><p>Welche Klasse?</p>' + KLASSEN.map(function (k) {
      return '<a href="?klasse=' + k.kuerzel + '">' + esc(k.name) + '</a>';
    }).join('') + '<p style="font-size:1vw"><a href="?demo=1" style="background:#8A9A9E">Vorschau mit erfundenen Namen</a></p></div>';
    el('klasse').textContent = '';
    return;
  }
  el('klasse').textContent = demo ? 'Vorschau (erfundene Namen)' : klasseName(klasse);

  // QR-Code zur Handy-Seite (für alle, die noch kein Blatt haben)
  try {
    var q = [];
    if (klasse === 'probe') q.push('probe=1');
    if (AB === 2) q.push('ab=2');
    var ziel = new URL('duett.html' + (q.length ? '?' + q.join('&') : ''), location.href).href;
    new QRCode(el('qr'), { text: ziel, width: 256, height: 256, correctLevel: QRCode.CorrectLevel.M });
  } catch (e) { el('qr').hidden = true; }

  // ✕-Knöpfe zum Entfernen (nur sichtbar im Bearbeiten-Modus, siehe unten)
  function xPerson(p) { return p.ref ? '<button class="x" data-weg="person" data-ref="' + esc(p.ref) + '" data-name="' + esc(p.name) + '" title="Entfernen">✕</button>' : ''; }
  function xTeam(d) { return '<button class="x" data-weg="team" data-team="' + esc(d.id) + '" data-name="' + esc('Team ' + (d.tier || '') + ' (' + d.namen.join(' & ') + ')') + '" title="Team entfernen">✕</button>'; }
  function namenChips(liste, mitFall) {
    return '<div class="namen">' + liste.map(function (p) {
      return '<span class="name ' + (mitFall ? p.fall : '') + (p.aktiv ? '' : ' blass') + '">' + (mitFall && p.fall ? p.fall + ' · ' : '') + esc(p.name) + xPerson(p) + '</span>';
    }).join('') + '</div>';
  }
  function teamZeile(d) {
    return '<div class="team" style="background:' + d.farbe + '"><span class="tier">' + d.emoji + '</span><span style="flex:1">' + d.namen.map(esc).join(' & ') +
      (d.art === 'solo' ? ' · allein' : '') + '</span>' + xTeam(d) + '</div>';
  }
  // Kurzname für die schmale Spalte „Etappenziel“: nur die ersten 4 Buchstaben des Vornamens,
  // damit alle im Team in eine Zeile passen („Natasha K.“ → „Nata“, „Lest B smartphone S.“ → „Lest“)
  var KURZ_ZEICHEN = 4;
  function kurzName(name) {
    var vorname = String(name || '').replace(/\s+\S\.?$/, '').trim() || String(name || '');
    var erstes = vorname.split(/\s+/)[0];
    return Array.from(erstes).slice(0, KURZ_ZEICHEN).join('');
  }
  function kurzNamen(namen) {
    var k = namen.map(function (n) { return esc(kurzName(n)); });
    return k.length > 2 ? k.slice(0, -1).join(', ') + ' & ' + k[k.length - 1] : k.join(' & ');
  }
  function gruppe(titel, inhalt) { return inhalt ? '<div class="gruppe"><h3>' + titel + '</h3>' + inhalt + '</div>' : ''; }

  function zeichnen(b) {
    letzte = b;
    var s = b.statistik;
    var nachId = {}; b.duette.forEach(function (d) { nachId[d.id] = d; });
    var nachName = function (a, c) { return a.name < c.name ? -1 : 1; };
    var inPhase = function (ph) { return b.duette.filter(function (d) { return d.phase === ph; }).map(teamZeile).join(''); };
    var html;
    if (AB === 2) {
      // AB 2: wer ein Team sucht, Teams aus AB 1, die sich sammeln, Teams beim Venn-Diagramm
      var suchen = b.personen.filter(function (p) { return p.status === 'ab2' || p.status === 'ab2pool'; }).sort(nachName);
      var sammeln = b.personen.filter(function (p) { var d = p.duett && nachId[p.duett]; return p.ab2 && d && d.phase !== 'venn' && d.phase !== 'ziel2'; }).sort(nachName);
      el('c-arbeiten').textContent = suchen.length + sammeln.length;
      el('c-warten').textContent = s.ab2Venn || 0;
      el('c-duette').textContent = s.ab2Teams || 0;
      el('c-ziel').textContent = s.ab2Ziel || 0;
      html =
        gruppe('⏳ Team aus AB 1 sammelt sich', sammeln.length ? namenChips(sammeln, false) : '') +
        gruppe('🔎 Sucht ein Team', suchen.length ? namenChips(suchen, false) : '') +
        gruppe('🔵 Venn-Diagramm', inPhase('venn'));
    } else {
      el('c-arbeiten').textContent = s.arbeiten;
      el('c-warten').textContent = s.warten;
      el('c-duette').textContent = s.duette;
      el('c-ziel').textContent = s.imZiel;
      var arbeiten = b.personen.filter(function (p) { return p.status === 'arbeitet'; }).sort(nachName);
      var warten = b.personen.filter(function (p) { return p.status === 'wartet'; }).sort(function (a, c) { return c.wartetSeit - a.wartetSeit; });
      html =
        gruppe('✍️ Allein am Blatt', arbeiten.length ? namenChips(arbeiten, true) : '') +
        gruppe('🚏 Wartet auf ein Team', warten.length ? namenChips(warten, true) : '') +
        gruppe('🤝 Setzen sich zusammen', inPhase('treffen')) +
        gruppe('🗣️ Etappe 1 · erklären', inPhase('erklaeren')) +
        gruppe('📝 Etappe 2 · A1 und B1', inPhase('quiz')) +
        gruppe('❓ Etappe 2 · Handeln-Check', inPhase('check'));
    }
    el('unterwegs').innerHTML = html || '<span class="leer">Niemand mehr unterwegs.</span>';

    // Spalte 2: Etappenziel – Einlauf (AB 1: Ziel-Quiz, AB 2: Venn-Diagramm)
    var einlauf = AB === 2 ? (b.rangliste2 || []) : b.rangliste;
    el('ziel').innerHTML = einlauf.length ? einlauf.map(function (id, k) {
      var d = nachId[id];
      var neu = !erstesMal && !bekannteZiele[id];
      bekannteZiele[id] = true;
      var an = AB === 2 ? d.vennAt : d.zielAt, pkt = AB === 2 ? d.punkte.venn : d.punkte.ziel;
      return '<li class="' + (neu ? 'neu' : '') + '"><span class="pl">' + (k + 1) + '.</span><span class="tier">' + d.emoji + '</span><span class="wer" title="' + esc(d.namen.join(' & ')) + '">' + kurzNamen(d.namen) + '</span>' +
        '<span class="zeit">' + mmss(an - b.angelegt) + (pkt ? '<br><small>+' + pkt + ' P.</small>' : '') + '</span>' + xTeam(d) + '</li>';
    }).join('') : '<li><span class="leer">Noch kein Team am Etappenziel.</span></li>';

    // Spalte 3: Gesamtwertung – alle Teams dieser AB (Etappenziel + Bonus)
    var summe = AB === 2 ? 'ab2' : 'ab1';
    var liste = AB === 2 ? (b.gesamt2 || []) : b.gesamt;
    var spalten = TEILE;
    var neuStand = {};
    var zeilen = liste.map(function (id, k) {
      var d = nachId[id];
      var vorher = alt && alt[id];
      var gesamt = d.punkte[summe] || 0;
      neuStand[id] = { platz: k + 1, punkte: d.punkte };
      var hoch = vorher && vorher.platz > k + 1 && gesamt > 0 ? '<span class="hoch">↑' + (vorher.platz - k - 1) + '</span>' : '';
      var zelle = function (key) {
        var w = d.punkte[key] || 0;
        var plus = vorher && w > (vorher.punkte[key] || 0) ? '<span class="plus">+' + (w - (vorher.punkte[key] || 0)) + '</span>' : '';
        return '<td class="' + (w ? '' : 'null') + '">' + (w || '–') + plus + '</td>';
      };
      var unterwegs = !gesamt;
      return '<tr class="' + (unterwegs ? 'unterwegs' : '') + (vorher && gesamt > (vorher.punkte[summe] || 0) ? ' neu' : '') + '">' +
        '<td>' + (unterwegs ? '' : (k + 1) + '.') + '</td>' +
        '<td class="team2"><span class="tier">' + d.emoji + '</span> ' + d.namen.map(esc).join(' & ') + hoch + xTeam(d) + '</td>' +
        spalten.map(zelle).join('') + '<td>' + (gesamt || '–') + '</td></tr>';
    }).join('');
    el('gesamt').innerHTML = '<tr><th></th><th class="links">Team</th>' + spalten.map(function (k) { return '<th title="' + esc(T.punkteTeile[k].name) + '">' + T.punkteTeile[k].kurz + '</th>'; }).join('') + '<th>Punkte</th></tr>' +
      (zeilen || '<tr><td colspan="' + (spalten.length + 3) + '" class="leer">Noch keine Teams.</td></tr>');
    alt = neuStand;
    erstesMal = false;
  }

  /* ---------- Vorschau mit erfundenen Namen (ohne Netz) ---------- */
  var demoStart = Date.now();
  function demoDaten() {
    var t = (Date.now() - demoStart) / 1000;
    var namen = ['Ayşe K.', 'Ben M.', 'Chiara L.', 'Dawit T.', 'Elif S.', 'Fatima R.', 'Goran P.', 'Hanna W.', 'Ilir B.', 'Jana F.', 'Kofi A.', 'Lina D.', 'Marko V.', 'Nour H.', 'Olga Z.', 'Paul E.'];
    var zeichen = [['🦊', '#F28C28'], ['🐬', '#2E86DE'], ['🐸', '#27AE60'], ['🦄', '#D35DB3'], ['🐝', '#B7950B'], ['🐙', '#8E44AD'], ['🦁', '#C0752B']];
    var phasen = ['treffen', 'erklaeren', 'quiz', 'check', 'ziel'];
    var personen = [], duette = [];
    var nD = Math.min(7, Math.floor(t / 5));
    for (var i = 0; i < namen.length; i++) {
      var fall = i % 2 ? 'B' : 'A';
      var di = Math.floor(i / 2);
      if (di < nD) {
        var p = phasen[Math.min(4, Math.floor((t - di * 5) / 4))];
        personen.push({ name: namen[i], fall: fall, status: 'duett', aktiv: true, duett: 'd' + di, wartetSeit: 0 });
        if (i % 2 === 0) {
          var amZiel = p === 'ziel';
          var dz = amZiel ? Math.floor((t - di * 5 - 16) / 3) : 0;
          var bonus = amZiel && dz > 1 ? Math.min(87, 40 + dz * 6 - di * 3) : 0;
          var pk = AB === 2
            ? { ziel: 0, gitter: 0, venn: amZiel ? 100 - 5 * (di % 4) : 0, sprint: amZiel && dz > 1 ? Math.min(100, 30 + dz * 5 + di * 2) : 0 }
            : { ziel: amZiel ? 100 - 5 * (di % 4) : 0, gitter: bonus, venn: 0, sprint: 0 };
          pk.ab1 = pk.ziel + pk.gitter; pk.ab2 = pk.venn + pk.sprint;
          var zeit = amZiel ? demoStart + (di * 5 + 16) * 1000 + 900 * 1000 : 0;
          duette.push({ id: 'd' + di, nr: di + 1, emoji: zeichen[di][0], farbe: zeichen[di][1], art: 'ab', phase: AB === 2 ? (amZiel ? 'ziel2' : 'venn') : p, namen: [namen[i], namen[i + 1]],
            zielAt: AB === 2 ? 0 : zeit, vennAt: AB === 2 ? zeit : 0, punkte: pk });
        }
      } else if (i < nD * 2 + 3) personen.push({ name: namen[i], fall: fall, status: 'wartet', aktiv: true, wartetSeit: 4000 * (i - nD * 2 + 1) });
      else personen.push({ name: namen[i], fall: fall, status: 'arbeitet', aktiv: i % 5 !== 0, wartetSeit: 0 });
    }
    var an = function (d) { return AB === 2 ? d.vennAt : d.zielAt; };
    var summe = AB === 2 ? 'ab2' : 'ab1';
    var einlauf = duette.filter(an).sort(function (a, b) { return an(a) - an(b); });
    var gesamt = duette.slice().sort(function (a, b) { return b.punkte[summe] - a.punkte[summe] || a.nr - b.nr; });
    if (AB === 2) personen.forEach(function (p) { if (p.status === 'arbeitet' || p.status === 'wartet') p.status = 'ab2'; });
    var ids = function (l) { return l.map(function (d) { return d.id; }); };
    return { ok: true, angelegt: demoStart, personen: personen, duette: duette,
      rangliste: ids(einlauf), gesamt: ids(gesamt), rangliste2: ids(einlauf), gesamt2: ids(gesamt),
      statistik: { arbeiten: personen.filter(function (p) { return p.status === 'arbeitet'; }).length, warten: personen.filter(function (p) { return p.status === 'wartet'; }).length,
        duette: duette.length, imZiel: einlauf.length, personen: personen.length, ab2Suchen: 0, ab2Teams: duette.length,
        ab2Venn: duette.filter(function (d) { return d.phase === 'venn'; }).length, ab2Ziel: einlauf.length } };
  }

  /* ---------- Alte Einträge entfernen (Lehrkraft, mit PIN) ----------
     Die PIN ist das Geheimnis W6_LEHRER_PIN in Cloudflare. Sie wird nur in diesem Browser gespeichert
     (localStorage), damit die Lehrkraft sie nicht jedes Mal eintippen muss. Vor jedem Entfernen kommt eine Rückfrage. */
  var letzte = null;
  var bearbeiten = false, bearbeitenBis = 0;
  var PIN_KEY = 'w6-lehrer-pin';
  function pinLesen() { try { return localStorage.getItem(PIN_KEY) || ''; } catch (e) { return ''; } }
  function pinSchreiben(v) { try { if (v) localStorage.setItem(PIN_KEY, v); else localStorage.removeItem(PIN_KEY); } catch (e) { /* egal */ } }
  function bearbeitenSetzen(an) {
    bearbeiten = an;
    bearbeitenBis = an ? Date.now() + 5 * 60 * 1000 : 0;   // nach 5 Minuten schließt sich der Modus von selbst
    document.body.classList.toggle('bearbeiten', an);
    el('bearbeiten-knopf').textContent = an ? '✔ Fertig' : '🗑️ Einträge entfernen';
    if (!an && !demo) { clearTimeout(holTimer); holen(); }
  }
  function dialog(html) { el('dialog').innerHTML = html; el('dialog-hg').classList.add('offen'); }
  function dialogZu() { el('dialog-hg').classList.remove('offen'); el('dialog').innerHTML = ''; }
  function senden(daten) {
    daten.klasse = klasse;
    daten.pin = pinLesen();
    return fetch(SERVER + '/api/duett/beamer/entfernen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(daten) })
      .then(function (r) { return r.json(); });
  }
  function fehlerText(j) {
    if (!j) return 'Keine Verbindung zum Server.';
    if (j.grund === 'keine-pin') return 'Auf dem Server ist noch keine Lehrer-PIN eingerichtet. Einrichten in Cloudflare: Workers & Pages → kb1-notfall → Einstellungen → Variablen und Geheimnisse → Hinzufügen (Typ „Geheimnis“, Name <b>W6_LEHRER_PIN</b>, Wert = Ihre PIN).';
    if (j.grund === 'pin') return 'Die PIN stimmt nicht.';
    if (j.grund === 'gesperrt') return 'Zu viele falsche PINs – bitte in ' + (j.minuten || 10) + ' Minuten noch einmal versuchen.';
    if (j.grund === 'nicht-gefunden') return 'Den Eintrag gibt es nicht mehr.';
    return 'Das hat nicht geklappt.';
  }
  function pinFragen(meldung) {
    dialog('<h3>🔒 Lehrer-PIN</h3>' + (meldung ? '<p class="fehler">' + meldung + '</p>' : '<p>Zum Entfernen alter Einträge geben Sie bitte die Lehrer-PIN ein.</p>') +
      '<input type="password" id="pin" inputmode="numeric" autocomplete="off" aria-label="Lehrer-PIN">' +
      '<div class="knoepfe"><button class="zweit" id="d-ab">Abbrechen</button><button id="d-ok">Weiter</button></div>');
    var feld = el('pin');
    feld.focus();
    var weiter = function () {
      var v = feld.value.trim();
      if (!v) return;
      pinSchreiben(v);
      senden({ art: 'pruefen' }).then(function (j) {
        if (j && j.ok) { dialogZu(); bearbeitenSetzen(true); return; }
        if (!j || j.grund !== 'keine-pin') pinSchreiben('');
        if (j && j.grund === 'keine-pin') { dialog('<h3>Lehrer-PIN fehlt</h3><p>' + fehlerText(j) + '</p><div class="knoepfe"><button id="d-ab">OK</button></div>'); el('d-ab').onclick = dialogZu; return; }
        pinFragen(fehlerText(j));
      }).catch(function () { pinFragen(fehlerText(null)); });
    };
    el('d-ok').onclick = weiter;
    feld.onkeydown = function (e) { if (e.key === 'Enter') weiter(); if (e.key === 'Escape') dialogZu(); };
    el('d-ab').onclick = dialogZu;
  }
  function frageEntfernen(knopf) {
    var art = knopf.getAttribute('data-weg');
    var wer = knopf.getAttribute('data-name');
    var text = art === 'team'
      ? '<p><b>' + esc(wer) + '</b> wird mit allen Punkten entfernt. Alle im Team verschwinden aus der Rallye.</p>'
      : '<p><b>' + esc(wer) + '</b> verschwindet aus der Rallye.</p>';
    dialog('<h3>Wollen Sie wirklich ' + (art === 'team' ? 'dieses Team' : 'diesen Nutzer') + ' entfernen?</h3>' + text +
      '<p style="font-size:.9vw;color:#4A5A5E">Ist das Handy noch offen, fragt es, ob die Person wieder mitmachen möchte.</p>' +
      '<div class="knoepfe"><button class="zweit" id="d-ab">Abbrechen</button><button class="rot" id="d-ok">Ja, entfernen</button></div>');
    el('d-ab').onclick = dialogZu;
    el('d-ok').onclick = function () {
      el('d-ok').disabled = true;
      senden(art === 'team' ? { art: 'team', team: knopf.getAttribute('data-team') } : { art: 'person', ref: knopf.getAttribute('data-ref') }).then(function (j) {
        if (j && j.ok) { dialogZu(); bearbeitenBis = Date.now() + 5 * 60 * 1000; zeichnen(j); return; }
        if (j && (j.grund === 'pin' || j.grund === 'keine-pin')) { pinSchreiben(''); bearbeitenSetzen(false); pinFragen(fehlerText(j)); return; }
        dialog('<h3>Nicht entfernt</h3><p>' + fehlerText(j) + '</p><div class="knoepfe"><button id="d-ab">OK</button></div>');
        el('d-ab').onclick = dialogZu;
      }).catch(function () {
        dialog('<h3>Nicht entfernt</h3><p>' + fehlerText(null) + '</p><div class="knoepfe"><button id="d-ab">OK</button></div>');
        el('d-ab').onclick = dialogZu;
      });
    };
  }
  if (demo) el('bearbeiten-knopf').hidden = true;
  el('bearbeiten-knopf').onclick = function () {
    if (bearbeiten) { bearbeitenSetzen(false); return; }
    if (pinLesen()) {
      senden({ art: 'pruefen' }).then(function (j) {
        if (j && j.ok) bearbeitenSetzen(true);
        else { if (!j || j.grund !== 'keine-pin') pinSchreiben(''); pinFragen(fehlerText(j)); }
      }).catch(function () { pinFragen(fehlerText(null)); });
    } else pinFragen('');
  };
  el('bearbeiten-fertig').onclick = function () { bearbeitenSetzen(false); };
  // Nach dem Bearbeiten gleich den neuen Stand holen
  document.addEventListener('click', function (e) {
    var k = e.target.closest ? e.target.closest('[data-weg]') : null;
    if (k && bearbeiten) frageEntfernen(k);
  });
  setInterval(function () { if (bearbeiten && Date.now() > bearbeitenBis && !el('dialog-hg').classList.contains('offen')) bearbeitenSetzen(false); }, 10000);

  var holTimer = null;
  function holen() {
    if (demo) { zeichnen(demoDaten()); setTimeout(holen, 2000); return; }
    fetch(SERVER + '/api/duett/beamer?klasse=' + encodeURIComponent(klasse)).then(function (r) { return r.json(); }).then(function (b) {
      // Während des Bearbeitens bleibt die Ansicht stehen (sonst verschwinden die ✕-Knöpfe beim Antippen unter dem Finger)
      if (b && b.ok && !bearbeiten) { zeichnen(b); el('fuss').textContent = 'Stand ' + new Date().toLocaleTimeString('de-DE') + ' · Diese Ansicht ist freiwillig – die Handys funktionieren auch ohne Beamer. Namen werden am selben Tag automatisch gelöscht.'; }
    }).catch(function () {
      el('fuss').textContent = 'Keine Verbindung zum Server – neuer Versuch gleich. (Die Handys arbeiten trotzdem weiter.)';
    }).then(function () { clearTimeout(holTimer); holTimer = setTimeout(holen, 1000 * (C.BEAMER_SEKUNDEN || 4)); });
  }
  holen();
})();
