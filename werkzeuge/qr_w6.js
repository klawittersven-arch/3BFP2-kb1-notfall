/* QR-Codes für die Arbeitsblätter von Woche 6 (Team-Rallye): qr/qr_w6_duett.png → w6/duett.html (AB 1),
   qr/qr_w6_duett_ab2.png → w6/duett.html?ab=2 (AB 2)
   Gleiche Technik wie qr_w4.js (docs/vendor/qrcode.min.js in Chromium, Fehlerkorrektur M, mit Ruhezone).
   Aufruf (im Hauptverzeichnis): node werkzeuge/qr_w6.js */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const WURZEL = path.resolve(__dirname, '..');
const BASIS = 'https://klawittersven-arch.github.io/3BFP2-kb1-notfall/';
const SEITEN = { w6_duett: 'w6/duett.html', w6_duett_ab2: 'w6/duett.html?ab=2' };

(async () => {
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const seite = await browser.newPage();
  await seite.setContent('<!DOCTYPE html><html><body style="margin:0;background:#fff"><div id="q"></div></body></html>');
  await seite.addScriptTag({ path: path.join(WURZEL, 'docs', 'vendor', 'qrcode.min.js') });
  fs.mkdirSync(path.join(WURZEL, 'qr'), { recursive: true });
  for (const [name, ziel] of Object.entries(SEITEN)) {
    const daten = await seite.evaluate((text) => {
      const q = document.getElementById('q');
      q.textContent = '';
      // eslint-disable-next-line no-undef
      new QRCode(q, { text, width: 560, height: 560, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
      const c = q.querySelector('canvas');
      const rand = 40;
      const aus = document.createElement('canvas');
      aus.width = c.width + 2 * rand; aus.height = c.height + 2 * rand;
      const g = aus.getContext('2d');
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, aus.width, aus.height);
      g.imageSmoothingEnabled = false;
      g.drawImage(c, rand, rand);
      return aus.toDataURL('image/png');
    }, BASIS + ziel);
    fs.writeFileSync(path.join(WURZEL, 'qr', `qr_${name}.png`), Buffer.from(daten.split(',')[1], 'base64'));
    console.log('qr/qr_' + name + '.png → ' + BASIS + ziel);
  }
  await browser.close();
})();
