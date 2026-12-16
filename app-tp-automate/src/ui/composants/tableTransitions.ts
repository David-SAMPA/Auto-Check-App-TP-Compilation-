import type { Automate } from '../../model/types'
import { element } from '../utils/dom'
import { formaterEnsemble } from '../utils/format'

export interface OptionsTable {
  composition?: boolean
  legende?: string
}

// Table de transitions δ : → devant l'état initial, * devant les états finaux.
export function creerTableTransitions(auto: Automate, options: OptionsTable = {}): HTMLElement {
  const cadre = element('div', {
    classe: 'table-scroll',
    attributs: { tabindex: '0', role: 'region', 'aria-label': `Table de transitions de l’automate ${auto.type}` },
  })
  const table = element('table', { classe: 'table-transitions' })
  if (options.legende) table.append(element('caption', { classe: 'visuellement-cache', texte: options.legende }))
  const entete = element('thead')
  const ligneEntete = element('tr')
  ligneEntete.append(element('th', { texte: 'δ', attributs: { scope: 'col' } }))
  const symboles = auto.type === 'AFN-ε' ? [...auto.alphabet, 'ε'] : auto.alphabet
  for (const symbole of symboles) {
    ligneEntete.append(element('th', { classe: symbole === 'ε' ? 'colonne-epsilon' : '', texte: symbole, attributs: { scope: 'col' } }))
  }
  if (options.composition) ligneEntete.append(element('th', { classe: 'colonne-composition', texte: 'Contenu', attributs: { scope: 'col' } }))
  entete.append(ligneEntete)
  table.append(entete)
  const corps = element('tbody')
  for (const etat of auto.etats) {
    const initial = etat.id === auto.initial
    const final = auto.finaux.includes(etat.id)
    const ligne = element('tr', {
      classe: [initial ? 'ligne-initiale' : '', final ? 'ligne-finale' : '', etat.estPuits ? 'ligne-puits' : ''].filter(Boolean).join(' '),
    })
    const entetLigne = element('th', { attributs: { scope: 'row' } })
    const marqueurs = element('span', { classe: 'marqueurs-etat', attributs: { 'aria-hidden': 'true' } })
    marqueurs.textContent = `${initial ? '→' : ''}${final ? '*' : ''}`
    const description = [initial ? 'initial' : '', final ? 'final' : '', etat.estPuits ? 'puits' : ''].filter(Boolean).join(', ')
    entetLigne.append(marqueurs, element('span', { classe: 'nom-etat-table', texte: etat.nom }))
    if (description) entetLigne.append(element('span', { classe: 'visuellement-cache', texte: ` (${description})` }))
    ligne.append(entetLigne)
    for (const symbole of symboles) {
      const cibles = auto.transitions
        .filter((transition) => transition.de === etat.id && transition.symbole === symbole)
        .map((transition) => auto.etats.find((elementEtat) => elementEtat.id === transition.vers)?.nom ?? String(transition.vers))
      ligne.append(element('td', {
        classe: cibles.length === 0 ? 'cellule-vide' : '',
        texte: cibles.length === 0 ? '—' : auto.type === 'AFN-ε' && cibles.length > 1 ? formaterEnsemble(cibles) : cibles.join(', '),
      }))
    }
    if (options.composition) {
      ligne.append(element('td', { classe: 'cellule-composition', texte: etat.contenu ? formaterEnsemble(etat.contenu) : '∅' }))
    }
    corps.append(ligne)
  }
  table.append(corps)
  cadre.append(table)
  return cadre
}
