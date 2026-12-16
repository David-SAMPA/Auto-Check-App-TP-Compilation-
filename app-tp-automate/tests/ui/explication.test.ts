import { construireTout } from '../../src/algo/pipeline'
import { diagnostiquer } from '../../src/algo/reconnaissance/diagnostic'
import { decrireOperation, expliquerVerdict } from '../../src/ui/utils/explications'

function construire(alphabet: string, expression: string) {
  const resultat = construireTout(alphabet, expression)
  if (!resultat.ok) throw new Error(resultat.erreur.message)
  return resultat
}

describe('explication d’un verdict', () => {
  const cours = construire('a, b', '(a|b)*abb')

  it('explique un mot accepté', () => {
    const explication = expliquerVerdict(cours.afdMinimal, 'aabb', diagnostiquer(cours.afdMinimal, 'aabb'))
    expect(explication.resume).toBe('La lecture se termine dans q3, qui est un état final.')
    expect(explication.suggestions).toEqual([])
  })

  it('explique un mot qui s’arrête dans un état non final et propose de le compléter', () => {
    const explication = expliquerVerdict(cours.afdMinimal, 'ab', diagnostiquer(cours.afdMinimal, 'ab'))
    expect(explication.resume).toBe('La lecture se termine dans q2, qui n’est pas un état final.')
    expect(explication.pourquoi.join(' ')).toContain('état final : q3')
    expect(explication.suggestions[0]).toEqual({
      titre: 'Correction la plus proche (1 modification)',
      detail: 'Ajouter « b » à la fin.',
      mot: 'abb',
    })
  })

  it('explique l’entrée dans l’état puits', () => {
    const ab = construire('a, b', 'ab')
    const explication = expliquerVerdict(ab.afdComplet, 'ba', diagnostiquer(ab.afdComplet, 'ba'))
    expect(explication.resume).toBe('Bloqué à la 1re lettre « b » : l’automate entre dans un état sans issue.')
    expect(explication.pourquoi.join(' ')).toContain('p est l’état puits')
    expect(explication.pourquoi.join(' ')).toContain('seule « a » permet de continuer')
    expect(explication.suggestions.map((suggestion) => suggestion.mot)).toContain('ab')
  })

  it('décrit chaque type de modification', () => {
    expect(decrireOperation({ type: 'ajouter', apres: 0, symbole: 'a' }, 3)).toBe('ajouter « a » au début')
    expect(decrireOperation({ type: 'ajouter', apres: 2, symbole: 'a' }, 3)).toBe('ajouter « a » après la 2e lettre')
    expect(decrireOperation({ type: 'supprimer', position: 1, symbole: 'b' }, 3)).toBe('supprimer la 1re lettre (« b »)')
    expect(decrireOperation({ type: 'remplacer', position: 3, ancien: 'a', nouveau: 'b' }, 3))
      .toBe('remplacer la 3e lettre « a » par « b »')
  })
})
