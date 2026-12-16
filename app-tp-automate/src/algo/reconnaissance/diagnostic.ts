import { tableDeterministe } from '../../model/automate'
import type { Automate, EtatId, Symbole } from '../../model/types'

// Opérations d'édition proposées pour transformer un mot refusé en mot accepté.
// Positions : 1 = première lettre du mot d'origine ; pour un ajout, `apres` = nombre de lettres d'origine avant l'ajout.
export type OperationCorrection =
  | { type: 'ajouter'; apres: number; symbole: Symbole }
  | { type: 'supprimer'; position: number; symbole: Symbole }
  | { type: 'remplacer'; position: number; ancien: Symbole; nouveau: Symbole }

export interface Correction {
  mot: string
  operations: OperationCorrection[]
}

export interface Impasse {
  position: number
  symbole: Symbole
  etatAvant: EtatId
  etatApres: EtatId
  symbolesPossibles: Symbole[]
}

export type CauseVerdict = 'accepte' | 'fin-non-finale' | 'impasse' | 'langage-vide'

export interface Diagnostic {
  accepte: boolean
  cause: CauseVerdict
  etats: EtatId[]
  etatArrivee: EtatId
  impasse: Impasse | null
  suffixeMinimal: string | null
  correction: Correction | null
}

export interface SymboleInconnu {
  symbole: string
  position: number
}

export function symbolesHorsAlphabet(mot: string, alphabet: Symbole[]): SymboleInconnu[] {
  return [...mot].flatMap((symbole, index) => (alphabet.includes(symbole) ? [] : [{ symbole, position: index + 1 }]))
}

// États depuis lesquels un état final reste atteignable (états « vivants »).
export function etatsVivants(auto: Automate): Set<EtatId> {
  const vivants = new Set<EtatId>(auto.finaux)
  const file = [...auto.finaux]
  while (file.length > 0) {
    const courant = file.shift()
    if (courant === undefined) break
    for (const transition of auto.transitions) {
      if (transition.vers === courant && !vivants.has(transition.de)) {
        vivants.add(transition.de)
        file.push(transition.de)
      }
    }
  }
  return vivants
}

// Plus court mot (ordre de l'alphabet en cas d'égalité) qui mène de `depuis` à un état final.
export function suffixeLePlusCourt(auto: Automate, depuis: EtatId): string | null {
  const table = tableDeterministe(auto)
  const vus = new Map<EtatId, string>([[depuis, '']])
  const file = [depuis]
  while (file.length > 0) {
    const courant = file.shift()
    if (courant === undefined) break
    const chemin = vus.get(courant) ?? ''
    if (auto.finaux.includes(courant)) return chemin
    for (const symbole of auto.alphabet) {
      const suivant = table.get(courant)?.get(symbole)
      if (suivant !== undefined && !vus.has(suivant)) {
        vus.set(suivant, chemin + symbole)
        file.push(suivant)
      }
    }
  }
  return null
}

// Premiers mots acceptés, du plus court au plus long (ordre de l'alphabet à longueur égale).
export function motsAcceptes(auto: Automate, nombre = 6, longueurMax = 10): string[] {
  const table = tableDeterministe(auto)
  const vivants = etatsVivants(auto)
  const resultat: string[] = []
  let niveau: { etat: EtatId; mot: string }[] = vivants.has(auto.initial) ? [{ etat: auto.initial, mot: '' }] : []
  for (let longueur = 0; longueur <= longueurMax && niveau.length > 0; longueur += 1) {
    for (const { etat, mot } of niveau) {
      if (auto.finaux.includes(etat)) resultat.push(mot)
      if (resultat.length >= nombre) return resultat
    }
    const suivant: { etat: EtatId; mot: string }[] = []
    for (const { etat, mot } of niveau) {
      for (const symbole of auto.alphabet) {
        const cible = table.get(etat)?.get(symbole)
        if (cible !== undefined && vivants.has(cible)) suivant.push({ etat: cible, mot: mot + symbole })
      }
      if (suivant.length > 4000) break
    }
    niveau = suivant
  }
  return resultat
}

interface Precedent {
  cle: string
  operation: OperationCorrection | null
  symbole: Symbole | null
}

// Mot accepté le plus proche (distance d'édition minimale) : parcours 0-1 sur les couples (état, lettres lues).
export function corrigerMot(auto: Automate, mot: string): Correction | null {
  const table = tableDeterministe(auto)
  const vivants = etatsVivants(auto)
  if (!vivants.has(auto.initial)) return null
  const lettres = [...mot]
  const n = lettres.length
  const cle = (etat: EtatId, index: number): string => `${etat}:${index}`
  const distance = new Map<string, number>([[cle(auto.initial, 0), 0]])
  const precedents = new Map<string, Precedent>()
  const paquets: { etat: EtatId; index: number }[][] = [[{ etat: auto.initial, index: 0 }]]
  const limite = n + auto.etats.length + 2

  const relacher = (
    depuis: string, etat: EtatId, index: number, cout: number,
    operation: OperationCorrection | null, symbole: Symbole | null,
  ): void => {
    if (!vivants.has(etat)) return
    const cible = cle(etat, index)
    if ((distance.get(cible) ?? Infinity) <= cout) return
    distance.set(cible, cout)
    precedents.set(cible, { cle: depuis, operation, symbole })
    while (paquets.length <= cout) paquets.push([])
    paquets[cout]?.push({ etat, index })
  }

  for (let cout = 0; cout < paquets.length && cout <= limite; cout += 1) {
    const paquet = paquets[cout] ?? []
    for (let k = 0; k < paquet.length; k += 1) {
      const noeud = paquet[k]
      if (!noeud) continue
      const courant = cle(noeud.etat, noeud.index)
      if (distance.get(courant) !== cout) continue
      if (noeud.index === n && auto.finaux.includes(noeud.etat)) {
        return reconstruire(courant, precedents)
      }
      const ligne = table.get(noeud.etat)
      const lettre = lettres[noeud.index]
      if (lettre !== undefined) {
        const garde = ligne?.get(lettre)
        if (garde !== undefined) relacher(courant, garde, noeud.index + 1, cout, null, lettre)
        for (const symbole of auto.alphabet) {
          const cible = ligne?.get(symbole)
          if (symbole !== lettre && cible !== undefined) {
            relacher(courant, cible, noeud.index + 1, cout + 1,
              { type: 'remplacer', position: noeud.index + 1, ancien: lettre, nouveau: symbole }, symbole)
          }
        }
        relacher(courant, noeud.etat, noeud.index + 1, cout + 1,
          { type: 'supprimer', position: noeud.index + 1, symbole: lettre }, null)
      }
      for (const symbole of auto.alphabet) {
        const cible = ligne?.get(symbole)
        if (cible !== undefined) {
          relacher(courant, cible, noeud.index, cout + 1, { type: 'ajouter', apres: noeud.index, symbole }, symbole)
        }
      }
    }
  }
  return null
}

function reconstruire(fin: string, precedents: Map<string, Precedent>): Correction {
  const operations: OperationCorrection[] = []
  const symboles: string[] = []
  let courant: string | undefined = fin
  while (courant !== undefined) {
    const precedent = precedents.get(courant)
    if (!precedent) break
    if (precedent.symbole !== null) symboles.push(precedent.symbole)
    if (precedent.operation) operations.push(precedent.operation)
    courant = precedent.cle
  }
  return { mot: symboles.reverse().join(''), operations: operations.reverse() }
}

// Explique le verdict d'un AFD complet : où et pourquoi le mot échoue, et comment le corriger.
export function diagnostiquer(auto: Automate, mot: string): Diagnostic {
  const table = tableDeterministe(auto)
  const vivants = etatsVivants(auto)
  const etats: EtatId[] = [auto.initial]
  let impasse: Impasse | null = null
  let etat = auto.initial
  const lettres = [...mot]
  for (let index = 0; index < lettres.length; index += 1) {
    const symbole = lettres[index] ?? ''
    const ligne = table.get(etat)
    const suivant = ligne?.get(symbole)
    if (suivant === undefined) throw new Error('Automate non complet')
    if (impasse === null && vivants.has(etat) && !vivants.has(suivant)) {
      impasse = {
        position: index + 1,
        symbole,
        etatAvant: etat,
        etatApres: suivant,
        symbolesPossibles: auto.alphabet.filter((candidat) => {
          const cible = ligne?.get(candidat)
          return cible !== undefined && vivants.has(cible)
        }),
      }
    }
    etat = suivant
    etats.push(etat)
  }
  const accepte = auto.finaux.includes(etat)
  if (accepte) {
    return { accepte, cause: 'accepte', etats, etatArrivee: etat, impasse: null, suffixeMinimal: null, correction: null }
  }
  if (!vivants.has(auto.initial)) {
    return { accepte, cause: 'langage-vide', etats, etatArrivee: etat, impasse: null, suffixeMinimal: null, correction: null }
  }
  return {
    accepte,
    cause: impasse ? 'impasse' : 'fin-non-finale',
    etats,
    etatArrivee: etat,
    impasse,
    suffixeMinimal: impasse ? null : suffixeLePlusCourt(auto, etat),
    correction: corrigerMot(auto, mot),
  }
}
