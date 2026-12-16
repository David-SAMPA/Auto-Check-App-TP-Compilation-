import { element } from '../utils/dom'

export type NumeroEtape = 1 | 2 | 3

const ETAPES: { id: NumeroEtape; label: string }[] = [
  { id: 1, label: 'Langage' },
  { id: 2, label: 'Automates' },
  { id: 3, label: 'Test' },
]

// Barre d'étapes : active, terminée ou verrouillée (une étape n'est accessible que si les précédentes sont valides).
export function creerStepper(
  etapeActive: NumeroEtape,
  accessible: (etape: NumeroEtape) => boolean,
  naviguer: (etape: NumeroEtape) => void,
): HTMLElement {
  const nav = element('nav', { classe: 'stepper', attributs: { 'aria-label': 'Étapes du parcours' } })
  const liste = element('ol', { classe: 'stepper-liste' })
  for (const etape of ETAPES) {
    const ouverte = accessible(etape.id)
    const statut = etape.id === etapeActive ? 'actif' : etape.id < etapeActive ? 'termine' : ouverte ? 'disponible' : 'verrouille'
    const item = element('li', { classe: `stepper-item ${statut}` })
    const boutonEtape = element('button', {
      classe: 'stepper-bouton',
      attributs: {
        type: 'button',
        ...(etape.id === etapeActive ? { 'aria-current': 'step' } : {}),
        'aria-label': `Étape ${etape.id} : ${etape.label}${statut === 'termine' ? ' (terminée)' : statut === 'verrouille' ? ' (verrouillée)' : ''}`,
      },
    })
    boutonEtape.disabled = !ouverte || etape.id === etapeActive
    boutonEtape.append(
      element('span', { classe: 'stepper-pastille', texte: statut === 'termine' ? '✓' : String(etape.id), attributs: { 'aria-hidden': 'true' } }),
      element('span', { classe: 'stepper-libelle', texte: etape.label }),
    )
    boutonEtape.addEventListener('click', () => naviguer(etape.id))
    item.append(boutonEtape)
    liste.append(item)
  }
  nav.append(liste)
  return nav
}
