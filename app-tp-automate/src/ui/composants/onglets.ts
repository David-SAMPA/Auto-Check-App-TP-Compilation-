import type { VueAutomate } from '../../state/appState'
import { element } from '../utils/dom'
import { pluriel } from '../utils/format'

export interface DescriptionOnglet {
  vue: VueAutomate
  methode: string
  etats: number
}

// Onglets AFN-ε / AFD / AFD minimal présentés comme les étapes de la chaîne de construction.
export function creerOnglets(
  onglets: DescriptionOnglet[],
  active: VueAutomate,
  changer: (vue: VueAutomate) => void,
): HTMLElement {
  const nav = element('div', { classe: 'onglets', attributs: { role: 'tablist', 'aria-label': 'Choisir l’automate affiché' } })
  onglets.forEach((onglet, index) => {
    const bouton = element('button', {
      classe: 'onglet',
      attributs: {
        type: 'button', role: 'tab', id: `onglet-${index}`, 'aria-controls': 'panneau-automate',
        'aria-selected': String(active === onglet.vue), tabindex: active === onglet.vue ? '0' : '-1',
      },
    })
    bouton.append(
      element('span', { classe: 'onglet-numero', texte: String(index + 1), attributs: { 'aria-hidden': 'true' } }),
      element('span', { classe: 'onglet-titre', texte: onglet.vue }),
      element('span', { classe: 'onglet-detail', texte: `${pluriel(onglet.etats, 'état')} · ${onglet.methode}` }),
    )
    bouton.addEventListener('click', () => changer(onglet.vue))
    bouton.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
      event.preventDefault()
      const cible = event.key === 'Home' ? 0
        : event.key === 'End' ? onglets.length - 1
          : (index + (event.key === 'ArrowRight' ? 1 : onglets.length - 1)) % onglets.length
      const prochain = onglets[cible]
      if (prochain) changer(prochain.vue)
      requestAnimationFrame(() => document.getElementById(`onglet-${cible}`)?.focus())
    })
    nav.append(bouton)
  })
  return nav
}
