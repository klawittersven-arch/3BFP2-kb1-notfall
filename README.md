# KB I – Notfallsituationen · Themenblock 2 (3BFP2)

Arbeitsblätter und Beamer-Stunde mit Smartphone-App für den Themenblock 2 „Notfallsituationen“ im Fach KB I
(generalistische Pflegeausbildung, 2. Ausbildungsjahr, Leitfall „Reanimation – und nicht nur ich war hilflos“).
Die Arbeitsblätter entstehen im Wechsel (Lohner / Klawitter); dieses Repository enthält bisher
- **Woche 1 (SW 6): „Wenn der Kreislauf kämpft – vom Ausgleich zur Schockspirale“** (90 min) –
  Beamer `beamer-w1.html`, Handy `w1.html`
- **Woche 2 (SW 7): „Schock ist nicht gleich Schock – vergleichen und nach Leitsymptom handeln“**
  (3 UStd. am Stück) – Beamer `beamer.html`, Handy `w2.html`

**Woche 6 (alte Planung, SW 11): „Zwei Brüche, ein Gips“ – Team-Rallye** (digitales Lerntempoduett: 2er-Teams gegen die Klasse, ohne Raumcode; AB 1 Pflicht, AB 2 Venn-Diagramm als Maximalplanung) – siehe [README_W6.md](README_W6.md) (Ordner `docs/w6/`).

**Neu ab KW 49 (TB 2 neu, Klassenarbeit 12.01.2027):** Handy-Übungen „Für die Schnellen“ zu den neuen Arbeitsblättern – siehe [README_TB2.md](README_TB2.md) (Ordner `docs/tb2/`).

## So läuft die Stunde

Der Laptop am Beamer führt wie eine Präsentation durch die Stunde: **eine Folie pro Unterrichtsabschnitt**,
unten rechts **„Weiter: …“**, links **„Zurück“**. Die Schülerinnen und Schüler scannen **einen** QR-Code am Beamer,
geben ihren Vornamen ein – und ihr Handy zeigt ab dann automatisch, was zur aktuellen Folie gehört
(Abstimmung, Gruppe, Expertentext, Übung, „Auf Papier“ …). Zwischen den Übungen springen können sie nicht.

| Adresse | wofür |
|---|---|
| https://klawittersven-arch.github.io/3BFP2-kb1-notfall/beamer.html | **Beamer** (Laptop) – „Neuen Raum starten“ |
| …/beamer.html?demo=1 | Probeansicht ohne Internet (erfundene Namen und Stimmen) |
| …/w2.html?raum=1234 | Handy – kommt über den QR-Code am Beamer (Raumcode steckt schon drin) |
| …/w2.html | Handy über den QR-Code auf Seite 1 des AB (Raumcode von Hand), falls der Beamer-QR nicht klappt |
| …/w2-transfer.html | Hausaufgabe: Selbstkontrolle (QR-Code im AB) |
| …/w2-nachlesen.html | Nachlesen nach der Stunde (QR-Code auf der letzten AB-Seite) |
| …/beamer-w1.html | **Beamer Woche 1** – „Neuen Raum starten“ (eigener Raumspeicher, unabhängig von Woche 2) |
| …/beamer-w1.html?demo=1 | Probeansicht Woche 1 (erfundene Namen, Stimmen und Fehler) |
| …/w1.html?raum=1234 · …/w1.html | Handy Woche 1 (QR-Code am Beamer bzw. auf Blatt 1 des AB) |

**Woche 1 – Nummerierung:** Jedes der beiden Arbeitsblätter beginnt bei AA1. Blatt 1 („Schock: Wie der Körper den
Blutdruck hält“): AA1 Frühzeichen markieren, AA2 a/b Regelkreis. Blatt 2 („Schock: Wenn der Ausgleich nicht mehr reicht“):
AA1 Schockformen, AA2 Schockspirale, AA3 a/b Früh-/Spätzeichen und Schockindex, AA4 neuer Fall (4.1–4.3, ohne Punkte auf
dem AB – die Punkte zählt das Bewertungsraster). In `docs/w1/inhalte_nachlesen.js` haben die Aufgaben von Blatt 2 eigene
Schlüssel (`Schockformen`, `Schockspirale`, `Schockindex`), angezeigt wird `nr` (AA1, AA2, AA3 b). Die Merksatz-Schlüssel
bleiben `aa1`–`aa4`; der Kastenname steht in `kasten` bzw. `merksatzTitel`. Am Beamer und am Handy heißen die Blätter nur
mit Titel (nicht „Arbeitsblatt 1/2“).

**Woche 1 – Häufige Fehler:** Auf den Folien zu AA1 (Frühzeichen markieren) und AA2 a (Regelkreis) von Blatt 1 sowie
AA2 (Schockspirale) und AA3 a (Früh- oder Spätzeichen?) von Blatt 2 zeigt der Beamer rechts die häufigsten Fehler beim
**ersten Versuch** (falsch markiert / übersehen / zu früh gewählt / Fehlerkarte / falsch zugeordnet).
Die Handys melden dafür nur Kennungen der Karten (z. B. `rf2`), keine Texte.

**Woche 1 – Schutz gegen Raten (wie im ILS):** Beim Markieren, bei den Ketten (Regelkreis, Schockspirale) und beim Quiz (Früh- oder Spätzeichen?)
gibt es **2 Leben ❤️❤️**: Jeder Fehler (falsche Karte, falsche Antwort, „Prüfen“ mit Fehlern) kostet eines. Beim 3. Fehler
kommt eine **Lesepause** (20 s, mit Hinweis, was man noch einmal lesen soll), danach beginnt die Aufgabe von vorn – am Beamer
steht dann „↻ neu“. Wer schneller antwortet, als man lesen kann (1 s + 0,15 s je Wort, höchstens 8 s; beim Markieren
höchstens 15 s), bekommt eine **Warnung** und die Antwort zählt nicht; nach 3 Warnungen 15 s Lesepause, dann geht es an
derselben Stelle weiter. Nach einer falschen Quiz-Antwort ist „Nächste Karte“ 4 s gesperrt (Erklärung lesen). Alle Werte und
Texte: `docs/w1/inhalte.js` → `allgemein.schutz`. Woche 2 ist davon nicht betroffen.

**Stunde fortsetzen (nicht fertig geworden):** Den Beamer mit `?weiter=<Folienkennung>` öffnen, z. B.
`…/beamer-w1.html?weiter=w1-aa1-merksatz` (oder `?weiter=9`, Nummer wie im Menü ☰). Neuen Raum starten, die SuS scannen
den QR-Code, dann auf der Willkommensfolie „Heute weiter bei Folie 9 …“ klicken (oder „Weiter“/Presenter) – die Handys
springen mit. Ohne Link geht es auch über ☰ → Folie wählen. Der Check-out zeigt dann nur die Entscheidungen „jetzt“.
Funktioniert für Woche 1 und Woche 2 (`beamer.html?weiter=…`).
Der Fortsetzungslink beginnt immer mit „Neuen Raum starten“ (läuft noch ein Raum, gibt es zusätzlich „Zurück in den
laufenden Raum …“); danach verschwindet `?weiter` aus der Adresse, neu laden führt zurück in den Raum.

**QR-Code groß auf jeder Folie:** Mini-QR unten anklicken, Taste **Q** oder ☰ → „QR-Code groß zeigen“ – für alle, die
noch nicht dabei sind (mit Aufforderung und Raumcode).

**Woche 1 geteilt (Blatt 1 heute, Blatt 2 nächste Woche):** Nächste Woche einen neuen Raum starten (der alte ist
nach 6 Stunden gelöscht) und auf der Willkommensfolie „Heute mit dem zweiten Arbeitsblatt beginnen“ wählen. Die SuS scannen
den QR-Code am Beamer (Ersatz-QR auf Blatt 1 und Blatt 2). Der Check-out zeigt dann nur die Entscheidungen „jetzt“.

### Folien

| Nr. | Folie | Beamer | Handys |
|---|---|---|---|
| 1 | Willkommen | großer QR-Code, Namen der Angemeldeten | Vorname eingeben → „Sie sind dabei“ |
| 2 | Weiter mit Arbeitsblatt 1 | **Austeilen:** Karte „AB1“, Überschrift wie auf dem AB (groß), was darauf steht | „Weiter mit Arbeitsblatt 1 …“ |
| 3 | Frau Maler | Fallauszug, Leitfrage | Leitfrage |
| 4 | Wie hätten Sie gehandelt? | Auftrag, dann **Notfall für Notfall** (4 Notfälle, der letzte = Frau Maler): Notfall groß, „x von y haben abgestimmt“ → „Ergebnisse anzeigen“ (Verteilung, **keine Auflösung**) | derselbe Notfall: Vermutung antippen, sicher / vermute nur; danach „Ergebnis vorne“ |
| 5 | Ergebnis | Übersicht: 4 Karten, ★ = größte Uneinigkeit, Karte anklicken = groß | „Ergebnis vorne“ |
| 6 | Murmeln | umstrittenste Frage groß, 1-Minuten-Uhr (startet selbst) | Frage + eigene Vermutung |
| 7 | Lernziel | Lernziel, Fahrplan der Stunde | – |
| 8 | Gruppen einteilen | **„Gruppen zufällig einteilen“**, Gruppenkarten mit Emoji | eigene Stammgruppe in Gruppenfarbe, Buchstabe, Expertenteam |
| 9 | Expertenrunde (AA1) | Expertenteams mit ✓, Uhr 15 min | Namen des Teams, Schritte a–d: Fall markieren (3 Ablenker, Raten-Schutz), Infotext (kurze Sätze), Experten-Check, **eigene Tabellenspalte ausfüllen** → „Unsere Spalte ist fertig“; Beamer: „✓ Tabelle fertig!“ |
| 10 | Merksatz AA1 lesen | **Lesefolie**: ganzer Merksatz wie auf dem AB, anklicken = groß (kommt automatisch, wenn alle Teams fertig sind) | „Lesen Sie mit …“ |
| 11 | Stammgruppen (AA2a) | Stammgruppen mit ✓, **Erklär-Uhr** A → B → C | Namen der Stammgruppe, „Jetzt erklärt …“, „Unsere Tabelle ist vollständig“ |
| 12–14 | Vergleichstabelle sichern (A, B, C) | **je Folie eine Spalte groß** – Zelle anklicken = Lösung aufdecken, noch einmal = groß; bei C dazu die Gemeinsamkeit | „Vergleichen Sie die Spalte …“ |
| 15–16 | Schockform-Detektiv | Erklärfolie (was und warum), dann Fortschritt je Stammgruppe | Detektiv: 4 Fälle (Befunde antippen und Form wählen, „Prüfen“; 2 Versuche), am Ende „Geschafft!“ |
| 17 | Weiter mit Arbeitsblatt 2 | **Austeilen:** Karte „AB2“, Überschrift wie auf dem AB (groß), was darauf steht | „Weiter mit Arbeitsblatt 2 …“ |
| 18–20 | Schreibaufgaben 2.1/2.2 | **Aufgabenfolie** wie im AB → „Jetzt bearbeiten“ (Auftrag + Uhr 5 min) → **je eine Musterlösung** für 2.1 und 2.2 (große Schrift) | erst „Schauen Sie nach vorne“, dann die Fälle Mia, Weber, Albrecht zum Nachlesen |
| 21–25 | Lagerung | Impuls „immer Beine hoch?“, dann **4 Lagerungsfolien** (Bild, Wann? Warum? So geht’s) | dasselbe Bild |
| 26 | Lagerungs-Quiz (AA3) | Fortschritt | Quiz allein am Handy (ohne Matte, ohne Timer), Bilder der vier Lagerungen als Hilfe |
| 27 | Merksatz AA3 lesen | Lesefolie | „Lesen Sie mit …“ |
| 28–30 | Schreibaufgaben 3.1/3.2 (AA3 b) | Aufgabenfolie → „Jetzt bearbeiten“ (Uhr 5 min) → **je eine Musterlösung** für 3.1 und 3.2 | „Auf Papier“ |
| 31 | Wer darf was? (AA4a) | jeder Klick: nächste Maßnahme (6), „x von y haben abgestimmt“, dann Lösung **mit der Verteilung der Stimmen** und „Das hatten X von Y richtig!“ | 🟢 / 🟡 / 🔴 antippen, nach der Lösung: richtig oder falsch |
| 32 | Merksatz AA4 lesen | Lesefolie | „Lesen Sie mit …“ |
| 33 | Weiter mit Arbeitsblatt 3 | **Austeilen:** Karte „AB3“, Überschrift wie auf dem AB (groß), was darauf steht | „Weiter mit Arbeitsblatt 3 …“ |
| 34–35 | Wer hat recht? (AA4b) | Aufgabenfolie mit Dialog und 4.1 → Think/Pair-Uhr → Musterlösung | „Auf Papier“ |
| 36–38 | Transferfall: Wissen anwenden (AA5) | Transferfall wie im AB → Countdown 8 min → Peer-Korrektur (4 min) mit Musterlösung auf **zwei Folien** (die Uhr läuft auf der zweiten weiter) | „Handy umgedreht“, dann Bewertungsraster |
| 39 | Frau Maler (AA6) | Kausalkette Schritt für Schritt (aufgedecktes Glied anklicken = groß), dann Antwort auf die Leitfrage | „Ergänzen Sie die Kausalkette auf Arbeitsblatt 1 …“ |
| 40 | Was haben wir heute gelernt? | Erklärfolie: was wir gelernt haben, gleich dieselben Notfälle mit neuem Fachwissen | „Schauen Sie nach vorne“ |
| 41 | Hätten Sie richtig gehandelt? | Notfall für Notfall: abstimmen → „Auflösung zeigen“ (richtige Antwort, Erklärung, **Beginn und jetzt** nebeneinander) | derselbe Notfall; danach Auflösung mit eigener Vermutung und Entscheidung |
| 42 | Vorher – nachher | Übersicht aller 4 Notfälle mit Lösung | eigene Bilanz (richtig zu Beginn / jetzt) |
| 43 | Hausaufgabe und Nachlesen | Hausaufgabe, Nachlesen – **gibt die Nachlese-Seite frei** | „Die Stunde ist beendet“, Hausaufgabe |

**Merksätze** stehen fertig auf dem Arbeitsblatt (Schlüsselwörter fett); die Merksatz-Folien sind kurze Lesefolien.
**Sicherungsfolien:** Nach jeder Papieraufgabe kommt eine Aufgabenfolie (erst erklären, dann „✍️ Jetzt bearbeiten“ – das startet die Uhr) und eine Musterlösung zum
Aufdecken. **Noch einmal klicken** auf eine aufgedeckte Zelle, Lösungszeile oder ein Kettenglied zeigt sie
groß über der Folie – zum Abschreiben (Klick daneben, ✕ oder Esc schließt). Aufgedeckte Zellen und
Lösungszeilen bleiben aufgedeckt, auch wenn der Beamer neu geladen wird; „Alle verdecken“ verdeckt wieder.
Lange Folien werden automatisch etwas kleiner gesetzt, damit alles auf die Bühne passt.

**Zeitplan:** 0–10 Einstieg · 10–27 Expertenteams · 27–44 Stammgruppen · 44–58 Detektiv und 2.1/2.2 ·
58–76 Lagerung · (Pause) · 76–89 AA4 · 89–102 AA5 · 102–107 AA6 · **107–125 Puffer** · 125–135 Abschluss.
Gerafft für langsam lesende Klassen: Das Arbeitsblatt hat **6 Seiten** (3 Blätter, beidseitig); alle Aufgaben
im KA-Format bleiben. Eine Pausenfolie gibt es nicht.

**Blätter nacheinander austeilen:** Blatt 1 (S. 1–2) zu Beginn, Blatt 2 (S. 3–4) vor den Schreibaufgaben 2.1/2.2,
Blatt 3 (S. 5–6) vor „Wer hat recht?“ (AA4 b). Jedes Blatt beginnt mit einer blauen Überschrift „Schockformen: …“;
dieselbe Überschrift und die Aufgaben des Blattes zeigt die Folie „Weiter mit Arbeitsblatt …“ (Texte in `docs/inhalte_stunde.js`,
das Arbeitsblatt übernimmt die Überschrift von dort).

Aufgedeckte Zellen und Lösungszeilen bleiben aufgedeckt, auch wenn der Beamer neu geladen wird.

### Probestunde: alles selbst ausprobieren

Am Laptop `beamer.html` öffnen → **„Probestunde mit erfundener Klasse“** (läuft schon ein Raum: Menü ⚙ →
„Probestunde (erfundene Klasse)“). Dann meldet der Laptop **20 erfundene Schülerinnen und Schüler** an. Sie
stimmen ab, bearbeiten die Übungen, melden „fertig“ – je nachdem, welche Folie gerade läuft. Mit dem **eigenen
Handy** den QR-Code am Beamer scannen und als Schülerin oder Schüler mitmachen: Das Handy wird wie alle anderen
einer Stammgruppe und einem Expertenteam mit erfundenen Namen zugeteilt. Oben steht „Probestunde“ und
„1 Handy + 20 erfundene“. Der Wechsel zum Merksatz AA1 (danach Stammgruppen) kommt, sobald auch das eigene Handy „fertig“ meldet.
Hinweis: Wie eine echte Stunde sperrt auch die Probestunde die Nachlese-Seite, bis Folie 37 erreicht ist.

### Bedienung

- **Weiter / Zurück** unten (auch → / ← / Bild↓ / Bild↑ / Leertaste – also mit Presenter). Folien mit
  Schritten (Aufgabenfolien, 27 „Wer darf was?“, 33 „Kausalkette“) decken mit jedem „Weiter“ den nächsten Schritt auf.
- **Menü ⚙** (unten links): zu jeder Folie springen, Vollbild, Namen verbergen, Angemeldete verwalten
  (entfernen, Person ohne Handy hinzufügen), **neuer Raum** für die Parallelklasse.
- **Gruppen (Folie 7):** Stammgruppen zu 3 (A, B, C), bei Rest Vierergruppen mit doppeltem B; Expertenteams
  zu 3 (Rest 4). Personen ohne Handy vorher mit „+ Person ohne Handy“ eintragen. **Name anklicken** schiebt die
  Person in die nächste Gruppe; „Neu mischen“ teilt neu ein. Wer später kommt, wird automatisch eingeteilt.
- **Expertenrunde → Merksatz AA1:** Sobald alle Expertenteams „fertig“ gemeldet haben, wechseln Beamer und
  Handys **automatisch** zu Folie 10 (Merksatz AA1 lesen), danach mit „Weiter“ in die Stammgruppen.
- **Uhren:** „▶ Uhr starten“ an der Folie; „↻“ startet neu, „■“ stoppt. Bei mehreren Abschnitten gibt es einen
  Ton beim Wechsel. Die Handys zeigen die Restzeit mit.
- **Beamer neu laden** oder Laptop kurz zu: Der Raum bleibt (6 Stunden) und die Folie auch.
- **Nachlesen** (letzte AB-Seite): alle Inhalte und Lösungen der Stunde (ohne Hausaufgabe). Die Seite ist
  **gesperrt, solange irgendwo eine Beamer-Stunde läuft** – bis Folie 37 erreicht ist oder 10 Minuten nach dem
  Schließen des Beamers. Hinweis: Die Lösungen stehen technisch auch in den Programmdateien der App; die Sperre
  verhindert den einfachen Weg, nicht jeden.

## Einrichtung

Beides ist bereits eingerichtet (siehe frühere Fassung dieser Datei); nach dem Zusammenführen in **main** geht
alles von selbst online:

- **GitHub Pages** (Settings → Pages → Branch main, Ordner /docs) veröffentlicht die App nach 1–5 Minuten.
- **Cloudflare-Worker `kb1-notfall`** (https://kb1-notfall.klawittersven.workers.dev) wird von Cloudflare aus
  dem Repository neu gebaut. Neu ist ein zweiter kleiner Speicher („Zentrale“, Migration v2) für die
  Nachlese-Sperre – den legt Cloudflare beim Veröffentlichen selbst an.

## Dateien

```
arbeitsblatt/
  KB1_W1_Kreislauf_Schock_SV.docx      Woche 1: Schülerversion (2 Blätter, 4 Seiten; QR-Code zur Stunden-App)
  KB1_W1_Kreislauf_Schock_LV_LSG.docx  Woche 1: Lehrerversion (Verlaufsplan mit Foliennummern, Hinweise, Lösungen)
  KB1_W2_Schockformen_SV.docx        Schülerversion (3 QR-Codes: Stunden-App, Hausaufgabe, Nachlesen)
  KB1_W2_Schockformen_Anlagen.docx   Expertenblätter A/B/C (nur Reserve, falls Handys oder WLAN ausfallen)
  KB1_W2_Schockformen_LV_LSG.docx    Lehrerversion: Verlaufsplan mit Foliennummern, Hinweise, Lösungen
  (+ PDF-Fassungen)
docs/                ← alles, was GitHub Pages veröffentlicht
  beamer.html/js/css   Beamer-Foliensatz
  w2.html, stunde.js/css   Handy-App der Stunde (bindet die Übungen ein)
  verbindung.js        Live-Verbindung zum Worker (WebSocket, sonst Abfragen)
  inhalte_stunde.js    ALLE Texte der Folien und Handy-Bildschirme, Gruppennamen, Experten-Check
  inhalte.js           Texte der Übungen (Abstimmung, Markieren, Detektiv, Lagerung, Raster, Hausaufgabe)
  inhalte_nachlesen.js Lösungstexte für die Nachlese (automatisch aus dem Arbeitsblatt erzeugt)
  w2-nachlesen.html, nachlesen.js/css   Nachlese-Seite
  w2-transfer.html     Hausaufgabe (Selbstkontrolle)
  markieren.js, detektiv.js, lagerung.js, raster.js   Übungen (Einstieg/Check-out stecken in stunde.js)
  kette.js, karten.js  Übungen von Woche 1: Kette bauen (Regelkreis, Schockspirale), Kartenquiz (Früh/Spät)
  beamer-w1.html, w1.html   Beamer und Handy von Woche 1 (gleiche Programme, andere Texte:)
  w1/inhalte_stunde.js, w1/inhalte.js, w1/inhalte_nachlesen.js   Texte von Woche 1
  bilder/lagerung_*.svg  Lagerungsbilder (Beamer, Handy, Nachlese)
  config.js            Adresse des Workers, Sperrwörter für Vornamen
worker/src/          ← Cloudflare-Worker: index.js (Räume, Live-Verbindung, Nachlese-Sperre), stunde.js (Gruppenpuzzle)
wrangler.jsonc       ← Cloudflare-Konfiguration (Projekt „kb1-notfall“)
qr/                  ← QR-Codes fürs Arbeitsblatt (Woche 2: Stunden-App, Hausaufgabe, Nachlesen; Woche 1: qr_w1_stunde.png)
werkzeuge/           ← ab_w2.js, ab_w2_texte.js, ab_bausteine.js (Arbeitsblätter + inhalte_nachlesen.js),
                       ab_w1.js, ab_w1_texte.js, qr_w1.js (Woche 1),
                       qr_erzeugen.py, lagerung_bilder.js (SVG → PNG fürs AB), bilder/
tests/               ← automatische Tests; tests/seiten/ = Testgerüst der Übungen (nicht veröffentlicht)
```

## Datenschutz

- Anmeldung: Raumcode, Zufalls-Geräte-ID, **Vorname**. Übungen melden nur „x von y gelöst“ und den Status,
  in Woche 1 zusätzlich die Kennungen der Fehler beim ersten Versuch (höchstens 20, z. B. `x7`, `rf2`).
- Abstimmungen (Einstieg, Check-out, „Wer darf was?“): Raumcode, Geräte-ID, Runde, Antwortbuchstaben, sicher/unsicher – der Beamer erhält nur Summen,
  **ohne Namen**.
- Gruppenpuzzle: Ein Handy erhält nur die **Vornamen der eigenen Stammgruppe und des eigenen Expertenteams**;
  alle Namen sieht nur der Laptop, der den Raum gestartet hat (geheimer Schlüssel). „Namen verbergen“ im Menü.
- Nach 6 Stunden löscht der Worker den Raum vollständig. Die Zentrale speichert nur Raumcode und Ablaufzeit.
  Keine Cookies, keine Analyse, keine fremden Schriften oder Skripte (die QR-Bibliothek liegt im Repository);
  Cloudflare-Protokolle sind abgeschaltet.

## Texte ändern

- **Folien und Handy-Bildschirme:** `docs/inhalte_stunde.js` auf GitHub mit dem Stift bearbeiten → „Commit
  changes“ → nach 1–2 Minuten online. Nur Text **zwischen den Hochkommas** ändern; `**Wort**` = fett.
  Die Kennungen der Folien (`id: 'aa1'` …) nicht ändern.
- **Übungen:** `docs/inhalte.js`.
- **Merksätze, Einstiegsfragen (E1–E4), Lagerungskarten, Expertentexte** stehen auch im Arbeitsblatt
  (`werkzeuge/ab_w2_texte.js`). Bei Änderungen beide Stellen anpassen; `tests/inhalte.test.js` meldet Abweichungen.
- **Lösungen im Arbeitsblatt** (`werkzeuge/ab_w2.js`) danach neu erzeugen – das aktualisiert auch die Nachlese-Seite.
- **Woche 1:** Folien `docs/w1/inhalte_stunde.js`, Übungen `docs/w1/inhalte.js`; Merksätze und Einstiegsfragen
  auch in `werkzeuge/ab_w1_texte.js` (`tests/w1.test.js` meldet Abweichungen). Der Text des Fallbeispiels
  (Christins Bericht) ist wörtlich übernommen und bleibt unverändert.
- Nach größeren Änderungen in `docs/sw.js` `VERSION` erhöhen (Offline-Speicher).

## Arbeitsblätter neu erzeugen

```
pip install segno zxing-cpp pillow
python werkzeuge/qr_erzeugen.py
node werkzeuge/lagerung_bilder.js
node werkzeuge/ab_w2.js
node werkzeuge/qr_w1.js        # Woche 1: QR-Code (ohne Python, mit Playwright)
node werkzeuge/ab_w1.js        # Woche 1: SV, LV_LSG und docs/w1/inhalte_nachlesen.js
soffice --headless --convert-to pdf --outdir arbeitsblatt arbeitsblatt/*.docx
```

## Tests

```
cd worker && npm install && cd ..
cd tests
node worker.test.js        # Worker: Raum, Live-Verbindung, Gruppen, automatischer Wechsel, Nachlese-Sperre
node inhalte.test.js       # Arbeitsblatt ↔ App, Foliensatz, Nachlese-Daten, Offline-Liste, QR-Codes
node uebungen.test.js      # alle Übungen in Handygröße 390 × 844
node folien.test.js        # jede Folie passt auf die Beamer-Bühne (auch voll aufgedeckt), Bilder laden
node folien.test.js w1     # dasselbe für Woche 1 (beamer-w1.html)
node w1.test.js            # Woche 1: AB ↔ App, Foliensatz, Übungen in Handygröße (Meldungen inkl. Fehler)
node stunde.test.js        # ganze Stunde: Beamer + 6 Handys (eins ohne Live-Verbindung)
node probe.test.js         # Probestunde: erfundene Klasse + ein Handy der Lehrkraft
```
Playwright und Chromium sind in der Testumgebung vorinstalliert; sonst `npm install` und `npx playwright install chromium`.

## Namen und Fortschritt (seit Dezember 2026)

Gleiche Regeln wie in den KB-II- und 3BFP3-Apps:

- **Vorname reicht.** Gibt es den Namen im Raum (bzw. in der Klasse und Übung) schon, fragt das Handy: „Sind Sie das –
  z. B. auf einem anderen Handy oder Browser?“ **Ja** = das Handy übernimmt den vorhandenen Eintrag (gleiche Gruppe,
  gleicher Stand), **Nein** = Anfangsbuchstaben des Nachnamens ergänzen. So entstehen keine doppelten Namen mehr.
- **Stand geht nie zurück:** Wer eine Übung fertig hatte und sie neu öffnet (0 von n), bleibt am Beamer fertig.
- Beamer-Stunde: `worker/src/index.js` (`anmelden`, `melden`), Handy `docs/stunde.js`; Team-Rallye W6:
  `worker/src/duett_logik.js` (`anmelden`), Handy `docs/w6/duett.js`; TB-2-Übungen: `docs/tb2/anmeldung.js`
  (dieselbe Datei wie in KB II, Server ist der KB-II-Worker).
- Tests ohne wrangler: `tests/namen.test.mjs` (Start: `node --import ./cf-registrieren.mjs namen.test.mjs`),
  `tests/namen_handy.test.js`, `tests/duett_logik.test.mjs`.
