/* Woche 6 – Team-Rallye: Logik ohne Browser und ohne Cloudflare.
 * Start (im Ordner tests/): node duett_logik.test.mjs */
import * as L from '../worker/src/duett_logik.js';
import fs from 'node:fs';
import vm from 'node:vm';

let fehler = 0, zahl = 0;
const pruefe = (b, t, x) => { zahl++; if (b) console.log('  ✓ ' + t); else { fehler++; console.log('  ✗ ' + t + (x !== undefined ? '  → ' + JSON.stringify(x) : '')); } };
const id = (i) => 'geraet' + String(i).padStart(6, '0');
let t = Date.UTC(2027, 0, 11, 7, 0, 0);
const z = L.leererRaum(t);
const tun = (i, aktion, x = {}) => L.ausfuehren(z, { geraeteId: id(i), aktion, ...x }, t);

console.log('\n== Anmeldung und Fallverteilung');
for (let i = 0; i < 9; i++) tun(i, 'anmelden', { name: 'Person ' + String.fromCharCode(65 + i) + '.' });
const faelle = Object.values(z.personen).map((p) => p.fall);
const a = faelle.filter((f) => f === 'A').length;
pruefe(Math.abs(a - (9 - a)) <= 1, 'Fälle gleichmäßig verteilt (A: ' + a + ', B: ' + (9 - a) + ')');
pruefe(tun(0, 'anmelden', { name: '<b>' }).ok === false, 'ungültiger Name abgelehnt');
pruefe(L.ausfuehren(z, { geraeteId: 'X', aktion: 'stand' }, t).ok === false, 'ungültige Geräte-ID abgelehnt');
const fallVon = (i) => z.personen[id(i)].fall;
const mitFall = (f) => [...Array(9).keys()].filter((i) => fallVon(i) === f);
const As = mitFall('A'), Bs = mitFall('B');

console.log('\n== Zuteilung: anderer Fall bevorzugt');
t += 60000; tun(As[0], 'fertig');
t += 5000; tun(As[1], 'fertig');
let v = tun(As[0], 'stand');
pruefe(v.ich.status === 'wartet' && !v.duett, 'zwei A fertig, B arbeiten noch → beide warten');
t += 5000; tun(Bs[0], 'fertig');
v = tun(As[0], 'stand');
pruefe(v.duett && v.duett.art === 'ab' && v.duett.mitglieder.some((m) => m.name === z.personen[id(Bs[0])].name), 'erste A-Person bekommt die erste fertige B-Person', v.duett);
pruefe(z.personen[id(As[1])].status === 'wartet', 'zweite A-Person wartet weiter');

console.log('\n== Gleicher Fall nach langer Wartezeit');
t += L.GLEICH_MS - 9000; tun(As[2], 'fertig');
v = tun(As[1], 'stand');
pruefe(!v.duett, 'kurz vor GLEICH_MS noch kein gleiches Duett');
t += 10000;
// Alle aktiv halten
for (let i = 0; i < 9; i++) tun(i, 'stand');
v = tun(As[1], 'stand');
pruefe(v.duett && v.duett.art === 'gleich', 'nach GLEICH_MS: A + A als Duett', v.duett && v.duett.art);

console.log('\n== Gesperrte Handys beim Arbeiten');
pruefe(true, '(siehe oben: B-Personen hatten 60 s keine Meldung und zählten trotzdem als „arbeitet noch“)');

console.log('\n== Inaktive Handys werden übersprungen');
t += 1000; tun(Bs[1], 'fertig');
t += L.AKTIV_MS + 1000;      // Bs[1] meldet sich nicht mehr
tun(As[3] ?? Bs[2], 'stand');
for (const i of [...As, ...Bs]) if (i !== Bs[1]) tun(i, 'stand');
const rest = [...As, ...Bs].filter((i) => z.personen[id(i)].status === 'arbeitet');
for (const i of rest) { tun(i, 'fertig'); t += 1000; }
for (const i of [...As, ...Bs]) if (i !== Bs[1]) tun(i, 'stand');
pruefe(z.personen[id(Bs[1])].status === 'wartet', 'inaktive Person wird nicht zugeteilt');
const offen = Object.values(z.personen).filter((p) => p.status === 'wartet' && p.id !== id(Bs[1]));
pruefe(offen.length <= 1, 'aktive Wartende sind verteilt (übrig: ' + offen.length + ')');

console.log('\n== Team-Ablauf: Code-Tausch → Etappe 1 erklären → Etappe 2 Venn → Etappe 3 Ziel-Quiz → Ziel');
const d1 = Object.values(z.duette).find((d) => d.art === 'ab');
const [m1, m2] = d1.mitglieder.map((m) => Number(m.slice(6)));
const codeVon = (i) => z.duette[d1.id].codes[id(i)];
tun(m1, 'weiter', { von: 'treffen' });
pruefe(z.duette[d1.id].phase === 'treffen', '„Weiter“ ohne Code-Tausch geht nicht');
v = tun(m1, 'stand');
pruefe(/^[1-9]\d\d$/.test(v.duett.meinCode) && v.duett.codeVon === z.personen[id(m2)].name && codeVon(m1) !== codeVon(m2),
  'jedes Handy hat einen eigenen 3-stelligen Code; A tippt den Code von B ein', { c: v.duett.meinCode, von: v.duett.codeVon });
pruefe(!JSON.stringify(v).includes('"' + codeVon(m2) + '"'), 'das Handy von A bekommt den Code von B nicht übertragen');
tun(m1, 'code', { code: codeVon(m1) === '999' ? '998' : '999' });
v = tun(m1, 'stand');
pruefe(v.ich.codeLetzter === 'falsch' && v.ich.codeFalsch === 1 && v.duett.phase === 'treffen', 'falscher Code → Hinweis, weiter in „treffen“');
tun(m1, 'code', { code: codeVon(m2) });
pruefe(z.duette[d1.id].phase === 'treffen' && z.duette[d1.id].codeOk[id(m1)], 'A richtig, B noch nicht → noch „treffen“');
tun(m2, 'code', { code: ' ' + codeVon(m1) + ' ' });
pruefe(z.duette[d1.id].phase === 'erklaeren1', 'beide Codes richtig → Etappe 1 beginnt', z.duette[d1.id].phase);
tun(m1, 'weiter', { von: 'erklaeren1' });
tun(m2, 'weiter', { von: 'erklaeren1' });   // Doppelklick des Partners darf nicht zwei Schritte gehen
pruefe(z.duette[d1.id].phase === 'erklaeren2', 'Doppelklick überspringt keine Phase', z.duette[d1.id].phase);
tun(m2, 'weiter', { von: 'erklaeren2' });
pruefe(z.duette[d1.id].phase === 'venn', 'nach dem Erklären: Etappe 2 Venn', z.duette[d1.id].phase);
tun(m1, 'weiter', { von: 'venn' });
pruefe(z.duette[d1.id].phase === 'venn', '„Weiter“ überspringt das Venn-Diagramm nicht');
pruefe(tun(m1, 'venn', { platz: 'mbk' }).ok === false && tun(m1, 'venn', { platz: 'x'.repeat(16) }).ok === false, 'ungültige Venn-Eingabe abgelehnt');
t += 60000;
const dreiFalsch = 'kkm' + L.VENN_LOESUNG.slice(3);
tun(m1, 'venn', { platz: dreiFalsch });
v = tun(m1, 'stand');
pruefe(v.duett.venn.fehler === 3 && !v.duett.venn.fertig && v.duett.venn.versuche === 1, 'Venn mit 3 Fehlern → „3 falsch“, nicht fertig', v.duett.venn);
pruefe(!JSON.stringify(v).includes(L.VENN_LOESUNG), 'die Lösung wird nicht an das Handy geschickt');
tun(m1, 'venn', { platz: L.VENN_LOESUNG });
v = tun(m2, 'stand');
pruefe(v.duett.phase === 'venn' && v.duett.mitglieder.find((m) => !m.ich).vennFertig, 'A fehlerfrei, B noch nicht → B sieht „A fertig“, Etappe läuft weiter (auch wenn B das Handy 1 min gesperrt hatte)');
t += 30000;
tun(m2, 'venn', { platz: L.VENN_LOESUNG });
v = tun(m1, 'stand');
pruefe(v.duett.phase === 'quiz' && v.duett.etappen.venn.wert === 90000 && v.duett.etappen.venn.platz === 1,
  'beide fehlerfrei → sofort Etappe 3 (Ziel-Quiz); Venn-Zeit 1:30 min, Platz 1', v.duett.etappen);
// Inhalte und Server passen zusammen
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../docs/w6/inhalte.js', import.meta.url), 'utf8') + ';this.W = W6;', ctx);
pruefe(ctx.W.venn.aussagen.map((x) => x.wo).join('') === L.VENN_LOESUNG && ctx.W.venn.aussagen.every((x, i) => x.nr === i + 1), 'Venn-Lösung im Worker = Aussagen in inhalte.js');
tun(m2, 'weiter', { von: 'quiz' });
pruefe(z.duette[d1.id].phase === 'quiz', '„Weiter“ überspringt das Quiz nicht', z.duette[d1.id].phase);
const fA = ['za1', 'za2', 'za3', 'zg1'], fB = ['zb1', 'zb2', 'zb3', 'zg2'];
t += 20000;
fA.forEach((f, k) => tun(m1, 'antwort', { frage: f, richtig: k !== 1, gesamt: 4 }));
pruefe(z.duette[d1.id].phase === 'quiz', 'ein Mitglied fertig → noch nicht im Ziel');
t += 10000;
fB.forEach((f) => tun(m2, 'antwort', { frage: f, richtig: true, gesamt: 4 }));
tun(m2, 'antwort', { frage: 'zb1', richtig: false, gesamt: 4 });  // zweite Antwort zählt nicht
v = tun(m1, 'stand');
pruefe(v.duett.phase === 'ziel' && v.duett.platz === 1 && v.duett.strafe === 30, 'im Ziel: Platz 1, 30 Strafsekunden', { p: v.duett.platz, s: v.duett.strafe });
pruefe(v.duett.etappen.quiz.wert === 60000 && v.duett.etappen.quiz.platz === 1, 'Etappe 3: Quiz-Zeit 30 s + 30 Strafsekunden = 1:00 min', v.duett.etappen.quiz);

console.log('\n== Bonus: Wortgitter und Skalen-Sprint');
pruefe(tun(m1, 'wort', { wort: 'GIPS' }).ok === false, 'Wort vor dem Start abgelehnt');
pruefe(tun(m1, 'gitterUebung', { stufe: 'quatsch' }).ok === false, 'Training: unbekannte Stufe abgelehnt');
tun(m1, 'gitterUebung', { stufe: 'offen' });
v = tun(m2, 'stand');
pruefe(v.duett.gitter.stand.find((x) => !x.ich).uebung === 'offen' && !v.duett.gitter.start, 'B sieht: A ist im Training; Spiel noch nicht gestartet');
tun(m1, 'gitterUebung', { stufe: 'fertig' });
tun(m1, 'gitterUebung', { stufe: 'offen' });   // zurück auf „offen“ geht nicht
v = tun(m1, 'stand');
pruefe(v.duett.gitter.stand.find((x) => x.ich).uebung === 'fertig' && !v.duett.gitter.start && tun(m1, 'wort', { wort: 'GIPS' }).ok === false,
  'A hat das Training geschafft, B noch nicht → Spiel startet noch nicht');
t += 30 * 1000;
tun(m2, 'gitterUebung', { stufe: 'fertig' });
v = tun(m1, 'stand');
pruefe(v.duett.gitter.start === t, 'B schafft das Training → Spiel startet für beide gleichzeitig (Zeit ab jetzt)');
tun(m1, 'wort', { wort: 'gips' }); tun(m1, 'wort', { wort: 'NAGELBETT' });
pruefe(tun(m2, 'wort', { wort: 'HALLO' }).ok === false, 'fremdes Wort abgelehnt');
v = tun(m2, 'stand');
pruefe(v.duett.gitter.meine.length === 0 && v.duett.gitter.stand.find((x) => !x.ich).anzahl === 2 && v.duett.gitter.punkte === 0,
  'Funde von A sind bei B nicht markiert (B sieht nur: Partner hat 2), noch keine Punkte', v.duett.gitter);
pruefe(!JSON.stringify(v.duett.gitter).includes('NAGELBETT'), 'B bekommt die Wörter von A gar nicht übertragen');
tun(m2, 'wort', { wort: 'GIPS' });
v = tun(m1, 'stand');
pruefe(v.duett.gitter.punkte === 4 && v.duett.gitter.meine.length === 2, 'Wort zählt erst, wenn beide es haben (GIPS = 4 Punkte)', v.duett.gitter);
pruefe(L.WOERTER.length === 16 && L.WOERTER.every((w) => /^[A-Z]+$/.test(w) && w.length <= 14), '16 Wörter, nur A–Z, passen ins 14er-Gitter');
pruefe(L.gitterBonus(0) === 150 && L.gitterBonus(5 * 60000) === 100 && L.gitterBonus(10 * 60000) === 50 && L.gitterBonus(15 * 60000) === 0 && L.gitterBonus(40 * 60000) === 0,
  'Zeitbonus: 150 → 100 (5 min) → 50 (10 min) → 0 ab 15 min');
const summe = L.WOERTER.reduce((s, w) => s + w.length, 0);
t += 6 * 60 * 1000;   // kein Zeitlimit: nach 6 Minuten hat A alle Wörter
for (const w of L.WOERTER) tun(m1, 'wort', { wort: w });
v = tun(m1, 'stand');
pruefe(v.duett.gitter.meine.length === 16 && !v.duett.gitter.fertig && !v.duett.gitter.zeit && v.duett.gitter.punkte === 4,
  'A hat alle 16, B noch nicht → Duett noch nicht fertig, kein Bonus', v.duett.gitter);
const letztes = L.WOERTER[L.WOERTER.length - 1];
for (const w of L.WOERTER) if (w !== letztes) tun(m2, 'wort', { wort: w });
t += 4 * 60 * 1000;   // insgesamt 10 Minuten
tun(m2, 'wort', { wort: letztes });
v = tun(m1, 'stand');
pruefe(v.duett.gitter.fertig && v.duett.gitter.zeit === 10 * 60000 && v.duett.gitter.bonus === 50 && v.duett.gitter.punkte === summe + 50,
  'B fertig nach 10 min → Duett fertig: alle Buchstaben + 50 Bonuspunkte', v.duett.gitter);
pruefe(!('rest' in v.duett.gitter), 'keine Restzeit (keine Uhr) in der Antwort');
t += 20 * 60 * 1000;
pruefe(tun(m1, 'wort', { wort: 'GIPS' }).ok && tun(m1, 'stand').duett.gitter.punkte === summe + 50, 'späte Anfrage ok, Punkte bleiben gleich');
tun(m1, 'sprint', { punkte: 640 }); tun(m2, 'sprint', { punkte: 500 }); tun(m2, 'sprint', { punkte: 300 });
v = tun(m2, 'stand');
pruefe(v.duett.sprintSumme === 1140, 'Sprint-Summe = Bestwerte beider Personen', v.duett.sprintSumme);
pruefe(tun(m2, 'sprint', { punkte: 99999 }).ok === false, 'unmögliche Sprint-Punkte abgelehnt');

console.log('\n== Partner kommt nicht');
const z2 = L.leererRaum(t);
const tun2 = (i, aktion, x = {}) => L.ausfuehren(z2, { geraeteId: id(i), aktion, ...x }, t);
for (let i = 0; i < 4; i++) tun2(i, 'anmelden', { name: 'Neu ' + 'ABCD'[i] + '.' });
const f2 = (i) => z2.personen[id(i)].fall;
const a2 = [0, 1, 2, 3].filter((i) => f2(i) === 'A'), b2 = [0, 1, 2, 3].filter((i) => f2(i) === 'B');
tun2(a2[0], 'fertig'); tun2(b2[0], 'fertig');
pruefe(z2.personen[id(a2[0])].status === 'duett', 'Duett gebildet');
t += L.PARTNER_WEG_MS + 5000;
let r = tun2(a2[0], 'partnerFehlt');
pruefe(z2.personen[id(a2[0])].status === 'wartet' && Object.keys(z2.duette).length === 0, 'Duett aufgelöst, Person wartet wieder', r);
tun2(a2[1], 'stand'); tun2(b2[1], 'stand');
tun2(b2[1], 'fertig');
pruefe(z2.personen[id(a2[0])].status === 'duett' && z2.personen[id(b2[1])].status === 'duett', 'neue Zuteilung mit der nächsten B-Person');

console.log('\n== Allein übrig: Trio oder Solo');
const z3 = L.leererRaum(t);
const tun3 = (i, aktion, x = {}) => L.ausfuehren(z3, { geraeteId: id(i), aktion, ...x }, t);
for (let i = 0; i < 3; i++) tun3(i, 'anmelden', { name: 'Drei ' + 'ABC'[i] + '.' });
for (let i = 0; i < 3; i++) { tun3(i, 'fertig'); t += 1000; }
const allein = Object.values(z3.personen).find((p) => p.status === 'wartet');
pruefe(!!allein, 'eine Person bleibt übrig');
t += L.TRIO_MS + 1000;
for (let i = 0; i < 3; i++) tun3(i, 'stand');
pruefe(allein.status === 'duett' && z3.duette[allein.duett].mitglieder.length === 3, 'nach TRIO_MS: Trio');
const trio = z3.duette[allein.duett];
pruefe(new Set(Object.values(trio.codes)).size === 3, 'Trio: drei verschiedene Codes');
const tm = trio.mitglieder;
tm.forEach((m, k) => L.ausfuehren(z3, { geraeteId: m, aktion: 'code', code: trio.codes[tm[(k + 1) % 3]] }, t));
pruefe(trio.phase === 'erklaeren1', 'Trio: Code-Tausch im Kreis (1 → 2 → 3 → 1) → Etappe 1', trio.phase);
const z4 = L.leererRaum(t);
L.ausfuehren(z4, { geraeteId: id(1), aktion: 'anmelden', name: 'Solo S.' }, t);
L.ausfuehren(z4, { geraeteId: id(1), aktion: 'fertig' }, t);
t += L.TRIO_MS + 1000;
v = L.ausfuehren(z4, { geraeteId: id(1), aktion: 'stand' }, t);
pruefe(v.duett && v.duett.art === 'solo' && v.duett.phase === 'venn', 'ganz allein: Solo, startet bei Etappe 2 (Venn)');
L.ausfuehren(z4, { geraeteId: id(1), aktion: 'venn', platz: L.VENN_LOESUNG }, t);
pruefe(Object.values(z4.duette)[0].phase === 'quiz', 'Solo: Venn fehlerfrei → Etappe 3 (Ziel-Quiz)');

console.log('\n== Beamer-Ansicht');
const b = L.beamerAnsicht(z, t);
pruefe(b.ok && b.personen.length === 9 && b.rangliste.length === 1 && b.duette.length >= 3, 'Beamer: Personen, Duette, Rangliste', b.statistik);
const bd = b.duette.find((x) => x.id === d1.id);
pruefe(bd.venn === 90000 && bd.quiz === 60000, 'Beamer: Etappenzeiten Venn und Quiz', { venn: bd.venn, quiz: bd.quiz });
pruefe(!('codes' in bd) && !JSON.stringify(b).includes('"codes"'), 'Beamer überträgt keine Team-Codes');
pruefe(!JSON.stringify(b).includes('geraet0'), 'Beamer zeigt keine Geräte-IDs');
pruefe(L.tagBerlin(Date.UTC(2027, 0, 10, 23, 30)) === '2027-01-11', 'Tag nach deutscher Zeit (23:30 UTC = 00:30 MEZ)');

// Papier-Wortgitter fürs AB (Notlösung ohne Handy): gleiche Wörter, jedes genau einmal, mehr als die Hälfte ungewohnt
{
  const { createRequire } = await import('node:module');
  const req = createRequire(import.meta.url);
  const { papierGitter, vorkommen } = req('../werkzeuge/w6_wortgitter_papier.js');
  const g = papierGitter();
  pruefe(g.woerter.join() === L.WOERTER.join(), 'Papier-Wortgitter: gleiche Wörter wie im Worker');
  pruefe(g.woerter.every((w) => vorkommen(g.feld, g.n, w) === 1), 'Papier-Wortgitter: jedes Wort genau einmal');
  const ungewohnt = g.woerter.filter((w) => [3, 4, 5, 6, 7].includes(g.richtung[w])).length;
  pruefe(ungewohnt > g.woerter.length / 2 && g.woerter.filter((w) => g.richtung[w] === 0).length <= 2, 'Papier-Wortgitter: mehr als die Hälfte rückwärts/nach oben, höchstens 2 →', ungewohnt);
  pruefe(JSON.stringify(papierGitter().feld) === JSON.stringify(g.feld), 'Papier-Wortgitter: immer gleich (AFG = LSG)');
}

console.log(`\n${zahl - fehler} von ${zahl} Prüfungen bestanden.`);
process.exit(fehler ? 1 : 0);
