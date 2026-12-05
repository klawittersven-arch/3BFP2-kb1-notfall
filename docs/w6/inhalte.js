/* ==========================================================================
   TEXTE Woche 6 – Team-Rallye „Zwei Brüche, ein Gips“
   AB 1 (Pflicht) TB2_W6_KB1_AB1_DMS_Gipspflege (2 Seiten): Fall A Mia, Fall B Nachtdienst (Frau Kern, Herr Weber).
   AB 2 (Maximalplanung) TB2_W6_KB1_AB2_Bruchvergleich (2 Seiten): Venn-Diagramm Mia ↔ Frau Kern, Wortgitter für die Schnellen (eigene Begriffe, W6.wortgitterPapier).
   Die SuS treten als 2er-Team gegen alle anderen Teams der Klasse an:
   AB 1: Start (allein) → Etappe 1 Fälle erklären → Etappe 2 Ziel-Quiz (A1 + B1 am Handy, dann Handeln-Check)
   → Etappenziel, danach Bonus Wortgitter. AB 2: Venn-Diagramm = Etappenziel, danach Bonus Skalen-Sprint.
   Rallye-Punkte: jede Etappe bis zu 100; Gesamtwertung je AB = Etappenziel + Bonus.
   AB 2 (QR-Code mit ?ab=2): gleiches Team (am selben Tag automatisch, sonst Code-Tausch) → Venn-Diagramm → Ziel.
   Top 10 je Etappe (außer Erklären).
   **fett** wird fett gedruckt. Kennungen (id) nicht ändern – der Server kennt sie.
   Fachquellen: Pflegias Bd. 2 S. 353–355 (Gips), 474–475 (Frakturen, DMS), Bd. 1 S. 729–731 (Schmerzskalen);
   Ich-kann-Liste KA 2 (W5/6: DMS, Kompartmentsyndrom, Gipspflege, Schmerzinstrumente).
   ========================================================================== */
var W6 = {

  titel: 'Zwei Brüche, ein Gips',
  untertitel: 'KB I · Team-Rallye',

  faelle: {
    A: {
      kurz: 'Fall A – Mia (7 Jahre)',
      farbe: '#2E75B6',
      ort: 'links auf Seite 2',
      auftrag: 'Lesen Sie zuerst die **Infobox** und die **DMS-Karte** (Seite 1). Bearbeiten Sie dann auf Seite 2 **nur Fall A** (links): **A1** und **A2**.',
      zusammenfassung: 'Mia, 7 Jahre, Grünholzfraktur am rechten Unterarm, frische Gipsschiene, eine Nacht auf der Kinderstation, ihr Vater ist dabei. Bei der DMS-Kontrolle am Abend gibt es mehrere Alarmzeichen – aber nicht alles, was nach Beschwerden klingt, ist ein Alarm.',
      leitfragen: [
        'Wer ist Mia? Was ist eine **Grünholzfraktur**?',
        'Welche Aussagen und Beobachtungen sind **Alarmzeichen**, welche sind **normal**? Warum?',
        'Was antworten Sie Mias Vater? Was tun Sie jetzt? Wie erklären Sie es Mia?'
      ],
      checkliste: [
        'Mia (7): **Grünholzfraktur** – nur bei Kindern, die Knochenhaut bleibt erhalten',
        'Alarm **S**: „Ameisen in den Fingern“ (Kribbeln), kleiner Finger spürt nichts (Taubheit)',
        'Alarm **D**: Finger „wie Würstchen“ (Schwellung nimmt zu), Nagel bleibt lange weiß',
        'Alarm **M**: Zeigefinger bewegt sich kaum · Alarm **Schmerz**: „Gips drückt, tut immer mehr weh“',
        '**Normal**: Faust machen, Juckreiz, beide Hände kühl nach dem Balkon (**Seitenvergleich**)',
        'Vater: Aussage **falsch** → sofort melden, Gips **nicht selbst öffnen**, Arm **auf Herzhöhe**, DMS **engmaschig**, dokumentieren'
      ]
    },
    B: {
      kurz: 'Fall B – Nachtdienst im Pflegeheim',
      farbe: '#C55A11',
      ort: 'rechts auf Seite 2',
      auftrag: 'Lesen Sie zuerst die **Infobox** und die **DMS-Karte** (Seite 1). Bearbeiten Sie dann auf Seite 2 **nur Fall B** (rechts): **B1** und **B2**.',
      zusammenfassung: 'Nachtdienst im Pflegeheim: Frau Kern, 72 Jahre, distale Radiusfraktur links nach einem Sturz auf die Hand, seit dem Nachmittag eine frische Gipsschiene – sie will niemanden stören. Herr Weber, 80 Jahre, hat seit 3 Tagen einen Unterarmgips und beschwert sich oft. Wer braucht wann Hilfe?',
      leitfragen: [
        'Wer sind Frau Kern und Herr Weber? Was ist eine **distale Radiusfraktur**?',
        '**Ab welcher Uhrzeit** und **bei wem** gibt es Alarmzeichen? Welche Befunde zeigen das?',
        'Was tun Sie dann? Warum ist Herr Weber trotz vieler Klagen nicht der dringendste Fall?'
      ],
      checkliste: [
        'Frau Kern (72): **distale Radiusfraktur** – Speiche nahe am Handgelenk, Sturz auf die ausgestreckte Hand',
        'Frau Kern **00:00 Uhr: Alarm** – Finger dick, blass, kühler als rechts; Nagel 4 s; Finger kaum beweglich; Daumen kribbelt',
        'Frau Kern **verharmlost** („Ich will Sie nicht stören“) – die **Befunde** zählen',
        'Maßnahmen: sofort Ärztin/Arzt informieren, Gips **nicht selbst öffnen**, Arm **auf Herzhöhe**, DMS **engmaschig**, dokumentieren',
        '01:00 Uhr: Die Maßnahmen haben gewirkt – Finger wieder rosig, warm, beweglich, kein Kribbeln',
        'Herr Weber: klagt viel (Juckreiz, schwer, Schlaf), aber **DMS immer normal** → kein Alarm'
      ]
    }
  },

  // Ohne Handy-Zuteilung (kein Netz, kein Handy): nach dem Vornamen
  ohneNetzRegel: 'Vorname beginnt mit A bis L → Fall A · sonst Fall B',

  /* ---------- Fertig-Check: 3 Fragen zum eigenen Fall (alle richtig → Team-Suche) ---------- */
  fertigCheck: {
    A: [
      { frage: 'Mia sagt: „In meinen Fingern krabbeln ganz viele Ameisen.“ Was ist gestört?',
        antworten: ['die Sensibilität', 'die Motorik', 'die Durchblutung'], richtig: 0,
        erklaerung: 'Krabbeln wie Ameisen = **Kribbeln** → die Sensibilität ist gestört. Das ist ein Alarmzeichen.' },
      { frage: 'Mia war mit ihrem Vater auf dem Balkon. **Beide** Hände sind kühl. Wie bewerten Sie das?',
        antworten: ['normal – im Seitenvergleich gibt es keinen Unterschied', 'Alarmzeichen – die Durchblutung ist gestört', 'Alarmzeichen – die Sensibilität ist gestört'], richtig: 0,
        erklaerung: 'Immer im **Seitenvergleich** prüfen: Ist die gesunde Hand genauso kühl, kommt es von der Kälte – kein Alarmzeichen.' },
      { frage: 'Bei Mia gibt es Alarmzeichen. Wie lagern Sie den Arm, bis die Ärztin kommt?',
        antworten: ['auf Herzhöhe – nicht höher', 'so hoch wie möglich', 'nach unten hängen lassen'], richtig: 0,
        erklaerung: 'Bei Alarmzeichen den Arm **auf Herzhöhe** lagern – liegt er höher, fließt noch weniger Blut hinein. Sofort melden, den Gips nicht selbst öffnen.' }
    ],
    B: [
      { frage: 'Ab welcher Uhrzeit müssen Sie bei Frau Kern handeln?',
        antworten: ['um 00:00 Uhr', 'um 22:00 Uhr', 'um 03:00 Uhr'], richtig: 0,
        erklaerung: 'Um **00:00 Uhr**: Finger dick, blass, kühler als rechts, Nagel 4 s, Finger kaum beweglich, Kribbeln. Um 22:00 Uhr sind **beide** Hände kühl (Fenster offen) – im Seitenvergleich normal.' },
      { frage: 'Frau Kern sagt um 00:00 Uhr: „Ach, das geht schon. Ich will Sie nicht stören.“ Was zählt?',
        antworten: ['die DMS-Befunde – sie zeigen Alarm', 'ihre Aussage – sie sagt, es geht', 'die Uhrzeit – nachts wartet man bis morgen'], richtig: 0,
        erklaerung: 'Manche Menschen **verharmlosen** ihre Beschwerden. Entscheidend sind die **Befunde**: Sie zeigen Alarmzeichen → sofort handeln.' },
      { frage: 'Herr Weber klagt laut über Juckreiz und will sofort den Arzt. Seine DMS sind normal. Wie bewerten Sie das?',
        antworten: ['kein Alarmzeichen – Frau Kern ist dringender', 'Alarmzeichen – er klagt am meisten', 'Alarmzeichen – Juckreiz zeigt eine Durchblutungsstörung'], richtig: 0,
        erklaerung: 'Juckreiz unter dem Gips ist unangenehm, aber **kein Alarmzeichen**. Wer am lautesten klagt, ist nicht automatisch der dringendste Fall.' }
    ]
  },

  /* ---------- AB 2: Venn-Diagramm (gleiche Aussagen wie auf AB 2) ----------
     wo: m = nur Mia, k = nur Frau Kern, b = beide. Muss zu VENN_LOESUNG im Worker passen (Reihenfolge = Nummern).
     Regel für eindeutige Aussagen: entweder ein Merkmal aus dem Fall – oder eine Regel für alle mit Gips (→ beide). */
  venn: {
    felder: { m: 'nur Mia', b: 'beide', k: 'nur Frau Kern' },
    tipp: '**Tipp:** Regeln zur Pflege mit Gips gelten für **jeden** Menschen mit Gips – also für **beide**, auch wenn sie im Fall nicht vorkommen.',
    aussagen: [
      { nr: 1, wo: 'b', text: 'Die frische Gipsschiene ca. 24 Stunden trocknen lassen – nicht zudecken.' },
      { nr: 2, wo: 'm', text: 'Die Eltern beraten: Worauf achten sie zu Hause?' },
      { nr: 3, wo: 'b', text: 'Ohne Alarmzeichen: den Arm hochlagern – gegen die Schwellung.' },
      { nr: 4, wo: 'k', text: 'Diagnose: distale Radiusfraktur – die Speiche ist nahe am Handgelenk gebrochen.' },
      { nr: 5, wo: 'b', text: 'Nichts in den Gips stecken – auch nicht zum Kratzen.' },
      { nr: 6, wo: 'm', text: 'Sagt: „In meinen Fingern krabbeln ganz viele Ameisen.“' },
      { nr: 7, wo: 'b', text: 'DMS regelmäßig kontrollieren – im Seitenvergleich.' },
      { nr: 8, wo: 'k', text: 'Verharmlost Beschwerden: „Ich will Sie nicht stören.“' },
      { nr: 9, wo: 'm', text: 'Die Knochenhaut ist erhalten (Grünholzfraktur).' },
      { nr: 10, wo: 'k', text: 'Ist im Bad gestürzt: Sturzrisiko neu einschätzen, z. B. Haltegriffe, Licht in der Nacht.' },
      { nr: 11, wo: 'b', text: 'Die Finger oft bewegen.' },
      { nr: 12, wo: 'm', text: 'Ein Elternteil bleibt über Nacht dabei.' },
      { nr: 13, wo: 'b', text: 'Den Gips trocken halten und beim Waschen schützen.' },
      { nr: 14, wo: 'k', text: 'Schätzt ihre Schmerzen mit einer Zahl von 0 bis 10 ein (NRS).' },
      { nr: 15, wo: 'b', text: 'Ein Gips aus Kunststoff ist leichter – gut für Kinder und für ältere Menschen.' },
      { nr: 16, wo: 'b', text: 'Bei Alarmzeichen den Arm auf Herzhöhe lagern – nicht höher.' }
    ]
  },

  /* ---------- AB 1, Etappe 2: Ziel-Quiz, Teil 1 – A1 und B1 (wie auf AB 1, Seite 2) ----------
     Jede Person trägt BEIDE Fälle am eigenen Handy ein. Lösung: A1B1_LOESUNG im Worker (Test prüft die Gleichheit).
     wer: 💬 Mia sagt · 👨 Vater sagt · 👀 Sie sehen/prüfen · dms: D, M, S, Sch oder – · alarm: true/false */
  a1: [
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
  ],
  a1Buchstaben: ['D', 'M', 'S', 'Sch', '–'],
  b1: {
    kern: [
      { zeit: '20:00', befund: 'Finger rosig, warm wie rechts. Nagel nach 1 s rosa. Bewegt und spürt alle Finger.', sagt: '„Alles gut, danke. Schmerzen 3 von 10.“', alarm: false },
      { zeit: '22:00', befund: 'Das Fenster ist offen. **Beide** Hände sind kühl. Nagel nach 2 s rosa. Bewegt und spürt alle Finger.', sagt: '„Ein bisschen frisch hier. 3 von 10.“', alarm: false },
      { zeit: '00:00', befund: 'Finger **dick**, **blass**, **kühler als rechts**. Nagel **erst nach 4 s** rosa. **Bewegt die Finger kaum.**', sagt: '„Mein **Daumen kribbelt**. Ach, das geht schon. Ich will Sie nicht stören. Vielleicht 4 von 10.“', alarm: true },
      { zeit: '01:00', befund: '(nach Ihren Maßnahmen) Finger rosig, warm wie rechts. Nagel nach 2 s rosa. Bewegt und spürt alle Finger.', sagt: '„Das Kribbeln ist weg. 2 von 10.“', alarm: false }
    ],
    weber: [
      { zeit: '20:30', befund: 'Finger rosig, warm wie links. Nagel nach 1 s rosa. Bewegt und spürt alle Finger.', sagt: '„Dieser Gips juckt fürchterlich! Ich halte das nicht aus! 2 von 10.“', alarm: false },
      { zeit: '23:00', befund: 'Befund wie um 20:30 Uhr.', sagt: '„Der Gips ist so schwer. So kann ich nicht schlafen. Holen Sie sofort den Arzt!“', alarm: false },
      { zeit: '02:00', befund: 'Befund wie um 20:30 Uhr.', sagt: '„Jetzt muss ich auch noch auf die Toilette. Und der Gips stört!“', alarm: false }
    ]
  },

  /* ---------- AB 1, Etappe 2: Ziel-Quiz, Teil 2 – Handeln-Check (Inhalt von A2/B2, das Handy kann die Schreibaufgaben nicht prüfen) ----------
     Jede Person beantwortet alle 5 Fragen (Reihenfolge und Antworten gemischt). Jede falsche Antwort kostet 5 Punkte.
     Kennungen (id) müssen zu QUIZ_FRAGEN im Worker passen. richtig = Index der richtigen Antwort. */
  handeln: [
    { id: 'h1', frage: 'Mias Vater sagt: **„Kinder übertreiben doch immer. Das ist bestimmt nichts.“** Was ist richtig?',
      antworten: ['Das stimmt nicht: Mia hat Alarmzeichen. Ihre Beschwerden ernst nehmen und sofort melden.', 'Das stimmt: Kinder übertreiben oft – man kann abwarten.', 'Das stimmt: Man kontrolliert erst am nächsten Morgen wieder.'], richtig: 0,
      erklaerung: 'Kinder beschreiben Beschwerden mit eigenen Worten („Ameisen“). Zusammen mit den Befunden sind das **Alarmzeichen** → sofort melden.' },
    { id: 'h2', frage: 'Frau Kern sagt um 00:00 Uhr: **„Ich will Sie nicht stören.“** Ihre Finger sind dick, blass und kühl. Was tun Sie?',
      antworten: ['Sofort die Ärztin oder den Arzt informieren – die Befunde zählen.', 'Nichts – sie sagt ja, es geht.', 'Bis zur Frühschicht warten.'], richtig: 0,
      erklaerung: 'Nicht die Aussage, sondern die **Befunde** entscheiden. Alarmzeichen → sofort melden.' },
    { id: 'h3', frage: 'Es gibt Alarmzeichen unter dem Gips. Wie lagern Sie den Arm, bis die Ärztin kommt?',
      antworten: ['auf Herzhöhe – nicht höher', 'so hoch wie möglich', 'nach unten hängen lassen'], richtig: 0,
      erklaerung: 'Ohne Alarmzeichen: hochlagern gegen die Schwellung. Bei Alarmzeichen: **auf Herzhöhe** – liegt der Arm höher, fließt noch weniger Blut hinein.' },
    { id: 'h4', frage: 'Der Gips drückt, die Finger werden dicker. Darf die Pflegefachperson den Gips selbst öffnen?',
      antworten: ['Nein – lockern oder spalten nur nach ärztlicher Anordnung.', 'Ja – sofort aufschneiden.', 'Ja – mit einer Schere etwas lockern.'], richtig: 0,
      erklaerung: 'Den Gips **nicht selbst öffnen**. Sofort melden – lockern oder spalten nur nach Anordnung.' },
    { id: 'h5', frage: 'Mia hat eine **Grünholzfraktur**, Frau Kern eine **distale Radiusfraktur**. Was stimmt?',
      antworten: ['Bei der Grünholzfraktur bleibt die Knochenhaut erhalten – das gibt es nur bei Kindern.', 'Die distale Radiusfraktur gibt es nur bei Kindern.', 'Bei der Grünholzfraktur ist der Oberarm gebrochen.'], richtig: 0,
      erklaerung: 'Grünholzfraktur: Die Knochenhaut bleibt erhalten – wie bei einem grünen Zweig, nur bei Kindern. Distale Radiusfraktur: Bruch der Speiche nahe am Handgelenk, typisch bei Älteren.' }
  ],
  fehlerPunkte: 5,


  /* ---------- Bonus-Etappe Wortgitter ---------- */
  wortgitter: {
    titel: 'Bonus-Etappe Wortgitter',
    groesse: 14,
    // Zeitbonus (wie BONUS_S / BONUS_PRO_S im Worker): 1 Punkt je 45 Sekunden unter 15 Minuten
    bonusMinuten: 15,
    bonusProSekunden: 45,
    wortPunkte: 5,
    // Großbuchstaben ohne Umlaute – müssen zu WOERTER im Worker passen
    woerter: ['DURCHBLUTUNG', 'MOTORIK', 'KRIBBELN', 'TAUBHEIT', 'NAGELBETT', 'FINGER', 'SCHWELLUNG', 'DRUCK',
      'GIPS', 'SCHIENE', 'SCHLINGE', 'HOCHLAGERN', 'SPEICHE', 'RADIUS', 'PERIOST', 'ALARM'],
    anleitung: '**Sie suchen zusammen** – jede Person auf dem eigenen Handy. Was Ihr Team-Partner findet, wird auch bei Ihnen markiert (orange). Sprechen Sie sich ab, wer wo sucht! **So markieren Sie ein Wort:** über das Wort wischen – oder alle Buchstaben nacheinander antippen – oder nur den ersten und den letzten Buchstaben antippen.',
    // Training vor dem Spiel: kleines Gitter mit 4 Tieren, 2 waagerecht (→) und 2 senkrecht (↓) (Reihenfolge = Reihenfolge im Training).
    // richtung = Index in RICHTUNGEN (duett.js): 0 →, 1 ↓. Jedes Wort steht genau einmal im Gitter.
    uebung: {
      einleitung: 'Zuerst ein kurzes **Training**: Finden Sie 4 Tiere. So lernen Sie, wie man ein Wort markiert. **Das Spiel startet, sobald jede Person in Ihrem Team das Training geschafft hat.**',
      gitter: ['KUHBRT', 'HZMAUS', 'UPEQFN', 'NLSWTD', 'DGEOJV', 'XCLYIP'],
      woerter: [
        { wort: 'KUH', richtung: 0, pfeil: '→', text: 'von links nach rechts' },
        { wort: 'HUND', richtung: 1, pfeil: '↓', text: 'von oben nach unten' },
        { wort: 'MAUS', richtung: 0, pfeil: '→', text: 'von links nach rechts' },
        { wort: 'ESEL', richtung: 1, pfeil: '↓', text: 'von oben nach unten' }
      ]
    },
    // Nur 2 Richtungen: duett.js baut das Gitter mit 8 Wörtern → und 8 Wörtern ↓ (nichts rückwärts, nichts schräg)
    richtungen: '**Die Wörter stehen nur in 2 Richtungen:** von links nach rechts (→) oder von oben nach unten (↓). Die Hälfte steht waagerecht, die Hälfte senkrecht.',
    punkteRegel: 'Sie haben so viel Zeit, wie Sie möchten. Jedes Wort, das jemand im Team findet, bringt **5 Punkte** (16 Wörter = 80 Punkte). Ihr Team ist fertig, wenn alle 16 Wörter gefunden sind. **Zeitbonus:** Ist Ihr Team in weniger als 15 Minuten fertig, gibt es bis zu 20 Extrapunkte – je schneller, desto mehr.'
  },

  /* ---------- Wortgitter auf AB 2 (Papier, für die Schnellen) ----------
     Eigene Begriffe aus AB 2 – nicht dieselben wie im Wortgitter am Handy. Nur → und ↓ (je die Hälfte).
     Großbuchstaben ohne Umlaute. Das Gitter baut werkzeuge/w6_wortgitter_papier.js (fester Startwert). */
  wortgitterPapier: {
    groesse: 14,
    woerter: ['KNOCHENHAUT', 'STURZRISIKO', 'HALTEGRIFF', 'SCHMERZEN', 'KUNSTSTOFF', 'HANDGELENK', 'TRAMPOLIN', 'TROCKNEN',
      'ZUDECKEN', 'DIAGNOSE', 'UNTERARM', 'WASCHEN', 'KRATZEN', 'BEWEGEN', 'AMEISEN', 'ELTERN']
  },

  /* ---------- Bonus-Etappe Skalen-Sprint ---------- */
  sprint: {
    titel: 'Bonus-Etappe Skalen-Sprint',
    anleitung: 'Welche Schmerzskala passt? Tippen Sie so schnell wie möglich. Jede richtige Antwort: 100 Punkte + Tempo-Bonus. Danach rechnen Sie zweimal mit der KUSS. Für die Gesamtwertung zählt der Durchschnitt der besten Werte in Ihrem Team ÷ 15 – also bis zu **100 Rallye-Punkte**. Spielen Sie beide!',
    skalen: [
      { id: 'nrs', text: 'NRS (0–10)', info: 'Numerische Rating-Skala: Die Person sagt eine Zahl von 0 bis 10.' },
      { id: 'smiley', text: 'Smiley-Skala', info: 'Gesichter von fröhlich bis traurig – ab etwa 3–4 Jahren.' },
      { id: 'kuss', text: 'KUSS', info: 'Kindliche Unbehagens- und Schmerzskala: Fremdeinschätzung bei Neugeborenen und Kleinkindern.' },
      { id: 'besd', text: 'BESD', info: 'Beurteilung von Schmerzen bei Demenz: Fremdeinschätzung, wenn die Person nicht mehr Auskunft geben kann.' }
    ],
    karten: [
      { person: 'Herr Yilmaz, 45 Jahre, nach einer Operation am Bein. Er kann gut Auskunft geben.', richtig: 'nrs',
        erklaerung: 'Erwachsene, die Auskunft geben können: Selbsteinschätzung, z. B. mit der NRS.' },
      { person: 'Leon, 8 Monate, nach einer Operation.', richtig: 'kuss',
        erklaerung: 'Säuglinge können nicht sagen, wie weh es tut → Fremdeinschätzung mit der KUSS.' },
      { person: 'Tim, 4 Jahre, hat sich den Arm gebrochen.', richtig: 'smiley',
        erklaerung: 'Ab etwa 3–4 Jahren können Kinder auf Gesichter zeigen → Smiley-Skala.' },
      { person: 'Herr Abel, 86 Jahre, schwere Demenz. Er kann nicht mehr sagen, wie stark der Schmerz ist.', richtig: 'besd',
        erklaerung: 'Demenz und keine Auskunft mehr möglich → Fremdeinschätzung mit der BESD.' },
      { person: 'Frau Kern, 72 Jahre, wach und orientiert.', richtig: 'nrs',
        erklaerung: 'Erwachsene, die Auskunft geben können: Selbsteinschätzung mit der NRS.' },
      { person: 'Ella, 2 Jahre, nach einer Operation.', richtig: 'kuss',
        erklaerung: 'Kleinkind, das noch nicht einschätzen kann → KUSS.' },
      { person: 'Frau Brandt, 84 Jahre, leichte Demenz. Sie kann gut sprechen und auf Bilder zeigen.', richtig: 'smiley',
        erklaerung: 'Achtung Falle! Bei leichter Demenz hat die **Selbsteinschätzung Vorrang** – z. B. mit Gesichtern. BESD erst, wenn sie keine Auskunft mehr geben kann.' },
      { person: 'Sophie, 5 Jahre, hat Bauchschmerzen.', richtig: 'smiley',
        erklaerung: 'Ab etwa 3–4 Jahren: Smiley-Skala.' }
    ],
    punkteRichtig: 100,
    tempoBonusMax: 50,          // 50 Punkte bei sofortiger Antwort, je Sekunde 10 weniger
    // KUSS-Rechner (Pflegias Bd. 1 S. 730): 5 Merkmale je 0–2 Punkte, Therapiebedarf ab 4 Punkten
    kuss: {
      merkmale: [
        { name: 'Weinen', stufen: ['gar nicht', 'Stöhnen, Jammern, Wimmern', 'Schreien'] },
        { name: 'Gesichtsausdruck', stufen: ['entspannt, lächelnd', 'Mund verzerrt', 'Mund und Augen grimassieren'] },
        { name: 'Rumpfhaltung', stufen: ['neutral', 'unstet', 'Aufbäumen, Krümmen'] },
        { name: 'Beinhaltung', stufen: ['neutral', 'strampelnd, tretend', 'an den Körper gezogen'] },
        { name: 'Motorische Unruhe', stufen: ['nicht vorhanden', 'mäßig', 'ruhelos'] }
      ],
      grenze: 4,
      faelle: [
        { text: 'Leon, 8 Monate, 2 Stunden nach der Operation: Er **wimmert** leise. Sein **Mund ist verzerrt**. Sein Rumpf ist **unstet**. Er **zieht die Beine an den Körper**. Er ist **mäßig** unruhig.',
          werte: [1, 1, 1, 2, 1] },
        { text: 'Ella, 2 Jahre, am Abend nach der Operation: Sie **weint nicht**. Ihr Gesicht ist **entspannt**. Der Rumpf ist **neutral**. Sie **strampelt** mit den Beinen. Sie ist **mäßig** unruhig.',
          werte: [0, 0, 0, 1, 1] }
      ],
      punkteMerkmal: 20,
      punkteEntscheidung: 50
    }
  },

  phasenNamen: {
    arbeitet: 'arbeitet allein', wartet: 'wartet auf ein Team', treffen: 'setzen sich zusammen', erklaeren: 'Etappe 1 · Fälle erklären',
    quiz: 'Etappe 2 · A1 und B1', check: 'Etappe 2 · Handeln-Check', ziel: 'am Etappenziel',
    venn: 'AB 2 · Venn-Diagramm', ziel2: 'AB 2 geschafft', ab2: 'AB 2 · sucht das Team', ab2pool: 'AB 2 · wartet auf Zuteilung'
  },

  // AB 2: Texte für die Team-Suche (gleiches Team wie bei AB 1)
  ab2: {
    titel: 'Kind oder alter Mensch? Zwei Brüche im Vergleich',
    anmelden: 'Heute ist <b>AB 2</b>: Sie arbeiten wieder im <b>2er-Team</b> – am besten mit Ihrem Team-Partner aus AB 1. Dafür braucht das Handy Ihren Namen.',
    suchen: 'Setzen Sie sich zu Ihrem **Team-Partner aus AB 1**. Den Namen finden Sie **oben auf AB 1** (Feld „Team-Partner“). Tragen Sie ihn auch oben auf AB 2 ein.',
    weiter: 'Sie arbeiten im **selben Team wie bei AB 1** weiter.'
  },

  // Wörterhilfe (am Handy: beim Alleinarbeiten und beim Venn-Diagramm)
  woerterhilfe: [
    ['Grünholzfraktur', 'Bruch bei Kindern, die Knochenhaut bleibt ganz'],
    ['distale Radiusfraktur', 'Speiche nahe am Handgelenk gebrochen'],
    ['Gipsschiene', 'Gips, der den Arm nicht ganz umschließt'],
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
    ['Venn-Diagramm', 'zwei Kreise, die sich überschneiden'],
    ['Etappe', 'ein Teil eines Rennens']
  ],

  // Teile der Gesamtwertung (Rallye-Punkte, je bis zu 100)
  punkteTeile: {
    ziel: { name: 'Etappenziel', kurz: '🏁' },
    venn: { name: 'AB 2 · Venn-Diagramm', kurz: '🔵' },
    gitter: { name: 'Wortgitter', kurz: '🔤' },
    sprint: { name: 'Skalen-Sprint', kurz: '⚡' }
  }
};
