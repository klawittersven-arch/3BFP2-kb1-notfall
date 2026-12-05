/* KB I · Woche 6 – Team-Rallye (Handy). Für die SuS heißen die Paare „2er-Teams“ (im Code weiter „Duett“).
 * AB 1 (duett.html): Anmelden → Fall A/B → (Papier, allein) → Fertig-Check → Warten → Team: treffen (Code-Tausch)
 *   → Etappe 1 erklären → Etappe 2 Ziel-Quiz (A1 + B1 am Handy, dann Handeln-Check) → Etappenziel → Bonus Wortgitter.
 * Rallye-Punkte: jede Etappe bis zu 100. Zwei Wertungen: AB 1 = Etappenziel (Ziel-Quiz) + Bonus Wortgitter,
 * AB 2 = Etappenziel (Venn-Diagramm) + Bonus Skalen-Sprint (Berechnung im Worker, ohne Netz hier nachgebildet).
 * AB 2 (duett.html?ab=2, QR-Code auf AB 2): am selben Tag weiter im Team aus AB 1, sonst Team per Code-Tausch
 *   → Venn-Diagramm (am Handy geprüft) → Etappenziel AB 2 → Bonus Skalen-Sprint.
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
  var PHASEN_AB1 = ['treffen', 'erklaeren', 'quiz', 'check', 'ziel'];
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

  // „Lena Kraus“ / „Lena K“ → „Lena K.“ · nur Vorname („Lena“) reicht auch
  // (gibt es den Namen schon, fragt das Handy nach: „Sind Sie das?“ – sonst Nachnamen-Buchstabe)
  function normalisiereName(vor, nach) {
    var v = String(vor || '').replace(/\s+/g, ' ').trim();
    var n = String(nach || '').replace(/[^\p{L}]/gu, '');
    if (!v) return null;
    var name = v.charAt(0).toUpperCase() + v.slice(1) + (n ? ' ' + n.charAt(0).toUpperCase() + '.' : '');
    if (name.length > 24 || !/^\p{L}[\p{L}' -]*\p{L}( \p{L}\.)?$/u.test(name)) return null;
    var flach = name.toLowerCase().replace(/[^\p{L}]/gu, '');
    var sperr = (C.SPERRWOERTER || []).some(function (w) { return flach.indexOf(w) >= 0; });
    return sperr ? null : name;
  }
  function gespeicherterName() {
    var n = lokalLesen(NAME);
    if (!n) return null;
    var m = String(n).trim().match(/^(.+) (\S)[^ ]*$/);
    return m ? normalisiereName(m[1], m[2]) : normalisiereName(n, '');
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

  function anmeldenServer(wieder, bestaetigt) {
    var wunsch = sitzLesen('fallOhneNetz', null);
    return senden({ aktion: 'anmelden', name: name, fall: wunsch || undefined, wieder: wieder === true ? true : undefined,
      bestaetigt: bestaetigt === true ? true : undefined }).then(function (j) {
      // „Das bin ich“: dieses Handy übernimmt die Kennung des vorhandenen Eintrags
      if (j && typeof j.geraeteId === 'string' && /^[a-f0-9]{16,64}$/.test(j.geraeteId)) {
        geraet = j.geraeteId;
        lokalSchreiben(GERAET, geraet);
      }
      return j;
    });
  }
  // Gleicher Name schon in der Team-Rallye: „Sind Sie das?“
  function zeigeNamensfrage(vorhanden) {
    zeigen('<h2>Gibt es Sie schon?</h2>' +
      '<p>Den Namen <b>„' + esc(vorhanden) + '“</b> gibt es hier schon. Sind Sie das – zum Beispiel auf einem anderen Handy oder in einem anderen Browser?</p>' +
      '<button class="knopf knopf-gross" id="ja-ich">Ja, das bin ich</button>' +
      '<button class="knopf" id="nein-anders">Nein, ich bin jemand anderes</button>');
    el('ja-ich').onclick = function () { verbinden(true); };
    el('nein-anders').onclick = function () {
      zeigeAnmeldung('Dann ergänzen Sie bitte den ersten Buchstaben Ihres Nachnamens.', name.replace(/ \p{L}\.$/u, ''));
    };
  }
  // Die Lehrkraft hat diesen Eintrag am Beamer entfernt (z. B. alter Test): nicht still neu anmelden, sondern fragen
  var entfernt = false;
  function entferntZeigen() {
    entfernt = true;
    if (timer) { clearTimeout(timer); timer = null; }
    zeigen('<div class="haltestelle">🧹</div><h2 class="mitte">Aus der Team-Rallye entfernt</h2>' +
      '<p>Die Lehrkraft hat Ihren Eintrag am Beamer entfernt – zum Beispiel, weil es ein alter Test war.</p>' +
      '<p>Möchten Sie wieder mitmachen?</p>' +
      '<button class="knopf knopf-gross" id="wieder">Wieder anmelden</button>', 'entfernt');
    el('wieder').onclick = function () {
      anmeldenServer(true).then(function (j) {
        if (!uebernehmen(j)) throw new Error('Antwort');
        entfernt = false;
        zeichnen(true);
        planen();
      }).catch(function () { netzAnzeige('📶 Gerade keine Verbindung – bitte noch einmal tippen.'); });
    };
  }
  // Antwort auf eine (Neu-)Anmeldung: 410 = von der Lehrkraft entfernt
  function nachAnmeldung(j) {
    if (j && j.__status === 410) { entferntZeigen(); return false; }
    return uebernehmen(j);
  }

  function verbinden(bestaetigt) {
    zeigen('<p class="laden">Verbinde …</p>');
    if (!SERVER) { ohneNetzStarten(); return; }
    var versuch = 0;
    (function los() {
      anmeldenServer(false, bestaetigt).then(function (j) {
        if (j.__status === 409 && j.grund === 'name') { zeigeNamensfrage(j.vorhanden || name); return; }
        if (j.__status === 400) { zeigeAnmeldung('Bitte prüfen Sie Ihren Namen (nur Buchstaben).'); return; }
        if (j.__status === 410) { entferntZeigen(); return; }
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
    if (ohneNetz || !srv || entfernt) return;
    var kette = Promise.resolve();
    var liste = ausstehend.slice();
    liste.forEach(function (a) {
      kette = kette.then(function () { return senden(a).then(function (j) { if (j.ok || j.__status === 400) ausstehend.shift(); uebernehmen(j); }); });
    });
    kette.then(function () { return senden({ aktion: 'stand' }); }).then(function (j) {
      if (j.__status === 404) return anmeldenServer().then(nachAnmeldung);   // neuer Tag / Raum gelöscht → neu anmelden
      uebernehmen(j);
    }).then(function () {
      if (!entfernt) zeichnen(false);
    }).catch(function () {
      fehlversuche++;
      if (fehlversuche >= 2) netzAnzeige('📶 Die Verbindung ist schwach. Ihr Handy versucht es weiter – bitte diese Seite offen lassen.');
    }).then(planen);
  }

  // Die Lehrkraft hat am Beamer die Bearbeitung dieser AB geschlossen (Siegerehrung)
  function beendet() { return !!(srv && srv.schluss && srv.schluss[AB === 2 ? 'ab2' : 'ab1']); }

  function schnellNoetig() {
    if (!srv || !srv.ich) return false;
    if (beendet()) return false;   // nur noch langsam nachsehen, ob wieder geöffnet wird
    if (srv.ich.status === 'wartet' || srv.ich.status === 'ab2' || srv.ich.status === 'ab2pool') return true;
    if (srv.duett && !imZiel(srv.duett)) return true;
    if (srv.duett && srv.ich.ab2 && !istAb2Phase(srv.duett)) return true;
    if (ui.modus === 'gitter') return true;
    return false;
  }

  function planen() {
    if (ohneNetz || entfernt) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(abfragen, schnellNoetig() ? SCHNELL : LANGSAM);
  }

  function aktion(d) {
    if (ohneNetz) { lokalAktion(d); zeichnen(true); return; }
    senden(d).then(function (j) {
      if (j.__status === 404) { ausstehend.push(d); return anmeldenServer().then(nachAnmeldung); }
      uebernehmen(j);
    }).catch(function () {
      ausstehend.push(d);
      netzAnzeige('📶 Gerade keine Verbindung – Ihre Eingabe wird gleich gesendet.');
    }).then(function () { if (entfernt) return; zeichnen(true); planen(); });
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
      srv.duett = { id: 'lokal', emoji: '🤝', tier: 'Duett', farbe: '#3F6C72', art: 'ab', ab: AB, phase: AB === 2 ? 'venn' : 'erklaeren', phaseSeit: 0, seed: 1 + (streu(name || 'x') % 100000),
        mitglieder: [{ name: ich.name, fall: ich.fall, ich: true, aktiv: true }, { name: 'Ihr Team-Partner', fall: AB === 2 ? '' : anderer(ich.fall), ich: false, aktiv: true }], venn: null, pruef: null,
        punkte: { ziel: 0, venn: 0, gitter: 0, sprint: 0, ab1: 0, ab2: 0 }, gesamtPlatz: 0, gesamtVon: 0, gesamtPlatz2: 0, gesamtVon2: 0,
        gitter: { start: 0, meine: [], punkte: 0, zeit: 0, bonus: 0, fertig: false, stand: [{ name: ich.name, ich: true, anzahl: 0 }] } };
    } else if (d.aktion === 'weiter' && du && du.phase === 'erklaeren' && d.von === 'erklaeren') {
      du.phase = 'quiz';
    } else if (d.aktion === 'aufgaben' && du && du.phase === 'quiz') {
      var loes = aufgLoesung(), fa = 0;
      for (var i = 0; i < loes.length; i++) if (d.platz.charAt(i) !== loes.charAt(i)) fa++;
      var pr = du.pruef || { versuche: 0, fehler: 0, fertig: 0 };
      pr.versuche++; pr.fehler = fa; if (!fa) pr.fertig = jetzt;
      du.pruef = pr;
      if (!fa) du.phase = 'check';
    } else if (d.aktion === 'venn' && du && du.phase === 'venn') {
      var fehler = 0;
      T.venn.aussagen.forEach(function (a, i) { if (d.platz.charAt(i) !== a.wo) fehler++; });
      var v = du.venn || { versuche: 0, fehler: 0, fertig: 0 };
      v.versuche++; v.fehler = fehler; if (!fehler) v.fertig = jetzt;
      du.venn = v;
      if (!fehler) { du.phase = 'ziel2'; du.vennFehler = v.versuche - 1; du.punkte.venn = etappenPunkte(du.vennFehler); }
    } else if (d.aktion === 'antwort' && du && du.phase === 'check') {
      if (!(d.frage in ich.quiz.antworten)) ich.quiz.antworten[d.frage] = d.richtig;
      if (Object.keys(ich.quiz.antworten).length >= d.gesamt) {
        du.phase = 'ziel';
        var falsch = Object.keys(ich.quiz.antworten).filter(function (k) { return !ich.quiz.antworten[k]; }).length;
        du.zielFehler = { pruefen: du.pruef ? du.pruef.versuche - 1 : 0, fragen: falsch };
        du.punkte.ziel = etappenPunkte(du.zielFehler.pruefen + du.zielFehler.fragen);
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
        var p = du.gitter.meine.length * T.wortgitter.wortPunkte;
        if (du.gitter.meine.length === T.wortgitter.woerter.length) {
          du.gitter.fertig = true;
          du.gitter.zeit = jetzt - du.gitter.start;
          du.gitter.bonus = gitterBonus(du.gitter.zeit);
          p += du.gitter.bonus;
        }
        du.gitter.punkte = p;
      }
    } else if (d.aktion === 'sprint' && du && du.phase === 'ziel2') { ich.sprint = Math.max(ich.sprint || 0, d.punkte); if (du) du.punkte.sprint = Math.min(100, Math.round(ich.sprint / 15)); }
    if (du && du.punkte) { du.punkte.gitter = du.gitter.punkte || 0; du.punkte.ab1 = du.punkte.ziel + du.punkte.gitter; du.punkte.ab2 = du.punkte.venn + du.punkte.sprint; }
    lokalSpeichern();
  }

  // Punkte einer Etappe wie im Worker (ohne Netz: wie ein 2er-Team)
  function etappenPunkte(fehler) { return Math.max(40, Math.round(100 - T.fehlerPunkte * fehler)); }

  /* ---------- Zeichnen ---------- */
  function zeichnen(erzwingen) {
    if (!srv || !srv.ich) return;
    if (name) { $wer.hidden = false; $wer.textContent = name + (klasseName(klasse) ? ' · ' + klasseName(klasse) : (PROBE ? ' · Probe' : '')); }
    var d = srv.duett;
    if (beendet()) {
      if (ui.modus) { ui = { modus: null }; uiSpeichern(); }
      sprint.laeuft = false;
      if (erzwingen || signatur !== 'beendet') { signatur = 'beendet'; beendetZeigen(d); }
      return;
    }
    // AB 2 gerade geöffnet: Bonus-Spiel von AB 1 verlassen, damit das Team sich für AB 2 sammelt
    if (d && ((AB === 2 && srv.ich.ab2 && !istAb2Phase(d)) || d.phase === 'venn') && (ui.modus === 'gitter' || ui.modus === 'sprint')) { ui = { modus: null }; uiSpeichern(); }
    if (ui.modus === 'gitter' && d && d.phase === 'ziel') { gitterAktualisieren(erzwingen); return; }
    if (ui.modus === 'sprint' && sprintFrei(d)) { if (erzwingen && !sprint.laeuft && !sprint.ende) sprintZeigen(); return; }
    if (ui.modus === 'check' && srv.ich.status === 'arbeitet') { if (erzwingen || signatur.indexOf('check') !== 0) checkZeigen(); signatur = 'check'; return; }
    if (ui.modus && !(ui.modus === 'check' && srv.ich.status === 'arbeitet')) { ui.modus = null; uiSpeichern(); }

    var sig = JSON.stringify([
      srv.ich.status, srv.ich.fall, srv.statistik,
      d ? [d.id, d.phase, d.art, d.mitglieder, d.punkte, d.gesamtPlatz, d.gesamtVon, d.gesamtPlatz2, d.gesamtVon2, d.zielPlatz, d.pruef, d.venn, d.phaseSeit > 60000] : null,
      srv.ich.quiz && srv.ich.quiz.fertig, srv.ich.codeFalsch, srv.ich.ab2, srv.ab2
    ]);
    if (!erzwingen && sig === signatur) return;
    // Während einer offenen Quizfrage nicht neu zeichnen (sonst springt die Frage)
    if (!erzwingen && quiz.offen && d && d.phase === 'check') return;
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
    if (d.phase === 'erklaeren') return erklaerenZeigen(d);
    if (d.phase === 'venn') return vennZeigen(d);
    if (d.phase === 'quiz') return aufgabenZeigen(d);
    if (d.phase === 'check') return handelnZeigen(d);
    return zielZeigen(d);
  }

  /* ---------- Siegerehrung: Die Zeit ist um ---------- */
  function beendetZeigen(d) {
    zeigen(
      (d ? '<div class="duettkopf" style="background:' + d.farbe + '"><span class="mini">' + d.emoji + '</span><span>Team ' + esc(d.tier) + '</span></div>' : '') +
      '<div class="ziel"><div class="flagge">🏆</div><h2>Die Zeit ist um!</h2>' +
      '<p>Die Team-Rallye ist beendet. Ab jetzt gibt es keine Punkte mehr.</p>' +
      '<p><b>Schauen Sie zum Beamer: Gleich ist die Siegerehrung.</b></p>' +
      '<p class="klein">Danke fürs Mitmachen!</p></div>', 'beendet');
  }

  /* ---------- Anmeldung ---------- */
  function zeigeAnmeldung(fehler, vorname) {
    var kl = PROBE ? '<p class="hinweis">Probe-Modus: eigener Raum „Probe“ (zählt nicht für die Klassen).</p>' :
      '<label>Ihre Klasse</label><div class="klassen">' + KLASSEN.map(function (k) {
        return '<label><input type="radio" name="klasse" value="' + esc(k.kuerzel) + '"' + (klasse === k.kuerzel ? ' checked' : '') + '>' + esc(k.name) + '</label>';
      }).join('') + '</div>';
    zeigen(
      '<h2>Anmelden</h2>' +
      (AB === 2 ? '<p>' + T.ab2.anmelden + '</p>' :
        '<p>Heute ist <b>Team-Rallye</b>: Ihr Handy bildet gleich ein <b>2er-Team</b> mit Ihnen. Ihr Team tritt gegen alle anderen Teams der Klasse an. Dafür braucht das Handy Ihren Namen.</p>') +
      '<label for="vor">Vorname</label><input type="text" id="vor" autocomplete="given-name" maxlength="20" value="' + esc(vorname || '') + '">' +
      '<label for="nach">Nachname (der erste Buchstabe reicht)</label><input type="text" id="nach" autocomplete="family-name" maxlength="20">' +
      kl +
      (fehler ? '<p class="fehler">' + esc(fehler) + '</p>' : '') +
      '<button class="knopf knopf-gross" id="los">Los geht’s</button>' +
      '<p class="datenschutz">Gespeichert werden nur Vorname, ggf. erster Buchstabe des Nachnamens, Klasse und Ihr Fortschritt. Alles wird am selben Tag automatisch gelöscht.</p>'
    );
    el('los').onclick = function () {
      var n = normalisiereName(el('vor').value, el('nach').value);
      var gewaehlt = PROBE ? 'probe' : (document.querySelector('input[name=klasse]:checked') || {}).value;
      if (!n) { zeigeAnmeldung('Bitte geben Sie Ihren Vornamen ein (nur Buchstaben) – gern mit dem ersten Buchstaben Ihres Nachnamens.'); return; }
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
      '<div class="notiz">☝️ Drücken Sie erst auf <b>„Ich bin fertig“</b>, wenn Sie die Aufgaben (<b>' + (f === 'A' ? 'A1 und A2' : 'B1 und B2') + '</b>) vollständig auf dem Papier bearbeitet haben.</div>' +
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
      '<p class="klein">Sie bekommen auf jeden Fall einen Team-Partner – auch wenn es etwas dauert. Bleiben Sie am Ende als Letzte/r übrig, kommen Sie als Dritte/r in ein Team.</p>' +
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
  // Punkte-Zeile: „🏁 Etappenziel 90 · 🔤 Wortgitter 87 …“
  function punkteZeilen(d) {
    var P = d.punkte || {};
    var teile = d.phase === 'ziel2' || d.phase === 'venn' ? ['venn', 'sprint'] : ['ziel', 'gitter'];
    return teile.filter(function (k) { return P[k] > 0; }).map(function (k) {
      return T.punkteTeile[k].kurz + ' ' + esc(T.punkteTeile[k].name) + ': <b>' + P[k] + '</b> Punkte';
    }).join('<br>');
  }

  function treffenZeigen(d) {
    var a = andere(d);
    var weg = a.some(function (m) { return !m.aktiv; });
    var ich = d.mitglieder.filter(function (m) { return m.ich; })[0] || {};
    // Eingetippten Code bei einer Aktualisierung nicht verlieren
    var altFeld = el('code');
    var altWert = altFeld ? altFeld.value : '';
    var hatteFokus = altFeld && document.activeElement === altFeld;
    var fehlen = a.filter(function (m) { return !m.codeOk; }).map(function (m) { return esc(m.name); });
    var gesucht = d.codeGesucht || null;   // wer meinen Code noch eintippen muss (ältere Server: unbekannt)
    var zeigeCode = !gesucht || gesucht.length > 0;
    var eingabe = ich.codeOk
      ? '<div class="rueck gut">✔ Richtig!' + (gesucht && gesucht.length ? ' Jetzt tippt <b>' + gesucht.map(esc).join(' und ') + '</b> Ihren Code ein – zeigen Sie ihn.' : (fehlen.length ? ' Warten auf <b>' + fehlen.join(' und ') + '</b> …' : '')) + '</div>'
      : '<label for="code">Tippen Sie den Code vom Handy von <b>' + esc(d.codeVon) + '</b> ein:</label>' +
        '<div class="codezeile"><input type="text" id="code" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off"><button class="knopf" id="codeOk">Prüfen</button></div>' +
        (srv.ich.codeLetzter === 'falsch' ? '<div class="rueck schlecht">✘ Der Code stimmt nicht. Schauen Sie genau auf das Handy von ' + esc(d.codeVon) + '.</div>' : '');
    zeigen(
      '<div class="duettkarte puls" style="background:' + d.farbe + '">' +
      '<div class="tier">' + d.emoji + '</div><div class="tiername">Team ' + esc(d.tier) + '</div>' +
      a.map(function (m) { return '<div class="partner">' + esc(m.name) + '</div><div class="partnerfall">' + esc(T.faelle[m.fall].kurz) + '</div>'; }).join('') +
      '</div>' +
      '<p><b>Stehen Sie auf und setzen Sie sich zu Ihrem Team.</b> Ab jetzt treten Sie ' + (d.mitglieder.length > 2 ? 'zu dritt' : 'zu zweit') + ' gegen alle anderen Teams der Klasse an.</p>' +
      (d.nachzuegler ? '<div class="hinweis"><b>Neu in Ihrem Team: ' + esc(d.nachzuegler) + '</b> – als Letzte/r fertig geworden. Setzen Sie sich zusammen und erklären Sie ' + esc(d.nachzuegler) + ' gleich beide Fälle. Was Sie schon gelöst haben, bleibt gespeichert.</div>' : '') +
      (d.binNachzuegler ? '<div class="hinweis">Sie sind als Letzte/r fertig geworden und kommen <b>als Dritte/r</b> in dieses Team. Ihr Team erklärt Ihnen gleich die Fälle.</div>' : '') +
      (d.art === 'gleich' && !d.nachzuegler && !d.binNachzuegler ? '<p class="hinweis">Sie haben beide denselben Fall – es war niemand mit dem anderen Fall frei. Kein Problem!</p>' : '') +
      (zeigeCode ? '<div class="codebox"><span>Ihr Team-Code</span><b>' + esc(d.meinCode) + '</b><small>Zeigen Sie diesen Code Ihrem Team.</small></div>' : '') +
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

  /* ---------- Etappe 1: Fälle erklären (ohne Abhaken – danach lösen alle A1 und B1 selbst am Handy) ---------- */
  function erklaerenZeigen(d) {
    var ich = srv.ich;
    var a = andere(d);
    var meins = d.mitglieder.filter(function (m) { return m.ich; })[0] || {};
    var html = duettKopf(d);
    if (d.art === 'solo') {
      var fa = anderer(ich.fall);
      html += '<h2>Etappe 1: Den anderen Fall lesen</h2><p class="hinweis">Es war niemand mehr frei – Sie arbeiten allein weiter.</p>' +
        '<p>Lesen Sie <b>' + esc(T.faelle[fa].kurz) + '</b> auf Seite 2 (' + esc(T.faelle[fa].ort) + '). Danach tragen Sie <b>A1 und B1</b> am Handy ein – für beide Fälle.</p>' +
        '<div class="karte">' + fmt(T.faelle[fa].zusammenfassung) + '</div>';
    } else if (d.art !== 'ab') {
      var f = ich.fall;
      html += '<h2>Etappe 1: Lösungen vergleichen</h2><p>Sie haben beide <b>' + esc(T.faelle[f].kurz) + '</b>. Vergleichen Sie Ihre Lösungen auf Seite 2.</p>' +
        '<h3>Dann zusammen lesen: ' + esc(T.faelle[anderer(f)].kurz) + '</h3><div class="karte">' + fmt(T.faelle[anderer(f)].zusammenfassung) + '</div>' +
        '<p>Lesen Sie diesen Fall auf Seite 2 (' + esc(T.faelle[anderer(f)].ort) + '). Besprechen Sie: Was ist normal, was ist ein Alarmzeichen?</p>' +
        '<p class="hinweis">Danach tragen Sie beide <b>A1 und B1</b> am Handy ein – für beide Fälle.</p>';
    } else {
      var F = T.faelle[ich.fall];
      html += '<h2>Etappe 1: Erklären Sie sich gegenseitig Ihre Fälle</h2>' +
        '<p><b>Erst erklärt Fall A (Mia), dann Fall B (Nachtdienst).</b> Nutzen Sie Ihre Lösungen auf Seite 2. Wer zuhört, fragt nach, bis alles klar ist.</p>' +
        '<div class="karte"><b>Sie erklären ' + esc(F.kurz) + ':</b><ul class="leitfragen">' + F.leitfragen.map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ul></div>' +
        '<p class="hinweis"><b>Gut zuhören!</b> Gleich tragen Sie <b>beide</b> A1 und B1 am Handy ein – auch den Fall Ihres Team-Partners. Erst wenn bei Ihnen ' + (d.mitglieder.length > 2 ? 'allen' : 'beiden') + ' alles richtig ist, geht es weiter.</p>';
    }
    html += partnerNotieren(d);
    if (meins.erklaert) {
      var offen = a.filter(function (m) { return !m.erklaert; });
      html += '<div class="rueck gut">✔ Fertig getippt.' + (offen.length ? ' Warten auf: ' + offen.map(function (m) { return esc(m.name); }).join(', ') + ' …' : '') + '</div>' +
        (d.nachzuegler && offen.length ? '<p class="hinweis">Erklären Sie <b>' + esc(d.nachzuegler) + '</b> beide Fälle – erst dann geht es weiter.</p>' : '');
    } else {
      html += '<button class="knopf knopf-gross" id="weiter">' + (d.art === 'solo' ? 'Gelesen – weiter zu Etappe 2' : 'Wir haben beide erklärt ✔') + '</button>' +
        (a.length ? '<p class="klein">' + a.map(function (m) { return esc(m.name) + ': ' + (m.erklaert ? '✔ fertig' : 'noch nicht getippt'); }).join(' · ') + '</p>' : '');
    }
    zeigen(html, 'erklaeren-' + d.id);
    if (el('weiter')) el('weiter').onclick = function () { aktion({ aktion: 'weiter', von: 'erklaeren' }); };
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
    else if (v && v.versuche) rueck = '<div class="rueck schlecht">✘ ' + v.fehler + (v.fehler === 1 ? ' Nummer steht' : ' Nummern stehen') + ' noch im falschen Feld. Besprechen Sie es mit Ihrem Team und prüfen Sie noch einmal. <span class="klein">(Versuch ' + v.versuche + ', −' + T.fehlerPunkte + ' Punkte)</span></div>';
    zeigen(
      duettKopf(d) +
      '<h2>AB 2: Venn-Diagramm</h2>' +
      (a.length ? '' : '<p class="hinweis">Sie arbeiten allein. Den Fall von Mia und den Fall von Frau Kern finden Sie auf AB 1, Seite 2, und kurz auf AB 2.</p>') +
      (d.nachzuegler ? '<div class="hinweis"><b>Neu in Ihrem Team: ' + esc(d.nachzuegler) + '</b> Setzen Sie sich zusammen und erklären Sie das Venn-Diagramm. Ihr Ergebnis bleibt gespeichert.</div>' : '') +
      (d.binNachzuegler ? '<div class="hinweis">Sie kommen <b>als Dritte/r</b> in dieses Team. Setzen Sie sich dazu – Ihr Team erklärt Ihnen das Venn-Diagramm.</div>' : '') +
      '<p>Füllen Sie zuerst das <b>Venn-Diagramm auf AB 2</b> aus. Tragen Sie es dann hier ein: <b>Nummer antippen → Feld antippen</b>. Jede Person trägt auf dem <b>eigenen Handy</b> ein.</p>' +
      '<p class="klein">' + fmt(V.tipp) + '</p>' +
      '<p class="klein">Punkte: bis zu 100 – jeder Fehlversuch beim Prüfen kostet ' + T.fehlerPunkte + ' Punkte. Ihr Team ist fertig, wenn bei allen im Team alles richtig ist.</p>' +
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

  /* ---------- Etappe 2, Teil 1: A1 und B1 am Handy (jede Person, beide Fälle) ---------- */
  var A1CODE = { 'D': 'D', 'M': 'M', 'S': 'S', 'Sch': 'C', '–': '-' };
  var aufgUi = { gesehen: 0, sperreBis: 0 };
  // Lösung (für ohne Netz) – gleicher Aufbau wie A1B1_LOESUNG im Worker
  function aufgLoesung() {
    return T.a1.map(function (r) { return A1CODE[r.dms]; }).join('') + T.a1.map(function (r) { return r.alarm ? 'a' : 'n'; }).join('') +
      T.b1.kern.concat(T.b1.weber).map(function (r) { return r.alarm ? 'a' : 'n'; }).join('');
  }
  function aufgStand(d) { return sitzLesen('aufg-' + d.id, { b: {}, a: {} }); }
  function aufgText(st) {
    var t = '', i;
    // A1 ohne Buchstabe, aber „normal“ angetippt → zählt als „–“ (kein DMS); bei „Alarm“ braucht es einen Buchstaben
    for (i = 0; i < T.a1.length; i++) t += st.b[i] ? A1CODE[st.b[i]] : (st.a[i] === 'n' ? A1CODE['–'] : '?');
    for (i = 0; i < T.a1.length + T.b1.kern.length + T.b1.weber.length; i++) t += st.a[i] || '?';
    return t;
  }
  function aufgKnopf(d) {
    var b = el('apruefen');
    if (!b) return;
    var offen = (aufgText(aufgStand(d)).match(/\?/g) || []).length;
    var warten = Math.ceil((aufgUi.sperreBis - Date.now()) / 1000);
    b.disabled = offen > 0 || warten > 0;
    b.textContent = offen ? 'Prüfen (noch ' + offen + ' offen)' : (warten > 0 ? 'Prüfen (in ' + warten + ' s)' : 'Prüfen');
  }
  // Ab dem 2. Fehlversuch: Wo liegen die Fehler? Vergleicht die zuletzt geprüfte Eingabe mit der Lösung.
  // Liefert { zeilen: {Zeilennummer: {b: Buchstabe falsch, a: normal/Alarm falsch}}, liste: [Text je Fehler] } – ohne die Lösung zu verraten.
  var AUFG_HINWEIS_AB = 2;
  function aufgFehlerOrte(d) {
    var pr = d.pruef || null;
    if (!pr || pr.fertig || !pr.fehler || pr.versuche < AUFG_HINWEIS_AB) return null;
    var text = sitzLesen('aufg-gesendet-' + d.id, '') || aufgText(aufgStand(d));
    var loes = aufgLoesung(), n1 = T.a1.length, nk = T.b1.kern.length;
    var zeilen = {}, liste = [];
    for (var i = 0; i < loes.length; i++) {
      if (text.charAt(i) === loes.charAt(i)) continue;
      var zeile = i < n1 ? i : i - n1;   // A1: Buchstabe 0–9, normal/Alarm 10–19; B1 ab 20
      if (!zeilen[zeile]) zeilen[zeile] = {};
      zeilen[zeile][i < n1 ? 'b' : 'a'] = true;
      var ort;
      if (zeile < n1) ort = 'A1 Nr. ' + (zeile + 1) + ': ' + (i < n1 ? 'Was ist betroffen? (D, M, S, Sch oder –)' : 'normal oder Alarm?');
      else if (zeile < n1 + nk) ort = 'B1 Frau Kern, ' + T.b1.kern[zeile - n1].zeit + ' Uhr: normal oder Alarm?';
      else ort = 'B1 Herr Weber, ' + T.b1.weber[zeile - n1 - nk].zeit + ' Uhr: normal oder Alarm?';
      liste.push(ort);
    }
    return liste.length ? { zeilen: zeilen, liste: liste } : null;
  }
  // „–“ gestrichelt markieren, wenn es automatisch zählt (kein Buchstabe gewählt, aber „normal“)
  function aufgAutoMarken(st) {
    for (var i = 0; i < T.a1.length; i++) {
      var x = $inhalt.querySelector('.abtn[data-b="' + i + '"][data-w="–"]');
      if (x) x.classList.toggle('auto', !st.b[i] && st.a[i] === 'n');
    }
  }
  function aufgabenZeigen(d) {
    var pr = d.pruef || null;
    var a = andere(d);
    if (pr && pr.fertig) {
      zeigen(duettKopf(d) + '<h2>Etappe 2: Ziel-Quiz</h2><div class="rueck gut">✔ A1 und B1 sind bei Ihnen richtig!</div>' +
        (a.length ? '<p>Warten auf: ' + a.filter(function (m) { return !m.pruefFertig; }).map(function (m) { return '<b>' + esc(m.name) + '</b>'; }).join(', ') + ' – helfen Sie Ihrem Team: Besprechen Sie die Fälle, ohne die Lösung vorzusagen.</p>' : '') +
        '<p class="klein">Dann folgt der Handeln-Check (5 kurze Fragen).</p>', 'aufg-warten-' + d.id);
      return;
    }
    if (pr && pr.fehler && pr.versuche !== aufgUi.gesehen) {
      aufgUi.gesehen = pr.versuche; aufgUi.sperreBis = Date.now() + 5000;
      setTimeout(function () { aufgKnopf(d); }, 5100);
    }
    var st = aufgStand(d);
    var orte = aufgFehlerOrte(d);
    var fz = function (k) { return (orte && orte.zeilen[k]) || {}; };
    var na = function (k) {
      return '<button class="abtn ok' + (st.a[k] === 'n' ? ' an' : '') + '" data-a="' + k + '" data-w="n">✅ normal</button>' +
        '<button class="abtn alarm' + (st.a[k] === 'a' ? ' an' : '') + '" data-a="' + k + '" data-w="a">⚠️ Alarm</button>';
    };
    var zeileKlasse = function (k) { return 'azeile' + (fz(k).a || fz(k).b ? ' falsch' : ''); };
    var wahlKlasse = function (falsch) { return 'awahl' + (falsch ? ' falsch' : ''); };
    var a1 = T.a1.map(function (r, i) {
      return '<div class="' + zeileKlasse(i) + '" data-zeile="' + i + '"><div class="atext"><span class="anr">' + (i + 1) + '</span> ' + r.wer + ' ' + fmt(r.text) + '</div>' +
        '<div class="' + wahlKlasse(fz(i).b) + '">' + T.a1Buchstaben.map(function (b) { return '<button class="abtn buch' + (st.b[i] === b ? ' an' : '') + '" data-b="' + i + '" data-w="' + esc(b) + '">' + esc(b) + '</button>'; }).join('') + '</div>' +
        '<div class="' + wahlKlasse(fz(i).a) + '">' + na(i) + '</div></div>';
    }).join('');
    var n1 = T.a1.length;
    var b1 = function (liste, start) {
      return liste.map(function (r, i) {
        var k = start + i;
        return '<div class="' + zeileKlasse(k) + '" data-zeile="' + k + '"><div class="atext"><b>' + esc(r.zeit) + '</b> ' + fmt(r.befund.replace(/\*\*/g, '')) + ' <i>' + fmt(r.sagt.replace(/\*\*/g, '')) + '</i></div><div class="' + wahlKlasse(fz(k).a) + '">' + na(k) + '</div></div>';
      }).join('');
    };
    var rueck = '';
    if (pr && pr.versuche) rueck = '<div class="rueck schlecht">✘ ' + pr.fehler + (pr.fehler === 1 ? ' Angabe stimmt' : ' Angaben stimmen') + ' noch nicht. Besprechen Sie es im Team und prüfen Sie noch einmal. <span class="klein">(Versuch ' + pr.versuche + ', jeder Fehlversuch −' + T.fehlerPunkte + ' Punkte)</span>' +
      (orte ? '<div class="fehlerorte"><b>💡 ' + (orte.liste.length === 1 ? 'Hier liegt noch der Fehler:' : 'Hier liegen noch Fehler:') + '</b><ul>' + orte.liste.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '<span class="klein">Die Zeilen sind rot markiert. Tipp: DMS-Karte auf Seite 1 und Seitenvergleich!</span></div>'
        : (pr.versuche < AUFG_HINWEIS_AB ? '<div class="klein">Stimmt es beim nächsten Prüfen noch nicht, zeigt das Handy, wo die Fehler liegen.</div>' : '')) + '</div>';
    var obenHinweis = orte ? '<div class="rueck schlecht">💡 <b>Rot markiert</b> = hier stimmt noch etwas nicht (' + orte.liste.length + '). Die Liste steht unten beim Knopf „Prüfen“.</div>' : '';
    zeigen(duettKopf(d) +
      '<h2>Etappe 2: Ziel-Quiz – A1 und B1</h2>' +
      '<p>Tragen Sie <b>A1 und B1 für beide Fälle</b> ein – jede Person auf dem eigenen Handy. Den eigenen Fall haben Sie auf dem AB gelöst, den anderen hat Ihr Team-Partner erklärt.</p>' +
      '<p class="klein">Das Handy sagt zuerst nur, <b>wie viele</b> Angaben falsch sind – ab dem 2. Fehlversuch auch, <b>wo</b>. Weiter geht es, wenn bei Ihnen ' + (d.mitglieder.length > 2 ? 'allen' : 'beiden') + ' alles richtig ist.</p>' + obenHinweis +
      '<h3>A1 · Mia: Was ist betroffen? Normal oder Alarm?</h3><p class="klein">D, M, S, Sch (Schmerz, Druck) oder – (kein DMS). Tippen Sie nur „normal“ an, zählt das automatisch als –.</p>' + a1 +
      '<h3>B1 · Frau Kern</h3>' + b1(T.b1.kern, n1) +
      '<h3>B1 · Herr Weber</h3>' + b1(T.b1.weber, n1 + T.b1.kern.length) +
      '<button class="knopf knopf-gross" id="apruefen">Prüfen</button><div id="arueck">' + rueck + '</div>' +
      (a.length ? '<p class="klein">' + a.map(function (m) { return esc(m.name) + ': ' + (m.pruefFertig ? '✔ alles richtig' : 'trägt noch ein'); }).join(' · ') + '</p>' : ''),
      'aufg-' + d.id);
    aufgKnopf(d);
    aufgAutoMarken(st);
    Array.prototype.forEach.call($inhalt.querySelectorAll('.abtn'), function (b) {
      b.onclick = function () {
        var s2 = aufgStand(d);
        var w = b.getAttribute('data-w');
        if (b.hasAttribute('data-b')) s2.b[b.getAttribute('data-b')] = w; else s2.a[b.getAttribute('data-a')] = w;
        sitzSchreiben('aufg-' + d.id, s2);
        Array.prototype.forEach.call(b.parentNode.querySelectorAll('.abtn'), function (x) { x.classList.toggle('an', x === b); });
        aufgAutoMarken(s2);
        aufgKnopf(d);
      };
    });
    el('apruefen').onclick = function () {
      var text = aufgText(aufgStand(d));
      if (text.indexOf('?') >= 0 || Date.now() < aufgUi.sperreBis) return;
      sitzSchreiben('aufg-gesendet-' + d.id, text);   // für die Fehler-Hinweise ab dem 2. Fehlversuch
      aktion({ aktion: 'aufgaben', platz: text });
    };
  }

  /* ---------- Etappe 2, Teil 2: Handeln-Check (Inhalt von A2/B2) ---------- */
  var quiz = { offen: false };
  function handelnFragen(d) {
    return mischenMit(T.handeln.slice(), zufallVon(streu((name || 'x') + d.id)));
  }
  function handelnZeigen(d) {
    var fragen = handelnFragen(d);
    var antworten = (srv.ich.quiz && srv.ich.quiz.antworten) || {};
    var lokal = sitzLesen('quiz', {});
    var offen = fragen.filter(function (q) { return !(q.id in antworten) && !(q.id in lokal); });
    if (!offen.length) {
      quiz.offen = false;
      var a = andere(d);
      zeigen(duettKopf(d) + '<div class="ziel"><div class="flagge">⏳</div><h2>Sie sind fertig!</h2></div>' +
        '<p>Gleich erreicht Ihr Team das Etappenziel. Warten auf:</p><div class="karte">' +
        a.map(function (m) { return (m.quizFertig ? '✔ ' : '… ') + esc(m.name) + (m.aktiv ? '' : ' <span class="klein">(Handy gerade aus)</span>'); }).join('<br>') + '</div>', 'check-warten-' + d.id);
      return;
    }
    var q = offen[0];
    var nr = fragen.indexOf(q);
    var reihenfolge = mischen(q.antworten.map(function (x, i) { return i; }));
    quiz.offen = true;
    zeigen(
      duettKopf(d) +
      '<h2>Etappe 2: Handeln-Check 🏁</h2>' +
      '<p class="klein">A1 und B1 sind geschafft. Jetzt: Was tun Sie? Jede Person beantwortet 5 Fragen. Jede falsche Antwort kostet ' + T.fehlerPunkte + ' Punkte.</p>' +
      '<div class="punkte-zeile"><span>Frage ' + (nr + 1) + ' von ' + fragen.length + '</span></div>' +
      '<div class="balken"><span style="width:' + Math.round(100 * nr / fragen.length) + '%"></span></div>' +
      '<p class="frage">' + fmt(q.frage) + '</p>' +
      reihenfolge.map(function (i) { return '<button class="antwort" data-i="' + i + '">' + fmt(q.antworten[i]) + '</button>'; }).join('') +
      '<div id="rueck"></div>', 'check-' + q.id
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
          '<div class="rueck schlecht">✘ −' + T.fehlerPunkte + ' Punkte. ' + fmt(q.erklaerung) + '</div><button class="knopf" id="weiter" disabled>Weiter</button>';
        var senden2 = function () { quiz.offen = false; aktion({ aktion: 'antwort', frage: q.id, richtig: richtig, gesamt: fragen.length }); };
        if (richtig) setTimeout(senden2, 900);
        else setTimeout(function () { var w = el('weiter'); if (w) { w.disabled = false; w.onclick = senden2; } }, 3000);
      };
    });
  }

  /* ---------- Etappenziel AB 1 (Ziel-Quiz) bzw. AB 2 (Venn-Diagramm): Punkte, Gesamtwertung, Bonus-Etappe ----------
     AB 1: Bonus Wortgitter · AB 2: Bonus Skalen-Sprint. Jede AB hat ihre eigene Gesamtwertung (AB 2 beginnt bei 0). */
  function zielZeigen(d) {
    var lokal = !!srv.lokal;
    var ab2 = d.phase === 'ziel2';
    var P = d.punkte || { ziel: 0, venn: 0, gitter: 0, sprint: 0, ab1: 0, ab2: 0 };
    var fehlerText;
    if (ab2) fehlerText = d.vennFehler ? d.vennFehler + ' Fehlversuch' + (d.vennFehler === 1 ? '' : 'e') + ' beim Prüfen (je −' + T.fehlerPunkte + ')' : 'Ohne Fehlversuch – stark!';
    else {
      var zf = d.zielFehler || { pruefen: 0, fragen: 0 };
      fehlerText = zf.pruefen + zf.fragen ? [zf.pruefen ? zf.pruefen + ' Fehlversuch' + (zf.pruefen === 1 ? '' : 'e') + ' bei A1/B1' : '', zf.fragen ? zf.fragen + ' falsche Antwort' + (zf.fragen === 1 ? '' : 'en') + ' im Handeln-Check' : ''].filter(Boolean).join(' · ') + ' (je −' + T.fehlerPunkte + ')' : 'Ohne Fehler – stark!';
    }
    var platz = ab2 ? d.gesamtPlatz2 : d.gesamtPlatz, von = ab2 ? d.gesamtVon2 : d.gesamtVon, summe = ab2 ? P.ab2 : P.ab1;
    var kopf = '<div class="ziel"><div class="flagge">🏁</div><h2>' + (ab2 ? 'Etappenziel AB 2 erreicht!' : 'Etappenziel erreicht!') + '</h2>' +
      (ab2 ? '<p class="klein">Das Venn-Diagramm ist bei Ihnen allen richtig.</p>' : '') +
      '<div class="platz">+' + (ab2 ? P.venn : P.ziel) + ' Punkte</div><p class="klein">' + fehlerText + '</p>' +
      (lokal || !platz ? '' : '<p><b>Platz ' + platz + ' von ' + von + '</b> in der Gesamtwertung' + (ab2 ? ' AB 2' : '') + ' · ' + summe + ' Punkte</p>') + '</div>' +
      (ab2 ? '' : partnerNotieren(d) + '<p class="klein">Mit <b>AB 2</b> geht es später im selben Team weiter: Scannen Sie dann den QR-Code auf AB 2.</p>');
    var bonus = ab2
      ? '<button class="bonuskarte" id="b2"><b>⚡ ' + esc(T.sprint.titel) + ' · bis zu 100 Punkte</b><span class="stand">Welche Schmerzskala passt? Jede Person spielt allein, der Durchschnitt zählt fürs Team – spielen Sie beide! · ' +
          (P.sprint ? 'bisher ' + P.sprint + ' Punkte' : 'noch nicht gespielt') + '</span></button>'
      : '<button class="bonuskarte" id="b1"><b>🔤 ' + esc(T.wortgitter.titel) + ' · bis zu 100 Punkte</b><span class="stand">Erst ein kurzes Training, dann suchen Sie zusammen alle 16 Wörter – was Ihr Team-Partner findet, sehen Sie auch bei sich. Ohne Zeitlimit – wer schnell ist, bekommt Bonuspunkte · ' +
          (P.gitter ? 'bisher ' + P.gitter + ' Punkte' : 'noch nicht gespielt') + '</span></button>';
    zeigen(
      kopf +
      '<h3>Ihre Punkte' + (ab2 ? ' (AB 2)' : '') + '</h3><div class="karte etappen">' + (punkteZeilen(d) || 'noch keine') + '</div>' +
      '<h3>Bonus-Etappe: mehr Punkte für die Gesamtwertung</h3>' + bonus +
      '<p class="klein">Team ' + esc(d.tier) + ': ' + d.mitglieder.map(function (m) { return esc(m.name); }).join(', ') + '</p>', 'ziel-' + d.id + '-' + d.phase
    );
    if (el('b1')) el('b1').onclick = function () { ui = { modus: 'gitter' }; uiSpeichern(); gitterAktualisieren(true); planen(); };
    if (el('b2')) el('b2').onclick = sprintOeffnen;
  }
  // Skalen-Sprint: Bonus-Etappe von AB 2 – erst, wenn das Venn-Diagramm bei allen im Team richtig ist
  function sprintFrei(d) { return !!d && d.phase === 'ziel2'; }
  function sprintOeffnen() {
    if (!sprintFrei(srv.duett)) return;
    ui = { modus: 'sprint' }; uiSpeichern(); sprint = { laeuft: false, ende: false }; sprintZeigen();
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
  // Richtungen [Zeile, Spalte]. Gebaut wird nur mit 0 (→) und 1 (↓), je die Hälfte der Wörter.
  // Die übrigen 6 dienen nur der Prüfung, dass kein Wort zufällig noch einmal (rückwärts oder schräg) im Gitter steht.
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
      var plan = []; for (var i = 0; i < woerter.length; i++) plan.push(i % 2);
      mischenMit(plan, rnd);
      var feld = []; for (var r = 0; r < n; r++) { feld.push([]); for (var c = 0; c < n; c++) feld[r].push(''); }
      var lagen = {};
      var ok = woerter.every(function (w, wi) {
        // erst die geplante Richtung, dann die andere (→ oder ↓)
        var reihe = [plan[wi], 1 - plan[wi]];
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
      // Wie in der Anleitung versprochen: genau die Hälfte waagerecht (Schritt 1), die Hälfte senkrecht (Schritt n)
      var waagerecht = 0;
      for (var wort in lagen) if (lagen[wort][1] - lagen[wort][0] === 1) waagerecht++;
      if (waagerecht * 2 !== woerter.length) continue;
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
  var gitterUi = { pfad: [], gebaut: false, lokalGefunden: {}, fuerStart: 0 };
  // Wortgitter: Das Team sucht zusammen. Was jemand im Team findet, ist bei allen markiert:
  // eigene Funde blau ('ich'), die der anderen orange ('partner'). Fertig ist das Team, wenn alle Wörter gefunden sind.
  function gitterFunde(d) {
    var m = {};
    (d.gitter.partner || []).forEach(function (w) { m[w] = 'partner'; });
    (d.gitter.meine || []).forEach(function (w) { m[w] = 'ich'; });
    for (var w in gitterUi.lokalGefunden) if (!m[w]) m[w] = 'ich';
    return m;
  }
  // Die 2 Richtungen (→ und ↓). lang = mit Erklärung (Startseite), sonst kurze Erinnerung unter dem Gitter
  function richtungsKasten(lang) {
    var W = T.wortgitter;
    var kompass = '<div class="kompass zwei" aria-hidden="true"><span class="mitte">•</span><span>→</span><span>↓</span><span class="leer"></span></div>';
    if (lang) return '<div class="richtungen">' + kompass + '<div><p>' + fmt(W.richtungen) + '</p></div></div>';
    return '<div class="richtungen kurz">' + kompass + '<p><b>Nur → und ↓:</b> Die Wörter stehen von links nach rechts oder von oben nach unten.</p></div>';
  }
  // Wer hat wie viele Wörter gefunden? („Sie: 9 · Ben M.: 7“)
  function gitterStandText(d, nurAndere) {
    var st = (d.gitter.stand || []);
    if (st.length < 2) return '';
    return st.filter(function (x) { return !nurAndere || !x.ich; }).map(function (x) {
      return esc(x.ich ? 'Sie' : x.name) + ': ' + x.anzahl;
    }).join(' · ');
  }
  /* ---------- Wort markieren – drei Wege, alle gelten: ----------
     (1) ersten und letzten Buchstaben antippen, (2) alle Buchstaben nacheinander antippen, (3) über das Wort wischen. */
  function linie(a, b, n) {   // Zellen auf gerader Linie von a nach b (waagerecht, senkrecht oder schräg), sonst null
    var ra = Math.floor(a / n), ca = a % n, rb = Math.floor(b / n), cb = b % n;
    var dr = rb - ra, dc = cb - ca;
    if (!(dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc))) return null;
    var k, schritte = Math.max(Math.abs(dr), Math.abs(dc)), sr = dr > 0 ? 1 : (dr < 0 ? -1 : 0), sc = dc > 0 ? 1 : (dc < 0 ? -1 : 0), aus = [];
    for (k = 0; k <= schritte; k++) aus.push((ra + sr * k) * n + ca + sc * k);
    return aus;
  }
  function wortZwischen(a, b, lagen) {   // Wort, das genau von a bis b reicht (in beide Richtungen)
    for (var w in lagen) {
      var l = lagen[w];
      if ((l[0] === a && l[l.length - 1] === b) || (l[0] === b && l[l.length - 1] === a)) return w;
    }
    return null;
  }
  // Ein Antippen: pfad = bisher ausgewählte Zellen → { pfad, wort (gefunden) oder falsch (Zelle) }
  function antippen(pfad, z, n, lagen) {
    if (!pfad.length) return { pfad: [z] };
    if (z === pfad[pfad.length - 1]) return { pfad: pfad.slice(0, -1) };   // dieselbe Zelle noch einmal → zurücknehmen
    var w = wortZwischen(pfad[0], z, lagen);
    if (w) return { pfad: [], wort: w };
    var l = linie(pfad[0], z, n);
    if (l && l.length === pfad.length + 1 && l.slice(0, -1).join() === pfad.join()) return { pfad: l };   // nächster Buchstabe
    return { pfad: [], falsch: z };
  }
  // Wischen von start bis ende → { wort } oder { falsch } oder { tippen } (kaum bewegt: wie Antippen)
  function wischen(start, ende, n, lagen) {
    var w = wortZwischen(start, ende, lagen);
    if (w) return { wort: w };
    var l = linie(start, ende, n);
    if (!l || l.length <= 2) return { tippen: true };
    return { falsch: ende };
  }
  // Finger/Maus am Gitter: Antippen (runter und hoch auf derselben Zelle) oder Wischen (über mehrere Zellen)
  function gitterZeiger(box, n, beiTippen, beiWischen) {
    var zug = null;
    var zeigeZug = function (zellen) {
      Array.prototype.forEach.call(box.querySelectorAll('button'), function (b, i) { b.classList.toggle('zieh', zellen.indexOf(i) >= 0); });
    };
    var zelleBei = function (e) {
      var t = document.elementFromPoint(e.clientX, e.clientY);
      var b = t && t.closest ? t.closest('button[data-z]') : null;
      return b && box.contains(b) ? Number(b.getAttribute('data-z')) : null;
    };
    box.addEventListener('pointerdown', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button[data-z]') : null;
      if (!b) return;
      e.preventDefault();
      zug = { start: Number(b.getAttribute('data-z')) };
      zug.ende = zug.start;
      try { box.setPointerCapture(e.pointerId); } catch (x) { /* egal */ }
    });
    box.addEventListener('pointermove', function (e) {
      if (!zug) return;
      var z = zelleBei(e);
      if (z === null || z === zug.ende) return;
      var l = linie(zug.start, z, n);
      if (!l) return;
      zug.ende = z;
      zeigeZug(l);
    });
    box.addEventListener('pointerup', function () {
      if (!zug) return;
      var a = zug.start, b = zug.ende;
      zug = null;
      zeigeZug([]);
      if (a === b) beiTippen(a); else beiWischen(a, b);
    });
    box.addEventListener('pointercancel', function () { zug = null; zeigeZug([]); });
  }
  function wackeln(box, z) {
    var b = box.querySelector('[data-z="' + z + '"]');
    if (b) { b.classList.add('wackeln'); setTimeout(function () { b.classList.remove('wackeln'); }, 350); }
  }

  /* ---------- Training vor dem Wortgitter: 4 Tiere markieren (→ und ↓) ---------- */
  var uebung = { laeuft: false, gefunden: {}, pfad: [], tipp: false, fertigLokal: false, fuerDuett: '' };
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
        '<button class="knopf knopf-gross" id="training">Training starten (' + W.uebung.woerter.length + ' Tiere)</button>' + standHtml;
    } else {
      html = '<div class="ziel"><div class="flagge">🎉</div><h2>Training geschafft!</h2>' +
        '<p>Sie wissen jetzt, wie man ein Wort markiert. Das Spiel startet automatisch, sobald jede Person in Ihrem Team das Training geschafft hat.</p></div>' +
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
    uebung.laeuft = true; uebung.gefunden = {}; uebung.pfad = []; uebung.tipp = false;
    if (meinGitterStand(d).uebung !== 'offen') aktion({ aktion: 'gitterUebung', stufe: 'offen' });
    var zellen = '';
    for (var i = 0; i < ug.n * ug.n; i++) zellen += '<button data-z="' + i + '">' + U.gitter[Math.floor(i / ug.n)].charAt(i % ug.n) + '</button>';
    zeigen(
      duettKopf(d) + '<h2>🐾 Training: ' + U.woerter.length + ' Tiere</h2>' +
      '<div class="ukasten" id="ukasten"></div>' +
      '<div class="gitter gross" id="ugitter" style="grid-template-columns:repeat(' + ug.n + ',1fr)">' + zellen + '</div>' +
      '<div class="punkte-zeile"><span id="ustand"></span><button class="link-knopf" id="tipp">💡 Tipp</button></div>' +
      '<div class="wortliste" id="uliste"></div>' +
      '<p class="klein"><b>So markieren Sie ein Tier:</b> über das Wort wischen – oder alle Buchstaben nacheinander antippen – oder nur den ersten und den letzten Buchstaben antippen. Die Reihenfolge der Tiere ist egal.</p>' +
      '<button class="link-knopf" id="zurueck">← zurück</button>',
      'gitter-uebung'
    );
    gitterZeiger(el('ugitter'), ug.n, uebungTippen, uebungWischen);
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
      b.classList.toggle('start', uebung.pfad.indexOf(i) >= 0);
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
    var e = antippen(uebung.pfad, z, ug.n, ug.lagen);
    uebung.pfad = e.pfad;
    uebungErgebnis(e);
  }
  function uebungWischen(a, b) {
    var ug = uebungGitter();
    var e = wischen(a, b, ug.n, ug.lagen);
    if (e.tippen) { uebungTippen(a); return; }
    uebung.pfad = [];
    uebungErgebnis(e);
  }
  function uebungErgebnis(e) {
    if (e.wort && !uebung.gefunden[e.wort]) {
      uebung.gefunden[e.wort] = true; uebung.tipp = false;
      vibrieren(60);
    } else if (e.falsch !== undefined) wackeln(el('ugitter'), e.falsch);
    uebungAktualisieren();
    if (!uebungNaechstes()) {
      // alle Tiere gefunden
      uebung.laeuft = false; uebung.fertigLokal = true;
      vibrieren(120);
      aktion({ aktion: 'gitterUebung', stufe: 'fertig' });
      gitterAktualisieren(true);
    }
  }

  function gitterAktualisieren(erzwingen) {
    var d = srv.duett;
    if (!d || d.phase !== 'ziel') { uebung.laeuft = false; ui = { modus: null }; uiSpeichern(); zeichnen(true); return; }
    var W = T.wortgitter;
    if (uebung.fuerDuett !== d.id) uebung = { laeuft: false, gefunden: {}, pfad: [], tipp: false, fertigLokal: false, fuerDuett: d.id };
    if (uebung.laeuft) return;   // Das Training hat einen eigenen Bildschirm, Abfragen stören dort nicht
    if (!uebungGeschafft(d) || !d.gitter.start) { gitterVorSpiel(d, erzwingen); return; }
    var g = gitterBauen(d.seed);
    // Startzeit des Servers nur als Kennung des Spiels – sie ändert sich nicht, also wird das Gitter nicht neu gebaut
    var start = d.gitter.start || 0;
    if (gitterUi.fuerStart !== start) gitterUi.lokalGefunden = {};
    var funde = gitterFunde(d);
    var alleGefunden = Object.keys(funde).length === W.woerter.length;
    var fertig = !!d.gitter.fertig;

    if (alleGefunden || fertig) {
      gitterUi.gebaut = false;
      gitterUi.fuerStart = start;
      var zustand = fertig ? 'ende' : 'uebertragen';   // das letzte Wort ist noch unterwegs zum Server
      var sig = 'gitter-' + start + '-' + zustand + '-' + d.gitter.punkte + '-' + (d.gesamtPlatz || 0);
      if (!erzwingen && signatur === sig) return;
      signatur = sig;
      var basis = W.woerter.length * W.wortPunkte;
      var mehrere = (d.gitter.stand || []).length > 1;
      var html;
      if (zustand === 'uebertragen') {
        html = '<div class="ziel"><div class="flagge">🏆</div><h2>Alle Wörter gefunden!</h2><p class="klein">Das Ergebnis wird übertragen …</p></div>';
      } else {
        html = '<div class="ziel"><div class="flagge">🏆</div><h2>' + (mehrere ? 'Ihr Team hat alle Wörter gefunden!' : 'Alle Wörter gefunden!') + '</h2>' +
          '<div class="platz">' + (d.gitter.punkte || 0) + ' Punkte</div>' +
          (d.gesamtPlatz ? '<p class="klein">Jetzt Platz ' + d.gesamtPlatz + ' von ' + d.gesamtVon + ' in der Gesamtwertung</p>' : '') + '</div>' +
          '<table class="ergebnis"><tr><td>' + W.woerter.length + ' Wörter × ' + W.wortPunkte + ' Punkte</td><td>' + basis + '</td></tr>' +
          '<tr><td>' + (mehrere ? 'Ihre Zeit als Team' : 'Ihre Zeit') + ': ' + mmss(d.gitter.zeit) + ' Minuten → Zeitbonus</td><td>+ ' + (d.gitter.bonus || 0) + '</td></tr>' +
          '<tr><td><b>Gesamt</b></td><td>' + (d.gitter.punkte || 0) + '</td></tr></table>' +
          (mehrere ? '<p class="klein">' + gitterStandText(d, false) + '</p>' : '');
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
      gitterUi.pfad = [];
      signatur = 'gitter-laeuft';
      var zellenHtml = '';
      for (var r = 0; r < g.n; r++) for (var c = 0; c < g.n; c++) zellenHtml += '<button data-z="' + (r * g.n + c) + '">' + g.feld[r][c] + '</button>';
      zeigen(
        duettKopf(d) +
        '<div class="punkte-zeile"><span id="ganz"></span><span id="gpartner"></span></div>' +
        '<div class="gitter" id="gitter" style="grid-template-columns:repeat(' + g.n + ',1fr)">' + zellenHtml + '</div>' +
        richtungsKasten(false) +
        '<div class="wortliste" id="gliste"></div>' +
        '<p class="klein">Wort markieren: über das Wort wischen, alle Buchstaben antippen oder den ersten und letzten antippen. ' +
        'Ihre Funde werden <span style="background:#BFDCF5">blau</span>, die Ihres Teams <span style="background:#F9D2B8">orange</span> – Sie suchen zusammen. Sprechen Sie sich ab! ' +
        'Kein Zeitlimit – je schneller Ihr Team alle Wörter hat, desto größer der Zeitbonus.</p>' +
        '<button class="link-knopf" id="zurueck">← zurück zum Ziel (Sie können später weitersuchen)</button>',
        'gitter-laeuft'
      );
      el('zurueck').onclick = function () { gitterUi.gebaut = false; ui = { modus: null }; uiSpeichern(); zeichnen(true); };
      gitterZeiger(el('gitter'), g.n, gitterTippen, gitterWischen);
    }
    // Markierungen (eigene blau, vom Team orange, beide an Kreuzungen) und Stand aktualisieren
    var marke = {};
    Object.keys(funde).forEach(function (w) {
      (g.lagen[w] || []).forEach(function (z) { marke[z] = marke[z] && marke[z] !== funde[w] ? 'beide' : funde[w]; });
    });
    Array.prototype.forEach.call(el('gitter').querySelectorAll('button'), function (b, i) {
      b.classList.remove('ich', 'partner', 'beide');
      if (marke[i]) b.classList.add(marke[i]);
      b.classList.toggle('start', gitterUi.pfad.indexOf(i) >= 0);
    });
    el('gliste').innerHTML = W.woerter.map(function (w) { return '<span class="' + (funde[w] ? 'weg' : '') + '">' + w + '</span>'; }).join('');
    el('ganz').textContent = 'Team: ' + Object.keys(funde).length + ' von ' + W.woerter.length;
    el('gpartner').innerHTML = gitterStandText(d, false);
  }
  function gitterTippen(z) {
    var g = gitterBauen(srv.duett.seed);
    var e = antippen(gitterUi.pfad, z, g.n, g.lagen);
    gitterUi.pfad = e.pfad;
    gitterErgebnis(e);
  }
  function gitterWischen(a, b) {
    var g = gitterBauen(srv.duett.seed);
    var e = wischen(a, b, g.n, g.lagen);
    if (e.tippen) { gitterTippen(a); return; }
    gitterUi.pfad = [];
    gitterErgebnis(e);
  }
  function gitterErgebnis(e) {
    var d = srv.duett;
    if (e.wort && !gitterFunde(d)[e.wort]) {
      gitterUi.lokalGefunden[e.wort] = true;
      vibrieren(60);
      aktion({ aktion: 'wort', wort: e.wort });
    } else if (e.falsch !== undefined) wackeln(el('gitter'), e.falsch);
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
    if (!sprint.laeuft) return;   // z. B. Bearbeitung geschlossen (Siegerehrung)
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
    if (!sprint.laeuft) return;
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
      '<p class="klein">' + sprint.richtig + ' von ' + sprint.karten.length + ' Skalen richtig. Ihr bester Wert zählt. Für die Gesamtwertung AB 2: Durchschnitt der besten Werte im Team ÷ 15 (bis zu 100 Rallye-Punkte).</p></div>' +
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
