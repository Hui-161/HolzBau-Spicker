import { describe, expect, it } from 'vitest'
import { kerveSaege, maschinenwinkel, skalenwert, umrechnen } from './maschinenwinkel'

describe('Maschinenwinkel am geneigten Sparren', () => {
  it('Sohle auf der Oberseite: Senkelschnitt steht um die Dachneigung schräg, Waagschnitt um den Rest auf 90°', () => {
    const s = maschinenwinkel('senkel', 30, 'oben')
    expect(s.schraeg).toBeCloseTo(30, 9)
    expect(s.zurFlaeche).toBeCloseTo(60, 9)
    expect(s.anriss).toBeCloseTo(0, 9)
    const w = maschinenwinkel('waag', 30, 'oben')
    expect(w.schraeg).toBeCloseTo(60, 9)
    expect(w.anriss).toBeCloseTo(0, 9)
    expect(maschinenwinkel('senkel', 40, 'oben').schraeg + maschinenwinkel('waag', 40, 'oben').schraeg).toBeCloseTo(90, 9)
  })
  it('Querschnitt rechtwinklig zur Achse braucht auf der Oberseite keine Schrägstellung', () => {
    expect(maschinenwinkel('quer', 35, 'oben')).toMatchObject({ zurFlaeche: 90 })
    expect(maschinenwinkel('quer', 35, 'oben').schraeg).toBeCloseTo(0, 9)
  })
  it('Sohle auf der Seitenfläche: nie schräg, aber der Anriss auf der Fläche folgt der Neigung', () => {
    const s = maschinenwinkel('senkel', 30, 'flanke')
    expect(s.schraeg).toBeCloseTo(0, 9)
    expect(s.anriss).toBeCloseTo(30, 9)
    const w = maschinenwinkel('waag', 30, 'flanke')
    expect(w.schraeg).toBeCloseTo(0, 9)
    expect(w.anriss).toBeCloseTo(60, 9)
    expect(maschinenwinkel('quer', 30, 'flanke').anriss).toBeCloseTo(0, 9)
  })
  it('lotrechter Schnitt mit Grundrisswinkel: ohne Drehung wie der Senkelschnitt', () => {
    expect(maschinenwinkel('lot', 30, 'oben', 0).schraeg).toBeCloseTo(30, 9)
    expect(maschinenwinkel('lot', 30, 'oben', 0).anriss).toBeCloseTo(0, 9)
  })
  it('lotrechter Schnitt mit Grundrisswinkel 45° bei 30° Neigung', () => {
    const r = maschinenwinkel('lot', 30, 'oben', 45)
    // Schrägstellung asin(cos45 · sin30), Gehrung auf der Fläche atan(tan45 / cos30)
    expect(r.schraeg).toBeCloseTo((Math.asin(Math.cos(Math.PI / 4) * 0.5) * 180) / Math.PI, 9)
    expect(r.schraeg).toBeCloseTo(20.7048, 3)
    expect(r.anriss).toBeCloseTo((Math.atan(1 / Math.cos(Math.PI / 6)) * 180) / Math.PI, 9)
    expect(r.anriss).toBeCloseTo(49.1066, 3)
  })
  it('Gehrung auf der Fläche stimmt mit dem Schifterwinkel des Gratrechners überein', () => {
    // dort: atan(x / cos(Neigung) / w) mit tan(Grundrisswinkel) = x / w
    const x = 3, w = 5, neigung = 38
    const phi = (Math.atan(x / w) * 180) / Math.PI
    expect(maschinenwinkel('lot', neigung, 'oben', phi).anriss).toBeCloseTo((Math.atan(x / Math.cos((neigung * Math.PI) / 180) / w) * 180) / Math.PI, 9)
  })
  it('lotrecht mit Drehung auf der Seitenfläche: Schrägstellung = Grundrisswinkel', () => {
    expect(maschinenwinkel('lot', 30, 'flanke', 20).schraeg).toBeCloseTo(20, 9)
  })
  it('lehnt unmögliche Winkel ab', () => {
    expect(() => maschinenwinkel('senkel', 0, 'oben')).toThrow()
    expect(() => maschinenwinkel('senkel', 90, 'oben')).toThrow()
    expect(() => maschinenwinkel('senkel', NaN, 'oben')).toThrow()
    expect(() => maschinenwinkel('lot', 30, 'oben', 90)).toThrow()
    expect(() => maschinenwinkel('lot', 30, 'oben', -1)).toThrow()
  })
})

describe('Umrechnung und Skala', () => {
  it('Winkel zur Fläche und zur Rechtwinkligen sind 90° versetzt', () => {
    expect(umrechnen(30, 'flaeche').schraeg).toBeCloseTo(60, 9)
    expect(umrechnen(30, 'senkrechte').schraeg).toBeCloseTo(30, 9)
    expect(umrechnen(0, 'flaeche').schraeg).toBe(90)
    expect(() => umrechnen(91, 'flaeche')).toThrow()
    expect(() => umrechnen(-1, 'senkrechte')).toThrow()
  })
  it('die Skala zählt je nach Maschine von der Rechtwinkligen oder von der Fläche', () => {
    expect(skalenwert(60, 'lot')).toBe(60)
    expect(skalenwert(60, 'flaeche')).toBe(30)
    expect(skalenwert(0, 'flaeche')).toBe(90)
  })
})

describe('Kerve von der Unterseite', () => {
  it('Unterseite und Oberseite haben dieselben Winkel', () => {
    for (const sch of ['senkel', 'waag', 'quer'] as const) expect(maschinenwinkel(sch, 33, 'unten')).toEqual(maschinenwinkel(sch, 33, 'oben'))
    expect(maschinenwinkel('lot', 33, 'unten', 25)).toEqual(maschinenwinkel('lot', 33, 'oben', 25))
  })
  it('die Tiefe an der Säge ist die Blatttiefe entlang des Blatts, nicht die Tiefe winkelrecht zum Holz', () => {
    const r = kerveSaege(35, 4)
    expect(r.senkel.schraeg).toBeCloseTo(35, 9)
    expect(r.waag.schraeg).toBeCloseTo(55, 9)
    expect(r.senkel.tiefe).toBeCloseTo(4 / Math.cos((35 * Math.PI) / 180), 9)
    expect(r.waag.tiefe).toBeCloseTo(4 / Math.sin((35 * Math.PI) / 180), 9)
    expect(r.senkel.tiefe).toBeGreaterThan(4)
    expect(r.waag.tiefe).toBeGreaterThan(4)
  })
  it('die Kervenecke liegt lotrecht über dem Senkelschnitt und waagerecht neben dem Waagschnitt', () => {
    // Sparrenkoordinaten: s entlang der Unterseite, t winkelrecht ins Holz; Welt: x waagerecht, y lotrecht
    const neigung = 35
    const r = (neigung * Math.PI) / 180
    const welt = (s: number, t: number): [number, number] => [s * Math.cos(r) - t * Math.sin(r), s * Math.sin(r) + t * Math.cos(r)]
    const k = kerveSaege(neigung, 4)
    const c = welt(k.versatz, 4)
    const u2 = welt(k.breite, 0)
    expect(c[0]).toBeCloseTo(0, 9) // Senkelschnitt von (0,0) nach C ist lotrecht
    expect(c[1]).toBeCloseTo(k.senkel.tiefe, 9) // Länge des Senkelschnitts = Blatttiefe
    expect(u2[1]).toBeCloseTo(c[1], 9) // Waagschnitt von C zur Unterseite ist waagerecht
    expect(u2[0] - c[0]).toBeCloseTo(k.waag.tiefe, 9)
  })
  it('lehnt eine Tiefe ohne Wert ab', () => {
    expect(() => kerveSaege(30, 0)).toThrow()
    expect(() => kerveSaege(30, NaN)).toThrow()
  })
})

