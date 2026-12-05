/* Handy der Beamer-Stunde: Rückfrage bei gleichem Namen (Server nachgebildet, ohne wrangler).
 * Start (im Ordner tests/): node namen_handy.test.js */
'use strict';
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const DOCS = path.join(__dirname, '..', 'docs');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
(async () => {
  const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(DOCS, p); if (!f.startsWith(DOCS) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const basis = `http://127.0.0.1:${s.address().port}/`;
  let ok = 0, nok = 0;
  const pruefe = (b, t) => { if (b) ok++; else { nok++; console.log('  ✗ ' + t); } };
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 360, height: 740 } });
  const anfragen = [];
  await c.route('**/config.js', async (route) => {
    const a = await route.fetch();
    route.fulfill({ response: a, body: (await a.text()).replace(/FORTSCHRITT_URL:\s*'[^']*'/, "FORTSCHRITT_URL: 'https://stunde.test'") });
  });
  await c.route('https://stunde.test/**', (route) => {
    const req = route.request(), url = new URL(req.url());
    const kopf = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' };
    if (url.pathname === '/api/anmelden') {
      const d = JSON.parse(req.postData()); anfragen.push(d);
      if (!d.bestaetigt && /^lena$/i.test(d.name)) return route.fulfill({ status: 409, headers: kopf, body: JSON.stringify({ ok: false, grund: 'name', vorhanden: 'Lena' }) });
      const gid = d.bestaetigt ? 'vorhanden12345' : d.geraeteId;
      return route.fulfill({ status: 200, headers: kopf, body: JSON.stringify({ ok: true, typ: 'stand', jetzt: Date.now(), folie: 0, schritt: 0, version: 1, ich: { name: d.bestaetigt ? 'Lena' : d.name }, geraeteId: d.bestaetigt ? gid : undefined }) });
    }
    return route.fulfill({ status: 200, headers: kopf, body: JSON.stringify({ ok: true, typ: 'stand', jetzt: Date.now(), folie: 0, schritt: 0, version: 1 }) });
  });
  const p = await c.newPage();
  for (const seite of ['w2.html', 'w1.html']) {
  await p.goto(basis + seite + '?raum=1234');
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await p.waitForSelector('#anmelde-name');
  await p.fill('#anmelde-name', 'lena');
  await p.click('.anmelde-los');
  await p.waitForSelector('.anmelde-konflikt');
  pruefe((await p.locator('.anmelde-konflikt').innerText()).includes('„Lena“ gibt es hier schon'), 'gleicher Name → „Sind Sie das?“');
  await p.locator('.anmelde-konflikt button', { hasText: 'Nein' }).click();
  pruefe((await p.inputValue('#anmelde-name')) === 'lena ' && (await p.locator('.app-fehler').innerText()).includes('ersten Buchstaben'), '„Nein“ → Hinweis auf den Nachnamen-Buchstaben');
  await p.fill('#anmelde-name', 'lena');
  await p.click('.anmelde-los');
  await p.waitForSelector('.anmelde-konflikt');
  await p.locator('.anmelde-konflikt button', { hasText: 'Ja' }).click();
  await p.waitForTimeout(400);
  const letzte = anfragen[anfragen.length - 1];
  pruefe(letzte.bestaetigt === true, '„Ja“ schickt bestaetigt');
  const gespeichert = await p.evaluate(() => Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)]).filter(([k]) => /geraet|anmeldung/.test(k)));
  pruefe(JSON.stringify(gespeichert).includes('vorhanden12345'), seite + ': Handy übernimmt die Kennung des vorhandenen Eintrags: ' + JSON.stringify(gespeichert));
  }
  await b.close(); s.close();
  console.log(`${ok} Prüfungen bestanden, ${nok} fehlgeschlagen`);
  process.exit(nok ? 1 : 0);
})();
