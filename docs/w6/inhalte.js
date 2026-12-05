/* ==========================================================================
   TEXTE Woche 6 – Duett-Rennen „Zwei Brüche, ein Gips“
   Passend zum AB TB2_W6_KB1_AB1_DMS_Gipspflege (Fall A Mia, Fall B Frau Kern).
   **fett** wird fett gedruckt. Kennungen (id) nicht ändern – der Server kennt sie.
   Fachquellen: Pflegias Bd. 2 S. 353–355 (Gips), 474–475 (Frakturen, DMS),
   Bd. 1 S. 729–731 (Schmerzskalen, KUSS, BESD).
   ========================================================================== */
var W6 = {

  titel: 'Zwei Brüche, ein Gips',
  untertitel: 'KB I · Duett-Rennen',

  faelle: {
    A: {
      kurz: 'Fall A – Mia (7 Jahre)',
      farbe: '#2E75B6',
      ort: 'links auf Seite 1',
      auftrag: 'Bearbeiten Sie auf Seite 1 **nur Fall A** (links): **A1** und **A2**. Die DMS-Karte oben hilft Ihnen.',
      zusammenfassung: 'Mia, 7 Jahre, Grünholzfraktur am rechten Unterarm, frische Gipsschiene, eine Nacht auf der Kinderstation. Am Abend erzählt sie: „Meine Finger sind wie eingeschlafen“ und „Der Gips drückt, es tut immer mehr weh.“',
      leitfragen: [
        'Wer ist Mia? Was ist eine **Grünholzfraktur**?',
        'Welche Sätze von Mia sind **normal**, welche sind **Alarmzeichen**? Warum?',
        'Was antworten Sie Mias Vater? Was tun Sie jetzt?'
      ],
      checkliste: [
        'Mia (7): **Grünholzfraktur** – der Knochen ist gebrochen, die Knochenhaut bleibt erhalten',
        '„Finger wie eingeschlafen, es pikst“ = **Kribbeln/Taubheit** (Sensibilität) → **Alarm**',
        '„Der Gips drückt, es tut immer mehr weh“ = **zunehmender Schmerz, Druck** → **Alarm**',
        '„wackeln“ und „kitzelt“ = **normal** (Motorik und Sensibilität in Ordnung)',
        'Vater: Aussage **falsch** – Klagen ernst nehmen, **sofort melden**, Gips nicht selbst öffnen'
      ]
    },
    B: {
      kurz: 'Fall B – Frau Kern (72 Jahre)',
      farbe: '#C55A11',
      ort: 'rechts auf Seite 1',
      auftrag: 'Bearbeiten Sie auf Seite 1 **nur Fall B** (rechts): **B1** und **B2**. Die DMS-Karte oben hilft Ihnen.',
      zusammenfassung: 'Frau Kern, 72 Jahre, lebt im Pflegeheim, distale Radiusfraktur links nach einem Sturz auf die Hand, frische Gipsschiene. DMS-Kontrollen um 17, 19 und 21 Uhr – um 21 Uhr: Finger dick, blass und kühl, Nagel erst nach 4 Sekunden rosa, Kribbeln, „Der Gips drückt!“',
      leitfragen: [
        'Wer ist Frau Kern? Was ist eine **distale Radiusfraktur**?',
        'Welche Kontrolle ist **normal**, ab wann gibt es ein **Alarmzeichen**? Welche Befunde zeigen das?',
        'Was tun Sie um 21 Uhr?'
      ],
      checkliste: [
        'Frau Kern (72): **distale Radiusfraktur** – Bruch der Speiche nahe am Handgelenk, nach Sturz auf die Hand',
        '17 Uhr und 19 Uhr: **normal**',
        '21 Uhr: **Alarm** – Finger dick, blass, kühl; Nagel erst nach 4 s rosa; bewegt die Finger kaum; Kribbeln; Gips drückt',
        'Maßnahmen: **sofort melden**, Gips **nicht selbst öffnen**, Arm **hochlagern**',
        'DMS **engmaschig** kontrollieren und **dokumentieren**'
      ]
    }
  },

  // Ohne Handy-Zuteilung (kein Netz, kein Handy): nach dem Vornamen
  ohneNetzRegel: 'Vorname beginnt mit A bis L → Fall A · sonst Fall B',

  /* ---------- Fertig-Check: 3 Fragen zum eigenen Fall (alle richtig → Warteschlange) ---------- */
  fertigCheck: {
    A: [
      { frage: 'Mia sagt: „Meine Finger sind wie eingeschlafen.“ Was ist gestört?',
        antworten: ['die Sensibilität', 'die Motorik', 'die Durchblutung'], richtig: 0,
        erklaerung: '„Eingeschlafen“ heißt Kribbeln oder Taubheit. Das zeigt eine Störung der **Sensibilität** – ein Alarmzeichen.' },
      { frage: 'Mia sagt: „Ich kann mit allen Fingern wackeln!“ Wie bewerten Sie das?',
        antworten: ['normal – die Motorik ist in Ordnung', 'Alarmzeichen – die Motorik ist gestört', 'Alarmzeichen – die Durchblutung ist gestört'], richtig: 0,
        erklaerung: 'Wackeln = Finger bewegen. Die **Motorik** ist in Ordnung.' },
      { frage: 'Mias Vater: „Kinder übertreiben doch immer.“ Was ist richtig?',
        antworten: ['Mias Klagen ernst nehmen und sofort melden', 'bis morgen früh abwarten', 'den Gips selbst ein bisschen aufschneiden'], richtig: 0,
        erklaerung: 'Kinder beschreiben Beschwerden mit eigenen Worten. Kribbeln und zunehmender Schmerz sind **Alarmzeichen** → sofort melden. Den Gips **nicht selbst öffnen**.' }
    ],
    B: [
      { frage: 'Ab welcher Kontrolle hat Frau Kern ein Alarmzeichen?',
        antworten: ['um 21 Uhr', 'um 17 Uhr', 'um 19 Uhr'], richtig: 0,
        erklaerung: 'Um 17 und 19 Uhr ist alles normal. Um **21 Uhr** sind die Finger dick, blass und kühl, der Nagel bleibt lange weiß, es kribbelt.' },
      { frage: 'Um 21 Uhr wird der Nagel erst nach 4 Sekunden wieder rosa. Was ist gestört?',
        antworten: ['die Durchblutung', 'die Motorik', 'die Sensibilität'], richtig: 0,
        erklaerung: 'Nagelbettprobe: Normal ist der Nagel nach ca. 2 Sekunden wieder rosa. 4 Sekunden → **Durchblutung** gestört.' },
      { frage: 'Was tun Sie um 21 Uhr zuerst?',
        antworten: ['sofort die Pflegefachkraft bzw. Ärztin informieren', 'den Gips selbst öffnen', 'bis zur nächsten Kontrolle warten'], richtig: 0,
        erklaerung: 'Bei Alarmzeichen **sofort melden**. Den Gips nicht selbst öffnen, den Arm hochlagern, DMS engmaschig kontrollieren, dokumentieren.' }
    ]
  },

  /* ---------- Ziel-Quiz: Fragen zum Fall der Partnerin / des Partners + 1 Gipsfrage ---------- */
  // Wer Fall A bearbeitet hat, bekommt die Fragen zu Fall B (fallB) – und umgekehrt.
  zielQuiz: {
    fallA: [
      { id: 'za1', frage: 'Mia sagt: „Meine Finger sind wie eingeschlafen.“ Das ist …',
        antworten: ['ein Alarmzeichen: Die Sensibilität ist gestört.', 'normal nach einem Bruch.', 'ein Zeichen für eine gestörte Motorik.'], richtig: 0,
        erklaerung: 'Kribbeln/Taubheit = Sensibilität gestört → Alarmzeichen, sofort melden.' },
      { id: 'za2', frage: 'Was ist eine Grünholzfraktur?',
        antworten: ['Der Knochen ist gebrochen, die Knochenhaut bleibt erhalten – nur bei Kindern.', 'Ein Bruch der Speiche nahe am Handgelenk.', 'Ein offener Bruch mit Wunde.'], richtig: 0,
        erklaerung: 'Grünholzfraktur: Knochenhaut (Periost) bleibt erhalten – wie bei einem grünen Zweig. Nur im Kindesalter.' },
      { id: 'za3', frage: 'Mias Vater: „Kinder übertreiben doch immer.“ Die Aussage ist …',
        antworten: ['falsch: Klagen ernst nehmen und sofort melden.', 'richtig: Man kann bis morgen warten.', 'richtig: Man sollte den Gips lockern.'], richtig: 0,
        erklaerung: 'Kribbeln und zunehmender Schmerz sind Alarmzeichen. Pflegende nehmen Kinder ernst und melden sofort.' }
    ],
    fallB: [
      { id: 'zb1', frage: 'Frau Kern: Welche DMS-Kontrolle zeigt ein Alarmzeichen?',
        antworten: ['21 Uhr', '17 Uhr', '19 Uhr'], richtig: 0,
        erklaerung: 'Um 21 Uhr: Finger dick, blass, kühl; Nagel 4 s; Finger kaum beweglich; Kribbeln; Gips drückt.' },
      { id: 'zb2', frage: 'Welcher Befund von 21 Uhr zeigt eine gestörte Durchblutung?',
        antworten: ['Der Nagel wird erst nach 4 Sekunden wieder rosa.', '„Mein Daumen kribbelt.“', 'Sie bewegt die Finger kaum.'], richtig: 0,
        erklaerung: 'Nagelbettprobe = Durchblutung. Kribbeln = Sensibilität, Finger bewegen = Motorik.' },
      { id: 'zb3', frage: 'Was ist eine distale Radiusfraktur?',
        antworten: ['Ein Bruch der Speiche nahe am Handgelenk.', 'Ein Bruch, bei dem die Knochenhaut erhalten bleibt.', 'Ein Bruch des Oberarms.'], richtig: 0,
        erklaerung: 'Radius = Speiche. Distal = weit weg vom Rumpf, also nahe am Handgelenk. Typisch nach einem Sturz auf die ausgestreckte Hand.' }
    ],
    gips: [
      { id: 'zg1', frage: 'Die Gipsschiene ist ganz frisch. Was ist richtig?',
        antworten: ['Frei liegen und trocknen lassen – nicht zudecken.', 'Mit einer warmen Decke zudecken.', 'Gleich mit Wasser sauber machen.'], richtig: 0,
        erklaerung: 'Gips braucht ca. 24 Stunden zum Aushärten. Er liegt frei und wird nicht zugedeckt.' },
      { id: 'zg2', frage: 'Unter dem Gips juckt es. Was raten Sie?',
        antworten: ['Nichts in den Gips stecken – auch nicht zum Kratzen.', 'Vorsichtig mit einer Stricknadel kratzen.', 'Etwas Wasser in den Gips gießen.'], richtig: 0,
        erklaerung: 'Gegenstände im Gips können die Haut verletzen. Gips trocken halten. Starker Druck oder Schmerz → melden.' }
    ]
  },
  strafeSekunden: 30,

  /* ---------- Bonus Level 1: Wortgitter-Duell ---------- */
  wortgitter: {
    titel: 'Wortgitter-Duell',
    groesse: 14,
    // Zeitbonus (wie BONUS_S / BONUS_PRO_S im Worker): 1 Punkt je 6 Sekunden unter 15 Minuten
    bonusMinuten: 15,
    bonusProSekunden: 6,
    // Großbuchstaben ohne Umlaute – müssen zu WOERTER im Worker passen
    woerter: ['DURCHBLUTUNG', 'MOTORIK', 'KRIBBELN', 'TAUBHEIT', 'NAGELBETT', 'FINGER', 'SCHWELLUNG', 'DRUCK',
      'GIPS', 'SCHIENE', 'SCHLINGE', 'HOCHLAGERN', 'SPEICHE', 'RADIUS', 'PERIOST', 'ALARM'],
    anleitung: '**Jede Person findet alle 16 Wörter selbst** – auf dem eigenen Handy. Was Ihr Duett findet, sehen Sie nicht; Sie sehen nur, wie viele Wörter es schon hat. **Tippen Sie den ersten und den letzten Buchstaben** eines Wortes an.',
    // Training vor dem Spiel: kleines Gitter mit 8 Tieren, eins in jeder Richtung (Reihenfolge = Reihenfolge im Training).
    // richtung = Index in RICHTUNGEN (duett.js): 0 →, 1 ↓, 2 ↘, 3 ↗, 4 ←, 5 ↑, 6 ↖, 7 ↙. Jedes Wort steht genau einmal im Gitter.
    uebung: {
      einleitung: 'Zuerst ein kurzes **Training**: Finden Sie 8 Tiere – jedes steht in einer anderen Richtung. So lernen Sie alle 8 Richtungen kennen. **Das Spiel startet, sobald jede Person in Ihrem Duett das Training geschafft hat.**',
      gitter: ['SUAMKUH', 'ZHDZEJB', 'HBATKLV', 'UENSWEP', 'NEFOESK', 'DJLFDEZ', 'ZFGZAXZ'],
      woerter: [
        { wort: 'KUH', richtung: 0, pfeil: '→', text: 'ganz normal: von links nach rechts' },
        { wort: 'HUND', richtung: 1, pfeil: '↓', text: 'von oben nach unten' },
        { wort: 'MAUS', richtung: 4, pfeil: '←', text: '**rückwärts:** von rechts nach links' },
        { wort: 'ESEL', richtung: 5, pfeil: '↑', text: '**von unten nach oben**' },
        { wort: 'HASE', richtung: 2, pfeil: '↘', text: 'schräg nach rechts unten' },
        { wort: 'ENTE', richtung: 3, pfeil: '↗', text: 'schräg nach rechts oben' },
        { wort: 'WOLF', richtung: 7, pfeil: '↙', text: '**schräg rückwärts:** nach links unten' },
        { wort: 'AFFE', richtung: 6, pfeil: '↖', text: '**schräg rückwärts:** nach links oben' }
      ]
    },
    // Die 8 Richtungen. duett.js baut das Gitter so, dass höchstens 2 Wörter → stehen und mehr als die Hälfte ← ↑ ↖ ↗ ↙
    richtungen: '**Achtung: Die Wörter stehen in 8 Richtungen.** Nur wenige stehen ganz normal von links nach rechts (→). **Mehr als die Hälfte steht rückwärts** (von rechts nach links ←) **oder von unten nach oben** (↑) – oder schräg in alle vier Richtungen (↗ ↘ ↙ ↖).',
    rueckwaertsBeispiel: 'Beispiel rückwärts: Im Gitter steht **M R A** – von rechts nach links gelesen heißt das **ARM**.',
    punkteRegel: 'Sie haben so viel Zeit, wie Sie möchten. Ein Wort bringt Punkte (1 Punkt je Buchstabe), sobald jede Person im Duett es gefunden hat. Ihr Duett ist fertig, wenn jede Person alle 16 Wörter hat. **Zeitbonus:** Ist Ihr Duett in weniger als 15 Minuten fertig, gibt es Extrapunkte – je schneller, desto mehr (bis zu 150).'
  },

  /* ---------- Bonus Level 2: Skalen-Sprint ---------- */
  sprint: {
    titel: 'Skalen-Sprint',
    anleitung: 'Welche Schmerzskala passt? Tippen Sie so schnell wie möglich. Jede richtige Antwort: 100 Punkte + Tempo-Bonus. Danach rechnen Sie zweimal mit der KUSS. Ihre Punkte zählen für Ihr Duett.',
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
    arbeitet: 'arbeitet allein', wartet: 'wartet', treffen: 'treffen sich', erklaeren1: 'erklären Fall A',
    erklaeren2: 'erklären Fall B', papier: 'Seite 2', quiz: 'Ziel-Quiz', ziel: 'im Ziel'
  }
};
