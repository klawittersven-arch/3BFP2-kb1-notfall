/* Bilder für Seite 1 des AB Woche 6: distale Radiusfraktur und Grünholzfraktur im Vergleich.
   Quelle: zwei quadratische KI-Bilder (ChatGPT, Sven Klawitter), Arm senkrecht mit den Fingern nach oben:
     werkzeuge/bilder/w6_radius_original.png, w6_gruenholz_original.png
   Die Bilder werden um 90° im Uhrzeigersinn gedreht (Finger zeigen nach rechts) und als schmaler Streifen
   zugeschnitten. Beide Ausschnitte sind gleich groß – so bleibt die Kinderhand im Vergleich sichtbar kleiner.
   Beide Unterarme laufen links aus dem Bild heraus (rechts wird bei Bedarf weiß aufgefüllt).
   Aufruf (im Hauptverzeichnis): node werkzeuge/w6_bruchbilder.js → w6_radius.png, w6_gruenholz.png */
'use strict';
const path = require('path');
const sharp = require('sharp');
const ORDNER = path.join(__dirname, 'bilder');
const B = 1218, H = 580;   // Ausschnitt nach dem Drehen (Seitenverhältnis ca. 2,1 : 1)

// Mitte des Arms nach dem Drehen (aus der Lage im Originalbild ermittelt)
const BILDER = [
  { quelle: 'w6_radius_original.png', ziel: 'w6_radius.png', links: 28, oben: 310 },
  { quelle: 'w6_gruenholz_original.png', ziel: 'w6_gruenholz.png', links: 252, oben: 316 }
];

(async () => {
  for (const b of BILDER) {
    const gedreht = await sharp(path.join(ORDNER, b.quelle)).rotate(90)
      .extend({ right: 400, background: { r: 255, g: 255, b: 255, alpha: 1 } }).toBuffer();
    await sharp(gedreht).extract({ left: b.links, top: b.oben, width: B, height: H }).png().toFile(path.join(ORDNER, b.ziel));
    console.log('geschrieben:', b.ziel);
  }
})();
