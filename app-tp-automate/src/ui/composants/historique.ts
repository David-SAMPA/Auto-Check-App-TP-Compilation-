import type { EntreeHistorique } from '../../state/appState'
import { element } from '../utils/dom'
import { formaterMot } from '../utils/format'

export function creerHistorique(historique: EntreeHistorique[], retester: (mot: string) => void): HTMLElement {
  const section = element('section', { classe: 'carte historique', attributs: { 'aria-labelledby': 'historique-titre' } })
  const entete = element('div', { classe: 'carte-entete' })
  entete.append(element('h2', { classe: 'carte-titre', texte: 'Historique', attributs: { id: 'historique-titre' } }))
  if (historique.length > 0) {
    const acceptes = historique.filter((entree) => entree.accepte).length
    entete.append(element('span', { classe: 'badge', texte: `${acceptes} acceptés · ${historique.length - acceptes} refusés` }))
  }
  section.append(entete)
  if (historique.length === 0) {
    section.append(element('p', { classe: 'texte-discret', texte: 'Les mots testés apparaîtront ici. Un clic sur un mot le reteste.' }))
    return section
  }
  const liste = element('ul', { classe: 'liste-historique' })
  for (const entree of historique) {
    const ligne = element('li')
    const bouton = element('button', {
      classe: `historique-entree ${entree.accepte ? 'accepte' : 'refuse'}`,
      attributs: { type: 'button', 'aria-label': `Retester ${entree.mot || 'le mot vide'} (${entree.accepte ? 'accepté' : 'refusé'})` },
    })
    bouton.append(
      element('span', { classe: 'historique-icone', texte: entree.accepte ? '✓' : '✗', attributs: { 'aria-hidden': 'true' } }),
      element('code', { texte: formaterMot(entree.mot) }),
      element('span', { classe: 'historique-statut', texte: entree.accepte ? 'accepté' : 'refusé' }),
    )
    bouton.addEventListener('click', () => retester(entree.mot))
    ligne.append(bouton)
    liste.append(ligne)
  }
  section.append(liste)
  return section
}
