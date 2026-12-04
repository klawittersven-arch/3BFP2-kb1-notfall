/* Arbeitsblatt Woche 6 (alte Planung, SW 11): „Zwei Brüche, ein Gips – DMS kontrollieren und beraten“
   Lerntempoduett mit Handy-Unterstützung (Duett-Rennen, docs/w6/duett.html).
   Erzeugt TB2_W6_KB1_AB1_DMS_Gipspflege_AFG.docx und …_LSG.docx im Ordner arbeitsblatt/.
   Optik wie die AB der Wochen 3/4 (Klawitter): Schulkopf mit 5 Feldern, Titelkasten mit Lernziel,
   lachsfarbene Infokästen, blauer Handy-Kasten mit QR-Code.
   Aufruf (im Hauptverzeichnis): node werkzeuge/ab_w6.js */
'use strict';
const fs = require('fs');
const path = require('path');
const D = require('docx');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType,
  AlignmentType, VerticalAlign, TableLayoutType, HeightRule, Header, Footer, PageNumber
} = D;
const { bild, F, rahmen, linie, keinRand, ohneRaender, WURZEL } = require('./ab_bausteine');

const BREITE = 9866;              // A4 minus 2 × 1020 DXA Rand (wie W3/W4)
const SCHRIFT = 'Calibri';
const EMOJI = 'Segoe UI Emoji';
const BLAU = '2E75B6', BLAU_D = '1F4E78', ORANGE = 'C55A11', ORANGE_D = '843C0C', GRAU = '595959';
const FALL_A_HELL = 'DDEBF7', FALL_B_HELL = 'FBE3D3';
const LINK = 'klawittersven-arch.github.io/3BFP2-kb1-notfall/w6/duett.html';
const QR = path.join(WURZEL, 'qr', 'qr_w6_duett.png');

/* ---------- Inhalte ---------- */
const TITEL = 'Zwei Brüche, ein Gips: DMS kontrollieren und beraten';
const LERNZIEL = 'Lernziel: Ich kann DMS kontrollieren, Alarmzeichen erkennen, richtig handeln und zur Gipspflege beraten.';

const SCHRITTE = [
  ['①', 'QR-Code scannen, anmelden. Ihr Handy sagt Ihnen: **Fall A** oder **Fall B**.'],
  ['②', '**Allein nur Ihren Fall** bearbeiten (unten). Die DMS-Karte hilft.'],
  ['③', 'Fertig? Am Handy **„Ich bin fertig“** → Fertig-Check → Ihr Handy zeigt Ihr **Duett**.'],
  ['④', 'Im Duett: **Fälle erklären** → **Seite 2** → **Ziel-Quiz** am Handy.']
];
const OHNE_HANDY = 'Kein Handy? Vorname A–L → Fall A, sonst Fall B. Fertig? Suchen Sie jemanden mit dem anderen Fall.';

const DMS = [
  ['D', 'Durchblutung', 'Farbe und Wärme ansehen, fühlen. Auf den Nagel drücken, loslassen (**Nagelbettprobe**).', 'rosig, warm; Nagel nach ca. **2 s** wieder rosa', 'blass, bläulich, kalt; Nagel bleibt länger weiß; stark geschwollen'],
  ['M', 'Motorik', '„Bewegen Sie bitte alle Finger.“', 'bewegt alle Finger wie auf der gesunden Seite', 'bewegt die Finger kaum oder gar nicht'],
  ['S', 'Sensibilität', 'Finger berühren: „Spüren Sie das?“ Nach Kribbeln fragen.', 'spürt jede Berührung', 'Kribbeln, Taubheit („wie eingeschlafen“)']
];

const MIA_TEXT = 'Mia ist vom Trampolin gefallen: **Grünholzfraktur** am rechten Unterarm (nur bei Kindern: Der Knochen bricht, die Knochenhaut bleibt erhalten – wie bei einem grünen Zweig). Mia hat eine frische Gipsschiene und bleibt eine Nacht auf der Kinderstation, ihr Vater ist bei ihr. Am Abend kontrollieren Sie DMS. Mia erzählt:';
const MIA_SAETZE = [
  { satz: '„Ich kann mit allen Fingern wackeln!“', fach: 'Finger beweglich (M)', alarm: false },
  { satz: '„Meine Finger sind wie eingeschlafen. Es pikst.“', fach: 'Kribbeln/Taubheit (S)', alarm: true },
  { satz: '„Das kitzelt, wenn du meinen kleinen Finger anfasst.“', fach: 'Berührung gespürt (S)', alarm: false },
  { satz: '„Der Gips drückt. Es tut immer mehr weh.“', fach: 'Schmerz nimmt zu, Gips drückt', alarm: true }
];
const WORTSPEICHER_A = 'Finger beweglich · Kribbeln/Taubheit · Berührung gespürt · Schmerz nimmt zu · Finger kalt';
const A2_FRAGE = 'Mias Vater: **„Kinder übertreiben doch immer. Das ist bestimmt nichts.“** Beurteilen Sie die Aussage. Was tun Sie?';
const A2_LSG = [
  'z. B.: Die Aussage ist **falsch** (1 P.): „Eingeschlafen, pikst“ (Kribbeln/Taubheit) und „Der Gips drückt, es tut immer mehr weh“ sind **Alarmzeichen** – Nerven und Blutgefäße können abgedrückt sein, z. B. weil der Gips zu eng ist. Kinder beschreiben Beschwerden mit eigenen Worten → ernst nehmen.',
  'Maßnahmen (je 1 P., höchstens 3): sofort Pflegefachkraft bzw. Ärztin/Arzt informieren · Gips nicht selbst öffnen · Arm hochlagern · DMS engmaschig kontrollieren · dokumentieren · Mia und den Vater beruhigen und informieren'
];

const KERN_TEXT = 'Frau Kern lebt im Pflegeheim. Im Bad ist sie auf die ausgestreckte linke Hand gestürzt: **distale Radiusfraktur** (Bruch der Speiche nahe am Handgelenk – typisch im Alter nach einem Sturz auf die Hand). Am Nachmittag kommt sie mit einer frischen Gipsschiene zurück. Sie kontrollieren DMS am Abend.';
const KERN_VERLAUF = [
  { zeit: '17:00', befund: 'Finger rosig, warm wie rechts. Nagel nach 2 s rosa. Bewegt und spürt alle Finger.', sagt: '„Es tut weh, aber es geht. 3 von 10.“', alarm: false },
  { zeit: '19:00', befund: 'Finger rosig, warm. Nagel nach 2 s rosa. Bewegt und spürt alle Finger.', sagt: '„Hochlegen tut gut. 2 von 10.“', alarm: false },
  { zeit: '21:00', befund: 'Finger **dick**, **blass**, **kühler als rechts**. Nagel **erst nach 4 s** rosa. **Bewegt die Finger kaum.**', sagt: '„Mein **Daumen kribbelt**. **Der Gips drückt!** 7 von 10.“', alarm: true }
];
const B2_FRAGE = 'Es ist 21 Uhr. Was tun Sie? Nennen Sie **drei Maßnahmen**.';
const B2_LSG = [
  'z. B. (je 1 P., höchstens 3): sofort Pflegefachkraft bzw. Ärztin/Arzt informieren (Alarmzeichen: Durchblutung, Motorik und Sensibilität gestört, Schmerz nimmt zu, Gips drückt) · den Gips nicht selbst öffnen (lockern/spalten nur nach Anordnung) · Arm hochlagern · DMS engmaschig kontrollieren · alles dokumentieren · bei Frau Kern bleiben, beruhigen'
];

const AUSSAGEN = [
  { nr: 1, text: 'Die frische Gipsschiene ca. 24 Stunden frei liegen und trocknen lassen – nicht zudecken.', wo: 'beide' },
  { nr: 2, text: 'Die Eltern beraten: Worauf achten sie zu Hause?', wo: 'Mia' },
  { nr: 3, text: 'Den Arm hochlagern und tagsüber in einer Schlinge tragen.', wo: 'beide' },
  { nr: 4, text: 'Bruch der Speiche nach einem Sturz auf die ausgestreckte Hand.', wo: 'Frau Kern' },
  { nr: 5, text: 'Nichts in den Gips stecken – auch nicht zum Kratzen.', wo: 'beide' },
  { nr: 6, text: 'Erzählt Beschwerden mit eigenen Worten: „Meine Hand schläft.“', wo: 'Mia' },
  { nr: 7, text: 'DMS regelmäßig kontrollieren – im Seitenvergleich.', wo: 'beide' },
  { nr: 8, text: 'Die Knochenhaut ist erhalten (Grünholzfraktur).', wo: 'Mia' },
  { nr: 9, text: 'Nach dem Sturz das Sturzrisiko neu einschätzen, z. B. Licht in der Nacht, feste Schuhe.', wo: 'Frau Kern' },
  { nr: 10, text: 'Die Finger oft bewegen.', wo: 'beide' },
  { nr: 11, text: 'Den Gips trocken halten und beim Waschen schützen.', wo: 'beide' },
  { nr: 12, text: 'Den Arm in den ersten Tagen kühlen.', wo: 'beide' },
  { nr: 13, text: 'Ein Gips aus Kunststoff ist leichter – gut für Kinder und für ältere Menschen.', wo: 'beide' }
];

const GIPSPASS = [
  { kopf: '✅ Das mache ich:', zeilen: 2, lsg: 'Ich lege meinen Arm hoch, z. B. auf ein Kissen. · Ich trage den Arm in der Schlinge. · Ich bewege oft meine Finger. · Ich lasse den Gips am ersten Tag in Ruhe trocknen.' },
  { kopf: '❌ Das mache ich nicht:', zeilen: 2, lsg: 'Ich stecke nichts in den Gips, auch wenn es juckt. · Ich mache den Gips nicht nass. · Ich decke den frischen Gips nicht zu.' },
  { kopf: '🚨 Ich sage sofort Mama oder Papa Bescheid, wenn …', zeilen: 2, lsg: '… meine Finger kribbeln oder sich wie eingeschlafen anfühlen · … meine Finger kalt, weiß oder blau werden · … der Gips drückt oder es immer mehr wehtut · … ich die Finger nicht mehr gut bewegen kann · … die Finger dick werden.' }
];

const WOERTER = [
  ['Grünholzfraktur', 'Bruch, die Knochenhaut bleibt ganz'],
  ['distale Radiusfraktur', 'Speiche am Handgelenk gebrochen'],
  ['Durchblutung', 'Blut fließt in die Finger'],
  ['Motorik', 'Bewegung'],
  ['Sensibilität', 'Gefühl, Spüren'],
  ['Nagelbettprobe', 'Nagel drücken, Farbe ansehen'],
  ['Seitenvergleich', 'mit der gesunden Hand vergleichen'],
  ['engmaschig', 'in kurzen Abständen'],
  ['Schlinge', 'Tuch, das den Arm trägt']
];

/* ---------- Bausteine ---------- */
function bauen(lsg) {
  const runs = (text, o = {}) => String(text).split(/(\*\*[^*]+\*\*)/g).filter(Boolean)
    .map((t) => (t.startsWith('**') ? new TextRun({ text: t.slice(2, -2), bold: true, font: SCHRIFT, ...o }) : new TextRun({ text: t, font: SCHRIFT, ...o })));
  const emo = (z, o = {}) => new TextRun({ text: z, font: EMOJI, ...o });
  const p = (inhalt, o = {}) => new Paragraph({ spacing: { after: 60, line: 252 }, ...o, children: Array.isArray(inhalt) ? inhalt : runs(inhalt, o.run || {}) });
  const hell = (fill) => ({ type: ShadingType.CLEAR, color: 'auto', fill });
  const zelle = (children, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA }, margins: { top: 50, bottom: 50, left: 100, right: 100 }, children: children.filter(Boolean), ...o });
  const tab = (breiten, rows, o = {}) => new Table({ width: { size: breiten.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: breiten, layout: TableLayoutType.FIXED, rows, ...o });
  const loes = (text, o = {}) => runs(text, { highlight: 'yellow', ...o });
  // kleiner Abstand zwischen Kästen (Absatzmarke 4 pt)
  const abstand = (nach = 40) => new Paragraph({ spacing: { before: 0, after: nach, line: 120, lineRule: 'exact' }, run: { size: 8 }, children: [] });

  // Arbeitsauftrag-Überschrift wie W3: Symbol + blaue Überschrift + graue Sozialform
  const auftrag = (symbol, kopf, sozial, farbe = BLAU_D, vor = 120) => new Paragraph({
    keepNext: true, spacing: { before: vor, after: 50 },
    children: [emo(symbol + ' ', { size: 22 }), new TextRun({ text: kopf, bold: true, font: SCHRIFT, size: 22, color: farbe }),
      ...(sozial ? [new TextRun({ text: '   ' + sozial, italics: true, font: SCHRIFT, size: 16, color: GRAU })] : [])]
  });

  // Schreiblinien (in der LSG: Lösung im Kasten)
  const linien = (anzahl, breite, loesung) => {
    if (lsg) return tab([breite], [new TableRow({ children: [zelle(loesung.map((z) => p(loes(z, { size: 19 }), { spacing: { after: 40, line: 240 } })), breite, { borders: rahmen('A6A6A6', 4) })] })]);
    const rl = { style: BorderStyle.SINGLE, size: 4, color: '8C8C8C' };
    return tab([breite], Array.from({ length: anzahl }, () => new TableRow({ height: { value: 370, rule: HeightRule.EXACT }, children: [new TableCell({ width: { size: breite, type: WidthType.DXA }, borders: { top: keinRand, left: keinRand, right: keinRand, bottom: rl }, children: [new Paragraph({ children: [] })] })] })), { borders: ohneRaender });
  };

  const kasten = (kopf, kinder, { fill = F.LACHS, kopfFill = F.LACHS_KOPF, rand = F.ORANGE_D, breite = BREITE } = {}) => {
    const r = rahmen(rand, 6);
    const rows = [];
    if (kopf) rows.push(new TableRow({ cantSplit: true, children: [zelle([p(Array.isArray(kopf) ? kopf : runs(kopf, { bold: true }), { spacing: { after: 0 }, keepNext: true })], breite, { borders: r, shading: hell(kopfFill) })] }));
    rows.push(new TableRow({ cantSplit: true, children: [zelle(kinder, breite, { borders: r, shading: hell(fill) })] }));
    return tab([breite], rows);
  };

  // Ankreuzfeld (eine Zelle je Möglichkeit); in der LSG gelb markiert
  const kreuz = (an, w) => zelle([p([new TextRun({ text: lsg && an ? '☒' : '☐', font: 'Segoe UI Symbol', size: 24, highlight: lsg && an ? 'yellow' : undefined })], { alignment: AlignmentType.CENTER, spacing: { after: 0 } })], w, { borders: rahmen('7F7F7F', 4), verticalAlign: VerticalAlign.CENTER });
  const kopfZelle = (t, w, fill) => new TableCell({ width: { size: w, type: WidthType.DXA }, margins: { top: 30, bottom: 30, left: 50, right: 50 }, shading: hell(fill), borders: rahmen('7F7F7F', 4), verticalAlign: VerticalAlign.CENTER, children: [p(runs(t, { size: 16 }), { spacing: { after: 0 }, alignment: AlignmentType.CENTER })] });

  /* ---------- Kopf, Fuß ---------- */
  const r4 = rahmen('000000', 4);
  const kz = (children, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA }, borders: r4, margins: { left: 70, right: 70, top: 20, bottom: 20 }, verticalAlign: VerticalAlign.CENTER, children, ...o });
  const feld = (label, wert) => [new Paragraph({ spacing: { after: 0 }, children: [new TextRun({ text: label, font: SCHRIFT, size: 14, color: GRAU })] }), new Paragraph({ spacing: { after: 0 }, children: [new TextRun({ text: wert, font: SCHRIFT, size: 17, bold: true })] })];
  const kopf = new Header({ children: [
    tab([2250, 1500, 3166, 2050, 900], [new TableRow({ children: [
      kz([new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [bild('logo_kbs.png', 3.3, 0.87)] })], 2250),
      kz(feld('Klasse:', '3BFP2'), 1500),
      kz(feld('Thema:', 'Notfallsituationen – Frakturen'), 3166),
      kz(feld('Lehrkräfte:', 'K. Lohner / S. Klawitter'), 2050),
      kz([new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun({ text: 'KB:', font: SCHRIFT, size: 14, color: GRAU })] }), new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun({ text: 'I', font: SCHRIFT, size: 22, bold: true })] })], 900, { shading: hell(FALL_A_HELL) })
    ] })]),
    new Paragraph({ spacing: { after: 0 }, children: [] })
  ] });
  const fuss = new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, spacing: { after: 0 }, children: [
    new TextRun({ text: 'KB I · Themenblock 2 Notfallsituationen · Seite ', font: SCHRIFT, size: 14, color: GRAU }),
    new TextRun({ children: [PageNumber.CURRENT], font: SCHRIFT, size: 14, color: GRAU }),
    new TextRun({ text: ' von ', font: SCHRIFT, size: 14, color: GRAU }),
    new TextRun({ children: [PageNumber.TOTAL_PAGES], font: SCHRIFT, size: 14, color: GRAU })
  ] })] });

  const kinder = [];

  /* ---------- LSG: Lehrkraft-Kasten ---------- */
  if (lsg) {
    kinder.push(kasten([emo('🧑‍🏫 '), new TextRun({ text: 'Lösung und Ablauf für Lehrkräfte (nicht austeilen)', bold: true, font: SCHRIFT })], [
      p('**Zeit (Kern ca. 45–55 min):** Einstieg mit Folie 5 min · Seite 1 allein (Fall A oder B) ca. 15 min · Fertig-Check und Duett-Bildung automatisch am Handy · Erklären 2 × 3–4 min · Seite 2 im Duett ca. 15 min · Ziel-Quiz 3 min · Sicherung im Plenum 10 min (Venn-Diagramm, Gipspass). Wer im Ziel ist, spielt freiwillig den Bonus (Wortgitter-Duell, Skalen-Sprint).', { run: { size: 19 } }),
      p('**Methode:** Lerntempoduett (Mattes, Methoden für den Unterricht, S. 52) – digital: Das Handy bildet die Paare zufällig, bevorzugt Fall A + Fall B. Nichts starten: Der Raum entsteht beim ersten Handy (je Klasse und Tag) und wird am selben Tag gelöscht. **Beamer (freiwillig):** …/w6/beamer.html?klasse=k1 bzw. ?klasse=k2 (mit QR-Code für Nachzügler). **Vorher testen:** …/w6/duett.html?probe=1 (eigener Probe-Raum).', { run: { size: 19 } }),
      p('**Ohne Netz/ohne Handy:** Fall nach Vorname (A–L → A), Partner selbst suchen. Bleibt jemand übrig, bildet das Handy nach ca. 2 Minuten ein Trio.', { run: { size: 19 } }),
      p('**Quellen:** Pflegias Bd. 2 S. 353–355 (Gips: Schiene bei frischer Fraktur, Aushärten ca. 24 h, hochlagern, Schlinge, kühlen, Komplikationen sofort melden), S. 474–475 (Frakturarten, Grünholzfraktur, DMS); DMS-Prüfschritte nach Ich-kann-Liste KA 2 (W5/6, Nr. 4) und Erwartungshorizont KA 2; Bonus Skalen-Sprint nach Pflegias Bd. 1 S. 729–731. Bewusst weggelassen: Kompartmentsyndrom; Schmerzassessment nur im Bonus (kommt in TB 3).', { run: { size: 19 } })
    ], { fill: F.GELB_HELL, kopfFill: 'FFE699', rand: 'BF9000' }));
    kinder.push(p('', { spacing: { after: 60 } }));
  }

  /* ---------- Titelkasten ---------- */
  const rt = rahmen(BLAU, 8);
  kinder.push(tab([6400, 1866, 1600], [
    new TableRow({ children: [zelle([p([new TextRun({ text: TITEL, font: 'Calibri Light', size: 30, bold: true, color: BLAU_D })], { spacing: { after: 0 } })], 9866, { borders: rt, columnSpan: 3 })] }),
    new TableRow({ children: [
      zelle([p([new TextRun({ text: LERNZIEL, italics: true, font: SCHRIFT, size: 17, color: GRAU })], { spacing: { after: 0 } })], 6400, { borders: rt }),
      zelle([p([new TextRun({ text: 'Name:', font: SCHRIFT, size: 16, color: GRAU })], { spacing: { after: 0 } })], 1866, { borders: rt }),
      zelle([p([new TextRun({ text: 'Datum:', font: SCHRIFT, size: 16, color: GRAU })], { spacing: { after: 0 } })], 1600, { borders: rt })
    ] })
  ]));
  kinder.push(abstand());

  /* ---------- So läuft es (Handy-Kasten mit QR) ---------- */
  const qrW = 1750;
  const rb = linie(BLAU, 6);
  kinder.push(tab([BREITE - qrW, qrW], [new TableRow({ cantSplit: true, children: [
    zelle([
      p([emo('📱 '), new TextRun({ text: 'So läuft es: Duett-Rennen', bold: true, font: SCHRIFT, size: 21, color: BLAU_D })], { spacing: { after: 30 } }),
      ...SCHRITTE.map(([z, t]) => p([new TextRun({ text: z + ' ', font: SCHRIFT, size: 20, bold: true, color: BLAU }), ...runs(t, { size: 19 })], { spacing: { after: 20, line: 240 } })),
      p([new TextRun({ text: OHNE_HANDY + ' Kein QR-Scanner? ' + LINK, italics: true, font: SCHRIFT, size: 15, color: GRAU })], { spacing: { before: 20, after: 0, line: 228 } })
    ], BREITE - qrW, { borders: { top: rb, bottom: rb, left: rb, right: keinRand }, shading: hell(F.BLAU_HELL) }),
    zelle([p([bild(QR, 2.4, 2.4)], { alignment: AlignmentType.CENTER, spacing: { after: 0 } })], qrW, { borders: { top: rb, bottom: rb, right: rb, left: keinRand }, shading: hell(F.BLAU_HELL), verticalAlign: VerticalAlign.CENTER })
  ] })]));
  kinder.push(abstand());

  /* ---------- DMS-Karte ---------- */
  const dw = [1500, 3500, 2250, 2416 - 200];
  const dmsBreite = BREITE - 200;
  const dKopf = (t, fill = F.LACHS_KOPF) => zelle([p(runs(t, { bold: true, size: 18 }), { spacing: { after: 0 } })], 0, { shading: hell(fill), borders: rahmen('7F7F7F', 4) });
  const dmsTab = tab(dw, [
    new TableRow({ tableHeader: true, children: [
      zelle([p(runs('', { size: 18 }), { spacing: { after: 0 } })], dw[0], { shading: hell(F.LACHS_KOPF), borders: rahmen('7F7F7F', 4) }),
      zelle([p(runs('**So prüfen Sie**', { size: 18 }), { spacing: { after: 0 } })], dw[1], { shading: hell(F.LACHS_KOPF), borders: rahmen('7F7F7F', 4) }),
      zelle([p([emo('✅ ', { size: 17 }), ...runs('**normal**', { size: 18 })], { spacing: { after: 0 } })], dw[2], { shading: hell(F.LACHS_KOPF), borders: rahmen('7F7F7F', 4) }),
      zelle([p([emo('⚠️ ', { size: 17 }), ...runs('**Alarmzeichen**', { size: 18, color: 'C00000' })], { spacing: { after: 0 } })], dw[3], { shading: hell(F.LACHS_KOPF), borders: rahmen('7F7F7F', 4) })
    ] }),
    ...DMS.map(([b, n, wie, ok, alarm]) => new TableRow({ cantSplit: true, children: [
      zelle([p([new TextRun({ text: b + ' ', bold: true, font: SCHRIFT, size: 24, color: ORANGE_D }), new TextRun({ text: n, bold: true, font: SCHRIFT, size: 18 })], { spacing: { after: 0 } })], dw[0], { borders: rahmen('7F7F7F', 4), shading: hell('FFFFFF'), verticalAlign: VerticalAlign.CENTER }),
      zelle([p(runs(wie, { size: 17 }), { spacing: { after: 0, line: 228 } })], dw[1], { borders: rahmen('7F7F7F', 4), shading: hell('FFFFFF') }),
      zelle([p(runs(ok, { size: 17 }), { spacing: { after: 0, line: 228 } })], dw[2], { borders: rahmen('7F7F7F', 4), shading: hell('FFFFFF') }),
      zelle([p(runs(alarm, { size: 17 }), { spacing: { after: 0, line: 228 } })], dw[3], { borders: rahmen('7F7F7F', 4), shading: hell('FFFFFF') })
    ] }))
  ]);
  kinder.push(kasten([emo('🩹 '), new TextRun({ text: 'DMS-Karte – immer an den Fingern und im Seitenvergleich mit der gesunden Hand', bold: true, font: SCHRIFT, size: 20 })], [
    dmsTab,
    p([emo('⚠️ ', { size: 17 }), ...runs('Auch Alarm: **starke oder zunehmende Schmerzen**, **Gips drückt**.  ', { size: 18 }), emo('🚨 ', { size: 17 }), ...runs('**Dann:** sofort Pflegefachkraft bzw. Ärztin/Arzt informieren · Gips **nicht selbst öffnen** · Arm hochlagern · DMS **engmaschig** kontrollieren · dokumentieren.', { size: 18 })], { spacing: { before: 40, after: 0, line: 240 } })
  ]));
  kinder.push(abstand());

  /* ---------- Fall A | Fall B nebeneinander ---------- */
  const spalte = Math.floor(BREITE / 2);           // 4933
  const innen = spalte - 200;                       // Breite in der Zelle
  // Fall A
  const aw = [2213, 1500, 420, innen - 2213 - 1500 - 420];
  const miaTab = tab(aw, [
    new TableRow({ tableHeader: true, children: [
      kopfZelle('**Mia sagt …**', aw[0], FALL_A_HELL), kopfZelle('**In Fachsprache**', aw[1], FALL_A_HELL),
      kopfZelle('✅', aw[2], FALL_A_HELL), kopfZelle('**Alarm**', aw[3], FALL_A_HELL)
    ] }),
    ...MIA_SAETZE.map((m) => new TableRow({ cantSplit: true, children: [
      zelle([p(runs(m.satz, { size: 18, italics: true }), { spacing: { after: 0, line: 228 } })], aw[0], { borders: rahmen('7F7F7F', 4), verticalAlign: VerticalAlign.CENTER }),
      zelle([p(lsg ? loes(m.fach, { size: 18 }) : [], { spacing: { after: 0, line: 228 } })], aw[1], { borders: rahmen('7F7F7F', 4), verticalAlign: VerticalAlign.CENTER }),
      kreuz(!m.alarm, aw[2]), kreuz(m.alarm, aw[3])
    ] }))
  ]);
  const fallA = [
    p([new TextRun({ text: '  A  ', bold: true, font: SCHRIFT, size: 26, color: 'FFFFFF', shading: hell(BLAU) }), new TextRun({ text: '  Mia, 7 Jahre', bold: true, font: SCHRIFT, size: 24, color: BLAU_D })], { spacing: { after: 50 } }),
    p(runs(MIA_TEXT, { size: 19 }), { spacing: { after: 30, line: 240 } }),
    auftrag('💬', 'A1 Kindersprache übersetzen', '👤 allein', BLAU_D, 40),
    p(runs('Was meint Mia? Fachsprache eintragen, ankreuzen.', { size: 19 }), { spacing: { after: 10 } }),
    p([new TextRun({ text: 'Wortspeicher: ', bold: true, font: SCHRIFT, size: 16, color: GRAU }), new TextRun({ text: WORTSPEICHER_A, font: SCHRIFT, size: 16, color: GRAU })], { spacing: { after: 40 } }),
    miaTab,
    auftrag('⚖️', 'A2 Beurteilen und handeln', '👤 allein', BLAU_D, 80),
    p(runs(A2_FRAGE, { size: 19 }), { spacing: { after: 30 } }),
    linien(3, innen, A2_LSG)
  ];
  // Fall B
  const bw = [600, innen - 600 - 420 - 600, 420, 600];
  const kernTab = tab(bw, [
    new TableRow({ tableHeader: true, children: [
      kopfZelle('**Zeit**', bw[0], FALL_B_HELL), kopfZelle('**Befund · Frau Kern sagt …**', bw[1], FALL_B_HELL),
      kopfZelle('✅', bw[2], FALL_B_HELL), kopfZelle('**Alarm**', bw[3], FALL_B_HELL)
    ] }),
    ...KERN_VERLAUF.map((k) => new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: bw[0], type: WidthType.DXA }, margins: { top: 30, bottom: 30, left: 50, right: 30 }, borders: rahmen('7F7F7F', 4), verticalAlign: VerticalAlign.CENTER, children: [p(runs('**' + k.zeit + '**', { size: 17 }), { spacing: { after: 0 } })] }),
      zelle([
        p(lsg && k.alarm ? runs(k.befund, { size: 18, underline: {} }) : runs(k.befund.replace(/\*\*/g, ''), { size: 18 }), { spacing: { after: 10, line: 228 } }),
        p(lsg && k.alarm ? runs(k.sagt, { size: 18, italics: true, underline: {} }) : runs(k.sagt.replace(/\*\*/g, ''), { size: 18, italics: true }), { spacing: { after: 0, line: 228 } })
      ], bw[1], { borders: rahmen('7F7F7F', 4) }),
      kreuz(!k.alarm, bw[2]), kreuz(k.alarm, bw[3])
    ] }))
  ]);
  const fallB = [
    p([new TextRun({ text: '  B  ', bold: true, font: SCHRIFT, size: 26, color: 'FFFFFF', shading: hell(ORANGE) }), new TextRun({ text: '  Frau Kern, 72 Jahre', bold: true, font: SCHRIFT, size: 24, color: ORANGE_D })], { spacing: { after: 50 } }),
    p(runs(KERN_TEXT, { size: 19 }), { spacing: { after: 30, line: 240 } }),
    auftrag('📋', 'B1 Den DMS-Verlauf lesen', '👤 allein', ORANGE_D, 40),
    p(runs('Ankreuzen und alle Alarmzeichen **unterstreichen**.', { size: 19 }), { spacing: { after: 20 } }),
    kernTab,
    auftrag('🚑', 'B2 Handeln', '👤 allein', ORANGE_D, 80),
    p(runs(B2_FRAGE, { size: 19 }), { spacing: { after: 30 } }),
    linien(3, innen, B2_LSG)
  ];
  kinder.push(tab([spalte, BREITE - spalte], [new TableRow({ children: [
    zelle(fallA, spalte, { borders: rahmen(BLAU, 12), margins: { top: 80, bottom: 80, left: 100, right: 100 } }),
    zelle(fallB, BREITE - spalte, { borders: rahmen(ORANGE, 12), margins: { top: 80, bottom: 80, left: 100, right: 100 } })
  ] })]));

  /* ---------- Seite 2: im Duett ---------- */
  // Seitenwechsel ohne eigenen Leerabsatz (sonst rutscht der Umbruch auf eine leere Seite, wenn Seite 1 ganz voll ist)
  kinder.push(new Paragraph({ pageBreakBefore: true, spacing: { before: 0, after: 0, line: 40, lineRule: 'exact' }, run: { size: 2 }, children: [] }));
  kinder.push(kasten([emo('👥 '), new TextRun({ text: 'Im Duett', bold: true, font: SCHRIFT, color: 'FFFFFF' })], [
    p(runs('**Erst erklären:** Fall A erklärt Mia, Fall B erklärt Frau Kern. Wer zuhört, hakt am Handy ab und fragt nach. **Dann** diese Seite zusammen bearbeiten – jede Person schreibt auf ihr Blatt.', { size: 19 }), { spacing: { after: 0, line: 240 } })
  ], { fill: F.BLAU_HELL, kopfFill: BLAU, rand: BLAU }));

  // D1 Venn
  kinder.push(auftrag('🔵', 'D1 Mia, Frau Kern – oder beide?', '👥 im Duett', BLAU_D, 120));
  kinder.push(p(runs('Gilt die Aussage nur für Mia, nur für Frau Kern oder für **beide**? Schreiben Sie die **Nummern** in das richtige Feld.', { size: 19 }), { spacing: { after: 40 } }));
  const half = Math.ceil(AUSSAGEN.length / 2);
  const aussageZeile = (a) => a ? [
    zelle([p([new TextRun({ text: String(a.nr), bold: true, font: SCHRIFT, size: 18, color: 'FFFFFF' })], { alignment: AlignmentType.CENTER, spacing: { after: 0 } })], 520, { shading: hell('3F6C72'), borders: rahmen('FFFFFF', 4), verticalAlign: VerticalAlign.CENTER }),
    zelle([p(runs(a.text, { size: 17 }), { spacing: { after: 0, line: 220 } })], BREITE / 2 - 520, { borders: rahmen('FFFFFF', 4), shading: hell('F2F2F2'), verticalAlign: VerticalAlign.CENTER })
  ] : [zelle([p('')], 520, { borders: rahmen('FFFFFF', 4) }), zelle([p('')], BREITE / 2 - 520, { borders: rahmen('FFFFFF', 4) })];
  const aussagenTab = tab([520, BREITE / 2 - 520, 520, BREITE / 2 - 520], Array.from({ length: half }, (_, i) => new TableRow({ cantSplit: true, children: [
    ...aussageZeile(AUSSAGEN[i]), ...aussageZeile(AUSSAGEN[i + half])
  ] })));
  kinder.push(aussagenTab);
  kinder.push(p([bild(path.join(__dirname, 'bilder', lsg ? 'w6_venn_lsg.png' : 'w6_venn_leer.png'), 11.6, 4.35)], { alignment: AlignmentType.CENTER, spacing: { before: 40, after: 0 } }));

  // D2 Gipspass
  kinder.push(auftrag('🎫', 'D2 Ein Gipspass für Mia', '👥 im Duett', BLAU_D, 80));
  kinder.push(p(runs('Mia darf morgen nach Hause. Schreiben Sie einen **Gipspass**: kurze Sätze, die ein Kind mit 7 Jahren versteht. Nutzen Sie D1 und die DMS-Karte.', { size: 19 }), { spacing: { after: 40 } }));
  const pw = BREITE - 1400;
  const passZeilen = GIPSPASS.map((g) => [
    p([emo(g.kopf.split(' ')[0] + ' ', { size: 20 }), new TextRun({ text: g.kopf.split(' ').slice(1).join(' '), bold: true, font: SCHRIFT, size: 20, color: BLAU_D })], { spacing: { before: 30, after: 0 } }),
    lsg ? p(loes(g.lsg, { size: 19 }), { spacing: { after: 30, line: 240 } }) : linien(g.zeilen, pw - 300, [])
  ]).flat();
  kinder.push(tab([pw], [
    new TableRow({ children: [zelle([p([emo('🦴 ', { size: 26 }), new TextRun({ text: 'Mein Gipspass', bold: true, font: 'Calibri Light', size: 30, color: ORANGE_D }), new TextRun({ text: '      Name: Mia, 7 Jahre', font: SCHRIFT, size: 20, color: GRAU })], { spacing: { after: 0 } })], pw, { shading: hell('FFF2CC'), borders: rahmen(ORANGE, 12) })] }),
    new TableRow({ children: [zelle(passZeilen, pw, { borders: rahmen(ORANGE, 12), margins: { top: 40, bottom: 80, left: 150, right: 150 } })] })
  ], { alignment: AlignmentType.CENTER }));

  // Ziel und Bonus (eine Zeile – der Ablauf steht schon auf Seite 1)
  kinder.push(p([emo('🏁 '), ...runs('**Fertig?** → Am Handy **Ziel-Quiz** (falsche Antwort = 30 Strafsekunden).  ', { size: 18 }), emo('🏆 '), ...runs('**Für die Schnellen:** Wortgitter-Duell und Skalen-Sprint im Ziel.', { size: 18 })], { spacing: { before: 60, after: 40 } }));

  // Wörterhilfe
  const sp = Math.floor((BREITE - 240) / 3);
  const hilfe = (paare) => paare.map(([w, e]) => p([new TextRun({ text: w + ': ', bold: true, font: SCHRIFT, size: 16 }), new TextRun({ text: e, font: SCHRIFT, size: 16 })], { spacing: { after: 10, line: 222 } }));
  kinder.push(kasten([emo('🔤 '), new TextRun({ text: 'Wörterhilfe', bold: true, font: SCHRIFT, size: 19 })], [
    tab([sp, sp, sp], [new TableRow({ children: [
      zelle(hilfe(WOERTER.slice(0, 3)), sp, { borders: ohneRaender }),
      zelle(hilfe(WOERTER.slice(3, 6)), sp, { borders: ohneRaender }),
      zelle(hilfe(WOERTER.slice(6)), sp, { borders: ohneRaender })
    ] })], { borders: ohneRaender })
  ], { fill: 'F2F2F2', kopfFill: 'D9D9D9', rand: 'A6A6A6' }));

  return new Document({
    creator: 'S. Klawitter', title: TITEL + (lsg ? ' – Lösung' : ''),
    styles: { default: { document: { run: { font: SCHRIFT, size: 21 }, paragraph: { spacing: { after: 60 } } } } },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1250, right: 1020, bottom: 850, left: 1020, header: 420, footer: 380 } } },
      headers: { default: kopf }, footers: { default: fuss }, children: kinder
    }]
  });
}

(async () => {
  const ziel = path.join(WURZEL, 'arbeitsblatt');
  fs.mkdirSync(ziel, { recursive: true });
  for (const lsg of [false, true]) {
    const datei = path.join(ziel, 'TB2_W6_KB1_AB1_DMS_Gipspflege_' + (lsg ? 'LSG' : 'AFG') + '.docx');
    fs.writeFileSync(datei, await Packer.toBuffer(bauen(lsg)));
    console.log('geschrieben:', path.relative(WURZEL, datei));
  }
})();
