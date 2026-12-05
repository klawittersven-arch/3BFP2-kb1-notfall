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
  pres.title = 'Zwei Brüche, ein Gips – Duett-Rennen';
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
    const s = neu('Zwei Brüche, ein Gips', 'Zwei Menschen – zwei Brüche am Unterarm – beide bekommen eine frische Gipsschiene');
    for (const [i, f] of [['A', { name: 'Mia, 7 Jahre', bruch: 'Grünholzfraktur', mehr: 'Sturz vom Trampolin · eine Nacht auf der Kinderstation · der Vater ist dabei', farbe: C.A, hell: C.Ahell, ic: 'FaChild' }], ['B', { name: 'Frau Kern, 72 Jahre', bruch: 'distale Radiusfraktur', mehr: 'Sturz im Bad auf die ausgestreckte Hand · lebt im Pflegeheim', farbe: C.B, hell: C.Bhell, ic: 'FaUserAlt' }]].entries()) {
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
    s.addNotes('Einstieg (ca. 3 min): Beide Fälle kurz vorstellen. Leitfrage stellen, Vermutungen sammeln (nicht auflösen). Frakturzeichen und Therapieprinzipien sind aus Woche 5 bekannt – nicht wiederholen. Grünholzfraktur: Knochenhaut bleibt erhalten (nur bei Kindern). Distale Radiusfraktur: Speiche nahe am Handgelenk.');
  }

  /* 2 So läuft das Duett-Rennen */
  {
    const s = neu('So läuft das Duett-Rennen', 'Erst allein, dann zu zweit – Ihr Handy sucht Ihnen eine Partnerin oder einen Partner');
    const schritte = [
      ['FaQrcode', 'QR-Code scannen', 'Anmelden. Ihr Handy sagt Ihnen: Fall A oder Fall B.'],
      ['FaPencilAlt', 'Allein arbeiten', 'Nur Ihren Fall auf Seite 1. Die DMS-Karte hilft.'],
      ['FaCheckCircle', '„Ich bin fertig“', 'Kurzer Fertig-Check – dann zeigt das Handy Ihr Duett.'],
      ['FaUserFriends', 'Im Duett', 'Fälle erklären → Seite 2 → Ziel-Quiz am Handy.']
    ];
    for (let i = 0; i < 4; i++) {
      const x = 0.6 + i * 2.55, y = 2.0;
      karte(s, x, y, 2.35, 3.6, C.petrolHell, 'C5D8DC', 'Schritt ' + (i + 1));
      await kreisIcon(s, x + 0.65, y + 0.3, 1.05, C.petrol, schritte[i][0], 'Schritt ' + (i + 1));
      t(s, (i + 1) + '  ' + schritte[i][1], { x: x + 0.15, y: y + 1.55, w: 2.05, h: 0.75, fontSize: 18, bold: true, align: 'center', valign: 'middle' });
      t(s, schritte[i][2], { x: x + 0.15, y: y + 2.3, w: 2.05, h: 1.2, fontSize: 15, color: C.grau, align: 'center' });
    }
    s.addImage({ path: QR, x: 10.95, y: 2.0, w: 1.75, h: 1.75, objectName: 'QR-Code' });
    t(s, 'Scannen Sie jetzt!', { x: 10.75, y: 3.85, w: 2.15, h: 0.4, fontSize: 15, bold: true, align: 'center', color: C.petrol });
    karte(s, 0.6, 5.9, 12.1, 0.85, 'F2F2F2', 'BFBFBF', 'Ohne Handy');
    t(s, 'Kein Handy oder kein Netz?  Vorname A–L → Fall A, sonst Fall B. Wenn Sie fertig sind: Stehen Sie auf und suchen Sie jemanden mit dem anderen Fall.', { x: 0.85, y: 6.0, w: 11.6, h: 0.65, fontSize: 16, valign: 'middle' });
    s.addNotes('Ablauf erklären, dann QR-Code scannen lassen (QR steht auch auf dem AB). Die Lehrkraft muss nichts starten: Das Handy bildet die Duette selbst, bevorzugt Fall A + Fall B. Wer am Handy „fertig“ drückt, bekommt drei kurze Kontrollfragen. Bleibt jemand übrig, entsteht nach ca. 2 Minuten ein Trio. Beamer-Ansicht (freiwillig): …/w6/beamer.html?klasse=k1 bzw. ?klasse=k2.');
  }

  /* 3 Seite 1 */
  {
    const s = neu('Seite 1: allein – nur Ihr Fall', 'Die DMS-Karte oben auf dem Blatt gilt für beide Fälle');
    const dms = [['D', 'Durchblutung', 'Farbe, Wärme, Nagelbettprobe (ca. 2 s)'], ['M', 'Motorik', 'alle Finger bewegen'], ['S', 'Sensibilität', 'Berührung spüren? Kribbeln?']];
    dms.forEach(([b, n, wie], i) => {
      const y = 2.0 + i * 1.05;
      karte(s, 0.6, y, 5.6, 0.9, 'FAE2D5', 'F1A983', 'DMS ' + b);
      t(s, b, { x: 0.8, y: y + 0.1, w: 0.7, h: 0.7, fontSize: 34, bold: true, color: 'C55A11', valign: 'middle' });
      t(s, n, { x: 1.5, y: y + 0.08, w: 4.5, h: 0.4, fontSize: 18, bold: true });
      t(s, wie, { x: 1.5, y: y + 0.47, w: 4.5, h: 0.38, fontSize: 15, color: C.grau });
    });
    t(s, 'Alarmzeichen → sofort melden, Gips nicht selbst öffnen, hochlagern, engmaschig kontrollieren, dokumentieren', { x: 0.6, y: 5.25, w: 5.6, h: 0.9, fontSize: 15, bold: true, color: C.rot });
    karte(s, 6.6, 2.0, 6.1, 2.25, C.Ahell, C.A, 'Aufgaben A');
    t(s, 'Fall A – Mia', { x: 6.85, y: 2.12, w: 5.6, h: 0.45, fontSize: 20, bold: true, color: C.A });
    t(s, [
      { text: 'A1 Kindersprache übersetzen: ', options: { bold: true } }, { text: '„Meine Finger sind wie eingeschlafen“ – was heißt das in Fachsprache? Normal oder Alarm?', options: { breakLine: true } },
      { text: 'A2 Beurteilen und handeln: ', options: { bold: true } }, { text: 'Der Vater sagt: „Kinder übertreiben doch immer.“' }
    ], { x: 6.85, y: 2.6, w: 5.6, h: 1.55, fontSize: 15, paraSpaceAfter: 4 });
    karte(s, 6.6, 4.45, 6.1, 1.9, C.Bhell, C.B, 'Aufgaben B');
    t(s, 'Fall B – Frau Kern', { x: 6.85, y: 4.57, w: 5.6, h: 0.45, fontSize: 20, bold: true, color: C.B });
    t(s, [
      { text: 'B1 Den DMS-Verlauf lesen: ', options: { bold: true } }, { text: 'Kontrollen um 17, 19 und 21 Uhr – ab wann ist es Alarm?', options: { breakLine: true } },
      { text: 'B2 Handeln: ', options: { bold: true } }, { text: 'Was tun Sie um 21 Uhr? Drei Maßnahmen.' }
    ], { x: 6.85, y: 5.05, w: 5.6, h: 1.2, fontSize: 15, paraSpaceAfter: 4 });
    s.addNotes('Seite 1 zeigen: DMS-Karte kurz erklären (immer an den Fingern, im Seitenvergleich). Jede Person bearbeitet NUR ihren Fall (A links, B rechts), ca. 15 Minuten. Wichtig: allein arbeiten, das Handy darf in die Tasche.');
  }

  /* 4 Seite 2 */
  {
    const s = neu('Seite 2: im Duett', 'Erst erklären, dann zusammen weiterarbeiten');
    const box = [
      ['FaComments', 'Erklären', 'Fall A erklärt Mia, Fall B erklärt Frau Kern. Wer zuhört, hakt am Handy ab und fragt nach.'],
      ['FaDotCircle', 'D1 Venn-Diagramm', 'Nur Mia, nur Frau Kern oder beide? Nummern in das richtige Feld schreiben.'],
      ['FaIdCard', 'D2 Gipspass für Mia', 'Kurze Sätze, die ein Kind mit 7 Jahren versteht: Das mache ich – das nicht – das sage ich sofort.']
    ];
    for (let i = 0; i < 3; i++) {
      const y = 2.0 + i * 1.5;
      karte(s, 0.6, y, 7.0, 1.3, C.petrolHell, 'C5D8DC', box[i][1]);
      await kreisIcon(s, 0.8, y + 0.2, 0.9, i === 0 ? C.petrol : C.A, box[i][0], box[i][1]);
      t(s, box[i][1], { x: 1.9, y: y + 0.12, w: 5.5, h: 0.42, fontSize: 19, bold: true });
      t(s, box[i][2], { x: 1.9, y: y + 0.55, w: 5.5, h: 0.7, fontSize: 15, color: C.grau });
    }
    s.addImage({ path: VENN, x: 8.0, y: 2.1, w: 4.7, h: 1.77, objectName: 'Venn-Diagramm' });
    karte(s, 8.0, 4.3, 4.7, 1.9, C.gelb, 'BF9000', 'Ziel');
    t(s, 'Beide fertig?', { x: 8.25, y: 4.42, w: 4.2, h: 0.45, fontSize: 20, bold: true });
    t(s, '→ Ziel-Quiz am Handy: Fragen zum Fall der anderen Person. Falsche Antwort = 30 Strafsekunden.', { x: 8.25, y: 4.9, w: 4.2, h: 1.2, fontSize: 15 });
    s.addNotes('Seite 2 kurz zeigen. Erklären: Das Handy zeigt, wer gerade erklärt; die zuhörende Person hakt ab und kann erst weiter, wenn alles erklärt ist. Danach D1 und D2 zusammen, jede Person schreibt auf ihr eigenes Blatt. Sicherung im Plenum: Venn-Diagramm und Gipspass (Lösung in der LSG).');
  }

  /* 5 Ziel und Bonus */
  {
    const s = neu('Im Ziel: Rangliste und Bonus', 'Wer im Ziel ist, darf freiwillig weiterspielen');
    const ks = [
      ['FaFlagCheckered', 'Zieleinlauf', 'Reihenfolge der Duette im Ziel – Strafsekunden zählen mit. Die Top 10 stehen am Beamer.', C.petrol],
      ['FaFont', 'Wortgitter-Duell', 'Erst ein kurzes Training mit allen 8 Richtungen. Dann findet jede Person alle 16 Wörter selbst. Fertig sind Sie, wenn beide alles haben. Kein Zeitlimit – Tempo gibt Bonus.', C.A],
      ['FaBolt', 'Skalen-Sprint', 'Welche Schmerzskala passt? NRS, Smiley, KUSS oder BESD – und zweimal mit der KUSS rechnen.', C.B]
    ];
    for (let i = 0; i < 3; i++) {
      const x = 0.6 + i * 4.1;
      karte(s, x, 2.0, 3.85, 3.9, C.weiss, 'C5D8DC', ks[i][1]);
      await kreisIcon(s, x + 1.4, 2.3, 1.05, ks[i][3], ks[i][0], ks[i][1]);
      t(s, ks[i][1], { x: x + 0.25, y: 3.55, w: 3.35, h: 0.5, fontSize: 20, bold: true, align: 'center' });
      t(s, ks[i][2], { x: x + 0.3, y: 4.1, w: 3.25, h: 1.7, fontSize: 15, color: C.grau, align: 'center' });
    }
    t(s, 'Die Bonus-Aufgaben sind freiwillig. Wichtig ist, dass Seite 1 und 2 fertig sind.', { x: 0.6, y: 6.15, w: 12.1, h: 0.5, fontSize: 16, italic: true, color: C.grau, align: 'center' });
    s.addNotes('Zieleinlauf: Zeit seit Beginn + 30 s je falscher Quiz-Antwort. Der Skalen-Sprint greift Schmerzassessment aus TB 3 nur spielerisch auf (Pflegias Bd. 1 S. 729–731: KUSS – Therapiebedarf ab 4 Punkten; BESD bei Demenz ohne Auskunft; bei leichter Demenz Selbsteinschätzung).');
  }

  await pres.writeFile({ fileName: AUS });
  console.log('geschrieben:', path.relative(WURZEL, AUS));
})();
