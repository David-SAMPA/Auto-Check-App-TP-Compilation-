import type { Automate, EtatId } from '../../model/types'

export interface Position {
  x: number
  y: number
}

export const RAYON_ETAT = 22
export const ECART_COUCHES = 130
export const ECART_COUCHES_AFN = 104
export const ECART_LIGNES = 100

// AFD : couches par parcours en largeur depuis l'état initial.
function couchesEnLargeur(auto: Automate): Map<EtatId, number> {
  const couches = new Map<EtatId, number>([[auto.initial, 0]])
  const file = [auto.initial]
  while (file.length > 0) {
    const courant = file.shift()
    if (courant === undefined) continue
    const profondeur = couches.get(courant) ?? 0
    for (const transition of auto.transitions) {
      if (transition.de !== courant || couches.has(transition.vers)) continue
      couches.set(transition.vers, profondeur + 1)
      file.push(transition.vers)
    }
  }
  return couches
}

// AFN-ε (Thompson) : plus long chemin après retrait des arcs retour, ce qui redonne la disposition du cours.
function couchesPlusLongChemin(auto: Automate): Map<EtatId, number> {
  const successeurs = new Map<EtatId, EtatId[]>()
  for (const etat of auto.etats) successeurs.set(etat.id, [])
  for (const transition of auto.transitions) {
    if (transition.de !== transition.vers) successeurs.get(transition.de)?.push(transition.vers)
  }
  const arcsRetour = new Set<string>()
  const ordre: EtatId[] = []
  const etat = new Map<EtatId, 'en-cours' | 'fini'>()
  const visiter = (depart: EtatId): void => {
    const pile: { id: EtatId; index: number }[] = [{ id: depart, index: 0 }]
    etat.set(depart, 'en-cours')
    while (pile.length > 0) {
      const sommet = pile[pile.length - 1]
      if (!sommet) break
      const voisins = successeurs.get(sommet.id) ?? []
      if (sommet.index < voisins.length) {
        const voisin = voisins[sommet.index] ?? sommet.id
        sommet.index += 1
        const statut = etat.get(voisin)
        if (statut === 'en-cours') arcsRetour.add(`${sommet.id}>${voisin}`)
        else if (statut === undefined) {
          etat.set(voisin, 'en-cours')
          pile.push({ id: voisin, index: 0 })
        }
      } else {
        etat.set(sommet.id, 'fini')
        ordre.push(sommet.id)
        pile.pop()
      }
    }
  }
  visiter(auto.initial)
  const couches = new Map<EtatId, number>([[auto.initial, 0]])
  for (const id of ordre.reverse()) {
    const profondeur = couches.get(id)
    if (profondeur === undefined) continue
    for (const voisin of successeurs.get(id) ?? []) {
      if (arcsRetour.has(`${id}>${voisin}`)) continue
      couches.set(voisin, Math.max(couches.get(voisin) ?? 0, profondeur + 1))
    }
  }
  return couches
}

export function calculerCouches(auto: Automate): Map<EtatId, number> {
  const couches = auto.type === 'AFN-ε' ? couchesPlusLongChemin(auto) : couchesEnLargeur(auto)
  const profondeurMax = Math.max(0, ...couches.values())
  for (const etat of auto.etats) {
    if (!couches.has(etat.id)) couches.set(etat.id, profondeurMax + 1)
  }
  return couches
}

// Positions : une colonne par couche, états d'une même couche centrés sur la ligne principale (puits en dernier).
export function calculerPositions(auto: Automate): Map<EtatId, Position> {
  const couches = calculerCouches(auto)
  const groupes = new Map<number, EtatId[]>()
  for (const etat of auto.etats) {
    const couche = couches.get(etat.id) ?? 0
    groupes.set(couche, [...(groupes.get(couche) ?? []), etat.id])
  }
  const estPuits = (id: EtatId): boolean => Boolean(auto.etats.find((etat) => etat.id === id)?.estPuits)
  const positions = new Map<EtatId, Position>()
  for (const [couche, ids] of groupes) {
    const tries = [...ids].sort((a, b) => Number(estPuits(a)) - Number(estPuits(b)) || a - b)
    tries.forEach((id, index) => positions.set(id, {
      x: couche * (auto.type === 'AFN-ε' ? ECART_COUCHES_AFN : ECART_COUCHES),
      y: (index - (tries.length - 1) / 2) * ECART_LIGNES,
    }))
  }
  return positions
}
