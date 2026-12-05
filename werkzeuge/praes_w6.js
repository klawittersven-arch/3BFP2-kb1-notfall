/* Folien Woche 6: „Zwei Brüche, ein Gips“ – erklären das AB Schritt für Schritt, bevor es ausgeteilt wird.
   Farben und Schrift stehen fest an jedem Element (kein Design-Farbschema), damit beim Einfügen in eine
   eigene Präsentation nichts umgefärbt wird; jede Folie hat einen eigenen weißen Hintergrund-Kasten.
   Aufruf (im Hauptverzeichnis): node werkzeuge/praes_w6.js → arbeitsblatt/TB2_W6_KB1_AB1_DMS_Gipspflege_Folie.pptx */
'use strict';
const path = require('path');
const pptxgen = require('pptxgenjs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const sharp = require('sharp');
const fa = require('react-icons/fa');

const WURZEL = path.resolve(__dirname, '..');
const AUS = path.join(WURZEL, 'arbeitsblatt', 'TB2_W6_KB1_AB1_DMS_Gipspflege_Folie.pptx');
const QR = path.join(WURZEL, 'qr', 'qr_w6_duett.png');
const VENN = path.join(__dirname, 'bilder', 'w6_venn_leer.png');
const FONT = 'Calibri';
const C = { petrol: '25434B', petrolHell: 'EAF2F4', A: '2E75B6', Ahell: 'DDEBF7', B: 'C55A11', Bhell: 'FBE3D3', text: '1F2D33', grau: '5F6B70', rot: 'C00000', gruen: '1B6E35', gelb: 'FFF2CC', weiss: 'FFFFFF' };

async function icon(name, farbe) {
  const svg = renderToStaticMarkup(React.createElement(fa[name], { color: '#' + farbe, size: 256 }));
  const png = await sharp(Buffer.from(svg)).resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  return 'image/png;base64,' + png.toString('base64');
}

(async () => {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_WIDE';
  pres.title = 'Zwei Brüche, ein Gips – Team-Rallye';
  pres.author = 'S. Klawitter';
  const W = 13.333, H = 7.5;

  const t = (slide, text, o) => slide.addText(text, { fontFace: FONT, color: C.text, isTextBox: true, margin: 0, valign: 'top', ...o });
  function neu(titel, unter) {
    const s = pres.addSlide();
    s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: W, h: H, fill: { color: C.weiss }, line: { color: C.weiss }, objectName: 'Hintergrund' });
    t(s, titel, { x: 0.6, y: 0.4, w: 12.1, h: 0.8, fontSize: 36, bold: true, color: C.petrol, valign: 'middle', objectName: 'Titel' });
    if (unter) t(s, unter, { x: 0.6, y: 1.2, w: 12.1, h: 0.5, fontSize: 18, color: C.grau, objectName: 'Untertitel' });
    t(s, 'KB I · Woche 6 · Frakturen Teil 2', { x: 0.6, y: 7.0, w: 6, h: 0.3, fontSize: 10, color: C.grau, objectName: 'Fuß' });
    return s;
  }
  const karte = (s, x, y, w, h, fill, rand, name) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fill }, line: { color: rand, width: 2 }, objectName: name });
  const kreisIcon = async (s, x, y, d, farbe, ic, name) => {
    s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: farbe }, line: { color: farbe }, objectName: name + ' Kreis' });
    s.addImage({ data: await icon(ic, C.weiss), x: x + d * 0.22, y: y + d * 0.22, w: d * 0.56, h: d * 0.56, objectName: name + ' Symbol' });
  };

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
    s.addNotes('Einstieg (ca. 3 min): Beide Fälle kurz vorstellen. Leitfrage stellen, Vermutungen sammeln (nicht auflösen). Bezug zu Woche 5: Reposition und Retention (Ruhigstellung) sind bekannt – hier geht es um die Zeit danach: Der Arm schwillt im Gips an, der Gips gibt nicht nach. Die Infobox auf Seite 1 fasst das zusammen (auch Kompartmentsyndrom in einem Satz).');
  }

  /* 2 So läuft die Team-Rallye */
  {
    const s = neu('So läuft die Team-Rallye', 'Start allein – dann als 2er-Team gegen alle anderen Teams der Klasse');
    const schritte = [
      ['FaQrcode', 'QR-Code scannen', 'Anmelden. Ihr Handy sagt Ihnen: Fall A oder Fall B.'],
      ['FaPencilAlt', 'Start: allein', 'Infobox und DMS-Karte lesen, dann nur Ihren Fall auf Seite 2.'],
      ['FaUserFriends', 'Ihr 2er-Team', '„Ich bin fertig“ → Fertig-Check → Team. Zusammensetzen und Team-Code tauschen.'],
      ['FaFlagCheckered', 'Vier Etappen', 'Erklären · Venn · Gipspass · Ziel-Quiz. Top 10 je Etappe, am Ende die Gesamtwertung.']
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
    s.addNotes('Ablauf erklären, dann QR-Code scannen lassen (QR steht auch auf dem AB). Die Lehrkraft muss nichts starten: Das Handy bildet die 2er-Teams selbst, bevorzugt Fall A + Fall B. Wer „fertig“ drückt, bekommt drei kurze Kontrollfragen. Code-Tausch: Jedes Handy zeigt eine dreistellige Zahl; jede Person tippt die Zahl vom Handy des Partners ein – so müssen sich die Teams wirklich zusammensetzen. Bleibt jemand übrig, entsteht nach ca. 2 Minuten ein Trio. Beamer (freiwillig): …/w6/beamer.html?klasse=k1 bzw. ?klasse=k2.');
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
      { text: 'A2 Beurteilen und handeln: ', options: { bold: true } }, { text: '„Kinder übertreiben doch immer.“ – Maßnahmen, Mia kindgerecht antworten.' }
    ], { x: 6.85, y: 2.6, w: 5.6, h: 1.55, fontSize: 15, paraSpaceAfter: 4 });
    karte(s, 6.6, 4.45, 6.1, 2.05, C.Bhell, C.B, 'Aufgaben B');
    t(s, 'Fall B – Nachtdienst', { x: 6.85, y: 4.57, w: 5.6, h: 0.45, fontSize: 20, bold: true, color: C.B });
    t(s, [
      { text: 'B1 Den DMS-Verlauf lesen: ', options: { bold: true } }, { text: 'zwei Bewohner, mehrere Uhrzeiten – wann ist es Alarm?', options: { breakLine: true } },
      { text: 'B2 Entscheiden und handeln: ', options: { bold: true } }, { text: 'Ab wann, bei wem, was tun – und hat es gewirkt?' }
    ], { x: 6.85, y: 5.05, w: 5.6, h: 1.35, fontSize: 15, paraSpaceAfter: 4 });
    s.addNotes('Seite 1 zeigen: Infobox (Bezug zu Woche 5, warum DMS, zwei Brüche, Schmerz nach Alter) und DMS-Karte (immer an den Fingern, im Seitenvergleich). Wichtig: Ohne Alarmzeichen hochlagern, bei Alarmzeichen auf Herzhöhe (Ich-kann-Liste KA 2). Jede Person bearbeitet NUR ihren Fall auf Seite 2 (A links, B rechts), ca. 20–25 Minuten. Allein arbeiten, das Handy darf in die Tasche.');
  }

  /* 4 Im Team: vier Etappen */
  {
    const s = neu('Im Team: vier Etappen', 'Ihr 2er-Team gegen alle anderen Teams der Klasse');
    const box = [
      ['FaComments', 'Etappe 1 · Fälle erklären', 'Wer zuhört, hakt am Handy ab und fragt nach. Ohne Wertung – gründlich zählt.', C.petrol],
      ['FaDotCircle', 'Etappe 2 · Venn-Diagramm', 'Erst auf dem AB, dann jede Person am eigenen Handy. Weiter erst, wenn beide alles richtig haben.', C.A],
      ['FaIdCard', 'Etappe 3 · Gipspass für Mia', 'Kurze Sätze, die ein Kind mit 7 Jahren versteht. Ohne Wertung.', C.petrol],
      ['FaStopwatch', 'Etappe 4 · Ziel-Quiz', 'Fragen zum Fall des Partners. Die Zeit läuft, falsche Antwort = 30 Strafsekunden.', C.B]
    ];
    for (let i = 0; i < 4; i++) {
      const y = 1.95 + i * 1.18;
      karte(s, 0.6, y, 7.3, 1.05, C.petrolHell, 'C5D8DC', box[i][1]);
      await kreisIcon(s, 0.78, y + 0.13, 0.8, box[i][3], box[i][0], box[i][1]);
      t(s, box[i][1], { x: 1.75, y: y + 0.07, w: 6.0, h: 0.4, fontSize: 18, bold: true });
      t(s, box[i][2], { x: 1.75, y: y + 0.46, w: 6.0, h: 0.55, fontSize: 14, color: C.grau });
    }
    s.addImage({ path: VENN, x: 8.2, y: 1.95, w: 4.5, h: 1.7, objectName: 'Venn-Diagramm' });
    karte(s, 8.2, 3.95, 4.5, 2.75, C.gelb, 'BF9000', 'Wertung');
    t(s, '🏅 Top 10 am Beamer', { x: 8.4, y: 4.05, w: 4.1, h: 0.45, fontSize: 19, bold: true });
    t(s, 'Etappe 2 und 4: Es zählt nur die Zeit für diese Etappe – auch Teams, die später starten, können gewinnen. Gesamtwertung: der Zieleinlauf.', { x: 8.4, y: 4.55, w: 4.1, h: 2.05, fontSize: 15 });
    s.addNotes('Seiten 3 und 4 kurz zeigen. Venn-Diagramm: Die Erklärung mit dem Beispiel Hund/Katze steht auf dem AB. Am Handy erfahren die SuS nur, WIE VIELE Nummern falsch sind; nach einem Fehlversuch gibt es 5 Sekunden Pause. Gipspass: Checkliste und Beispielsätze stehen auf Seite 4. Sicherung im Plenum: A1/B2, Venn-Diagramm, Gipspass (Lösung in der LSG).');
  }

  /* 5 Ziel und Bonus-Etappen */
  {
    const s = neu('Im Ziel: Gesamtwertung und Bonus-Etappen', 'Wer im Ziel ist, darf freiwillig weiterspielen');
    const ks = [
      ['FaFlagCheckered', 'Gesamtwertung', 'Reihenfolge der Teams im Ziel – Strafsekunden zählen mit. Dazu die Top 10 jeder Etappe am Beamer.', C.petrol],
      ['FaFont', 'Bonus-Etappe Wortgitter', 'Erst ein kurzes Training mit allen 8 Richtungen. Dann findet jede Person alle 16 Wörter selbst. Kein Zeitlimit – Tempo gibt Bonus.', C.A],
      ['FaBolt', 'Bonus-Etappe Skalen-Sprint', 'Welche Schmerzskala passt? NRS, Smiley, KUSS oder BESD – und zweimal mit der KUSS rechnen.', C.B]
    ];
    for (let i = 0; i < 3; i++) {
      const x = 0.6 + i * 4.1;
      karte(s, x, 2.0, 3.85, 3.9, C.weiss, 'C5D8DC', ks[i][1]);
      await kreisIcon(s, x + 1.4, 2.3, 1.05, ks[i][3], ks[i][0], ks[i][1]);
      t(s, ks[i][1], { x: x + 0.2, y: 3.5, w: 3.45, h: 0.55, fontSize: 18, bold: true, align: 'center' });
      t(s, ks[i][2], { x: x + 0.3, y: 4.1, w: 3.25, h: 1.7, fontSize: 15, color: C.grau, align: 'center' });
    }
    t(s, 'Die Bonus-Etappen sind freiwillig. Wichtig ist, dass alle vier Etappen fertig sind.', { x: 0.6, y: 6.15, w: 12.1, h: 0.5, fontSize: 16, italic: true, color: C.grau, align: 'center' });
    s.addNotes('Gesamtwertung: Zeit seit Beginn + 30 s je falscher Quiz-Antwort. Etappen-Top-10 am Beamer wechseln alle 8 Sekunden (Venn, Ziel-Quiz, Wortgitter, Skalen-Sprint). Der Skalen-Sprint greift das Schmerzassessment spielerisch auf (Pflegias Bd. 1 S. 729–731: KUSS – Therapiebedarf ab 4 Punkten; BESD bei Demenz ohne Auskunft; bei leichter Demenz Selbsteinschätzung).');
  }

  await pres.writeFile({ fileName: AUS });
  console.log('geschrieben:', path.relative(WURZEL, AUS));
})();
