import { construireTout } from '../../src/algo/pipeline'
import { verdict } from '../../src/algo/reconnaissance/verdict'
import {
  corrigerMot, diagnostiquer, motsAcceptes, suffixeLePlusCourt, symbolesHorsAlphabet,
} from '../../src/algo/reconnaissance/diagnostic'

function construire(alphabet: string, expression: string) {
  const resultat = construireTout(alphabet, expression)
  if (!resultat.ok) throw new Error(resultat.erreur.message)
  return resultat
}

function accepte(auto: Parameters<typeof verdict>[0], mot: string): boolean {
  const resultat = verdict(auto, mot)
  if ('erreur' in resultat) throw new Error(resultat.erreur.message)
  return resultat.accepte
}

describe('diagnostic d’un mot refusé', () => {
  const cours = construire('a, b', '(a|b)*abb')

  it('indique la fin manquante quand le mot s’arrête trop tôt', () => {
    const diagnostic = diagnostiquer(cours.afdMinimal, 'ab')
    expect(diagnostic).toMatchObject({ accepte: false, cause: 'fin-non-finale', suffixeMinimal: 'b', impasse: null })
    expect(diagnostic.correction).toEqual({ mot: 'abb', operations: [{ type: 'ajouter', apres: 2, symbole: 'b' }] })
  })

  it('propose la correction la plus proche pour abba', () => {
    const diagnostic = diagnostiquer(cours.afdMinimal, 'abba')
    expect(diagnostic.cause).toBe('fin-non-finale')
    expect(diagnostic.correction?.operations).toHaveLength(1)
    expect(accepte(cours.afdMinimal, diagnostic.correction?.mot ?? '')).toBe(true)
  })

  it('traite le mot vide', () => {
    const diagnostic = diagnostiquer(cours.afdMinimal, '')
    expect(diagnostic).toMatchObject({ cause: 'fin-non-finale', suffixeMinimal: 'abb' })
    expect(diagnostic.correction?.mot).toBe('abb')
  })

  it('repère l’entrée dans l’état puits et les lettres encore possibles', () => {
    const ab = construire('a, b', 'ab')
    const diagnostic = diagnostiquer(ab.afdComplet, 'ba')
    expect(diagnostic.cause).toBe('impasse')
    expect(diagnostic.impasse).toMatchObject({ position: 1, symbole: 'b', symbolesPossibles: ['a'] })
    const puits = ab.afdComplet.etats.find((etat) => etat.estPuits)
    expect(diagnostic.impasse?.etatApres).toBe(puits?.id)
    expect(diagnostic.correction?.mot).toBe('ab')
    expect(diagnostic.correction?.operations).toHaveLength(2)
  })

  it('repère une lettre de trop', () => {
    const ab = construire('a, b', 'ab')
    const diagnostic = diagnostiquer(ab.afdComplet, 'abb')
    expect(diagnostic.impasse).toMatchObject({ position: 3, symbole: 'b', symbolesPossibles: [] })
    expect(diagnostic.correction).toEqual({ mot: 'ab', operations: [{ type: 'supprimer', position: 3, symbole: 'b' }] })
  })

  it('confirme un mot accepté sans correction', () => {
    expect(diagnostiquer(cours.afdComplet, 'aabb')).toMatchObject({ accepte: true, cause: 'accepte', correction: null })
  })

  it.each([
    ['a*b', 'a, b', ['a', 'ba']],
    ['(ab)*', 'a, b', ['a', 'aba', 'ba']],
    ['a+b?', 'a, b', ['b', 'abb']],
    ['(0|1)*1', '0, 1', ['', '10']],
    ['a(ab|a)*b', 'a, b', ['a', 'b', 'abb']],
    ['a*bc+', 'a, b, c', ['b', 'ac', 'bcb']],
    ['ab', 'a, b', ['a', 'b', 'abb', 'ba']],
  ])('la correction proposée pour %s est toujours acceptée', (expression, alphabet, refuses) => {
    const resultat = construire(alphabet, expression)
    for (const auto of [resultat.afdComplet, resultat.afdMinimal]) {
      for (const mot of refuses) {
        const diagnostic = diagnostiquer(auto, mot)
        expect(diagnostic.accepte).toBe(false)
        expect(diagnostic.correction).not.toBeNull()
        expect(accepte(auto, diagnostic.correction?.mot ?? '')).toBe(true)
      }
    }
  })
})

describe('outils du diagnostic', () => {
  it('liste les premiers mots acceptés, du plus court au plus long', () => {
    const cours = construire('a, b', '(a|b)*abb')
    expect(motsAcceptes(cours.afdMinimal, 3)).toEqual(['abb', 'aabb', 'babb'])
    expect(motsAcceptes(construire('a, b', 'a*').afdMinimal, 2)).toEqual(['', 'a'])
  })

  it('calcule le plus court suffixe vers un état final', () => {
    const cours = construire('a, b', '(a|b)*abb')
    expect(suffixeLePlusCourt(cours.afdMinimal, cours.afdMinimal.initial)).toBe('abb')
  })

  it('situe les symboles hors alphabet', () => {
    expect(symbolesHorsAlphabet('abca', ['a', 'b'])).toEqual([{ symbole: 'c', position: 3 }])
  })

  it('trouve une correction même pour un mot très éloigné', () => {
    const cours = construire('a, b', '(a|b)*abb')
    const correction = corrigerMot(cours.afdMinimal, 'bbbbbbbb')
    expect(correction && accepte(cours.afdMinimal, correction.mot)).toBe(true)
  })
})
