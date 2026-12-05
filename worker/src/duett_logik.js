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
 *        Ablauf je Duett:   treffen (Code-Tausch) → erklaeren1 → erklaeren2 (Etappe 1) → quiz (Etappe 2) → ziel
 *                           (danach Bonus-Etappen). Gesamtwertung = Zieleinlauf von AB 1.
 * AB 2 – Das Handy schickt bei jeder Anfrage ab: 2 mit (QR-Code auf AB 2 → duett.html?ab=2).
 *        Am selben Tag mit Team aus AB 1: Sobald alle im Team AB 2 geöffnet haben → venn → ziel2.
 *        Sonst (z. B. eine Woche später, der Raum ist dann neu): Status „ab2“ mit eigenem Code. Zwei Personen
 *        tippen gegenseitig ihre Codes ein → neues Team, startet direkt bei venn. Partner fehlt → „ab2pool“:
 *        der Server teilt zu (zu zweit, Rest nach TRIO_MS als Trio oder allein).
 * Etappenwertungen (Top 10): quiz und venn nach der Zeit für genau diese Etappe (quiz inkl. Strafsekunden),
 * Wortgitter und Skalen-Sprint nach Punkten.
 *
 * Zuteilung (automatisch bei jeder Abfrage):
 *   - Die wartende Person, die am längsten wartet, bekommt die nächste wartende Person mit dem ANDEREN Fall.
 *   - Gleicher Fall nur, wenn niemand mit dem anderen Fall mehr arbeitet – oder nach GLEICH_MS Wartezeit.
 *   - Allein übrig und niemand arbeitet mehr: nach TRIO_MS ins jüngste Duett (Trio), sonst Solo.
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
// in dieser Zeit irgendwann gemeldet hat. Nach TRIO_SPAET_MS bildet der Server trotzdem ein Trio/Solo.
export const ARBEITET_MS = 25 * 60 * 1000;
export const TRIO_SPAET_MS = 5 * 60 * 1000;
export const STRAFE_S = 30;
// Wortgitter: Jede Person im Duett sucht alle Wörter selbst (Funde werden beim Partner nicht markiert).
// Ein Wort bringt Punkte (1 je Buchstabe), sobald ALLE im Duett es gefunden haben. Das Duett ist fertig,
// wenn alle alle Wörter haben. Kein Zeitlimit. Zeitbonus (Zeit bis die letzte Person fertig ist):
// 1 Punkt für je BONUS_PRO_S Sekunden unter BONUS_S (also höchstens 150 Punkte, nach 15 Minuten 0).
export const BONUS_S = 15 * 60;
export const BONUS_PRO_S = 6;
export const MAX_PERSONEN = 60;

export const PHASEN_AB1 = ['treffen', 'erklaeren1', 'erklaeren2', 'quiz', 'ziel'];
export const PHASEN_AB2 = ['venn', 'ziel2'];
export const PHASEN = PHASEN_AB1.concat(PHASEN_AB2);
const AB2_PHASE = (d) => PHASEN_AB2.includes(d.phase);
const IM_ZIEL = (d) => d.phase === 'ziel' || d.phase === 'ziel2';

// Lösung des Venn-Diagramms (AB 2), Aussage 1–16: m = nur Mia, k = nur Frau Kern, b = beide.
// Muss zu W6.venn.aussagen in docs/w6/inhalte.js und zum AB 2 passen.
export const VENN_LOESUNG = 'bmbkbmbkmkbmbkbb';
export const ETAPPEN = ['quiz', 'venn', 'gitter', 'sprint'];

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

// Kennungen der Quizfragen (Ziel-Quiz) – müssen zu docs/w6/inhalte.js passen
export const QUIZ_FRAGEN = ['za1', 'za2', 'za3', 'zb1', 'zb2', 'zb3', 'zg1', 'zg2'];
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

function fallZuteilen(z) {
  let a = 0; let b = 0;
  for (const p of Object.values(z.personen)) { if (p.fall === 'A') a++; else if (p.fall === 'B') b++; }
  if (a < b) return 'A';
  if (b < a) return 'B';
  return zufallZahl(2) === 0 ? 'A' : 'B';
}

/* ---------- Aktionen (jede bekommt den Raum z und die Uhrzeit) ---------- */

// wunsch: Fall, den das Handy schon ohne Netz bekommen hatte (nur für neue Personen).
// ab2: neue Person kommt über AB 2 → kein Fall, sucht gleich ihr Team per Code.
export function anmelden(z, id, name, jetzt, wunsch, ab2) {
  let p = z.personen[id];
  if (!p) {
    if (Object.keys(z.personen).length >= MAX_PERSONEN) return { ok: false, grund: 'voll' };
    p = { id, name, fall: ab2 ? '' : (wunsch === 'A' || wunsch === 'B' ? wunsch : fallZuteilen(z)), status: 'arbeitet', angemeldet: jetzt, fertigAt: 0, gesehen: jetzt, duett: null, quiz: { antworten: {}, fertig: 0 }, sprint: 0 };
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
    zielAt: 0, strafe: 0, seed: 1 + zufallZahl(2147483646),
    codes: {}, codeOk: {}, venn: {}, etappen: {},
    gitter: { start: 0, funde: {}, punkte: 0 }
  };
  // AB 1 allein (niemand mehr frei): ohne Treffen gleich Etappe 1 (den anderen Fall selbst lesen), dann Quiz.
  // AB 2: start = 'venn'.
  if (start === 'venn') d.ab = 2;
  setzePhase(d, start || (art === 'solo' ? 'erklaeren1' : 'treffen'), jetzt);
  for (const p of mitglieder) codeVergeben(d, p.id);
  z.duette[id] = d;
  for (const p of mitglieder) { p.status = 'duett'; p.duett = id; }
  return d;
}

// Bildet neue Duette aus den Wartenden. Liefert die Liste der neuen Duett-Kennungen.
export function paaren(z, jetzt) {
  const neu = [];
  const personen = Object.values(z.personen);
  const wartend = () => personen.filter((p) => p.status === 'wartet' && aktiv(p, jetzt)).sort((a, b) => a.fertigAt - b.fertigAt);
  const arbeitetNoch = (p) => p.status === 'arbeitet' && jetzt - p.gesehen < ARBEITET_MS;
  const arbeitendMitFall = (fall) => personen.some((p) => arbeitetNoch(p) && p.fall === fall);
  const arbeitendIrgendwer = () => personen.some(arbeitetNoch);

  for (let schutz = 0; schutz < 100; schutz++) {
    const w = wartend();
    if (!w.length) break;
    const p = w[0];
    const wartezeit = jetzt - p.fertigAt;
    const andere = w.slice(1);
    let partner = andere.find((q) => q.fall !== p.fall);
    let art = 'ab';
    if (!partner && andere.length && (!arbeitendMitFall(p.fall === 'A' ? 'B' : 'A') || wartezeit >= GLEICH_MS)) {
      partner = andere[0];
      art = 'gleich';
    }
    if (partner) {
      neu.push(neuesDuett(z, [p, partner], art, jetzt).id);
      continue;
    }
    // Allein übrig
    if (!andere.length && ((!arbeitendIrgendwer() && wartezeit >= TRIO_MS) || wartezeit >= TRIO_SPAET_MS)) {
      const ziel = Object.values(z.duette)
        .filter((d) => d.mitglieder.length === 2 && ['treffen', 'erklaeren1', 'erklaeren2'].includes(d.phase))
        .sort((a, b) => b.angelegt - a.angelegt)[0];
      if (ziel) {
        ziel.mitglieder.push(p.id);
        codeVergeben(ziel, p.id);
        p.status = 'duett'; p.duett = ziel.id;
        const faelle = new Set(ziel.mitglieder.map((m) => z.personen[m].fall));
        ziel.art = faelle.size > 1 ? 'ab' : 'gleich';
        ziel.trio = true;
      } else {
        neu.push(neuesDuett(z, [p], 'solo', jetzt).id);
      }
      continue;
    }
    break;   // weiter warten
  }
  return neu;
}

// AB 1: erklaeren1 → erklaeren2 → quiz. Gleicher Fall oder allein: nur eine Runde (Lösungen vergleichen bzw.
// den anderen Fall selbst lesen), dann gleich das Ziel-Quiz.
function naechstePhase(d) {
  if (d.phase === 'erklaeren1') return d.art === 'ab' ? 'erklaeren2' : 'quiz';
  return 'quiz';
}

// Ein Team-Mitglied tippt „Weiter“. „von“ = Phase, die das Handy gerade zeigt (verhindert Doppelklicks).
// Aus „treffen“ geht es nur mit dem Code-Tausch weiter, aus „venn“ nur mit einem fehlerfreien Venn-Diagramm.
export function weiter(z, id, von, jetzt) {
  const p = z.personen[id];
  const d = p && p.duett ? z.duette[p.duett] : null;
  if (!d) return { ok: false, grund: 'kein-duett' };
  if (d.phase === von && ['erklaeren1', 'erklaeren2'].includes(von)) setzePhase(d, naechstePhase(d), jetzt);
  return { ok: true };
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
  if (d.mitglieder.every((m) => d.codeOk[m])) setzePhase(d, 'erklaeren1', jetzt);
  return { ok: true };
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
  if (d.phase !== 'venn') return;
  const v = d.venn || {};
  const fertige = d.mitglieder.filter((m) => v[m] && v[m].fertig);
  const offen = d.mitglieder.filter((m) => !(v[m] && v[m].fertig));
  const alle = !offen.length || (fertige.length && offen.every((m) => jetzt - z.personen[m].gesehen >= VENN_WEG_MS));
  if (!alle) return;
  if (!d.etappen) d.etappen = {};
  d.etappen.venn = Math.max(1, Math.max(...fertige.map((m) => v[m].fertig)) - ((d.phasenStart && d.phasenStart.venn) || d.phaseAt));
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
  if (d.phase === 'treffen' || d.phase === 'erklaeren1') {
    for (const m of weg) {
      const q = z.personen[m];
      q.status = 'wartet'; q.duett = null;
      d.mitglieder = d.mitglieder.filter((x) => x !== m);
    }
    if (d.mitglieder.length < 2) {
      p.status = 'wartet'; p.duett = null;   // fertigAt bleibt → steht vorne in der Warteschlange
      delete z.duette[d.id];
    }
  }
  return { ok: true };
}

function zielPruefen(z, d, jetzt) {
  if (d.phase !== 'quiz') return;
  const mit = d.mitglieder.map((m) => z.personen[m]);
  const fertige = mit.filter((q) => q.quiz.fertig);
  const offen = mit.filter((q) => !q.quiz.fertig);
  const alleFertig = !offen.length || (fertige.length && offen.every((q) => jetzt - q.gesehen >= PARTNER_WEG_MS));
  if (!alleFertig) return;
  const quizStart = (d.phasenStart && d.phasenStart.quiz) || d.phaseAt;
  setzePhase(d, 'ziel', jetzt);
  d.zielAt = Math.max(...fertige.map((q) => q.quiz.fertig));
  let falsch = 0;
  for (const q of fertige) falsch += Object.values(q.quiz.antworten).filter((r) => !r).length;
  d.strafe = falsch * STRAFE_S;
  if (!d.etappen) d.etappen = {};
  d.etappen.quiz = Math.max(1, d.zielAt - quizStart) + d.strafe * 1000;
}

// Antwort im Ziel-Quiz. Nur die erste Antwort je Frage zählt.
export function antwort(z, id, frage, richtig, gesamt, jetzt) {
  const p = z.personen[id];
  const d = p && p.duett ? z.duette[p.duett] : null;
  if (!d) return { ok: false, grund: 'kein-duett' };
  if (d.phase !== 'quiz') return { ok: true };
  if (!QUIZ_FRAGEN.includes(frage)) return { ok: false, grund: 'ungueltig' };
  const n = Number(gesamt);
  if (!Number.isInteger(n) || n < 1 || n > QUIZ_FRAGEN.length) return { ok: false, grund: 'ungueltig' };
  if (!(frage in p.quiz.antworten)) p.quiz.antworten[frage] = !!richtig;
  if (!p.quiz.fertig && Object.keys(p.quiz.antworten).length >= n) p.quiz.fertig = jetzt;
  zielPruefen(z, d, jetzt);
  return { ok: true };
}

// Training vor dem Wortgitter: Jede Person markiert in einem kleinen Übungsgitter alle 8 Richtungen.
// stufe 'offen' = Training begonnen, 'fertig' = geschafft. Das Spiel startet für alle zugleich,
// sobald jede Person im Duett das Training geschafft hat (Zeitbonus zählt ab dann).
export function gitterUebung(z, id, stufe, jetzt) {
  const p = z.personen[id];
  const d = p && p.duett ? z.duette[p.duett] : null;
  if (!d || !IM_ZIEL(d)) return { ok: false, grund: 'kein-duett' };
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
  if (!d || !IM_ZIEL(d)) return { ok: false, grund: 'kein-duett' };
  if (!d.gitter.start) d.gitter.start = jetzt;
  return { ok: true };
}

export function gitterWort(z, id, wort, jetzt) {
  const p = z.personen[id];
  const d = p && p.duett ? z.duette[p.duett] : null;
  if (!d || !IM_ZIEL(d) || !d.gitter.start) return { ok: false, grund: 'kein-spiel' };
  const w = String(wort || '').toUpperCase();
  if (!WOERTER.includes(w)) return { ok: false, grund: 'ungueltig' };
  if (!d.gitter.funde) d.gitter.funde = {};
  const meine = d.gitter.funde[id] || (d.gitter.funde[id] = {});
  if (!meine[w] && !d.gitter.alleAt) {
    meine[w] = jetzt;
    const vonAllen = (x) => d.mitglieder.every((m) => d.gitter.funde[m] && d.gitter.funde[m][x]);
    let punkte = 0;
    for (const x of WOERTER) if (vonAllen(x)) punkte += x.length;
    if (WOERTER.every(vonAllen)) {
      d.gitter.alleAt = jetzt;
      d.gitter.zeit = jetzt - d.gitter.start;
      d.gitter.bonus = gitterBonus(d.gitter.zeit);
      punkte += d.gitter.bonus;
    }
    d.gitter.punkte = punkte;
  }
  return { ok: true };
}

// Was ein Handy vom Wortgitter sieht: nur die eigenen Funde, vom Partner nur die Anzahl
function gitterFuerHandy(z, d, id) {
  const funde = d.gitter.funde || {};
  return {
    start: d.gitter.start, meine: Object.keys(funde[id] || {}), punkte: d.gitter.punkte,
    zeit: d.gitter.zeit || 0, bonus: d.gitter.bonus || 0, fertig: !!d.gitter.alleAt,
    stand: d.mitglieder.map((m) => ({
      name: z.personen[m].name, ich: m === id, anzahl: Object.keys(funde[m] || {}).length,
      uebung: (d.gitter.uebung && d.gitter.uebung[m]) || ''
    }))
  };
}

export function sprint(z, id, punkte) {
  const p = z.personen[id];
  const n = Number(punkte);
  if (!p || !Number.isInteger(n) || n < 0 || n > SPRINT_MAX) return { ok: false, grund: 'ungueltig' };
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

// Zuteilung für AB 2 ohne Partner: immer zu zweit; wer allein übrig bleibt, kommt nach TRIO_MS
// in das jüngste AB-2-Team (Trio) – oder arbeitet allein.
export function paarenAb2(z, jetzt) {
  const pool = () => Object.values(z.personen).filter((p) => p.status === 'ab2pool' && aktiv(p, jetzt)).sort((a, b) => a.poolAt - b.poolAt);
  for (let schutz = 0; schutz < 100; schutz++) {
    const w = pool();
    if (w.length >= 2) { neuesDuett(z, [w[0], w[1]], 'ab2', jetzt, 'venn'); continue; }
    if (w.length === 1 && jetzt - w[0].poolAt >= TRIO_MS) {
      const p = w[0];
      const ziel = Object.values(z.duette)
        .filter((d) => d.ab === 2 && d.phase === 'venn' && d.mitglieder.length === 2)
        .sort((a, b) => b.phaseAt - a.phaseAt)[0];
      if (ziel) {
        ziel.mitglieder.push(p.id);
        p.status = 'duett'; p.duett = ziel.id;
        ziel.trio = true;
      } else {
        neuesDuett(z, [p], 'solo', jetzt, 'venn');
      }
      continue;
    }
    break;
  }
}

/* ---------- Ansichten ---------- */

function zielZeit(d) { return d.zielAt + d.strafe * 1000; }

// Gesamtwertung (Zieleinlauf von AB 1) – Teams, die danach AB 2 machen, bleiben darin
export function rangliste(z) {
  return Object.values(z.duette).filter((d) => d.zielAt > 0).sort((a, b) => zielZeit(a) - zielZeit(b) || a.nr - b.nr);
}

function sprintSumme(z, d) {
  return d.mitglieder.reduce((s, m) => s + ((z.personen[m] && z.personen[m].sprint) || 0), 0);
}

// Etappen-Rangliste: venn/quiz nach Zeit (kürzer = besser), gitter/sprint nach Punkten (mehr = besser)
export function etappenRang(z, key) {
  const alle = Object.values(z.duette);
  if (key === 'gitter') return alle.filter((x) => x.gitter.punkte > 0).map((x) => ({ id: x.id, nr: x.nr, wert: x.gitter.punkte })).sort((a, b) => b.wert - a.wert || a.nr - b.nr);
  if (key === 'sprint') return alle.map((x) => ({ id: x.id, nr: x.nr, wert: sprintSumme(z, x) })).filter((x) => x.wert > 0).sort((a, b) => b.wert - a.wert || a.nr - b.nr);
  return alle.filter((x) => x.etappen && x.etappen[key] > 0).map((x) => ({ id: x.id, nr: x.nr, wert: x.etappen[key] })).sort((a, b) => a.wert - b.wert || a.nr - b.nr);
}

function statistik(z, jetzt) {
  const s = { arbeiten: 0, warten: 0, duette: 0, imZiel: 0, personen: 0, ab2Suchen: 0, ab2Ziel: 0 };
  for (const p of Object.values(z.personen)) {
    s.personen++;
    if (p.status === 'arbeitet' && jetzt - p.gesehen < ARBEITET_MS) s.arbeiten++;
    if (p.status === 'wartet') s.warten++;
    if (p.status === 'ab2' || p.status === 'ab2pool') s.ab2Suchen++;
  }
  for (const d of Object.values(z.duette)) { s.duette++; if (d.zielAt > 0) s.imZiel++; if (d.phase === 'ziel2') s.ab2Ziel++; }
  return s;
}

export function handyAnsicht(z, id, jetzt) {
  const p = z.personen[id];
  if (!p) return { ok: false, grund: 'unbekannt' };
  const aus = {
    ok: true, jetzt,
    ich: { name: p.name, fall: p.fall, status: p.status, wartetSeit: p.fertigAt ? jetzt - p.fertigAt : 0, quiz: p.quiz, sprint: p.sprint || 0,
      codeFalsch: p.codeFalsch || 0, codeLetzter: p.codeLetzter || '', ab2: !!p.ab2 },
    statistik: statistik(z, jetzt)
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
    const liste = rangliste(z);
    const platz = liste.findIndex((x) => x.id === d.id);
    aus.duett = {
      id: d.id, nr: d.nr, emoji: d.emoji, tier: d.tier, farbe: d.farbe, art: d.art, trio: !!d.trio, ab: d.ab || 1,
      phase: d.phase, phaseSeit: jetzt - d.phaseAt, seed: d.seed,
      mitglieder: d.mitglieder.map((m) => {
        const q = z.personen[m];
        return { name: q.name, fall: q.fall, ich: m === id, aktiv: aktiv(q, jetzt), quizFertig: !!q.quiz.fertig, sprint: q.sprint || 0,
          codeOk: !!(d.codeOk && d.codeOk[m]), vennFertig: !!(d.venn && d.venn[m] && d.venn[m].fertig), ab2: !!q.ab2 };
      }),
      meinCode: (d.codes && d.codes[id]) || '',
      codeVon: d.mitglieder.length > 1 ? z.personen[codeZiel(d, id)].name : '',
      venn: (d.venn && d.venn[id]) || null,
      platz: platz >= 0 ? platz + 1 : 0, imZiel: liste.length,
      strafe: d.strafe, zielZeit: d.zielAt ? zielZeit(d) : 0,
      gitter: gitterFuerHandy(z, d, id),
      sprintSumme: sprintSumme(z, d)
    };
    // Etappen: eigener Wert, Platz und Anzahl der Teams, die die Etappe schon geschafft haben
    aus.duett.etappen = {};
    for (const key of ETAPPEN) {
      const rang = etappenRang(z, key);
      const i = rang.findIndex((x) => x.id === d.id);
      if (i >= 0) aus.duett.etappen[key] = { wert: rang[i].wert, platz: i + 1, von: rang.length };
    }
    aus.duett.gitterPlatz = aus.duett.etappen.gitter ? aus.duett.etappen.gitter.platz : 0;
    aus.duett.sprintPlatz = aus.duett.etappen.sprint ? aus.duett.etappen.sprint.platz : 0;
  }
  return aus;
}

export function beamerAnsicht(z, jetzt) {
  const personen = Object.values(z.personen).map((p) => ({
    name: p.name, fall: p.fall, status: p.status, aktiv: aktiv(p, jetzt), duett: p.duett,
    wartetSeit: p.status === 'wartet' ? jetzt - p.fertigAt : 0
  }));
  const duette = Object.values(z.duette).map((d) => ({
    id: d.id, nr: d.nr, emoji: d.emoji, tier: d.tier, farbe: d.farbe, art: d.art, trio: !!d.trio, phase: d.phase, ab: d.ab || 1,
    namen: d.mitglieder.map((m) => z.personen[m].name).concat(d.weg || []),
    zielAt: d.zielAt, strafe: d.strafe, gitter: d.gitter.punkte, gitterAlle: !!d.gitter.alleAt, sprint: sprintSumme(z, d),
    venn: (d.etappen && d.etappen.venn) || 0, quiz: (d.etappen && d.etappen.quiz) || 0
  }));
  const liste = rangliste(z).map((d) => d.id);
  return { ok: true, jetzt, angelegt: z.angelegt, personen, duette, rangliste: liste, statistik: statistik(z, jetzt) };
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
    erg = anmelden(z, id, name, jetzt, d.fall, ab2);
    if (erg.ok && ab2) ab2Markieren(z, id, jetzt);
  } else if (!p) {
    return { ok: false, grund: 'unbekannt' };
  } else {
    p.gesehen = jetzt;
    if (ab2) ab2Markieren(z, id, jetzt);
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
  if (q && q.duett && z.duette[q.duett]) { vennFertig(z, z.duette[q.duett], jetzt); zielPruefen(z, z.duette[q.duett], jetzt); }
  return handyAnsicht(z, id, jetzt);
}

/* ---------- HTTP-Weg (Worker und Test-Server benutzen dieselbe Funktion) ----------
 *   POST /api/duett          { klasse, geraeteId, aktion, … }   → Handy-Ansicht
 *   GET  /api/duett/beamer?klasse=k2                         → Beamer-Ansicht (ohne Kennwort, nur lesen)
 * holeRaum(schluessel) liefert ein Objekt mit aktion(d) und beamer() (Durable Object bzw. Test-Speicher). */
export async function duettWeg(request, url, holeRaum, json) {
  const weg = url.pathname.replace(/\/+$/, '');
  const jetzt = Date.now();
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
    return json(erg, erg.ok ? 200 : (erg.grund === 'unbekannt' ? 404 : 400));
  }
  return json({ ok: false, grund: 'nicht-gefunden' }, 404);
}
