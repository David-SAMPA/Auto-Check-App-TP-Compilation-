import type { Automate, EtatId } from '../../model/types'

export function formaterEnsemble(valeurs: string[]): string {
  return `{ ${valeurs.join(', ')} }`
}

export function formaterMot(mot: string): string {
  return mot.length > 0 ? mot : 'ε'
}

export function nomEtatAffiche(auto: Automate, id: EtatId): string {
  return auto.etats.find((etat) => etat.id === id)?.nom ?? String(id)
}

export function ordinal(rang: number): string {
  return rang === 1 ? '1re' : `${rang}e`
}

export function pluriel(nombre: number, singulier: string, plurielForme = `${singulier}s`): string {
  return `${nombre} ${nombre > 1 ? plurielForme : singulier}`
}

export function listeEnFrancais(elements: string[]): string {
  if (elements.length <= 1) return elements.join('')
  return `${elements.slice(0, -1).join(', ')} et ${elements.at(-1) ?? ''}`
}
