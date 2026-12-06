/* Brücke: Der „Rückenmark-Check“ liegt in w4/ (eigene Seite mit Wirbelsäulen-Bild), meldet aber mit Namen an
   dieselbe Beamer-Anzeige wie die Übungen hier (Raum „kb1w4“, Übung „kb1rueck“).
   Damit die Lehrerseite Titel, Karten und „Oft falsch“ kennt, wird der Eintrag aus w4/inhalte.js gebaut –
   die Texte stehen also nur an einer Stelle (W4.rueckenmark). Lehrerseite: lehrer-3bfp2-2-kb1w4.html?nur=kb1rueck */
(function () {
  if (!window.W4 || !W4.rueckenmark || !window.INHALTE) return;
  var R = W4.rueckenmark, BUCHST = 'ABCDEF';
  INHALTE.kb1rueck = {
    ab: 'Wirbelsäulenverletzung',
    raum: 'kb1w4',
    titel: R.titel,
    mindestens: 6,   // unter 6 von 8 richtig: ⚠ (durchgeklickt?), keine Medaille
    herzen: R.herzen,  // ↺ auf der Lehrerseite = so oft waren alle Herzen weg
    neuGrund: 'keine Herzen mehr',
    karten: R.karten.map(function (k, i) {
      var antworten = k.typ === 'hoehe'
        ? ['hoch', 'hws', 'bws'].map(function (id) { return { kuerzel: id.toUpperCase(), text: R.hoehen[id] }; })
        : k.optionen.map(function (o, j) { return { kuerzel: BUCHST.charAt(j), text: o }; });
      return {
        nummer: i + 1, text: k.text, antworten: antworten, erklaerung: k.erklaerung,
        richtig: k.typ === 'hoehe' ? String(k.richtig).toUpperCase() : BUCHST.charAt(k.richtig)
      };
    })
  };
})();
