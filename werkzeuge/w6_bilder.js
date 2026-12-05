/* Bilder für das AB Woche 6: Venn-Diagramm (leer und mit Lösung) und ein Beispiel (Hund/Katze) zur Erklärung.
   Aufruf (im Hauptverzeichnis): node werkzeuge/w6_bilder.js
   → werkzeuge/bilder/w6_venn_leer.png, w6_venn_lsg.png, w6_venn_beispiel.png
   Die Lösung muss zu VENN_LOESUNG (worker/src/duett_logik.js) und W6.venn (docs/w6/inhalte.js) passen. */
'use strict';
const path = require('path');
const sharp = require('sharp');
const ORDNER = path.join(__dirname, 'bilder');
const LOESUNG = { mia: [2, 6, 9, 12], beide: [1, 3, 5, 7, 11, 13, 15, 16], kern: [4, 8, 10, 14] };

function svg(mitLoesung) {
  const zahl = (x, y, n) => `<text x="${x}" y="${y}" font-size="54" font-weight="700" fill="#C00000" text-anchor="middle">${n}</text>`;
  let loes = '';
  if (mitLoesung) {
    LOESUNG.mia.forEach((n, i) => { loes += zahl(290 + (i % 2) * 120, 300 + Math.floor(i / 2) * 100, n); });
    LOESUNG.kern.forEach((n, i) => { loes += zahl(1250 + (i % 2) * 120, 300 + Math.floor(i / 2) * 100, n); });
    LOESUNG.beide.forEach((n, i) => { loes += zahl(760 + (i % 2) * 130, 230 + Math.floor(i / 2) * 82, n); });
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

// Kleines Beispiel: Hund und Katze
function beispiel() {
  const t = (x, y, s, f, fw = 400, fill = '#16262A') => `<text x="${x}" y="${y}" font-size="${f}" font-weight="${fw}" fill="${fill}" text-anchor="middle">${s}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="380" viewBox="0 0 900 380">
  <rect width="900" height="380" fill="#ffffff"/>
  <ellipse cx="330" cy="200" rx="285" ry="165" fill="#E2EFDA" fill-opacity="0.8" stroke="#548235" stroke-width="6"/>
  <ellipse cx="570" cy="200" rx="285" ry="165" fill="#FFF2CC" fill-opacity="0.65" stroke="#BF9000" stroke-width="6"/>
  <g font-family="DejaVu Sans, Arial, sans-serif">
    ${t(190, 120, 'nur Hund', 38, 700, '#385723')}${t(710, 120, 'nur Katze', 38, 700, '#7F6000')}${t(450, 105, 'beide', 38, 700, '#25434B')}
    ${t(190, 215, '„bellt“', 40)}${t(710, 215, '„miaut“', 40)}${t(450, 205, '„hat', 40)}${t(450, 255, 'Fell“', 40)}
  </g>
</svg>`;
}

(async () => {
  await sharp(Buffer.from(beispiel())).png().toFile(path.join(ORDNER, 'w6_venn_beispiel.png'));
  await sharp(Buffer.from(svg(false))).png().toFile(path.join(ORDNER, 'w6_venn_leer.png'));
  await sharp(Buffer.from(svg(true))).png().toFile(path.join(ORDNER, 'w6_venn_lsg.png'));
  console.log('Venn-Bilder geschrieben');
})();
