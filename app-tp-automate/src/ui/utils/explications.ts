import { suffixeLePlusCourt, type Diagnostic, type OperationCorrection } from '../../algo/reconnaissance/diagnostic'
import type { Automate } from '../../model/types'
import { formaterMot, listeEnFrancais, nomEtatAffiche, ordinal, pluriel } from './format'

// Textes pédagogiques construits à partir d'un diagnostic (fonctions pures, testées sans DOM).

export interface Suggestion {
  titre: string
  detail: string
  mot: string
}

export interface Explication {
  resume: string
  pourquoi: string[]
  suggestions: Suggestion[]
}

const guillemets = (texte: string): string => `« ${texte} »`

export function decrireOperation(operation: OperationCorrection, longueurMot: number): string {
  switch (operation.type) {
    case 'ajouter':
      if (operation.apres === 0) return `ajouter ${guillemets(operation.symbole)} au début`
      if (operation.apres === longueurMot) return `ajouter ${guillemets(operation.symbole)} à la fin`
      return `ajouter ${guillemets(operation.symbole)} après la ${ordinal(operation.apres)} lettre`
    case 'supprimer':
      return `supprimer la ${ordinal(operation.position)} lettre (${guillemets(operation.symbole)})`
    case 'remplacer':
      return `remplacer la ${ordinal(operation.position)} lettre ${guillemets(operation.ancien)} par ${guillemets(operation.nouveau)}`
  }
}

function majuscule(texte: string): string {
  return texte.charAt(0).toUpperCase() + texte.slice(1)
}

export function expliquerVerdict(auto: Automate, mot: string, diagnostic: Diagnostic): Explication {
  const nom = (id: number): string => nomEtatAffiche(auto, id)
  const finaux = auto.finaux.map(nom)
  const listeFinaux = finaux.length > 0 ? listeEnFrancais(finaux) : 'aucun'
  const lettres = [...mot]
  const arrivee = nom(diagnostic.etatArrivee)

  if (diagnostic.accepte) {
    return {
      resume: `La lecture se termine dans ${arrivee}, qui est un état final.`,
      pourquoi: [
        lettres.length === 0
          ? `Le mot vide ne lit aucune lettre : l’automate reste dans son état initial ${arrivee}.`
          : `L’automate lit les ${pluriel(lettres.length, 'lettre')} du mot, une par une, en suivant une flèche à chaque fois.`,
        `Il s’arrête dans ${arrivee}, qui est un état final (double cercle) : le mot appartient au langage.`,
      ],
      suggestions: [],
    }
  }

  if (diagnostic.cause === 'langage-vide') {
    return {
      resume: 'Ce langage ne contient aucun mot.',
      pourquoi: ['Aucun état final n’est accessible depuis l’état initial : aucun mot ne peut être accepté.'],
      suggestions: [],
    }
  }

  const pourquoi: string[] = []
  const suggestions: Suggestion[] = []
  let resume: string

  if (diagnostic.cause === 'impasse' && diagnostic.impasse) {
    const { position, symbole, etatAvant, etatApres, symbolesPossibles } = diagnostic.impasse
    const debut = lettres.slice(0, position - 1).join('')
    const puits = auto.etats.find((etat) => etat.id === etatApres)?.estPuits
    resume = `Bloqué à la ${ordinal(position)} lettre ${guillemets(symbole)} : l’automate entre dans un état sans issue.`
    if (position > 1) pourquoi.push(`Le début ${guillemets(debut)} est lu sans problème : l’automate arrive dans ${nom(etatAvant)}.`)
    pourquoi.push(`À la ${ordinal(position)} lettre, ${guillemets(symbole)}, il passe de ${nom(etatAvant)} à ${nom(etatApres)}.`)
    pourquoi.push(puits
      ? `${nom(etatApres)} est l’état puits : il boucle sur lui-même et aucune flèche n’en sort. Quelle que soit la suite du mot, il ne pourra plus atteindre un état final (${listeFinaux}).`
      : `Depuis ${nom(etatApres)}, aucun chemin ne mène à un état final (${listeFinaux}) : quelle que soit la suite, le mot ne pourra plus être accepté.`)
    if (symbolesPossibles.length > 0) {
      pourquoi.push(`Depuis ${nom(etatAvant)}, seule${symbolesPossibles.length > 1 ? 's' : ''} ${listeEnFrancais(symbolesPossibles.map(guillemets))} permet${symbolesPossibles.length > 1 ? 'tent' : ''} de continuer vers un état final.`)
    } else {
      pourquoi.push(`${nom(etatAvant)} est un état final : le mot ${guillemets(formaterMot(debut))} serait accepté s’il s’arrêtait là, mais aucune lettre ne peut le prolonger.`)
    }
    const fin = suffixeLePlusCourt(auto, etatAvant)
    if (fin !== null) {
      suggestions.push({
        titre: 'Garder le début et le terminer autrement',
        detail: fin.length > 0
          ? `Conservez ${guillemets(formaterMot(debut))} puis terminez par ${guillemets(fin)}.`
          : `Arrêtez le mot juste avant la ${ordinal(position)} lettre.`,
        mot: debut + fin,
      })
    }
  } else {
    resume = `La lecture se termine dans ${arrivee}, qui n’est pas un état final.`
    pourquoi.push(lettres.length === 0
      ? `Le mot vide ne lit aucune lettre : l’automate reste dans son état initial ${arrivee}.`
      : `L’automate lit les ${pluriel(lettres.length, 'lettre')} du mot sans blocage et s’arrête dans ${arrivee}.`)
    pourquoi.push(`Or ${arrivee} n’est pas un état final (état${finaux.length > 1 ? 's' : ''} final${finaux.length > 1 ? 's' : ''} : ${listeFinaux}). Un mot n’est accepté que si sa lecture se termine dans un état final.`)
    if (diagnostic.suffixeMinimal) {
      pourquoi.push(`Il manque la fin du mot : depuis ${arrivee}, il faut encore lire au moins ${guillemets(diagnostic.suffixeMinimal)} pour atteindre un état final.`)
      suggestions.push({
        titre: 'Compléter le mot',
        detail: `Ajoutez ${guillemets(diagnostic.suffixeMinimal)} à la fin.`,
        mot: mot + diagnostic.suffixeMinimal,
      })
    }
  }

  if (diagnostic.correction) {
    const { operations, mot: corrige } = diagnostic.correction
    const modifications = operations.map((operation) => decrireOperation(operation, lettres.length))
    const titre = `Correction la plus proche (${pluriel(operations.length, 'modification')})`
    const detail = `${majuscule(listeEnFrancais(modifications))}.`
    const existante = suggestions.findIndex((suggestion) => suggestion.mot === corrige)
    if (existante >= 0) suggestions.splice(existante, 1)
    suggestions.unshift({ titre, detail, mot: corrige })
  }

  return { resume, pourquoi, suggestions }
}
