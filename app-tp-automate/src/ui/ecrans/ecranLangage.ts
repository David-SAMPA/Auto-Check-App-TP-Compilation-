import { validerAlphabet, validerExpression } from '../../regex/validateur'
import { versPostfixe } from '../../regex/postfixe'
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

const EXEMPLES: { expression: string; alphabet: string; description: string }[] = [
  { expression: '(a|b)*abb', alphabet: 'a, b', description: 'Mots qui se terminent par abb (exemple du cours)' },
  { expression: 'a*b', alphabet: 'a, b', description: 'Autant de a que voulu, puis un seul b' },
  { expression: '(ab)*', alphabet: 'a, b', description: 'Répétitions de ab, y compris le mot vide' },
  { expression: 'a+b?', alphabet: 'a, b', description: 'Au moins un a, puis un b facultatif' },
  { expression: '(0|1)*1', alphabet: '0, 1', description: 'Nombres binaires impairs' },
  { expression: 'a*bc+', alphabet: 'a, b, c', description: 'Des a, un b, puis au moins un c' },
  { expression: 'ab', alphabet: 'a, b', description: 'Un seul mot : ab (l’AFD sera complété)' },
]

const SYNTAXE: [string, string, string][] = [
  ['a', 'un symbole de l’alphabet', 'a'],
  ['ε', 'le mot vide', 'a|ε'],
  ['rs', 'concaténation : r puis s', 'ab'],
  ['r|s', 'union : r ou s', 'a|b'],
  ['r*', 'zéro, une ou plusieurs fois', 'a*'],
  ['r+', 'une fois ou plus', 'a+'],
  ['r?', 'zéro ou une fois (optionnel)', 'b?'],
  ['( )', 'groupement', '(ab)*'],
]

const INSERTIONS = ['|', '*', '+', '?', '(', ')', 'ε']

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
    element('p', { classe: 'champ-aide', texte: aide, attributs: { id: `${id}-aide` } }),
    saisie,
    retour,
  )
  return { conteneur, saisie, retour }
}

export function creerEcranLangage(entree: EntreeLangage): HTMLElement {
  const ecran = element('section', { classe: 'ecran ecran-langage', attributs: { 'aria-labelledby': 'titre-langage' } })
  const entete = element('header', { classe: 'entete-ecran' })
  entete.append(
    element('p', { classe: 'surtitre', texte: 'Étape 1 sur 3 · Langage' }),
    element('h1', { texte: 'Définissez votre langage', attributs: { id: 'titre-langage' } }),
    element('p', {
      classe: 'chapeau',
      texte: 'Choisissez les symboles autorisés, puis décrivez les mots à reconnaître par une expression régulière. Auto-Check vérifie la saisie en direct, puis construit les automates du cours : Thompson, déterminisation et minimisation.',
    }),
  )

  const grille = element('div', { classe: 'grille-langage' })
  const formulaire = element('form', { classe: 'carte formulaire-langage', attributs: { id: 'form-langage', novalidate: 'true' } })
  const alphabet = champ('champ-alphabet', 'Alphabet Σ', entree.alphabet, 'a, b',
    'Les symboles autorisés, d’un caractère chacun, séparés par une virgule ou un espace.')
  const expression = champ('champ-expression', 'Expression régulière', entree.expression, '(a|b)*abb',
    'Décrivez la forme des mots acceptés. Les espaces sont ignorés.')

  const barreInsertion = element('div', { classe: 'barre-insertion', attributs: { role: 'group', 'aria-label': 'Insérer un opérateur dans l’expression' } })
  barreInsertion.append(element('span', { classe: 'texte-discret', texte: 'Insérer :' }))
  for (const operateur of INSERTIONS) {
    const bouton = element('button', {
      classe: 'bouton-jeton police-mono', texte: operateur,
      attributs: { type: 'button', 'aria-label': `Insérer ${operateur === 'ε' ? 'le mot vide ε' : operateur}` },
    })
    bouton.addEventListener('click', () => {
      const saisie = expression.saisie
      const debut = saisie.selectionStart ?? saisie.value.length
      const fin = saisie.selectionEnd ?? saisie.value.length
      saisie.value = saisie.value.slice(0, debut) + operateur + saisie.value.slice(fin)
      saisie.focus()
      saisie.setSelectionRange(debut + operateur.length, debut + operateur.length)
      actualiser()
    })
    barreInsertion.append(bouton)
  }
  expression.conteneur.insertBefore(barreInsertion, expression.retour)

  const actions = element('div', { classe: 'actions-formulaire' })
  const boutonValider = element('button', { classe: 'bouton bouton-secondaire', texte: 'Vérifier l’expression', attributs: { type: 'button' } })
  const boutonConstruire = element('button', { classe: 'bouton bouton-primaire', texte: 'Construire l’automate', attributs: { type: 'submit' } })
  actions.append(boutonValider, boutonConstruire)
  formulaire.append(alphabet.conteneur, expression.conteneur, actions)

  const colonneAide = element('aside', { classe: 'colonne-aide', attributs: { 'aria-label': 'Aide et exemples' } })
  const carteExemples = element('section', { classe: 'carte', attributs: { 'aria-labelledby': 'titre-exemples' } })
  carteExemples.append(
    element('h2', { classe: 'carte-titre', texte: 'Exemples prêts à l’emploi', attributs: { id: 'titre-exemples' } }),
    element('p', { classe: 'texte-discret', texte: 'Un clic remplit l’alphabet et l’expression.' }),
  )
  const listeExemples = element('ul', { classe: 'liste-exemples' })
  for (const exemple of EXEMPLES) {
    const item = element('li')
    const bouton = element('button', { classe: 'exemple', attributs: { type: 'button' } })
    bouton.append(
      element('code', { classe: 'exemple-expression', texte: exemple.expression }),
      element('span', { classe: 'exemple-description', texte: exemple.description }),
      element('span', { classe: 'exemple-alphabet', texte: `Σ = { ${exemple.alphabet} }` }),
    )
    bouton.addEventListener('click', () => {
      alphabet.saisie.value = exemple.alphabet
      expression.saisie.value = exemple.expression
      actualiser(true)
      expression.saisie.focus()
    })
    item.append(bouton)
    listeExemples.append(item)
  }
  carteExemples.append(listeExemples)

  const carteSyntaxe = element('details', { classe: 'carte rappel-syntaxe' })
  carteSyntaxe.open = window.matchMedia('(min-width: 1024px)').matches
  carteSyntaxe.append(element('summary', { classe: 'carte-titre', texte: 'Rappel de la syntaxe' }))
  const tableSyntaxe = element('table', { classe: 'table-syntaxe' })
  const corps = element('tbody')
  for (const [forme, sens, exemple] of SYNTAXE) {
    const ligne = element('tr')
    ligne.append(
      element('th', { classe: 'police-mono', texte: forme, attributs: { scope: 'row' } }),
      element('td', { texte: sens }),
      element('td', { classe: 'police-mono texte-discret', texte: exemple }),
    )
    corps.append(ligne)
  }
  tableSyntaxe.append(corps)
  carteSyntaxe.append(
    tableSyntaxe,
    element('p', { classe: 'note', texte: 'Priorité : * + ? avant la concaténation, avant |. Ainsi ab* signifie a(b*), et non (ab)*.' }),
  )
  colonneAide.append(carteExemples, carteSyntaxe)
  grille.append(formulaire, colonneAide)
  ecran.append(entete, grille)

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
      expression.retour.replaceChildren(creerMessage('info', 'Corrigez d’abord l’alphabet : l’expression sera vérifiée ensuite.'))
      entree.validite(false)
      boutonConstruire.disabled = true
      return false
    }
    alphabet.saisie.removeAttribute('aria-invalid')
    const symboles = element('div', { classe: 'symboles-alphabet' })
    symboles.append(element('span', { classe: 'texte-discret', texte: `Σ contient ${resultatAlphabet.symboles.length} symbole${resultatAlphabet.symboles.length > 1 ? 's' : ''} :` }))
    for (const symbole of resultatAlphabet.symboles) symboles.append(element('code', { classe: 'jeton', texte: symbole }))
    alphabet.retour.replaceChildren(symboles)

    const resultatExpression = validerExpression(expression.saisie.value, resultatAlphabet.symboles)
    if (!resultatExpression.ok) {
      afficherErreur(expression.retour, expression.saisie, resultatExpression.erreur, expression.saisie.value)
      entree.validite(false)
      boutonConstruire.disabled = true
      return false
    }
    expression.saisie.removeAttribute('aria-invalid')
    const succes = creerMessage('succes', 'Expression valide', undefined)
    const postfixe = element('p', { classe: 'detail-postfixe' })
    postfixe.append(
      element('span', { classe: 'texte-discret', texte: 'Forme postfixée (le point note la concaténation) : ' }),
      element('code', { texte: versPostfixe(resultatExpression.ast) }),
    )
    succes.querySelector('.message-contenu')?.append(postfixe)
    expression.retour.replaceChildren(succes)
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
  boutonValider.addEventListener('click', () => {
    window.clearTimeout(temporisation)
    valider()
  })
  formulaire.addEventListener('submit', (event) => {
    event.preventDefault()
    window.clearTimeout(temporisation)
    if (valider()) entree.construire()
  })
  valider()
  return ecran
}
