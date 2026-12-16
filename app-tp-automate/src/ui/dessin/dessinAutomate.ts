import type { Automate, EtatId, Transition } from '../../model/types'
import { formaterEnsemble } from '../utils/format'
import { svgElement } from '../utils/dom'
import { calculerCouches, calculerPositions, RAYON_ETAT, type Position } from './layout'

export interface OptionsDessin {
  chemin?: { etats: EtatId[]; transitions: Transition[] }
  etatCourant?: EtatId
  masquerPuits?: boolean
  arrivee?: { etat: EtatId; accepte: boolean }
  impasse?: Transition
}

interface Boite {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

let compteurDessins = 0

const cleTransition = (transition: Transition): string => `${transition.de}:${transition.symbole}:${transition.vers}`

function etendre(boite: Boite, x: number, y: number, marge = 0): void {
  boite.minX = Math.min(boite.minX, x - marge)
  boite.minY = Math.min(boite.minY, y - marge)
  boite.maxX = Math.max(boite.maxX, x + marge)
  boite.maxY = Math.max(boite.maxY, y + marge)
}

function unitaire(dx: number, dy: number): Position {
  const longueur = Math.hypot(dx, dy) || 1
  return { x: dx / longueur, y: dy / longueur }
}

const arrondi = (valeur: number): string => String(Math.round(valeur * 10) / 10)

export function dessinerAutomate(auto: Automate, options: OptionsDessin = {}): SVGSVGElement {
  const positions = calculerPositions(auto)
  const couches = calculerCouches(auto)
  const visibles = auto.etats.filter((etat) => !(options.masquerPuits && etat.estPuits))
  const idsVisibles = new Set(visibles.map((etat) => etat.id))
  const r = RAYON_ETAT
  const prefixe = `automate-${compteurDessins}`
  compteurDessins += 1
  const boite: Boite = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }

  const svg = svgElement('svg', {
    class: 'automate-svg',
    role: 'img',
    'aria-labelledby': `${prefixe}-titre ${prefixe}-desc`,
  })
  const titre = svgElement('title', { id: `${prefixe}-titre` })
  titre.textContent = `Dessin de l’automate ${auto.type}`
  const description = svgElement('desc', { id: `${prefixe}-desc` })
  const nomCourant = auto.etats.find((etat) => etat.id === options.etatCourant)?.nom
  description.textContent = `${auto.etats.length} états ; état initial ${auto.etats.find((etat) => etat.id === auto.initial)?.nom ?? ''} ; `
    + `état(s) final(aux) : ${auto.finaux.map((id) => auto.etats.find((etat) => etat.id === id)?.nom ?? '').join(', ') || 'aucun'}.`
    + (nomCourant ? ` État courant : ${nomCourant}.` : '')
  svg.append(titre, description)

  // Pointes de flèche de taille fixe (indépendantes de l'épaisseur du trait).
  const definitions = svgElement('defs')
  for (const variante of ['normal', 'chemin', 'impasse']) {
    const marqueur = svgElement('marker', {
      id: `${prefixe}-${variante}`, viewBox: '0 0 10 10', refX: '9', refY: '5',
      markerWidth: '10', markerHeight: '10', markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse',
    })
    marqueur.append(svgElement('path', { d: 'M 0 0.8 L 10 5 L 0 9.2 z', class: `pointe pointe-${variante}` }))
    definitions.append(marqueur)
  }
  svg.append(definitions)

  const transitionsChemin = new Set((options.chemin?.transitions ?? []).map(cleTransition))
  const etatsChemin = new Set(options.chemin?.etats ?? [])
  const cleImpasse = options.impasse ? cleTransition(options.impasse) : null

  // Regroupement des transitions par couple (de, vers) : une seule flèche, étiquettes réunies.
  const liens = new Map<string, Transition[]>()
  for (const transition of auto.transitions) {
    if (!idsVisibles.has(transition.de) || !idsVisibles.has(transition.vers)) continue
    const cle = `${transition.de}>${transition.vers}`
    liens.set(cle, [...(liens.get(cle) ?? []), transition])
  }

  const calqueLiens = svgElement('g', { class: 'calque-transitions' })
  const calqueEtiquettes = svgElement('g', { class: 'calque-etiquettes' })
  for (const [cle, transitions] of liens) {
    const premiere = transitions[0]
    if (!premiere) continue
    const source = positions.get(premiere.de)
    const cible = positions.get(premiere.vers)
    if (!source || !cible) continue
    const surligne = transitions.some((transition) => transitionsChemin.has(cleTransition(transition)))
    const bloque = transitions.some((transition) => cleTransition(transition) === cleImpasse)
    const epsilon = transitions.every((transition) => transition.symbole === 'ε')
    const symboles = [...new Set(transitions.map((transition) => transition.symbole))]
    const etiquette = symboles.join(', ')
    let trace: string
    let etiquetteX: number
    let etiquetteY: number

    if (premiere.de === premiere.vers) {
      // Boucle au-dessus de l'état ; en dessous pour les états placés sous la ligne principale.
      const sens = source.y > 0 ? 1 : -1
      const depart = { x: source.x - r * Math.sin(Math.PI / 6), y: source.y + sens * r * Math.cos(Math.PI / 6) }
      const arrivee = { x: source.x + r * Math.sin(Math.PI / 6), y: source.y + sens * r * Math.cos(Math.PI / 6) }
      const hauteur = source.y + sens * (r + 46)
      trace = `M ${arrondi(depart.x)} ${arrondi(depart.y)} C ${arrondi(source.x - 34)} ${arrondi(hauteur)}, `
        + `${arrondi(source.x + 34)} ${arrondi(hauteur)}, ${arrondi(arrivee.x)} ${arrondi(arrivee.y)}`
      etiquetteX = source.x
      etiquetteY = sens < 0 ? source.y - r - 42 : source.y + r + 54
      etendre(boite, source.x - 34, hauteur)
      etendre(boite, source.x + 34, hauteur)
    } else {
      const ecartCouches = Math.round(((couches.get(premiere.vers) ?? 0) - (couches.get(premiere.de) ?? 0)))
      const direction = unitaire(cible.x - source.x, cible.y - source.y)
      const gauche = { x: direction.y, y: -direction.x }
      let courbure = 0
      let normale = gauche
      if (cible.x === source.x) {
        // Même colonne : arc sur le côté, chaque sens d'un côté différent.
        normale = { x: premiere.de < premiere.vers ? 1 : -1, y: 0 }
        courbure = 34
      } else if (ecartCouches === 1) {
        courbure = 0
        normale = gauche.y <= 0 ? gauche : { x: -gauche.x, y: -gauche.y }
      } else if (ecartCouches >= 2) {
        // Saut de plusieurs couches vers l'avant : arc au-dessus pour ne pas traverser les états intermédiaires.
        courbure = 26 + 22 * ecartCouches
        normale = gauche.y <= 0 ? gauche : { x: -gauche.x, y: -gauche.y }
      } else {
        // Retour vers la gauche : arc sous la ligne principale, plus profond quand l'écart grandit.
        courbure = 34 + 26 * Math.abs(ecartCouches)
        normale = gauche.y >= 0 ? gauche : { x: -gauche.x, y: -gauche.y }
      }
      const milieu = { x: (source.x + cible.x) / 2, y: (source.y + cible.y) / 2 }
      const controle = { x: milieu.x + normale.x * courbure * 2, y: milieu.y + normale.y * courbure * 2 }
      const versControleSource = unitaire(controle.x - source.x, controle.y - source.y)
      const versControleCible = unitaire(controle.x - cible.x, controle.y - cible.y)
      const depart = { x: source.x + versControleSource.x * r, y: source.y + versControleSource.y * r }
      const arrivee = { x: cible.x + versControleCible.x * (r + 1), y: cible.y + versControleCible.y * (r + 1) }
      trace = courbure === 0
        ? `M ${arrondi(depart.x)} ${arrondi(depart.y)} L ${arrondi(arrivee.x)} ${arrondi(arrivee.y)}`
        : `M ${arrondi(depart.x)} ${arrondi(depart.y)} Q ${arrondi(controle.x)} ${arrondi(controle.y)}, ${arrondi(arrivee.x)} ${arrondi(arrivee.y)}`
      const sommet = {
        x: 0.25 * depart.x + 0.5 * controle.x + 0.25 * arrivee.x,
        y: 0.25 * depart.y + 0.5 * controle.y + 0.25 * arrivee.y,
      }
      const decalage = courbure === 0 ? (gauche.y <= 0 ? gauche : { x: -gauche.x, y: -gauche.y }) : normale
      etiquetteX = sommet.x + decalage.x * 11
      etiquetteY = sommet.y + decalage.y * 11 + 4
      etendre(boite, sommet.x, sommet.y, 6)
    }

    const classes = ['transition', epsilon ? 'epsilon' : '', surligne ? 'chemin' : '', bloque ? 'impasse' : ''].filter(Boolean).join(' ')
    const variante = bloque ? 'impasse' : surligne ? 'chemin' : 'normal'
    calqueLiens.append(svgElement('path', {
      d: trace, class: classes, 'marker-end': `url(#${prefixe}-${variante})`, 'data-lien': cle,
    }))
    const texte = svgElement('text', {
      x: arrondi(etiquetteX), y: arrondi(etiquetteY), class: ['etiquette', epsilon ? 'epsilon' : '', surligne ? 'chemin' : '', bloque ? 'impasse' : ''].filter(Boolean).join(' '), 'text-anchor': 'middle',
    })
    texte.textContent = etiquette
    calqueEtiquettes.append(texte)
    const demiLargeur = etiquette.length * 4.2 + 4
    etendre(boite, etiquetteX - demiLargeur, etiquetteY - 12)
    etendre(boite, etiquetteX + demiLargeur, etiquetteY + 4)
  }
  svg.append(calqueLiens)

  // Flèche d'entrée de l'état initial, qui s'arrête au bord du cercle.
  const positionInitiale = positions.get(auto.initial)
  if (positionInitiale && idsVisibles.has(auto.initial)) {
    const entree = svgElement('g', { class: 'entree-initiale' })
    const debutX = positionInitiale.x - r - 50
    entree.append(
      svgElement('path', {
        d: `M ${debutX} ${positionInitiale.y} L ${positionInitiale.x - r - 1} ${positionInitiale.y}`,
        class: 'transition fleche-initiale', 'marker-end': `url(#${prefixe}-normal)`,
      }),
    )
    const libelle = svgElement('text', { x: String(debutX), y: String(positionInitiale.y - 8), class: 'etiquette-initiale' })
    libelle.textContent = 'initial'
    entree.append(libelle)
    svg.append(entree)
    etendre(boite, debutX, positionInitiale.y - 20)
  }

  const calqueEtats = svgElement('g', { class: 'calque-etats' })
  for (const etat of visibles) {
    const position = positions.get(etat.id)
    if (!position) continue
    const final = auto.finaux.includes(etat.id)
    const arrivee = options.arrivee?.etat === etat.id ? options.arrivee : undefined
    const classes = [
      'etat',
      etat.id === auto.initial ? 'initial' : '',
      final ? 'final' : '',
      etat.estPuits ? 'puits' : '',
      etatsChemin.has(etat.id) ? 'chemin' : '',
      etat.id === options.etatCourant ? 'courant' : '',
      arrivee ? (arrivee.accepte ? 'arrivee-ok' : 'arrivee-ko') : '',
    ].filter(Boolean).join(' ')
    const groupe = svgElement('g', { class: classes, 'data-etat': etat.nom })
    if (etat.contenu && etat.contenu.length > 0) {
      const infobulle = svgElement('title')
      infobulle.textContent = `${etat.nom} = ${formaterEnsemble(etat.contenu)}`
      groupe.append(infobulle)
    }
    if (etat.id === options.etatCourant) {
      groupe.append(svgElement('circle', { cx: String(position.x), cy: String(position.y), r: String(r + 8), class: 'halo' }))
    }
    groupe.append(svgElement('circle', { cx: String(position.x), cy: String(position.y), r: String(r), class: 'cercle' }))
    if (final) {
      groupe.append(svgElement('circle', { cx: String(position.x), cy: String(position.y), r: String(r - 5), class: 'cercle-interieur' }))
    }
    const nom = svgElement('text', {
      x: String(position.x), y: String(position.y + 4.5), 'text-anchor': 'middle',
      class: `nom-etat${etat.nom.length > 2 ? ' nom-long' : ''}`,
    })
    nom.textContent = etat.nom
    groupe.append(nom)
    calqueEtats.append(groupe)
    etendre(boite, position.x, position.y, r + 10)
  }
  svg.append(calqueEtats, calqueEtiquettes)

  if (!Number.isFinite(boite.minX)) etendre(boite, 0, 0, 40)
  const marge = 16
  const x = boite.minX - marge
  const y = boite.minY - marge
  const largeur = boite.maxX - boite.minX + 2 * marge
  const hauteur = boite.maxY - boite.minY + 2 * marge
  svg.setAttribute('viewBox', `${arrondi(x)} ${arrondi(y)} ${arrondi(largeur)} ${arrondi(hauteur)}`)
  svg.dataset.largeur = String(Math.round(largeur))
  svg.dataset.hauteur = String(Math.round(hauteur))
  return svg
}
