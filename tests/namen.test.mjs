/* Anmeldung und Fortschritt der Beamer-Stunde – ohne wrangler (Durable Object nachgebildet).
 * Prüft: gleicher Name auf zweitem Handy → Rückfrage; „Das bin ich“ übernimmt den Eintrag;
 * der Stand einer Übung geht nie zurück (erneut geöffnet → bleibt fertig).
 * Start (im Ordner tests/): node --import ./cf-registrieren.mjs namen.test.mjs */
globalThis.WebSocketRequestResponsePair = class {};
const { Raum } = await import('../worker/src/index.js');
let ok = 0, nok = 0;
const pruefe = (b, t) => { if (b) ok++; else { nok++; console.log('  ✗ ' + t); } };
function speicher() {
  const m = new Map();
  return {
    get: async (k) => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); },
    delete: async (k) => m.delete(k), deleteAll: async () => m.clear(), setAlarm: async () => {},
    list: async ({ prefix }) => new Map([...m].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k, structuredClone(v)]))
  };
}
const ctx = { storage: speicher(), getWebSockets: () => [], setWebSocketAutoResponse: () => {} };
const r = new Raum(ctx, {});
await r.anlegen('1234', 'S'.repeat(24), 3600000);
let e = await r.anmelden('geraet-aaaa1', 'Lena', false);
pruefe(e.ok, 'Lena meldet sich an');
e = await r.anmelden('geraet-bbbb2', 'lena', false);
pruefe(!e.ok && e.grund === 'name' && e.vorhanden === 'Lena', 'zweites Handy mit „lena“ → Rückfrage: ' + JSON.stringify(e));
e = await r.anmelden('geraet-bbbb2', 'lena', true);
pruefe(e.ok && e.geraeteId === 'geraet-aaaa1', '„Das bin ich“ → übernimmt den vorhandenen Eintrag');
let d = await r.laden();
pruefe(d.geraete.size === 1, 'nur ein Eintrag „Lena“');
e = await r.anmelden('geraet-cccc3', 'Lena K.', false);
pruefe(e.ok && (await r.laden()).geraete.size === 2, 'andere Lena mit Buchstaben → eigener Eintrag');
e = await r.anmelden('geraet-aaaa1', 'Lena', false);
pruefe(e.ok, 'gleiches Handy meldet sich wieder an → keine Rückfrage');
// Stand geht nie zurück
const m = (o) => Object.assign({ raum: '1234', geraeteId: 'geraet-aaaa1', name: 'Lena', seite: 'w2-a', geloest: 8, gesamt: 8, status: 'fertig' }, o);
await r.melden(m());
await r.melden(m({ geloest: 0, status: 'arbeitet' }));
let g = await ctx.storage.get('g:geraet-aaaa1');
pruefe(g.seiten['w2-a'].geloest === 8 && g.seiten['w2-a'].status === 'fertig', 'erneut geöffnet (0 von 8) → bleibt fertig');
await r.melden(m({ seite: 'w2-b', geloest: 3, status: 'arbeitet' }));
await r.melden(m({ seite: 'w2-b', geloest: 5, status: 'arbeitet' }));
g = await ctx.storage.get('g:geraet-aaaa1');
pruefe(g.seiten['w2-b'].geloest === 5, 'Fortschritt steigt weiter');
await r.melden(m({ seite: 'w2-c', geloest: 6, gesamt: 6, status: 'durchklicken' }));
await r.melden(m({ seite: 'w2-c', geloest: 6, gesamt: 6, status: 'fertig' }));
g = await ctx.storage.get('g:geraet-aaaa1');
pruefe(g.seiten['w2-c'].status === 'fertig', 'neuer, sauberer Durchgang ersetzt „durchklicken“');
// Zeitpunkt „fertig“ (Reihenfolge der Siegeremojis am Beamer) bleibt beim erneuten Melden erhalten
const f1 = g.seiten['w2-a'].fertig;
await new Promise((x) => setTimeout(x, 15));
await r.melden(m());
await r.melden(m({ geloest: 0, status: 'arbeitet' }));
g = await ctx.storage.get('g:geraet-aaaa1');
pruefe(f1 > 0 && g.seiten['w2-a'].fertig === f1 && g.seiten['w2-a'].um > f1, '„fertig“-Zeitpunkt bleibt gleich (um läuft weiter)');
pruefe(!g.seiten['w2-b'].fertig, 'arbeitet → kein Zeitpunkt „fertig“');
if (r.timer) clearTimeout(r.timer);
console.log(`${ok} Prüfungen bestanden, ${nok} fehlgeschlagen`);
process.exit(nok ? 1 : 0);
