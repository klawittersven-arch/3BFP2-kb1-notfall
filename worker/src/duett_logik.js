/* KB I · Woche 6 (Frakturen Teil 2) – „Team-Rallye“: digitales Lerntempoduett.
 * Für die SuS heißen die Paare „2er-Teams“; sie treten gegen alle anderen Teams der Klasse an.
 * Im Code heißen sie weiter „Duett“ (d, duette).
 *
 * Reine Logik ohne Cloudflare-Abhängigkeiten (wird im Worker UND in den Tests benutzt).
 * Ein Raum = eine Klasse an einem Tag (z. B. „k2-2027-01-11“). Die Lehrkraft muss nichts starten:
 * Der Raum entsteht beim ersten Handy und wird nach LEBENSDAUER_MS automatisch gelöscht.
 *
 * Zwei Arbeitsblätter: AB 1 (Pflicht) und AB 2 (Maximalplanung, auch erst in der Folgewoche).
 *
 * AB 1 – Ablauf je Person:  arbeitet → (Fertig-Check am Handy) → wartet → duett
 *        Ablauf je Duett:   treffen (Code-Tausch) → erklaeren (Etappe 1: beide erklären, jede Person tippt „erklärt“)
 *                           → quiz (Etappe 2, Teil 1: A1 + B1 am Handy, bis bei allen alles richtig ist)
 *                           → check (Teil 2: Handeln-Check, 5 Fragen) → ziel (Etappenziel), danach Bonus-Etappen.
 * AB 2 – Das Handy schickt bei jeder Anfrage ab: 2 mit (QR-Code auf AB 2 → duett.html?ab=2).
 *        Am selben Tag mit Team aus AB 1: Sobald alle im Team AB 2 geöffnet haben → venn → ziel2.
 *        Sonst (z. B. eine Woche später, der Raum ist dann neu): Status „ab2“ mit eigenem Code. Zwei Personen
 *        tippen gegenseitig ihre Codes ein → neues Team, startet direkt bei venn. Partner fehlt → „ab2pool“:
 *        der Server teilt zu (zu zweit, Rest nach TRIO_MS als Trio oder allein).
 * Rallye-Punkte – zwei getrennte Wertungen, jede Etappe bringt höchstens 100 Punkte:
 *   AB 1: Etappenziel (Ziel-Quiz) + Bonus Wortgitter      → Gesamtwertung AB 1
 *   AB 2: Etappenziel (Venn-Diagramm) + Bonus Skalen-Sprint → Gesamtwertung AB 2 (beginnt bei 0)
 *   Etappenziel (Ziel-Quiz):  100 − 5 je Fehlversuch beim Prüfen und je falscher Antwort im Handeln-Check (mind. 40)
 *   AB 2 Venn-Diagramm:       100 − 5 je Fehlversuch (mind. 40)
 *   Wortgitter:               5 je Wort, das jemand im Team gefunden hat (80) + Zeitbonus bis 20
 *   Skalen-Sprint:            Durchschnitt der Bestwerte im Team ÷ 15 (höchstens 100)
 *   Fehler werden auf ein 2er-Team umgerechnet (Trio: × 2/3, allein: × 2). Kein Tempo-Bonus am Etappenziel.
 * Etappenziel-Einlauf = Reihenfolge, in der die Teams das Etappenziel erreichen (Zeit).
 *
 * Zuteilung (automatisch bei jeder Abfrage):
 *   - Die wartende Person, die am längsten wartet, bekommt die nächste wartende Person mit dem ANDEREN Fall.
 *   - Gleicher Fall nur im Notfall: wenn niemand mit dem anderen Fall mehr arbeitet oder wartet – und erst nach GLEICH_MS.
 *     Solange noch jemand mit dem anderen Fall arbeitet, wird gewartet (ohne Zeitgrenze).
 *   - Fälle werden bei der Anmeldung im Wechsel vergeben (ausgeglichen unter denen, die noch keinen Partner haben).
 *   - Immer im 2er-Team: Solange noch jemand am Blatt arbeitet, wartet eine übrige Person auf ihren Partner
 *     (kein Trio, kein Allein-Start nach Wartezeit).
 *   - Erst wenn niemand mehr arbeitet (am Ende bleibt eine Person übrig): nach TRIO_MS als Nachzügler/in ins Team,
 *     das am wenigsten weit ist (Trio). Das Team geht dafür zurück zum Code-Tausch, erklärt die Fälle; was die anderen
 *     schon gelöst haben, bleibt gespeichert. War das Team schon am Etappenziel, bleiben Ankunftszeit und Punkte.
 *   - Allein (Solo) nur, wenn es gar kein Team gibt, in das die Person kommen könnte.
 *   - Wartende Handys, die sich länger als AKTIV_MS nicht gemeldet haben, werden übersprungen (Handy aus, Bildschirm gesperrt).
 *   - Wer noch arbeitet, zählt als „arbeitet noch“, auch mit gesperrtem Handy (bis ARBEITET_MS ohne Meldung).
 */

export const LEBENSDAUER_MS = 14 * 3600 * 1000;
export const AKTIV_MS = 45 * 1000;
export const GLEICH_MS = 150 * 1000;
export const TRIO_MS = 100 * 1000;
export const PARTNER_WEG_MS = 60 * 1000;
// Venn-Diagramm: Beim Ausfüllen auf Papier ist das Handy oft lange gesperrt. Erst wenn ein Team-Mitglied so lange
// nichts mehr gemeldet hat, geht das Team ohne seine Eingabe weiter (sonst müssen alle selbst fehlerfrei eintragen).
export const VENN_WEG_MS = 8 * 60 * 1000;
// Wer noch am Papier arbeitet, hat das Handy oft gesperrt – zählt trotzdem als „arbeitet noch“, solange er sich
// in dieser Zeit irgendwann gemeldet hat. Solange jemand arbeitet, bekommt eine übrige Person kein Trio und startet nie allein.
export const ARBEITET_MS = 25 * 60 * 1000;
// Wartende mit gesperrtem Handy werden bei der Zuteilung übersprungen. Hat sich so jemand in dieser Zeit gemeldet,
// ist er/sie aber noch ein möglicher 2er-Partner – dann gibt es für eine übrige Person noch kein Trio.
export const WARTET_NOCH_MS = 5 * 60 * 1000;
// Punkte (siehe oben)
export const FEHLER_PUNKTE = 5;
export const ETAPPE_MIN = 40;
export const WORT_PUNKTE = 5;
export const SPRINT_TEILER = 15;
// Wortgitter: Das Team sucht zusammen – was eine Person findet, ist bei allen im Team markiert.
// Jedes gefundene Wort bringt WORT_PUNKTE. Das Team ist fertig, wenn alle Wörter gefunden sind
// (dann ist für alle im Team der Skalen-Sprint frei). Kein Zeitlimit. Zeitbonus (Zeit bis zum letzten Wort):
// 1 Punkt für je BONUS_PRO_S Sekunden unter BONUS_S (also höchstens 20 Punkte, nach 15 Minuten 0).
export const BONUS_S = 15 * 60;
export const BONUS_PRO_S = 45;
export const MAX_PERSONEN = 60;

export const PHASEN_AB1 = ['treffen', 'erklaeren', 'quiz', 'check', 'ziel'];
export const PHASEN_AB2 = ['venn', 'ziel2'];
export const PHASEN = PHASEN_AB1.concat(PHASEN_AB2);
const AB2_PHASE = (d) => PHASEN_AB2.includes(d.phase);

// Lösung des Venn-Diagramms (AB 2), Aussage 1–16: m = nur Mia, k = nur Frau Kern, b = beide.
// Muss zu W6.venn.aussagen in docs/w6/inhalte.js und zum AB 2 passen.
export const VENN_LOESUNG = 'bmbkbmbkmkbmbkbb';

// Lösung von A1 und B1 (AB 1, Seite 2) für das Ziel-Quiz am Handy – 27 Zeichen:
//   0–9   A1 Buchstabe je Zeile: D, M, S, C (= Sch) oder - (kein DMS)
//   10–19 A1 je Zeile: n = normal, a = Alarm
//   20–23 B1 Frau Kern 20:00, 22:00, 00:00, 01:00 · 24–26 B1 Herr Weber 20:30, 23:00, 02:00 (n/a)
// Muss zu W6.a1 / W6.b1 in docs/w6/inhalte.js passen.
export const A1B1_LOESUNG = 'MSD-DDSMC-' + 'naannaaaan' + 'nnan' + 'nnn';
const A1B1_MUSTER = /^[DMSC-]{10}[na]{17}$/;
// Teile der Gesamtwertung
export const PUNKTE_TEILE = ['ziel', 'venn', 'gitter', 'sprint'];

// Erkennungszeichen der Duette (Tier + Farbe, gut unterscheidbar)
export const ZEICHEN = [
  { emoji: '🦊', tier: 'Fuchs', farbe: '#F28C28' },
  { emoji: '🐬', tier: 'Delfin', farbe: '#2E86DE' },
  { emoji: '🐸', tier: 'Frosch', farbe: '#27AE60' },
  { emoji: '🦄', tier: 'Einhorn', farbe: '#D35DB3' },
  { emoji: '🐝', tier: 'Biene', farbe: '#F1C40F' },
  { emoji: '🐙', tier: 'Krake', farbe: '#8E44AD' },
  { emoji: '🦁', tier: 'Löwe', farbe: '#C0752B' },
  { emoji: '🐧', tier: 'Pinguin', farbe: '#34495E' },
  { emoji: '🦩', tier: 'Flamingo', farbe: '#FF6F91' },
  { emoji: '🐢', tier: 'Schildkröte', farbe: '#16A085' },
  { emoji: '🦉', tier: 'Eule', farbe: '#7F5539' },
  { emoji: '🐞', tier: 'Marienkäfer', farbe: '#E74C3C' },
  { emoji: '🐳', tier: 'Wal', farbe: '#1ABC9C' },
  { emoji: '🦒', tier: 'Giraffe', farbe: '#D4A017' },
  { emoji: '🦔', tier: 'Igel', farbe: '#95A5A6' },
  { emoji: '🐼', tier: 'Panda', farbe: '#2C3E50' },
  { emoji: '🦜', tier: 'Papagei', farbe: '#2ECC71' },
  { emoji: '🐨', tier: 'Koala', farbe: '#7F8C8D' },
  { emoji: '🦋', tier: 'Schmetterling', farbe: '#3498DB' },
  { emoji: '🐿️', tier: 'Eichhörnchen', farbe: '#A0522D' },
  { emoji: '🦈', tier: 'Hai', farbe: '#5D6D7E' },
  { emoji: '🐴', tier: 'Pferd', farbe: '#935116' },
  { emoji: '🦚', tier: 'Pfau', farbe: '#117A65' },
  { emoji: '🐰', tier: 'Hase', farbe: '#AF7AC5' },
  { emoji: '🐌', tier: 'Schnecke', farbe: '#B9770E' },
  { emoji: '🦀', tier: 'Krebs', farbe: '#CB4335' },
  { emoji: '🐘', tier: 'Elefant', farbe: '#566573' },
  { emoji: '🦓', tier: 'Zebra', farbe: '#17202A' },
  { emoji: '🐊', tier: 'Krokodil', farbe: '#1E8449' },
  { emoji: '🦘', tier: 'Känguru', farbe: '#BA4A00' }
];

// Wörter im Wortgitter (Großbuchstaben, ohne Umlaute) – müssen zu docs/w6/inhalte.js passen
export const WOERTER = ['DURCHBLUTUNG', 'MOTORIK', 'KRIBBELN', 'TAUBHEIT', 'NAGELBETT', 'FINGER', 'SCHWELLUNG', 'DRUCK',
  'GIPS', 'SCHIENE', 'SCHLINGE', 'HOCHLAGERN', 'SPEICHE', 'RADIUS', 'PERIOST', 'ALARM'];

export function gitterBonus(ms) {
  return Math.max(0, Math.round((BONUS_S * 1000 - ms) / (BONUS_PRO_S * 1000)));
}

// Kennungen der Fragen im Handeln-Check (Ziel-Quiz, Teil 2) – müssen zu docs/w6/inhalte.js passen
export const QUIZ_FRAGEN = ['h1', 'h2', 'h3', 'h4', 'h5'];
export const SPRINT_MAX = 2000;

export const KLASSEN = ['k1', 'k2', 'probe'];
const ID_MUSTER = /^[a-z0-9]{8,64}$/;
const NAME_MUSTER = /^[\p{L}][\p{L}' .-]{0,22}[\p{L}.]$/u;

export function namePruefen(n) {
  const name = String(n ?? '').trim().replace(/\s+/g, ' ');
  return name.length >= 2 && name.length <= 24 && NAME_MUSTER.test(name) ? name : null;
}

export function idPruefen(id) {
  const s = String(id ?? '');
  return ID_MUSTER.test(s) ? s : null;
}

// Datum in Deutschland (Raum = Klasse + Tag)
export function tagBerlin(ms) {
  try {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
  } catch (e) {
    return new Date(ms).toISOString().slice(0, 10);
  }
}

function zufallZahl(n) {
  try {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] % n;
  } catch (e) {
    return Math.floor(Math.random() * n);
  }
}

export function leererRaum(jetzt) {
  return { version: 1, angelegt: jetzt, personen: {}, duette: {}, zaehler: 0, zeichenNr: 0 };
}

const aktiv = (p, jetzt) => jetzt - p.gesehen < AKTIV_MS;

// Siegerehrung: Die Lehrkraft schließt am Beamer die Bearbeitung je AB (z.schluss.ab1 / .ab2 = Zeitpunkt, 0 = offen).
// Danach gibt es in dieser AB keine Punkte und keine neuen Teams mehr; wieder öffnen ist möglich.
export const geschlossen = (z, ab) => !!(z.schluss && z.schluss[ab === 2 ? 'ab2' : 'ab1']);
function schlussStand(z) { return { ab1: (z.schluss && z.schluss.ab1) || 0, ab2: (z.schluss && z.schluss.ab2) || 0 }; }

// Fall A/B im Wechsel. Gezählt werden nur Personen, die noch keinen Partner haben und gerade dabei sind
// (arbeiten oder warten, in letzter Zeit gemeldet) – nicht alle, die sich heute schon einmal angemeldet haben
// (frühere Tests, Teams, die schon fertig sind, Handys, die weg sind). Der seltenere Fall gewinnt;
// bei Gleichstand das Gegenteil des zuletzt vergebenen Falls (A, B, A, B …).
function fallZuteilen(z, jetzt) {
  let a = 0; let b = 0;
  for (const p of Object.values(z.personen)) {
    if (p.status !== 'arbeitet' && p.status !== 'wartet') continue;
    if (jetzt - p.gesehen >= ARBEITET_MS) continue;
    if (p.fall === 'A') a++; else if (p.fall === 'B') b++;
  }
  const fall = a < b ? 'A' : (b < a ? 'B' : (z.letzterFall === 'A' ? 'B' : 'A'));
  z.letzterFall = fall;
  return fall;
}

/* ---------- Aktionen (jede bekommt den Raum z und die Uhrzeit) ---------- */

// wunsch: Fall, den das Handy schon ohne Netz bekommen hatte (nur für neue Personen).
// ab2: neue Person kommt über AB 2 → kein Fall, sucht gleich ihr Team per Code.
// Gleicher Name auf einem anderen Handy (zweiter Browser, Scanner-App …): erst nachfragen.
// bestaetigt („Das bin ich“) → dieses Handy übernimmt den vorhandenen Eintrag (Rückgabe uebernehmen: Kennung).
export function anmelden(z, id, name, jetzt, wunsch, ab2, wieder, bestaetigt) {
  let p = z.personen[id];
  if (!p) {
    const klein = name.toLocaleLowerCase('de');
    const anderer = Object.values(z.personen).find((q) => q.id !== id && String(q.name).toLocaleLowerCase('de') === klein);
    if (anderer && !bestaetigt) return { ok: false, grund: 'name', vorhanden: anderer.name };
    if (anderer) { anderer.gesehen = jetzt; return { ok: true, uebernehmen: anderer.id }; }
  }
  // Von der Lehrkraft entfernt: nicht still wieder anmelden – nur, wenn die Person es am Handy ausdrücklich will
  if (!p && z.entfernt && z.entfernt[id]) {
    if (!wieder) return { ok: false, grund: 'entfernt' };
    delete z.entfernt[id];
  }
  if (!p) {
    if (Object.keys(z.personen).length >= MAX_PERSONEN) return { ok: false, grund: 'voll' };
    p = { id, ref: neueRef(z), name, fall: ab2 ? '' : (wunsch === 'A' || wunsch === 'B' ? wunsch : fallZuteilen(z, jetzt)), status: 'arbeitet', angemeldet: jetzt, fertigAt: 0, gesehen: jetzt, duett: null, quiz: { antworten: {}, fertig: 0 }, sprint: 0 };
    z.personen[id] = p;
    if (ab2) ab2Markieren(z, id, jetzt);
  } else {
    p.name = name;
    p.gesehen = jetzt;
  }
  return { ok: true };
}

export function fertig(z, id, jetzt) {
  const p = z.personen[id];
  if (!p) return { ok: false, grund: 'unbekannt' };
  if (p.status === 'arbeitet') { p.status = 'wartet'; p.fertigAt = jetzt; }
  return { ok: true };
}

// Versehentlich „fertig“ gedrückt (nur solange noch kein Duett gebildet ist)
export function zurueck(z, id) {
  const p = z.personen[id];
  if (!p) return { ok: false, grund: 'unbekannt' };
  if (p.status === 'wartet') { p.status = 'arbeitet'; p.fertigAt = 0; }
  return { ok: true };
}

function setzePhase(d, phase, jetzt) {
  d.phase = phase;
  d.phaseAt = jetzt;
  if (!d.phasenStart) d.phasenStart = {};
  d.phasenStart[phase] = jetzt;
}

// Team-Code (3 Ziffern) für jedes Mitglied – im Team alle verschieden
function codeVergeben(d, id) {
  if (!d.codes) d.codes = {};
  const vergeben = Object.values(d.codes);
  let c;
  do { c = String(100 + zufallZahl(900)); } while (vergeben.includes(c));
  d.codes[id] = c;
}

// Wessen Code tippt diese Person ein? Im Kreis: 1 → 2, 2 → 1 (Trio: 1 → 2 → 3 → 1)
function codeZiel(d, id) {
  const i = d.mitglieder.indexOf(id);
  return d.mitglieder[(i + 1) % d.mitglieder.length];
}

function neuesDuett(z, mitglieder, art, jetzt, start) {
  z.zaehler += 1;
  const zeichen = ZEICHEN[z.zeichenNr % ZEICHEN.length];
  z.zeichenNr += 1;
  const id = 'd' + z.zaehler;
  const d = {
    id, nr: z.zaehler, emoji: zeichen.emoji, tier: zeichen.tier, farbe: zeichen.farbe,
    mitglieder: mitglieder.map((p) => p.id), art,
    phase: '', phaseAt: jetzt, angelegt: jetzt, phasenStart: {},
    zielAt: 0, seed: 1 + zufallZahl(2147483646),
    codes: {}, codeOk: {}, erklaert: {}, pruef: {}, venn: {}, punkte: {}, etappen: {},
    gitter: { start: 0, funde: {}, punkte: 0 }
  };
  // AB 1 allein (niemand mehr frei): ohne Treffen gleich Etappe 1 (den anderen Fall selbst lesen), dann Quiz.
  // AB 2: start = 'venn'.
  if (start === 'venn') { d.ab = 2; d.nurAb2 = true; }
  setzePhase(d, start || (art === 'solo' ? 'erklaeren' : 'treffen'), jetzt);
  for (const p of mitglieder) codeVergeben(d, p.id);
  z.duette[id] = d;
  for (const p of mitglieder) { p.status = 'duett'; p.duett = id; }
  return d;
}

// Bildet neue Duette aus den Wartenden. Liefert die Liste der neuen Duett-Kennungen.
export function paaren(z, jetzt) {
  const neu = [];
  if (geschlossen(z, 1)) return neu;
  const personen = Object.values(z.personen);
  const wartend = () => personen.filter((p) => p.status === 'wartet' && aktiv(p, jetzt)).sort((a, b) => a.fertigAt - b.fertigAt);
  const arbeitetNoch = (p) => p.status === 'arbeitet' && jetzt - p.gesehen < ARBEITET_MS;
  const arbeitendMitFall = (fall) => personen.some((p) => arbeitetNoch(p) && p.fall === fall);
  // Wartende mit gesperrtem Handy zählen noch als mögliche Partner (sie werden übersprungen, bis sie sich melden)
  const wartendMitFall = (fall) => personen.some((p) => p.status === 'wartet' && p.fall === fall && jetzt - p.gesehen < WARTET_NOCH_MS);
  const arbeitendIrgendwer = () => personen.some(arbeitetNoch);
  const wartetSonstNoch = (p) => personen.some((q) => q !== p && q.status === 'wartet' && jetzt - q.gesehen < WARTET_NOCH_MS);

  for (let schutz = 0; schutz < 100; schutz++) {
    const w = wartend();
    if (!w.length) break;
    const p = w[0];
    const wartezeit = jetzt - p.fertigAt;
    const andere = w.slice(1);
    let partner = andere.find((q) => q.fall !== p.fall);
    let art = 'ab';
    // Gleicher Fall nur im Notfall: niemand mit dem anderen Fall arbeitet oder wartet noch – und erst nach GLEICH_MS
    const anderer = p.fall === 'A' ? 'B' : 'A';
    if (!partner && andere.length && !arbeitendMitFall(anderer) && !wartendMitFall(anderer) && wartezeit >= GLEICH_MS) {
      partner = andere[0];
      art = 'gleich';
    }
    if (partner) {
      neu.push(neuesDuett(z, [p, partner], art, jetzt).id);
      continue;
    }
    // Allein übrig: Solange noch jemand am Blatt arbeitet, wartet die Person auf ihren 2er-Partner.
    // Erst am Ende (niemand arbeitet mehr) kommt sie nach TRIO_MS als Nachzügler/in in ein Team (Trio).
    if (!andere.length && !arbeitendIrgendwer() && !wartetSonstNoch(p) && wartezeit >= TRIO_MS) {
      const ziel = nachzueglerTeam(z);
      if (ziel) nachzueglerAufnehmen(z, ziel, p, jetzt);
      else neu.push(neuesDuett(z, [p], 'solo', jetzt).id);   // es gibt gar kein Team (z. B. nur eine Person im Raum)
      continue;
    }
    break;   // weiter warten
  }
  return neu;
}

// Team für eine übrige Person am Ende: zuerst ein Solo (wird zum Duett), dann das Team, das am wenigsten weit ist
// (Code-Tausch vor Erklären vor Ziel-Quiz …), bei Gleichstand das jüngste. Nur Teams mit AB 1 und höchstens 2 Personen.
function nachzueglerTeam(z) {
  return Object.values(z.duette)
    .filter((d) => PHASEN_AB1.includes(d.phase) && d.mitglieder.length < 3)
    .sort((a, b) => a.mitglieder.length - b.mitglieder.length
      || PHASEN_AB1.indexOf(a.phase) - PHASEN_AB1.indexOf(b.phase)
      || b.angelegt - a.angelegt)[0] || null;
}
// Nachzügler/in ins Team: Das Team geht zurück zum Code-Tausch (so setzen sich alle zusammen). Wer den Code schon
// getippt, erklärt, A1/B1 gelöst oder den Handeln-Check gemacht hat, muss das nicht noch einmal tun –
// die Phasen laufen durch, sobald auch die neue Person so weit ist.
function nachzueglerAufnehmen(z, d, p, jetzt) {
  d.mitglieder.push(p.id);
  for (const m of d.mitglieder) if (!d.codes || !d.codes[m]) codeVergeben(d, m);
  if (!d.codeOk) d.codeOk = {};
  p.status = 'duett'; p.duett = d.id;
  const faelle = new Set(d.mitglieder.map((m) => z.personen[m].fall));
  d.art = faelle.size > 1 ? 'ab' : 'gleich';
  d.trio = d.mitglieder.length > 2;
  d.nachzuegler = p.id;
  d.vorNachzuegler = d.phase;
  if (d.phase !== 'treffen') setzePhase(d, 'treffen', jetzt);
}

// Etappe 1: Die Teams erklären sich gegenseitig ihre Fälle. Jede Person tippt „Wir haben erklärt“ (von = 'erklaeren').
// Weiter zum Ziel-Quiz, wenn alle getippt haben – wer sich länger als PARTNER_WEG_MS nicht meldet, wird nicht abgewartet.
export function weiter(z, id, von, jetzt) {
  const p = z.personen[id];
  const d = p && p.duett ? z.duette[p.duett] : null;
  if (!d) return { ok: false, grund: 'kein-duett' };
  if (d.phase === 'erklaeren' && von === 'erklaeren') {
    if (!d.erklaert) d.erklaert = {};
    d.erklaert[id] = jetzt;
    erklaertPruefen(z, d, jetzt);
  }
  return { ok: true };
}

function erklaertPruefen(z, d, jetzt) {
  if (d.phase !== 'erklaeren') return;
  const e = d.erklaert || {};
  const offen = d.mitglieder.filter((m) => !e[m]);
  if (offen.length === d.mitglieder.length) return;
  if (offen.every((m) => jetzt - z.personen[m].gesehen >= PARTNER_WEG_MS)) setzePhase(d, 'quiz', jetzt);
}

// Code-Tausch beim Zusammensetzen: Jede Person tippt den Code vom Handy ihres Team-Partners ein.
// Erst wenn alle den richtigen Code eingegeben haben, beginnt Etappe 1. Falsche Eingaben werden gezählt.
export function codeEingeben(z, id, eingabe, jetzt) {
  const p = z.personen[id];
  const d = p && p.duett ? z.duette[p.duett] : null;
  if (!d) return { ok: false, grund: 'kein-duett' };
  if (d.phase !== 'treffen') return { ok: true };
  if (!d.codes) d.codes = {};
  if (!d.codeOk) d.codeOk = {};
  const ziel = codeZiel(d, id);
  if (!d.codes[ziel]) codeVergeben(d, ziel);
  const richtig = String(eingabe ?? '').replace(/\D/g, '') === d.codes[ziel];
  if (richtig) d.codeOk[id] = true;
  else p.codeFalsch = (p.codeFalsch || 0) + 1;
  p.codeLetzter = richtig ? 'richtig' : 'falsch';
  if (d.mitglieder.every((m) => d.codeOk[m])) setzePhase(d, 'erklaeren', jetzt);
  return { ok: true };
}

// Punkte einer Etappe: 100 − 5 je Fehler, umgerechnet auf ein 2er-Team, mindestens ETAPPE_MIN
export function etappenPunkte(fehler, mitglieder) {
  const n = Math.max(1, mitglieder);
  return Math.max(ETAPPE_MIN, Math.round(100 - FEHLER_PUNKTE * fehler * 2 / n));
}
// Fehlversuche beim Prüfen: jeder Versuch außer dem letzten, richtigen
const fehlversuche = (v) => (v ? v.versuche - (v.fertig ? 1 : 0) : 0);

// Ziel-Quiz, Teil 1: A1 + B1 am Handy. platz = 27 Zeichen (siehe A1B1_LOESUNG). Das Handy erfährt nur die Anzahl der Fehler.
export function aufgabenPruefen(z, id, platz, jetzt) {
  const p = z.personen[id];
  const d = p && p.duett ? z.duette[p.duett] : null;
  if (!d) return { ok: false, grund: 'kein-duett' };
  const s = String(platz ?? '');
  if (!A1B1_MUSTER.test(s)) return { ok: false, grund: 'ungueltig' };
  if (d.phase !== 'quiz') return { ok: true };
  if (!d.pruef) d.pruef = {};
  const v = d.pruef[id] || (d.pruef[id] = { versuche: 0, fehler: 0, fertig: 0 });
  if (v.fertig) return { ok: true };
  let fehler = 0;
  for (let i = 0; i < s.length; i++) if (s[i] !== A1B1_LOESUNG[i]) fehler++;
  v.versuche += 1;
  v.fehler = fehler;
  if (!fehler) v.fertig = jetzt;
  aufgabenFertig(z, d, jetzt);
  return { ok: true };
}

// Alle im Team fehlerfrei (oder die anderen sind schon lange weg) → Teil 2: Handeln-Check
function aufgabenFertig(z, d, jetzt) {
  if (d.phase !== 'quiz') return;
  const v = d.pruef || {};
  const fertige = d.mitglieder.filter((m) => v[m] && v[m].fertig);
  const offen = d.mitglieder.filter((m) => !(v[m] && v[m].fertig));
  const alle = !offen.length || (fertige.length && offen.every((m) => jetzt - z.personen[m].gesehen >= VENN_WEG_MS));
  if (alle) setzePhase(d, 'check', jetzt);
}

// AB 2: Venn-Diagramm. platz = 16 Buchstaben (m/b/k) in der Reihenfolge der Aussagen.
// Das Handy erfährt nur, WIE VIELE Nummern falsch stehen – nicht welche.
export function vennPruefen(z, id, platz, jetzt) {
  const p = z.personen[id];
  const d = p && p.duett ? z.duette[p.duett] : null;
  if (!d) return { ok: false, grund: 'kein-duett' };
  const s = String(platz ?? '');
  if (s.length !== VENN_LOESUNG.length || !/^[mbk]+$/.test(s)) return { ok: false, grund: 'ungueltig' };
  if (d.phase !== 'venn') return { ok: true };
  if (!d.venn) d.venn = {};
  const v = d.venn[id] || (d.venn[id] = { versuche: 0, fehler: 0, fertig: 0 });
  if (v.fertig) return { ok: true };
  let fehler = 0;
  for (let i = 0; i < s.length; i++) if (s[i] !== VENN_LOESUNG[i]) fehler++;
  v.versuche += 1;
  v.fehler = fehler;
  if (!fehler) v.fertig = jetzt;
  vennFertig(z, d, jetzt);
  return { ok: true };
}

// Alle im Team fehlerfrei (oder die anderen sind schon lange weg) → AB 2 im Ziel (Bonus-Etappen offen)
function vennFertig(z, d, jetzt) {
  if (d.phase !== 'venn' || geschlossen(z, 2)) return;
  const v = d.venn || {};
  const fertige = d.mitglieder.filter((m) => v[m] && v[m].fertig);
  const offen = d.mitglieder.filter((m) => !(v[m] && v[m].fertig));
  const alle = !offen.length || (fertige.length && offen.every((m) => jetzt - z.personen[m].gesehen >= VENN_WEG_MS));
  if (!alle) return;
  if (!d.punkte) d.punkte = {};
  // Nachzügler/in: War das Team schon fertig, bleiben Zeit und Punkte
  if (!d.punkte.venn) {
    if (!d.etappen) d.etappen = {};
    d.etappen.venn = Math.max(1, Math.max(...fertige.map((m) => v[m].fertig)) - ((d.phasenStart && d.phasenStart.venn) || d.phaseAt));
    d.vennFehler = fertige.reduce((x, m) => x + fehlversuche(v[m]), 0);
    d.punkte.venn = etappenPunkte(d.vennFehler, fertige.length);
  }
  d.nachzuegler = null;
  if (!d.vennAt) d.vennAt = jetzt;   // Einlauf am Etappenziel AB 2
  setzePhase(d, 'ziel2', jetzt);
}

// Partner kommt nicht: Duett in der Phase „treffen“ auflösen, wenn die anderen sich nicht mehr melden.
// AB 2: Wer AB 2 schon geöffnet hat und auf ein Team-Mitglied wartet, das sich nicht meldet, verlässt das alte Team
// und sucht ein neues (Code-Tausch). Die Ergebnisse von AB 1 bleiben beim alten Team.
export function partnerFehlt(z, id, jetzt) {
  const p = z.personen[id];
  const d = p && p.duett ? z.duette[p.duett] : null;
  if (!d) return { ok: false, grund: 'kein-duett' };
  const weg = d.mitglieder.filter((m) => m !== id && jetzt - z.personen[m].gesehen >= PARTNER_WEG_MS);
  if (!weg.length) return { ok: false, grund: 'partner-da' };
  if (p.ab2 && !AB2_PHASE(d)) {
    d.mitglieder = d.mitglieder.filter((x) => x !== id);
    if (!d.weg) d.weg = [];
    d.weg.push(p.name);
    p.duett = null;
    p.status = 'ab2';
    code2Vergeben(z, p);
    ab2TeamPruefen(z, d, jetzt);
    return { ok: true };
  }
  // Nachzügler/in kam in ein Team, das schon weiter war: Das Team bleibt in jedem Fall zusammen (Ergebnisse bleiben).
  // Nur die neue Person kann wieder herausgenommen werden – dann macht das Team dort weiter, wo es war.
  if (d.nachzuegler && ['quiz', 'check', 'ziel'].includes(d.vorNachzuegler) && (d.phase === 'treffen' || d.phase === 'erklaeren')) {
    if (!weg.includes(d.nachzuegler)) return { ok: false, grund: 'partner-da' };
    nachzueglerEntfernen(z, d, jetzt);
    return { ok: true };
  }
  if (d.phase === 'treffen' || d.phase === 'erklaeren') {
    for (const m of weg) {
      const q = z.personen[m];
      q.status = 'wartet'; q.duett = null;
      d.mitglieder = d.mitglieder.filter((x) => x !== m);
    }
    if (d.nachzuegler && !d.mitglieder.includes(d.nachzuegler)) { d.nachzuegler = null; d.vorNachzuegler = null; }
    if (d.mitglieder.length < 2) {
      p.status = 'wartet'; p.duett = null;   // fertigAt bleibt → steht vorne in der Warteschlange
      delete z.duette[d.id];
    } else {
      d.trio = d.mitglieder.length > 2;
      // Alle Übrigen haben den Code schon getippt → nicht im Code-Tausch hängen bleiben
      if (d.phase === 'treffen' && d.mitglieder.every((m) => d.codeOk && d.codeOk[m])) setzePhase(d, 'erklaeren', jetzt);
    }
  }
  return { ok: true };
}

function nachzueglerEntfernen(z, d, jetzt) {
  const q = z.personen[d.nachzuegler];
  q.status = 'wartet'; q.duett = null;   // fertigAt bleibt → kommt am Ende wieder in ein Team
  d.mitglieder = d.mitglieder.filter((x) => x !== d.nachzuegler);
  const faelle = new Set(d.mitglieder.map((m) => z.personen[m].fall));
  d.art = d.mitglieder.length < 2 ? 'solo' : (faelle.size > 1 ? 'ab' : 'gleich');
  d.trio = d.mitglieder.length > 2;
  const vorher = d.vorNachzuegler;
  d.nachzuegler = null; d.vorNachzuegler = null;
  setzePhase(d, vorher, jetzt);
}

function zielPruefen(z, d, jetzt) {
  if (d.phase !== 'check' || geschlossen(z, 1)) return;
  const mit = d.mitglieder.map((m) => z.personen[m]);
  const fertige = mit.filter((q) => q.quiz.fertig);
  const offen = mit.filter((q) => !q.quiz.fertig);
  const alleFertig = !offen.length || (fertige.length && offen.every((q) => jetzt - q.gesehen >= PARTNER_WEG_MS));
  if (!alleFertig) return;
  setzePhase(d, 'ziel', jetzt);
  d.nachzuegler = null; d.vorNachzuegler = null;   // Hinweis „neu im Team“ nur bis zum Etappenziel
  if (d.zielAt) return;   // Nachzügler/in: Das Team war schon am Etappenziel – Ankunftszeit und Punkte bleiben
  d.zielAt = jetzt;
  const v = d.pruef || {};
  const pruefFehler = d.mitglieder.reduce((x, m) => x + fehlversuche(v[m]), 0);
  let falsch = 0;
  for (const q of fertige) falsch += Object.values(q.quiz.antworten).filter((r) => !r).length;
  d.zielFehler = { pruefen: pruefFehler, fragen: falsch };
  if (!d.punkte) d.punkte = {};
  d.punkte.ziel = etappenPunkte(pruefFehler + falsch, d.mitglieder.length);
}

// Antwort im Handeln-Check (Ziel-Quiz, Teil 2). Nur die erste Antwort je Frage zählt.
export function antwort(z, id, frage, richtig, gesamt, jetzt) {
  const p = z.personen[id];
  const d = p && p.duett ? z.duette[p.duett] : null;
  if (!d) return { ok: false, grund: 'kein-duett' };
  if (d.phase !== 'check') return { ok: true };
  if (!QUIZ_FRAGEN.includes(frage)) return { ok: false, grund: 'ungueltig' };
  const n = Number(gesamt);
  if (!Number.isInteger(n) || n < 1 || n > QUIZ_FRAGEN.length) return { ok: false, grund: 'ungueltig' };
  if (!(frage in p.quiz.antworten)) p.quiz.antworten[frage] = !!richtig;
  if (!p.quiz.fertig && Object.keys(p.quiz.antworten).length >= n) p.quiz.fertig = jetzt;
  zielPruefen(z, d, jetzt);
  return { ok: true };
}

// Training vor dem Wortgitter: Jede Person markiert in einem kleinen Übungsgitter 4 Tiere (→ und ↓).
// stufe 'offen' = Training begonnen, 'fertig' = geschafft. Das Spiel startet für alle zugleich,
// sobald jede Person im Duett das Training geschafft hat (Zeitbonus zählt ab dann).
export function gitterUebung(z, id, stufe, jetzt) {
  const p = z.personen[id];
  const d = p && p.duett ? z.duette[p.duett] : null;
  if (!d || d.phase !== 'ziel') return { ok: false, grund: 'kein-duett' };
  if (stufe !== 'offen' && stufe !== 'fertig') return { ok: false, grund: 'ungueltig' };
  if (!d.gitter.uebung) d.gitter.uebung = {};
  if (d.gitter.uebung[id] !== 'fertig') d.gitter.uebung[id] = stufe;
  if (!d.gitter.start && d.mitglieder.every((m) => d.gitter.uebung[m] === 'fertig')) d.gitter.start = jetzt;
  return { ok: true };
}

// Älterer Weg (Start-Knopf ohne Training) – bleibt für Handys, die noch die alte Seite geladen haben
export function gitterStart(z, id, jetzt) {
  const p = z.personen[id];
  const d = p && p.duett ? z.duette[p.duett] : null;
  if (!d || d.phase !== 'ziel') return { ok: false, grund: 'kein-duett' };
  if (!d.gitter.start) d.gitter.start = jetzt;
  return { ok: true };
}

export function gitterWort(z, id, wort, jetzt) {
  const p = z.personen[id];
  const d = p && p.duett ? z.duette[p.duett] : null;
  if (!d || d.phase !== 'ziel' || !d.gitter.start) return { ok: false, grund: 'kein-spiel' };
  const w = String(wort || '').toUpperCase();
  if (!WOERTER.includes(w)) return { ok: false, grund: 'ungueltig' };
  if (!d.gitter.funde) d.gitter.funde = {};
  const vomTeam = gitterTeamFunde(d);
  if (!vomTeam[w] && !d.gitter.alleAt) {
    (d.gitter.funde[id] || (d.gitter.funde[id] = {}))[w] = jetzt;
    vomTeam[w] = id;
    let punkte = Object.keys(vomTeam).length * WORT_PUNKTE;
    if (WOERTER.every((x) => vomTeam[x])) {
      d.gitter.alleAt = jetzt;
      d.gitter.zeit = jetzt - d.gitter.start;
      d.gitter.bonus = gitterBonus(d.gitter.zeit);
      punkte += d.gitter.bonus;
    }
    d.gitter.punkte = punkte;
  }
  return { ok: true };
}

// Alle Wörter, die jemand im Team gefunden hat: { WORT: Geräte-ID der Person, die es gefunden hat }
function gitterTeamFunde(d) {
  const aus = {};
  const funde = (d.gitter && d.gitter.funde) || {};
  for (const m of Object.keys(funde)) for (const w of Object.keys(funde[m])) if (!aus[w]) aus[w] = m;
  return aus;
}

// Was ein Handy vom Wortgitter sieht: alle Funde des Teams – eigene (meine) und die der anderen (partner)
function gitterFuerHandy(z, d, id) {
  const funde = d.gitter.funde || {};
  const vomTeam = gitterTeamFunde(d);
  return {
    start: d.gitter.start, meine: Object.keys(vomTeam).filter((w) => vomTeam[w] === id),
    partner: Object.keys(vomTeam).filter((w) => vomTeam[w] !== id), punkte: d.gitter.punkte,
    zeit: d.gitter.zeit || 0, bonus: d.gitter.bonus || 0, fertig: !!d.gitter.alleAt,
    stand: d.mitglieder.map((m) => ({
      name: z.personen[m].name, ich: m === id, anzahl: Object.keys(funde[m] || {}).length,
      uebung: (d.gitter.uebung && d.gitter.uebung[m]) || ''
    }))
  };
}

// Skalen-Sprint: Bonus-Etappe von AB 2 – erst, wenn das Team das Venn-Diagramm richtig hat (Etappenziel AB 2)
export function sprint(z, id, punkte) {
  const p = z.personen[id];
  const n = Number(punkte);
  if (!p || !Number.isInteger(n) || n < 0 || n > SPRINT_MAX) return { ok: false, grund: 'ungueltig' };
  const d = p.duett ? z.duette[p.duett] : null;
  if (!d || d.phase !== 'ziel2') return { ok: false, grund: 'erst-venn' };
  p.sprint = Math.max(p.sprint || 0, n);
  return { ok: true };
}

/* ---------- AB 2: Team wiederfinden ---------- */

// Code (3 Ziffern) für Personen, die bei AB 2 ein Team suchen – im Raum eindeutig
function code2Vergeben(z, p) {
  const vergeben = Object.values(z.personen).filter((q) => q !== p && q.code2).map((q) => q.code2);
  let c;
  do { c = String(100 + zufallZahl(900)); } while (vergeben.includes(c));
  p.code2 = c;
  p.will = null;
  p.code2Letzter = '';
}

// Das Handy hat AB 2 geöffnet (QR-Code auf AB 2). Wer heute schon ein Team aus AB 1 hat, bleibt darin.
export function ab2Markieren(z, id, jetzt) {
  const p = z.personen[id];
  if (!p) return;
  if (!p.ab2) p.ab2 = jetzt;
  const d = p.duett ? z.duette[p.duett] : null;
  if (d) { ab2TeamPruefen(z, d, jetzt); return; }
  if (p.status === 'arbeitet' || p.status === 'wartet') { p.status = 'ab2'; code2Vergeben(z, p); }
}

// Team aus AB 1: Erst wenn alle Mitglieder AB 2 geöffnet haben, beginnt das Venn-Diagramm (Zeit ab jetzt).
function ab2TeamPruefen(z, d, jetzt) {
  if (!d || AB2_PHASE(d) || !d.mitglieder.length) return;
  if (d.mitglieder.every((m) => z.personen[m] && z.personen[m].ab2)) {
    d.ab = 2;
    d.venn = {};
    setzePhase(d, 'venn', jetzt);
  }
}

// Code-Tausch für AB 2: Jede Person tippt den Code vom Handy ihres Partners ein. Haben beide gegenseitig
// den richtigen Code, entsteht das Team (direkt beim Venn-Diagramm).
export function code2Eingeben(z, id, eingabe, jetzt) {
  const p = z.personen[id];
  if (!p || p.status !== 'ab2') return { ok: true };
  const c = String(eingabe ?? '').replace(/\D/g, '');
  const q = Object.values(z.personen).find((x) => x !== p && x.status === 'ab2' && x.code2 === c);
  if (!q) {
    p.code2Falsch = (p.code2Falsch || 0) + 1;
    p.code2Letzter = 'falsch';
    return { ok: true };
  }
  p.will = q.id;
  p.code2Letzter = 'richtig';
  if (q.will === p.id) {
    p.will = null; q.will = null;
    neuesDuett(z, [q, p], 'ab2', jetzt, 'venn');
  }
  return { ok: true };
}

// Partner ist heute nicht da → der Server teilt zu (ab2pool). Zurück geht, solange noch kein Team gebildet ist.
export function ab2Pool(z, id, zurueck, jetzt) {
  const p = z.personen[id];
  if (!p) return { ok: false, grund: 'unbekannt' };
  if (!zurueck && p.status === 'ab2') { p.status = 'ab2pool'; p.poolAt = jetzt; p.will = null; }
  if (zurueck && p.status === 'ab2pool') { p.status = 'ab2'; p.poolAt = 0; }
  return { ok: true };
}

// Zuteilung für AB 2 ohne Partner: immer zu zweit. Wer allein übrig bleibt, wartet, solange noch jemand ein Team sucht
// (Code-Tausch oder Pool). Erst am Ende kommt die Person nach TRIO_MS als Dritte/r in ein AB-2-Team – zuerst in ein Solo,
// dann in ein Team beim Venn-Diagramm, sonst in ein Team, das schon fertig ist (es macht das Venn-Diagramm mit ihr fertig,
// Punkte bleiben). Allein nur, wenn es gar kein AB-2-Team gibt.
export function paarenAb2(z, jetzt) {
  if (geschlossen(z, 2)) return;
  const alle = Object.values(z.personen);
  const pool = () => alle.filter((p) => p.status === 'ab2pool' && aktiv(p, jetzt)).sort((a, b) => a.poolAt - b.poolAt);
  const suchtNoch = (p) => alle.some((q) => q !== p && (q.status === 'ab2' || q.status === 'ab2pool') && jetzt - q.gesehen < WARTET_NOCH_MS);
  for (let schutz = 0; schutz < 100; schutz++) {
    const w = pool();
    if (w.length >= 2) { neuesDuett(z, [w[0], w[1]], 'ab2', jetzt, 'venn'); continue; }
    if (w.length === 1 && jetzt - w[0].poolAt >= TRIO_MS && !suchtNoch(w[0])) {
      const p = w[0];
      const ziel = Object.values(z.duette)
        .filter((d) => AB2_PHASE(d) && d.mitglieder.length < 3)
        .sort((a, b) => a.mitglieder.length - b.mitglieder.length
          || PHASEN_AB2.indexOf(a.phase) - PHASEN_AB2.indexOf(b.phase)
          || b.phaseAt - a.phaseAt)[0];
      if (ziel) {
        ziel.mitglieder.push(p.id);
        p.status = 'duett'; p.duett = ziel.id;
        ziel.trio = ziel.mitglieder.length > 2;
        if (ziel.art === 'solo') ziel.art = 'ab2';
        ziel.nachzuegler = p.id;
        if (ziel.phase !== 'venn') setzePhase(ziel, 'venn', jetzt);
      } else {
        neuesDuett(z, [p], 'solo', jetzt, 'venn');
      }
      continue;
    }
    break;
  }
}

/* ---------- Ansichten ---------- */

// Skalen-Sprint: Durchschnitt der Bestwerte im Team, umgerechnet auf höchstens 100 Rallye-Punkte
function sprintPunkte(z, d) {
  const n = Math.max(1, d.mitglieder.length);
  const summe = d.mitglieder.reduce((s2, m) => s2 + ((z.personen[m] && z.personen[m].sprint) || 0), 0);
  return Math.min(100, Math.round(summe / n / SPRINT_TEILER));
}

// Punkte eines Teams je Teil und je Wertung: ab1 = Etappenziel + Wortgitter, ab2 = Venn-Diagramm + Skalen-Sprint
export function punkteVon(z, d) {
  const pk = d.punkte || {};
  const aus = { ziel: pk.ziel || 0, venn: pk.venn || 0, gitter: (d.gitter && d.gitter.punkte) || 0, sprint: sprintPunkte(z, d) };
  aus.ab1 = aus.ziel + aus.gitter;
  aus.ab2 = aus.venn + aus.sprint;
  return aus;
}
// Welche Teams gehören in welche Wertung? AB 1: alle, die in AB 1 entstanden sind. AB 2: alle, die bei AB 2 sind.
const IN_AB1 = (d) => !d.nurAb2;
const IN_AB2 = (d) => d.ab === 2;

// Etappenziel-Einlauf AB 1 (Ziel-Quiz) bzw. AB 2 (Venn-Diagramm richtig)
export function rangliste(z) {
  return Object.values(z.duette).filter((d) => d.zielAt > 0).sort((a, b) => a.zielAt - b.zielAt || a.nr - b.nr);
}
export function rangliste2(z) {
  return Object.values(z.duette).filter((d) => d.vennAt > 0).sort((a, b) => a.vennAt - b.vennAt || a.nr - b.nr);
}

// Gesamtwertung AB 1 bzw. AB 2: alle Teams der Wertung nach Punkten; bei Gleichstand zählt, wer früher am Etappenziel war
export function gesamtListe(z) {
  return Object.values(z.duette).filter(IN_AB1).map((d) => ({ d, p: punkteVon(z, d).ab1 }))
    .sort((a, b) => b.p - a.p || (a.d.zielAt || Infinity) - (b.d.zielAt || Infinity) || a.d.nr - b.d.nr)
    .map((x) => x.d);
}
export function gesamtListe2(z) {
  return Object.values(z.duette).filter(IN_AB2).map((d) => ({ d, p: punkteVon(z, d).ab2 }))
    .sort((a, b) => b.p - a.p || (a.d.vennAt || Infinity) - (b.d.vennAt || Infinity) || a.d.nr - b.d.nr)
    .map((x) => x.d);
}

function statistik(z, jetzt) {
  const s = { arbeiten: 0, warten: 0, duette: 0, imZiel: 0, personen: 0, ab2Suchen: 0, ab2Teams: 0, ab2Venn: 0, ab2Ziel: 0 };
  for (const p of Object.values(z.personen)) {
    s.personen++;
    if (p.status === 'arbeitet' && jetzt - p.gesehen < ARBEITET_MS) s.arbeiten++;
    if (p.status === 'wartet') s.warten++;
    if (p.status === 'ab2' || p.status === 'ab2pool') s.ab2Suchen++;
  }
  for (const d of Object.values(z.duette)) {
    if (IN_AB1(d)) { s.duette++; if (d.zielAt > 0) s.imZiel++; }
    if (IN_AB2(d)) { s.ab2Teams++; if (d.phase === 'venn') s.ab2Venn++; if (d.vennAt > 0) s.ab2Ziel++; }
  }
  return s;
}

export function handyAnsicht(z, id, jetzt) {
  const p = z.personen[id];
  if (!p) return { ok: false, grund: 'unbekannt' };
  const aus = {
    ok: true, jetzt,
    ich: { name: p.name, fall: p.fall, status: p.status, wartetSeit: p.fertigAt ? jetzt - p.fertigAt : 0, quiz: p.quiz, sprint: p.sprint || 0,
      codeFalsch: p.codeFalsch || 0, codeLetzter: p.codeLetzter || '', ab2: !!p.ab2 },
    statistik: statistik(z, jetzt), schluss: schlussStand(z)
  };
  // AB 2: Team per Code suchen bzw. auf Zuteilung warten
  if (p.status === 'ab2' || p.status === 'ab2pool') {
    const will = p.will && z.personen[p.will] && z.personen[p.will].status === 'ab2' ? z.personen[p.will] : null;
    aus.ab2 = {
      code: p.code2 || '', will: will ? will.name : '', letzter: p.code2Letzter || '', falsch: p.code2Falsch || 0,
      gewollt: Object.values(z.personen).filter((q) => q.will === p.id && q.status === 'ab2').map((q) => q.name),
      poolSeit: p.status === 'ab2pool' ? jetzt - p.poolAt : 0
    };
  }
  const d = p.duett ? z.duette[p.duett] : null;
  if (d) {
    const einlauf = rangliste(z);
    const gesamt = gesamtListe(z);
    const gesamt2 = gesamtListe2(z);
    const zielPlatz = einlauf.findIndex((x) => x.id === d.id);
    aus.duett = {
      id: d.id, nr: d.nr, emoji: d.emoji, tier: d.tier, farbe: d.farbe, art: d.art, trio: !!d.trio, ab: d.ab || 1,
      phase: d.phase, phaseSeit: jetzt - d.phaseAt, seed: d.seed,
      mitglieder: d.mitglieder.map((m) => {
        const q = z.personen[m];
        return { name: q.name, fall: q.fall, ich: m === id, aktiv: aktiv(q, jetzt), quizFertig: !!q.quiz.fertig, sprint: q.sprint || 0,
          codeOk: !!(d.codeOk && d.codeOk[m]), erklaert: !!(d.erklaert && d.erklaert[m]),
          pruefFertig: !!(d.pruef && d.pruef[m] && d.pruef[m].fertig),
          vennFertig: !!(d.venn && d.venn[m] && d.venn[m].fertig), ab2: !!q.ab2 };
      }),
      meinCode: (d.codes && d.codes[id]) || '',
      codeVon: d.mitglieder.length > 1 ? z.personen[codeZiel(d, id)].name : '',
      // Wer muss MEINEN Code noch eintippen? (Nur dann zeigt das Handy den eigenen Code groß an.)
      codeGesucht: d.mitglieder.filter((m) => m !== id && codeZiel(d, m) === id && !(d.codeOk && d.codeOk[m])).map((m) => z.personen[m].name),
      nachzuegler: d.nachzuegler && d.nachzuegler !== id && z.personen[d.nachzuegler] ? z.personen[d.nachzuegler].name : '',
      binNachzuegler: d.nachzuegler === id,
      pruef: (d.pruef && d.pruef[id]) || null,
      venn: (d.venn && d.venn[id]) || null,
      zielPlatz: zielPlatz >= 0 ? zielPlatz + 1 : 0, imZiel: einlauf.length,
      zielFehler: d.zielFehler || null, vennFehler: d.vennFehler || 0,
      punkte: punkteVon(z, d),
      gesamtPlatz: gesamt.findIndex((x) => x.id === d.id) + 1, gesamtVon: gesamt.length,
      gesamtPlatz2: gesamt2.findIndex((x) => x.id === d.id) + 1, gesamtVon2: gesamt2.length,
      gitter: gitterFuerHandy(z, d, id)
    };
  }
  return aus;
}

export function beamerAnsicht(z, jetzt) {
  const personen = Object.values(z.personen).map((p) => ({
    ref: p.ref || (p.ref = neueRef(z)), name: p.name, fall: p.fall, status: p.status, aktiv: aktiv(p, jetzt), duett: p.duett, ab2: !!p.ab2,
    wartetSeit: p.status === 'wartet' ? jetzt - p.fertigAt : 0
  }));
  const duette = Object.values(z.duette).map((d) => ({
    id: d.id, nr: d.nr, emoji: d.emoji, tier: d.tier, farbe: d.farbe, art: d.art, trio: !!d.trio, phase: d.phase, ab: d.ab || 1,
    namen: d.mitglieder.map((m) => z.personen[m].name).concat(d.weg || []),
    zielAt: d.zielAt, vennAt: d.vennAt || 0, inAb1: IN_AB1(d), inAb2: IN_AB2(d), punkte: punkteVon(z, d), gitterAlle: !!d.gitter.alleAt,
    zielFehler: d.zielFehler ? d.zielFehler.pruefen + d.zielFehler.fragen : 0
  }));
  return { ok: true, jetzt, angelegt: z.angelegt, personen, duette,
    rangliste: rangliste(z).map((d) => d.id), gesamt: gesamtListe(z).map((d) => d.id),
    rangliste2: rangliste2(z).map((d) => d.id), gesamt2: gesamtListe2(z).map((d) => d.id), statistik: statistik(z, jetzt),
    schluss: schlussStand(z) };
}

/* ---------- Beamer: Bearbeitung schließen (Siegerehrung) bzw. wieder öffnen ----------
   d = { ab: 1 | 2, an: true (schließen) | false (wieder öffnen) }. Ohne PIN wie „Einträge entfernen“. */
export function beamerSchluss(z, d, jetzt) {
  const ab = Number(d.ab) === 2 ? 'ab2' : 'ab1';
  if (!z.schluss) z.schluss = { ab1: 0, ab2: 0 };
  z.schluss[ab] = d.an ? (z.schluss[ab] || jetzt) : 0;
  return { ok: true };
}

/* ---------- Beamer: alte Einträge entfernen ----------
   Ohne PIN (die Lehrkraft vertraut der Klasse; den Beamer-Link bekommen die SuS nicht). Vorher fragt der Beamer nach. */
// Kurze Zufallskennung je Person für den Beamer (statt der Geräte-ID)
function neueRef(z) {
  const vergeben = new Set(Object.values(z.personen).map((p) => p.ref));
  let r;
  do { r = 'p' + zufallZahl(36 ** 6).toString(36); } while (vergeben.has(r));
  return r;
}

function personLoeschen(z, id, jetzt) {
  const p = z.personen[id];
  if (!p) return;
  const d = p.duett ? z.duette[p.duett] : null;
  if (d) {
    d.mitglieder = d.mitglieder.filter((m) => m !== id);
    if (d.nachzuegler === id) { d.nachzuegler = null; d.vorNachzuegler = null; }
    if (!d.mitglieder.length) delete z.duette[d.id];
    else d.trio = d.mitglieder.length > 2;
  }
  delete z.personen[id];
  if (!z.entfernt) z.entfernt = {};
  z.entfernt[id] = jetzt;   // das Handy meldet sich nicht still wieder an
}

// d = { art: 'person' | 'team', ref, team }
export function beamerEntfernen(z, d, jetzt) {
  if (d.art === 'person') {
    const p = Object.values(z.personen).find((x) => x.ref && x.ref === d.ref);
    if (!p) return { ok: false, grund: 'nicht-gefunden' };
    personLoeschen(z, p.id, jetzt);
    return { ok: true };
  }
  if (d.art === 'team') {
    const team = z.duette[String(d.team || '')];
    if (!team) return { ok: false, grund: 'nicht-gefunden' };
    for (const m of team.mitglieder.slice()) personLoeschen(z, m, jetzt);
    delete z.duette[team.id];
    return { ok: true };
  }
  return { ok: false, grund: 'ungueltig' };
}

/* ---------- Eine Anfrage vom Handy ausführen (Raum z wird verändert) ---------- */
export function ausfuehren(z, d, jetzt) {
  const id = idPruefen(d.geraeteId);
  if (!id) return { ok: false, grund: 'ungueltig' };
  let erg = { ok: true };
  const p = z.personen[id];
  const ab2 = Number(d.ab) === 2;
  if (d.aktion === 'anmelden') {
    const name = namePruefen(d.name);
    if (!name) return { ok: false, grund: 'ungueltig' };
    erg = anmelden(z, id, name, jetzt, d.fall, ab2, d.wieder === true, d.bestaetigt === true);
    if (erg.ok && erg.uebernehmen) {
      // Handy übernimmt den vorhandenen Eintrag: Ansicht dieser Person, mit ihrer Kennung
      const uid = erg.uebernehmen;
      if (ab2 && !geschlossen(z, 2)) ab2Markieren(z, uid, jetzt);
      return { ...handyAnsicht(z, uid, jetzt), geraeteId: uid };
    }
    if (erg.ok && ab2 && !geschlossen(z, 2)) ab2Markieren(z, id, jetzt);
  } else if (!p) {
    return { ok: false, grund: 'unbekannt' };
  } else {
    p.gesehen = jetzt;
    // Bearbeitung dieser AB geschlossen (Siegerehrung): nur noch den Stand abfragen. ok, damit das Handy nichts wiederholt.
    if (geschlossen(z, ab2 ? 2 : 1) && d.aktion !== 'stand') return { ...handyAnsicht(z, id, jetzt), beendet: true };
    if (ab2 && !geschlossen(z, 2)) ab2Markieren(z, id, jetzt);
    switch (d.aktion) {
      case 'stand': break;
      case 'fertig': erg = fertig(z, id, jetzt); break;
      case 'zurueck': erg = zurueck(z, id); break;
      case 'weiter': erg = weiter(z, id, String(d.von || ''), jetzt); break;
      case 'code': erg = codeEingeben(z, id, d.code, jetzt); break;
      case 'code2': erg = code2Eingeben(z, id, d.code, jetzt); break;
      case 'ab2Pool': erg = ab2Pool(z, id, false, jetzt); break;
      case 'ab2PoolZurueck': erg = ab2Pool(z, id, true, jetzt); break;
      case 'venn': erg = vennPruefen(z, id, d.platz, jetzt); break;
      case 'aufgaben': erg = aufgabenPruefen(z, id, d.platz, jetzt); break;
      case 'partnerFehlt': erg = partnerFehlt(z, id, jetzt); break;
      case 'antwort': erg = antwort(z, id, String(d.frage || ''), d.richtig === true, d.gesamt, jetzt); break;
      case 'gitterStart': erg = gitterStart(z, id, jetzt); break;
      case 'gitterUebung': erg = gitterUebung(z, id, d.stufe, jetzt); break;
      case 'wort': erg = gitterWort(z, id, d.wort, jetzt); break;
      case 'sprint': erg = sprint(z, id, d.punkte); break;
      default: return { ok: false, grund: 'ungueltig' };
    }
  }
  if (!erg.ok) return erg;
  paaren(z, jetzt);
  paarenAb2(z, jetzt);
  // Venn und Ziel auch prüfen, wenn ein Partner verschwunden ist
  const q = z.personen[id];
  if (q && q.duett && z.duette[q.duett]) {
    const dq = z.duette[q.duett];
    if (!geschlossen(z, AB2_PHASE(dq) ? 2 : 1)) {
      erklaertPruefen(z, dq, jetzt); aufgabenFertig(z, dq, jetzt); vennFertig(z, dq, jetzt); zielPruefen(z, dq, jetzt);
    }
  }
  return handyAnsicht(z, id, jetzt);
}

/* ---------- HTTP-Weg (Worker und Test-Server benutzen dieselbe Funktion) ----------
 *   POST /api/duett          { klasse, geraeteId, aktion, … }   → Handy-Ansicht
 *   GET  /api/duett/beamer?klasse=k2                         → Beamer-Ansicht (ohne Kennwort, nur lesen)
 *   POST /api/duett/beamer/entfernen { klasse, art, ref|team }  → alten Eintrag entfernen
 *   POST /api/duett/beamer/schluss   { klasse, ab, an }         → Bearbeitung schließen (Siegerehrung) / wieder öffnen
 * holeRaum(schluessel) liefert ein Objekt mit aktion(d) und beamer() (Durable Object bzw. Test-Speicher). */
export async function duettWeg(request, url, holeRaum, json) {
  const weg = url.pathname.replace(/\/+$/, '');
  const jetzt = Date.now();
  if (weg === '/api/duett/beamer/entfernen' && request.method === 'POST') {
    let d = null;
    try {
      const text = await request.text();
      if (text.length <= 500) d = JSON.parse(text);
    } catch (e) { d = null; }
    if (!d || typeof d !== 'object' || !KLASSEN.includes(d.klasse)) return json({ ok: false, grund: 'ungueltig' }, 400);
    const erg = await holeRaum(d.klasse + '-' + tagBerlin(jetzt)).entfernen({ art: d.art, ref: String(d.ref || ''), team: String(d.team || '') });
    return json(erg, erg.ok ? 200 : 400);
  }
  if (weg === '/api/duett/beamer/schluss' && request.method === 'POST') {
    let d = null;
    try {
      const text = await request.text();
      if (text.length <= 200) d = JSON.parse(text);
    } catch (e) { d = null; }
    if (!d || typeof d !== 'object' || !KLASSEN.includes(d.klasse)) return json({ ok: false, grund: 'ungueltig' }, 400);
    return json(await holeRaum(d.klasse + '-' + tagBerlin(jetzt)).schluss({ ab: Number(d.ab) === 2 ? 2 : 1, an: d.an === true }));
  }
  if (weg === '/api/duett/beamer' && request.method === 'GET') {
    const klasse = url.searchParams.get('klasse') || '';
    if (!KLASSEN.includes(klasse)) return json({ ok: false, grund: 'ungueltig' }, 400);
    return json(await holeRaum(klasse + '-' + tagBerlin(jetzt)).beamer());
  }
  if (weg === '/api/duett' && request.method === 'POST') {
    let d = null;
    try {
      const text = await request.text();
      if (text.length <= 2000) d = JSON.parse(text);
    } catch (e) { d = null; }
    if (!d || typeof d !== 'object' || !KLASSEN.includes(d.klasse)) return json({ ok: false, grund: 'ungueltig' }, 400);
    const erg = await holeRaum(d.klasse + '-' + tagBerlin(jetzt)).aktion(d);
    return json(erg, erg.ok ? 200 : (erg.grund === 'unbekannt' ? 404 : (erg.grund === 'entfernt' ? 410 : (erg.grund === 'name' ? 409 : 400))));
  }
  return json({ ok: false, grund: 'nicht-gefunden' }, 404);
}
