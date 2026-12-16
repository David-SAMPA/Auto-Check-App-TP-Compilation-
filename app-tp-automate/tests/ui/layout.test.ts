import { calculerPositions, RAYON_ETAT } from '../../src/ui/dessin/layout'
import type { Automate } from '../../src/model/types'

describe('layout du graphe', () => {
  it('place chaque état sans chevauchement', () => {
    const automate: Automate = {
      type: 'AFD',
      alphabet: ['a', 'b'],
      etats: [{ id: 0, nom: 'A' }, { id: 1, nom: 'B' }, { id: 2, nom: 'C' }],
      initial: 0,
      finaux: [2],
      transitions: [
        { de: 0, symbole: 'a', vers: 1 }, { de: 0, symbole: 'b', vers: 2 },
        { de: 1, symbole: 'a', vers: 2 }, { de: 2, symbole: 'b', vers: 2 },
      ],
    }
    const positions = calculerPositions(automate)
    expect(positions.size).toBe(automate.etats.length)
    const points = [...positions.values()]
    for (let gauche = 0; gauche < points.length; gauche += 1) {
      for (let droite = gauche + 1; droite < points.length; droite += 1) {
        const premier = points[gauche]
        const second = points[droite]
        if (!premier || !second) continue
        expect(Math.hypot(premier.x - second.x, premier.y - second.y)).toBeGreaterThanOrEqual(RAYON_ETAT * 2)
      }
    }
  })
})
describe('layout des automates du cours', () => {
  it.each([['a, b', '(a|b)*abb'], ['a, b', 'ab'], ['a, b, c', 'a*bc+'], ['a, b', 'a(ab|a)*b']])(
    'place sans chevauchement les trois automates de %s / %s',
    async (alphabet, expression) => {
      const { construireTout } = await import('../../src/algo/pipeline')
      const resultat = construireTout(alphabet, expression)
      if (!resultat.ok) throw new Error(resultat.erreur.message)
      for (const automate of [resultat.afnEpsilon, resultat.afdComplet, resultat.afdMinimal]) {
        const points = [...calculerPositions(automate).values()]
        expect(points).toHaveLength(automate.etats.length)
        for (let i = 0; i < points.length; i += 1) {
          for (let j = i + 1; j < points.length; j += 1) {
            const p = points[i]
            const q = points[j]
            if (p && q) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThanOrEqual(RAYON_ETAT * 2)
          }
        }
      }
    },
  )

  it('dispose l’AFN-ε de (a|b)*abb comme dans le cours (0 à gauche, 10 à droite)', async () => {
    const { construireTout } = await import('../../src/algo/pipeline')
    const resultat = construireTout('a, b', '(a|b)*abb')
    if (!resultat.ok) throw new Error(resultat.erreur.message)
    const positions = calculerPositions(resultat.afnEpsilon)
    const x = (id: number): number => positions.get(id)?.x ?? NaN
    expect(x(0)).toBeLessThan(x(1))
    expect(x(2)).toBe(x(4))
    expect(x(6)).toBeLessThan(x(7))
    expect(x(9)).toBeLessThan(x(10))
  })
})
