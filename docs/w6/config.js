/* ==========================================================================
   EINSTELLUNGEN Woche 6 – Duett-Rennen (Frakturen Teil 2: DMS und Gipspflege)
   ==========================================================================
   Nur die Werte rechts vom Doppelpunkt ändern.
   ========================================================================== */
var W6_CONFIG = {

  // Adresse des Cloudflare-Workers (Projekt „kb1-notfall“, derselbe wie in Woche 1/2).
  // Leer ('') = ohne Server: Das Handy läuft im Modus „ohne Netz“ (Partner selbst suchen).
  WORKER_URL: 'https://kb1-notfall.klawittersven.workers.dev',

  // Klassen (Kürzel nicht ändern – sie teilen sich den Speicher mit den KB-II-Übungen)
  KLASSEN: [
    { kuerzel: 'k1', name: '3BFP2/1' },
    { kuerzel: 'k2', name: '3BFP2/2' }
  ],

  // So oft (Sekunden) fragt das Handy nach, wenn gerade etwas passieren kann
  // (warten auf das Duett, Partner suchen, Wortgitter) – sonst seltener.
  ABFRAGE_SCHNELL_SEKUNDEN: 2.5,
  ABFRAGE_LANGSAM_SEKUNDEN: 8,

  // So oft (Sekunden) holt die Beamer-Ansicht den neuen Stand.
  BEAMER_SEKUNDEN: 4,

  // Namen mit diesen Wortteilen werden abgelehnt (nur Kleinbuchstaben).
  SPERRWOERTER: [
    'arsch', 'fick', 'fotze', 'hure', 'nutte', 'wichs', 'schlampe', 'bitch',
    'fuck', 'shit', 'scheis', 'kacke', 'pisse', 'penis', 'pimmel', 'schwanz',
    'muschi', 'vagina', 'titte', 'porn', 'sex', 'nazi', 'hitler',
    'neger', 'nigg', 'kanake', 'zigeuner', 'schwuchtel', 'spast', 'mongo',
    'behindert', 'missgeburt', 'bastard', 'wixer', 'wixxer', 'opfer',
    'dick', 'cock', 'pussy', 'slut', 'whore', 'cunt', 'kill'
  ]
};
