/* KB I · Woche 6 – Durable Object „Duett“: ein Raum je Klasse und Tag (z. B. „k2-2027-01-11“).
 * Die ganze Logik steht in duett_logik.js; hier wird nur gespeichert und nach LEBENSDAUER_MS gelöscht.
 * Gespeichert werden nur: Zufalls-Geräte-ID, „Vorname X.“, Fall A/B, Status, Duett, Quiz- und Bonuspunkte.
 * Sparsam schreiben: Reine Lebenszeichen der Handys (Abfrage ohne Änderung) werden höchstens alle
 * SPEICHERN_SPAETESTENS_MS gespeichert; jede echte Änderung sofort. */
import { DurableObject } from 'cloudflare:workers';
import * as L from './duett_logik.js';

const SPEICHERN_SPAETESTENS_MS = 60 * 1000;

function kern(z) {
  // Zustand ohne die Uhrzeiten der letzten Meldung (die ändern sich bei jeder Abfrage)
  return JSON.stringify(z, (k, v) => (k === 'gesehen' ? 0 : v));
}

export class Duett extends DurableObject {
  async laden() {
    const jetzt = Date.now();
    if (!this.z) this.z = await this.ctx.storage.get('z');
    if (!this.z || jetzt - this.z.angelegt > L.LEBENSDAUER_MS) {
      this.z = L.leererRaum(jetzt);
      await this.ctx.storage.put('z', this.z);
      this.gespeichert = jetzt;
      await this.ctx.storage.setAlarm(jetzt + L.LEBENSDAUER_MS);
    }
    return this.z;
  }

  async sichern(vorher) {
    const jetzt = Date.now();
    if (kern(this.z) !== vorher || !this.gespeichert || jetzt - this.gespeichert > SPEICHERN_SPAETESTENS_MS) {
      await this.ctx.storage.put('z', this.z);
      this.gespeichert = jetzt;
    }
  }

  async aktion(d) {
    const z = await this.laden();
    const vorher = kern(z);
    const erg = L.ausfuehren(z, d, Date.now());
    await this.sichern(vorher);
    return erg;
  }

  async beamer() {
    const z = await this.laden();
    const vorher = kern(z);
    const jetzt = Date.now();
    L.paaren(z, jetzt);
    await this.sichern(vorher);
    return L.beamerAnsicht(z, jetzt);
  }

  // Beamer: alten Eintrag entfernen (der Beamer fragt vorher nach)
  async entfernen(d) {
    const z = await this.laden();
    const jetzt = Date.now();
    const erg = L.beamerEntfernen(z, d, jetzt);
    await this.ctx.storage.put('z', z);
    this.gespeichert = jetzt;
    if (!erg.ok) return erg;
    L.paaren(z, jetzt);
    return { ...L.beamerAnsicht(z, jetzt), ok: true };
  }

  // Beamer: Bearbeitung einer AB schließen (Siegerehrung) bzw. wieder öffnen
  async schluss(d) {
    const z = await this.laden();
    const jetzt = Date.now();
    L.beamerSchluss(z, d, jetzt);
    await this.ctx.storage.put('z', z);
    this.gespeichert = jetzt;
    L.paaren(z, jetzt);
    return { ...L.beamerAnsicht(z, jetzt), ok: true };
  }

  async alarm() {
    this.z = null;
    await this.ctx.storage.deleteAll();
  }
}

export const duettRaum = (env) => (schluessel) => env.DUETT.get(env.DUETT.idFromName('duett-' + schluessel));
