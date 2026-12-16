import { element } from '../utils/dom'

export type ElementLegende = 'initial' | 'final' | 'puits' | 'epsilon' | 'chemin' | 'impasse'

const TEXTES: Record<ElementLegende, string> = {
  initial: 'État initial (flèche d’entrée)',
  final: 'État final (double cercle)',
  puits: 'État puits (sans issue)',
  epsilon: 'Transition ε (spontanée)',
  chemin: 'Chemin du mot',
  impasse: 'Lettre qui bloque',
}

export function creerLegende(elements: ElementLegende[]): HTMLElement {
  const legende = element('ul', { classe: 'legende', attributs: { 'aria-label': 'Légende du dessin' } })
  for (const cle of elements) {
    const ligne = element('li')
    ligne.append(element('span', { classe: `legende-echantillon legende-${cle}`, attributs: { 'aria-hidden': 'true' } }), element('span', { texte: TEXTES[cle] }))
    legende.append(ligne)
  }
  return legende
}
