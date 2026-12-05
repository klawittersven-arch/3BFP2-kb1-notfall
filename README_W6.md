# KB I · Woche 6 (SW 11) – „Zwei Brüche, ein Gips“: Duett-Rennen

Arbeitsblatt zu **Frakturen Teil 2** (alte Planung: Radius- und Grünholzfraktur, Gips, DMS) als **digitales Lerntempoduett**
(Mattes, Methoden für den Unterricht, S. 52). Liegt nach der Klassenarbeit – daher ohne Klausurtraining, dafür mit neuen
Aufgabentypen. Kompartmentsyndrom bewusst weggelassen; Schmerzassessment nur als freiwilliger Bonus (kommt in TB 3).

**Die Lehrkraft muss nichts starten.** Die SuS scannen den QR-Code auf dem AB; der Raum entsteht beim ersten Handy
automatisch (je Klasse und Tag) und wird am selben Tag gelöscht. Die Beamer-Ansicht ist freiwillig.

| Adresse | wofür |
|---|---|
| https://klawittersven-arch.github.io/3BFP2-kb1-notfall/w6/duett.html | **Handy** (QR-Code auf dem AB: `qr/qr_w6_duett.png`) |
| …/w6/beamer.html?klasse=k1 · …/w6/beamer.html?klasse=k2 | **Beamer** (freiwillig, nur lesen, ohne Kennwort) für 3BFP2/1 bzw. 3BFP2/2 – mit QR-Code für Nachzügler |
| …/w6/duett.html?probe=1 · …/w6/beamer.html?klasse=probe | **Ausprobieren** in einem eigenen Probe-Raum (zählt nicht für die Klassen) |
| …/w6/beamer.html?demo=1 | Beamer-Vorschau mit erfundenen Namen, ohne Server |

## Ablauf am Handy

1. **Anmelden:** Vorname + Anfangsbuchstabe, Klasse (wird mit den KB-II-Übungen geteilt). Der Server verteilt **Fall A (Mia, 7)** und **Fall B (Frau Kern, 72)** gleichmäßig.
2. **Allein arbeiten** auf Seite 1 (Handy darf in die Tasche). Dann **„Ich bin fertig“** → **Fertig-Check** (3 Fragen zum eigenen Fall, falsche Antwort = 5 s Pause).
3. **Warten → Duett:** Die Person, die am längsten wartet, bekommt die nächste fertige Person mit dem **anderen** Fall. Beide Handys zeigen den Namen und dasselbe **Tier-Zeichen** (z. B. 🦊 Fuchs) – „Stehen Sie auf und setzen Sie sich zusammen“.
   - Gleicher Fall nur, wenn niemand mit dem anderen Fall mehr arbeitet oder nach 150 s Wartezeit.
   - Allein übrig und niemand arbeitet mehr: nach 100 s **Trio** (sonst nach 5 min); ganz allein: **Solo**.
   - Handys mit gesperrtem Bildschirm zählen beim Arbeiten weiter als „arbeitet noch“; beim Warten werden sie übersprungen, bis sie sich wieder melden.
   - „Mein Partner kommt nicht“ (nach 60 s ohne Meldung des Partners): Duett wird aufgelöst, die Person steht vorne in der Warteschlange.
4. **Erklären mit Partner-Check:** Fall A erklärt, das Handy der zuhörenden Person zeigt eine **Checkliste** zum Abhaken; erst wenn alles abgehakt ist, geht es weiter. Dann umgekehrt.
5. **Seite 2** zusammen (D1 Venn-Diagramm, D2 Gipspass), dann **Ziel-Quiz**: jede Person 3 Fragen zum Fall der anderen + 1 Gipsfrage. Jede falsche Antwort = **30 Strafsekunden**.
6. **Ziel:** Platz im Zieleinlauf. **Bonus (freiwillig):** *Wortgitter-Duell* (vorher ein Training: 7 × 7-Gitter mit 8 Tieren, je eins pro Richtung, mit Bild „so steht das Wort im Gitter“ und Tipp-Knopf; das Spiel startet für alle zugleich, sobald jede Person im Duett das Training geschafft hat; dann 14 × 14, 16 Wörter in alle 8 Richtungen, höchstens 2 davon von links nach rechts und mehr als die Hälfte rückwärts oder von unten nach oben – die App zeigt die Richtungen als Kompass und erinnert unter dem Gitter an „rückwärts“; kein Zeitlimit und keine Uhr; jede Person sucht alle Wörter selbst – Funde werden beim Partner nicht markiert, man sieht nur dessen Anzahl; ein Wort bringt Punkte (1 je Buchstabe), sobald alle im Duett es gefunden haben; fertig ist das Duett, wenn alle alle Wörter haben; Zeitbonus bis dahin: 1 Punkt je 6 Sekunden unter 15 Minuten, höchstens 150) und *Skalen-Sprint* (NRS / Smiley / KUSS / BESD + zweimal KUSS rechnen; jede Person spielt allein, die Punkte zählen fürs Duett).

**Ohne Netz:** Nach drei Fehlversuchen läuft das Handy allein weiter (Fall nach Vorname: A–L → A), Partner selbst suchen, keine Rangliste.
Wer kein Handy hat, folgt dem Hinweis auf dem AB (gleiche Regel).

## Technik

- **Server:** derselbe Worker wie Woche 1/2 (`kb1-notfall`, `wrangler.jsonc`), neues Durable Object **`Duett`** (Migration `v3`) – Weg `/api/duett` (Handy) und `/api/duett/beamer?klasse=…`.
  Logik ohne Cloudflare-Abhängigkeit in `worker/src/duett_logik.js` (auch für die Tests), Speicher in `worker/src/duett.js`
  (reine Abfragen werden höchstens einmal pro Minute gespeichert).
- **Handy:** `docs/w6/duett.html`, `duett.js`, `duett.css`; Texte in `docs/w6/inhalte.js`, Einstellungen in `docs/w6/config.js`
  (Abfrage alle 2,5 s, wenn etwas passieren kann, sonst alle 8 s).
- **Datenschutz:** Zufalls-Geräte-ID, „Vorname X.“, Klasse, Fall, Status, Duett, Quiz- und Bonuspunkte. Löschung 14 h nach dem ersten Handy des Tages. Keine Protokolle bei Cloudflare.

## Arbeitsblatt, Lösung, Folien

`node werkzeuge/ab_w6.js` → `arbeitsblatt/TB2_W6_KB1_AB1_DMS_Gipspflege_AFG.docx` / `…_LSG.docx` (2 Seiten; LSG mit Ablauf und Quellen)
`node werkzeuge/praes_w6.js` → `arbeitsblatt/TB2_W6_KB1_AB1_DMS_Gipspflege_Folie.pptx` (5 Folien, feste Farben zum Einfügen in eigene Präsentationen)
`node werkzeuge/w6_bilder.js` (Venn-Diagramm) · `node werkzeuge/qr_w6.js` (QR-Code)

## Tests

```
cd tests
node duett_logik.test.mjs     # Zuteilung, Phasen, Quiz, Bonus, Trio/Solo (ohne Browser)
node duett_e2e.test.mjs       # 4 Handys + Beamer im Browser (Playwright), Bilder in tests/ergebnisse/w6_*.png
```
