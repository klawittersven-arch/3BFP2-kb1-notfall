/* KB I · Woche 6 – Beamer-Ansicht zur Team-Rallye (freiwillig, nur lesen, ohne Kennwort).
 * Drei feste Spalten, nichts wechselt: Unterwegs · Etappenziel (Einlauf nach dem Ziel-Quiz) · Gesamtwertung (alle Teams,
 * Rallye-Punkte je Teil und Summe; neue Punkte leuchten kurz auf, Aufsteiger bekommen einen Pfeil).
 * Adresse: beamer.html?klasse=k1 (3BFP2/1) bzw. ?klasse=k2 (3BFP2/2) · Probe: ?klasse=probe · Vorschau ohne Netz: ?demo=1
 * Mit &ab=2 zeigt der QR-Code auf die Handy-Seite von AB 2. */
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
  var TEILE = ['ziel', 'venn', 'gitter', 'sprint'];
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

  function namenChips(liste, mitFall) {
    return '<div class="namen">' + liste.map(function (p) {
      return '<span class="name ' + (mitFall ? p.fall : '') + (p.aktiv ? '' : ' blass') + '">' + (mitFall && p.fall ? p.fall + ' · ' : '') + esc(p.name) + '</span>';
    }).join('') + '</div>';
  }
  function teamZeile(d) {
    return '<div class="team" style="background:' + d.farbe + '"><span class="tier">' + d.emoji + '</span><span>' + d.namen.map(esc).join(' & ') +
      (d.art === 'solo' ? ' · allein' : '') + '</span></div>';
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
    var s = b.statistik;
    el('c-arbeiten').textContent = s.arbeiten;
    el('c-warten').textContent = s.warten + (s.ab2Suchen || 0);
    el('c-duette').textContent = s.duette;
    el('c-ziel').textContent = s.imZiel;

    // Spalte 1: Unterwegs (nur Gruppen, in denen jemand ist)
    var nachName = function (a, c) { return a.name < c.name ? -1 : 1; };
    var arbeiten = b.personen.filter(function (p) { return p.status === 'arbeitet'; }).sort(nachName);
    var warten = b.personen.filter(function (p) { return p.status === 'wartet'; }).sort(function (a, c) { return c.wartetSeit - a.wartetSeit; });
    var ab2 = b.personen.filter(function (p) { return p.status === 'ab2' || p.status === 'ab2pool'; }).sort(nachName);
    var inPhase = function (ph) { return b.duette.filter(function (d) { return d.phase === ph; }).map(teamZeile).join(''); };
    var html =
      gruppe('✍️ Allein am Blatt', arbeiten.length ? namenChips(arbeiten, true) : '') +
      gruppe('🚏 Wartet auf ein Team', warten.length ? namenChips(warten, true) : '') +
      gruppe('🤝 Setzen sich zusammen', inPhase('treffen')) +
      gruppe('🗣️ Etappe 1 · erklären', inPhase('erklaeren')) +
      gruppe('📝 Etappe 2 · A1 und B1', inPhase('quiz')) +
      gruppe('❓ Etappe 2 · Handeln-Check', inPhase('check')) +
      gruppe('🔎 AB 2 · sucht das Team', ab2.length ? namenChips(ab2, false) : '') +
      gruppe('🔵 AB 2 · Venn-Diagramm', inPhase('venn'));
    el('unterwegs').innerHTML = html || '<span class="leer">Niemand mehr unterwegs.</span>';

    // Spalte 2: Etappenziel – Einlauf nach dem Ziel-Quiz
    var nachId = {}; b.duette.forEach(function (d) { nachId[d.id] = d; });
    el('ziel').innerHTML = b.rangliste.length ? b.rangliste.map(function (id, k) {
      var d = nachId[id];
      var neu = !erstesMal && !bekannteZiele[id];
      bekannteZiele[id] = true;
      return '<li class="' + (neu ? 'neu' : '') + '"><span class="pl">' + (k + 1) + '.</span><span class="tier">' + d.emoji + '</span><span class="wer" title="' + esc(d.namen.join(' & ')) + '">' + kurzNamen(d.namen) + '</span>' +
        '<span class="zeit">' + mmss(d.zielAt - b.angelegt) + (d.punkte.ziel ? '<br><small>+' + d.punkte.ziel + ' P.</small>' : '') + '</span></li>';
    }).join('') : '<li><span class="leer">Noch kein Team am Etappenziel.</span></li>';

    // Spalte 3: Gesamtwertung – alle Teams
    var mitVenn = b.duette.some(function (d) { return d.punkte.venn > 0; });
    // Der Skalen-Sprint ist eine Überraschung (am Handy erst nach dem Wortgitter) – Spalte erst mit den ersten Punkten
    var mitSprint = b.duette.some(function (d) { return d.punkte.sprint > 0; });
    var spalten = TEILE.filter(function (k) { return (k !== 'venn' || mitVenn) && (k !== 'sprint' || mitSprint); });
    var neuStand = {};
    var zeilen = b.gesamt.map(function (id, k) {
      var d = nachId[id];
      var vorher = alt && alt[id];
      neuStand[id] = { platz: k + 1, punkte: d.punkte };
      var hoch = vorher && vorher.platz > k + 1 && d.punkte.gesamt > 0 ? '<span class="hoch">↑' + (vorher.platz - k - 1) + '</span>' : '';
      var zelle = function (key) {
        var w = d.punkte[key] || 0;
        var plus = vorher && w > (vorher.punkte[key] || 0) ? '<span class="plus">+' + (w - (vorher.punkte[key] || 0)) + '</span>' : '';
        return '<td class="' + (w ? '' : 'null') + '">' + (w || '–') + plus + '</td>';
      };
      var unterwegs = !d.punkte.gesamt;
      return '<tr class="' + (unterwegs ? 'unterwegs' : '') + (vorher && d.punkte.gesamt > vorher.punkte.gesamt ? ' neu' : '') + '">' +
        '<td>' + (unterwegs ? '' : (k + 1) + '.') + '</td>' +
        '<td class="team2"><span class="tier">' + d.emoji + '</span> ' + d.namen.map(esc).join(' & ') + hoch + '</td>' +
        spalten.map(zelle).join('') + '<td>' + (d.punkte.gesamt || '–') + '</td></tr>';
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
          var pk = { ziel: amZiel ? 100 - 5 * (di % 4) : 0, venn: 0, gitter: amZiel && dz > 1 ? Math.min(87, 40 + dz * 6 - di * 3) : 0, sprint: amZiel && dz > 3 ? Math.min(100, 30 + dz * 5 + di * 2) : 0 };
          pk.gesamt = pk.ziel + pk.venn + pk.gitter + pk.sprint;
          duette.push({ id: 'd' + di, nr: di + 1, emoji: zeichen[di][0], farbe: zeichen[di][1], art: 'ab', phase: p, namen: [namen[i], namen[i + 1]],
            zielAt: amZiel ? demoStart + (di * 5 + 16) * 1000 + 900 * 1000 : 0, punkte: pk });
        }
      } else if (i < nD * 2 + 3) personen.push({ name: namen[i], fall: fall, status: 'wartet', aktiv: true, wartetSeit: 4000 * (i - nD * 2 + 1) });
      else personen.push({ name: namen[i], fall: fall, status: 'arbeitet', aktiv: i % 5 !== 0, wartetSeit: 0 });
    }
    var einlauf = duette.filter(function (d) { return d.zielAt; }).sort(function (a, b) { return a.zielAt - b.zielAt; });
    var gesamt = duette.slice().sort(function (a, b) { return b.punkte.gesamt - a.punkte.gesamt || a.nr - b.nr; });
    return { ok: true, angelegt: demoStart, personen: personen, duette: duette,
      rangliste: einlauf.map(function (d) { return d.id; }), gesamt: gesamt.map(function (d) { return d.id; }),
      statistik: { arbeiten: personen.filter(function (p) { return p.status === 'arbeitet'; }).length, warten: personen.filter(function (p) { return p.status === 'wartet'; }).length, duette: duette.length, imZiel: einlauf.length, personen: personen.length, ab2Suchen: 0 } };
  }

  function holen() {
    if (demo) { zeichnen(demoDaten()); setTimeout(holen, 2000); return; }
    fetch(SERVER + '/api/duett/beamer?klasse=' + encodeURIComponent(klasse)).then(function (r) { return r.json(); }).then(function (b) {
      if (b && b.ok) { zeichnen(b); el('fuss').textContent = 'Stand ' + new Date().toLocaleTimeString('de-DE') + ' · Diese Ansicht ist freiwillig – die Handys funktionieren auch ohne Beamer. Namen werden am selben Tag automatisch gelöscht.'; }
    }).catch(function () {
      el('fuss').textContent = 'Keine Verbindung zum Server – neuer Versuch gleich. (Die Handys arbeiten trotzdem weiter.)';
    }).then(function () { setTimeout(holen, 1000 * (C.BEAMER_SEKUNDEN || 4)); });
  }
  holen();
})();
