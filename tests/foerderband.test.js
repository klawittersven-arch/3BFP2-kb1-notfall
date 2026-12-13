/* Test des Spiels „Das Befund-Förderband“ (docs/tb2/kb1ab09.html) in Handygröße – Playwright, Chromium, nachgebildeter Server.
 * Aufruf (im Repository-Ordner):  node tests/foerderband.test.js
 * Prüft: ruhige Runde (kein Zeitdruck, falsch → Erklärung + Paket kommt wieder, Stand bleibt beim Neuladen, fertig → Merksatz,
 * Hinweis auf AA2, Turbo-Angebot, gesendeter Stand) und Turbo (eigene Karten ohne Kaya-Befunde, Herzen, zu spät, Pause,
 * Neuladen kürzt die Pause nicht ab, alle richtig → Punkte, Lehrerseiten-Stand bleibt unverändert). */
'use strict';
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const WURZEL = path.join(__dirname, '..', 'docs');
const TYPEN = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const SERVER = 'https://fortschritt.test';

function webserver() {
  return new Promise((ok) => {
    const s = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      const f = path.join(WURZEL, p);
      if (!f.startsWith(WURZEL) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': TYPEN[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    }).listen(0, () => ok(s));
  });
}

(async () => {
  global.window = {};
  eval(fs.readFileSync(path.join(WURZEL, 'tb2', 'inhalte.js'), 'utf8') + ';global.I = INHALTE;');
  const U = I.kb1ab09;
  const s = await webserver();
  const basis = `http://127.0.0.1:${s.address().port}/tb2/`;
  const browser = await chromium.launch();
  let ok = 0, nok = 0;
  const pruefe = (bed, text) => { if (bed) ok++; else { nok++; console.log('  ✗ ' + text); } };
  const posts = [];
  const kopf = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' };
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  await ctx.route('**/einstellungen.js', async (route) => {
    const a = await route.fetch();
    const t = (await a.text()).replace(/serverAdresse: '[^']*'/, `serverAdresse: '${SERVER}/'`).replace(/herzenPauseSekunden: \d+/, 'herzenPauseSekunden: 4');
    await route.fulfill({ response: a, body: t });
  });
  // kürzere Fahrzeit für den „zu spät“-Test (Turbo)
  await ctx.route('**/inhalte.js', async (route) => {
    const a = await route.fetch();
    await route.fulfill({ response: a, body: (await a.text()).replace('startSekunden: 11,', 'startSekunden: 3,') });
  });
  await ctx.route(SERVER + '/**', async (route) => {
    const req = route.request();
    if (req.method() === 'POST') { posts.push(JSON.parse(req.postData())); return route.fulfill({ status: 204, headers: kopf }); }
    return route.fulfill({ status: 200, headers: kopf, body: JSON.stringify({ jetzt: Date.now(), eintraege: [] }) });
  });
  const page = await ctx.newPage();
  const fehler = [];
  page.on('pageerror', (e) => fehler.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });

  await page.goto(basis + 'kb1ab09.html');
  await page.fill('#name-feld', 'Mira');
  await page.check('input[name=klasse][value=k2]');
  await page.click('#name-form button[type=submit]');
  await page.waitForSelector('#fb-los');
  await page.screenshot({ path: path.join(__dirname, 'handy-foerderband-start.png') });

  // ---------- Teil 1: ruhige Runde (8 Befunde aus dem Fall, ohne Zeitdruck) ----------
  await page.click('#fb-los');
  const paketText = async () => {
    await page.waitForSelector('.fb-paket:not(.links):not(.rechts):not(.kaputt)');
    return (await page.locator('.fb-paket').innerText()).trim();
  };
  const ruhigKarte = async () => { const t = await paketText(); return U.karten.find((x) => x.text.replace(/\*/g, '') === t); };
  let k = await ruhigKarte();
  pruefe(!!k, 'ruhige Runde zeigt einen Befund aus der Fallsituation');
  pruefe(await page.locator('.fb-zeit').count() === 0 && await page.locator('.fb-herzen').count() === 0, 'ruhige Runde: kein Zeitbalken, keine Herzen');
  await page.screenshot({ path: path.join(__dirname, 'handy-foerderband-band.png') });
  // kein Zeitdruck: nach 4 s liegt das Paket noch da
  await page.waitForTimeout(4000);
  pruefe(await page.locator('.fb-rueck').count() === 0 && (await paketText()) === k.text.replace(/\*/g, ''), 'ruhige Runde: Paket wartet (kein „zu spät“)');
  // falsches Band → Erklärung, Paket kommt später wieder
  await page.click(`.fb-knopf[data-k="${k.richtig === 'S' ? 'U' : 'S'}"]`);
  await page.waitForSelector('.fb-rueck-nein');
  pruefe((await page.locator('.fb-rueck-nein').innerText()).includes(U.spiel.falsch), 'ruhige Runde falsch: Rückmeldung mit Erklärung');
  await page.screenshot({ path: path.join(__dirname, 'handy-foerderband-falsch.png') });
  const ersteFalsche = k.nummer;
  await page.click('#fb-weiter');
  // drei richtig, dann neu laden → Stand bleibt
  for (let n = 0; n < 3; n++) { k = await ruhigKarte(); await page.click(`.fb-knopf[data-k="${k.richtig}"]`); await page.waitForTimeout(1900); }
  await page.waitForTimeout(300);
  let letzte = posts.filter((p) => p.uebung === 'kb1ab09').pop();
  pruefe(letzte && letzte.geloest === 3 && letzte.gesamt === U.karten.length && letzte.raum === 'k2-kb1w3', 'Zwischenstand gemeldet: ' + JSON.stringify(letzte));
  pruefe(posts.some((p) => (p.falsch || []).some((f) => f === ersteFalsche + '-' + (U.karten.find((x) => x.nummer === ersteFalsche).richtig === 'S' ? 'U' : 'S'))), 'falsche Wahl in der Liste „falsch“');
  await page.reload();
  await page.waitForSelector('#fb-los');
  pruefe((await page.locator('#fb-los').innerText()).includes(U.ruhig.weiterKnopf), 'Neuladen: „Weitermachen“ statt Neubeginn');
  await page.click('#fb-los');
  let rest = 0;
  while (await page.locator('.fb-ende').count() === 0) {
    k = await ruhigKarte();
    await page.click(`.fb-knopf[data-k="${k.richtig}"]`);
    rest++;
    await page.waitForTimeout(1900);
    if (rest > 20) break;
  }
  pruefe(rest === U.karten.length - 3, `nach dem Neuladen nur noch die übrigen ${U.karten.length - 3} Befunde (waren ${rest})`);
  await page.waitForSelector('#fb-turbo');
  const ende = await page.locator('#fb-buehne').innerText();
  pruefe(ende.includes(U.ruhig.fertigTitel) && ende.includes('AA2') && ende.includes('Turbo'), 'ruhige Runde fertig: Merksatz, Hinweis auf AA2, Turbo-Angebot');
  await page.screenshot({ path: path.join(__dirname, 'handy-foerderband-fertig.png'), fullPage: true });
  await page.waitForTimeout(400);
  letzte = posts.filter((p) => p.uebung === 'kb1ab09').pop();
  pruefe(letzte && letzte.geloest === U.karten.length && letzte.erster === U.karten.length - 1 && letzte.neu === 0, 'fertig gemeldet: ' + JSON.stringify(letzte));
  const anzahlPosts = posts.length;

  // ---------- Teil 2: Turbo (freiwillig, eigene Karten, Herzen, Zeitdruck) ----------
  const TK = U.turbo.karten;
  pruefe(TK.every((t) => !/Körper|abgeknickt|Oberarm/.test(t.text)), 'Turbo-Karten ohne Befunde aus der Abschlussaufgabe (Herr Kaya)');
  await page.click('#fb-turbo');
  const turboKarte = async () => { const t = await paketText(); return TK.find((x) => x.text.replace(/\*/g, '') === t); };
  k = await turboKarte();
  pruefe(!!k && await page.locator('.fb-herzen').count() === 1, 'Turbo: eigene Karten und Herzen');
  await page.screenshot({ path: path.join(__dirname, 'handy-foerderband-turbo.png') });
  await page.click(`.fb-knopf[data-k="${k.richtig === 'S' ? 'U' : 'S'}"]`);
  await page.waitForSelector('.fb-rueck-nein');
  pruefe(await page.locator('.fb-herz-weg').count() === 1, 'Turbo falsch: ein Herz weg');
  await page.click('#fb-weiter');
  // zu spät (Fahrzeit im Test 3 s)
  k = await turboKarte();
  await page.waitForSelector('.fb-rueck-nein', { timeout: 6000 });
  pruefe((await page.locator('.fb-rueck-nein').innerText()).includes(U.spiel.zuSpaet), 'Turbo zu spät: Paket fällt vom Band');
  await page.click('#fb-weiter');
  k = await turboKarte();
  await page.click(`.fb-knopf[data-k="${k.richtig === 'S' ? 'U' : 'S'}"]`);
  await page.click('#fb-weiter');
  await page.waitForSelector('.fb-ende');
  pruefe(/Keine Herzen mehr/.test(await page.locator('.fb-ende').innerText()) && await page.locator('#fb-turbo').isDisabled(), 'Turbo 3. Fehler: Pause mit gesperrtem Knopf');
  await page.reload();
  await page.waitForSelector('#fb-turbo');
  pruefe(await page.locator('#fb-turbo').isDisabled(), 'Neuladen kürzt die Turbo-Pause nicht ab (ruhige Runde bleibt geschafft)');
  await page.waitForFunction(() => !document.querySelector('#fb-turbo').disabled, null, { timeout: 8000 });
  await page.click('#fb-turbo');
  for (let i = 0; i < TK.length; i++) {
    k = await turboKarte();
    await page.click(`.fb-knopf[data-k="${k.richtig}"]`);
    await page.waitForTimeout(700);
  }
  await page.waitForSelector('#fb-nochmal');
  pruefe((await page.locator('#fb-buehne').innerText()).includes(U.spiel.fertigTitel), 'Turbo alle richtig: fertig mit Punkten');
  await page.waitForTimeout(400);
  pruefe(posts.slice(anzahlPosts).filter((p) => p.uebung === 'kb1ab09' && p.geloest !== U.karten.length).length === 0, 'Turbo ändert den Stand auf der Lehrerseite nicht');
  await page.click('#fb-zurueck');
  await page.waitForSelector('#fb-turbo');
  const breit = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  pruefe(breit, 'kein waagerechtes Scrollen bei 360 px');
  pruefe(fehler.length === 0, 'keine Konsolenfehler: ' + fehler.join(' | '));
  await browser.close(); s.close();
  console.log(`${ok} Prüfungen bestanden, ${nok} fehlgeschlagen`);
  process.exit(nok ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
