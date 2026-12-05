/* KB I · Woche 6 – Beamer-Ansicht zur Team-Rallye (freiwillig, nur lesen, ohne Kennwort).
 * Spalten: Start/Warten · Teams unterwegs · Gesamtwertung (Zieleinlauf) · Etappen-Top-10 (wechselt alle 8 s).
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
  var PHASEN = ['treffen', 'erklaeren1', 'erklaeren2', 'quiz', 'venn'];   // Reihenfolge „unterwegs“ (AB 1, dann AB 2)
  var STUFEN_AB1 = ['treffen', 'erklaeren1', 'erklaeren2', 'quiz'];
  var ETAPPEN = ['quiz', 'venn', 'gitter', 'sprint'];
  var AB = params.get('ab') === '2' ? 2 : 1;
  var etappeNr = 0;
  var letzte = null;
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

  function zeichnen(b) {
    var s = b.statistik;
    el('c-arbeiten').textContent = s.arbeiten;
    el('c-warten').textContent = s.warten;
    el('c-duette').textContent = s.duette;
    el('c-ziel').textContent = s.imZiel;
    var arbeiten = b.personen.filter(function (p) { return p.status === 'arbeitet'; }).sort(function (a, c) { return a.name < c.name ? -1 : 1; });
    el('arbeiten').innerHTML = arbeiten.length ? arbeiten.map(function (p) {
      return '<span class="name ' + p.fall + (p.aktiv ? '' : ' blass') + '">' + p.fall + ' · ' + esc(p.name) + '</span>';
    }).join('') : '<span class="leer">Niemand mehr – alle sind fertig.</span>';
    var warten = b.personen.filter(function (p) { return p.status === 'wartet'; }).sort(function (a, c) { return c.wartetSeit - a.wartetSeit; });
    var ab2 = b.personen.filter(function (p) { return p.status === 'ab2' || p.status === 'ab2pool'; }).sort(function (a, c) { return a.name < c.name ? -1 : 1; });
    el('warten').innerHTML = warten.length || ab2.length ? warten.map(function (p) {
      return '<span class="name ' + p.fall + (p.aktiv ? '' : ' blass') + '">' + p.fall + ' · ' + esc(p.name) + ' · ' + mmss(p.wartetSeit) + '</span>';
    }).join('') + ab2.map(function (p) {
      return '<span class="name' + (p.aktiv ? '' : ' blass') + '">AB 2 · ' + esc(p.name) + (p.status === 'ab2pool' ? ' · ohne Partner' : ' · sucht Partner') + '</span>';
    }).join('') : '<span class="leer">Gerade wartet niemand.</span>';

    var unterwegs = b.duette.filter(function (d) { return d.phase !== 'ziel' && d.phase !== 'ziel2'; }).sort(function (a, c) { return PHASEN.indexOf(c.phase) - PHASEN.indexOf(a.phase) || a.nr - c.nr; });
    el('duette').innerHTML = unterwegs.length ? unterwegs.map(function (d) {
      var i = STUFEN_AB1.indexOf(d.phase);
      return '<div class="duett" style="background:' + d.farbe + '"><div class="tier">' + d.emoji + '</div><div><div class="wer">' + d.namen.map(esc).join(' & ') + '</div>' +
        '<div class="wo">' + esc(T.phasenNamen[d.phase] || d.phase) + (d.art === 'gleich' ? ' · gleicher Fall' : '') + (d.art === 'solo' ? ' · allein' : '') + '</div>' +
        (i < 0 ? '' : '<div class="stufen">' + STUFEN_AB1.map(function (p, k) { return '<i class="' + (k <= i ? 'an' : '') + '"></i>'; }).join('') + '</div>') + '</div></div>';
    }).join('') : '<span class="leer">Noch keine Teams unterwegs.</span>';

    var nachId = {}; b.duette.forEach(function (d) { nachId[d.id] = d; });
    var medaille = ['🥇', '🥈', '🥉'];
    el('ziel').innerHTML = b.rangliste.length ? b.rangliste.slice(0, 10).map(function (id, k) {
      var d = nachId[id];
      var neu = !erstesMal && !bekannteZiele[id];
      bekannteZiele[id] = true;
      return '<li class="' + (neu ? 'neu' : '') + '"><span class="pl">' + (medaille[k] || (k + 1) + '.') + '</span><span class="tier">' + d.emoji + '</span><span class="wer">' + d.namen.map(esc).join(' & ') + '</span>' +
        '<span class="zeit">' + mmss(d.zielAt - b.angelegt + d.strafe * 1000) + (d.strafe ? '<br><small>inkl. +' + d.strafe + ' s</small>' : '') + '</span></li>';
    }).join('') + (b.rangliste.length > 10 ? '<li><span class="wer">… und ' + (b.rangliste.length - 10) + ' weitere Teams im Ziel</span></li>' : '') :
      '<li><span class="leer">Noch niemand im Ziel.</span></li>';
    b.rangliste.forEach(function (id) { bekannteZiele[id] = true; });
    erstesMal = false;

    letzte = b;
    etappeZeichnen();
  }

  // Etappen-Top-10: quiz/venn nach Zeit (kürzer = besser), gitter/sprint nach Punkten (mehr = besser).
  // Es wechseln nur Etappen, die schon ein Team geschafft hat (sonst nur das Ziel-Quiz bzw. bei AB 2 das Venn-Diagramm).
  function etappeZeichnen() {
    var b = letzte;
    if (!b) return;
    var aktiv = ETAPPEN.filter(function (k) { return b.duette.some(function (d) { return d[k] > 0; }); });
    if (!aktiv.length) aktiv = [AB === 2 ? 'venn' : 'quiz'];
    var key = aktiv[etappeNr % aktiv.length];
    var E = T.etappen[key];
    var liste = b.duette.filter(function (d) { return d[key] > 0; }).sort(function (a, c) {
      return E.art === 'zeit' ? a[key] - c[key] || a.nr - c.nr : c[key] - a[key] || a.nr - c.nr;
    });
    var medaille = ['🥇', '🥈', '🥉'];
    el('etappe-titel').textContent = '🏅 ' + E.name;
    el('etappe-info').textContent = (E.art === 'zeit' ? 'Top 10 · Zeit nur für diese Etappe' + (key === 'quiz' ? ' (inkl. Strafsekunden)' : '') : 'Top 10 · Punkte') + (liste.length ? ' · ' + liste.length + ' Team' + (liste.length === 1 ? '' : 's') + ' geschafft' : '');
    el('etappe-punkte').innerHTML = aktiv.map(function (k, i) { return '<i class="' + (i === etappeNr % aktiv.length ? 'an' : '') + '"></i>'; }).join('');
    var ol = el('etappe-liste');
    ol.innerHTML = liste.length ? liste.slice(0, 10).map(function (d, k) {
      return '<li><span class="pl">' + (medaille[k] || (k + 1) + '.') + '</span><span class="tier">' + d.emoji + '</span><span class="wer">' + d.namen.map(esc).join(' & ') + '</span>' +
        '<span class="zeit">' + (E.art === 'zeit' ? mmss(d[key]) : d[key]) + (key === 'gitter' && d.gitterAlle ? ' 🏆' : '') + '</span></li>';
    }).join('') : '<li><span class="leer">Noch kein Team hat diese Etappe geschafft.</span></li>';
    ol.style.animation = 'none'; void ol.offsetWidth; ol.style.animation = '';
  }
  var WECHSEL = Math.max(1, Number(params.get('wechsel')) || 8);   // Sekunden bis zur nächsten Etappe (Tests: ?wechsel=1)
  setInterval(function () { etappeNr++; etappeZeichnen(); }, WECHSEL * 1000);

  /* ---------- Vorschau mit erfundenen Namen (ohne Netz) ---------- */
  var demoStart = Date.now();
  function demoDaten() {
    var t = (Date.now() - demoStart) / 1000;
    var namen = ['Ayşe K.', 'Ben M.', 'Chiara L.', 'Dawit T.', 'Elif S.', 'Fatima R.', 'Goran P.', 'Hanna W.', 'Ilir B.', 'Jana F.', 'Kofi A.', 'Lina D.', 'Marko V.', 'Nour H.', 'Olga Z.', 'Paul E.'];
    var zeichen = [['🦊', '#F28C28'], ['🐬', '#2E86DE'], ['🐸', '#27AE60'], ['🦄', '#D35DB3'], ['🐝', '#F1C40F'], ['🐙', '#8E44AD'], ['🦁', '#C0752B']];
    var personen = [], duette = [], rang = [];
    var phasen = ['treffen', 'erklaeren1', 'erklaeren2', 'quiz', 'ziel', 'ziel'];
    var nD = Math.min(7, Math.floor(t / 6));
    for (var i = 0; i < namen.length; i++) {
      var fall = i % 2 ? 'B' : 'A';
      var di = Math.floor(i / 2);
      if (di < nD) {
        var p = phasen[Math.min(5, Math.floor((t - di * 6) / 4))];
        var pi = phasen.indexOf(p);
        personen.push({ name: namen[i], fall: fall, status: 'duett', aktiv: true, duett: 'd' + di, wartetSeit: 0 });
        if (i % 2 === 0) duette.push({ id: 'd' + di, nr: di + 1, emoji: zeichen[di][0], farbe: zeichen[di][1], art: 'ab', phase: p, namen: [namen[i], namen[i + 1]],
          zielAt: demoStart + (di * 6 + 25) * 1000 + 1500 * 1000, strafe: (di % 3) * 30, gitter: p === 'ziel' ? 240 - di * 17 : 0, gitterAlle: p === 'ziel' && di % 2 === 0, sprint: p === 'ziel' ? 900 - di * 60 : 0,
          venn: 0, quiz: pi >= 4 ? (70 + ((di * 37) % 90) + (di % 3) * 30) * 1000 : 0 });
      } else if (i < nD * 2 + 3) personen.push({ name: namen[i], fall: fall, status: 'wartet', aktiv: true, wartetSeit: 4000 * (i - nD * 2 + 1) });
      else personen.push({ name: namen[i], fall: fall, status: 'arbeitet', aktiv: i % 5 !== 0, wartetSeit: 0 });
    }
    duette.forEach(function (d) { if (d.phase === 'ziel') rang.push(d); });
    rang.sort(function (a, b) { return a.zielAt + a.strafe * 1000 - b.zielAt - b.strafe * 1000; });
    return { ok: true, angelegt: demoStart, personen: personen, duette: duette, rangliste: rang.map(function (d) { return d.id; }),
      statistik: { arbeiten: personen.filter(function (p) { return p.status === 'arbeitet'; }).length, warten: personen.filter(function (p) { return p.status === 'wartet'; }).length, duette: duette.length, imZiel: rang.length, personen: personen.length } };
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
