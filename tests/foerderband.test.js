/* Test des Spiels „Das Befund-Förderband“ (docs/tb2/kb1ab09.html) in Handygröße – Playwright, Chromium, nachgebildeter Server.
 * Aufruf (im Repository-Ordner):  node tests/foerderband.test.js
 * Prüft: Start, falsches Band → Herz weg + Erklärung + Paket kommt wieder, zu spät → Herz weg, 3. Fehler → Pause mit Countdown,
 * Neuladen kürzt die Pause nicht ab, danach neue Runde, alle richtig → fertig, gesendeter Stand (falsch-Liste, neu). */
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
  // kürzere Fahrzeit für den „zu spät“-Test
  await ctx.route('**/inhalte.js', async (route) => {
    const a = await route.fetch();
    await route.fulfill({ response: a, body: (await a.text()).replace(/startSekunden: [\d.]+,/, 'startSekunden: 3,') });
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
  await page.click('#fb-los');

  const karte = async () => {
    await page.waitForSelector('.fb-paket:not(.links):not(.rechts):not(.kaputt)');
    const t = (await page.locator('.fb-paket').innerText()).trim();
    return U.karten.find((x) => x.text.replace(/\*/g, '') === t);
  };
  // 1. falsches Band
  let k = await karte();
  await page.screenshot({ path: path.join(__dirname, 'handy-foerderband-band.png') });
  await page.click(`.fb-knopf[data-k="${k.richtig === 'S' ? 'U' : 'S'}"]`);
  await page.waitForSelector('.fb-rueck-nein');
  pruefe(await page.locator('.fb-herz-weg').count() === 1, 'falsches Band: ein Herz weg');
  pruefe((await page.locator('.fb-rueck-nein').innerText()).includes(U.spiel.falsch), 'falsches Band: Rückmeldung mit Erklärung');
  await page.screenshot({ path: path.join(__dirname, 'handy-foerderband-falsch.png') });
  const ersteFalsche = k.nummer;
  await page.click('#fb-weiter');
  // 2. zu spät (Fahrzeit im Test 3 s)
  k = await karte();
  await page.waitForSelector('.fb-rueck-nein', { timeout: 6000 });
  pruefe((await page.locator('.fb-rueck-nein').innerText()).includes(U.spiel.zuSpaet), 'zu spät: Paket fällt vom Band');
  pruefe(await page.locator('.fb-herz-weg').count() === 2, 'zu spät: zweites Herz weg');
  await page.click('#fb-weiter');
  // 3. Fehler → keine Herzen mehr, Pause
  k = await karte();
  await page.click(`.fb-knopf[data-k="${k.richtig === 'S' ? 'U' : 'S'}"]`);
  await page.click('#fb-weiter');
  await page.waitForSelector('.fb-ende');
  pruefe(/Keine Herzen mehr/.test(await page.locator('.fb-ende').innerText()) && await page.locator('#fb-los').isDisabled(), '3. Fehler: Pause mit gesperrtem Knopf');
  await page.waitForTimeout(400);
  let letzte = posts.filter((p) => p.uebung === 'kb1ab09').pop();
  pruefe(letzte && letzte.neu === 1 && letzte.raum === 'k2-kb1w3', 'Neustart an die Lehrerseite gemeldet: ' + JSON.stringify(letzte));
  pruefe(posts.some((p) => (p.falsch || []).some((f) => f.startsWith(ersteFalsche + '-'))), 'falsche Wahl in der Liste „falsch“');
  await page.reload();
  await page.waitForSelector('#fb-los');
  pruefe(await page.locator('#fb-los').isDisabled(), 'Neuladen kürzt die Pause nicht ab');
  await page.waitForFunction(() => !document.querySelector('#fb-los').disabled, null, { timeout: 8000 });
  // neue Runde, alles richtig
  await page.click('#fb-los');
  for (let i = 0; i < U.karten.length; i++) {
    k = await karte();
    await page.click(`.fb-knopf[data-k="${k.richtig}"]`);
    await page.waitForTimeout(700);
  }
  await page.waitForSelector('.fb-ende');
  pruefe((await page.locator('#fb-buehne').innerText()).includes(U.spiel.fertigTitel), 'alle richtig: fertig + Merksatz');
  await page.screenshot({ path: path.join(__dirname, 'handy-foerderband-fertig.png'), fullPage: true });
  await page.waitForTimeout(400);
  letzte = posts.filter((p) => p.uebung === 'kb1ab09').pop();
  pruefe(letzte && letzte.geloest === U.karten.length && letzte.erster === U.karten.length && letzte.gesamt === U.karten.length, 'fertig gemeldet: ' + JSON.stringify(letzte));
  const breit = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  pruefe(breit, 'kein waagerechtes Scrollen bei 360 px');
  pruefe(fehler.length === 0, 'keine Konsolenfehler: ' + fehler.join(' | '));
  await browser.close(); s.close();
  console.log(`${ok} Prüfungen bestanden, ${nok} fehlgeschlagen`);
  process.exit(nok ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
