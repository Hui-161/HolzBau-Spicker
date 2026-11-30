import { pruefe } from './trig'

/**
 * Maschinenwinkel: Winkel, wie man sie am Holz anreißt, in die Einstellung von Säge oder Fräse umrechnen.
 *
 * Am Holz zählt man den Winkel meist zur Fläche oder zur Kante, die Skala einer Handkreissäge dagegen
 * als Schrägstellung des Blatts gegen die Rechtwinklige zur Auflage (Sohle). Beide Zählweisen sind
 * um 90° gegeneinander versetzt; bei einem geneigten Sparren kommt dazu, dass die lotrechte und die
 * waagerechte Schnittfläche nicht dieselben Winkel zur Sparrenfläche haben wie zur Waagerechten.
 *
 * Gerechnet wird mit Vektoren: x waagerecht in Richtung der Sparrenachse (Grundriss), y waagerecht
 * quer dazu, z lotrecht. Der Sparren steigt mit der Neigung in x-Richtung.
 */
export type Schnitt = 'senkel' | 'waag' | 'quer' | 'lot'
/**
 * Fläche, auf der die Maschine mit der Sohle liegt. Oberseite und Unterseite des Sparrens sind parallel:
 * die Winkel sind dieselben, nur die Seite, von der aus ins Holz geschnitten wird, ist eine andere.
 */
export type Auflage = 'oben' | 'unten' | 'flanke'
/** Skala der Maschine: Blatt rechtwinklig zur Auflage = 0° („lot“) oder Blatt in der Auflage = 0° („flaeche“) */
export type Zaehlweise = 'lot' | 'flaeche'

type V = [number, number, number]
const rad = (g: number): number => (g * Math.PI) / 180
const grad = (r: number): number => (r * 180) / Math.PI
const punkt = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const kreuz = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const laenge = (a: V): number => Math.sqrt(punkt(a, a))

export interface MaschinenWinkel {
  /** Schrägstellung des Blatts gegen die Rechtwinklige zur Auflage (θ) */
  schraeg: number
  /** Winkel der Schnittfläche zur Auflagefläche (90° − θ) */
  zurFlaeche: number
  /** Schnittlinie auf der Auflagefläche: Winkel gegen die Rechtwinklige zur Sparrenachse */
  anriss: number
}

/**
 * Schnittfläche am geneigten Holz.
 * senkel = lotrecht, rechtwinklig zur Sparrenachse im Grundriss (Kerve, Wand der Kerve)
 * waag = waagerecht (Sitz der Kerve)
 * quer = rechtwinklig zur Sparrenachse
 * lot = lotrecht, im Grundriss um „grundriss“ gegen die Rechtwinklige zur Sparrenachse gedreht (Gehrung)
 */
export function maschinenwinkel(schnitt: Schnitt, neigung: number, auflage: Auflage, grundriss = 0): MaschinenWinkel {
  pruefe(Number.isFinite(neigung) && neigung > 0 && neigung < 90, 'Die Neigung des Holzes muss zwischen 0° und 90° liegen.')
  pruefe(Number.isFinite(grundriss) && grundriss >= 0 && grundriss < 90, 'Der Winkel im Grundriss muss zwischen 0° und 90° liegen.')
  const r = rad(neigung)
  const achse: V = [Math.cos(r), 0, Math.sin(r)]
  const oben: V = [-Math.sin(r), 0, Math.cos(r)]
  const g = rad(grundriss)
  // Normale der Schnittfläche
  const m: V = schnitt === 'senkel' ? [1, 0, 0] : schnitt === 'waag' ? [0, 0, 1] : schnitt === 'quer' ? achse : [Math.cos(g), Math.sin(g), 0]
  // Normale der Auflagefläche und ihre beiden Richtungen: entlang der Sparrenachse und quer dazu
  const n: V = auflage === 'flanke' ? [0, 1, 0] : oben
  const quer: V = auflage === 'flanke' ? oben : [0, 1, 0]
  const sinSchraeg = Math.min(1, Math.abs(punkt(m, n)))
  const schraeg = grad(Math.asin(sinSchraeg))
  // Schnittlinie in der Auflagefläche = Schnitt beider Ebenen
  const linie = kreuz(m, n)
  const anriss = laenge(linie) < 1e-9 ? 0 : grad(Math.atan2(Math.abs(punkt(linie, achse)), Math.abs(punkt(linie, quer))))
  return { schraeg, zurFlaeche: 90 - schraeg, anriss }
}

/** Ein am Holz gemessener Winkel (zur Auflagefläche oder zur Rechtwinkligen darauf) als Schrägstellung. */
export function umrechnen(winkel: number, bezug: 'flaeche' | 'senkrechte'): MaschinenWinkel {
  pruefe(Number.isFinite(winkel) && winkel >= 0 && winkel <= 90, 'Der Winkel muss zwischen 0° und 90° liegen.')
  const schraeg = bezug === 'senkrechte' ? winkel : 90 - winkel
  return { schraeg, zurFlaeche: 90 - schraeg, anriss: 0 }
}

/** Wert an der Skala der Maschine für eine Schrägstellung. */
export const skalenwert = (schraeg: number, zaehlweise: Zaehlweise): number => (zaehlweise === 'lot' ? schraeg : 90 - schraeg)

/**
 * Kerve, von der Unterseite des Sparrens aus gesägt (Sohle liegt auf der Unterseite).
 * Die Kerventiefe wird winkelrecht zur Unterseite gemessen (wie im Sparren-Rechner). Die Kervenecke C liegt um
 * diese Tiefe über der Unterseite; der Senkelschnitt läuft lotrecht von der Unterseite zu C, der Waagschnitt
 * waagerecht von C zur Unterseite. Die Tiefe an der Säge ist die Blatttiefe entlang des Blatts (die Tiefenskala
 * hängt am Körper der Säge und neigt sich mit dem Blatt mit): Kerventiefe / cos(Schrägstellung).
 */
export function kerveSaege(neigung: number, kerventiefe: number) {
  pruefe(Number.isFinite(kerventiefe) && kerventiefe > 0, 'Die Kerventiefe muss größer als 0 sein.')
  const senkel = maschinenwinkel('senkel', neigung, 'unten')
  const waag = maschinenwinkel('waag', neigung, 'unten')
  const r = rad(neigung)
  const blatttiefe = (schraeg: number): number => kerventiefe / Math.cos(rad(schraeg))
  return {
    senkel: { ...senkel, tiefe: blatttiefe(senkel.schraeg) },
    waag: { ...waag, tiefe: blatttiefe(waag.schraeg) },
    /** Abstand der beiden Schnitte an der Unterseite, entlang der Sparrenkante */
    breite: kerventiefe / (Math.sin(r) * Math.cos(r)),
    /** Versatz der Kervenecke gegenüber dem Senkelschnitt, entlang der Unterseite */
    versatz: kerventiefe * Math.tan(r),
  }
}
