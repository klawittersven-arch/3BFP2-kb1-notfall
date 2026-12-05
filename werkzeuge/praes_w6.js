/* Folien Woche 6 – erklären die AB Schritt für Schritt, bevor sie ausgeteilt werden.
   AB 1 „Zwei Brüche, ein Gips“ (5 Folien) und AB 2 „Kind oder alter Mensch?“ (3 Folien), je eine eigene Datei.
   Farben und Schrift stehen fest an jedem Element (kein Design-Farbschema), damit beim Einfügen in eine
   eigene Präsentation nichts umgefärbt wird; jede Folie hat einen eigenen weißen Hintergrund-Kasten.
   Aufruf (im Hauptverzeichnis): node werkzeuge/praes_w6.js
   → arbeitsblatt/TB2_W6_KB1_AB1_DMS_Gipspflege_Folie.pptx und TB2_W6_KB1_AB2_Bruchvergleich_Folie.pptx */
'use strict';
const path = require('path');
const pptxgen = require('pptxgenjs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const sharp = require('sharp');
const fa = require('react-icons/fa');

const WURZEL = path.resolve(__dirname, '..');
const AUS = { 1: path.join(WURZEL, 'arbeitsblatt', 'TB2_W6_KB1_AB1_DMS_Gipspflege_Folie.pptx'),
  2: path.join(WURZEL, 'arbeitsblatt', 'TB2_W6_KB1_AB2_Bruchvergleich_Folie.pptx') };
const QR = path.join(WURZEL, 'qr', 'qr_w6_duett.png');
const QR2 = path.join(WURZEL, 'qr', 'qr_w6_duett_ab2.png');
const VENN = path.join(__dirname, 'bilder', 'w6_venn_leer.png');
const VENN_BSP = path.join(__dirname, 'bilder', 'w6_venn_beispiel.png');
const BILD_KIND = path.join(__dirname, 'bilder', 'w6_gruenholz.png');
const BILD_ALT = path.join(__dirname, 'bilder', 'w6_radius.png');
const FONT = 'Calibri';
const C = { petrol: '25434B', petrolHell: 'EAF2F4', A: '2E75B6', Ahell: 'DDEBF7', B: 'C55A11', Bhell: 'FBE3D3', text: '1F2D33', grau: '5F6B70', rot: 'C00000', gruen: '1B6E35', gelb: 'FFF2CC', weiss: 'FFFFFF' };

async function icon(name, farbe) {
  const svg = renderToStaticMarkup(React.createElement(fa[name], { color: '#' + farbe, size: 256 }));
  const png = await sharp(Buffer.from(svg)).resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  return 'image/png;base64,' + png.toString('base64');
}

async function bauen(ab) {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_WIDE';
  pres.title = ab === 2 ? 'Kind oder alter Mensch? – Team-Rallye AB 2' : 'Zwei Brüche, ein Gips – Team-Rallye';
  pres.author = 'S. Klawitter';
  const W = 13.333, H = 7.5;

  const t = (slide, text, o) => slide.addText(text, { fontFace: FONT, color: C.text, isTextBox: true, margin: 0, valign: 'top', ...o });
  function neu(titel, unter) {
    const s = pres.addSlide();
    s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: W, h: H, fill: { color: C.weiss }, line: { color: C.weiss }, objectName: 'Hintergrund' });
    t(s, titel, { x: 0.6, y: 0.4, w: 12.1, h: 0.8, fontSize: 36, bold: true, color: C.petrol, valign: 'middle', objectName: 'Titel' });
    if (unter) t(s, unter, { x: 0.6, y: 1.2, w: 12.1, h: 0.5, fontSize: 18, color: C.grau, objectName: 'Untertitel' });
    t(s, 'KB I · Notfallsituationen · Frakturen Teil 2', { x: 0.6, y: 7.0, w: 6, h: 0.3, fontSize: 10, color: C.grau, objectName: 'Fuß' });
    return s;
  }
  const karte = (s, x, y, w, h, fill, rand, name) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fill }, line: { color: rand, width: 2 }, objectName: name });
  const kreisIcon = async (s, x, y, d, farbe, ic, name) => {
    s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: farbe }, line: { color: farbe }, objectName: name + ' Kreis' });
    s.addImage({ data: await icon(ic, C.weiss), x: x + d * 0.22, y: y + d * 0.22, w: d * 0.56, h: d * 0.56, objectName: name + ' Symbol' });
  };

  if (ab === 1) {
  /* 1 Einstieg */
  {
    const s = neu('Zwei Brüche, ein Gips', 'Zwei Fälle – Brüche am Unterarm – jeweils eine frische Gipsschiene');
    for (const [i, f] of [['A', { name: 'Mia, 7 Jahre', bruch: 'Grünholzfraktur', mehr: 'Sturz vom Trampolin · eine Nacht auf der Kinderstation · der Vater ist dabei', farbe: C.A, hell: C.Ahell, ic: 'FaChild' }], ['B', { name: 'Nachtdienst im Heim', bruch: 'distale Radiusfraktur', mehr: 'Frau Kern (72) will niemanden stören · Herr Weber (80) klingelt oft', farbe: C.B, hell: C.Bhell, ic: 'FaUserAlt' }]].entries()) {
      const x = 0.6 + i * 6.2;
      karte(s, x, 2.0, 5.9, 3.1, f[1].hell, f[1].farbe, 'Fall ' + f[0]);
      await kreisIcon(s, x + 0.35, 2.35, 1.1, f[1].farbe, f[1].ic, 'Fall ' + f[0]);
      t(s, 'Fall ' + f[0], { x: x + 1.7, y: 2.35, w: 3.9, h: 0.45, fontSize: 18, bold: true, color: f[1].farbe });
      t(s, f[1].name, { x: x + 1.7, y: 2.8, w: 3.9, h: 0.6, fontSize: 28, bold: true });
      t(s, f[1].bruch, { x: x + 0.35, y: 3.7, w: 5.3, h: 0.5, fontSize: 22, bold: true, color: f[1].farbe });
      t(s, f[1].mehr, { x: x + 0.35, y: 4.25, w: 5.3, h: 0.7, fontSize: 16, color: C.grau });
    }
    karte(s, 0.6, 5.45, 12.1, 1.25, C.gelb, 'BF9000', 'Leitfrage');
    t(s, 'Was ist mit einem frischen Gips normal – und wann schlagen wir Alarm?', { x: 0.9, y: 5.6, w: 11.5, h: 0.95, fontSize: 26, bold: true, italic: true, align: 'center', valign: 'middle' });
    s.addNotes('Einstieg (ca. 3 min): Beide Fälle kurz vorstellen. Leitfrage stellen, Vermutungen sammeln (nicht auflösen). Bezug zu den vorherigen Stunden (Frakturen Teil 1): Reposition und Retention (Ruhigstellung) sind bekannt – hier geht es um die Zeit danach: Der Arm schwillt im Gips an, der Gips gibt nicht nach. Die Infobox auf Seite 1 fasst das zusammen (auch Kompartmentsyndrom in einem Satz).');
  }

  /* 2 So läuft die Team-Rallye */
  {
    const s = neu('So läuft die Team-Rallye', 'Start allein – dann als 2er-Team gegen alle anderen Teams der Klasse');
    const schritte = [
      ['FaQrcode', 'QR-Code scannen', 'Anmelden. Ihr Handy sagt Ihnen: Fall A oder Fall B.'],
      ['FaPencilAlt', 'Start: allein', 'Infobox und DMS-Karte lesen, dann nur Ihren Fall auf Seite 2.'],
      ['FaUserFriends', 'Ihr 2er-Team', 'Ihr Fall ist auf dem Papier fertig? Dann „Ich bin fertig“ → Team. Zusammensetzen, Team-Code tauschen.'],
      ['FaFlagCheckered', 'Zwei Etappen', 'Fälle erklären · Ziel-Quiz am Handy. Dann Bonus Wortgitter. Alles bringt Punkte für die Gesamtwertung.']
    ];
    for (let i = 0; i < 4; i++) {
      const x = 0.6 + i * 2.55, y = 2.0;
      karte(s, x, y, 2.35, 3.6, C.petrolHell, 'C5D8DC', 'Schritt ' + (i + 1));
      await kreisIcon(s, x + 0.65, y + 0.3, 1.05, C.petrol, schritte[i][0], 'Schritt ' + (i + 1));
      t(s, (i + 1) + '  ' + schritte[i][1], { x: x + 0.15, y: y + 1.55, w: 2.05, h: 0.75, fontSize: 18, bold: true, align: 'center', valign: 'middle' });
      t(s, schritte[i][2], { x: x + 0.15, y: y + 2.3, w: 2.05, h: 1.2, fontSize: 14, color: C.grau, align: 'center' });
    }
    s.addImage({ path: QR, x: 10.95, y: 2.0, w: 1.75, h: 1.75, objectName: 'QR-Code' });
    t(s, 'Scannen Sie jetzt!', { x: 10.75, y: 3.85, w: 2.15, h: 0.4, fontSize: 15, bold: true, align: 'center', color: C.petrol });
    karte(s, 0.6, 5.9, 12.1, 0.85, 'F2F2F2', 'BFBFBF', 'Ohne Handy');
    t(s, 'Kein Handy oder kein Netz?  Vorname A–L → Fall A, sonst Fall B. Wenn Sie fertig sind: Stehen Sie auf und suchen Sie jemanden mit dem anderen Fall.', { x: 0.85, y: 6.0, w: 11.6, h: 0.65, fontSize: 16, valign: 'middle' });
    s.addNotes('Ablauf erklären, dann QR-Code scannen lassen (QR steht auch auf dem AB). Die Lehrkraft muss nichts starten: Das Handy bildet die 2er-Teams selbst, bevorzugt Fall A + Fall B. Wer „fertig“ drückt, bekommt drei kurze Kontrollfragen. Das Handy erinnert: erst drücken, wenn A1 und A2 bzw. B1 und B2 vollständig auf dem Papier bearbeitet sind. Code-Tausch: Jedes Handy zeigt eine dreistellige Zahl; jede Person tippt die Zahl vom Handy des Partners ein – so müssen sich die Teams wirklich zusammensetzen. Alle arbeiten im 2er-Team: Wer früh fertig ist, wartet auf den nächsten Partner (kein Allein-Start). Nur wer ganz am Ende übrig bleibt, kommt als Dritte/r in ein Team – das Team erklärt ihr/ihm die Fälle, seine Ergebnisse bleiben. Beamer (freiwillig): …/w6/beamer.html?klasse=k1 bzw. ?klasse=k2.');
  }

  /* 3 Start: allein */
  {
    const s = neu('Start: allein – Infobox, DMS-Karte, Ihr Fall', 'Seite 1 gilt für alle. Auf Seite 2 bearbeiten Sie nur Ihren Fall.');
    const dms = [['D', 'Durchblutung', 'Farbe, Wärme, Schwellung, Nagelbettprobe'], ['M', 'Motorik', 'alle Finger bewegen'], ['S', 'Sensibilität', 'Berührung spüren? Kribbeln, Taubheit?']];
    dms.forEach(([b, n, wie], i) => {
      const y = 2.0 + i * 1.05;
      karte(s, 0.6, y, 5.6, 0.9, 'FAE2D5', 'F1A983', 'DMS ' + b);
      t(s, b, { x: 0.8, y: y + 0.1, w: 0.7, h: 0.7, fontSize: 34, bold: true, color: 'C55A11', valign: 'middle' });
      t(s, n, { x: 1.5, y: y + 0.08, w: 4.5, h: 0.4, fontSize: 18, bold: true });
      t(s, wie, { x: 1.5, y: y + 0.47, w: 4.5, h: 0.38, fontSize: 15, color: C.grau });
    });
    t(s, 'Alarmzeichen → sofort melden, Gips nicht selbst öffnen, Arm auf Herzhöhe, engmaschig kontrollieren, dokumentieren', { x: 0.6, y: 5.2, w: 5.6, h: 0.9, fontSize: 15, bold: true, color: C.rot });
    t(s, 'Ohne Alarmzeichen: hochlagern, Finger bewegen', { x: 0.6, y: 6.05, w: 5.6, h: 0.45, fontSize: 14, color: C.grau });
    karte(s, 6.6, 2.0, 6.1, 2.25, C.Ahell, C.A, 'Aufgaben A');
    t(s, 'Fall A – Mia', { x: 6.85, y: 2.12, w: 5.6, h: 0.45, fontSize: 20, bold: true, color: C.A });
    t(s, [
      { text: 'A1 Was steckt dahinter? ', options: { bold: true } }, { text: '10 Sätze und Beobachtungen: D, M, S oder Schmerz – normal oder Alarm? Nicht alles ist ein Alarm!', options: { breakLine: true } },
      { text: 'A2 Beurteilen und handeln: ', options: { bold: true } }, { text: '„Kinder übertreiben doch immer.“ – beurteilen, drei Maßnahmen.' }
    ], { x: 6.85, y: 2.6, w: 5.6, h: 1.55, fontSize: 15, paraSpaceAfter: 4 });
    karte(s, 6.6, 4.45, 6.1, 2.05, C.Bhell, C.B, 'Aufgaben B');
    t(s, 'Fall B – Nachtdienst', { x: 6.85, y: 4.57, w: 5.6, h: 0.45, fontSize: 20, bold: true, color: C.B });
    t(s, [
      { text: 'B1 Den DMS-Verlauf lesen: ', options: { bold: true } }, { text: 'zwei Bewohner, mehrere Uhrzeiten – wann ist es Alarm?', options: { breakLine: true } },
      { text: 'B2 Entscheiden und handeln: ', options: { bold: true } }, { text: 'Ab wann und bei wem? Drei Maßnahmen.' }
    ], { x: 6.85, y: 5.05, w: 5.6, h: 1.35, fontSize: 15, paraSpaceAfter: 4 });
    s.addNotes('Seite 1 zeigen: Infobox (Bezug zu den vorherigen Stunden, warum DMS, zwei Brüche, Schmerz nach Alter) und DMS-Karte (immer an den Fingern, im Seitenvergleich). Wichtig: Ohne Alarmzeichen hochlagern, bei Alarmzeichen auf Herzhöhe (Ich-kann-Liste KA 2). Jede Person bearbeitet NUR ihren Fall auf Seite 2 (A links, B rechts), ca. 20–25 Minuten. Allein arbeiten, das Handy darf in die Tasche.');
  }

  /* 4 Im Team: zwei Etappen */
  {
    const s = neu('Im Team: zwei Etappen', 'Ihr 2er-Team gegen alle anderen Teams der Klasse');
    const box = [
      ['FaComments', 'Etappe 1 · Fälle erklären', 'Erst Fall A, dann Fall B. Wer zuhört, fragt nach – gleich lösen beide A1 und B1 selbst.', C.petrol],
      ['FaCheckSquare', 'Etappe 2 · Ziel-Quiz', 'A1 und B1 für beide Fälle am Handy, dann 5 Fragen zum Handeln. Jeder Fehler kostet 5 Punkte.', C.B],
      ['FaPenAlt', 'Team-Partner notieren', 'Tragen Sie den Namen oben auf AB 1 ein. Mit AB 2 arbeiten Sie später im selben Team weiter.', C.A]
    ];
    for (let i = 0; i < 3; i++) {
      const y = 2.0 + i * 1.5;
      karte(s, 0.6, y, 7.3, 1.3, C.petrolHell, 'C5D8DC', box[i][1]);
      await kreisIcon(s, 0.8, y + 0.2, 0.9, box[i][3], box[i][0], box[i][1]);
      t(s, box[i][1], { x: 1.9, y: y + 0.12, w: 5.8, h: 0.42, fontSize: 19, bold: true });
      t(s, box[i][2], { x: 1.9, y: y + 0.55, w: 5.8, h: 0.7, fontSize: 15, color: C.grau });
    }
    karte(s, 8.2, 2.0, 4.5, 1.75, C.Ahell, C.A, 'Partner-Feld');
    t(s, '✍️ Oben auf AB 1 – Team-Partner:', { x: 8.4, y: 2.15, w: 4.1, h: 0.45, fontSize: 17, bold: true, color: C.A });
    s.addShape(pres.shapes.LINE, { x: 8.45, y: 3.35, w: 4.0, h: 0, line: { color: C.grau, width: 1.5 }, objectName: 'Schreiblinie' });
    karte(s, 8.2, 3.95, 4.5, 2.6, C.gelb, 'BF9000', 'Wertung');
    t(s, '🏆 Rallye-Punkte', { x: 8.4, y: 4.05, w: 4.1, h: 0.45, fontSize: 19, bold: true });
    t(s, 'Etappenziel und Bonus Wortgitter: je bis zu 100 Punkte. Am Etappenziel zählt Genauigkeit, nicht Tempo. Gesamtwertung = beides zusammen.', { x: 8.4, y: 4.55, w: 4.1, h: 1.9, fontSize: 15 });
    s.addNotes('Etappe 1: Die Teams erklären sich die Fälle, jede Person tippt danach „erklärt“ (keine Abhak-Liste). Etappe 2: Jede Person trägt A1 und B1 für BEIDE Fälle am Handy ein – das Handy sagt zuerst nur, wie viele Angaben falsch sind, ab dem 2. Fehlversuch markiert es die Zeilen, die noch nicht stimmen (ohne Lösung); weiter erst, wenn bei beiden alles stimmt. Dann 5 Fragen zum Handeln (Inhalt von A2/B2). Das Ziel-Quiz steht kurz unten auf Seite 2. Das Handy zeigt den Namen des Team-Partners – bitte oben auf AB 1 ins Feld „Team-Partner“ eintragen lassen: Wird AB 2 erst in einer späteren Stunde gemacht, finden sich die Teams so wieder. Sicherung im Plenum: A1/A2, B1/B2 (Lösung in der LSG). AB 2 (Venn-Diagramm) ist Maximalplanung.');
  }

  /* 5 Ziel und Bonus-Etappen */
  {
    const s = neu('Etappenziel – dann Punkte sammeln', 'Am Etappenziel geht es mit der Bonus-Etappe weiter (freiwillig)');
    const ks = [
      ['FaFlagCheckered', 'Etappenziel · bis 100', '100 Punkte, je Fehler bei A1/B1 oder im Handeln-Check 5 weniger. Am Beamer: Einlauf und Gesamtwertung.', C.petrol],
      ['FaFont', 'Bonus: Wortgitter · bis 100', 'Erst ein kurzes Training. Dann sucht Ihr Team zusammen alle 16 Wörter – nur → und ↓. 5 Punkte je Wort + Tempo-Bonus.', C.A],
      ['FaTrophy', 'Gesamtwertung · bis 200', 'Etappenziel + Bonus Wortgitter. Am Beamer sehen Sie alle Teams.', C.B]
    ];
    for (let i = 0; i < 3; i++) {
      const x = 0.6 + i * 4.1;
      karte(s, x, 2.0, 3.85, 3.9, C.weiss, 'C5D8DC', ks[i][1]);
      await kreisIcon(s, x + 1.4, 2.3, 1.05, ks[i][3], ks[i][0], ks[i][1]);
      t(s, ks[i][1], { x: x + 0.2, y: 3.5, w: 3.45, h: 0.55, fontSize: 18, bold: true, align: 'center' });
      t(s, ks[i][2], { x: x + 0.3, y: 4.1, w: 3.25, h: 1.7, fontSize: 15, color: C.grau, align: 'center' });
    }
    t(s, [
      { text: 'Die Bonus-Etappe ist freiwillig. Wichtig ist, dass beide Etappen fertig sind.', options: { breakLine: true } },
      { text: 'Am Ende: 🏆 Siegerehrung für die Top 3!', options: { bold: true, italic: false, color: C.petrol } }
    ], { x: 0.6, y: 6.05, w: 12.1, h: 0.8, fontSize: 16, italic: true, color: C.grau, align: 'center' });
    s.addNotes('Rallye-Punkte AB 1: Etappenziel 100 − 5 je Fehler (mind. 40, ohne Tempo-Bonus) + Bonus Wortgitter (5 je Wort + bis 20 Zeitbonus) = Gesamtwertung AB 1 (Beamer: „Gesamtwertung (mit Bonus: Wortgitter)“). Das Team sucht im Wortgitter zusammen, Funde des Partners sind auf beiden Handys markiert; nur 2 Richtungen (8 Wörter →, 8 Wörter ↓). Markieren am Handy: über das Wort wischen, alle Buchstaben nacheinander antippen oder nur ersten und letzten Buchstaben antippen (das Training zeigt es). Beamer: drei feste Spalten – Unterwegs, Etappenziel-Einlauf (Ankunft als Uhrzeit, Punkte), Gesamtwertung aller Teams. Der Skalen-Sprint ist der Bonus von AB 2 (nach dem Venn-Diagramm). Am Beamer unten rechts (ohne PIN, mit Rückfrage): „Einträge entfernen“ (z. B. alte Tests) und „🏆 Siegerehrung“ – beendet die Bearbeitung (keine Punkte mehr, die Handys zeigen „Die Zeit ist um“) und zeigt die Top 3 auf einem Treppchen; Platz 3, 2 und 1 nacheinander aufdecken (Knopf oder Leertaste). „Bearbeitung wieder öffnen“ ist möglich.');
  }

  } else {
  /* AB 2 · 1 Einstieg: Kind oder alter Mensch? */
  {
    const s = neu('Kind oder alter Mensch?', 'Zwei Brüche im Vergleich – die Fälle aus AB 1');
    const faelle = [
      { name: 'Mia, 7 Jahre', bruch: 'Grünholzfraktur', mehr: 'Kinderstation · der Vater ist dabei', farbe: C.A, hell: C.Ahell, bild: BILD_KIND },
      { name: 'Frau Kern, 72 Jahre', bruch: 'distale Radiusfraktur', mehr: 'Pflegeheim · im Bad gestürzt', farbe: C.B, hell: C.Bhell, bild: BILD_ALT }
    ];
    faelle.forEach((f, i) => {
      const x = 0.6 + i * 6.2;
      karte(s, x, 2.0, 5.9, 3.4, f.hell, f.farbe, f.name);
      t(s, f.name, { x: x + 0.3, y: 2.12, w: 5.3, h: 0.55, fontSize: 26, bold: true, color: f.farbe });
      s.addImage({ path: f.bild, x: x + 0.65, y: 2.7, w: 4.6, h: 4.6 * 580 / 1218, objectName: 'Bild ' + f.name });
      t(s, f.bruch, { x: x + 0.3, y: 4.95 - 0.2, w: 5.3, h: 0.4, fontSize: 19, bold: true, color: f.farbe });
      t(s, f.mehr, { x: x + 0.3, y: 5.0 + 0.12, w: 5.3, h: 0.3, fontSize: 14, color: C.grau });
    });
    karte(s, 0.6, 5.7, 12.1, 1.05, C.gelb, 'BF9000', 'Leitfrage');
    t(s, 'Was ist in der Pflege gleich – und was ist anders?', { x: 0.9, y: 5.8, w: 11.5, h: 0.85, fontSize: 26, bold: true, italic: true, align: 'center', valign: 'middle' });
    s.addNotes('Einstieg (ca. 5 min): Was wissen Sie noch von Mia und Frau Kern? Zwei bis drei Antworten sammeln (Diagnose, Alarmzeichen, Maßnahmen). Leitfrage stellen. Die beiden Fälle stehen kurz auf AB 2 („Kurz erinnert“) – auch für alle, die bei AB 1 gefehlt haben.');
  }

  /* AB 2 · 2 So läuft AB 2 */
  {
    const s = neu('So läuft AB 2', 'Wieder als 2er-Team – am besten mit Ihrem Team-Partner aus AB 1');
    const schritte = [
      ['FaUserFriends', 'Team aus AB 1', 'Der Name steht oben auf AB 1 (Team-Partner). Zusammensetzen!'],
      ['FaQrcode', 'QR-Code scannen', 'AB 1 war heute? Dann geht es direkt weiter. Sonst: Code vom Handy des Partners eintippen.'],
      ['FaDotCircle', 'Venn-Diagramm', 'Erst auf dem Blatt, dann jede Person am eigenen Handy. Bis zu 100 Punkte.'],
      ['FaUserPlus', 'Partner fehlt?', '„Mein Team-Partner ist heute nicht da“ – das Handy teilt Ihnen jemanden zu.']
    ];
    for (let i = 0; i < 4; i++) {
      const x = 0.6 + i * 2.55, y = 2.0;
      karte(s, x, y, 2.35, 3.6, C.petrolHell, 'C5D8DC', 'Schritt ' + (i + 1));
      await kreisIcon(s, x + 0.65, y + 0.3, 1.05, C.petrol, schritte[i][0], 'Schritt ' + (i + 1));
      t(s, (i + 1) + '  ' + schritte[i][1], { x: x + 0.15, y: y + 1.55, w: 2.05, h: 0.75, fontSize: 18, bold: true, align: 'center', valign: 'middle' });
      t(s, schritte[i][2], { x: x + 0.15, y: y + 2.3, w: 2.05, h: 1.2, fontSize: 14, color: C.grau, align: 'center' });
    }
    s.addImage({ path: QR2, x: 10.95, y: 2.0, w: 1.75, h: 1.75, objectName: 'QR-Code AB 2' });
    t(s, 'Scannen Sie jetzt!', { x: 10.75, y: 3.85, w: 2.15, h: 0.4, fontSize: 15, bold: true, align: 'center', color: C.petrol });
    karte(s, 0.6, 5.85, 12.1, 0.95, 'F2F2F2', 'BFBFBF', 'Etappenziel und Bonus');
    t(s, [
      { text: '🏁 Venn-Diagramm richtig = Etappenziel', options: { bold: true } }, { text: '  →  Bonus am Handy: ⚡ Skalen-Sprint.   Für die Schnellen: Wortgitter auf Seite 2.', options: { breakLine: true } },
      { text: 'Am Ende: 🏆 Siegerehrung für die Top 3!   ', options: { bold: true, color: C.petrol } }, { text: 'Kein Handy oder kein Netz? Venn-Diagramm nur auf Papier.', options: { color: C.grau } }
    ], { x: 0.85, y: 5.9, w: 11.6, h: 0.85, fontSize: 15, valign: 'middle' });
    s.addNotes('Gleicher Tag wie AB 1: Das Handy kennt das Team – sobald beide den QR-Code von AB 2 gescannt haben, startet das Venn-Diagramm. Spätere Stunde: Der Raum vom letzten Mal ist gelöscht. Beide tippen gegenseitig den Code vom Handy des anderen ein. Fehlt der Partner: „Mein Team-Partner aus AB 1 ist heute nicht da“ – das Handy bildet neue Teams aus allen, deren Partner fehlt (wer übrig bleibt, wartet, solange noch jemand ein Team sucht, und kommt erst am Ende als Dritte/r in ein Team). Beamer (freiwillig): …/w6/beamer.html?klasse=k2&ab=2.');
  }

  /* AB 2 · 3 Venn-Diagramm */
  {
    const s = neu('Mia, Frau Kern – oder beide?', 'Das Venn-Diagramm: Gemeinsamkeiten und Unterschiede sortieren');
    s.addImage({ path: VENN_BSP, x: 0.6, y: 2.0, w: 4.6, h: 4.6 * 2.37 / 5.6, objectName: 'Beispiel Hund und Katze' });
    t(s, '„bellt“ → nur Hund · „miaut“ → nur Katze · „hat Fell“ → beide', { x: 0.6, y: 4.05, w: 4.6, h: 0.7, fontSize: 15, italic: true, color: C.grau, align: 'center' });
    s.addImage({ path: VENN, x: 5.6, y: 2.0, w: 7.1, h: 7.1 * 5.34 / 14.2, objectName: 'Venn-Diagramm Mia und Frau Kern' });
    karte(s, 0.6, 4.95, 12.1, 1.75, C.gelb, 'BF9000', 'Tipp');
    t(s, [
      { text: 'Merkmal aus einem Fall', options: { bold: true } }, { text: ' (wer hat, sagt, macht was?) → nur Mia oder nur Frau Kern', options: { breakLine: true } },
      { text: 'Regel für alle mit Gips', options: { bold: true } }, { text: ' → beide – auch wenn sie im Fall nicht vorkommt' }
    ], { x: 0.9, y: 5.1, w: 11.5, h: 1.45, fontSize: 21, valign: 'middle', paraSpaceAfter: 6 });
    s.addNotes('Erst allein oder zu zweit auf dem Blatt (16 Aussagen), dann jede Person am eigenen Handy. Das Handy sagt nur, WIE VIELE Nummern falsch sind; nach einem Fehlversuch gibt es 5 Sekunden Pause. Das Team ist fertig, wenn beide alles richtig haben: bis zu 100 Punkte, 5 weniger je Fehlversuch = Etappenziel AB 2 (eigene Gesamtwertung, beginnt bei 0). Danach Bonus am Handy: Skalen-Sprint (Pflegias Bd. 1 S. 729–731: KUSS – Therapiebedarf ab 4 Punkten; BESD bei Demenz ohne Auskunft). Beamer: …/w6/beamer.html?klasse=k2&ab=2 – „Gesamtwertung AB 2 (mit Bonus: Skalen-Sprint)“. Am Ende „🏆 Siegerehrung“ am Beamer von AB 2: beendet nur AB 2 und zeigt die Top 3 der Gesamtwertung AB 2 auf dem Treppchen (wieder öffnen möglich). Sicherung mit der Lösung in der LSG. Neu im Venn-Diagramm: Schmerzskala nach Alter (14: NRS → Frau Kern) und Lagerung bei Alarm (16: Herzhöhe → beide).');
  }
  }

  await pres.writeFile({ fileName: AUS[ab] });
  console.log('geschrieben:', path.relative(WURZEL, AUS[ab]));
}

(async () => {
  await bauen(1);
  await bauen(2);
})();
