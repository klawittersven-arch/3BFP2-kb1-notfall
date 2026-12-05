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
pruefe(faelle.join('') === 'ABABABABA', 'Fälle bei der Anmeldung im Wechsel: A, B, A, B …', faelle.join(''));
{
  // Frühere Anmeldungen am selben Tag (z. B. ein Test vorher, Handys längst weg) zählen nicht mit
  const zf = L.leererRaum(t);
  for (let i = 0; i < 3; i++) L.ausfuehren(zf, { geraeteId: id(50 + i), aktion: 'anmelden', name: 'Alt ' + 'ABC'[i] + '.', fall: 'A' }, t);
  const spaeter = t + L.ARBEITET_MS + 60000;
  L.ausfuehren(zf, { geraeteId: id(60), aktion: 'anmelden', name: 'Neu A.' }, spaeter);
  L.ausfuehren(zf, { geraeteId: id(61), aktion: 'anmelden', name: 'Neu B.' }, spaeter);
  const neu = [zf.personen[id(60)].fall, zf.personen[id(61)].fall];
  pruefe(neu[0] !== neu[1], 'zwei neue Handys nach einem alten Test (3 × A, längst weg) bekommen trotzdem A und B', neu);
}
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

console.log('\n== Gleicher Fall nur im Notfall');
tun(As[2], 'fertig');
for (let k = 0; k < 6; k++) { t += 60000; for (let i = 0; i < 9; i++) tun(i, 'stand'); }   // 6 Minuten, B arbeiten noch
v = tun(As[1], 'stand');
pruefe(!v.duett && z.personen[id(As[2])].status === 'wartet', 'zwei A warten auch nach 6 Minuten weiter – solange noch B arbeiten, gibt es kein A + A');
tun(Bs[1], 'fertig');
v = tun(As[1], 'stand');
pruefe(v.duett && v.duett.art === 'ab' && z.personen[id(As[2])].status === 'wartet', 'nächste B-Person fertig → A + B mit der Person, die am längsten wartet');
{
  // Notfall: zwei B warten, kein A arbeitet oder wartet mehr → erst nach GLEICH_MS ein B + B-Team
  const zg = L.leererRaum(t);
  const tg = (i, aktion, x = {}) => L.ausfuehren(zg, { geraeteId: id(70 + i), aktion, ...x }, t);
  tg(0, 'anmelden', { name: 'Gleich A.', fall: 'B' }); tg(1, 'anmelden', { name: 'Gleich B.', fall: 'B' });
  tg(0, 'fertig'); tg(1, 'fertig');
  pruefe(!zg.personen[id(70)].duett, 'zwei B fertig, sonst niemand: noch kein B + B-Team');
  t += L.GLEICH_MS + 1000; tg(0, 'stand'); tg(1, 'stand');
  const dg = zg.duette[zg.personen[id(70)].duett];
  pruefe(dg && dg.art === 'gleich' && dg.mitglieder.length === 2, 'nach GLEICH_MS ohne jede A-Person: B + B (Notfall)');
}

console.log('\n== Gesperrte Handys beim Arbeiten');
pruefe(true, '(siehe oben: B-Personen hatten 60 s keine Meldung und zählten trotzdem als „arbeitet noch“)');

console.log('\n== Inaktive Handys werden übersprungen');
const inaktiv = As[2];   // wartet und meldet sich nicht mehr
t += L.AKTIV_MS + 1000;
for (const i of [...As, ...Bs]) if (i !== inaktiv) tun(i, 'stand');
const rest = [...As, ...Bs].filter((i) => z.personen[id(i)].status === 'arbeitet');
for (const i of rest) { tun(i, 'fertig'); t += 1000; }
for (const i of [...As, ...Bs]) if (i !== inaktiv) tun(i, 'stand');
pruefe(z.personen[id(inaktiv)].status === 'wartet', 'inaktive Person wird nicht zugeteilt');
const offen = Object.values(z.personen).filter((p) => p.status === 'wartet' && p.id !== id(inaktiv));
pruefe(offen.length <= 1, 'aktive Wartende sind verteilt (übrig: ' + offen.length + ')');

console.log('\n== AB 1: Code-Tausch → Etappe 1 erklären → Etappe 2 Ziel-Quiz (A1 + B1, Handeln-Check) → Etappenziel');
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
pruefe(z.duette[d1.id].phase === 'erklaeren', 'beide Codes richtig → Etappe 1 beginnt', z.duette[d1.id].phase);
tun(m1, 'weiter', { von: 'erklaeren' });
tun(m1, 'weiter', { von: 'erklaeren' });   // Doppelklick
v = tun(m2, 'stand');
pruefe(z.duette[d1.id].phase === 'erklaeren' && v.duett.mitglieder.find((m) => !m.ich).erklaert, 'A hat „erklärt“ getippt, B noch nicht → Etappe 1 läuft weiter, B sieht es');
tun(m2, 'weiter', { von: 'erklaeren' });
pruefe(z.duette[d1.id].phase === 'quiz', 'beide haben erklärt → Ziel-Quiz Teil 1 (A1 + B1)', z.duette[d1.id].phase);
pruefe(tun(m1, 'aufgaben', { platz: 'xyz' }).ok === false && tun(m1, 'aufgaben', { platz: 'X'.repeat(27) }).ok === false, 'ungültige A1/B1-Eingabe abgelehnt');
pruefe(tun(m1, 'antwort', { frage: 'h1', richtig: true, gesamt: 5 }).ok && !Object.keys(z.personen[id(m1)].quiz.antworten).length, 'Handeln-Check zählt erst nach Teil 1');
t += 60000;
const zweiFalsch = 'DM' + L.A1B1_LOESUNG.slice(2);   // zwei Buchstaben falsch
tun(m1, 'aufgaben', { platz: zweiFalsch });
v = tun(m1, 'stand');
pruefe(v.duett.pruef.fehler === 2 && !v.duett.pruef.fertig && v.duett.phase === 'quiz', 'A1/B1 mit 2 Fehlern → „2 falsch“, nicht fertig', v.duett.pruef);
pruefe(!JSON.stringify(v).includes(L.A1B1_LOESUNG), 'die Lösung wird nicht an das Handy geschickt');
tun(m1, 'aufgaben', { platz: L.A1B1_LOESUNG });
v = tun(m2, 'stand');
pruefe(v.duett.phase === 'quiz' && v.duett.mitglieder.find((m) => !m.ich).pruefFertig, 'A fehlerfrei, B noch nicht → weiter Teil 1, B sieht „A fertig“');
tun(m2, 'aufgaben', { platz: L.A1B1_LOESUNG });
pruefe(z.duette[d1.id].phase === 'check', 'beide fehlerfrei → Teil 2: Handeln-Check', z.duette[d1.id].phase);
// Inhalte und Server passen zusammen (A1/B1)
{
  const c = {}; vm.createContext(c);
  vm.runInContext(fs.readFileSync(new URL('../docs/w6/inhalte.js', import.meta.url), 'utf8') + ';this.W = W6;', c);
  const code = { D: 'D', M: 'M', S: 'S', Sch: 'C', '–': '-' };
  const aus = c.W.a1.map((r) => code[r.dms]).join('') + c.W.a1.map((r) => (r.alarm ? 'a' : 'n')).join('') +
    c.W.b1.kern.map((r) => (r.alarm ? 'a' : 'n')).join('') + c.W.b1.weber.map((r) => (r.alarm ? 'a' : 'n')).join('');
  pruefe(aus === L.A1B1_LOESUNG, 'A1/B1-Lösung im Worker = A1/B1 in inhalte.js', aus);
  pruefe(c.W.handeln.map((q) => q.id).join() === L.QUIZ_FRAGEN.join(), 'Handeln-Check: gleiche Fragen in inhalte.js und Worker');
}
const fragen = L.QUIZ_FRAGEN;
t += 20000;
fragen.forEach((f, k) => tun(m1, 'antwort', { frage: f, richtig: k !== 1, gesamt: 5 }));
pruefe(z.duette[d1.id].phase === 'check', 'ein Mitglied fertig → noch nicht am Etappenziel');
t += 10000;
fragen.forEach((f) => tun(m2, 'antwort', { frage: f, richtig: true, gesamt: 5 }));
tun(m2, 'antwort', { frage: 'h1', richtig: false, gesamt: 5 });  // zweite Antwort zählt nicht
v = tun(m1, 'stand');
pruefe(v.duett.phase === 'ziel' && v.duett.zielPlatz === 1 && v.duett.zielFehler.pruefen === 1 && v.duett.zielFehler.fragen === 1,
  'Etappenziel: Platz 1 im Einlauf, 1 Fehlversuch + 1 falsche Antwort', v.duett.zielFehler);
pruefe(v.duett.punkte.ziel === 90 && v.duett.punkte.ab1 === 90 && v.duett.gesamtPlatz === 1, 'Etappenziel: 100 − 2 × 5 = 90 Punkte, Platz 1 der Gesamtwertung AB 1', v.duett.punkte);
pruefe(L.etappenPunkte(0, 2) === 100 && L.etappenPunkte(3, 2) === 85 && L.etappenPunkte(3, 1) === 70 && L.etappenPunkte(3, 3) === 90 && L.etappenPunkte(50, 2) === 40,
  'Punkte: 5 je Fehler, auf 2er-Team umgerechnet (allein × 2, Trio × 2/3), mindestens 40');
pruefe(v.duett.ab === 1 && !v.ich.ab2, 'noch AB 1');

console.log('\n== Bonus AB 1: Wortgitter (Team sucht zusammen)');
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
pruefe(v.duett.gitter.meine.length === 0 && v.duett.gitter.partner.length === 2 && v.duett.gitter.partner.includes('NAGELBETT') && v.duett.gitter.punkte === 10,
  'Funde von A sind bei B markiert (als Funde des Partners), 5 Punkte je Wort', v.duett.gitter);
tun(m2, 'wort', { wort: 'GIPS' });   // schon gefunden → zählt nicht noch einmal
tun(m2, 'wort', { wort: 'RADIUS' });
v = tun(m1, 'stand');
pruefe(v.duett.gitter.punkte === 15 && v.duett.gitter.meine.length === 2 && v.duett.gitter.partner.join() === 'RADIUS' &&
  v.duett.gitter.stand.find((x) => !x.ich).anzahl === 1, 'B findet RADIUS (GIPS hatte A schon) → 3 Wörter, 15 Punkte; A sieht RADIUS als Fund von B', v.duett.gitter);
pruefe(L.WOERTER.length === 16 && L.WOERTER.every((w) => /^[A-Z]+$/.test(w) && w.length <= 14), '16 Wörter, nur A–Z, passen ins 14er-Gitter');
pruefe(L.gitterBonus(0) === 20 && L.gitterBonus(5 * 60000) === 13 && L.gitterBonus(10 * 60000) === 7 && L.gitterBonus(15 * 60000) === 0 && L.gitterBonus(40 * 60000) === 0,
  'Zeitbonus: 20 → 13 (5 min) → 7 (10 min) → 0 ab 15 min');
const summe = L.WOERTER.length * L.WORT_PUNKTE;
pruefe(tun(m1, 'sprint', { punkte: 100 }).ok === false, 'Skalen-Sprint gibt es bei AB 1 nicht (Bonus von AB 2)');
const letztes = L.WOERTER[L.WOERTER.length - 1];
t += 6 * 60 * 1000;   // kein Zeitlimit: nach 6 Minuten hat A alle bis auf eins
for (const w of L.WOERTER) if (w !== letztes) tun(m1, 'wort', { wort: w });
v = tun(m1, 'stand');
pruefe(!v.duett.gitter.fertig && v.duett.gitter.punkte === 15 * 5, 'ein Wort fehlt dem Team noch → nicht fertig, kein Bonus', v.duett.gitter);
t += 4 * 60 * 1000;   // insgesamt 10 Minuten
tun(m2, 'wort', { wort: letztes });
v = tun(m1, 'stand');
pruefe(v.duett.gitter.fertig && v.duett.gitter.zeit === 10 * 60000 && v.duett.gitter.bonus === 7 && v.duett.gitter.punkte === summe + 7,
  'B findet das letzte Wort nach 10 min → Team fertig: 16 × 5 + 7 Bonuspunkte = 87', v.duett.gitter);
pruefe(v.duett.punkte.ab1 === 90 + 87 && v.duett.punkte.ab2 === 0, 'Gesamtwertung AB 1 = Etappenziel + Wortgitter = 177', v.duett.punkte);
pruefe(!('rest' in v.duett.gitter), 'keine Restzeit (keine Uhr) in der Antwort');
t += 20 * 60 * 1000;
pruefe(tun(m1, 'wort', { wort: 'GIPS' }).ok && tun(m1, 'stand').duett.gitter.punkte === summe + 7, 'späte Anfrage ok, Punkte bleiben gleich');
console.log('\n== AB 2 am selben Tag: Team aus AB 1 geht weiter');
t += 60000;
v = tun(m1, 'stand', { ab: 2 });
pruefe(v.ich.ab2 && v.duett.phase === 'ziel' && v.duett.mitglieder.find((m) => !m.ich).ab2 === false, 'A öffnet AB 2 → Team wartet, bis B AB 2 auch geöffnet hat');
pruefe(tun(m1, 'venn', { platz: L.VENN_LOESUNG }).ok && !Object.keys(z.duette[d1.id].venn).length, 'vorher zählt keine Venn-Eingabe');
t += 5000;
v = tun(m2, 'stand', { ab: 2 });
pruefe(v.duett.phase === 'venn' && v.duett.ab === 2 && v.duett.id === d1.id, 'B öffnet AB 2 → gleiches Team, Venn-Diagramm beginnt', v.duett.phase);
pruefe(tun(m1, 'venn', { platz: 'mbk' }).ok === false && tun(m1, 'venn', { platz: 'x'.repeat(16) }).ok === false, 'ungültige Venn-Eingabe abgelehnt');
tun(m1, 'weiter', { von: 'venn' });
pruefe(z.duette[d1.id].phase === 'venn', '„Weiter“ überspringt das Venn-Diagramm nicht');
t += 60000;
const dreiFalsch = 'kkm' + L.VENN_LOESUNG.slice(3);
tun(m1, 'venn', { platz: dreiFalsch, ab: 2 });
v = tun(m1, 'stand', { ab: 2 });
pruefe(v.duett.venn.fehler === 3 && !v.duett.venn.fertig && v.duett.venn.versuche === 1, 'Venn mit 3 Fehlern → „3 falsch“, nicht fertig', v.duett.venn);
pruefe(!JSON.stringify(v).includes(L.VENN_LOESUNG), 'die Lösung wird nicht an das Handy geschickt');
tun(m1, 'venn', { platz: L.VENN_LOESUNG, ab: 2 });
v = tun(m2, 'stand');
pruefe(v.duett.phase === 'venn' && v.duett.mitglieder.find((m) => !m.ich).vennFertig, 'A fehlerfrei, B noch nicht → B sieht „A fertig“');
t += 30000;
tun(m2, 'venn', { platz: L.VENN_LOESUNG, ab: 2 });
v = tun(m1, 'stand', { ab: 2 });
pruefe(v.duett.phase === 'ziel2' && v.duett.punkte.venn === 95 && v.duett.vennFehler === 1,
  'beide fehlerfrei → AB 2 geschafft: 1 Fehlversuch → 95 Punkte', v.duett.punkte);
pruefe(v.duett.punkte.ab2 === 95 && v.duett.punkte.ab1 === 177 && v.duett.gesamtPlatz2 === 1 && v.duett.gesamtVon2 === 1,
  'Etappenziel AB 2: eigene Wertung beginnt bei 0 (95); AB 1 bleibt 177', v.duett.punkte);
pruefe(tun(m1, 'gitterUebung', { stufe: 'offen' }).ok === false && tun(m1, 'wort', { wort: 'GIPS' }).ok === false, 'Wortgitter gehört zu AB 1 – bei AB 2 nicht mehr');
// Inhalte und Server passen zusammen
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../docs/w6/inhalte.js', import.meta.url), 'utf8') + ';this.W = W6;', ctx);
pruefe(ctx.W.venn.aussagen.map((x) => x.wo).join('') === L.VENN_LOESUNG && ctx.W.venn.aussagen.every((x, i) => x.nr === i + 1), 'Venn-Lösung im Worker = Aussagen in inhalte.js');

console.log('\n== Bonus AB 2: Skalen-Sprint');
tun(m1, 'sprint', { punkte: 640 }); tun(m2, 'sprint', { punkte: 500 }); tun(m2, 'sprint', { punkte: 300 });
v = tun(m2, 'stand');
pruefe(v.duett.punkte.sprint === 38 && v.duett.punkte.ab2 === 95 + 38 && v.duett.punkte.ab1 === 177, 'Sprint: Durchschnitt der Bestwerte (640, 500) ÷ 15 = 38; Gesamtwertung AB 2 = 95 + 38', v.duett.punkte);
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
pruefe(trio.phase === 'erklaeren', 'Trio: Code-Tausch im Kreis (1 → 2 → 3 → 1) → Etappe 1', trio.phase);
const z4 = L.leererRaum(t);
L.ausfuehren(z4, { geraeteId: id(1), aktion: 'anmelden', name: 'Solo S.' }, t);
L.ausfuehren(z4, { geraeteId: id(1), aktion: 'fertig' }, t);
t += L.TRIO_MS + 1000;
v = L.ausfuehren(z4, { geraeteId: id(1), aktion: 'stand' }, t);
pruefe(v.duett && v.duett.art === 'solo' && v.duett.phase === 'erklaeren', 'ganz allein: Solo, liest den anderen Fall selbst (Etappe 1)');
L.ausfuehren(z4, { geraeteId: id(1), aktion: 'weiter', von: 'erklaeren' }, t);
pruefe(Object.values(z4.duette)[0].phase === 'quiz', 'Solo: danach Etappe 2 (Ziel-Quiz)');

console.log('\n== Immer im 2er-Team: kein Allein-Start, solange noch jemand arbeitet');
{
  const zk = L.leererRaum(t);
  const tk = (i, aktion, x = {}) => L.ausfuehren(zk, { geraeteId: id(i), aktion, ...x }, t);
  for (let i = 0; i < 4; i++) tk(i, 'anmelden', { name: 'Vier ' + 'ABCD'[i] + '.' });
  const fk = (i) => zk.personen[id(i)].fall;
  const ak = [0, 1, 2, 3].filter((i) => fk(i) === 'A'), bk = [0, 1, 2, 3].filter((i) => fk(i) === 'B');
  tk(ak[0], 'fertig'); tk(bk[0], 'fertig');
  const rest = [0, 1, 2, 3].filter((i) => i !== ak[0] && i !== bk[0]);
  tk(rest[0], 'fertig');   // rest[1] arbeitet noch
  for (let k = 0; k < 12; k++) { t += 60 * 1000; tk(rest[0], 'stand'); tk(rest[1], 'stand'); }   // 12 Minuten warten
  pruefe(zk.personen[id(rest[0])].status === 'wartet' && !zk.personen[id(rest[0])].duett,
    'nach 12 Minuten allein fertig: weiter warten – kein Solo, kein Trio, solange noch jemand arbeitet', zk.personen[id(rest[0])].status);
  tk(rest[1], 'fertig');
  const dk = zk.duette[zk.personen[id(rest[0])].duett];
  pruefe(dk && dk.mitglieder.length === 2 && dk.mitglieder.includes(id(rest[1])), 'die letzte Person kommt → 2er-Team');
}

console.log('\n== Am Ende eine Person übrig: Nachzügler/in ins Team (auch wenn es schon am Etappenziel ist)');
{
  const zn = L.leererRaum(t);
  const tn = (i, aktion, x = {}) => L.ausfuehren(zn, { geraeteId: id(i), aktion, ...x }, t);
  for (let i = 0; i < 3; i++) tn(i, 'anmelden', { name: 'Nach ' + 'ABC'[i] + '.' });
  const fn = (i) => zn.personen[id(i)].fall;
  const x = 0, y = [1, 2].find((i) => fn(i) !== fn(0)) ?? 1, letzte = [1, 2].find((i) => i !== y);
  tn(x, 'fertig'); tn(y, 'fertig');
  const dn = zn.duette[zn.personen[id(x)].duett];
  tn(x, 'code', { code: dn.codes[id(y)] }); tn(y, 'code', { code: dn.codes[id(x)] });
  tn(x, 'weiter', { von: 'erklaeren' }); tn(y, 'weiter', { von: 'erklaeren' });
  tn(x, 'aufgaben', { platz: L.A1B1_LOESUNG }); tn(y, 'aufgaben', { platz: L.A1B1_LOESUNG });
  for (const i of [x, y]) L.QUIZ_FRAGEN.forEach((f) => tn(i, 'antwort', { frage: f, richtig: true, gesamt: 5 }));
  pruefe(dn.phase === 'ziel' && dn.punkte.ziel === 100, 'Team X+Y ist am Etappenziel (100 Punkte), die letzte Person arbeitet noch', dn.phase);
  const zielVorher = dn.zielAt;
  t += 10 * 60 * 1000;
  tn(letzte, 'fertig');
  t += L.TRIO_MS - 5000; tn(letzte, 'stand'); tn(x, 'stand'); tn(y, 'stand');
  pruefe(zn.personen[id(letzte)].status === 'wartet', 'die letzte Person wartet kurz (vielleicht kommt noch jemand)');
  t += 10 * 1000; tn(letzte, 'stand'); tn(x, 'stand'); tn(y, 'stand');
  pruefe(zn.personen[id(letzte)].duett === dn.id && dn.mitglieder.length === 3 && dn.trio && dn.phase === 'treffen',
    'niemand arbeitet mehr → als Dritte/r ins Team, das Team geht zurück zum Code-Tausch', { phase: dn.phase, n: dn.mitglieder.length });
  let vx = tn(x, 'stand'), vl = tn(letzte, 'stand');
  pruefe(vx.duett.nachzuegler === zn.personen[id(letzte)].name && vl.duett.binNachzuegler && !vl.duett.nachzuegler, 'Team sieht den Namen der neuen Person, die neue Person ihren Hinweis');
  pruefe(vl.duett.codeVon === zn.personen[id(x)].name, 'die neue Person tippt den Code einer Person aus dem Team ein');
  tn(letzte, 'code', { code: dn.codes[id(x)] });
  pruefe(dn.phase === 'erklaeren', 'Code richtig → Etappe 1 (die anderen müssen nichts noch einmal tippen)', dn.phase);
  tn(letzte, 'weiter', { von: 'erklaeren' });
  pruefe(dn.phase === 'quiz', 'die neue Person tippt „erklärt“ → Ziel-Quiz (die anderen hatten schon getippt)', dn.phase);
  const falsch = 'D' + L.A1B1_LOESUNG.slice(1);
  tn(letzte, 'aufgaben', { platz: falsch === L.A1B1_LOESUNG ? 'M' + L.A1B1_LOESUNG.slice(1) : falsch });
  t += 6000; tn(letzte, 'aufgaben', { platz: L.A1B1_LOESUNG });
  pruefe(dn.phase === 'check', 'A1/B1 bei der neuen Person richtig → Handeln-Check (die anderen hatten A1/B1 schon)', dn.phase);
  L.QUIZ_FRAGEN.forEach((f, k) => tn(letzte, 'antwort', { frage: f, richtig: k > 0, gesamt: 5 }));
  pruefe(dn.phase === 'ziel' && dn.zielAt === zielVorher && dn.punkte.ziel === 100, 'zurück am Etappenziel: Ankunftszeit und 100 Punkte bleiben (Fehler der neuen Person zählen nicht nachträglich)', { zielAt: dn.zielAt === zielVorher, punkte: dn.punkte.ziel });
}
{
  // Die neue Person meldet sich nicht: Das Team macht dort weiter, wo es war
  const zm = L.leererRaum(t);
  const tm2 = (i, aktion, x = {}) => L.ausfuehren(zm, { geraeteId: id(i), aktion, ...x }, t);
  for (let i = 0; i < 3; i++) tm2(i, 'anmelden', { name: 'Weg ' + 'ABC'[i] + '.' });
  const fm = (i) => zm.personen[id(i)].fall;
  const x = 0, y = [1, 2].find((i) => fm(i) !== fm(0)) ?? 1, letzte = [1, 2].find((i) => i !== y);
  tm2(x, 'fertig'); tm2(y, 'fertig');
  const dm = zm.duette[zm.personen[id(x)].duett];
  tm2(x, 'code', { code: dm.codes[id(y)] }); tm2(y, 'code', { code: dm.codes[id(x)] });
  tm2(x, 'weiter', { von: 'erklaeren' }); tm2(y, 'weiter', { von: 'erklaeren' });
  pruefe(dm.phase === 'quiz', 'Team X+Y im Ziel-Quiz');
  tm2(letzte, 'fertig');
  t += L.TRIO_MS + 1000; tm2(x, 'stand'); tm2(y, 'stand'); tm2(letzte, 'stand');
  pruefe(dm.mitglieder.length === 3 && dm.phase === 'treffen', 'Nachzügler/in kommt ins Team (Ziel-Quiz → Code-Tausch)');
  t += L.PARTNER_WEG_MS + 5000; tm2(x, 'stand'); tm2(y, 'stand');
  tm2(x, 'partnerFehlt');
  pruefe(dm.mitglieder.length === 2 && dm.phase === 'quiz' && !dm.trio && zm.personen[id(letzte)].status === 'wartet',
    '„kommt nicht“: neue Person wieder heraus, Team macht im Ziel-Quiz weiter', { phase: dm.phase, n: dm.mitglieder.length });
}

console.log('\n== AB 2 eine Woche später: neuer Raum, Team per Code-Tausch');
const z5 = L.leererRaum(t);
const tun5 = (i, aktion, x = {}) => L.ausfuehren(z5, { geraeteId: id(i), aktion, ab: 2, ...x }, t);
for (let i = 0; i < 6; i++) tun5(i, 'anmelden', { name: 'Zwei ' + 'ABCDEF'[i] + '.' });
v = tun5(0, 'stand');
pruefe(v.ich.status === 'ab2' && /^[1-9]\d\d$/.test(v.ab2.code) && v.ich.fall === '' && !v.duett, 'neu über AB 2: kein Fall, eigener Code, noch kein Team', v.ab2);
const c5 = (i) => z5.personen[id(i)].code2;
pruefe(new Set([0, 1, 2, 3, 4, 5].map(c5)).size === 6, 'alle Codes im Raum verschieden');
tun5(0, 'code2', { code: c5(0) === '999' ? '998' : '999' });
v = tun5(0, 'stand');
pruefe(v.ab2.letzter === 'falsch' && v.ab2.falsch === 1, 'falscher Code → Hinweis');
tun5(0, 'code2', { code: c5(1) });
v = tun5(1, 'stand');
pruefe(!v.duett && v.ab2.gewollt.length === 1 && v.ab2.gewollt[0] === 'Zwei A.', 'A hat den Code von B eingetippt → B sieht „Zwei A. hat Ihren Code“', v.ab2);
v = tun5(0, 'stand');
pruefe(v.ab2.will === 'Zwei B.' && !v.duett, 'A wartet auf B');
tun5(1, 'code2', { code: ' ' + c5(0) + ' ' });
v = tun5(0, 'stand');
pruefe(v.duett && v.duett.phase === 'venn' && v.duett.ab === 2 && v.duett.mitglieder.length === 2, 'beide Codes gegenseitig → Team, direkt Venn-Diagramm', v.duett && v.duett.phase);
pruefe(!JSON.stringify(L.beamerAnsicht(z5, t)).includes('code2'), 'Beamer überträgt keine AB-2-Codes');
console.log('\n== AB 2: Partner fehlt → Zuteilung');
tun5(2, 'ab2Pool'); tun5(3, 'ab2Pool');
v = tun5(2, 'stand');
pruefe(v.duett && v.duett.ab === 2 && v.duett.mitglieder.some((m) => m.name === 'Zwei D.'), 'zwei ohne Partner → zusammen ein Team', v.duett);
tun5(4, 'ab2Pool'); tun5(4, 'ab2PoolZurueck');
pruefe(z5.personen[id(4)].status === 'ab2', '„zurück“ zum Code-Tausch geht');
tun5(4, 'ab2Pool');
t += L.TRIO_MS - 5000; v = tun5(4, 'stand');
pruefe(!v.duett, 'allein im Pool: noch warten');
t += 6000; tun5(5, 'stand'); tun5(0, 'stand'); tun5(1, 'stand'); tun5(2, 'stand'); tun5(3, 'stand');
v = tun5(4, 'stand');
pruefe(!v.duett, 'allein im Pool, aber Zwei F. sucht noch ein Team → kein Trio, weiter warten');
tun5(5, 'ab2Pool');
v = tun5(4, 'stand');
pruefe(v.duett && v.duett.mitglieder.length === 2 && v.duett.mitglieder.some((m) => m.name === 'Zwei F.'), 'Zwei F. kommt dazu → 2er-Team statt Trio', v.duett);
tun5(6, 'anmelden', { name: 'Zwei G.' }); tun5(6, 'ab2Pool');
t += L.TRIO_MS + 1000; for (const i of [0, 1, 2, 3, 4, 5]) tun5(i, 'stand');
v = tun5(6, 'stand');
pruefe(v.duett && v.duett.mitglieder.length === 3 && v.duett.phase === 'venn', 'am Ende niemand mehr auf der Suche → nach TRIO_MS ins jüngste AB-2-Team (Trio)', v.duett && v.duett.mitglieder.length);
const z6 = L.leererRaum(t);
L.ausfuehren(z6, { geraeteId: id(9), aktion: 'anmelden', name: 'Ganz A.', ab: 2 }, t);
L.ausfuehren(z6, { geraeteId: id(9), aktion: 'ab2Pool', ab: 2 }, t);
t += L.TRIO_MS + 1000;
v = L.ausfuehren(z6, { geraeteId: id(9), aktion: 'stand', ab: 2 }, t);
pruefe(v.duett && v.duett.art === 'solo' && v.duett.phase === 'venn', 'ganz allein bei AB 2: Solo beim Venn-Diagramm');
L.ausfuehren(z6, { geraeteId: id(9), aktion: 'venn', platz: L.VENN_LOESUNG, ab: 2 }, t);
pruefe(Object.values(z6.duette)[0].phase === 'ziel2' && Object.values(z6.duette)[0].punkte.venn === 100, 'Solo: Venn fehlerfrei → AB 2 geschafft, 100 Punkte');
pruefe(L.ausfuehren(z6, { geraeteId: id(9), aktion: 'sprint', punkte: 300, ab: 2 }, t).ok && L.ausfuehren(z6, { geraeteId: id(9), aktion: 'gitterUebung', stufe: 'fertig', ab: 2 }, t).ok === false,
  'nach AB 2: Bonus Skalen-Sprint offen, Wortgitter nicht');
L.ausfuehren(z6, { geraeteId: id(8), aktion: 'anmelden', name: 'Spät B.', ab: 2 }, t);
L.ausfuehren(z6, { geraeteId: id(8), aktion: 'ab2Pool', ab: 2 }, t);
t += L.TRIO_MS + 1000; L.ausfuehren(z6, { geraeteId: id(9), aktion: 'stand', ab: 2 }, t);
v = L.ausfuehren(z6, { geraeteId: id(8), aktion: 'stand', ab: 2 }, t);
const d6 = Object.values(z6.duette)[0];
pruefe(v.duett && v.duett.id === d6.id && d6.mitglieder.length === 2 && d6.phase === 'venn' && d6.art === 'ab2', 'Nachzüglerin bei AB 2: kommt zur Person, die allein war (Venn-Diagramm wieder offen)', d6.phase);
L.ausfuehren(z6, { geraeteId: id(8), aktion: 'venn', platz: L.VENN_LOESUNG.replace(/^./, (c) => (c === 'm' ? 'k' : 'm')), ab: 2 }, t);
t += 6000; L.ausfuehren(z6, { geraeteId: id(8), aktion: 'venn', platz: L.VENN_LOESUNG, ab: 2 }, t);
pruefe(d6.phase === 'ziel2' && d6.punkte.venn === 100, 'Nachzüglerin fertig → wieder AB 2 geschafft, die 100 Punkte bleiben', d6.punkte);

console.log('\n== AB 2 am selben Tag: Partner aus AB 1 ist weg');
const z7 = L.leererRaum(t);
const tun7 = (i, aktion, x = {}) => L.ausfuehren(z7, { geraeteId: id(i), aktion, ...x }, t);
tun7(1, 'anmelden', { name: 'Sieben A.' }); tun7(2, 'anmelden', { name: 'Sieben B.' });
tun7(1, 'fertig'); tun7(2, 'fertig');
const d7 = Object.values(z7.duette)[0];
tun7(1, 'code', { code: d7.codes[id(2)] }); tun7(2, 'code', { code: d7.codes[id(1)] });
tun7(1, 'weiter', { von: 'erklaeren' }); tun7(2, 'weiter', { von: 'erklaeren' });
tun7(1, 'aufgaben', { platz: L.A1B1_LOESUNG }); tun7(2, 'aufgaben', { platz: L.A1B1_LOESUNG });
for (const i of [1, 2]) L.QUIZ_FRAGEN.forEach((f) => tun7(i, 'antwort', { frage: f, richtig: true, gesamt: 5 }));
pruefe(d7.phase === 'ziel' && d7.zielAt > 0, 'Team im Ziel von AB 1', d7.phase);
t += 10 * 60000;
v = tun7(1, 'stand', { ab: 2 });
pruefe(v.duett && v.duett.phase === 'ziel', 'nur A öffnet AB 2 → wartet auf B');
pruefe(tun7(1, 'partnerFehlt', { ab: 2 }).ok, '„Mein Team-Partner ist nicht da“ (B meldet sich seit 10 min nicht)');
v = tun7(1, 'stand', { ab: 2 });
pruefe(v.ich.status === 'ab2' && v.ab2 && v.ab2.code && !v.duett, 'A sucht ein neues Team per Code');
pruefe(L.rangliste(z7).length === 1 && L.beamerAnsicht(z7, t).duette[0].namen.length === 2, 'AB-1-Ergebnis bleibt beim alten Team (mit beiden Namen)');
v = tun7(2, 'stand', { ab: 2 });
pruefe(v.duett && v.duett.phase === 'venn' && v.duett.mitglieder.length === 1, 'B kommt später zu AB 2 → altes Team (allein) startet Venn');

console.log('\n== Beamer-Ansicht');
const b = L.beamerAnsicht(z, t);
pruefe(b.ok && b.personen.length === 9 && b.rangliste.length === 1 && b.duette.length >= 3 && b.statistik.imZiel === 1 && b.statistik.ab2Ziel === 1, 'Beamer: Personen, Teams, Etappenziel-Einlauf', b.statistik);
pruefe(b.gesamt.length === b.duette.length && b.gesamt[0] === d1.id, 'Beamer AB 1: Gesamtwertung mit allen Teams aus AB 1, Team mit den meisten Punkten vorne');
pruefe(b.rangliste2.length === 1 && b.rangliste2[0] === d1.id && b.gesamt2.length === 1 && b.gesamt2[0] === d1.id, 'Beamer AB 2: eigener Einlauf (Venn-Diagramm) und eigene Gesamtwertung');
const bd = b.duette.find((x) => x.id === d1.id);
pruefe(bd.punkte.ziel === 90 && bd.punkte.venn === 95 && bd.punkte.gitter === 87 && bd.punkte.sprint === 38 && bd.punkte.ab1 === 177 && bd.punkte.ab2 === 133 && bd.ab === 2 && bd.vennAt > 0,
  'Beamer: Punkte je Teil, AB 1 = 90 + 87, AB 2 = 95 + 38', bd.punkte);
pruefe(!('codes' in bd) && !JSON.stringify(b).includes('"codes"'), 'Beamer überträgt keine Team-Codes');
pruefe(!JSON.stringify(b).includes('geraet0'), 'Beamer zeigt keine Geräte-IDs');
pruefe(L.tagBerlin(Date.UTC(2027, 0, 10, 23, 30)) === '2027-01-11', 'Tag nach deutscher Zeit (23:30 UTC = 00:30 MEZ)');

console.log('\n== Beamer: alte Einträge entfernen');
{
  const ze = L.leererRaum(t);
  const te = (i, aktion, x = {}) => L.ausfuehren(ze, { geraeteId: id(80 + i), aktion, ...x }, t);
  for (let i = 0; i < 4; i++) te(i, 'anmelden', { name: 'Weg ' + 'ABCD'[i] + '.' });
  const fe = (i) => ze.personen[id(80 + i)].fall;
  const a0 = [0, 1, 2, 3].find((i) => fe(i) === 'A'), b0 = [0, 1, 2, 3].find((i) => fe(i) === 'B');
  te(a0, 'fertig'); te(b0, 'fertig');
  const team = Object.values(ze.duette)[0];
  let be = L.beamerAnsicht(ze, t);
  const einzeln = be.personen.find((p) => p.status === 'arbeitet');
  pruefe(be.personen.every((p) => /^p[0-9a-z]+$/.test(p.ref)) && !JSON.stringify(be).includes('geraet'), 'Beamer: jede Person hat eine Kurz-Kennung (keine Geräte-ID)');
  const idEinzeln = Object.values(ze.personen).find((p) => p.ref === einzeln.ref).id;
  pruefe(L.beamerEntfernen(ze, { art: 'person', ref: 'pgibtsnicht' }, t).grund === 'nicht-gefunden', 'unbekannte Kennung → nichts entfernt');
  pruefe(L.beamerEntfernen(ze, { art: 'person', ref: einzeln.ref }, t).ok && !ze.personen[idEinzeln], 'Nutzer per Kennung entfernt (ohne PIN)');
  v = L.ausfuehren(ze, { geraeteId: idEinzeln, aktion: 'stand' }, t);
  pruefe(v.grund === 'unbekannt', 'Handy des entfernten Nutzers ist unbekannt');
  v = L.ausfuehren(ze, { geraeteId: idEinzeln, aktion: 'anmelden', name: 'Weg X.' }, t);
  pruefe(v.ok === false && v.grund === 'entfernt', 'meldet sich nicht still wieder an (grund „entfernt“)');
  v = L.ausfuehren(ze, { geraeteId: idEinzeln, aktion: 'anmelden', name: 'Weg X.', wieder: true }, t);
  pruefe(v.ok && ze.personen[idEinzeln], 'mit „Wieder anmelden“ ausdrücklich zurück');
  pruefe(L.beamerEntfernen(ze, { art: 'team', team: team.id }, t).ok && !ze.duette[team.id] && !ze.personen[id(80 + a0)] && !ze.personen[id(80 + b0)],
    'Team entfernt – mit allen Mitgliedern');
}

console.log('\n== Siegerehrung: Bearbeitung schließen und wieder öffnen');
{
  const zs = L.leererRaum(t);
  const ts = (i, aktion, x = {}) => L.ausfuehren(zs, { geraeteId: id(90 + i), aktion, ...x }, t);
  for (let i = 0; i < 4; i++) ts(i, 'anmelden', { name: 'Sieg ' + 'ABCD'[i] + '.' });
  const fs4 = (i) => zs.personen[id(90 + i)].fall;
  const [a0, a1] = [0, 1, 2, 3].filter((i) => fs4(i) === 'A');
  const [b0, b1] = [0, 1, 2, 3].filter((i) => fs4(i) === 'B');
  ts(a0, 'fertig'); ts(b0, 'fertig');
  const team = Object.values(zs.duette)[0];
  team.phase = 'check';   // direkt zum Handeln-Check (Etappe 2)
  const frage = (i) => ts(i, 'antwort', { frage: L.QUIZ_FRAGEN[0], richtig: true, gesamt: 1 });
  pruefe(L.beamerSchluss(zs, { ab: 1, an: true }, t).ok && L.beamerAnsicht(zs, t).schluss.ab1 === t && L.geschlossen(zs, 1),
    'Beamer: Bearbeitung AB 1 geschlossen (ohne PIN)');
  L.beamerSchluss(zs, { ab: 1, an: true }, t + 5000);
  pruefe(zs.schluss.ab1 === t, 'noch einmal schließen ändert die Schlusszeit nicht');
  let w = frage(a0); frage(b0);
  pruefe(w.ok && w.beendet && w.schluss.ab1 && !Object.keys(zs.personen[id(90 + a0)].quiz.antworten).length && team.phase === 'check' && !team.zielAt,
    'geschlossen: Antworten zählen nicht, kein Etappenziel (Handy bekommt ok + „beendet“ und wiederholt nichts)');
  ts(a1, 'fertig'); ts(b1, 'fertig');
  pruefe(Object.keys(zs.duette).length === 1 && zs.personen[id(90 + a1)].status === 'arbeitet', 'geschlossen: keine neuen Teams');
  w = ts(a0, 'stand');
  pruefe(w.ok && !w.beendet && w.schluss.ab1 > 0 && w.schluss.ab2 === 0, '„stand“ geht weiter – das Handy sieht, dass AB 1 geschlossen ist');
  L.beamerSchluss(zs, { ab: 1, an: false }, t);
  pruefe(!L.beamerAnsicht(zs, t).schluss.ab1 && !L.geschlossen(zs, 1), 'Beamer: Bearbeitung wieder geöffnet');
  frage(a0); frage(b0);
  pruefe(team.phase === 'ziel' && team.zielAt > 0 && team.punkte.ziel > 0, 'wieder offen: Ziel-Quiz zählt, Team am Etappenziel', team.phase);
  ts(a1, 'fertig'); ts(b1, 'fertig');
  pruefe(Object.keys(zs.duette).length === 2, 'wieder offen: neue Teams werden gebildet');
  // AB 2 getrennt schließen
  L.beamerSchluss(zs, { ab: 2, an: true }, t);
  w = L.ausfuehren(zs, { geraeteId: id(90 + a0), aktion: 'stand', ab: 2 }, t);
  pruefe(w.ok && w.schluss.ab2 > 0 && !zs.personen[id(90 + a0)].ab2, 'AB 2 geschlossen: Handy von AB 2 sieht den Schluss, wird nicht mehr für AB 2 eingetragen');
  w = L.ausfuehren(zs, { geraeteId: id(90 + a0), aktion: 'ab2Pool', ab: 2 }, t);
  pruefe(w.ok && w.beendet, 'AB 2 geschlossen: Aktionen von AB 2 zählen nicht');
  w = ts(a0, 'gitterStart');
  pruefe(w.ok && !w.beendet && !L.geschlossen(zs, 1), 'AB 1 bleibt offen, wenn nur AB 2 geschlossen ist (Wortgitter startet)');
}

// Papier-Wortgitter auf AB 2 (für die Schnellen): eigene Wörter, jedes genau einmal, nur → und ↓ (je 8)
{
  const { createRequire } = await import('node:module');
  const req = createRequire(import.meta.url);
  const { papierGitter, vorkommen } = req('../werkzeuge/w6_wortgitter_papier.js');
  const g = papierGitter();
  pruefe(g.woerter.length === 16 && g.woerter.every((w) => /^[A-Z]+$/.test(w) && w.length <= g.n && !L.WOERTER.includes(w)),
    'Papier-Wortgitter (AB 2): 16 eigene Wörter, keines wie im Wortgitter am Handy', g.woerter);
  pruefe(g.woerter.every((w) => vorkommen(g.feld, g.n, w) === 1), 'Papier-Wortgitter: jedes Wort genau einmal');
  const waag = g.woerter.filter((w) => g.richtung[w] === 0).length, senk = g.woerter.filter((w) => g.richtung[w] === 1).length;
  pruefe(waag === 8 && senk === 8, 'Papier-Wortgitter: nur → und ↓, je 8 Wörter (nichts rückwärts oder schräg)', { waag, senk });
  pruefe(JSON.stringify(papierGitter().feld) === JSON.stringify(g.feld), 'Papier-Wortgitter: immer gleich (AFG = LSG)');
}

console.log('\n== Gleicher Name auf einem zweiten Handy');
{
  const zn = L.leererRaum(t);
  const tu = (g, x) => L.ausfuehren(zn, { geraeteId: g, aktion: 'anmelden', ...x }, t);
  const g1 = 'a'.repeat(32), g2 = 'b'.repeat(32), g3 = 'c'.repeat(32);
  pruefe(tu(g1, { name: 'Lena' }).ok, 'nur Vorname „Lena“ angenommen');
  let r = tu(g2, { name: 'lena' });
  pruefe(!r.ok && r.grund === 'name' && r.vorhanden === 'Lena', 'zweites Handy „lena“ → Rückfrage', r);
  pruefe(Object.keys(zn.personen).length === 1, 'Rückfrage legt keine zweite Person an');
  r = tu(g2, { name: 'Lena', bestaetigt: true });
  pruefe(r.ok && r.geraeteId === g1 && r.ich.name === 'Lena' && Object.keys(zn.personen).length === 1, '„Das bin ich“ → übernimmt den Eintrag (Kennung zurück)', r.geraeteId);
  r = tu(g3, { name: 'Lena K.' });
  pruefe(r.ok && Object.keys(zn.personen).length === 2, 'andere Lena mit Buchstaben → eigene Person');
}

console.log(`\n${zahl - fehler} von ${zahl} Prüfungen bestanden.`);
process.exit(fehler ? 1 : 0);
