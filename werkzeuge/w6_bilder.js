/* Bilder für das AB Woche 6: Venn-Diagramm (leer und mit Lösung).
   Aufruf (im Hauptverzeichnis): node werkzeuge/w6_bilder.js  → werkzeuge/bilder/w6_venn_leer.png, w6_venn_lsg.png */
'use strict';
const path = require('path');
const sharp = require('sharp');
const ORDNER = path.join(__dirname, 'bilder');
const LOESUNG = { mia: [2, 6, 8], beide: [1, 3, 5, 7, 10, 11, 12, 13], kern: [4, 9] };

function svg(mitLoesung) {
  const zahl = (x, y, n) => `<text x="${x}" y="${y}" font-size="54" font-weight="700" fill="#C00000" text-anchor="middle">${n}</text>`;
  let loes = '';
  if (mitLoesung) {
    LOESUNG.mia.forEach((n, i) => { loes += zahl(300 + (i % 2) * 110, 270 + Math.floor(i / 2) * 90, n); });
    LOESUNG.kern.forEach((n, i) => { loes += zahl(1310 + i * 110, 300, n); });
    LOESUNG.beide.forEach((n, i) => { loes += zahl(760 + (i % 2) * 130, 220 + Math.floor(i / 2) * 82, n); });
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1650" height="620" viewBox="0 0 1650 620">
  <rect width="1650" height="620" fill="#ffffff"/>
  <ellipse cx="600" cy="335" rx="480" ry="270" fill="#DDEBF7" fill-opacity="0.75" stroke="#2E75B6" stroke-width="7"/>
  <ellipse cx="1050" cy="335" rx="480" ry="270" fill="#FBE3D3" fill-opacity="0.6" stroke="#C55A11" stroke-width="7"/>
  <text x="330" y="140" font-family="DejaVu Sans, Arial, sans-serif" font-size="46" font-weight="700" fill="#1F4E78" text-anchor="middle">nur Mia</text>
  <text x="330" y="190" font-family="DejaVu Sans, Arial, sans-serif" font-size="34" fill="#1F4E78" text-anchor="middle">(Fall A)</text>
  <text x="1320" y="140" font-family="DejaVu Sans, Arial, sans-serif" font-size="46" font-weight="700" fill="#843C0C" text-anchor="middle">nur Frau Kern</text>
  <text x="1320" y="190" font-family="DejaVu Sans, Arial, sans-serif" font-size="34" fill="#843C0C" text-anchor="middle">(Fall B)</text>
  <text x="825" y="150" font-family="DejaVu Sans, Arial, sans-serif" font-size="46" font-weight="700" fill="#25434B" text-anchor="middle">beide</text>
  <g font-family="DejaVu Sans, Arial, sans-serif">${loes}</g>
</svg>`;
}

(async () => {
  await sharp(Buffer.from(svg(false))).png().toFile(path.join(ORDNER, 'w6_venn_leer.png'));
  await sharp(Buffer.from(svg(true))).png().toFile(path.join(ORDNER, 'w6_venn_lsg.png'));
  console.log('Venn-Bilder geschrieben');
})();
