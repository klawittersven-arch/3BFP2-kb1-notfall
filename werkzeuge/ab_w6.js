/* Arbeitsblätter Woche 6 (alte Planung, SW 11) – Team-Rallye (digitales Lerntempoduett, docs/w6/duett.html).
   AB 1 (Pflicht) „Zwei Brüche, ein Gips – DMS kontrollieren und beraten“, 2 Blätter = 4 Seiten:
     S. 1  Titel, Team-Rallye (QR), Infobox „Warum ist das wichtig?“ mit zwei Bruchbildern, DMS-Karte
     S. 2  Fall A (Mia) | Fall B (Nachtdienst: Frau Kern, Herr Weber) – allein
     S. 3  Im Team: Team-Partner notieren, Etappe 1 Fälle erklären (mit Notizen), Etappe 2 Ziel-Quiz, Bonus
     S. 4  Wörterhilfe, Wortgitter auf Papier (Notlösung ohne Handy/Internet)
   AB 2 (Maximalplanung) „Kind oder alter Mensch? Zwei Brüche im Vergleich“, 1 Blatt = 2 Seiten:
     S. 1  Titel, Team-Rallye AB 2 (QR mit ?ab=2), Team-Partner aus AB 1, Kurz erinnert (beide Fälle), Was ist ein Venn-Diagramm?
     S. 2  Vorgehen mit Tipp, 16 Aussagen, Venn-Diagramm, Handy-Eintrag, Bonus
   Bilder: werkzeuge/bilder/w6_radius.png, w6_gruenholz.png (w6_bruchbilder.js), w6_venn_*.png (w6_bilder.js).
   Venn-Aussagen und Lösung kommen aus docs/w6/inhalte.js (W6.venn) – genau wie am Handy.
   Das Papier-Wortgitter kommt aus w6_wortgitter_papier.js (gleiche Wörter und Regeln wie am Handy, fester Startwert).
   Erzeugt im Ordner arbeitsblatt/: TB2_W6_KB1_AB1_DMS_Gipspflege_AFG/LSG.docx und TB2_W6_KB1_AB2_Bruchvergleich_AFG/LSG.docx.
   Optik wie die AB der Wochen 3/4 (Klawitter): Schulkopf mit 5 Feldern, Titelkasten mit Lernziel,
   lachsfarbene Infokästen, blauer Handy-Kasten mit QR-Code.
   Aufruf (im Hauptverzeichnis): node werkzeuge/ab_w6.js */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const D = require('docx');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType,
  AlignmentType, VerticalAlign, TableLayoutType, HeightRule, Header, Footer, PageNumber
} = D;
const { bild, F, rahmen, linie, keinRand, ohneRaender, WURZEL } = require('./ab_bausteine');
const { papierGitter } = require('./w6_wortgitter_papier');

const BREITE = 9866;              // A4 minus 2 × 1020 DXA Rand (wie W3/W4)
const SCHRIFT = 'Calibri';
const EMOJI = 'Segoe UI Emoji';
const BLAU = '2E75B6', BLAU_D = '1F4E78', ORANGE = 'C55A11', ORANGE_D = '843C0C', GRAU = '595959';
const FALL_A_HELL = 'DDEBF7', FALL_B_HELL = 'FBE3D3';
const LINK = 'klawittersven-arch.github.io/3BFP2-kb1-notfall/w6/duett.html';
const QR = path.join(WURZEL, 'qr', 'qr_w6_duett.png');
const LINK2 = LINK + '?ab=2';
const QR2 = path.join(WURZEL, 'qr', 'qr_w6_duett_ab2.png');

// Texte der Handy-Seite (Venn-Aussagen, Fälle) – damit AB und Handy immer gleich sind
const W6 = (() => {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(WURZEL, 'docs', 'w6', 'inhalte.js'), 'utf8') + ';this.W = W6;', ctx);
  return ctx.W;
})();

/* ---------- Inhalte ---------- */
const TITEL = 'Zwei Brüche, ein Gips: DMS kontrollieren und beraten';
const LERNZIEL = 'Lernziel: Ich kann DMS kontrollieren, Alarmzeichen erkennen, richtig handeln und zur Gipspflege beraten.';
const TITEL2 = W6.ab2.titel;
const LERNZIEL2 = 'Lernziel: Ich kann vergleichen, was in der Pflege bei einem Kind und bei einem alten Menschen mit Gips gleich ist – und was anders ist.';

const SCHRITTE = [
  ['①', 'QR-Code scannen, anmelden. Ihr Handy sagt Ihnen: **Fall A** oder **Fall B**.'],
  ['②', '**Start – allein:** Infobox und DMS-Karte lesen. Dann **nur Ihren Fall** auf Seite 2 bearbeiten. Schwierige Wörter: **Wörterhilfe auf Seite 4**.'],
  ['③', 'Fertig? Am Handy **„Ich bin fertig“** → Fertig-Check → Ihr Handy bildet Ihr **2er-Team**. **Setzen Sie sich zusammen** und tippen Sie den **Team-Code** Ihres Partners ein.'],
  ['④', '**Ihr Team gegen alle Teams der Klasse:** Etappe 1 Fälle erklären (S. 3) · Etappe 2 Ziel-Quiz am Handy – mit **Top 10** und **Gesamtwertung**.']
];
const OHNE_HANDY = 'Kein Handy? Vorname A–L → Fall A, sonst Fall B. Fertig? Suchen Sie jemanden mit dem anderen Fall.';

const SCHRITTE2 = [
  ['①', '**Ihr Team aus AB 1:** Der Name steht auf **AB 1, Seite 3**. Tragen Sie ihn unten ein und **setzen Sie sich zusammen**.'],
  ['②', 'QR-Code scannen, anmelden. War AB 1 **heute**, geht es im selben Team direkt weiter. Sonst: **Code** vom Handy Ihres Partners eintippen.'],
  ['③', '**Venn-Diagramm** (Seite 2): erst auf dem Blatt, dann am Handy. Ihr Team ist im Ziel, wenn bei Ihnen **beiden** alles richtig ist. **Top 10** nach Zeit.'],
  ['④', '**Partner heute nicht da?** Am Handy tippen: „Mein Team-Partner aus AB 1 ist heute nicht da“. Das Handy teilt Ihnen jemanden zu.']
];
const OHNE_HANDY2 = 'Kein Handy? Arbeiten Sie mit Ihrem Partner nur auf Papier.';

// AB 2: Kurz erinnert – die beiden Fälle aus AB 1 (für alle, die AB 1 nicht dabeihaben oder gefehlt haben)
const ERINNERT = [
  { bild: 'w6_gruenholz.png', kopf: 'Mia, 7 Jahre – Kinderstation', farbe: 'BLAU', zeilen: [
    'Vom Trampolin gefallen: **Grünholzfraktur** am rechten Unterarm, frische Gipsschiene.',
    'Bleibt eine Nacht auf der Kinderstation, ihr **Vater** ist dabei.',
    'Am Abend **Alarmzeichen**: „Ameisen“ in den Fingern, Finger werden dicker, Nagel bleibt lange weiß, Zeigefinger bewegt sich kaum, Schmerz nimmt zu.'
  ] },
  { bild: 'w6_radius.png', kopf: 'Frau Kern, 72 Jahre – Pflegeheim', farbe: 'ORANGE', zeilen: [
    'Im **Bad** auf die ausgestreckte Hand gestürzt: **distale Radiusfraktur** links, frische Gipsschiene.',
    'Möchte niemandem zur Last fallen.',
    'Um 00:00 Uhr **Alarmzeichen**: Finger dick, blass, kühler als rechts, Nagel erst nach 4 s rosa, bewegt die Finger kaum, Daumen kribbelt.'
  ] }
];

// Infobox: Relevanz, Bezug zu den vorherigen Stunden (Frakturen Teil 1), Inhalte der Stunde (Pflegias Bd. 2 S. 353–355, 474–475; Ich-kann-Liste KA 2)
const INFO = [
  { kopf: '🦴 Vom Bruch zum Gips', text: 'Aus den letzten Stunden kennen Sie: Nach einer Fraktur wird der Knochen eingerichtet (**Reposition**) und ruhiggestellt (**Retention**) – oft mit einem **Gips** oder einem leichteren **Kunststoffverband**. Ist die Fraktur ganz frisch, gibt es zuerst eine **Gipsschiene**: Sie umschließt den Arm nicht ganz, denn er schwillt noch an. Ein Gips braucht ca. **24 Stunden**, bis er hart ist.' },
  { kopf: '⚠️ Warum DMS kontrollieren?', text: 'In den ersten Stunden und Tagen schwillt der Arm unter dem Gips weiter an. Der Gips gibt nicht nach – er kann **Blutgefäße und Nerven abdrücken**. Im schlimmsten Fall entsteht ein **Kompartmentsyndrom**: Der Druck im Gewebe steigt so stark, dass Muskeln und Nerven keinen Sauerstoff mehr bekommen. Sie können in wenigen Stunden absterben. Pflegefachpersonen sind am häufigsten bei den Betroffenen. Sie kontrollieren **DMS** und erkennen Alarmzeichen oft als Erste.' },
  { kopf: '😣 Schmerz passend zum Alter einschätzen', text: 'Erwachsene: eine Zahl von 0 bis 10 (**NRS**). Kinder ab ca. 4 Jahren: **Gesichterskala** (Smileys). Menschen mit Demenz, die keine Auskunft geben können: beobachten, z. B. mit der **BESD**. **Achtung:** Nicht alle sagen deutlich, wie es ihnen geht – achten Sie immer auch auf die **DMS-Befunde**.' }
];
const BRUECHE = [
  { bild: 'w6_radius.png', platzhalter: 'Bild 1: distale Radiusfraktur', kopf: 'Distale Radiusfraktur', text: 'Die Speiche bricht am Handgelenk – typisch bei **Älteren** nach Sturz auf die ausgestreckte Hand.' },
  { bild: 'w6_gruenholz.png', platzhalter: 'Bild 2: Grünholzfraktur', kopf: 'Grünholzfraktur', text: 'Nur bei **Kindern**: Der Knochen bricht, aber die **Knochenhaut bleibt erhalten** – wie bei einem grünen Zweig.' }
];

const DMS = [
  ['D', 'Durchblutung', 'Farbe und Wärme ansehen und fühlen, auf Schwellung achten. Auf den Nagel drücken, loslassen (**Nagelbettprobe**).', 'rosig, warm; Nagel in **unter 2 s** wieder rosa', 'blass oder bläulich, kalt, stark geschwollen; Nagel bleibt **länger als 2 s** weiß'],
  ['M', 'Motorik', '„Bewegen Sie bitte alle Finger.“', 'bewegt alle Finger wie auf der gesunden Seite', 'bewegt die Finger kaum oder gar nicht'],
  ['S', 'Sensibilität', 'Finger berühren: „Spüren Sie das?“ Nach Gefühlsstörungen fragen.', 'spürt jede Berührung', 'Kribbeln, Taubheitsgefühl, spürt die Berührung nicht']
];

const MIA_TEXT = 'Mia ist vom Trampolin gefallen: **Grünholzfraktur** am rechten Unterarm. Sie hat eine frische Gipsschiene und bleibt eine Nacht auf der Kinderstation. Ihr Vater ist bei ihr. Am Abend kontrollieren Sie DMS. Das hören und sehen Sie:';
// wer: 💬 Mia sagt · 👨 Vater sagt · 👀 Sie sehen/prüfen
const MIA = [
  { wer: '💬', text: '„Guck mal, ich kann eine Faust machen und alle Finger strecken!“', dms: 'M', alarm: false },
  { wer: '💬', text: '„In meinen Fingern krabbeln ganz viele Ameisen.“', dms: 'S', alarm: true },
  { wer: '👨', text: '„Ihre Finger sehen aus wie kleine Würstchen. Vorhin waren sie noch dünner.“', dms: 'D', alarm: true },
  { wer: '💬', text: '„Es juckt so unter dem Gips! Darf ich mit dem Stift kratzen?“', dms: '–', alarm: false },
  { wer: '👀', text: 'Mia war mit dem Vater kurz auf dem Balkon. **Beide** Hände sind kühl.', dms: 'D', alarm: false },
  { wer: '👀', text: 'Sie drücken auf Mias Daumennagel. Er bleibt weiß, bis Sie bis 4 gezählt haben.', dms: 'D', alarm: true },
  { wer: '💬', text: '„Wenn du meinen kleinen Finger anfasst, merke ich gar nichts.“', dms: 'S', alarm: true },
  { wer: '👀', text: 'Mia soll winken: Der Zeigefinger bewegt sich kaum. Die gesunde Hand winkt kräftig.', dms: 'M', alarm: true },
  { wer: '💬', text: '„Der Gips drückt so doll. Es tut immer mehr weh!“', dms: 'Sch', alarm: true },
  { wer: '💬', text: '„Der Gips ist so schwer und langweilig.“', dms: '–', alarm: false }
];
const A2 = [
  { frage: 'a) Mias Vater sagt: **„Kinder übertreiben doch immer. Das ist bestimmt nichts.“** **Beurteilen** Sie die Aussage. Begründen Sie mit **zwei** Alarmzeichen aus A1.', zeilen: 5,
    lsg: ['z. B.: Die Aussage ist **falsch** (1 P.). Alarmzeichen (je 1 P., höchstens 2): Kribbeln („Ameisen“) · kleiner Finger spürt nichts (Taubheit) · Finger werden dicker (Schwellung nimmt zu) · Nagel bleibt länger als 2 s weiß · Zeigefinger bewegt sich kaum · Gips drückt, Schmerz nimmt zu. Kinder beschreiben Beschwerden mit eigenen Worten → ernst nehmen.'] },
  { frage: 'b) **Nennen** Sie **drei** Maßnahmen, die Sie jetzt sofort durchführen.', zeilen: 5,
    lsg: ['z. B. (je 1 P., höchstens 3): sofort Pflegefachkraft bzw. Ärztin/Arzt informieren · Gips **nicht selbst öffnen** (lockern oder spalten nur nach Anordnung) · Arm **auf Herzhöhe** lagern, nicht höher · DMS **engmaschig** kontrollieren · dokumentieren · Mia und den Vater beruhigen und informieren'] }
];

const NACHT_TEXT = 'Sie haben Nachtdienst. **Frau Kern (72)** ist im Bad auf die ausgestreckte linke Hand gestürzt: **distale Radiusfraktur**, seit dem Nachmittag eine frische Gipsschiene. Sie möchte niemandem zur Last fallen. **Herr Weber (80)** hat seit 3 Tagen einen Unterarmgips rechts. Er klingelt oft.';
const KERN = [
  { zeit: '20:00', befund: 'Finger rosig, warm wie rechts. Nagel nach 1 s rosa. Bewegt und spürt alle Finger.', sagt: '„Alles gut, danke. Schmerzen 3 von 10.“', alarm: false },
  { zeit: '22:00', befund: 'Das Fenster ist offen. **Beide** Hände sind kühl. Nagel nach 2 s rosa. Bewegt und spürt alle Finger.', sagt: '„Ein bisschen frisch hier. 3 von 10.“', alarm: false },
  { zeit: '00:00', befund: 'Finger **dick**, **blass**, **kühler als rechts**. Nagel **erst nach 4 s** rosa. **Bewegt die Finger kaum.**', sagt: '„Mein **Daumen kribbelt**. Ach, das geht schon. Ich will Sie nicht stören. Vielleicht 4 von 10.“', alarm: true },
  { zeit: '01:00', befund: '(nach Ihren Maßnahmen) Finger rosig, warm wie rechts. Nagel nach 2 s rosa. Bewegt und spürt alle Finger.', sagt: '„Das Kribbeln ist weg. 2 von 10.“', alarm: false }
];
const WEBER = [
  { zeit: '20:30', befund: 'Finger rosig, warm wie links. Nagel nach 1 s rosa. Bewegt und spürt alle Finger.', sagt: '„Dieser Gips juckt fürchterlich! Ich halte das nicht aus! 2 von 10.“', alarm: false },
  { zeit: '23:00', befund: 'Befund wie um 20:30 Uhr.', sagt: '„Der Gips ist so schwer. So kann ich nicht schlafen. Holen Sie sofort den Arzt!“', alarm: false },
  { zeit: '02:00', befund: 'Befund wie um 20:30 Uhr.', sagt: '„Jetzt muss ich auch noch auf die Toilette. Und der Gips stört!“', alarm: false }
];
const B2 = [
  { frage: 'a) **Ab welcher Uhrzeit** müssen Sie handeln – und **bei wem**? Begründen Sie mit **zwei** Alarmzeichen.', zeilen: 4,
    lsg: ['**00:00 Uhr bei Frau Kern** (1 P.). Alarmzeichen (je 1 P., höchstens 2): Finger dick, blass, kühler als rechts · Nagel erst nach 4 s rosa · bewegt die Finger kaum · Daumen kribbelt. 22:00 Uhr ist **kein** Alarm: Beide Hände sind kühl (Seitenvergleich).'] },
  { frage: 'b) Was tun Sie direkt, nachdem Sie die Alarmzeichen erkannt haben? **Nennen** Sie **drei** Maßnahmen.', zeilen: 4,
    lsg: ['z. B. (je 1 P., höchstens 3): sofort Pflegefachkraft bzw. Ärztin/Arzt informieren · Gips **nicht selbst öffnen** (lockern oder spalten nur nach Anordnung) · Arm **auf Herzhöhe** lagern, nicht höher · DMS **engmaschig** kontrollieren · dokumentieren · bei Frau Kern bleiben, beruhigen'] }
];

// Venn-Aussagen aus docs/w6/inhalte.js (W6.venn) – Lösung: VENN_LOESUNG im Worker
const VENN_FELD = { m: 'nur Mia', k: 'nur Frau Kern', b: 'beide' };
const AUSSAGEN = W6.venn.aussagen.map((a) => ({ nr: a.nr, text: a.text, wo: VENN_FELD[a.wo] }));

const WOERTER = [
  ['Grünholzfraktur', 'Bruch bei Kindern, die Knochenhaut bleibt ganz'],
  ['distale Radiusfraktur', 'Speiche nahe am Handgelenk gebrochen'],
  ['Durchblutung', 'Blut fließt in die Finger'],
  ['Motorik', 'Bewegung'],
  ['Sensibilität', 'Gefühl, Spüren'],
  ['Nagelbettprobe', 'Nagel drücken, Farbe ansehen'],
  ['Seitenvergleich', 'mit der gesunden Hand vergleichen'],
  ['engmaschig', 'in kurzen Abständen'],
  ['Kompartmentsyndrom', 'Druck im Gewebe zu hoch, Muskeln und Nerven bekommen zu wenig Sauerstoff'],
  ['auf Herzhöhe', 'so hoch wie das Herz, nicht höher'],
  ['verharmlosen', 'etwas kleiner machen, als es ist'],
  ['NRS', 'Zahl von 0 bis 10 für den Schmerz'],
  ['Gesichterskala', 'Bilder von Gesichtern: froh bis traurig'],
  ['Gipsschiene', 'Gips, der den Arm nicht ganz umschließt'],
  ['Etappe', 'ein Teil eines Rennens']
];

/* ---------- Bausteine ---------- */
function bauen(lsg, ab = 1) {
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
  // Seitenwechsel ohne eigenen Leerabsatz (sonst rutscht der Umbruch auf eine leere Seite, wenn die Seite ganz voll ist)
  const neueSeite = () => new Paragraph({ pageBreakBefore: true, spacing: { before: 0, after: 0, line: 40, lineRule: 'exact' }, run: { size: 2 }, children: [] });

  // Arbeitsauftrag-Überschrift wie W3: Symbol + blaue Überschrift + graue Sozialform
  const auftrag = (symbol, kopf, sozial, farbe = BLAU_D, vor = 120, gross = 22) => new Paragraph({
    keepNext: true, spacing: { before: vor, after: 50 },
    children: [emo(symbol + ' ', { size: gross }), new TextRun({ text: kopf, bold: true, font: SCHRIFT, size: gross, color: farbe }),
      ...(sozial ? [new TextRun({ text: '   ' + sozial, italics: true, font: SCHRIFT, size: 16, color: GRAU })] : [])]
  });

  // Schreiblinien (in der LSG: Lösung im Kasten)
  const linien = (anzahl, breite, loesung, hoehe = 360) => {
    if (lsg) return tab([breite], [new TableRow({ children: [zelle(loesung.map((z) => p(loes(z, { size: 18 }), { spacing: { after: 30, line: 232 } })), breite, { borders: rahmen('A6A6A6', 4) })] })]);
    const rl = { style: BorderStyle.SINGLE, size: 4, color: '8C8C8C' };
    return tab([breite], Array.from({ length: anzahl }, () => new TableRow({ height: { value: hoehe, rule: HeightRule.EXACT }, children: [new TableCell({ width: { size: breite, type: WidthType.DXA }, borders: { top: keinRand, left: keinRand, right: keinRand, bottom: rl }, children: [new Paragraph({ children: [] })] })] })), { borders: ohneRaender });
  };

  const kasten = (kopf, kinder, { fill = F.LACHS, kopfFill = F.LACHS_KOPF, rand = F.ORANGE_D, breite = BREITE } = {}) => {
    const r = rahmen(rand, 6);
    const rows = [];
    if (kopf) rows.push(new TableRow({ cantSplit: true, children: [zelle([p(Array.isArray(kopf) ? kopf : runs(kopf, { bold: true }), { spacing: { after: 0 }, keepNext: true })], breite, { borders: r, shading: hell(kopfFill) })] }));
    rows.push(new TableRow({ cantSplit: true, children: [zelle(kinder, breite, { borders: r, shading: hell(fill) })] }));
    return tab([breite], rows);
  };

  // Ankreuzfeld (eine Zelle je Möglichkeit); in der LSG gelb markiert
  const kreuz = (an, w) => zelle([p([new TextRun({ text: lsg && an ? '☒' : '☐', font: 'Segoe UI Symbol', size: 22, highlight: lsg && an ? 'yellow' : undefined })], { alignment: AlignmentType.CENTER, spacing: { after: 0 } })], w, { borders: rahmen('7F7F7F', 4), verticalAlign: VerticalAlign.CENTER, margins: { top: 20, bottom: 20, left: 20, right: 20 } });
  const kopfZelle = (t, w, fill) => new TableCell({ width: { size: w, type: WidthType.DXA }, margins: { top: 30, bottom: 30, left: 40, right: 40 }, shading: hell(fill), borders: rahmen('7F7F7F', 4), verticalAlign: VerticalAlign.CENTER, children: [p(runs(t, { size: 16 }), { spacing: { after: 0 }, alignment: AlignmentType.CENTER })] });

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
  const QUELLEN = '**Quellen:** Pflegias Bd. 2 S. 353–355 (Gipsschiene bei frischer Fraktur, Aushärten ca. 24 h, Kunststoff leichter für Kinder und Ältere, hochlagern, Schlinge, Komplikationen sofort melden), S. 474–475 (Grünholzfraktur, DMS, Ruhigstellung); Bd. 1 S. 729–731 (Schmerzskalen); Ich-kann-Liste KA 2 W5/6 (DMS, Warnzeichen, **Kompartmentsyndrom** – steht nicht in Pflegias –, Lagerung auf Herzhöhe bei Verdacht, Gipspflege, Schmerzinstrumente nach Alter). Achtung: Ohne Alarmzeichen wird hochgelagert, bei Alarmzeichen auf Herzhöhe.';
  if (lsg && ab === 1) {
    kinder.push(kasten([emo('🧑‍🏫 '), new TextRun({ text: 'Lösung und Ablauf für Lehrkräfte (nicht austeilen)', bold: true, font: SCHRIFT })], [
      p('**Planung:** **AB 1 ist Pflicht** und in sich abgeschlossen (Lerntempoduett mit Sicherung). **AB 2 (Venn-Diagramm) ist komplett Maximalplanung** – direkt im Anschluss oder in einer späteren Stunde. Damit die Teams sich wiederfinden, notieren die SuS ihren Team-Partner auf AB 1, S. 3 (das Handy zeigt den Namen an).', { run: { size: 18 } }),
      p('**Zeit (ca. 90 min):** Einstieg mit Folien 10 min · Start allein (Infobox, DMS-Karte, Fall A oder B) ca. 25 min · Team-Bildung mit Code-Tausch automatisch am Handy · Etappe 1 Erklären 2 × 4 min · Etappe 2 Ziel-Quiz 3 min · Sicherung im Plenum 15–20 min (A1/A2, B1/B2). Puffer für Langsame; wer im Ziel ist, spielt freiwillig die Bonus-Etappen (Wortgitter mit Training, Skalen-Sprint).', { run: { size: 18 } }),
      p('**Methode:** Lerntempoduett (Mattes, Methoden für den Unterricht, S. 52) als **Team-Rallye**: Das Handy bildet die 2er-Teams zufällig, bevorzugt Fall A + Fall B. Zusammensetzen wird mit einem **Team-Code** geprüft (jede Person tippt den Code vom Handy des Partners ein). **Wertungen:** Gesamtwertung = Zieleinlauf; Top 10: Ziel-Quiz (Zeit + Strafsekunden), Wortgitter und Skalen-Sprint (Punkte). Erklären ohne Wertung.', { run: { size: 18 } }),
      p('**Nichts starten:** Der Raum entsteht beim ersten Handy (je Klasse und Tag) und wird am selben Tag gelöscht. **Beamer (freiwillig):** …/w6/beamer.html?klasse=k1 bzw. ?klasse=k2. **Vorher testen:** …/w6/duett.html?probe=1. **Ohne Netz/ohne Handy:** Fall nach Vorname (A–L → A), Partner selbst suchen; als Bonus das **Wortgitter auf Papier** (S. 4, ohne Wertung).', { run: { size: 18 } }),
      p(QUELLEN, { run: { size: 18 } })
    ], { fill: F.GELB_HELL, kopfFill: 'FFE699', rand: 'BF9000' }));
    kinder.push(p('', { spacing: { after: 60 } }));
  }
  if (lsg && ab === 2) {
    kinder.push(kasten([emo('🧑‍🏫 '), new TextRun({ text: 'Lösung und Ablauf für Lehrkräfte (nicht austeilen)', bold: true, font: SCHRIFT })], [
      p('**Planung:** AB 2 ist **Maximalplanung** – nur, wenn Zeit ist. Voraussetzung: AB 1 ist bearbeitet und gesichert (beide Fälle bekannt). Direkt im Anschluss an AB 1 oder in einer späteren Stunde.', { run: { size: 18 } }),
      p('**Zeit (ca. 30–40 min):** kurzer Einstieg mit Folie 5 min · Team finden 3 min · Venn-Diagramm auf Papier und am Handy ca. 12–15 min · Sicherung 10 min (Lösung unten). Wer im Ziel ist, spielt freiwillig die Bonus-Etappen.', { run: { size: 18 } }),
      p('**Team finden:** **Gleicher Tag wie AB 1:** QR-Code von AB 2 scannen – das Handy kennt das Team und startet das Venn-Diagramm, sobald beide gescannt haben. **Spätere Stunde:** Der Name steht auf AB 1, S. 3; beide tippen gegenseitig den Code vom Handy des anderen ein. **Partner fehlt:** „Mein Team-Partner aus AB 1 ist heute nicht da“ – das Handy teilt zu (zu zweit; wer übrig bleibt, kommt nach knapp 2 min als Dritte/r in ein Team oder arbeitet allein).', { run: { size: 18 } }),
      p('**Beamer (freiwillig):** …/w6/beamer.html?klasse=k2&ab=2 (der QR-Code am Beamer führt dann zu AB 2). **Vorher testen:** …/w6/duett.html?ab=2&probe=1. **Wertung:** Top 10 nach der Zeit für das Venn-Diagramm. Das Handy nennt nur die **Anzahl** der Fehler.', { run: { size: 18 } }),
      p('**Regel für die Aussagen:** Jede Aussage ist entweder ein **Merkmal aus einem Fall** oder eine **Regel für alle mit Gips** (→ beide). Das steht als Tipp auf dem Blatt. ' + QUELLEN, { run: { size: 18 } })
    ], { fill: F.GELB_HELL, kopfFill: 'FFE699', rand: 'BF9000' }));
    kinder.push(p('', { spacing: { after: 60 } }));
  }

  // Titelkasten mit Lernziel, Name, Datum
  const titelBlock = (titel, lernziel) => {
    const rt = rahmen(BLAU, 8);
    return tab([6400, 1866, 1600], [
      new TableRow({ children: [zelle([p([new TextRun({ text: titel, font: 'Calibri Light', size: 30, bold: true, color: BLAU_D })], { spacing: { after: 0 } })], 9866, { borders: rt, columnSpan: 3 })] }),
      new TableRow({ children: [
        zelle([p([new TextRun({ text: lernziel, italics: true, font: SCHRIFT, size: 17, color: GRAU })], { spacing: { after: 0 } })], 6400, { borders: rt }),
        zelle([p([new TextRun({ text: 'Name:', font: SCHRIFT, size: 16, color: GRAU })], { spacing: { after: 0 } })], 1866, { borders: rt }),
        zelle([p([new TextRun({ text: 'Datum:', font: SCHRIFT, size: 16, color: GRAU })], { spacing: { after: 0 } })], 1600, { borders: rt })
      ] })
    ]);
  };
  // Blauer Handy-Kasten mit QR-Code
  const rallyKasten = (kopfText, schritte, fussText, qrDatei) => {
    const qrW = 1750;
    const rb = linie(BLAU, 6);
    return tab([BREITE - qrW, qrW], [new TableRow({ cantSplit: true, children: [
      zelle([
        p([emo('📱 '), new TextRun({ text: kopfText, bold: true, font: SCHRIFT, size: 21, color: BLAU_D })], { spacing: { after: 30 } }),
        ...schritte.map(([z, t]) => p([new TextRun({ text: z + ' ', font: SCHRIFT, size: 20, bold: true, color: BLAU }), ...runs(t, { size: 18 })], { spacing: { after: 20, line: 236 } })),
        p([new TextRun({ text: fussText, italics: true, font: SCHRIFT, size: 15, color: GRAU })], { spacing: { before: 20, after: 0, line: 228 } })
      ], BREITE - qrW, { borders: { top: rb, bottom: rb, left: rb, right: keinRand }, shading: hell(F.BLAU_HELL) }),
      zelle([p([bild(qrDatei, 2.4, 2.4)], { alignment: AlignmentType.CENTER, spacing: { after: 0 } })], qrW, { borders: { top: rb, bottom: rb, right: rb, left: keinRand }, shading: hell(F.BLAU_HELL), verticalAlign: VerticalAlign.CENTER })
    ] })]);
  };
  // Feld „Mein Team-Partner“ (Name + Linie)
  const partnerFeld = (text, hinweis) => tab([3900, BREITE - 3900], [new TableRow({ height: { value: 520, rule: HeightRule.ATLEAST }, children: [
    new TableCell({ width: { size: 3900, type: WidthType.DXA }, borders: ohneRaender, verticalAlign: VerticalAlign.BOTTOM, margins: { left: 0, right: 80, top: 0, bottom: 40 },
      children: [p([emo('✍️ ', { size: 20 }), ...runs(text, { size: 20, bold: true })], { spacing: { after: 0 } })] }),
    new TableCell({ width: { size: BREITE - 3900, type: WidthType.DXA }, borders: { top: keinRand, left: keinRand, right: keinRand, bottom: { style: BorderStyle.SINGLE, size: 6, color: '595959' } },
      verticalAlign: VerticalAlign.BOTTOM, margins: { left: 80, right: 0, top: 0, bottom: 40 },
      children: [p(hinweis ? [new TextRun({ text: hinweis, italics: true, font: SCHRIFT, size: 15, color: 'A6A6A6' })] : [], { alignment: AlignmentType.RIGHT, spacing: { after: 0 } })] })
  ] })], { borders: ohneRaender });

  if (ab === 1) {
  /* ================= AB 1 · SEITE 1 ================= */
  kinder.push(titelBlock(TITEL, LERNZIEL));
  kinder.push(abstand());
  kinder.push(rallyKasten('So läuft es: Team-Rallye – 2er-Teams gegen die ganze Klasse', SCHRITTE, OHNE_HANDY + ' Kein QR-Scanner? ' + LINK, QR));
  kinder.push(abstand());

  // Infobox: 2 × 2 Felder
  const halb = Math.floor((BREITE - 200) / 2);
  const infoFeld = (x) => zelle([
    p(runs(x.kopf, { bold: true, size: 22, color: ORANGE_D }), { spacing: { after: 30 } }),
    ...x.text.split('\n').map((t) => p(runs(t, { size: 18 }), { spacing: { after: 30, line: 240 } }))
  ], halb, { borders: ohneRaender, margins: { top: 40, bottom: 40, left: 80, right: 80 } });
  // Zwei Bildfelder im Querformat (gedreht und zugeschnitten, siehe w6_bruchbilder.js) mit Erklärung darunter –
  // das Bild wird eingesetzt, wenn die Datei vorhanden ist, sonst erscheint ein gestrichelter Platzhalter
  const BILD_B_CM = 6.0, BILD_H_CM = +(BILD_B_CM * 580 / 1218).toFixed(2);
  const spalteW = Math.floor((BREITE - 200) / 2) - 80;
  const bildFeld = (b) => {
    const datei = path.join(__dirname, 'bilder', b.bild);
    if (fs.existsSync(datei)) return p([bild(datei, BILD_B_CM, BILD_H_CM)], { alignment: AlignmentType.CENTER, spacing: { after: 20 } });
    const strich = { style: BorderStyle.DASHED, size: 6, color: 'A6A6A6' };
    const platzW = Math.round(BILD_B_CM * 567), platzH = Math.round(BILD_H_CM * 567);
    return tab([platzW], [new TableRow({ height: { value: platzH, rule: HeightRule.EXACT }, children: [
      new TableCell({ width: { size: platzW, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, borders: { top: strich, bottom: strich, left: strich, right: strich }, children: [
        p([new TextRun({ text: b.platzhalter, font: SCHRIFT, size: 16, color: '8C8C8C', italics: true })], { alignment: AlignmentType.CENTER, spacing: { after: 0 } }),
        p([new TextRun({ text: '(Querformat, ' + String(BILD_B_CM).replace('.', ',') + ' × ' + String(BILD_H_CM).replace('.', ',') + ' cm)', font: SCHRIFT, size: 14, color: 'A6A6A6' })], { alignment: AlignmentType.CENTER, spacing: { after: 0 } })
      ] })
    ] })], { borders: ohneRaender, alignment: AlignmentType.CENTER });
  };
  const bruchSpalte = (b) => zelle([
    bildFeld(b),
    p(runs('**' + b.kopf + ':** ' + b.text, { size: 18 }), { spacing: { after: 0, line: 240 } })
  ], spalteW, { borders: ohneRaender, verticalAlign: VerticalAlign.TOP, margins: { top: 0, bottom: 0, left: 40, right: 40 } });
  const brueche = tab([spalteW, 160, spalteW], [new TableRow({ cantSplit: true, children: [
    bruchSpalte(BRUECHE[0]),
    zelle([p([])], 160, { borders: ohneRaender }),
    bruchSpalte(BRUECHE[1])
  ] })], { borders: ohneRaender });
  const breitFeld = (x) => zelle([
    p(runs(x.kopf, { bold: true, size: 22, color: ORANGE_D }), { spacing: { after: 30 } }),
    ...x.text.split('\n').map((t) => p(runs(t, { size: 18 }), { spacing: { after: 30, line: 240 } }))
  ], BREITE - 200, { borders: ohneRaender, margins: { top: 40, bottom: 40, left: 80, right: 80 }, columnSpan: 2 });
  kinder.push(kasten([emo('💡 ', { size: 22 }), new TextRun({ text: 'Warum ist das wichtig? – Gips und DMS im Pflegealltag', bold: true, font: SCHRIFT, size: 22 })], [
    tab([halb, BREITE - 200 - halb], [
      new TableRow({ children: [infoFeld(INFO[0]), infoFeld(INFO[1])] }),
      new TableRow({ children: [zelle([
        p(runs('🩻 Zwei typische Brüche am Arm – im Vergleich', { bold: true, size: 22, color: ORANGE_D }), { spacing: { after: 40 } }),
        brueche
      ], BREITE - 200, { borders: ohneRaender, margins: { top: 40, bottom: 60, left: 80, right: 80 }, columnSpan: 2 })] }),
      new TableRow({ children: [breitFeld(INFO[2])] })
    ], { borders: ohneRaender })
  ]));
  kinder.push(abstand());

  // DMS-Karte
  const dw = [1500, 3450, 2200, 2516 - 200];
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
    p([emo('⚠️ ', { size: 17 }), ...runs('**Auch Alarm:** starke oder **zunehmende Schmerzen**, der **Gips drückt**.', { size: 18 })], { spacing: { before: 40, after: 20, line: 240 } }),
    p([emo('🚨 ', { size: 17 }), ...runs('**Bei Alarmzeichen sofort:** Pflegefachkraft bzw. Ärztin/Arzt informieren · Gips **nicht selbst öffnen** · Arm **auf Herzhöhe** lagern (nicht höher – sonst fließt noch weniger Blut in den Arm) · DMS **engmaschig** kontrollieren · dokumentieren.', { size: 18 })], { spacing: { after: 20, line: 240 } }),
    p([emo('✅ ', { size: 17 }), ...runs('**Ohne Alarmzeichen:** Arm **hochlagern** (gegen die Schwellung), Finger oft bewegen.', { size: 18 })], { spacing: { after: 0, line: 240 } })
  ]));

  /* ================= SEITE 2: Fall A | Fall B ================= */
  kinder.push(neueSeite());
  const spalte = Math.floor(BREITE / 2);           // 4933
  const innen = spalte - 200;                       // Breite in der Zelle
  const randGrau = rahmen('7F7F7F', 4);
  const textZelle = (inhalt, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA }, margins: { top: 30, bottom: 30, left: 50, right: 50 }, borders: randGrau, verticalAlign: VerticalAlign.CENTER, children: inhalt, ...o });

  // Fall A
  const aw = [320, innen - 320 - 500 - 340 - 340, 500, 340, 340];
  const miaTab = tab(aw, [
    new TableRow({ tableHeader: true, children: [
      kopfZelle('', aw[0], FALL_A_HELL), kopfZelle('**Was Sie hören oder sehen**', aw[1], FALL_A_HELL), kopfZelle('**D M S Sch –**', aw[2], FALL_A_HELL),
      kopfZelle('✅', aw[3], FALL_A_HELL), kopfZelle('⚠️', aw[4], FALL_A_HELL)
    ] }),
    ...MIA.map((m) => new TableRow({ cantSplit: true, children: [
      textZelle([p([emo(m.wer, { size: 16 })], { spacing: { after: 0 }, alignment: AlignmentType.CENTER })], aw[0]),
      textZelle([p(runs(m.text, { size: 17, italics: m.wer !== '👀' }), { spacing: { after: 0, line: 222 } })], aw[1]),
      textZelle([p(lsg ? loes(m.dms, { size: 19, bold: true }) : [], { spacing: { after: 0 }, alignment: AlignmentType.CENTER })], aw[2]),
      kreuz(!m.alarm, aw[3]), kreuz(m.alarm, aw[4])
    ] }))
  ]);
  const fallA = [
    p([new TextRun({ text: '  A  ', bold: true, font: SCHRIFT, size: 26, color: 'FFFFFF', shading: hell(BLAU) }), new TextRun({ text: '  Mia, 7 Jahre', bold: true, font: SCHRIFT, size: 24, color: BLAU_D })], { spacing: { after: 50 } }),
    p(runs(MIA_TEXT, { size: 19 }), { spacing: { after: 30, line: 240 } }),
    auftrag('💬', 'A1 Was steckt dahinter?', '👤 allein', BLAU_D, 40),
    p(runs('Was ist betroffen? Schreiben Sie **D**, **M**, **S** oder **Sch** (Schmerz, Druck) – oder **–**, wenn es nicht um DMS geht. Kreuzen Sie dann an: ✅ normal oder ⚠️ Alarm. Denken Sie an den **Seitenvergleich**!', { size: 18 }), { spacing: { after: 20, line: 232 } }),
    p([new TextRun({ text: '💬 Mia sagt  ·  👨 der Vater sagt  ·  👀 Sie sehen oder prüfen', font: SCHRIFT, size: 15, color: GRAU })], { spacing: { after: 30 } }),
    miaTab,
    auftrag('⚖️', 'A2 Beurteilen und handeln', '👤 allein', BLAU_D, 60),
    ...A2.flatMap((x) => [p(runs(x.frage, { size: 18 }), { spacing: { before: 40, after: 10, line: 228 } }), linien(x.zeilen, innen, x.lsg, 440)])
  ];

  // Fall B
  const bw = [520, innen - 520 - 340 - 340, 340, 340];
  const verlauf = (name, liste, fill) => tab(bw, [
    new TableRow({ tableHeader: true, children: [
      kopfZelle('**Zeit**', bw[0], fill), kopfZelle('**' + name + '**', bw[1], fill), kopfZelle('✅', bw[2], fill), kopfZelle('⚠️', bw[3], fill)
    ] }),
    ...liste.map((k) => new TableRow({ cantSplit: true, children: [
      textZelle([p(runs('**' + k.zeit + '**', { size: 16 }), { spacing: { after: 0 } })], bw[0], { margins: { top: 30, bottom: 30, left: 40, right: 20 } }),
      textZelle([
        p(lsg && k.alarm ? runs(k.befund, { size: 17, underline: {} }) : runs(k.befund.replace(/\*\*/g, ''), { size: 17 }), { spacing: { after: 10, line: 222 } }),
        p(lsg && k.alarm ? runs(k.sagt, { size: 17, italics: true, underline: {} }) : runs(k.sagt.replace(/\*\*/g, ''), { size: 17, italics: true }), { spacing: { after: 0, line: 222 } })
      ], bw[1], { verticalAlign: VerticalAlign.TOP }),
      kreuz(!k.alarm, bw[2]), kreuz(k.alarm, bw[3])
    ] }))
  ]);
  const fallB = [
    p([new TextRun({ text: '  B  ', bold: true, font: SCHRIFT, size: 26, color: 'FFFFFF', shading: hell(ORANGE) }), new TextRun({ text: '  Nachtdienst im Pflegeheim', bold: true, font: SCHRIFT, size: 24, color: ORANGE_D })], { spacing: { after: 50 } }),
    p(runs(NACHT_TEXT, { size: 18 }), { spacing: { after: 30, line: 236 } }),
    auftrag('📋', 'B1 Den DMS-Verlauf lesen', '👤 allein', ORANGE_D, 40),
    p(runs('Kreuzen Sie an: ✅ normal oder ⚠️ Alarm. **Unterstreichen** Sie alle Alarmzeichen. Denken Sie an den **Seitenvergleich**!', { size: 18 }), { spacing: { after: 30, line: 232 } }),
    verlauf('Frau Kern – Gips links · sagt …', KERN, FALL_B_HELL),
    abstand(40),
    verlauf('Herr Weber – Gips rechts · sagt …', WEBER, 'EDEDED'),
    auftrag('🚑', 'B2 Entscheiden und handeln', '👤 allein', ORANGE_D, 60),
    ...B2.flatMap((x) => [p(runs(x.frage, { size: 18 }), { spacing: { before: 40, after: 10, line: 228 } }), linien(x.zeilen, innen, x.lsg, 440)])
  ];
  kinder.push(tab([spalte, BREITE - spalte], [new TableRow({ children: [
    zelle(fallA, spalte, { borders: rahmen(BLAU, 12), margins: { top: 80, bottom: 80, left: 100, right: 100 } }),
    zelle(fallB, BREITE - spalte, { borders: rahmen(ORANGE, 12), margins: { top: 80, bottom: 80, left: 100, right: 100 } })
  ] })]));

  /* ================= AB 1 · SEITE 3: Im Team – Etappe 1 und 2 ================= */
  kinder.push(neueSeite());
  kinder.push(kasten([emo('👥 '), new TextRun({ text: 'Ab jetzt im Team – Ihr Team gegen alle anderen Teams der Klasse', bold: true, font: SCHRIFT, color: 'FFFFFF' })], [
    p(runs('Sie sind jetzt ein **2er-Team**. Sie bekommen nur zusammen Punkte und Plätze. Jede Person schreibt auf ihr **eigenes** Blatt.', { size: 19 }), { spacing: { after: 60, line: 240 } }),
    partnerFeld('Mein Team-Partner (für AB 2):', '')
  ], { fill: F.BLAU_HELL, kopfFill: BLAU, rand: BLAU }));

  kinder.push(auftrag('🗣️', 'Etappe 1 · Fälle erklären', '👥 im Team', BLAU_D, 160, 24));
  kinder.push(kasten(null, [
    p(runs('Fall A erklärt **Mia**, Fall B erklärt den **Nachtdienst**. Nutzen Sie Ihre Lösungen von Seite 2. Wer zuhört, hakt am Handy ab und **fragt nach**. Diese Etappe hat keine Wertung – gründlich ist wichtiger als schnell.', { size: 18 }), { spacing: { after: 60, line: 240 } }),
    p(runs('**Notizen zum Fall Ihres Team-Partners** (Stichworte): Wer? Welcher Bruch? Welche Alarmzeichen? Was tun Sie?', { size: 18 }), { spacing: { after: 20, line: 240 } }),
    linien(8, BREITE - 200, [
      'z. B. **Fall A:** Mia (7), Grünholzfraktur, frische Gipsschiene · Alarm: Kribbeln („Ameisen“), kleiner Finger taub, Finger dicker, Nagel > 2 s weiß, Zeigefinger kaum beweglich, Schmerz nimmt zu · normal: Faust, Juckreiz, beide Hände kühl (Seitenvergleich) · sofort melden, Gips nicht öffnen, Herzhöhe, DMS engmaschig, dokumentieren.',
      'z. B. **Fall B:** Frau Kern (72), distale Radiusfraktur · 00:00 Uhr Alarm (dick, blass, kühler, Nagel 4 s, Finger kaum beweglich, Daumen kribbelt) · verharmlost → die Befunde zählen · Maßnahmen wie oben · Herr Weber klagt viel, DMS aber immer normal.'
    ], 500)
  ], { fill: F.BLAU_HELL, rand: BLAU }));

  kinder.push(auftrag('🏁', 'Etappe 2 · Ziel-Quiz', '👥 im Team, jede Person am eigenen Handy', BLAU_D, 160, 24));
  kinder.push(kasten(null, [
    p([emo('📱 '), ...runs('Das Ziel-Quiz startet am Handy, sobald Sie beide Ihren Fall erklärt haben. Jede Person beantwortet Fragen zum **Fall ihres Team-Partners** und eine Frage zum Gips. Die Zeit läuft, jede falsche Antwort = **30 Strafsekunden**.', { size: 18 })], { spacing: { after: 40, line: 240 } }),
    p([emo('🏅 '), ...runs('**Wertung:** die Zeit für das Quiz plus Strafsekunden – Top 10 am Beamer. Danach: **Zieleinlauf** – die Gesamtwertung.', { size: 18 })], { spacing: { after: 40, line: 240 } }),
    p([emo('🏆 '), ...runs('**Für die Schnellen – Bonus-Etappen am Handy:** **Wortgitter** (mit kurzem Training) und **Skalen-Sprint**.', { size: 18 })], { spacing: { after: 0, line: 240 } }),
    p(runs('Auch hier gibt es eine Top 10. Kein Handy oder kein Internet? Das **Wortgitter auf Seite 4** geht auch auf Papier.', { size: 18 }), { spacing: { after: 0, line: 240 } })
  ], { fill: F.BLAU_HELL, rand: BLAU }));

  /* ================= AB 1 · SEITE 4: Wörterhilfe, Wortgitter auf Papier ================= */
  kinder.push(neueSeite());
  // Wörterhilfe
  const sp = Math.floor((BREITE - 240) / 3);
  const hilfe = (paare) => paare.map(([w, e]) => p([new TextRun({ text: w + ': ', bold: true, font: SCHRIFT, size: 16 }), new TextRun({ text: e, font: SCHRIFT, size: 16 })], { spacing: { after: 20, line: 222 } }));
  kinder.push(kasten([emo('🔤 '), new TextRun({ text: 'Wörterhilfe', bold: true, font: SCHRIFT, size: 19 })], [
    tab([sp, sp, sp], [new TableRow({ children: [
      zelle(hilfe(WOERTER.slice(0, 5)), sp, { borders: ohneRaender }),
      zelle(hilfe(WOERTER.slice(5, 10)), sp, { borders: ohneRaender }),
      zelle(hilfe(WOERTER.slice(10)), sp, { borders: ohneRaender })
    ] })], { borders: ohneRaender })
  ], { fill: 'F2F2F2', kopfFill: 'D9D9D9', rand: 'A6A6A6' }));
  kinder.push(abstand(100));

  // Wortgitter auf Papier – Notlösung ohne Handy oder Internet (in der LSG: Wörter gelb hinterlegt, Richtung in der Liste)
  const G = papierGitter();
  const ZELLE = 400, GITTER_W = G.n * ZELLE, LUECKE = 160, rechtsW = BREITE - 200 - GITTER_W - LUECKE;
  const loesung = new Set(Object.values(G.lagen).flat());
  const anfang = new Set(Object.values(G.lagen).map((z) => z[0]));
  const strichG = rahmen('A6A6A6', 4);
  const gitterTab = tab(Array(G.n).fill(ZELLE), G.feld.map((zeile, r) => new TableRow({ height: { value: ZELLE, rule: HeightRule.EXACT }, cantSplit: true,
    children: zeile.map((b, c) => {
      const an = lsg && loesung.has(r * G.n + c);
      return new TableCell({ width: { size: ZELLE, type: WidthType.DXA }, borders: strichG, verticalAlign: VerticalAlign.CENTER,
        margins: { top: 0, bottom: 0, left: 0, right: 0 }, shading: hell(an ? (anfang.has(r * G.n + c) ? 'F4B183' : 'FFE699') : 'FFFFFF'),
        children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0, line: 240 },
          children: [new TextRun({ text: b, font: SCHRIFT, size: 22, bold: an, color: lsg && !an ? 'A6A6A6' : '000000' })] })] });
    }) })), { borders: ohneRaender });
  const PFEILE = ['→', '↓', '↘', '↗', '←', '↑', '↖', '↙'];
  const pfeil = (t) => new TextRun({ text: t, font: 'Segoe UI Symbol', size: 18, bold: true });
  const wortZeile = (w) => p([
    new TextRun({ text: lsg ? '☒ ' : '☐ ', font: 'Segoe UI Symbol', size: 18 }),
    new TextRun({ text: w, font: SCHRIFT, size: 18 }),
    ...(lsg ? [new TextRun({ text: '  ', size: 18 }), pfeil(PFEILE[G.richtung[w]])] : [])
  ], { spacing: { after: 30, line: 240 } });
  const halbW = Math.floor(rechtsW / 2);
  const rechts = [
    p(runs('Finden Sie die **16 Wörter**. **Kreisen Sie jedes Wort ein** und haken Sie es in der Liste ab.', { size: 18 }), { spacing: { after: 60, line: 240 } }),
    p([...runs('**Achtung – 8 Richtungen:** ', { size: 18 }), pfeil('→ ← ↓ ↑ ↘ ↖ ↗ ↙')], { spacing: { after: 30, line: 240 } }),
    p(runs('**Mehr als die Hälfte** der Wörter steht **rückwärts** (von rechts nach links) oder **von unten nach oben** – auch schräg.', { size: 18 }), { spacing: { after: 60, line: 240 } }),
    p(runs('Beispiel rückwärts: Im Gitter steht **M R A** – von rechts nach links gelesen heißt das **ARM**.', { size: 18 }), { spacing: { after: 100, line: 240 } }),
    lsg && p(loes('Lösung: gelb = Wort, **orange = erster Buchstabe**, Pfeil = Leserichtung.', { size: 18 }), { spacing: { after: 80, line: 240 } }),
    tab([halbW, rechtsW - halbW], [new TableRow({ children: [
      zelle(G.woerter.slice(0, 8).map(wortZeile), halbW, { borders: ohneRaender, margins: { top: 0, bottom: 0, left: 0, right: 40 } }),
      zelle(G.woerter.slice(8).map(wortZeile), rechtsW - halbW, { borders: ohneRaender, margins: { top: 0, bottom: 0, left: 40, right: 0 } })
    ] })], { borders: ohneRaender })
  ];
  kinder.push(kasten([emo('✏️ '), new TextRun({ text: 'Wortgitter auf Papier – nur wenn Sie kein Handy oder kein Internet haben', bold: true, font: SCHRIFT, size: 19 })], [
    tab([GITTER_W, LUECKE, rechtsW], [new TableRow({ cantSplit: true, children: [
      zelle([gitterTab], GITTER_W, { borders: ohneRaender, margins: { top: 40, bottom: 40, left: 0, right: 0 } }),
      zelle([p([])], LUECKE, { borders: ohneRaender }),
      zelle(rechts, rechtsW, { borders: ohneRaender, margins: { top: 40, bottom: 40, left: 0, right: 0 } })
    ] })], { borders: ohneRaender })
  ], { fill: 'FFF8E1', kopfFill: 'FFE699', rand: 'BF9000' }));
  } else {
  /* ================= AB 2 · SEITE 1 ================= */
  kinder.push(titelBlock(TITEL2, LERNZIEL2));
  kinder.push(abstand());
  kinder.push(rallyKasten('So läuft es: Team-Rallye AB 2 – Ihr Team gegen die ganze Klasse', SCHRITTE2, OHNE_HANDY2 + ' Kein QR-Scanner? ' + LINK2, QR2));
  kinder.push(abstand(60));
  kinder.push(partnerFeld('Mein Team-Partner aus AB 1:', ''));
  kinder.push(abstand(140));

  // Kurz erinnert: beide Fälle mit Bild
  const halbE = Math.floor((BREITE - 200 - 160) / 2);
  const erinnert = (x) => {
    const farbe = x.farbe === 'BLAU' ? BLAU_D : ORANGE_D;
    const datei = path.join(__dirname, 'bilder', x.bild);
    return zelle([
      p(runs('**' + x.kopf + '**', { size: 20, color: farbe }), { spacing: { after: 40 } }),
      fs.existsSync(datei) ? p([bild(datei, 5.0, +(5.0 * 580 / 1218).toFixed(2))], { alignment: AlignmentType.CENTER, spacing: { after: 40 } }) : null,
      ...x.zeilen.map((t) => p([new TextRun({ text: '▸ ', font: SCHRIFT, size: 18, color: farbe }), ...runs(t, { size: 18 })], { spacing: { after: 30, line: 236 }, indent: { left: 200, hanging: 200 } }))
    ], halbE, { borders: ohneRaender, margins: { top: 40, bottom: 40, left: 60, right: 60 } });
  };
  kinder.push(kasten([emo('🔁 '), new TextRun({ text: 'Kurz erinnert: die zwei Fälle aus AB 1', bold: true, font: SCHRIFT, size: 20 })], [
    tab([halbE, 160, BREITE - 200 - 160 - halbE], [new TableRow({ children: [
      erinnert(ERINNERT[0]), zelle([p([])], 160, { borders: ohneRaender }), erinnert(ERINNERT[1])
    ] })], { borders: ohneRaender })
  ]));
  kinder.push(abstand(140));

  // Was ist ein Venn-Diagramm? (Beispiel links, Erklärung rechts)
  const bspW = 3400;
  kinder.push(kasten([emo('❓ '), new TextRun({ text: 'Was ist ein Venn-Diagramm?', bold: true, font: SCHRIFT, size: 20 })], [
    tab([bspW, BREITE - 200 - bspW], [new TableRow({ children: [
      zelle([p([bild(path.join(__dirname, 'bilder', 'w6_venn_beispiel.png'), 5.6, 2.37)], { alignment: AlignmentType.CENTER, spacing: { after: 0 } })], bspW, { borders: ohneRaender, verticalAlign: VerticalAlign.CENTER }),
      zelle([
        p(runs('Zwei Kreise überschneiden sich.', { size: 18 }), { spacing: { after: 20 } }),
        p(runs('**Links:** gilt **nur** für das Erste. **Rechts:** gilt **nur** für das Zweite. **In der Mitte**, wo sich die Kreise überschneiden: gilt für **beide**.', { size: 18 }), { spacing: { after: 20, line: 236 } }),
        p(runs('Beispiel: „bellt“ → nur Hund (links). „miaut“ → nur Katze (rechts). „hat Fell“ → beide (Mitte).', { size: 18, italics: true }), { spacing: { after: 0, line: 236 } })
      ], BREITE - 200 - bspW, { borders: ohneRaender, verticalAlign: VerticalAlign.CENTER })
    ] })], { borders: ohneRaender })
  ], { fill: 'F2F2F2', kopfFill: 'D9D9D9', rand: 'A6A6A6' }));
  kinder.push(p([new TextRun({ text: 'Schwierige Wörter? Die Wörterhilfe steht auf AB 1, Seite 4.', italics: true, font: SCHRIFT, size: 16, color: GRAU })], { spacing: { before: 80, after: 0 } }));

  /* ================= AB 2 · SEITE 2: Venn-Diagramm ================= */
  kinder.push(neueSeite());
  kinder.push(auftrag('🔵', 'Mia, Frau Kern – oder beide?', '👥 im Team, jede Person schreibt auf ihr eigenes Blatt', BLAU_D, 0, 24));
  kinder.push(p(runs('**So gehen Sie vor:**  ① Lesen Sie eine Aussage.  ② Fragen Sie: Gilt sie für Mia? Gilt sie für Frau Kern?  ③ Schreiben Sie die **Nummer** in das richtige Feld: nur Mia → **links** · nur Frau Kern → **rechts** · beide → **Mitte**.', { size: 19 }), { spacing: { before: 40, after: 60, line: 240 } }));
  kinder.push(kasten(null, [p([emo('💡 '), ...runs(W6.venn.tipp, { size: 19 })], { spacing: { after: 0, line: 240 } })], { fill: 'FFF8E1', rand: 'BF9000' }));
  kinder.push(abstand(80));

  const half = Math.ceil(AUSSAGEN.length / 2);
  const aussageZeile = (a) => [
    zelle([p([new TextRun({ text: String(a.nr), bold: true, font: SCHRIFT, size: 19, color: 'FFFFFF' })], { alignment: AlignmentType.CENTER, spacing: { after: 0 } })], 520, { shading: hell('3F6C72'), borders: rahmen('FFFFFF', 4), verticalAlign: VerticalAlign.CENTER }),
    zelle([p([...runs(a.text, { size: 18 }), ...(lsg ? [new TextRun({ text: '  ', size: 18 }), ...loes('→ ' + a.wo, { size: 18, bold: true })] : [])], { spacing: { after: 0, line: 228 } })],
      BREITE / 2 - 520, { borders: rahmen('FFFFFF', 4), shading: hell('F2F2F2'), verticalAlign: VerticalAlign.CENTER })
  ];
  kinder.push(tab([520, BREITE / 2 - 520, 520, BREITE / 2 - 520], Array.from({ length: half }, (_, i) => new TableRow({ cantSplit: true, children: [
    ...aussageZeile(AUSSAGEN[i]), ...aussageZeile(AUSSAGEN[i + half])
  ] }))));
  kinder.push(p([bild(path.join(__dirname, 'bilder', lsg ? 'w6_venn_lsg.png' : 'w6_venn_leer.png'), 17.2, +(17.2 * 5.34 / 14.2).toFixed(2))], { alignment: AlignmentType.CENTER, spacing: { before: 80, after: 60 } }));
  kinder.push(kasten([emo('📱 '), new TextRun({ text: 'Dann am Handy eintragen', bold: true, font: SCHRIFT, size: 19, color: BLAU_D })], [
    p(runs('Jede Person tippt die Nummern auf dem **eigenen Handy** ein: Nummer antippen → Feld antippen → **„Prüfen“**. Das Handy sagt Ihnen, **wie viele** Nummern noch falsch sind – aber nicht, welche. Dann besprechen Sie es im Team und prüfen noch einmal. Erst wenn bei Ihnen **beiden** alles richtig ist, ist Ihr Team im Ziel.', { size: 18 }), { spacing: { after: 30, line: 240 } }),
    p([emo('🏅 '), ...runs('**Wertung:** die Zeit, die Ihr Team für das Venn-Diagramm braucht – Top 10 am Beamer.', { size: 18 })], { spacing: { after: 30 } }),
    p([emo('🏆 '), ...runs('**Für die Schnellen:** Bonus-Etappen am Handy (**Wortgitter**, **Skalen-Sprint**) – falls Sie sie bei AB 1 noch nicht gespielt haben.', { size: 18 })], { spacing: { after: 0, line: 240 } })
  ], { fill: F.BLAU_HELL, kopfFill: 'BDD7EE', rand: BLAU }));
  }

  return new Document({
    creator: 'S. Klawitter', title: (ab === 2 ? TITEL2 : TITEL) + (lsg ? ' – Lösung' : ''),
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
  const STAMM = { 1: 'TB2_W6_KB1_AB1_DMS_Gipspflege_', 2: 'TB2_W6_KB1_AB2_Bruchvergleich_' };
  for (const ab of [1, 2]) for (const lsg of [false, true]) {
    const datei = path.join(ziel, STAMM[ab] + (lsg ? 'LSG' : 'AFG') + '.docx');
    fs.writeFileSync(datei, await Packer.toBuffer(bauen(lsg, ab)));
    console.log('geschrieben:', path.relative(WURZEL, datei));
  }
})();
