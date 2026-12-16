import { validerAlphabet, validerExpression } from '../../regex/validateur'
import type { ErreurSaisie } from '../../model/types'
import { creerMessage } from '../composants/message'
import { element } from '../utils/dom'

export interface EntreeLangage {
  alphabet: string
  expression: string
  changer: (alphabet: string, expression: string) => void
  validite: (valide: boolean) => void
  construire: () => void
}

const EXEMPLES: { expression: string; alphabet: string }[] = [
  { expression: '(a|b)*abb', alphabet: 'a, b' },
  { expression: 'a*b', alphabet: 'a, b' },
  { expression: '(ab)*', alphabet: 'a, b' },
  { expression: 'ab', alphabet: 'a, b' },
]

function apercuErreur(expression: string, position: number): HTMLElement {
  const apercu = element('div', { classe: 'apercu-erreur', attributs: { 'aria-hidden': 'true' } })
  const ligne = element('code', { classe: 'apercu-ligne' })
  const caracteres = [...expression]
  caracteres.forEach((caractere, index) => {
    ligne.append(element('span', {
      classe: index + 1 === position ? 'caractere-fautif' : 'caractere',
      texte: caractere === ' ' ? ' ' : caractere,
    }))
  })
  if (position > caracteres.length) ligne.append(element('span', { classe: 'caractere-fautif caractere-manquant', texte: ' ' }))
  apercu.append(ligne)
  return apercu
}

function champ(
  id: string, libelle: string, valeur: string, exemple: string, aide: string,
): { conteneur: HTMLElement; saisie: HTMLInputElement; retour: HTMLElement } {
  const conteneur = element('div', { classe: 'champ' })
  const saisie = element('input', {
    classe: 'champ-texte police-mono',
    attributs: {
      id, type: 'text', value: valeur, placeholder: exemple,
      autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-describedby': `${id}-aide ${id}-retour`,
    },
  })
  const retour = element('div', { classe: 'zone-retour', attributs: { id: `${id}-retour`, 'aria-live': 'polite' } })
  conteneur.append(
    element('label', { classe: 'champ-libelle', texte: libelle, attributs: { for: id } }),
    saisie,
    element('p', { classe: 'champ-aide', texte: aide, attributs: { id: `${id}-aide` } }),
    retour,
  )
  return { conteneur, saisie, retour }
}

// Écran 1 : volontairement épuré (alphabet, expression, validation, bouton).
export function creerEcranLangage(entree: EntreeLangage): HTMLElement {
  const ecran = element('section', { classe: 'ecran ecran-langage', attributs: { 'aria-labelledby': 'titre-langage' } })
  const entete = element('header', { classe: 'entete-ecran entete-centree' })
  entete.append(
    element('p', { classe: 'surtitre', texte: 'Étape 1 sur 3' }),
    element('h1', { texte: 'Définissez votre langage', attributs: { id: 'titre-langage' } }),
    element('p', { classe: 'chapeau', texte: 'Saisissez un alphabet et une expression régulière : Auto-Check construit l’automate puis teste vos mots.' }),
  )

  const formulaire = element('form', { classe: 'carte formulaire-langage', attributs: { id: 'form-langage', novalidate: 'true' } })
  const alphabet = champ('champ-alphabet', 'Alphabet Σ', entree.alphabet, 'a, b', 'Symboles séparés par une virgule ou un espace.')
  const expression = champ('champ-expression', 'Expression régulière', entree.expression, '(a|b)*abb', 'Les espaces sont ignorés.')

  const exemples = element('div', { classe: 'exemples-rapides' })
  exemples.append(element('span', { classe: 'texte-discret', texte: 'Exemples :' }))
  for (const exemple of EXEMPLES) {
    const bouton = element('button', {
      classe: 'puce-exemple police-mono', texte: exemple.expression,
      attributs: { type: 'button', 'aria-label': `Utiliser l’exemple ${exemple.expression} sur l’alphabet ${exemple.alphabet}` },
    })
    bouton.addEventListener('click', () => {
      alphabet.saisie.value = exemple.alphabet
      expression.saisie.value = exemple.expression
      actualiser(true)
      expression.saisie.focus()
    })
    exemples.append(bouton)
  }
  expression.conteneur.insertBefore(exemples, expression.retour)

  const boutonConstruire = element('button', { classe: 'bouton bouton-primaire bouton-large', texte: 'Construire l’automate', attributs: { type: 'submit' } })
  formulaire.append(alphabet.conteneur, expression.conteneur, boutonConstruire)
  ecran.append(entete, formulaire)

  const afficherErreur = (zone: HTMLElement, saisie: HTMLInputElement, erreur: ErreurSaisie, texteSaisi?: string): void => {
    saisie.setAttribute('aria-invalid', 'true')
    zone.replaceChildren(creerMessage('erreur', erreur.message, erreur.conseil))
    if (texteSaisi !== undefined && erreur.position !== undefined) zone.append(apercuErreur(texteSaisi, erreur.position))
  }

  const valider = (): boolean => {
    const resultatAlphabet = validerAlphabet(alphabet.saisie.value)
    if (!resultatAlphabet.ok) {
      afficherErreur(alphabet.retour, alphabet.saisie, resultatAlphabet.erreur)
      expression.saisie.removeAttribute('aria-invalid')
      expression.retour.replaceChildren()
      entree.validite(false)
      boutonConstruire.disabled = true
      return false
    }
    alphabet.saisie.removeAttribute('aria-invalid')
    alphabet.retour.replaceChildren()

    const resultatExpression = validerExpression(expression.saisie.value, resultatAlphabet.symboles)
    if (!resultatExpression.ok) {
      afficherErreur(expression.retour, expression.saisie, resultatExpression.erreur, expression.saisie.value)
      entree.validite(false)
      boutonConstruire.disabled = true
      return false
    }
    expression.saisie.removeAttribute('aria-invalid')
    expression.retour.replaceChildren(creerMessage('succes', 'Expression valide'))
    entree.validite(true)
    boutonConstruire.disabled = false
    return true
  }

  let temporisation: number | undefined
  const actualiser = (immediat = false): void => {
    entree.changer(alphabet.saisie.value, expression.saisie.value)
    window.clearTimeout(temporisation)
    if (immediat) valider()
    else temporisation = window.setTimeout(valider, 180)
  }
  alphabet.saisie.addEventListener('input', () => actualiser())
  expression.saisie.addEventListener('input', () => actualiser())
  formulaire.addEventListener('submit', (event) => {
    event.preventDefault()
    window.clearTimeout(temporisation)
    if (valider()) entree.construire()
  })
  valider()
  return ecran
}
