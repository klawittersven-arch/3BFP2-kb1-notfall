/* Woche 6 – Team-Rallye im Browser: 4 Handys (2 × Fall A, 2 × Fall B) + Beamer.
 * AB 1 (Erklären, Ziel-Quiz, Bonus) und AB 2 (gleicher Tag im selben Team, neue Personen per Code-Tausch).
 * Ein lokaler Test-Server liefert docs/ aus und beantwortet /api/duett mit derselben Logik wie der Worker.
 * Start (im Ordner tests/): node duett_e2e.test.mjs   (Playwright + Chromium nötig)
 * Bilder der Handys landen in tests/ergebnisse/w6_*.png */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as L from '../worker/src/duett_logik.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const HIER = path.dirname(fileURLToPath(import.meta.url));
const DOCS = path.resolve(HIER, '..', 'docs');
const ERG = path.join(HIER, 'ergebnisse');
fs.mkdirSync(ERG, { recursive: true });

let fehler = 0, zahl = 0;
const pruefe = (b, t, x) => { zahl++; if (b) console.log('  ✓ ' + t); else { fehler++; console.log('  ✗ ' + t + (x !== undefined ? '  → ' + JSON.stringify(x).slice(0, 300) : '')); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- Test-Server ---------- */
const raeume = new Map();
const raum = (k) => {
  if (!raeume.has(k)) raeume.set(k, L.leererRaum(Date.now()));
  const z = raeume.get(k);
  return {
    aktion: async (d) => L.ausfuehren(z, d, Date.now()),
    beamer: async () => { L.paaren(z, Date.now()); return L.beamerAnsicht(z, Date.now()); },
    entfernen: async (d) => { const erg = L.beamerEntfernen(z, d, Date.now()); return erg.ok ? { ...L.beamerAnsicht(z, Date.now()), ok: true } : erg; },
    schluss: async (d) => { L.beamerSchluss(z, d, Date.now()); return { ...L.beamerAnsicht(z, Date.now()), ok: true }; }
  };
};
const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png' };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname.startsWith('/api/duett')) {
    const anfrage = { method: req.method, text: () => new Promise((ok) => { let s = ''; req.on('data', (c) => { s += c; }); req.on('end', () => ok(s)); }) };
    const json = (d, status = 200) => ({ d, status });
    const r = await L.duettWeg(anfrage, url, raum, json);
    res.writeHead(r.status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify(r.d));
    return;
  }
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type' }); res.end(); return; }
  let p = decodeURIComponent(url.pathname);
  const datei = path.join(DOCS, p);
  if (!datei.startsWith(DOCS) || !fs.existsSync(datei) || fs.statSync(datei).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPEN[path.extname(datei)] || 'application/octet-stream' });
  if (p.endsWith('/w6/config.js')) {
    res.end(fs.readFileSync(datei, 'utf8').replace(/WORKER_URL: '[^']*'/, `WORKER_URL: 'http://127.0.0.1:${server.address().port}'`)
      .replace(/ABFRAGE_SCHNELL_SEKUNDEN: [\d.]+/, 'ABFRAGE_SCHNELL_SEKUNDEN: 0.5').replace(/BEAMER_SEKUNDEN: \d+/, 'BEAMER_SEKUNDEN: 1'));
    return;
  }
  fs.createReadStream(datei).pipe(res);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const BASIS = `http://127.0.0.1:${server.address().port}/w6/`;

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const MOBIL = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const konsole = [];
const handys = [];
try {
  console.log('\n== Anmelden (4 Handys, Klasse 3BFP2/2)');
  const namen = [['Ayşe', 'Kaya'], ['Ben', 'Müller'], ['Chiara', 'Lombardi'], ['Dawit', 'Tesfaye']];
  for (const [vor, nach] of namen) {
    const ctx = await browser.newContext(MOBIL);
    const s = await ctx.newPage();
    s.on('console', (m) => { if (m.type() === 'error') konsole.push(vor + ': ' + m.text()); });
    s.on('pageerror', (e) => konsole.push(vor + ': ' + e.message));
    await s.goto(BASIS + 'duett.html');
    await s.fill('#vor', vor); await s.fill('#nach', nach);
    await s.check('input[value=k2]');
    await s.click('#los');
    await s.waitForSelector('.fallkarte');
    const fall = (await s.textContent('.fallkarte .buchstabe')).trim();
    handys.push({ s, vor, fall, name: vor + ' ' + nach[0] + '.' });
  }
  const As = handys.filter((h) => h.fall === 'A'), Bs = handys.filter((h) => h.fall === 'B');
  pruefe(As.length === 2 && Bs.length === 2, 'Fälle verteilt: 2 × A, 2 × B', handys.map((h) => h.fall));
  await handys[0].s.screenshot({ path: path.join(ERG, 'w6_1_fall.png') });
  await handys[0].s.click('details.woerterhilfe summary');
  pruefe((await handys[0].s.textContent('details.woerterhilfe')).includes('Kompartmentsyndrom'), 'Wörterhilfe am Handy aufklappbar');

  const beamerCtx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const beamer = await beamerCtx.newPage();
  beamer.on('pageerror', (e) => konsole.push('Beamer: ' + e.message));
  await beamer.goto(BASIS + 'beamer.html?klasse=k2&wechsel=1');
  await warte(1500);
  pruefe((await beamer.textContent('#unterwegs')).includes('Ayşe K.') && /Allein am Blatt/.test(await beamer.textContent('#unterwegs')), 'Beamer zeigt die Arbeitenden (Spalte Unterwegs)');

  // Fertig-Check: richtige Antwort finden (Erklärung aus inhalte.js: Index 0 ist richtig – Buttons sind gemischt)
  async function fertigCheck(h, mitFehler) {
    await h.s.click('#fertig');
    for (let i = 0; i < 3; i++) {
      await h.s.waitForSelector('.antwort');
      const texte = await h.s.$$eval('.antwort', (b) => b.map((x) => ({ i: x.getAttribute('data-i'), t: x.textContent })));
      if (mitFehler && i === 0) {
        await h.s.click('.antwort[data-i="1"]');
        await h.s.waitForSelector('#nochmal');
        pruefe(await h.s.isDisabled('#nochmal'), 'falsche Antwort: „Noch einmal“ erst nach Wartezeit');
        await h.s.waitForSelector('#nochmal:not([disabled])', { timeout: 8000 });
        await h.s.click('#nochmal');
        await h.s.waitForSelector('.antwort');
      }
      await h.s.click('.antwort[data-i="0"]');
      await h.s.click('#weiter');
      pruefe(texte.length === 3, h.vor + ': Frage ' + (i + 1) + ' mit 3 Antworten');
    }
  }

  console.log('\n== Fertig-Check und Warten');
  await fertigCheck(As[0], true);
  await As[0].s.waitForSelector('.haltestelle');
  pruefe(true, As[0].vor + ' wartet an der Haltestelle');
  await As[0].s.screenshot({ path: path.join(ERG, 'w6_2_warten.png') });
  await fertigCheck(As[1], false);
  await As[1].s.waitForSelector('.haltestelle');
  pruefe(!(await As[0].s.$('.duettkarte')), 'zwei A-Personen werden nicht sofort gepaart (B arbeiten noch)');
  await fertigCheck(Bs[0], false);

  console.log('\n== Duett gefunden');
  await As[0].s.waitForSelector('.duettkarte', { timeout: 5000 });
  await Bs[0].s.waitForSelector('.duettkarte', { timeout: 5000 });
  const partnerVonA = await As[0].s.textContent('.duettkarte .partner');
  pruefe(partnerVonA.includes(Bs[0].name), As[0].vor + ' sieht ' + Bs[0].name + ' als Duett', partnerVonA);
  const tierA = await As[0].s.textContent('.duettkarte .tier'), tierB = await Bs[0].s.textContent('.duettkarte .tier');
  pruefe(tierA === tierB, 'beide Handys zeigen dasselbe Erkennungszeichen ' + tierA);
  await As[0].s.screenshot({ path: path.join(ERG, 'w6_3_duett.png') });
  await fertigCheck(Bs[1], false);
  await As[1].s.waitForSelector('.duettkarte', { timeout: 5000 });
  pruefe(true, 'zweites Duett gebildet');
  await warte(1200);
  await beamer.screenshot({ path: path.join(ERG, 'w6_beamer_1.png') });
  pruefe((await beamer.$$('#unterwegs .team')).length === 2, 'Beamer: 2 Teams unterwegs');

  console.log('\n== Code-Tausch beim Zusammensetzen');
  const d1 = [As[0], Bs[0]];
  const cA = (await d1[0].s.textContent('.codebox b')).trim(), cB = (await d1[1].s.textContent('.codebox b')).trim();
  pruefe(/^\d{3}$/.test(cA) && /^\d{3}$/.test(cB) && cA !== cB, 'jedes Handy zeigt einen eigenen Team-Code (' + cA + ', ' + cB + ')');
  pruefe(!(await d1[0].s.$('#weiter')) && /Code vom Handy von/.test(await d1[0].s.textContent('main')), 'kein „Wir sitzen zusammen“-Knopf – erst Code-Tausch');
  await d1[1].s.fill('#code', cA.slice(0, 2));   // B tippt gerade …
  await d1[0].s.fill('#code', cB === '111' ? '112' : '111');
  await d1[0].s.click('#codeOk');
  await d1[0].s.waitForSelector('.rueck.schlecht', { timeout: 5000 });
  pruefe(true, 'falscher Code → Hinweis');
  await d1[0].s.fill('#code', cB);
  await d1[0].s.click('#codeOk');
  await d1[0].s.waitForSelector('.rueck.gut', { timeout: 5000 });
  await warte(2000);   // B bekommt neue Daten (A hat den Code) – das Eingabefeld darf nicht leer werden
  pruefe(await d1[1].s.inputValue('#code') === cA.slice(0, 2), 'B: angefangene Eingabe bleibt beim Aktualisieren erhalten');
  await d1[0].s.screenshot({ path: path.join(ERG, 'w6_3b_code.png') });
  await d1[1].s.fill('#code', cA);
  await d1[1].s.click('#codeOk');

  console.log('\n== Etappe 1: Fälle erklären (ohne Abhaken)');
  await d1[1].s.waitForFunction(() => /Erklären Sie sich gegenseitig/.test(document.querySelector('main').textContent), null, { timeout: 5000 });
  pruefe(!(await d1[1].s.$('.haken')) && /Gut zuhören/.test(await d1[1].s.textContent('main')), 'Etappe 1: keine Abhak-Liste, Hinweis „gleich tragen Sie beide A1 und B1 ein“');
  await d1[1].s.screenshot({ path: path.join(ERG, 'w6_4_erklaeren.png') });
  await d1[0].s.click('#weiter');
  await d1[0].s.waitForSelector('.rueck.gut', { timeout: 5000 });
  await d1[1].s.waitForFunction(() => /✔ fertig/.test(document.querySelector('main').textContent), null, { timeout: 5000 });
  pruefe(true, 'A tippt „Wir haben beide erklärt“ → B sieht „✔ fertig“, Etappe 1 läuft weiter');
  await d1[1].s.click('#weiter');
  for (const h of d1) await h.s.waitForFunction(() => document.querySelector('h2') && document.querySelector('h2').textContent.includes('A1 und B1'), null, { timeout: 5000 });
  pruefe(true, 'beide haben erklärt → Etappe 2: Ziel-Quiz – A1 und B1');

  console.log('\n== Ziel-Quiz, Teil 1: A1 und B1 am Handy');
  const loes = await d1[0].s.evaluate(() => ({ b: W6.a1.map((r) => r.dms), a: W6.a1.concat(W6.b1.kern, W6.b1.weber).map((r) => (r.alarm ? 'a' : 'n')) }));
  async function a1b1(h, falsche, ohneStrich = false) {
    for (let i = 0; i < loes.b.length; i++) {
      const b = i < falsche ? (loes.b[i] === 'D' ? 'M' : 'D') : loes.b[i];
      if (ohneStrich && b === '–') continue;   // nur „normal“ antippen – zählt automatisch als „–“
      await h.s.click(`.abtn[data-b="${i}"][data-w="${b}"]`);
    }
    for (let k = 0; k < loes.a.length; k++) await h.s.click(`.abtn[data-a="${k}"][data-w="${loes.a[k]}"]`);
  }
  pruefe(await d1[0].s.isDisabled('#apruefen') && /noch 27 offen/.test(await d1[0].s.textContent('#apruefen')), 'Prüfen gesperrt, solange Angaben fehlen (27 offen)');
  await a1b1(d1[0], 2);
  await d1[0].s.click('#apruefen');
  await d1[0].s.waitForSelector('.rueck.schlecht', { timeout: 5000 });
  const aText = await d1[0].s.textContent('#arueck');
  pruefe(/2 Angaben stimmen noch nicht/.test(aText) && /−5 Punkte/.test(aText) && await d1[0].s.isDisabled('#apruefen'), 'zwei Fehler → „2 Angaben stimmen noch nicht“, −5 Punkte, kurze Pause', aText);
  pruefe(!(await d1[0].s.$('.azeile.falsch')) && /zeigt das Handy, wo die Fehler liegen/.test(aText), '1. Fehlversuch: noch keine Markierung, nur Ankündigung');
  // 2. Fehlversuch mit denselben Fehlern → Hinweise, wo die Fehler liegen
  await d1[0].s.waitForSelector('#apruefen:not([disabled])', { timeout: 8000 });
  await d1[0].s.click('#apruefen');
  await d1[0].s.waitForFunction(() => /Versuch 2/.test(document.getElementById('arueck').textContent), null, { timeout: 5000 });
  const orte = await d1[0].s.evaluate(() => ({
    liste: [...document.querySelectorAll('.fehlerorte li')].map((x) => x.textContent),
    zeilen: [...document.querySelectorAll('.azeile.falsch')].map((x) => x.getAttribute('data-zeile')),
    gruppen: document.querySelectorAll('.awahl.falsch').length
  }));
  pruefe(orte.liste.length === 2 && /A1 Nr\. 1: Was ist betroffen/.test(orte.liste[0]) && /A1 Nr\. 2/.test(orte.liste[1]) &&
    orte.zeilen.join() === '0,1' && orte.gruppen === 2 && !/normal oder Alarm/.test(orte.liste.join()),
    '2. Fehlversuch: Handy zeigt, wo die Fehler liegen (A1 Nr. 1 und 2, Buchstabe) – ohne Lösung', orte);
  await d1[0].s.screenshot({ path: path.join(ERG, 'w6_5a_a1b1.png'), fullPage: true });
  for (let i = 0; i < 2; i++) await d1[0].s.click(`.abtn[data-b="${i}"][data-w="${loes.b[i]}"]`);
  await d1[0].s.waitForSelector('#apruefen:not([disabled])', { timeout: 8000 });
  await d1[0].s.click('#apruefen');
  await d1[0].s.waitForFunction(() => /A1 und B1 sind bei Ihnen richtig/.test(document.querySelector('main').textContent), null, { timeout: 5000 });
  pruefe(/Warten auf/.test(await d1[0].s.textContent('main')), 'A fehlerfrei → wartet auf B');
  await a1b1(d1[1], 0, true);
  const strichZeilen = loes.b.map((b, i) => (b === '–' ? i : -1)).filter((i) => i >= 0);
  const auto = await d1[1].s.evaluate((z) => z.every((i) => document.querySelector(`.abtn[data-b="${i}"][data-w="–"]`).classList.contains('auto')), strichZeilen);
  pruefe(strichZeilen.length === 2 && auto && !(await d1[1].s.isDisabled('#apruefen')),
    'B tippt bei „–“-Zeilen nur „normal“ an → „–“ zählt automatisch (gestrichelt markiert), Prüfen frei');
  await d1[1].s.click('#apruefen');
  for (const h of d1) await h.s.waitForFunction(() => document.querySelector('h2') && document.querySelector('h2').textContent.includes('Handeln-Check'), null, { timeout: 6000 });
  pruefe(true, 'beide fehlerfrei → Teil 2: Handeln-Check');

  console.log('\n== Ziel-Quiz, Teil 2: Handeln-Check');
  async function quiz(h, falschBeiErster) {
    for (let i = 0; i < 5; i++) {
      await h.s.waitForSelector('.antwort:not([disabled])', { timeout: 6000 });
      if (falschBeiErster && i === 0) {
        await h.s.click('.antwort[data-i="2"]');
        await h.s.waitForSelector('#weiter:not([disabled])', { timeout: 6000 });
        await h.s.click('#weiter');
      } else {
        await h.s.click('.antwort[data-i="0"]');
      }
      await warte(1300);
    }
  }
  await quiz(d1[0], true);
  await d1[0].s.waitForSelector('.flagge', { timeout: 5000 });
  pruefe((await d1[0].s.textContent('h2')).includes('Sie sind fertig'), 'A fertig, wartet auf B');
  await quiz(d1[1], false);
  await d1[0].s.waitForFunction(() => /Etappenziel erreicht/.test(document.querySelector('main').textContent), null, { timeout: 6000 });
  const platz = await d1[0].s.textContent('.platz');
  pruefe(platz.includes('+85'), 'Etappenziel: 100 − 5 × (2 Fehlversuche + 1 falsche Antwort) = ' + platz);
  const zielText = await d1[0].s.textContent('main');
  pruefe(/Platz 1 von 2/.test(zielText) && /in der Gesamtwertung/.test(zielText) && /bis zu 100 Punkte/.test(zielText), 'Ziel: Platz in der Gesamtwertung (alle Teams), Bonus-Etappen „bis zu 100 Punkte“');
  const notiz = await d1[0].s.textContent('.notiz');
  pruefe(notiz.includes('oben auf AB 1') && notiz.includes(d1[1].name), 'Ziel: Hinweis „Team-Partner oben auf AB 1 eintragen“ mit Namen', notiz);
  await d1[0].s.screenshot({ path: path.join(ERG, 'w6_5_ziel.png') });

  pruefe(!(await d1[0].s.$('#b2')) && !(await d1[0].s.$('.bonuskarte.gesperrt')) && !/Skalen-Sprint|Schmerzskala/.test(zielText) && /Bonus-Etappe:/.test(zielText),
    'Etappenziel AB 1: nur die Bonus-Etappe Wortgitter (Skalen-Sprint gehört zu AB 2)');

  console.log('\n== Bonus: Wortgitter zu zweit');
  await d1[0].s.click('#b1'); await d1[1].s.click('#b1');
  const startText = await d1[0].s.textContent('main');
  pruefe(/so viel Zeit/.test(startText) && /Zeitbonus/.test(startText) && !/Minuten –|3 Minuten/.test(startText) && !(await d1[0].s.$('.uhr')),
    'Startseite: kein Zeitlimit, keine Uhr, Zeitbonus erklärt');
  pruefe(/nur in 2 Richtungen/.test(startText) && !/rückwärts|schräg/.test(startText) && (await d1[0].s.$$('.richtungen .kompass.zwei span')).length === 4,
    'Startseite: nur 2 Richtungen (→ ↓), ohne Satz zu rückwärts/schräg');
  await d1[0].s.screenshot({ path: path.join(ERG, 'w6_6s_gitter_start.png') });
  pruefe(!!(await d1[0].s.$('#training')) && !(await d1[0].s.$('#start')), 'kein Start-Knopf – erst das Training');

  // Training: 4 Tiere im kleinen Gitter, 2 → und 2 ↓
  const uebungLagen = (h) => h.s.evaluate(() => {
    const U = W6.wortgitter.uebung; const n = U.gitter.length;
    const R = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
    const aus = {};
    for (const { wort } of U.woerter) {
      aus[wort] = [];
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) R.forEach(([dr, dc], ri) => {
        for (let k = 0; k < wort.length; k++) { const rr = r + dr * k, cc = c + dc * k; if (rr < 0 || cc < 0 || rr >= n || cc >= n || U.gitter[rr][cc] !== wort[k]) return; }
        aus[wort].push({ ri, a: r * n + c, b: (r + dr * (wort.length - 1)) * n + c + dc * (wort.length - 1) });
      });
    }
    return aus;
  });
  const tippe = async (h, a, b, sel = '#ugitter') => { await h.s.click(`${sel} button[data-z="${a}"]`); await h.s.click(`${sel} button[data-z="${b}"]`); };
  // alle Buchstaben nacheinander antippen (Zellen a … b auf gerader Linie, n = Breite)
  const zellenVonBis = (a, b, n) => { const ra = Math.floor(a / n), ca = a % n, rb = Math.floor(b / n), cb = b % n; const k = Math.max(Math.abs(rb - ra), Math.abs(cb - ca)); return Array.from({ length: k + 1 }, (_, i) => (ra + Math.sign(rb - ra) * i) * n + ca + Math.sign(cb - ca) * i); };
  const alleTippen = async (h, a, b, n, sel) => { for (const z of zellenVonBis(a, b, n)) await h.s.click(`${sel} button[data-z="${z}"]`); };
  // über das Wort wischen (Maus gedrückt halten und von a nach b ziehen)
  const wische = async (h, a, b, sel) => {
    const ka = await h.s.locator(`${sel} button[data-z="${a}"]`).boundingBox(), kb = await h.s.locator(`${sel} button[data-z="${b}"]`).boundingBox();
    await h.s.mouse.move(ka.x + ka.width / 2, ka.y + ka.height / 2); await h.s.mouse.down();
    await h.s.mouse.move(kb.x + kb.width / 2, kb.y + kb.height / 2, { steps: 8 }); await h.s.mouse.up();
  };
  const ul = await uebungLagen(d1[0]);
  const ri = Object.values(ul).map((x) => x[0].ri);
  pruefe(Object.values(ul).every((x) => x.length === 1) && ri.length === 4 && ri.filter((x) => x === 0).length === 2 && ri.filter((x) => x === 1).length === 2,
    'Übungsgitter: 4 Tiere, jedes genau einmal, 2 → und 2 ↓', ri);
  await d1[0].s.click('#training');
  await d1[0].s.waitForSelector('#ugitter');
  const k1 = await d1[0].s.textContent('#ukasten');
  pruefe(/KUH/.test(k1) && (await d1[0].s.$$('#ukasten .wortbild span')).length === 3, 'Training: erst KUH (→) mit Bild, wie das Wort im Gitter steht');
  await tippe(d1[0], 0, 8);   // falsch
  pruefe(/0 von 4/.test(await d1[0].s.textContent('#ustand')), 'falsch getippt → kein Fortschritt');
  await d1[0].s.click('#tipp');
  pruefe(await d1[0].s.evaluate((z) => document.querySelector(`#ugitter button[data-z="${z}"]`).classList.contains('tipp'), ul.KUH[0].a), 'Tipp: Anfangsbuchstabe von KUH blinkt');
  await d1[1].s.waitForFunction(() => /Training läuft/.test(document.querySelector('main').textContent), null, { timeout: 5000 });
  pruefe(true, 'B sieht: „Ayşe K.: Training läuft …“');
  const un = await d1[0].s.evaluate(() => W6.wortgitter.uebung.gitter.length);
  await alleTippen(d1[0], ul.KUH[0].a, ul.KUH[0].b, un, '#ugitter');
  pruefe(/1 von 4/.test(await d1[0].s.textContent('#ustand')), 'Training: KUH durch Antippen aller Buchstaben gefunden');
  await wische(d1[0], ul.HUND[0].a, ul.HUND[0].b, '#ugitter');
  pruefe(/2 von 4/.test(await d1[0].s.textContent('#ustand')), 'Training: HUND durch Wischen gefunden');
  await d1[0].s.screenshot({ path: path.join(ERG, 'w6_6t_training.png') });
  await tippe(d1[0], ul.MAUS[0].a, ul.MAUS[0].b);
  pruefe(/3 von 4/.test(await d1[0].s.textContent('#ustand')) && /ESEL/.test(await d1[0].s.textContent('#ukasten')) && /von oben nach unten/.test(await d1[0].s.textContent('#ukasten')),
    'Training: MAUS mit erstem und letztem Buchstaben; zuletzt ESEL von oben nach unten (↓)');
  await tippe(d1[0], ul.ESEL[0].b, ul.ESEL[0].a);   // andersherum getippt geht auch
  await d1[0].s.waitForSelector('text=Training geschafft', { timeout: 5000 });
  await warte(2000);
  pruefe(!(await d1[0].s.$('#gitter')) && /startet automatisch/.test(await d1[0].s.textContent('main')), 'A fertig mit Training: Spiel wartet auf B');
  await d1[1].s.waitForFunction(() => /Training geschafft/.test(document.querySelector('main').textContent), null, { timeout: 5000 });
  await d1[1].s.click('#training');
  await d1[1].s.waitForSelector('#ugitter');
  for (const w of Object.keys(ul)) await tippe(d1[1], ul[w][0].a, ul[w][0].b);
  await d1[0].s.waitForSelector('#gitter', { timeout: 6000 });
  await d1[1].s.waitForSelector('#gitter', { timeout: 6000 });
  pruefe(true, 'B schafft das Training → Spiel startet auf beiden Handys');
  pruefe(/Nur → und ↓/.test(await d1[1].s.textContent('main')) && !/rückwärts/.test(await d1[1].s.textContent('main')), 'im Spiel: Erinnerung „Nur → und ↓“ unter dem Gitter');
  pruefe(!(await d1[0].s.$('.uhr, #guhr')), 'im laufenden Spiel keine Uhr');
  const feld0 = await d1[0].s.$$eval('#gitter button', (b) => b.map((x) => x.textContent).join(''));
  const feld1 = await d1[1].s.$$eval('#gitter button', (b) => b.map((x) => x.textContent).join(''));
  pruefe(feld0 === feld1 && feld0.length === 196, 'beide Handys haben dasselbe 14 × 14-Gitter');
  // Alle Wörter im Gitter suchen (in allen 8 Richtungen prüfen, dass jedes Wort nur einmal steht)
  const lagen = await d1[0].s.evaluate(() => {
    const n = 14; const z = [...document.querySelectorAll('#gitter button')].map((b) => b.textContent);
    const R = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
    const aus = {};
    for (const w of W6.wortgitter.woerter) {
      aus[w] = [];
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) R.forEach(([dr, dc], ri) => {
        for (let k = 0; k < w.length; k++) { const rr = r + dr * k, cc = c + dc * k; if (rr < 0 || cc < 0 || rr >= n || cc >= n || z[rr * n + cc] !== w[k]) return; }
        aus[w].push({ ri, a: r * n + c, b: (r + dr * (w.length - 1)) * n + c + dc * (w.length - 1) });
      });
    }
    return aus;
  });
  const woerter = Object.keys(lagen);
  pruefe(woerter.length === 16 && woerter.every((w) => lagen[w].length === 1), 'alle 16 Wörter stehen genau einmal im Gitter', Object.fromEntries(woerter.map((w) => [w, lagen[w].length])));
  const richtungen = woerter.map((w) => lagen[w][0].ri);
  const nachRechts = richtungen.filter((x) => x === 0).length;
  const nachUnten = richtungen.filter((x) => x === 1).length;
  pruefe(nachRechts === 8 && nachUnten === 8, `leichter: ${nachRechts} Wörter →, ${nachUnten} Wörter ↓, nichts rückwärts oder schräg`);

  // B findet ein Wort – bei B blau, bei A orange (Team sucht zusammen)
  await d1[0].s.setViewportSize({ width: 390, height: 560 });
  await d1[0].s.evaluate(() => { document.getElementById('gitter').dataset.alt = '1'; window.scrollTo(0, 250); });
  const y0 = await d1[0].s.evaluate(() => window.scrollY);
  const erstes = woerter[0];
  await d1[1].s.click(`#gitter button[data-z="${lagen[erstes][0].b}"]`);   // vom letzten Buchstaben aus antippen geht auch
  await d1[1].s.click(`#gitter button[data-z="${lagen[erstes][0].a}"]`);
  await d1[1].s.waitForFunction((a) => document.querySelector(`#gitter button[data-z="${a}"]`).classList.contains('ich'), lagen[erstes][0].a, { timeout: 5000 });
  pruefe(true, 'B: gefundenes Wort „' + erstes + '“ wird blau');
  await d1[0].s.waitForFunction((a) => document.querySelector(`#gitter button[data-z="${a}"]`).classList.contains('partner'), lagen[erstes][0].a, { timeout: 5000 });
  const beiA = await d1[0].s.evaluate(() => ({ partner: document.querySelectorAll('#gitter button.partner, #gitter button.beide').length,
    ich: document.querySelectorAll('#gitter button.ich').length, durch: document.querySelectorAll('#gliste .weg').length, team: document.getElementById('ganz').textContent }));
  pruefe(beiA.partner === erstes.length && beiA.ich === 0 && beiA.durch === 1 && /Team: 1 von 16/.test(beiA.team),
    'A: Wort von B ist auch bei A markiert (orange) und in der Liste abgehakt – „Team: 1 von 16“', beiA);
  await warte(3000);   // mehrere Abfragen
  const nachher = await d1[0].s.evaluate(() => ({ y: window.scrollY, alt: document.getElementById('gitter').dataset.alt }));
  pruefe(y0 > 100 && nachher.y === y0 && nachher.alt === '1', `Ansicht bleibt stehen (scrollY ${y0} → ${nachher.y}), Gitter wird nicht neu gebaut`);
  await d1[0].s.setViewportSize({ width: 390, height: 844 });
  await d1[0].s.evaluate(() => window.scrollTo(0, 0));
  // Schon gefundenes Wort noch einmal antippen: zählt nicht doppelt
  await d1[0].s.click(`#gitter button[data-z="${lagen[erstes][0].a}"]`);
  await d1[0].s.click(`#gitter button[data-z="${lagen[erstes][0].b}"]`);
  await warte(1500);
  pruefe(/Team: 1 von 16/.test(await d1[0].s.textContent('#ganz')), 'Wort vom Partner noch einmal antippen zählt nicht doppelt');

  // A findet alle außer dem letzten Wort, B das letzte → Team fertig
  const letztesWort = woerter[woerter.length - 1];
  for (let i = 1; i < woerter.length - 1; i++) {
    const l = lagen[woerter[i]][0];
    if (i === 1) await wische(d1[0], l.a, l.b, '#gitter');                 // Wischen
    else if (i === 2) await alleTippen(d1[0], l.a, l.b, 14, '#gitter');    // alle Buchstaben nacheinander
    else { await d1[0].s.click(`#gitter button[data-z="${l.a}"]`); await d1[0].s.click(`#gitter button[data-z="${l.b}"]`); }   // erster + letzter
    if (i === 2) pruefe(/Team: 3 von 16/.test(await d1[0].s.textContent('#ganz')), 'Hauptgitter: Wort per Wischen und Wort per Antippen aller Buchstaben gefunden');
    await warte(80);
  }
  await d1[1].s.waitForFunction(() => /Team: 15 von 16/.test(document.getElementById('ganz').textContent), null, { timeout: 6000 });
  await d1[1].s.screenshot({ path: path.join(ERG, 'w6_6_gitter.png') });
  pruefe(!(await d1[0].s.$('.ergebnis')) && !/Skalen-Sprint/.test(await d1[0].s.textContent('main')), 'noch ein Wort offen → kein Ergebnis, Skalen-Sprint noch verborgen');
  const ll = lagen[letztesWort][0];
  await d1[1].s.click(`#gitter button[data-z="${ll.a}"]`);
  await d1[1].s.click(`#gitter button[data-z="${ll.b}"]`);
  await d1[0].s.waitForSelector('.ergebnis', { timeout: 8000 });
  await d1[1].s.waitForSelector('.ergebnis', { timeout: 8000 });
  const ergebnis = await d1[0].s.textContent('main');
  const gesamt = Number((await d1[0].s.textContent('.ziel .platz')).match(/\d+/)[0]);
  pruefe(/Ihr Team hat alle Wörter gefunden/.test(ergebnis) && /Ihre Zeit als Team/.test(ergebnis) && gesamt >= 80 + 15 && gesamt <= 100,
    `B findet das letzte Wort → beide sehen das Ergebnis: 16 × 5 + Zeitbonus = ${gesamt} Punkte`);
  pruefe(!(await d1[0].s.$('#zumsprint')) && !/Skalen-Sprint/.test(ergebnis), 'Wortgitter fertig → Ergebnis, kein Hinweis auf den Skalen-Sprint (der kommt bei AB 2)');
  await d1[0].s.screenshot({ path: path.join(ERG, 'w6_6b_gitter_ergebnis.png') });

  console.log('\n== AB 1: kein Skalen-Sprint, Beamer AB 1');
  await d1[0].s.click('#zurueck');
  await d1[0].s.waitForFunction(() => /Etappenziel erreicht/.test(document.querySelector('main').textContent), null, { timeout: 5000 });
  pruefe(!!(await d1[0].s.$('#b1')) && !(await d1[0].s.$('#b2')) && !/Skalen-Sprint/.test(await d1[0].s.textContent('main')),
    'AB 1 am Etappenziel: nur Bonus Wortgitter, kein Skalen-Sprint');
  await warte(1500);
  await beamer.screenshot({ path: path.join(ERG, 'w6_beamer_2.png') });
  const zielZeile = await beamer.textContent('#ziel li');
  const kurz = (n) => Array.from(n.replace(/\s+\S\.?$/, '').split(/\s+/)[0]).slice(0, 4).join('');
  pruefe(zielZeile.includes(kurz(d1[0].name) + ' & ' + kurz(d1[1].name)) && !zielZeile.includes(d1[0].name) && /\d\d:\d\d Uhr/.test(zielZeile) && /\+85 Punkte/.test(zielZeile),
    'Beamer: Etappenziel zeigt beide im Team (4 Buchstaben des Vornamens: „' + kurz(d1[0].name) + ' & ' + kurz(d1[1].name) + '“), Ankunft als Uhrzeit und „+85 Punkte“', zielZeile);
  await beamer.waitForFunction(() => document.querySelectorAll('#gesamt tr').length === 3, null, { timeout: 8000 });
  const gesamtZeile = await beamer.$$eval('#gesamt tr:nth-child(2) td', (t) => t.map((x, i) => (i === 1 ? x.textContent : (x.firstChild ? x.firstChild.textContent : '')).trim()));
  const kopfAb1 = await beamer.textContent('#gesamt tr:first-child');
  pruefe(/Gesamtwertung \(mit Bonus: Wortgitter\)/.test(await beamer.textContent('#gesamt-titel')) && gesamtZeile.length === 5 && !/⚡|🔵/.test(kopfAb1) &&
    gesamtZeile[1].includes(As[0].name) && gesamtZeile[2] === '85' && Number(gesamtZeile[4]) === 85 + Number(gesamtZeile[3]),
    'Beamer AB 1: „Gesamtwertung (mit Bonus: Wortgitter)“ – Etappenziel + Wortgitter, alle Teams', gesamtZeile);

  console.log('\n== AB 2 am selben Tag: dasselbe Team');
  await d1[0].s.goto(BASIS + 'duett.html?ab=2');
  await d1[0].s.waitForFunction(() => /Warten auf/.test(document.querySelector('main').textContent), null, { timeout: 6000 });
  const wartenAb2 = await d1[0].s.textContent('main');
  pruefe(wartenAb2.includes(d1[1].name) && /QR-Code auf AB 2/.test(wartenAb2) && /selben Team wie bei AB 1/.test(wartenAb2), 'A öffnet AB 2: gleiches Team, wartet auf B (muss AB 2 auch scannen)');
  await d1[0].s.screenshot({ path: path.join(ERG, 'w6_8_ab2_warten.png') });
  await d1[1].s.goto(BASIS + 'duett.html?ab=2');
  await d1[0].s.waitForFunction(() => document.querySelector('h2') && document.querySelector('h2').textContent.includes('AB 2: Venn-Diagramm'), null, { timeout: 6000 });
  await d1[1].s.waitForFunction(() => document.querySelector('h2') && document.querySelector('h2').textContent.includes('AB 2: Venn-Diagramm'), null, { timeout: 6000 });
  pruefe(/Regeln zur Pflege mit Gips/.test(await d1[0].s.textContent('main')), 'beide bei AB 2 → Venn-Diagramm, mit Tipp „Regeln für alle mit Gips“');

  console.log('\n== AB 2: Venn-Diagramm am Handy');
  const loesung = await d1[0].s.evaluate(() => W6.venn.aussagen.map((a) => a.wo));
  async function venn(h, falsche) {
    for (let i = 0; i < loesung.length; i++) {
      let k = loesung[i];
      if (i < falsche) k = k === 'm' ? 'k' : 'm';
      await h.s.click(`.vchip[data-nr="${i + 1}"]`);
      await h.s.click(`.vfeld.v-${k}`);
    }
  }
  pruefe(await d1[0].s.isDisabled('#vpruefen'), 'Prüfen gesperrt, solange Nummern ohne Feld sind');
  await venn(d1[0], 2);
  await d1[0].s.click('#vpruefen');
  await d1[0].s.waitForSelector('.rueck.schlecht', { timeout: 5000 });
  const vText = await d1[0].s.textContent('#vrueck');
  pruefe(/2 Nummern/.test(vText) && await d1[0].s.isDisabled('#vpruefen'), 'zwei Fehler → „2 Nummern stehen noch im falschen Feld“, kurze Pause', vText);
  pruefe(!(await d1[0].s.$('.vfeld .falsch')), 'das Handy verrät nicht, welche Nummern falsch sind');
  await d1[0].s.screenshot({ path: path.join(ERG, 'w6_4b_venn.png') });
  for (let i = 0; i < 2; i++) { await d1[0].s.click(`.vchip[data-nr="${i + 1}"]`); await d1[0].s.click(`.vfeld.v-${loesung[i]}`); }
  await d1[0].s.waitForSelector('#vpruefen:not([disabled])', { timeout: 8000 });
  await d1[0].s.click('#vpruefen');
  await d1[0].s.waitForSelector('.rueck.gut', { timeout: 5000 });
  pruefe(/Warten auf/.test(await d1[0].s.textContent('#vrueck')), 'A fehlerfrei → wartet auf B');
  await venn(d1[1], 0);
  await d1[1].s.click('#vpruefen');
  await d1[0].s.waitForFunction(() => /Etappenziel AB 2 erreicht/.test(document.querySelector('main').textContent), null, { timeout: 6000 });
  const vennPunkte = await d1[0].s.textContent('.platz');
  const ab2Ziel = await d1[0].s.textContent('main');
  pruefe(vennPunkte.includes('+95') && !!(await d1[0].s.$('#b2')) && !(await d1[0].s.$('#b1')) && /Platz 1 von 1<\/b>|Platz 1 von 1/.test(ab2Ziel) && /Gesamtwertung AB 2 · 95 Punkte/.test(ab2Ziel),
    'Venn richtig → Etappenziel AB 2: 1 Fehlversuch → ' + vennPunkte + ', eigene Gesamtwertung AB 2 (beginnt bei 0), Bonus Skalen-Sprint (kein Wortgitter)');
  await d1[0].s.screenshot({ path: path.join(ERG, 'w6_9_ab2_ziel.png') });

  console.log('\n== AB 2: Bonus Skalen-Sprint');
  const s = d1[1].s;
  await s.reload();
  await s.waitForSelector('#zurueck, #b2', { timeout: 5000 });
  if (await s.$('#zurueck')) await s.click('#zurueck');
  await s.waitForSelector('#b2');
  await s.click('#b2'); await s.click('#los');
  const karten = await s.evaluate(() => W6.sprint.karten.map((k) => [k.person, k.richtig]));
  for (let i = 0; i < 8; i++) {
    await s.waitForSelector('.person');
    const person = await s.textContent('.person');
    const k = karten.find((x) => person.includes(x[0].split(',')[0]));
    await s.click(`.skalen button[data-s="${k[1]}"]`);
    await warte(1500);
  }
  await s.waitForSelector('.stufen');
  await s.screenshot({ path: path.join(ERG, 'w6_7_kuss.png') });
  for (let f = 0; f < 2; f++) {
    const werte = await s.evaluate((f) => W6.sprint.kuss.faelle[f].werte, f);
    for (let m = 0; m < 5; m++) await s.click(`.stufen button[data-m="${m}"][data-p="${werte[m]}"]`);
    const summe = werte.reduce((a, b) => a + b, 0);
    await s.click(`[data-e="${summe >= 4 ? 'ja' : 'nein'}"]`);
    await s.click('#pruefen');
    await s.click('#weiter');
  }
  await s.waitForSelector('.platz');
  const pkt = Number((await s.textContent('.platz')).replace(/\D/g, ''));
  pruefe(pkt >= 8 * 100 + 2 * 150, 'Sprint fehlerfrei: ' + pkt + ' Punkte');

  console.log('\n== AB 2 mit neuen Handys: Team per Code-Tausch');
  const neu = [];
  for (const [vor, nach] of [['Elif', 'Sahin'], ['Fatima', 'Rahimi']]) {
    const c = await browser.newContext(MOBIL);
    const s2 = await c.newPage();
    s2.on('pageerror', (e) => konsole.push(vor + ': ' + e.message));
    await s2.goto(BASIS + 'duett.html?ab=2');
    pruefe(/AB 2/.test(await s2.textContent('main')), vor + ': Anmeldung nennt AB 2');
    await s2.fill('#vor', vor); await s2.fill('#nach', nach); await s2.check('input[value=k2]'); await s2.click('#los');
    await s2.waitForSelector('#code2', { timeout: 6000 });
    neu.push({ s: s2, vor, code: (await s2.textContent('.codebox b')).trim() });
  }
  pruefe(neu.every((x) => /^\d{3}$/.test(x.code)) && neu[0].code !== neu[1].code && /oben auf AB 1/.test(await neu[0].s.textContent('main')), 'beide sehen „Team finden“ mit eigenem Code und Hinweis „oben auf AB 1“');
  await neu[0].s.fill('#code2', neu[1].code); await neu[0].s.click('#code2Ok');
  await neu[1].s.waitForFunction(() => /hat Ihren Code eingetippt/.test(document.querySelector('main').textContent), null, { timeout: 5000 });
  pruefe(true, 'B sieht: „Elif S. hat Ihren Code eingetippt“');
  await neu[1].s.screenshot({ path: path.join(ERG, 'w6_10_ab2_code.png') });
  await neu[1].s.fill('#code2', neu[0].code); await neu[1].s.click('#code2Ok');
  for (const x of neu) await x.s.waitForFunction(() => document.querySelector('h2') && document.querySelector('h2').textContent.includes('AB 2: Venn-Diagramm'), null, { timeout: 6000 });
  pruefe((await neu[0].s.textContent('.duettkopf')).includes('Fatima R.'), 'Code gegenseitig → Team, direkt beim Venn-Diagramm');

  await warte(1500);
  const beamer2 = await beamerCtx.newPage();
  await beamer2.goto(BASIS + 'beamer.html?klasse=k2&ab=2');
  await beamer2.waitForFunction(() => document.querySelectorAll('#gesamt tr').length >= 3, null, { timeout: 10000 });
  const z2 = await beamer2.$$eval('#gesamt tr:nth-child(2) td', (t) => t.map((x, i) => (i === 1 ? x.textContent : (x.firstChild ? x.firstChild.textContent : '')).trim()));
  const kopf2 = await beamer2.textContent('#gesamt tr:first-child');
  pruefe(/Gesamtwertung AB 2 \(mit Bonus: Skalen-Sprint\)/.test(await beamer2.textContent('#gesamt-titel')) && /🔵/.test(kopf2) && /⚡/.test(kopf2) && !/🏁|🔤/.test(kopf2) &&
    z2[2] === '95' && Number(z2[3]) > 0 && Number(z2[4]) === 95 + Number(z2[3]),
    'Beamer AB 2: eigene Gesamtwertung (Venn + Skalen-Sprint), beginnt bei 0', z2);
  const ziel2 = await beamer2.textContent('#ziel li');
  pruefe(ziel2.includes(kurz(d1[0].name)) && /\+95 Punkte/.test(ziel2) && /\d\d:\d\d Uhr/.test(ziel2) && /Venn-Diagramm/.test(await beamer2.textContent('#ziel-info')), 'Beamer AB 2: Etappenziel = Venn-Diagramm richtig (Einlauf mit Uhrzeit und +95 Punkte)', ziel2);
  pruefe(/Venn-Diagramm/.test(await beamer2.textContent('#unterwegs')) && (await beamer2.textContent('#unterwegs')).includes('Elif S.') && !/Allein am Blatt/.test(await beamer2.textContent('#unterwegs')),
    'Beamer AB 2: neues AB-2-Team unterwegs (nur AB-2-Gruppen)');
  await beamer2.screenshot({ path: path.join(ERG, 'w6_beamer_3.png') });
  pruefe(!/🔵|⚡/.test(await beamer.textContent('#gesamt tr:first-child')), 'Beamer AB 1 bleibt bei Etappenziel + Wortgitter');

  console.log('\n== Beamer: alte Einträge entfernen (Rückfrage, ohne PIN)');
  const altCtx = await browser.newContext(MOBIL);
  const alt = await altCtx.newPage();
  await alt.goto(BASIS + 'duett.html');
  await alt.fill('#vor', 'Handy'); await alt.fill('#nach', 'Test'); await alt.check('input[value=k2]'); await alt.click('#los');
  await alt.waitForSelector('.fallkarte');
  await beamer.waitForFunction(() => /Handy T\./.test(document.getElementById('unterwegs').textContent), null, { timeout: 8000 });
  pruefe(!(await beamer.isVisible('#unterwegs .x')), 'ohne Bearbeiten-Modus keine ✕-Knöpfe');
  await beamer.click('#bearbeiten-knopf');
  await beamer.waitForFunction(() => document.body.classList.contains('bearbeiten'), null, { timeout: 5000 });
  pruefe(await beamer.isVisible('#unterwegs .x') && !(await beamer.$('#pin')), '„Einträge entfernen“ → gleich ✕ bei jedem Eintrag (ohne PIN)');
  const xHandy = '#unterwegs .name:has-text("Handy T.") .x';
  await beamer.click(xHandy);
  await beamer.waitForSelector('#dialog-hg.offen');
  const frage = await beamer.textContent('#dialog');
  pruefe(/Wollen Sie wirklich diesen Nutzer entfernen\?/.test(frage) && /Handy T\./.test(frage), 'Rückfrage: „Wollen Sie wirklich diesen Nutzer entfernen?“', frage);
  await beamer.click('#d-ab');
  await warte(1500);
  pruefe(/Handy T\./.test(await beamer.textContent('#unterwegs')), 'Abbrechen → Eintrag bleibt');
  await beamer.click(xHandy);
  await beamer.waitForSelector('#dialog-hg.offen');
  await beamer.click('#d-ok');
  await beamer.waitForFunction(() => !/Handy T\./.test(document.getElementById('unterwegs').textContent), null, { timeout: 5000 });
  pruefe(true, '„Ja, entfernen“ → Nutzer ist weg');
  await beamer.screenshot({ path: path.join(ERG, 'w6_beamer_4_entfernen.png') });
  await alt.waitForFunction(() => /Aus der Team-Rallye entfernt/.test(document.querySelector('main').textContent), null, { timeout: 10000 });
  await beamer.click('#bearbeiten-fertig');
  pruefe(!(await beamer.evaluate(() => document.body.classList.contains('bearbeiten'))), '„Fertig“ beendet den Bearbeiten-Modus');
  await warte(3000);
  pruefe(!/Handy T\./.test(await beamer.textContent('#unterwegs')), 'offenes Handy meldet sich nicht still wieder an, sondern fragt');
  await alt.click('#wieder');
  await alt.waitForSelector('.fallkarte', { timeout: 6000 });
  await beamer.waitForFunction(() => /Handy T\./.test(document.getElementById('unterwegs').textContent), null, { timeout: 8000 });
  pruefe(true, '„Wieder anmelden“ → Person ist wieder dabei');
  await altCtx.close();

  console.log('\n== Siegerehrung (Bearbeitung schließen, Treppchen, wieder öffnen)');
  {
    // Für das Treppchen: Team 2 bekommt Punkte, dazu ein drittes Team mit Punkten (direkt im Test-Speicher)
    const zr = raeume.get('k2-' + L.tagBerlin(Date.now()));
    const jetzt = Date.now();
    const p2 = Object.values(zr.personen).find((p) => p.name === As[1].name);
    const t2 = zr.duette[p2.duett];
    t2.punkte = { ...(t2.punkte || {}), ziel: 70 }; t2.zielAt = jetzt;
    L.ausfuehren(zr, { geraeteId: 'e2e000000000000001', aktion: 'anmelden', name: 'Goran P.', fall: 'A' }, jetzt);
    L.ausfuehren(zr, { geraeteId: 'e2e000000000000002', aktion: 'anmelden', name: 'Hanna W.', fall: 'B' }, jetzt);
    L.ausfuehren(zr, { geraeteId: 'e2e000000000000001', aktion: 'fertig' }, jetzt);
    L.ausfuehren(zr, { geraeteId: 'e2e000000000000002', aktion: 'fertig' }, jetzt);
    const t3 = zr.duette[zr.personen['e2e000000000000001'].duett];
    pruefe(!!t3, 'drittes Team für das Treppchen gebildet');
    t3.punkte = { ...(t3.punkte || {}), ziel: 60 }; t3.zielAt = jetzt + 1;
  }
  await beamer.bringToFront();   // Hintergrund-Tabs bremsen Übergänge (Screenshot)
  await warte(1500);
  await beamer.click('#sieger-knopf');
  await beamer.waitForSelector('#dialog-hg.offen');
  const sFrage = await beamer.textContent('#dialog');
  pruefe(/Siegerehrung starten\?/.test(sFrage) && /keine Punkte mehr/.test(sFrage) && /wieder öffnen/.test(sFrage) && !(await beamer.$('#dialog input')),
    'Knopf „🏆 Siegerehrung“ → Rückfrage (ohne PIN), Hinweis: keine Punkte mehr, wieder öffnen möglich', sFrage);
  await beamer.click('#d-ab');
  await warte(1500);
  pruefe(!(await beamer.evaluate(() => document.body.classList.contains('beendet'))) && !(await beamer.isVisible('#sieger')), 'Abbrechen → Rallye läuft weiter');
  await beamer.click('#sieger-knopf');
  await beamer.waitForSelector('#dialog-hg.offen');
  await beamer.click('#d-ok');
  await beamer.waitForSelector('#sieger.offen', { timeout: 5000 });
  pruefe((await beamer.textContent('#s-weiter')).trim() === 'Platz 3 zeigen' && !(await beamer.$('.t-spalte.zu-sehen')),
    'Treppchen erscheint verdeckt – Knopf „Platz 3 zeigen“');
  const stand = await (await fetch(BASIS.replace('/w6/', '') + '/api/duett/beamer?klasse=k2')).json();
  pruefe(stand.schluss.ab1 > 0 && !stand.schluss.ab2, 'Server: Bearbeitung AB 1 geschlossen, AB 2 offen');
  await As[1].s.waitForFunction(() => /Die Zeit ist um/.test(document.querySelector('main').textContent), null, { timeout: 12000 });
  pruefe(/Schauen Sie zum Beamer/.test(await As[1].s.textContent('main')), 'Handy (AB 1): „Die Zeit ist um! … Schauen Sie zum Beamer: Gleich ist die Siegerehrung.“');
  await As[1].s.screenshot({ path: path.join(ERG, 'w6_11_beendet.png') });
  pruefe(!/Die Zeit ist um/.test(await d1[0].s.textContent('main')), 'Handy bei AB 2 arbeitet weiter (nur AB 1 geschlossen)');
  await beamer.click('#s-weiter');
  pruefe(await beamer.evaluate(() => document.getElementById('platz3').classList.contains('zu-sehen') && !document.getElementById('platz1').classList.contains('zu-sehen')) &&
    (await beamer.textContent('#s-weiter')).trim() === 'Platz 2 zeigen' && /Team /.test(await beamer.textContent('#platz3')) && /60 Punkte/.test(await beamer.textContent('#platz3')),
    'Platz 3 aufgedeckt (Team, Namen, 60 Punkte) → „Platz 2 zeigen“');
  await beamer.click('#s-weiter');
  pruefe(/70 Punkte/.test(await beamer.textContent('#platz2')) && (await beamer.textContent('#s-weiter')).trim() === '🥁 Platz 1 zeigen', 'Platz 2 (70 Punkte) → „🥁 Platz 1 zeigen“');
  await beamer.keyboard.press('Space');
  await warte(1500);
  const p1 = await beamer.textContent('#platz1');
  pruefe(p1.includes(d1[0].name) && p1.includes(d1[1].name) && /🥇/.test(p1) && (await beamer.$$('#konfetti i')).length > 50 && await beamer.isHidden('#s-weiter'),
    'Leertaste → Platz 1 mit 🥇, beiden Namen und Konfetti', p1);
  await beamer.screenshot({ path: path.join(ERG, 'w6_beamer_5_siegerehrung.png') });
  await beamer.click('#s-zurueck');
  await warte(1500);
  pruefe(!(await beamer.isVisible('#sieger')) && await beamer.isVisible('#schluss-badge') && (await beamer.textContent('#sieger-knopf')).includes('Siegerehrung zeigen'),
    'zurück zur Übersicht: „🏁 beendet“ im Kopf, Knopf heißt jetzt „Siegerehrung zeigen“');
  await beamer.click('#sieger-knopf');
  pruefe(await beamer.isVisible('#sieger') && !(await beamer.evaluate(() => document.getElementById('dialog-hg').classList.contains('offen'))), 'Siegerehrung noch einmal zeigen – ohne Rückfrage');
  await beamer.click('#s-oeffnen');
  await beamer.waitForSelector('#dialog-hg.offen');
  pruefe(/wieder öffnen\?/.test(await beamer.textContent('#dialog')), 'Bearbeitung wieder öffnen → Rückfrage');
  await beamer.click('#d-ok');
  await beamer.waitForFunction(() => !document.body.classList.contains('beendet') && !document.getElementById('sieger').classList.contains('offen'), null, { timeout: 5000 });
  await As[1].s.waitForFunction(() => !/Die Zeit ist um/.test(document.querySelector('main').textContent), null, { timeout: 12000 });
  pruefe(true, 'wieder geöffnet → Beamer zeigt die Übersicht, Handy arbeitet weiter');

  // AB 2: eigene Siegerehrung
  await beamer2.bringToFront();
  await beamer2.click('#sieger-knopf');
  await beamer2.waitForSelector('#dialog-hg.offen');
  pruefe(/AB 2/.test(await beamer2.textContent('#dialog')), 'Beamer AB 2: Rückfrage nennt AB 2');
  await beamer2.click('#d-ok');
  await beamer2.waitForSelector('#sieger.offen', { timeout: 5000 });
  pruefe(/Siegerehrung AB 2/.test(await beamer2.textContent('#s-titel')) && (await beamer2.textContent('#s-weiter')).trim() === '🥁 Platz 1 zeigen' && (await beamer2.$$('.t-spalte[id]')).length === 1,
    'AB 2: eigenes Treppchen – nur Teams mit Punkten (hier 1) → gleich „Platz 1 zeigen“');
  await d1[0].s.waitForFunction(() => /Die Zeit ist um/.test(document.querySelector('main').textContent), null, { timeout: 12000 });
  pruefe(!/Die Zeit ist um/.test(await As[1].s.textContent('main')), 'AB 2 geschlossen: Handy bei AB 2 zeigt „Die Zeit ist um“, AB 1 läuft weiter');
  await beamer2.click('#s-weiter');
  await warte(1200);
  await beamer2.screenshot({ path: path.join(ERG, 'w6_beamer_6_siegerehrung_ab2.png') });
  await beamer2.click('#s-oeffnen'); await beamer2.waitForSelector('#dialog-hg.offen'); await beamer2.click('#d-ok');
  await beamer2.waitForFunction(() => !document.body.classList.contains('beendet'), null, { timeout: 5000 });

  console.log('\n== Ohne Netz');
  const ctx = await browser.newContext(MOBIL);
  const o = await ctx.newPage();
  o.on('pageerror', (e) => konsole.push('ohne Netz: ' + e.message));
  await o.route('**/api/duett**', (r) => r.abort());
  await o.goto(BASIS + 'duett.html');
  await o.fill('#vor', 'Mia'); await o.fill('#nach', 'Test'); await o.check('input[value=k1]'); await o.click('#los');
  await o.waitForSelector('.fallkarte', { timeout: 10000 });
  pruefe((await o.textContent('.fallkarte .buchstabe')).trim() === 'B' && !(await o.isHidden('#netz')), 'ohne Netz: Fall nach Vorname (Mia → M → Fall B) und Hinweis sichtbar', await o.textContent('.fallkarte .buchstabe'));
  await o.click('#fertig');
  for (let i = 0; i < 3; i++) { await o.click('.antwort[data-i="0"]'); await o.click('#weiter'); }
  await o.waitForSelector('#gefunden');
  await o.click('#gefunden');
  await o.waitForSelector('.haken, h2');
  pruefe((await o.textContent('h2')).includes('Erklären Sie sich gegenseitig'), 'ohne Netz: Team selbst gesucht → Etappe 1 Erklären');
  await o.click('#weiter');
  await o.waitForFunction(() => document.querySelector('h2') && document.querySelector('h2').textContent.includes('A1 und B1'), null, { timeout: 5000 });
  const ol = await o.evaluate(() => ({ b: W6.a1.map((r) => r.dms), a: W6.a1.concat(W6.b1.kern, W6.b1.weber).map((r) => (r.alarm ? 'a' : 'n')) }));
  for (let i = 0; i < ol.b.length; i++) await o.click(`.abtn[data-b="${i}"][data-w="${ol.b[i]}"]`);
  for (let k = 0; k < ol.a.length; k++) await o.click(`.abtn[data-a="${k}"][data-w="${ol.a[k]}"]`);
  await o.click('#apruefen');
  await o.waitForFunction(() => document.querySelector('h2') && document.querySelector('h2').textContent.includes('Handeln-Check'), null, { timeout: 5000 });
  for (let i = 0; i < 5; i++) { await o.waitForSelector('.antwort:not([disabled])'); await o.click('.antwort[data-i="0"]'); await warte(1100); }
  await o.waitForFunction(() => /Etappenziel erreicht/.test(document.querySelector('main').textContent), null, { timeout: 5000 });
  pruefe((await o.textContent('.platz')).includes('+100'), 'ohne Netz: A1/B1 und Handeln-Check fehlerfrei → Etappenziel +100');
  await o.goto(BASIS + 'duett.html?ab=2');
  await o.waitForSelector('#gefunden', { timeout: 10000 });
  await o.click('#gefunden');
  await o.waitForFunction(() => document.querySelector('h2') && document.querySelector('h2').textContent.includes('AB 2: Venn-Diagramm'), null, { timeout: 5000 });
  pruefe(true, 'ohne Netz, AB 2: Team selbst gesucht → Venn-Diagramm');

  pruefe(konsole.length === 0, 'keine JavaScript-Fehler', konsole);
} catch (e) {
  fehler++; console.log('  ✗ Abbruch: ' + e.message.split('\n')[0]);
  for (const h of handys) await h.s.screenshot({ path: path.join(ERG, 'w6_fehler_' + h.vor + '.png') }).catch(() => {});
  if (konsole.length) console.log(konsole);
} finally {
  await browser.close();
  server.close();
}
console.log(`\n${zahl - fehler} von ${zahl} Prüfungen bestanden.`);
process.exit(fehler ? 1 : 0);
