/* KB I · Woche 6 – Team-Rallye (Handy). Für die SuS heißen die Paare „2er-Teams“ (im Code weiter „Duett“).
 * AB 1 (duett.html): Anmelden → Fall A/B → (Papier, allein) → Fertig-Check → Warten → Team: treffen (Code-Tausch)
 *   → Etappe 1 erklären → Etappe 2 Ziel-Quiz → Ziel → Bonus-Etappen.
 * AB 2 (duett.html?ab=2, QR-Code auf AB 2): am selben Tag weiter im Team aus AB 1, sonst Team per Code-Tausch
 *   → Venn-Diagramm (am Handy geprüft) → Ziel von AB 2 → Bonus-Etappen.
 * Die Lehrkraft muss nichts starten: Der Raum (Klasse + Tag) entsteht beim ersten Handy auf dem Server.
 * Ohne Netz läuft alles auf dem Handy weiter (Partner selbst suchen, keine Rangliste).
 * Alle Texte stehen in inhalte.js, alle Einstellungen in config.js. */
(function () {
  'use strict';

  var C = window.W6_CONFIG || {};
  var T = window.W6;
  var SERVER = String(C.WORKER_URL || '').replace(/\/+$/, '');
  var NAME = 'kb2-notfall-name', KLASSE = 'kb2-notfall-klasse', GERAET = 'kb2-notfall-geraet';
  var SITZ = 'kb1-w6-';
  var params = new URLSearchParams(window.location.search);
  var PROBE = params.get('probe') === '1';
  var AB = params.get('ab') === '2' ? 2 : 1;
  var KLASSEN = C.KLASSEN || [{ kuerzel: 'k1', name: '3BFP2/1' }, { kuerzel: 'k2', name: '3BFP2/2' }];
  var SCHNELL = 1000 * (C.ABFRAGE_SCHNELL_SEKUNDEN || 2.5);
  var LANGSAM = 1000 * (C.ABFRAGE_LANGSAM_SEKUNDEN || 8);
  var PHASEN_AB1 = ['treffen', 'erklaeren1', 'erklaeren2', 'quiz', 'ziel'];
  function imZiel(d) { return !!d && (d.phase === 'ziel' || d.phase === 'ziel2'); }
  function istAb2Phase(d) { return !!d && (d.phase === 'venn' || d.phase === 'ziel2'); }

  var $inhalt = document.getElementById('inhalt');
  var $netz = document.getElementById('netz');
  var $wer = document.getElementById('wer');

  /* ---------- Hilfen ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fmt(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); }
  function lokalLesen(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lokalSchreiben(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* egal */ } }
  function sitzLesen(k, standard) { try { var s = window.sessionStorage.getItem(SITZ + k); return s ? JSON.parse(s) : standard; } catch (e) { return standard; } }
  function sitzSchreiben(k, v) { try { window.sessionStorage.setItem(SITZ + k, JSON.stringify(v)); } catch (e) { /* egal */ } }
  function mischen(a) { var b = a.slice(); for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t; } return b; }
  function streu(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function klasseName(k) { for (var i = 0; i < KLASSEN.length; i++) if (KLASSEN[i].kuerzel === k) return KLASSEN[i].name; return null; }
  function el(id) { return document.getElementById(id); }
  // schirm = Kennung des Bildschirms. Wird derselbe Bildschirm nur aktualisiert (z. B. nach einer Abfrage),
  // bleibt die Scroll-Position erhalten. Nur ein neuer Bildschirm beginnt oben.
  var letzterSchirm = '';
  function zeigen(html, schirm) {
    var y = window.scrollY || window.pageYOffset || 0;
    $inhalt.innerHTML = html;
    if (schirm && schirm === letzterSchirm) window.scrollTo(0, y); else window.scrollTo(0, 0);
    letzterSchirm = schirm || '';
  }
  function vibrieren(m) { try { if (navigator.vibrate) navigator.vibrate(m); } catch (e) { /* egal */ } }
  function anderer(f) { return f === 'A' ? 'B' : 'A'; }
  function mmss(ms) { var s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

  function geraetId() {
    var g = lokalLesen(GERAET);
    if (g && /^[a-f0-9]{16,64}$/.test(g)) return g;
    var b = new Uint8Array(16);
    try { window.crypto.getRandomValues(b); } catch (e) { for (var i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256); }
    g = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    lokalSchreiben(GERAET, g);
    return g;
  }

  // „Lena Kraus“ / „Lena K“ → „Lena K.“
  function normalisiereName(vor, nach) {
    var v = String(vor || '').replace(/\s+/g, ' ').trim();
    var n = String(nach || '').replace(/[^\p{L}]/gu, '');
    if (!v || !n) return null;
    var name = v.charAt(0).toUpperCase() + v.slice(1) + ' ' + n.charAt(0).toUpperCase() + '.';
    if (name.length > 24 || !/^\p{L}[\p{L}' -]*\p{L} \p{L}\.$/u.test(name)) return null;
    var flach = name.toLowerCase().replace(/[^\p{L}]/gu, '');
    var sperr = (C.SPERRWOERTER || []).some(function (w) { return flach.indexOf(w) >= 0; });
    return sperr ? null : name;
  }
  function gespeicherterName() {
    var n = lokalLesen(NAME);
    if (!n) return null;
    var m = String(n).trim().match(/^(.+) (\S)[^ ]*$/);
    return m ? normalisiereName(m[1], m[2]) : null;
  }

  /* ---------- Zustand ---------- */
  var geraet = geraetId();
  var name = gespeicherterName();
  var klasse = PROBE ? 'probe' : lokalLesen(KLASSE);
  if (!PROBE && !klasseName(klasse)) klasse = null;
  var srv = null;            // letzte Antwort des Servers (bzw. lokaler Zustand ohne Netz)
  var versatz = 0;           // Serverzeit − Handyzeit
  var ohneNetz = false;
  var ausstehend = [];       // Aktionen, die noch nicht beim Server angekommen sind
  var timer = null;
  var ui = sitzLesen('ui', { modus: null });
  var signatur = '';
  var gezeigtesDuett = sitzLesen('vibriert', '');
  var fehlversuche = 0;

  function uiSpeichern() { sitzSchreiben('ui', ui); }

  /* ---------- Server ---------- */
  function senden(d) {
    if (!SERVER) return Promise.reject(new Error('kein Server'));
    var daten = { klasse: klasse, geraeteId: geraet };
    if (AB === 2) daten.ab = 2;
    for (var k in d) daten[k] = d[k];
    var ctrl = window.AbortController ? new AbortController() : null;
    var abbruch = setTimeout(function () { if (ctrl) ctrl.abort(); }, 9000);
    return fetch(SERVER + '/api/duett', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(daten), signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      clearTimeout(abbruch);
      return r.json().then(function (j) { j.__status = r.status; return j; });
    }, function (e) { clearTimeout(abbruch); throw e; });
  }

  function uebernehmen(j) {
    if (!j || !j.ok) return false;
    if (j.jetzt) versatz = j.jetzt - Date.now();
    srv = j;
    netzAnzeige('');
    fehlversuche = 0;
    return true;
  }

  function netzAnzeige(text) {
    if (!text) { $netz.hidden = true; return; }
    $netz.hidden = false;
    $netz.innerHTML = text;
  }

  function anmeldenServer() {
    var wunsch = sitzLesen('fallOhneNetz', null);
    return senden({ aktion: 'anmelden', name: name, fall: wunsch || undefined });
  }

  function verbinden() {
    zeigen('<p class="laden">Verbinde …</p>');
    if (!SERVER) { ohneNetzStarten(); return; }
    var versuch = 0;
    (function los() {
      anmeldenServer().then(function (j) {
        if (j.__status === 400) { zeigeAnmeldung('Bitte prüfen Sie Ihren Namen (nur Buchstaben).'); return; }
        if (!uebernehmen(j)) throw new Error('Antwort');
        ohneNetz = false;
        sitzSchreiben('fallOhneNetz', null);
        zeichnen(true);
        planen();
      }).catch(function () {
        versuch++;
        if (versuch < 3) setTimeout(los, 1500);
        else ohneNetzStarten();
      });
    })();
  }

  function abfragen() {
    timer = null;
    if (ohneNetz || !srv) return;
    var kette = Promise.resolve();
    var liste = ausstehend.slice();
    liste.forEach(function (a) {
      kette = kette.then(function () { return senden(a).then(function (j) { if (j.ok || j.__status === 400) ausstehend.shift(); uebernehmen(j); }); });
    });
    kette.then(function () { return senden({ aktion: 'stand' }); }).then(function (j) {
      if (j.__status === 404) return anmeldenServer().then(uebernehmen);   // neuer Tag / Raum gelöscht → neu anmelden
      uebernehmen(j);
    }).then(function () {
      zeichnen(false);
    }).catch(function () {
      fehlversuche++;
      if (fehlversuche >= 2) netzAnzeige('📶 Die Verbindung ist schwach. Ihr Handy versucht es weiter – bitte diese Seite offen lassen.');
    }).then(planen);
  }

  function schnellNoetig() {
    if (!srv || !srv.ich) return false;
    if (srv.ich.status === 'wartet' || srv.ich.status === 'ab2' || srv.ich.status === 'ab2pool') return true;
    if (srv.duett && !imZiel(srv.duett)) return true;
    if (srv.duett && srv.ich.ab2 && !istAb2Phase(srv.duett)) return true;
    if (ui.modus === 'gitter') return true;
    return false;
  }

  function planen() {
    if (ohneNetz) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(abfragen, schnellNoetig() ? SCHNELL : LANGSAM);
  }

  function aktion(d) {
    if (ohneNetz) { lokalAktion(d); zeichnen(true); return; }
    senden(d).then(function (j) {
      if (j.__status === 404) { ausstehend.push(d); return anmeldenServer().then(uebernehmen); }
      uebernehmen(j);
    }).catch(function () {
      ausstehend.push(d);
      netzAnzeige('📶 Gerade keine Verbindung – Ihre Eingabe wird gleich gesendet.');
    }).then(function () { zeichnen(true); planen(); });
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && !ohneNetz && srv) { if (timer) clearTimeout(timer); abfragen(); }
  });

  /* ---------- Ohne Netz: alles lokal ---------- */
  function ohneNetzStarten() {
    ohneNetz = true;
    var gespeichert = sitzLesen(AB === 2 ? 'lokal2' : 'lokal', null);   // AB 2 ohne Netz: eigener Stand
    if (gespeichert && gespeichert.ich && gespeichert.ich.name === name) srv = gespeichert;
    else {
      var erster = (name || 'A').charAt(0).toUpperCase();
      var fall = erster >= 'A' && erster <= 'L' ? 'A' : 'B';
      srv = { ok: true, lokal: true, ich: { name: name, fall: AB === 2 ? '' : fall, status: AB === 2 ? 'wartet' : 'arbeitet', quiz: { antworten: {}, fertig: 0 }, sprint: 0 }, statistik: null };
    }
    if (AB !== 2) sitzSchreiben('fallOhneNetz', srv.ich.fall);
    netzAnzeige(AB === 2 ? '📵 Ohne Verbindung: Ihr Handy arbeitet allein (keine Rangliste).' :
      '📵 Ohne Verbindung: Ihr Handy arbeitet allein (keine Rangliste). Ihren Fall bestimmt Ihr Vorname (' + esc(T.ohneNetzRegel) + ').');
    lokalSpeichern();
    zeichnen(true);
  }
  function lokalSpeichern() { sitzSchreiben(AB === 2 ? 'lokal2' : 'lokal', srv); }
  function lokalAktion(d) {
    var ich = srv.ich;
    var du = srv.duett;
    var jetzt = Date.now();
    if (d.aktion === 'fertig' && ich.status === 'arbeitet') ich.status = 'wartet';
    else if (d.aktion === 'zurueck' && ich.status === 'wartet') ich.status = 'arbeitet';
    else if (d.aktion === 'lokalDuett') {
      ich.status = 'duett';
      srv.duett = { id: 'lokal', emoji: '🤝', tier: 'Duett', farbe: '#3F6C72', art: 'ab', ab: AB, phase: AB === 2 ? 'venn' : 'erklaeren1', phaseSeit: 0, seed: 1 + (streu(name || 'x') % 100000),
        mitglieder: [{ name: ich.name, fall: ich.fall, ich: true, aktiv: true }, { name: 'Ihr Team-Partner', fall: AB === 2 ? '' : anderer(ich.fall), ich: false, aktiv: true }], venn: null, etappen: {},
        platz: 0, imZiel: 0, strafe: 0, gitter: { start: 0, meine: [], punkte: 0, zeit: 0, bonus: 0, fertig: false, stand: [{ name: ich.name, ich: true, anzahl: 0 }] }, sprintSumme: 0 };
    } else if (d.aktion === 'weiter' && du && du.phase === d.von) {
      du.phase = du.phase === 'erklaeren1' && du.art === 'ab' ? 'erklaeren2' : 'quiz';
    } else if (d.aktion === 'venn' && du && du.phase === 'venn') {
      var fehler = 0;
      T.venn.aussagen.forEach(function (a, i) { if (d.platz.charAt(i) !== a.wo) fehler++; });
      var v = du.venn || { versuche: 0, fehler: 0, fertig: 0 };
      v.versuche++; v.fehler = fehler; if (!fehler) v.fertig = jetzt;
      du.venn = v;
      if (!fehler) du.phase = 'ziel2';
    } else if (d.aktion === 'antwort' && du && du.phase === 'quiz') {
      if (!(d.frage in ich.quiz.antworten)) ich.quiz.antworten[d.frage] = d.richtig;
      if (Object.keys(ich.quiz.antworten).length >= d.gesamt) {
        du.phase = 'ziel';
        du.strafe = Object.keys(ich.quiz.antworten).filter(function (k) { return !ich.quiz.antworten[k]; }).length * T.strafeSekunden;
      }
    } else if (d.aktion === 'gitterStart' && du && !du.gitter.start) du.gitter.start = jetzt;
    else if (d.aktion === 'gitterUebung' && du) {
      if (!du.gitter.stand) du.gitter.stand = [{ name: ich.name, ich: true, anzahl: 0 }];
      if (du.gitter.stand[0].uebung !== 'fertig') du.gitter.stand[0].uebung = d.stufe;
      if (d.stufe === 'fertig' && !du.gitter.start) du.gitter.start = jetzt;
    }
    else if (d.aktion === 'wort' && du && du.gitter.start) {
      if (!du.gitter.meine) du.gitter.meine = [];   // ältere Offline-Stände
      if (du.gitter.meine.indexOf(d.wort) < 0 && !du.gitter.fertig) {
        du.gitter.meine.push(d.wort);
        du.gitter.stand = [{ name: ich.name, ich: true, anzahl: du.gitter.meine.length }];
        var p = 0; du.gitter.meine.forEach(function (w) { p += w.length; });
        if (du.gitter.meine.length === T.wortgitter.woerter.length) {
          du.gitter.fertig = true;
          du.gitter.zeit = jetzt - du.gitter.start;
          du.gitter.bonus = gitterBonus(du.gitter.zeit);
          p += du.gitter.bonus;
        }
        du.gitter.punkte = p;
      }
    } else if (d.aktion === 'sprint') { ich.sprint = Math.max(ich.sprint || 0, d.punkte); if (du) du.sprintSumme = ich.sprint; }
    lokalSpeichern();
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen(erzwingen) {
    if (!srv || !srv.ich) return;
    if (name) { $wer.hidden = false; $wer.textContent = name + (klasseName(klasse) ? ' · ' + klasseName(klasse) : (PROBE ? ' · Probe' : '')); }
    var d = srv.duett;
    // AB 2 gerade geöffnet: Bonus-Spiel von AB 1 verlassen, damit das Team sich für AB 2 sammelt
    if (d && ((AB === 2 && srv.ich.ab2 && !istAb2Phase(d)) || d.phase === 'venn') && (ui.modus === 'gitter' || ui.modus === 'sprint')) { ui = { modus: null }; uiSpeichern(); }
    if (ui.modus === 'gitter' && imZiel(d)) { gitterAktualisieren(erzwingen); return; }
    if (ui.modus === 'sprint') { if (erzwingen && !sprint.laeuft && !sprint.ende) sprintZeigen(); return; }
    if (ui.modus === 'check' && srv.ich.status === 'arbeitet') { if (erzwingen || signatur.indexOf('check') !== 0) checkZeigen(); signatur = 'check'; return; }
    if (ui.modus && !(ui.modus === 'check' && srv.ich.status === 'arbeitet')) { ui.modus = null; uiSpeichern(); }

    var sig = JSON.stringify([
      srv.ich.status, srv.ich.fall, srv.statistik,
      d ? [d.id, d.phase, d.art, d.mitglieder, d.platz, d.imZiel, d.strafe, d.gitter && d.gitter.punkte, d.sprintSumme, d.etappen, d.venn, d.phaseSeit > 60000] : null,
      srv.ich.quiz && srv.ich.quiz.fertig, srv.ich.codeFalsch, srv.ich.ab2, srv.ab2
    ]);
    if (!erzwingen && sig === signatur) return;
    // Während einer offenen Quizfrage nicht neu zeichnen (sonst springt die Frage)
    if (!erzwingen && quiz.offen && d && d.phase === 'quiz') return;
    signatur = sig;

    if (srv.ich.status === 'ab2') return ab2CodeZeigen();
    if (srv.ich.status === 'ab2pool') return ab2PoolZeigen();
    if (srv.ich.status === 'arbeitet') return arbeitenZeigen();
    if (srv.ich.status === 'wartet') return wartenZeigen();
    if (!d) return arbeitenZeigen();
    if (d.id !== gezeigtesDuett) { gezeigtesDuett = d.id; sitzSchreiben('vibriert', d.id); vibrieren([200, 100, 200, 100, 300]); }
    // AB 2 geöffnet, das Team aus AB 1 ist aber noch nicht vollständig bei AB 2
    if (srv.ich.ab2 && !istAb2Phase(d)) return ab2WartenZeigen(d);
    if (d.phase === 'treffen') return treffenZeigen(d);
    if (d.phase === 'erklaeren1' || d.phase === 'erklaeren2') return erklaerenZeigen(d);
    if (d.phase === 'venn') return vennZeigen(d);
    if (d.phase === 'quiz') return quizZeigen(d);
    return zielZeigen(d);
  }

  /* ---------- Anmeldung ---------- */
  function zeigeAnmeldung(fehler) {
    var kl = PROBE ? '<p class="hinweis">Probe-Modus: eigener Raum „Probe“ (zählt nicht für die Klassen).</p>' :
      '<label>Ihre Klasse</label><div class="klassen">' + KLASSEN.map(function (k) {
        return '<label><input type="radio" name="klasse" value="' + esc(k.kuerzel) + '"' + (klasse === k.kuerzel ? ' checked' : '') + '>' + esc(k.name) + '</label>';
      }).join('') + '</div>';
    zeigen(
      '<h2>Anmelden</h2>' +
      (AB === 2 ? '<p>' + T.ab2.anmelden + '</p>' :
        '<p>Heute ist <b>Team-Rallye</b>: Ihr Handy bildet gleich ein <b>2er-Team</b> mit Ihnen. Ihr Team tritt gegen alle anderen Teams der Klasse an. Dafür braucht das Handy Ihren Namen.</p>') +
      '<label for="vor">Vorname</label><input type="text" id="vor" autocomplete="given-name" maxlength="20">' +
      '<label for="nach">Nachname (der erste Buchstabe reicht)</label><input type="text" id="nach" autocomplete="family-name" maxlength="20">' +
      kl +
      (fehler ? '<p class="fehler">' + esc(fehler) + '</p>' : '') +
      '<button class="knopf knopf-gross" id="los">Los geht’s</button>' +
      '<p class="datenschutz">Gespeichert werden nur Vorname, erster Buchstabe des Nachnamens, Klasse und Ihr Fortschritt. Alles wird am selben Tag automatisch gelöscht.</p>'
    );
    el('los').onclick = function () {
      var n = normalisiereName(el('vor').value, el('nach').value);
      var gewaehlt = PROBE ? 'probe' : (document.querySelector('input[name=klasse]:checked') || {}).value;
      if (!n) { zeigeAnmeldung('Bitte Vorname und Nachname (Anfangsbuchstabe) eingeben – nur Buchstaben.'); return; }
      if (!gewaehlt) { zeigeAnmeldung('Bitte wählen Sie Ihre Klasse.'); return; }
      name = n; klasse = gewaehlt;
      lokalSchreiben(NAME, n);
      if (!PROBE) lokalSchreiben(KLASSE, gewaehlt);
      verbinden();
    };
  }

  /* ---------- Allein arbeiten ---------- */
  function zahlenHtml(s, art) {
    if (!s) return '';
    if (art === 'warten') return '<div class="zahlen"><div class="zahl"><b>' + s.warten + '</b><span>warten</span></div><div class="zahl"><b>' + s.arbeiten + '</b><span>arbeiten noch</span></div><div class="zahl"><b>' + s.duette + '</b><span>Teams</span></div></div>';
    return '<div class="zahlen"><div class="zahl"><b>' + s.arbeiten + '</b><span>arbeiten</span></div><div class="zahl"><b>' + (s.warten + Math.max(0, s.personen - s.arbeiten - s.warten)) + '</b><span>sind fertig</span></div></div>';
  }
  function fallkarte(f) {
    var F = T.faelle[f];
    return '<div class="karte fallkarte" style="background:' + F.farbe + '"><div class="buchstabe">' + f + '</div><div class="name">' + esc(F.kurz) + '</div><div class="ort">' + esc(F.ort) + '</div></div>';
  }
  // Wörterhilfe zum Aufklappen (steht nicht mehr auf dem AB)
  function woerterhilfeHtml(offen) {
    return '<details class="woerterhilfe"' + (offen ? ' open' : '') + '><summary>📖 Wörterhilfe – schwierige Wörter</summary><dl>' +
      T.woerterhilfe.map(function (w) { return '<dt>' + esc(w[0]) + '</dt><dd>' + esc(w[1]) + '</dd>'; }).join('') + '</dl></details>';
  }
  function arbeitenZeigen() {
    var f = srv.ich.fall;
    var alt = el('inhalt').querySelector('details.woerterhilfe');
    zeigen(
      '<h2>Ihr Fall</h2>' + fallkarte(f) +
      '<p>' + fmt(T.faelle[f].auftrag) + '</p>' +
      '<p class="hinweis"><b>Start – noch allein:</b> Wenn Sie fertig sind, öffnen Sie diese Seite wieder und tippen unten. Dann bekommen Sie Ihr <b>2er-Team</b>. Schwierige Wörter? Hier aufklappen:</p>' +
      woerterhilfeHtml(alt && alt.open) +
      zahlenHtml(srv.statistik) +
      '<button class="knopf knopf-gross" id="fertig">Ich bin fertig ✔</button>', 'arbeiten'
    );
    el('fertig').onclick = function () { ui = { modus: 'check', nr: sitzLesen('checkNr', 0) }; uiSpeichern(); zeichnen(true); };
  }

  /* ---------- Fertig-Check ---------- */
  var check = { reihenfolge: null, gesperrt: false };
  function checkZeigen() {
    var fragen = T.fertigCheck[srv.ich.fall];
    var nr = ui.nr || 0;
    if (nr >= fragen.length) {
      sitzSchreiben('checkNr', 0);
      ui = { modus: null }; uiSpeichern();
      aktion({ aktion: 'fertig' });
      return;
    }
    var q = fragen[nr];
    check.reihenfolge = mischen(q.antworten.map(function (a, i) { return i; }));
    zeigen(
      '<h2>Fertig-Check</h2>' +
      '<p class="klein">Drei kurze Fragen zu Ihrem Fall. Erst wenn alle stimmen, sucht Ihr Handy Ihr Team.</p>' +
      '<div class="punkte-zeile"><span>Frage ' + (nr + 1) + ' von ' + fragen.length + '</span><span>' + esc(T.faelle[srv.ich.fall].kurz) + '</span></div>' +
      '<div class="balken"><span style="width:' + Math.round(100 * nr / fragen.length) + '%"></span></div>' +
      '<p class="frage">' + fmt(q.frage) + '</p>' +
      check.reihenfolge.map(function (i) { return '<button class="antwort" data-i="' + i + '">' + fmt(q.antworten[i]) + '</button>'; }).join('') +
      '<div id="rueck"></div>' +
      '<button class="link-knopf" id="zurueck">← zurück zum Papier</button>', 'check-' + nr
    );
    Array.prototype.forEach.call($inhalt.querySelectorAll('.antwort'), function (b) {
      b.onclick = function () {
        if (check.gesperrt) return;
        var i = Number(b.getAttribute('data-i'));
        var alle = $inhalt.querySelectorAll('.antwort');
        Array.prototype.forEach.call(alle, function (x) { x.disabled = true; });
        if (i === q.richtig) {
          b.classList.add('richtig');
          el('rueck').innerHTML = '<div class="rueck gut">✔ Richtig! ' + fmt(q.erklaerung) + '</div><button class="knopf" id="weiter">Weiter</button>';
          el('weiter').onclick = function () { ui.nr = nr + 1; sitzSchreiben('checkNr', ui.nr); uiSpeichern(); checkZeigen(); };
        } else {
          b.classList.add('falsch');
          check.gesperrt = true;
          el('rueck').innerHTML = '<div class="rueck schlecht">✘ Noch nicht. ' + fmt(q.erklaerung) + '<br><span class="klein">Schauen Sie noch einmal auf Ihr AB.</span></div><button class="knopf knopf-zweit" id="nochmal" disabled>Noch einmal (5)</button>';
          var rest = 5;
          var t = setInterval(function () {
            rest--;
            var n = el('nochmal');
            if (!n) { clearInterval(t); check.gesperrt = false; return; }
            if (rest <= 0) { clearInterval(t); check.gesperrt = false; n.disabled = false; n.textContent = 'Noch einmal'; n.onclick = checkZeigen; }
            else n.textContent = 'Noch einmal (' + rest + ')';
          }, 1000);
        }
      };
    });
    el('zurueck').onclick = function () { ui = { modus: null }; uiSpeichern(); zeichnen(true); };
  }

  /* ---------- Warten ---------- */
  function wartenZeigen() {
    if (srv.lokal && AB === 2) {
      zeigen(
        '<div class="haltestelle">🤝</div><h2 class="mitte">AB 2: Ihr Team</h2>' +
        '<p>' + fmt(T.ab2.suchen) + '</p>' +
        '<button class="knopf knopf-gross" id="gefunden">Wir sitzen zusammen ✔</button>', 'warten-lokal-ab2'
      );
      el('gefunden').onclick = function () { aktion({ aktion: 'lokalDuett' }); };
      return;
    }
    if (srv.lokal) {
      zeigen(
        '<div class="haltestelle">🚏</div><h2 class="mitte">Super, Sie sind fertig!</h2>' +
        '<p>Ohne Verbindung sucht Ihr Handy nicht selbst. <b>Stehen Sie auf</b> und suchen Sie jemanden, der <b>Fall ' + anderer(srv.ich.fall) + '</b> bearbeitet hat und auch fertig ist. Setzen Sie sich zusammen.</p>' +
        '<button class="knopf knopf-gross" id="gefunden">Wir sitzen zusammen ✔</button>' +
        '<button class="link-knopf" id="zurueck">Ich bin doch noch nicht fertig</button>', 'warten-lokal'
      );
      el('gefunden').onclick = function () { aktion({ aktion: 'lokalDuett' }); };
      el('zurueck').onclick = function () { aktion({ aktion: 'zurueck' }); };
      return;
    }
    zeigen(
      '<div class="haltestelle">🚏</div><h2 class="mitte">Super, Sie sind fertig!</h2>' +
      '<p>Ihr Handy sucht jetzt Ihr <b>2er-Team</b> – am besten mit jemandem, der den anderen Fall hat. <b>Lassen Sie diese Seite offen.</b></p>' +
      zahlenHtml(srv.statistik, 'warten') +
      '<p class="hinweis">Solange Sie warten: Lesen Sie schon <b>Fall ' + anderer(srv.ich.fall) + '</b> (' + esc(T.faelle[anderer(srv.ich.fall)].ort) + ').</p>' +
      '<button class="link-knopf" id="zurueck">Ich bin doch noch nicht fertig</button>', 'warten'
    );
    el('zurueck').onclick = function () { aktion({ aktion: 'zurueck' }); };
  }

  /* ---------- Duett ---------- */
  function andere(d) { return d.mitglieder.filter(function (m) { return !m.ich; }); }
  function partnerText(d) {
    var a = andere(d);
    if (!a.length) return 'allein';
    return a.map(function (m) { return m.name; }).join(' und ');
  }
  function duettKopf(d) {
    var i = PHASEN_AB1.indexOf(d.phase);
    return '<div class="duettkopf" style="background:' + d.farbe + '"><span class="mini">' + d.emoji + '</span><span>Team ' + esc(d.tier) + ' · mit ' + esc(partnerText(d)) + '</span></div>' +
      (i < 0 ? '' : '<div class="schritte" aria-hidden="true">' + PHASEN_AB1.slice(0, 4).map(function (p, k) { return '<span class="' + (k <= i ? 'an' : '') + '"></span>'; }).join('') + '</div>');
  }
  // Für AB 2 (auch Wochen später): Den Namen des Team-Partners oben auf AB 1 notieren
  function partnerNotieren(d) {
    var a = andere(d);
    if (!a.length || srv.lokal) return '';
    return '<div class="notiz">✍️ Schreiben Sie <b>oben auf AB 1</b> ins Feld „Team-Partner“: <b>' + a.map(function (m) { return esc(m.name); }).join(' und ') + '</b></div>';
  }
  // „Etappe 2 · Venn-Diagramm: 4:12 min – Platz 3 von 5 Teams“ (Platz kann sich noch ändern)
  function etappeText(d, key) {
    var e = d.etappen && d.etappen[key];
    if (!e) return '';
    var E = T.etappen[key];
    var wert = E.art === 'zeit' ? mmss(e.wert) + ' min' : e.wert + ' Punkte';
    return esc(E.name) + ': ' + wert + (srv.lokal ? '' : ' – <b>Platz ' + e.platz + '</b> von ' + e.von + ' Team' + (e.von === 1 ? '' : 's') + (e.platz <= 10 ? ' 🏅 Top 10' : ''));
  }
  function etappeBanner(d, key) {
    var t = etappeText(d, key);
    return t ? '<div class="etappe-banner">✔ ' + t + '</div>' : '';
  }

  function treffenZeigen(d) {
    var a = andere(d);
    var weg = a.some(function (m) { return !m.aktiv; });
    var ich = d.mitglieder.filter(function (m) { return m.ich; })[0] || {};
    // Eingetippten Code bei einer Aktualisierung nicht verlieren
    var altFeld = el('code');
    var altWert = altFeld ? altFeld.value : '';
    var hatteFokus = altFeld && document.activeElement === altFeld;
    var eingabe = ich.codeOk
      ? '<div class="rueck gut">✔ Richtig! Jetzt muss ' + esc(a.filter(function (m) { return !m.codeOk; }).map(function (m) { return m.name; }).join(' und ') || 'niemand mehr') + ' noch Ihren Code eintippen.</div>'
      : '<label for="code">Tippen Sie den Code vom Handy von <b>' + esc(d.codeVon) + '</b> ein:</label>' +
        '<div class="codezeile"><input type="text" id="code" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off"><button class="knopf" id="codeOk">Prüfen</button></div>' +
        (srv.ich.codeLetzter === 'falsch' ? '<div class="rueck schlecht">✘ Der Code stimmt nicht. Schauen Sie genau auf das Handy von ' + esc(d.codeVon) + '.</div>' : '');
    zeigen(
      '<div class="duettkarte puls" style="background:' + d.farbe + '">' +
      '<div class="tier">' + d.emoji + '</div><div class="tiername">Team ' + esc(d.tier) + '</div>' +
      a.map(function (m) { return '<div class="partner">' + esc(m.name) + '</div><div class="partnerfall">' + esc(T.faelle[m.fall].kurz) + '</div>'; }).join('') +
      '</div>' +
      '<p><b>Stehen Sie auf und setzen Sie sich zu Ihrem Team.</b> Ab jetzt treten Sie ' + (d.mitglieder.length > 2 ? 'zu dritt' : 'zu zweit') + ' gegen alle anderen Teams der Klasse an.</p>' +
      (d.art === 'gleich' ? '<p class="hinweis">Sie haben beide denselben Fall – es war niemand mit dem anderen Fall frei. Kein Problem!</p>' : '') +
      '<div class="codebox"><span>Ihr Team-Code</span><b>' + esc(d.meinCode) + '</b><small>Zeigen Sie diesen Code Ihrem Team.</small></div>' +
      eingabe +
      '<p class="klein">Erst wenn alle im Team den Code eingetippt haben, beginnt Etappe 1.</p>' +
      partnerNotieren(d) +
      (weg && d.phaseSeit > 60000 ? '<button class="link-knopf" id="fehlt">Mein Team-Partner kommt nicht</button>' : ''), 'treffen-' + d.id
    );
    var feld = el('code');
    if (feld) {
      feld.value = altWert;
      if (hatteFokus) feld.focus();
      var pruefen = function () { var c = feld.value.replace(/\D/g, ''); if (c.length === 3) aktion({ aktion: 'code', code: c }); };
      el('codeOk').onclick = pruefen;
      feld.onkeydown = function (e) { if (e.key === 'Enter') pruefen(); };
    }
    if (el('fehlt')) el('fehlt').onclick = function () { aktion({ aktion: 'partnerFehlt' }); };
  }

  function erklaerenZeigen(d) {
    var ich = srv.ich;
    var fallJetzt = d.phase === 'erklaeren1' ? 'A' : 'B';
    var html = duettKopf(d);
    var hakenSchluessel = 'haken-' + d.id + '-' + d.phase;
    var haken = sitzLesen(hakenSchluessel, []);
    var liste, gate = false, knopfText;
    if (d.art === 'solo') {
      // Allein (niemand mehr frei): den anderen Fall selbst lesen und abhaken
      var fa = anderer(ich.fall);
      html += '<h2>Etappe 1: Den anderen Fall lesen</h2><p class="hinweis">Es war niemand mehr frei – Sie arbeiten allein weiter.</p>' +
        '<p>Lesen Sie <b>' + esc(T.faelle[fa].kurz) + '</b> auf Seite 2 (' + esc(T.faelle[fa].ort) + '). Haken Sie ab, was Sie verstanden haben:</p>';
      liste = T.faelle[fa].checkliste;
      html += hakenHtml(liste, haken);
      gate = true; knopfText = 'Weiter zu Etappe 2 (Ziel-Quiz)';
    } else if (d.art !== 'ab') {
      // Gleicher Fall: Lösungen vergleichen, dann den anderen Fall zusammen lesen
      var f = ich.fall;
      html += '<h2>Etappe 1: Lösungen vergleichen</h2><p>Sie haben beide <b>' + esc(T.faelle[f].kurz) + '</b>. Vergleichen Sie Ihre Lösungen. Haken Sie ab, was bei Ihnen beiden stimmt:</p>';
      liste = T.faelle[f].checkliste;
      html += hakenHtml(liste, haken);
      html += '<h3>Dann zusammen lesen: ' + esc(T.faelle[anderer(f)].kurz) + '</h3><div class="karte">' + fmt(T.faelle[anderer(f)].zusammenfassung) + '</div>' +
        '<p class="klein">Lesen Sie diesen Fall auf Seite 2 (' + esc(T.faelle[anderer(f)].ort) + '). Besprechen Sie kurz: Was ist hier normal, was ist ein Alarmzeichen?</p>';
      gate = true; knopfText = 'Weiter zu Etappe 2 (Ziel-Quiz)';
    } else if (ich.fall === fallJetzt) {
      html += '<h2>Etappe 1 · Sie erklären: ' + esc(T.faelle[fallJetzt].kurz) + '</h2>' +
        '<p>Ihr Team hört zu und hakt am Handy ab, was Sie erklärt haben. Nutzen Sie Ihr AB.</p>' +
        '<div class="karte"><b>Diese Fragen beantworten Sie:</b><ul class="leitfragen">' + T.faelle[fallJetzt].leitfragen.map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ul></div>' +
        '<p class="klein">Ihr Team tippt auf „weiter“, wenn alles abgehakt ist. Diese Etappe hat keine Wertung – gründlich erklären ist wichtiger als schnell sein.</p>';
      knopfText = null;
    } else {
      html += '<h2>Etappe 1 · Hören Sie zu: ' + esc(T.faelle[fallJetzt].kurz) + '</h2>' +
        '<p>Ihr Team-Partner erklärt Ihnen den Fall. <b>Haken Sie ab</b>, was erklärt wurde. Fehlt etwas? <b>Fragen Sie nach!</b> Diese Etappe hat keine Wertung.</p>' +
        '<p class="klein">Gut zuhören: Im Ziel-Quiz kommen Fragen zu diesem Fall.</p>';
      liste = T.faelle[fallJetzt].checkliste;
      html += hakenHtml(liste, haken);
      gate = true; knopfText = d.phase === 'erklaeren1' && d.art === 'ab' ? 'Alles abgehakt – jetzt erkläre ich' : 'Alles abgehakt – weiter zu Etappe 2 (Ziel-Quiz)';
    }
    html += partnerNotieren(d);
    if (knopfText) html += '<button class="knopf knopf-gross" id="weiter">' + esc(knopfText) + '</button><p class="klein" id="fehlend"></p>';
    else html += '<button class="link-knopf" id="weiter2">Mein Team-Partner hat kein Handy – ich tippe selbst weiter</button>';
    zeigen(html, 'erklaeren-' + d.id + '-' + d.phase);
    function pruefen() {
      var n = liste ? liste.length : 0;
      var ok = !gate || haken.length >= n;
      var w = el('weiter');
      if (w) w.disabled = !ok;
      if (el('fehlend')) el('fehlend').textContent = ok ? '' : 'Noch ' + (n - haken.length) + ' Punkt(e) offen.';
    }
    Array.prototype.forEach.call($inhalt.querySelectorAll('.haken input'), function (cb) {
      cb.onchange = function () {
        var i = Number(cb.getAttribute('data-i'));
        if (cb.checked && haken.indexOf(i) < 0) haken.push(i);
        if (!cb.checked) haken = haken.filter(function (x) { return x !== i; });
        cb.parentNode.classList.toggle('an', cb.checked);
        sitzSchreiben(hakenSchluessel, haken);
        pruefen();
      };
    });
    pruefen();
    if (el('weiter')) el('weiter').onclick = function () { aktion({ aktion: 'weiter', von: d.phase }); };
    if (el('weiter2')) el('weiter2').onclick = function () { aktion({ aktion: 'weiter', von: d.phase }); };
  }
  function hakenHtml(liste, haken) {
    return liste.map(function (x, i) {
      var an = haken.indexOf(i) >= 0;
      return '<label class="haken' + (an ? ' an' : '') + '"><input type="checkbox" data-i="' + i + '"' + (an ? ' checked' : '') + '><span>' + fmt(x) + '</span></label>';
    }).join('');
  }

  /* ---------- AB 2: Venn-Diagramm am Handy (jede Person auf dem eigenen Handy) ---------- */
  var vennUi = { auswahl: null, gesehen: 0, sperreBis: 0 };
  function vennPlatz(d) { return sitzLesen('venn-' + d.id, {}); }
  function vennZeigen(d) {
    var V = T.venn;
    var v = d.venn || null;
    var fertig = !!(v && v.fertig);
    var a = andere(d);
    // Neues Prüf-Ergebnis mit Fehlern → 5 Sekunden Pause (kein schnelles Raten)
    if (v && v.fehler && v.versuche !== vennUi.gesehen) {
      vennUi.gesehen = v.versuche; vennUi.sperreBis = Date.now() + 5000;
      setTimeout(function () { if (el('vpruefen')) vennKnopf(d); }, 5100);
    }
    var rueck = '';
    if (fertig) rueck = '<div class="rueck gut">✔ Alles richtig!' + (a.length ? ' Warten auf: ' + a.filter(function (m) { return !m.vennFertig; }).map(function (m) { return esc(m.name); }).join(', ') + ' …' : '') + '</div>';
    else if (v && v.versuche) rueck = '<div class="rueck schlecht">✘ ' + v.fehler + (v.fehler === 1 ? ' Nummer steht' : ' Nummern stehen') + ' noch im falschen Feld. Besprechen Sie es mit Ihrem Team und prüfen Sie noch einmal. <span class="klein">(Versuch ' + v.versuche + ')</span></div>';
    zeigen(
      duettKopf(d) +
      '<h2>AB 2: Venn-Diagramm</h2>' +
      (a.length ? '' : '<p class="hinweis">Sie arbeiten allein. Den Fall von Mia und den Fall von Frau Kern finden Sie auf AB 1, Seite 2, und kurz auf AB 2.</p>') +
      '<p>Füllen Sie zuerst das <b>Venn-Diagramm auf AB 2</b> aus. Tragen Sie es dann hier ein: <b>Nummer antippen → Feld antippen</b>. Jede Person trägt auf dem <b>eigenen Handy</b> ein.</p>' +
      '<p class="klein">' + fmt(V.tipp) + '</p>' +
      '<p class="klein">Wertung: die Zeit für das Venn-Diagramm (Top 10). Ihr Team ist im Ziel, wenn bei allen im Team alles richtig ist.</p>' +
      '<div id="vbereich"></div>' +
      '<button class="knopf knopf-gross" id="vpruefen">Prüfen</button>' +
      '<div id="vrueck">' + rueck + '</div>' +
      (a.length ? '<p class="klein">' + a.map(function (m) { return esc(m.name) + ': ' + (m.vennFertig ? '✔ alles richtig' : 'trägt noch ein'); }).join(' · ') + '</p>' : '') +
      '<details class="aussagen"><summary>Aussagen anzeigen</summary><ol>' + V.aussagen.map(function (x) { return '<li value="' + x.nr + '">' + esc(x.text) + '</li>'; }).join('') + '</ol></details>' +
      woerterhilfeHtml(false),
      'venn-' + d.id
    );
    vennBereich(d, fertig);
    vennKnopf(d);
    el('vpruefen').onclick = function () {
      var platz = vennPlatz(d);
      var text = V.aussagen.map(function (x) { return platz[x.nr] || '?'; }).join('');
      if (text.indexOf('?') >= 0 || Date.now() < vennUi.sperreBis) return;
      vennUi.auswahl = null;
      aktion({ aktion: 'venn', platz: text });
    };
  }
  function vennKnopf(d) {
    var platz = vennPlatz(d);
    var offen = T.venn.aussagen.filter(function (x) { return !platz[x.nr]; }).length;
    var b = el('vpruefen');
    var fertig = !!(d.venn && d.venn.fertig);
    var warten = Math.ceil((vennUi.sperreBis - Date.now()) / 1000);
    b.disabled = fertig || offen > 0 || warten > 0;
    b.textContent = fertig ? '✔ Geschafft' : (offen ? 'Prüfen (noch ' + offen + ' Nummern ohne Feld)' : (warten > 0 ? 'Prüfen (in ' + warten + ' s)' : 'Prüfen'));
  }
  function vennBereich(d, fertig) {
    var V = T.venn;
    var platz = vennPlatz(d);
    var chip = function (x) {
      return '<button class="vchip' + (vennUi.auswahl === x.nr ? ' gewaehlt' : '') + '" data-nr="' + x.nr + '"' + (fertig ? ' disabled' : '') + '>' + x.nr + '</button>';
    };
    var frei = V.aussagen.filter(function (x) { return !platz[x.nr]; });
    var feld = function (k) {
      var drin = V.aussagen.filter(function (x) { return platz[x.nr] === k; });
      return '<div class="vfeld v-' + k + '" data-feld="' + k + '"><div class="vname">' + esc(V.felder[k]) + '</div><div class="vchips">' + drin.map(chip).join('') + '</div></div>';
    };
    el('vbereich').innerHTML =
      (fertig ? '' : '<div class="vpool" data-feld=""><div class="vname">' + (frei.length ? 'Noch ohne Feld – Nummer antippen:' : 'Alle Nummern sind verteilt. Zum Ändern: Nummer antippen, dann anderes Feld.') + '</div><div class="vchips">' + frei.map(chip).join('') + '</div></div>') +
      '<div class="vfelder">' + feld('m') + feld('b') + feld('k') + '</div>';
    if (fertig) return;
    Array.prototype.forEach.call(el('vbereich').querySelectorAll('.vchip'), function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        var nr = Number(b.getAttribute('data-nr'));
        var p = vennPlatz(d);
        // Ist schon eine Nummer gewählt und liegt diese Nummer in einem ANDEREN Feld, gilt der Tipp als „in dieses Feld“
        if (vennUi.auswahl !== null && vennUi.auswahl !== nr && (p[nr] || '') !== (p[vennUi.auswahl] || '')) {
          if (p[nr]) p[vennUi.auswahl] = p[nr]; else delete p[vennUi.auswahl];
          sitzSchreiben('venn-' + d.id, p);
          vennUi.auswahl = null;
          vennBereich(d, false);
          vennKnopf(d);
          return;
        }
        vennUi.auswahl = vennUi.auswahl === nr ? null : nr;
        vennBereich(d, false);
      };
    });
    Array.prototype.forEach.call(el('vbereich').querySelectorAll('[data-feld]'), function (f) {
      f.onclick = function () {
        if (vennUi.auswahl === null) return;
        var p = vennPlatz(d);
        var k = f.getAttribute('data-feld');
        if (k) p[vennUi.auswahl] = k; else delete p[vennUi.auswahl];
        sitzSchreiben('venn-' + d.id, p);
        vennUi.auswahl = null;
        vennBereich(d, false);
        vennKnopf(d);
      };
    });
  }

  /* ---------- AB 2: Team wiederfinden ---------- */
  // Code-Tausch: Jede Person tippt den Code vom Handy ihres Team-Partners ein (gegenseitig).
  function ab2CodeZeigen() {
    var A = srv.ab2 || {};
    var altFeld = el('code2');
    var altWert = altFeld ? altFeld.value : '';
    var hatteFokus = altFeld && document.activeElement === altFeld;
    zeigen(
      '<h2>AB 2: Ihr Team finden</h2>' +
      '<p>' + fmt(T.ab2.suchen) + '</p>' +
      '<div class="codebox"><span>Ihr Code</span><b>' + esc(A.code || '…') + '</b><small>Zeigen Sie diesen Code Ihrem Team-Partner.</small></div>' +
      (A.gewollt && A.gewollt.length ? '<div class="rueck gut">' + esc(A.gewollt.join(' und ')) + ' hat Ihren Code eingetippt. Tippen Sie jetzt den Code vom Handy von ' + esc(A.gewollt[0]) + ' ein.</div>' : '') +
      (A.will ? '<div class="rueck gut">✔ Der Code von ' + esc(A.will) + ' stimmt. Jetzt muss ' + esc(A.will) + ' noch Ihren Code eintippen.</div>' : '') +
      '<label for="code2">Code vom Handy Ihres Team-Partners:</label>' +
      '<div class="codezeile"><input type="text" id="code2" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off"><button class="knopf" id="code2Ok">Prüfen</button></div>' +
      (A.letzter === 'falsch' ? '<div class="rueck schlecht">✘ Diesen Code gibt es nicht – oder die Person hat schon ein Team. Schauen Sie genau auf das Handy Ihres Partners.</div>' : '') +
      '<p class="klein">Wenn Sie beide den Code des anderen eingetippt haben, beginnt das Venn-Diagramm.</p>' +
      '<button class="link-knopf" id="pool">Mein Team-Partner aus AB 1 ist heute nicht da</button>', 'ab2-code'
    );
    var feld = el('code2');
    feld.value = altWert;
    if (hatteFokus) feld.focus();
    var pruefen = function () { var c = feld.value.replace(/\D/g, ''); if (c.length === 3) { feld.value = ''; aktion({ aktion: 'code2', code: c }); } };
    el('code2Ok').onclick = pruefen;
    feld.onkeydown = function (e) { if (e.key === 'Enter') pruefen(); };
    el('pool').onclick = function () { aktion({ aktion: 'ab2Pool' }); };
  }
  function ab2PoolZeigen() {
    var A = srv.ab2 || {};
    zeigen(
      '<div class="haltestelle">🚏</div><h2 class="mitte">Ihr Handy sucht ein Team für Sie</h2>' +
      '<p>Sie bekommen gleich einen neuen Team-Partner – jemanden, dessen Partner heute auch fehlt. <b>Lassen Sie diese Seite offen.</b></p>' +
      (A.poolSeit ? '<p class="klein">Sie warten seit ' + mmss(A.poolSeit) + ' min. Bleibt niemand übrig, kommen Sie nach knapp 2 Minuten in ein Team dazu oder arbeiten allein.</p>' : '') +
      '<button class="link-knopf" id="zurueck">Mein Team-Partner ist doch da</button>', 'ab2-pool'
    );
    el('zurueck').onclick = function () { aktion({ aktion: 'ab2PoolZurueck' }); };
  }
  // Team aus AB 1 (gleicher Tag): Warten, bis alle im Team den QR-Code von AB 2 gescannt haben
  function ab2WartenZeigen(d) {
    var a = andere(d);
    var fehlen = a.filter(function (m) { return !m.ab2; });
    var weg = fehlen.some(function (m) { return !m.aktiv; });
    zeigen(
      '<div class="duettkarte" style="background:' + d.farbe + '">' +
      '<div class="tier">' + d.emoji + '</div><div class="tiername">Team ' + esc(d.tier) + '</div>' +
      a.map(function (m) { return '<div class="partner">' + esc(m.name) + '</div>'; }).join('') +
      '</div>' +
      '<h2>AB 2</h2><p>' + fmt(T.ab2.weiter) + ' Setzen Sie sich zusammen.</p>' +
      '<div class="karte">Warten auf: ' + fehlen.map(function (m) { return '<b>' + esc(m.name) + '</b>' + (m.aktiv ? '' : ' <span class="klein">(Handy gerade aus)</span>'); }).join(', ') +
      '<br><span class="klein">' + (fehlen.length === 1 ? 'Diese Person muss' : 'Diese Personen müssen') + ' auch den <b>QR-Code auf AB 2</b> scannen. Dann beginnt das Venn-Diagramm.</span></div>' +
      (weg ? '<button class="link-knopf" id="fehlt">Mein Team-Partner ist heute nicht da</button>' : ''), 'ab2-warten-' + d.id
    );
    if (el('fehlt')) el('fehlt').onclick = function () { aktion({ aktion: 'partnerFehlt' }); };
  }

  /* ---------- Ziel-Quiz ---------- */
  var quiz = { offen: false };
  function quizFragen() {
    var f = srv.ich.fall;
    var g = T.zielQuiz.gips[streu(name || 'x') % T.zielQuiz.gips.length];
    return (f === 'A' ? T.zielQuiz.fallB : T.zielQuiz.fallA).concat([g]);
  }
  function quizZeigen(d) {
    var fragen = quizFragen();
    var antworten = (srv.ich.quiz && srv.ich.quiz.antworten) || {};
    var lokal = sitzLesen('quiz', {});
    var offen = fragen.filter(function (q) { return !(q.id in antworten) && !(q.id in lokal); });
    if (!offen.length) {
      quiz.offen = false;
      var a = andere(d);
      zeigen(duettKopf(d) + '<div class="ziel"><div class="flagge">⏳</div><h2>Sie sind fertig!</h2></div>' +
        '<p>Gleich ist Ihr Team im Ziel. Warten auf:</p><div class="karte">' +
        a.map(function (m) { return (m.quizFertig ? '✔ ' : '… ') + esc(m.name) + (m.aktiv ? '' : ' <span class="klein">(Handy gerade aus)</span>'); }).join('<br>') + '</div>', 'quiz-warten-' + d.id);
      return;
    }
    var q = offen[0];
    var nr = fragen.indexOf(q);
    var reihenfolge = mischen(q.antworten.map(function (x, i) { return i; }));
    quiz.offen = true;
    zeigen(
      duettKopf(d) +
      '<h2>Etappe 2: Ziel-Quiz 🏁</h2>' +
      '<p class="klein">Fragen zum Fall Ihres Team-Partners. Die Zeit läuft. Jede falsche Antwort: +' + T.strafeSekunden + ' Sekunden.</p>' +
      '<div class="punkte-zeile"><span>Frage ' + (nr + 1) + ' von ' + fragen.length + '</span></div>' +
      '<div class="balken"><span style="width:' + Math.round(100 * nr / fragen.length) + '%"></span></div>' +
      '<p class="frage">' + fmt(q.frage) + '</p>' +
      reihenfolge.map(function (i) { return '<button class="antwort" data-i="' + i + '">' + fmt(q.antworten[i]) + '</button>'; }).join('') +
      '<div id="rueck"></div>', 'quiz-' + q.id
    );
    Array.prototype.forEach.call($inhalt.querySelectorAll('.antwort'), function (b) {
      b.onclick = function () {
        var i = Number(b.getAttribute('data-i'));
        var richtig = i === q.richtig;
        Array.prototype.forEach.call($inhalt.querySelectorAll('.antwort'), function (x) {
          x.disabled = true;
          if (Number(x.getAttribute('data-i')) === q.richtig) x.classList.add('richtig');
        });
        if (!richtig) b.classList.add('falsch');
        lokal[q.id] = richtig; sitzSchreiben('quiz', lokal);
        el('rueck').innerHTML = richtig ? '<div class="rueck gut">✔ Richtig!</div>' :
          '<div class="rueck schlecht">✘ +' + T.strafeSekunden + ' Sekunden. ' + fmt(q.erklaerung) + '</div><button class="knopf" id="weiter" disabled>Weiter</button>';
        var senden2 = function () { quiz.offen = false; aktion({ aktion: 'antwort', frage: q.id, richtig: richtig, gesamt: fragen.length }); };
        if (richtig) setTimeout(senden2, 900);
        else setTimeout(function () { var w = el('weiter'); if (w) { w.disabled = false; w.onclick = senden2; } }, 3000);
      };
    });
  }

  /* ---------- Ziel (AB 1: Gesamtwertung · AB 2: Venn), Etappen, Bonus-Etappen ---------- */
  function zielZeigen(d) {
    var lokal = !!srv.lokal;
    var ab2 = d.phase === 'ziel2';
    var etappen = ['quiz', 'venn', 'gitter', 'sprint'].map(function (k) { return etappeText(d, k); }).filter(Boolean);
    var kopf = ab2
      ? '<div class="ziel"><div class="flagge">🏁</div><h2>AB 2 geschafft!</h2>' +
        (lokal ? '' : etappeBanner(d, 'venn')) + '</div>'
      : '<div class="ziel"><div class="flagge">🏁</div><h2>Ihr Team ist im Ziel!</h2>' +
        (lokal ? '' : '<div class="platz">Platz ' + d.platz + '</div><p class="klein">Gesamtwertung (Zieleinlauf) – bisher ' + d.imZiel + ' Team' + (d.imZiel === 1 ? '' : 's') + ' im Ziel</p>') +
        (d.strafe ? '<p class="klein">Strafsekunden: ' + d.strafe + '</p>' : '<p class="klein">Ohne Strafsekunden – stark!</p>') +
        '</div>' + partnerNotieren(d) +
        '<p class="klein">Mit <b>AB 2</b> geht es später im selben Team weiter: Scannen Sie dann den QR-Code auf AB 2.</p>';
    zeigen(
      kopf +
      (etappen.length ? '<h3>Ihre Etappen</h3><div class="karte etappen">' + etappen.join('<br>') + '</div>' +
        (lokal ? '' : '<p class="klein">Die Plätze können sich noch ändern, wenn andere Teams eine Etappe schneller schaffen.</p>') : '') +
      '<h3>Bonus-Etappen für die Schnellen (freiwillig)</h3>' +
      '<button class="bonuskarte" id="b1"><b>🔤 ' + esc(T.wortgitter.titel) + '</b><span class="stand">Erst ein kurzes Training, dann findet jede Person alle Wörter selbst. Ohne Zeitlimit – wer schnell ist, bekommt Bonuspunkte · ' +
        (d.gitter && d.gitter.punkte ? d.gitter.punkte + ' Punkte' + (d.gitterPlatz ? ' · Platz ' + d.gitterPlatz : '') : 'noch nicht gespielt') + '</span></button>' +
      '<button class="bonuskarte" id="b2"><b>⚡ ' + esc(T.sprint.titel) + '</b><span class="stand">Welche Schmerzskala passt? Jede Person spielt allein, die Punkte zählen fürs Team · ' +
        (d.sprintSumme ? d.sprintSumme + ' Punkte' + (d.sprintPlatz ? ' · Platz ' + d.sprintPlatz : '') : 'noch nicht gespielt') + '</span></button>' +
      '<p class="klein">Team ' + esc(d.tier) + ': ' + d.mitglieder.map(function (m) { return esc(m.name); }).join(', ') + '</p>', 'ziel-' + d.id + '-' + d.phase
    );
    el('b1').onclick = function () { ui = { modus: 'gitter' }; uiSpeichern(); gitterAktualisieren(true); planen(); };
    el('b2').onclick = function () { ui = { modus: 'sprint' }; uiSpeichern(); sprint = { laeuft: false, ende: false }; sprintZeigen(); };
  }

  /* ---------- Bonus 1: Wortgitter (beide Handys sehen dasselbe Gitter: Zufall aus dem Duett-Startwert) ---------- */
  function zufallVon(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // Zeitbonus wie im Worker (gitterBonus): 1 Punkt je bonusProSekunden unter bonusMinuten
  function gitterBonus(ms) {
    var W = T.wortgitter;
    return Math.max(0, Math.round((W.bonusMinuten * 60000 - ms) / (W.bonusProSekunden * 1000)));
  }
  // 8 Richtungen [Zeile, Spalte]. Index 0 (→, die leichteste) bekommt nur 2 Wörter, jede andere Richtung auch 2.
  var RICHTUNGEN = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
  function mischenMit(a, rnd) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // Wie oft steht ein Wort im Feld (in allen 8 Richtungen gelesen)?
  function vorkommen(feld, n, w) {
    var anzahl = 0;
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
      if (feld[r][c] !== w[0]) continue;
      for (var i = 0; i < 8; i++) {
        var dr = RICHTUNGEN[i][0], dc = RICHTUNGEN[i][1];
        var r1 = r + dr * (w.length - 1), c1 = c + dc * (w.length - 1);
        if (r1 < 0 || r1 >= n || c1 < 0 || c1 >= n) continue;
        for (var k = 1; k < w.length; k++) if (feld[r + dr * k][c + dc * k] !== w[k]) break;
        if (k === w.length) anzahl++;
      }
    }
    return anzahl;
  }
  var gitterCache = null;
  function gitterBauen(seed) {
    if (gitterCache && gitterCache.seed === seed) return gitterCache;
    var n = T.wortgitter.groesse;
    var woerter = T.wortgitter.woerter.slice().sort(function (a, b) { return b.length - a.length || (a < b ? -1 : 1); });
    var fuellBuchstaben = woerter.join('');   // Füllbuchstaben aus den Wörtern selbst → mehr falsche Spuren
    for (var runde = 0; runde < 80; runde++) {
      var rnd = zufallVon(seed + runde * 7919);
      var plan = []; for (var i = 0; i < woerter.length; i++) plan.push(i % 8);
      mischenMit(plan, rnd);
      var feld = []; for (var r = 0; r < n; r++) { feld.push([]); for (var c = 0; c < n; c++) feld[r].push(''); }
      var lagen = {};
      var ok = woerter.every(function (w, wi) {
        // erst die geplante Richtung, dann die anderen – aber nie zusätzlich → (zu leicht)
        var reihe = [plan[wi]].concat(mischenMit([1, 2, 3, 4, 5, 6, 7].filter(function (x) { return x !== plan[wi]; }), rnd));
        for (var ri = 0; ri < reihe.length; ri++) {
          var dr = RICHTUNGEN[reihe[ri]][0], dc = RICHTUNGEN[reihe[ri]][1];
          var moeglich = [];
          for (var r0 = 0; r0 < n; r0++) for (var c0 = 0; c0 < n; c0++) {
            var r1 = r0 + dr * (w.length - 1), c1 = c0 + dc * (w.length - 1);
            if (r1 < 0 || r1 >= n || c1 < 0 || c1 >= n) continue;
            var passt = true;
            for (var k = 0; k < w.length; k++) { var x = feld[r0 + dr * k][c0 + dc * k]; if (x && x !== w[k]) { passt = false; break; } }
            if (passt) moeglich.push([r0, c0]);
          }
          if (!moeglich.length) continue;
          var wahl = moeglich[Math.floor(rnd() * moeglich.length)];
          var zellen = [];
          for (k = 0; k < w.length; k++) {
            feld[wahl[0] + dr * k][wahl[1] + dc * k] = w[k];
            zellen.push((wahl[0] + dr * k) * n + (wahl[1] + dc * k));
          }
          lagen[w] = zellen;
          return true;
        }
        return false;
      });
      if (!ok) continue;
      // Wie in der Anleitung versprochen: mehr als die Hälfte der Wörter steht rückwärts oder von unten nach oben
      // (← ↑ ↖ ↗ haben einen negativen Schritt, ↙ den Schritt n − 1)
      var ungewohnt = 0;
      for (var wort in lagen) { var schritt = lagen[wort][1] - lagen[wort][0]; if (schritt < 0 || schritt === n - 1) ungewohnt++; }
      if (ungewohnt <= woerter.length / 2) continue;
      // Lücken füllen; jedes Wort darf nur genau einmal im Gitter stehen
      for (var versuch = 0; versuch < 25; versuch++) {
        var voll = feld.map(function (zeile) {
          return zeile.map(function (x) { return x || fuellBuchstaben.charAt(Math.floor(rnd() * fuellBuchstaben.length)); });
        });
        var eindeutig = woerter.every(function (w) { return vorkommen(voll, n, w) === 1; });
        if (eindeutig) {
          gitterCache = { seed: seed, n: n, feld: voll, lagen: lagen };
          return gitterCache;
        }
      }
    }
    return null;
  }
  var gitterUi = { start: null, gebaut: false, lokalGefunden: {}, fuerStart: 0 };
  // Wortgitter: Jede Person sucht alle Wörter selbst. Markiert werden nur die eigenen Funde,
  // vom Duett sieht man nur, wie viele Wörter es schon hat. Fertig ist das Duett, wenn alle alles haben.
  function gitterMeine(d) {
    var m = {};
    (d.gitter.meine || []).forEach(function (w) { m[w] = true; });
    for (var w in gitterUi.lokalGefunden) m[w] = true;
    return m;
  }
  // Die 8 Richtungen als Kompass. lang = mit Erklärung und Beispiel (Startseite), sonst kurze Erinnerung unter dem Gitter
  function richtungsKasten(lang) {
    var W = T.wortgitter;
    var kompass = '<div class="kompass" aria-hidden="true">' +
      ['↖', '↑', '↗', '←', '•', '→', '↙', '↓', '↘'].map(function (p) {
        var rueck = '↖↑←↙'.indexOf(p) >= 0 || p === '↗';
        return '<span class="' + (p === '•' ? 'mitte' : (rueck ? 'rueck' : '')) + '">' + p + '</span>';
      }).join('') + '</div>';
    if (lang) return '<div class="richtungen">' + kompass + '<div><p>' + fmt(W.richtungen) + '</p><p class="klein">' + fmt(W.rueckwaertsBeispiel) + '</p></div></div>';
    return '<div class="richtungen kurz">' + kompass + '<p><b>Denken Sie an rückwärts!</b> Viele Wörter stehen von rechts nach links (←) oder von unten nach oben (↑) – auch schräg.</p></div>';
  }
  function gitterStandText(d, nurAndere) {
    var n = T.wortgitter.woerter.length;
    return (d.gitter.stand || []).filter(function (x) { return !nurAndere || !x.ich; }).map(function (x) {
      return (x.anzahl >= n ? '✔ ' : '') + esc(x.ich ? 'Sie' : x.name) + ': ' + x.anzahl + ' von ' + n;
    }).join(' · ');
  }
  /* ---------- Training vor dem Wortgitter: alle 8 Richtungen einmal selbst markieren ---------- */
  var uebung = { laeuft: false, gefunden: {}, start: null, tipp: false, fertigLokal: false, fuerDuett: '' };
  function meinGitterStand(d) { return ((d.gitter && d.gitter.stand) || []).filter(function (x) { return x.ich; })[0] || {}; }
  function uebungGeschafft(d) { return (uebung.fertigLokal && uebung.fuerDuett === d.id) || meinGitterStand(d).uebung === 'fertig'; }
  function uebungStandText(x) {
    return x.uebung === 'fertig' ? '✔ Training geschafft' : (x.uebung === 'offen' ? 'Training läuft …' : 'hat noch nicht angefangen');
  }
  // Lage der Übungswörter im kleinen Gitter (jedes steht genau einmal in seiner Richtung)
  var uebungCache = null;
  function uebungGitter() {
    if (uebungCache) return uebungCache;
    var U = T.wortgitter.uebung, n = U.gitter.length, lagen = {};
    U.woerter.forEach(function (w) {
      var dr = RICHTUNGEN[w.richtung][0], dc = RICHTUNGEN[w.richtung][1], L = w.wort.length;
      for (var r0 = 0; r0 < n; r0++) for (var c0 = 0; c0 < n; c0++) {
        var r1 = r0 + dr * (L - 1), c1 = c0 + dc * (L - 1);
        if (r1 < 0 || r1 >= n || c1 < 0 || c1 >= n) continue;
        for (var k = 0; k < L; k++) if (U.gitter[r0 + dr * k].charAt(c0 + dc * k) !== w.wort.charAt(k)) break;
        if (k === L) { lagen[w.wort] = []; for (k = 0; k < L; k++) lagen[w.wort].push((r0 + dr * k) * n + c0 + dc * k); }
      }
    });
    uebungCache = { n: n, lagen: lagen };
    return uebungCache;
  }
  // So steht ein Wort im Gitter: kleines Bild mit den Buchstaben in seiner Richtung, Anfangsbuchstabe gelb
  function miniBild(w) {
    var dr = RICHTUNGEN[w.richtung][0], dc = RICHTUNGEN[w.richtung][1], L = w.wort.length;
    var zeilen = Math.abs(dr) * (L - 1) + 1, spalten = Math.abs(dc) * (L - 1) + 1;
    var feld = []; for (var i = 0; i < zeilen * spalten; i++) feld.push('');
    var r0 = dr < 0 ? L - 1 : 0, c0 = dc < 0 ? L - 1 : 0;
    for (var k = 0; k < L; k++) feld[(r0 + dr * k) * spalten + c0 + dc * k] = w.wort.charAt(k);
    return '<div class="wortbild" style="grid-template-columns:repeat(' + spalten + ',26px)">' + feld.map(function (x, j) {
      return '<span class="' + (!x ? 'leer' : (j === r0 * spalten + c0 ? 'anfang' : '')) + '">' + x + '</span>';
    }).join('') + '</div>';
  }
  // Einleitung (Regeln + Training starten) oder Warten, bis alle im Duett das Training geschafft haben
  function gitterVorSpiel(d, erzwingen) {
    var W = T.wortgitter;
    var geschafft = uebungGeschafft(d);
    var andere = (d.gitter.stand || []).filter(function (x) { return !x.ich; });
    var sig = 'gitter-vor-' + geschafft + '-' + JSON.stringify(andere);
    if (!erzwingen && signatur === sig) return;
    signatur = sig;
    var standHtml = andere.length ? '<div class="karte">' + andere.map(function (x) { return esc(x.name) + ': ' + uebungStandText(x); }).join('<br>') + '</div>' : '';
    var html;
    if (!geschafft) {
      html = '<p>' + fmt(W.anleitung) + '</p>' + richtungsKasten(true) + '<div class="hinweis">' + fmt(W.punkteRegel) + '</div>' +
        '<p>' + fmt(W.uebung.einleitung) + '</p>' +
        '<button class="knopf knopf-gross" id="training">Training starten (8 Tiere)</button>' + standHtml;
    } else {
      html = '<div class="ziel"><div class="flagge">🎉</div><h2>Training geschafft!</h2>' +
        '<p>Sie kennen jetzt alle 8 Richtungen. Das Spiel startet automatisch, sobald jede Person in Ihrem Team das Training geschafft hat.</p></div>' +
        standHtml + '<p class="klein">Lassen Sie diese Seite offen.</p>';
    }
    zeigen(duettKopf(d) + '<h2>🔤 ' + esc(W.titel) + '</h2>' + html +
      '<button class="knopf knopf-zweit" id="zurueck">← zurück</button>', 'gitter-vor-' + geschafft);
    if (el('training')) el('training').onclick = uebungStarten;
    el('zurueck').onclick = function () { ui = { modus: null }; uiSpeichern(); zeichnen(true); };
  }
  function uebungStarten() {
    var d = srv.duett;
    var U = T.wortgitter.uebung;
    var ug = uebungGitter();
    uebung.laeuft = true; uebung.gefunden = {}; uebung.start = null; uebung.tipp = false;
    if (meinGitterStand(d).uebung !== 'offen') aktion({ aktion: 'gitterUebung', stufe: 'offen' });
    var zellen = '';
    for (var i = 0; i < ug.n * ug.n; i++) zellen += '<button data-z="' + i + '">' + U.gitter[Math.floor(i / ug.n)].charAt(i % ug.n) + '</button>';
    zeigen(
      duettKopf(d) + '<h2>🐾 Training: 8 Richtungen</h2>' +
      '<div class="ukasten" id="ukasten"></div>' +
      '<div class="gitter gross" id="ugitter" style="grid-template-columns:repeat(' + ug.n + ',1fr)">' + zellen + '</div>' +
      '<div class="punkte-zeile"><span id="ustand"></span><button class="link-knopf" id="tipp">💡 Tipp</button></div>' +
      '<div class="wortliste" id="uliste"></div>' +
      '<p class="klein">Tippen Sie den ersten und den letzten Buchstaben eines Tieres an. Die Reihenfolge der Tiere ist egal.</p>' +
      '<button class="link-knopf" id="zurueck">← zurück</button>',
      'gitter-uebung'
    );
    Array.prototype.forEach.call(el('ugitter').querySelectorAll('button'), function (b) { b.onclick = function () { uebungTippen(Number(b.getAttribute('data-z'))); }; });
    el('tipp').onclick = function () { uebung.tipp = true; uebungAktualisieren(); };
    el('zurueck').onclick = function () { uebung.laeuft = false; ui = { modus: null }; uiSpeichern(); zeichnen(true); };
    uebungAktualisieren();
  }
  function uebungNaechstes() {
    var U = T.wortgitter.uebung;
    for (var i = 0; i < U.woerter.length; i++) if (!uebung.gefunden[U.woerter[i].wort]) return U.woerter[i];
    return null;
  }
  function uebungAktualisieren() {
    var U = T.wortgitter.uebung, ug = uebungGitter();
    var w = uebungNaechstes();
    var marke = {};
    Object.keys(uebung.gefunden).forEach(function (x) { ug.lagen[x].forEach(function (z) { marke[z] = true; }); });
    var tippZelle = uebung.tipp && w ? ug.lagen[w.wort][0] : -1;
    Array.prototype.forEach.call(el('ugitter').querySelectorAll('button'), function (b, i) {
      b.classList.toggle('ich', !!marke[i]);
      b.classList.toggle('start', uebung.start === i);
      b.classList.toggle('tipp', i === tippZelle);
    });
    if (w) {
      el('ukasten').innerHTML = '<div class="upfeil">' + w.pfeil + '</div><div class="utext">' +
        '<p>Finden Sie <b>' + w.wort + '</b> – ' + fmt(w.text) + '.</p>' +
        '<p class="klein">So steht ' + w.wort + ' im Gitter (Anfang gelb):</p>' + miniBild(w) + '</div>';
    }
    el('ustand').textContent = Object.keys(uebung.gefunden).length + ' von ' + U.woerter.length + ' Tieren';
    el('uliste').innerHTML = U.woerter.map(function (x) {
      return '<span class="' + (uebung.gefunden[x.wort] ? 'weg' : (w && x.wort === w.wort ? 'jetzt' : '')) + '">' + x.pfeil + ' ' + x.wort + '</span>';
    }).join('');
  }
  function uebungTippen(z) {
    var ug = uebungGitter();
    if (uebung.start === null) { uebung.start = z; uebungAktualisieren(); return; }
    var a = uebung.start; uebung.start = null;
    var treffer = null;
    Object.keys(ug.lagen).forEach(function (w) {
      var l = ug.lagen[w];
      if ((l[0] === a && l[l.length - 1] === z) || (l[0] === z && l[l.length - 1] === a)) treffer = w;
    });
    if (treffer && !uebung.gefunden[treffer]) {
      uebung.gefunden[treffer] = true; uebung.tipp = false;
      vibrieren(60);
    } else if (!treffer) {
      var b = el('ugitter').querySelector('[data-z="' + z + '"]');
      if (b) { b.classList.add('wackeln'); setTimeout(function () { b.classList.remove('wackeln'); }, 350); }
    }
    uebungAktualisieren();
    if (!uebungNaechstes()) {
      // alle 8 Richtungen geschafft
      uebung.laeuft = false; uebung.fertigLokal = true;
      vibrieren(120);
      aktion({ aktion: 'gitterUebung', stufe: 'fertig' });
      gitterAktualisieren(true);
    }
  }

  function gitterAktualisieren(erzwingen) {
    var d = srv.duett;
    if (!imZiel(d)) { uebung.laeuft = false; ui = { modus: null }; uiSpeichern(); zeichnen(true); return; }
    var W = T.wortgitter;
    if (uebung.fuerDuett !== d.id) uebung = { laeuft: false, gefunden: {}, start: null, tipp: false, fertigLokal: false, fuerDuett: d.id };
    if (uebung.laeuft) return;   // Das Training hat einen eigenen Bildschirm, Abfragen stören dort nicht
    if (!uebungGeschafft(d) || !d.gitter.start) { gitterVorSpiel(d, erzwingen); return; }
    var g = gitterBauen(d.seed);
    // Startzeit des Servers nur als Kennung des Spiels – sie ändert sich nicht, also wird das Gitter nicht neu gebaut
    var start = d.gitter.start || 0;
    if (gitterUi.fuerStart !== start) gitterUi.lokalGefunden = {};
    var meine = gitterMeine(d);
    var ichFertig = Object.keys(meine).length === W.woerter.length;
    var alleFertig = !!d.gitter.fertig;

    if (ichFertig || alleFertig) {
      gitterUi.gebaut = false;
      gitterUi.fuerStart = start;
      var zustand = alleFertig ? 'ende' : 'warten';
      var sig = 'gitter-' + start + '-' + zustand + '-' + d.gitter.punkte + '-' + (d.gitterPlatz || 0) + '-' + JSON.stringify(d.gitter.stand || []);
      if (!erzwingen && signatur === sig) return;
      signatur = sig;
      var basis = 0; W.woerter.forEach(function (w) { basis += w.length; });
      var mehrere = (d.gitter.stand || []).length > 1;
      var html;
      if (zustand === 'warten') {
        html = '<div class="ziel"><div class="flagge">⏳</div><h2>Sie haben alle Wörter gefunden!</h2>' +
          '<p>Ihr Team ist fertig, wenn jede Person alle Wörter gefunden hat.</p></div>' +
          '<div class="karte">' + gitterStandText(d, false).split(' · ').join('<br>') + '</div>' +
          '<p class="klein">Die Zeit für den Bonus läuft weiter, bis alle fertig sind.</p>';
      } else {
        html = '<div class="ziel"><div class="flagge">🏆</div><h2>' + (mehrere ? 'Ihr Team ist fertig!' : 'Alle Wörter gefunden!') + '</h2>' +
          '<div class="platz">' + (d.gitter.punkte || 0) + ' Punkte</div>' +
          (d.gitterPlatz ? '<p class="klein">Platz ' + d.gitterPlatz + ' in der Bonus-Etappe Wortgitter</p>' : '') + '</div>' +
          '<table class="ergebnis"><tr><td>' + W.woerter.length + ' Wörter (je Buchstabe 1 Punkt)</td><td>' + basis + '</td></tr>' +
          '<tr><td>' + (mehrere ? 'Zeit, bis alle fertig waren' : 'Ihre Zeit') + ': ' + mmss(d.gitter.zeit) + ' Minuten → Zeitbonus</td><td>+ ' + (d.gitter.bonus || 0) + '</td></tr>' +
          '<tr><td><b>Gesamt</b></td><td>' + (d.gitter.punkte || 0) + '</td></tr></table>';
      }
      zeigen(duettKopf(d) + '<h2>🔤 ' + esc(W.titel) + '</h2>' + html +
        '<button class="knopf knopf-zweit" id="zurueck">← zurück</button>', 'gitter-' + zustand);
      el('zurueck').onclick = function () { ui = { modus: null }; uiSpeichern(); zeichnen(true); };
      return;
    }
    // Spiel läuft: das Gitter wird nur einmal gebaut, danach ändern sich nur die Markierungen
    if (!gitterUi.gebaut || gitterUi.fuerStart !== start || !el('gitter')) {
      gitterUi.gebaut = true;
      gitterUi.fuerStart = start;
      gitterUi.start = null;
      signatur = 'gitter-laeuft';
      var zellenHtml = '';
      for (var r = 0; r < g.n; r++) for (var c = 0; c < g.n; c++) zellenHtml += '<button data-z="' + (r * g.n + c) + '">' + g.feld[r][c] + '</button>';
      zeigen(
        duettKopf(d) +
        '<div class="punkte-zeile"><span id="ganz"></span><span id="gpartner"></span></div>' +
        '<div class="gitter" id="gitter" style="grid-template-columns:repeat(' + g.n + ',1fr)">' + zellenHtml + '</div>' +
        richtungsKasten(false) +
        '<div class="wortliste" id="gliste"></div>' +
        '<p class="klein">Ersten und letzten Buchstaben antippen. ' +
        'Ihre Funde werden <span style="background:#BFDCF5">blau</span>. Ihr Team-Partner sucht auf dem eigenen Handy – Sie sehen nur, wie viele Wörter er oder sie schon hat. ' +
        'Kein Zeitlimit – je schneller alle fertig sind, desto größer der Zeitbonus.</p>' +
        '<button class="link-knopf" id="zurueck">← zurück zum Ziel (Sie können später weitersuchen)</button>',
        'gitter-laeuft'
      );
      el('zurueck').onclick = function () { gitterUi.gebaut = false; ui = { modus: null }; uiSpeichern(); zeichnen(true); };
      Array.prototype.forEach.call(el('gitter').querySelectorAll('button'), function (b) { b.onclick = function () { gitterTippen(Number(b.getAttribute('data-z'))); }; });
    }
    // Eigene Markierungen und Stand aktualisieren
    var marke = {};
    Object.keys(meine).forEach(function (w) { (g.lagen[w] || []).forEach(function (z) { marke[z] = true; }); });
    Array.prototype.forEach.call(el('gitter').querySelectorAll('button'), function (b, i) {
      b.classList.toggle('ich', !!marke[i]);
      b.classList.toggle('start', gitterUi.start === i);
    });
    el('gliste').innerHTML = W.woerter.map(function (w) { return '<span class="' + (meine[w] ? 'weg' : '') + '">' + w + '</span>'; }).join('');
    el('ganz').textContent = 'Sie: ' + Object.keys(meine).length + ' von ' + W.woerter.length;
    el('gpartner').innerHTML = gitterStandText(d, true);
  }
  function gitterTippen(z) {
    var d = srv.duett; var g = gitterBauen(d.seed);
    if (gitterUi.start === null) { gitterUi.start = z; gitterAktualisieren(false); return; }
    var a = gitterUi.start; gitterUi.start = null;
    var treffer = null;
    Object.keys(g.lagen).forEach(function (w) {
      var l = g.lagen[w];
      if ((l[0] === a && l[l.length - 1] === z) || (l[0] === z && l[l.length - 1] === a)) treffer = w;
    });
    if (treffer && !gitterMeine(d)[treffer]) {
      gitterUi.lokalGefunden[treffer] = true;
      vibrieren(60);
      aktion({ aktion: 'wort', wort: treffer });
    } else if (!treffer) {
      var b = el('gitter').querySelector('[data-z="' + z + '"]');
      if (b) { b.classList.add('wackeln'); setTimeout(function () { b.classList.remove('wackeln'); }, 350); }
    }
    gitterAktualisieren(false);
  }

  /* ---------- Bonus 2: Skalen-Sprint (allein, Punkte fürs Duett) ---------- */
  var sprint = { laeuft: false, ende: false };
  function sprintZeigen() {
    var S = T.sprint;
    var d = srv.duett;
    zeigen(
      (d ? duettKopf(d) : '') + '<h2>⚡ ' + esc(S.titel) + '</h2><p>' + fmt(S.anleitung) + '</p>' +
      '<div class="karte klein">' + S.skalen.map(function (s) { return '<b>' + esc(s.text) + ':</b> ' + esc(s.info); }).join('<br>') + '</div>' +
      (srv.ich.sprint ? '<p class="klein">Ihr bester Wert bisher: ' + srv.ich.sprint + ' Punkte.</p>' : '') +
      '<button class="knopf knopf-gross" id="los">Los!</button><button class="knopf knopf-zweit" id="zurueck">← zurück</button>'
    );
    el('los').onclick = sprintStarten;
    el('zurueck').onclick = function () { ui = { modus: null }; uiSpeichern(); zeichnen(true); };
  }
  function sprintStarten() {
    sprint = { laeuft: true, ende: false, karten: mischen(T.sprint.karten), nr: 0, punkte: 0, richtig: 0, kussNr: 0 };
    sprintKarte();
  }
  function sprintKarte() {
    var S = T.sprint;
    if (sprint.nr >= sprint.karten.length) { kussZeigen(); return; }
    var k = sprint.karten[sprint.nr];
    var t0 = Date.now();
    zeigen(
      '<div class="punkte-zeile"><span>Karte ' + (sprint.nr + 1) + ' von ' + sprint.karten.length + '</span><span>' + sprint.punkte + ' Punkte</span></div>' +
      '<div class="balken"><span style="width:' + Math.round(100 * sprint.nr / sprint.karten.length) + '%"></span></div>' +
      '<div class="person">' + fmt(k.person) + '</div>' +
      '<div class="skalen">' + S.skalen.map(function (s) { return '<button data-s="' + s.id + '">' + esc(s.text) + '</button>'; }).join('') + '</div><div id="rueck"></div>'
    );
    Array.prototype.forEach.call($inhalt.querySelectorAll('.skalen button'), function (b) {
      b.onclick = function () {
        var s = b.getAttribute('data-s');
        var sek = (Date.now() - t0) / 1000;
        Array.prototype.forEach.call($inhalt.querySelectorAll('.skalen button'), function (x) {
          x.disabled = true;
          if (x.getAttribute('data-s') === k.richtig) x.classList.add('richtig');
        });
        sprint.nr++;
        if (s === k.richtig) {
          var bonus = Math.max(0, Math.round(S.tempoBonusMax - 10 * sek));
          sprint.punkte += S.punkteRichtig + bonus; sprint.richtig++;
          el('rueck').innerHTML = '<div class="rueck gut">✔ +' + (S.punkteRichtig + bonus) + ' · ' + fmt(k.erklaerung) + '</div>';
          setTimeout(sprintKarte, 1400);
        } else {
          b.classList.add('falsch');
          el('rueck').innerHTML = '<div class="rueck schlecht">✘ ' + fmt(k.erklaerung) + '</div><button class="knopf" id="weiter" disabled>Weiter</button>';
          setTimeout(function () { var w = el('weiter'); if (w) { w.disabled = false; w.onclick = sprintKarte; } }, 2500);
        }
      };
    });
  }
  function kussZeigen() {
    var K = T.sprint.kuss;
    if (sprint.kussNr >= K.faelle.length) { sprintEnde(); return; }
    var f = K.faelle[sprint.kussNr];
    var wahl = [null, null, null, null, null];
    var entscheidung = null;
    zeigen(
      '<div class="punkte-zeile"><span>KUSS-Rechner ' + (sprint.kussNr + 1) + ' von ' + K.faelle.length + '</span><span>' + sprint.punkte + ' Punkte</span></div>' +
      '<div class="person">' + fmt(f.text) + '</div>' +
      '<p class="klein">Tippen Sie je Merkmal die passende Stufe (0, 1 oder 2 Punkte).</p>' +
      K.merkmale.map(function (m, i) {
        return '<div class="kuss-zeile"><b>' + esc(m.name) + '</b><div class="stufen">' + m.stufen.map(function (s, p) {
          return '<button data-m="' + i + '" data-p="' + p + '"><span class="pt">' + p + '</span>' + esc(s) + '</button>';
        }).join('') + '</div></div>';
      }).join('') +
      '<p><b>Summe: <span id="summe">–</span></b></p>' +
      '<p class="frage">Besteht Therapiebedarf (Schmerzmittel nach Anordnung)?</p>' +
      '<div class="skalen"><button data-e="ja">Ja</button><button data-e="nein">Nein</button></div>' +
      '<button class="knopf" id="pruefen" disabled>Prüfen</button><div id="rueck"></div>'
    );
    function aktualisieren() {
      var voll = wahl.every(function (x) { return x !== null; });
      el('summe').textContent = voll ? wahl.reduce(function (a, b) { return a + b; }, 0) : '–';
      el('pruefen').disabled = !(voll && entscheidung);
    }
    Array.prototype.forEach.call($inhalt.querySelectorAll('.stufen button'), function (b) {
      b.onclick = function () {
        var m = Number(b.getAttribute('data-m')); var p = Number(b.getAttribute('data-p'));
        wahl[m] = p;
        Array.prototype.forEach.call($inhalt.querySelectorAll('.stufen button[data-m="' + m + '"]'), function (x) { x.classList.toggle('an', x === b); });
        aktualisieren();
      };
    });
    Array.prototype.forEach.call($inhalt.querySelectorAll('[data-e]'), function (b) {
      b.onclick = function () {
        entscheidung = b.getAttribute('data-e');
        Array.prototype.forEach.call($inhalt.querySelectorAll('[data-e]'), function (x) { x.classList.toggle('richtig', false); x.style.background = x === b ? '#EAF2F4' : ''; });
        aktualisieren();
      };
    });
    el('pruefen').onclick = function () {
      var summe = f.werte.reduce(function (a, b) { return a + b; }, 0);
      var gut = 0;
      wahl.forEach(function (p, i) {
        var richtig = p === f.werte[i];
        if (richtig) gut++;
        Array.prototype.forEach.call($inhalt.querySelectorAll('.stufen button[data-m="' + i + '"]'), function (x) {
          x.disabled = true;
          var xp = Number(x.getAttribute('data-p'));
          if (xp === f.werte[i]) x.classList.add('richtig'); else if (xp === p) x.classList.add('falsch');
        });
      });
      var soll = summe >= K.grenze ? 'ja' : 'nein';
      var e = entscheidung === soll;
      var pt = gut * K.punkteMerkmal + (e ? K.punkteEntscheidung : 0);
      sprint.punkte += pt;
      el('pruefen').disabled = true;
      Array.prototype.forEach.call($inhalt.querySelectorAll('[data-e]'), function (x) { x.disabled = true; });
      el('rueck').innerHTML = '<div class="rueck ' + (gut === 5 && e ? 'gut' : 'schlecht') + '">' + gut + ' von 5 Merkmalen richtig · Summe ' + summe +
        ' → ' + (summe >= K.grenze ? '<b>Therapiebedarf</b> (ab ' + K.grenze + ' Punkten)' : '<b>kein Therapiebedarf</b> (unter ' + K.grenze + ' Punkten) – weiter beobachten') + ' · +' + pt + ' Punkte</div>' +
        '<button class="knopf" id="weiter">Weiter</button>';
      el('weiter').onclick = function () { sprint.kussNr++; kussZeigen(); };
    };
  }
  function sprintEnde() {
    sprint.laeuft = false;
    sprint.ende = true;
    aktion({ aktion: 'sprint', punkte: sprint.punkte });
    zeigen(
      '<div class="ziel"><div class="flagge">⚡</div><h2>Geschafft!</h2><div class="platz">' + sprint.punkte + ' Punkte</div>' +
      '<p class="klein">' + sprint.richtig + ' von ' + sprint.karten.length + ' Skalen richtig. Ihr bester Wert zählt für Ihr Team.</p></div>' +
      '<button class="knopf" id="nochmal">Noch einmal</button><button class="knopf knopf-zweit" id="zurueck">← zurück zum Ziel</button>'
    );
    el('nochmal').onclick = sprintStarten;
    el('zurueck').onclick = function () { ui = { modus: null }; uiSpeichern(); zeichnen(true); };
  }

  /* ---------- Start ---------- */
  if (AB === 2) {
    document.getElementById('titel').textContent = T.ab2.titel;
    document.title = 'Team-Rallye AB 2 – ' + T.ab2.titel;
  }
  document.getElementById('kopfzeile').textContent = 'KB I · Team-Rallye' + (AB === 2 ? ' · AB 2' : '') + (PROBE ? ' · Probe' : '');
  if (!name || !klasse) zeigeAnmeldung();
  else verbinden();
})();
