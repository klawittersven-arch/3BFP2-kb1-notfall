/* Wortgitter auf Papier für AB 2 (für die Schnellen, wenn alles andere auf AB 2 erledigt ist).
   Eigene Begriffe aus AB 2 (W6.wortgitterPapier) – nicht dieselben wie am Handy. Regeln wie am Handy (gitterBauen in docs/w6/duett.js):
   14 × 14, 16 Wörter nur in 2 Richtungen: 8 von links nach rechts (→), 8 von oben nach unten (↓),
   nichts rückwärts oder schräg; jedes Wort steht genau einmal im Gitter (in keiner der 8 Richtungen ein zweites Mal).
   Fester Startwert → das Papiergitter ist immer gleich (AFG und LSG passen zusammen).
   Wörter und Größe kommen aus docs/w6/inhalte.js (W6.wortgitterPapier). */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const STARTWERT = 2002;
const RICHTUNGEN = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];

function inhalte() {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'docs', 'w6', 'inhalte.js'), 'utf8') + ';this.W = W6;', ctx);
  return ctx.W.wortgitterPapier;
}

function zufallVon(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function mischenMit(a, rnd) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function vorkommen(feld, n, w) {
  let anzahl = 0;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (feld[r][c] !== w[0]) continue;
    for (const [dr, dc] of RICHTUNGEN) {
      const r1 = r + dr * (w.length - 1), c1 = c + dc * (w.length - 1);
      if (r1 < 0 || r1 >= n || c1 < 0 || c1 >= n) continue;
      let k = 1;
      for (; k < w.length; k++) if (feld[r + dr * k][c + dc * k] !== w[k]) break;
      if (k === w.length) anzahl++;
    }
  }
  return anzahl;
}

// → { n, feld: [[Buchstabe]], lagen: { WORT: [Zellnummern] }, richtung: { WORT: Index in RICHTUNGEN }, woerter }
function papierGitter(seed = STARTWERT) {
  const W = inhalte();
  const n = W.groesse;
  const woerter = W.woerter.slice().sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
  const fuell = woerter.join('');
  for (let runde = 0; runde < 80; runde++) {
    const rnd = zufallVon(seed + runde * 7919);
    const plan = mischenMit(woerter.map((_, i) => i % 2), rnd);
    const feld = Array.from({ length: n }, () => Array(n).fill(''));
    const lagen = {}, richtung = {};
    const ok = woerter.every((w, wi) => {
      const reihe = [plan[wi], 1 - plan[wi]];   // erst die geplante Richtung (→ oder ↓), dann die andere
      for (const ri of reihe) {
        const [dr, dc] = RICHTUNGEN[ri];
        const moeglich = [];
        for (let r0 = 0; r0 < n; r0++) for (let c0 = 0; c0 < n; c0++) {
          const r1 = r0 + dr * (w.length - 1), c1 = c0 + dc * (w.length - 1);
          if (r1 < 0 || r1 >= n || c1 < 0 || c1 >= n) continue;
          let passt = true;
          for (let k = 0; k < w.length; k++) { const x = feld[r0 + dr * k][c0 + dc * k]; if (x && x !== w[k]) { passt = false; break; } }
          if (passt) moeglich.push([r0, c0]);
        }
        if (!moeglich.length) continue;
        const [r0, c0] = moeglich[Math.floor(rnd() * moeglich.length)];
        lagen[w] = [];
        for (let k = 0; k < w.length; k++) { feld[r0 + dr * k][c0 + dc * k] = w[k]; lagen[w].push((r0 + dr * k) * n + c0 + dc * k); }
        richtung[w] = ri;
        return true;
      }
      return false;
    });
    if (!ok) continue;
    const waagerecht = Object.values(richtung).filter((x) => x === 0).length;
    if (waagerecht * 2 !== woerter.length) continue;   // genau die Hälfte → und die Hälfte ↓
    for (let versuch = 0; versuch < 25; versuch++) {
      const voll = feld.map((zeile) => zeile.map((x) => x || fuell.charAt(Math.floor(rnd() * fuell.length))));
      if (woerter.every((w) => vorkommen(voll, n, w) === 1)) return { n, feld: voll, lagen, richtung, woerter: W.woerter.slice() };
    }
  }
  throw new Error('Kein Papier-Wortgitter gefunden');
}

module.exports = { papierGitter, vorkommen, RICHTUNGEN, STARTWERT };

if (require.main === module) {
  const g = papierGitter();
  const pfeil = ['→', '↓', '↘', '↗', '←', '↑', '↖', '↙'];
  console.log(g.feld.map((z) => z.join(' ')).join('\n'));
  for (const w of g.woerter) console.log(w.padEnd(13), pfeil[g.richtung[w]]);
}
