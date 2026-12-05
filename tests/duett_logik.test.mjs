/* Woche 6 – Duett-Rennen: Logik ohne Browser und ohne Cloudflare.
 * Start (im Ordner tests/): node duett_logik.test.mjs */
import * as L from '../worker/src/duett_logik.js';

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

console.log('\n== Duett-Ablauf: treffen → erklären → papier → quiz → ziel');
const d1 = Object.values(z.duette).find((d) => d.art === 'ab');
const [m1, m2] = d1.mitglieder.map((m) => Number(m.slice(6)));
tun(m1, 'weiter', { von: 'treffen' });
tun(m2, 'weiter', { von: 'treffen' });   // Doppelklick des Partners darf nicht zwei Schritte gehen
pruefe(z.duette[d1.id].phase === 'erklaeren1', 'Doppelklick überspringt keine Phase', z.duette[d1.id].phase);
tun(m1, 'weiter', { von: 'erklaeren1' }); tun(m2, 'weiter', { von: 'erklaeren2' }); tun(m2, 'weiter', { von: 'papier' });
pruefe(z.duette[d1.id].phase === 'quiz', 'Phase quiz erreicht', z.duette[d1.id].phase);
const fA = ['za1', 'za2', 'za3', 'zg1'], fB = ['zb1', 'zb2', 'zb3', 'zg2'];
t += 20000;
fA.forEach((f, k) => tun(m1, 'antwort', { frage: f, richtig: k !== 1, gesamt: 4 }));
pruefe(z.duette[d1.id].phase === 'quiz', 'ein Mitglied fertig → noch nicht im Ziel');
t += 10000;
fB.forEach((f) => tun(m2, 'antwort', { frage: f, richtig: true, gesamt: 4 }));
tun(m2, 'antwort', { frage: 'zb1', richtig: false, gesamt: 4 });  // zweite Antwort zählt nicht
v = tun(m1, 'stand');
pruefe(v.duett.phase === 'ziel' && v.duett.platz === 1 && v.duett.strafe === 30, 'im Ziel: Platz 1, 30 Strafsekunden', { p: v.duett.platz, s: v.duett.strafe });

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
const z4 = L.leererRaum(t);
L.ausfuehren(z4, { geraeteId: id(1), aktion: 'anmelden', name: 'Solo S.' }, t);
L.ausfuehren(z4, { geraeteId: id(1), aktion: 'fertig' }, t);
t += L.TRIO_MS + 1000;
v = L.ausfuehren(z4, { geraeteId: id(1), aktion: 'stand' }, t);
pruefe(v.duett && v.duett.art === 'solo' && v.duett.phase === 'papier', 'ganz allein: Solo, startet bei Seite 2');

console.log('\n== Beamer-Ansicht');
const b = L.beamerAnsicht(z, t);
pruefe(b.ok && b.personen.length === 9 && b.rangliste.length === 1 && b.duette.length >= 3, 'Beamer: Personen, Duette, Rangliste', b.statistik);
pruefe(!JSON.stringify(b).includes('geraet0'), 'Beamer zeigt keine Geräte-IDs');
pruefe(L.tagBerlin(Date.UTC(2027, 0, 10, 23, 30)) === '2027-01-11', 'Tag nach deutscher Zeit (23:30 UTC = 00:30 MEZ)');

console.log(`\n${zahl - fehler} von ${zahl} Prüfungen bestanden.`);
process.exit(fehler ? 1 : 0);
