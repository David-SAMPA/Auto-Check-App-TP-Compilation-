import type { ResultatConstruit, VueAutomate } from '../../state/appState'
import { creerLegende, type ElementLegende } from '../composants/legende'
import { creerMessage } from '../composants/message'
import { creerOnglets } from '../composants/onglets'
import { creerTableTransitions } from '../composants/tableTransitions'
import { dessinerAutomate } from '../dessin/dessinAutomate'
import { bouton, element } from '../utils/dom'
import { formaterEnsemble, pluriel } from '../utils/format'

export interface EntreeAutomates {
  resultat: ResultatConstruit
  expression: string
  vue: VueAutomate
  masquerPuits: boolean
  zoom: number
  changerVue: (vue: VueAutomate) => void
  changerMasquage: (masquer: boolean) => void
  changerZoom: (zoom: number) => void
}

const EXPLICATIONS: Record<VueAutomate, { titre: string; texte: string }> = {
  'AFN-ε': {
    titre: 'Construction de Thompson',
    texte: 'Chaque opérateur de l’expression devient un petit automate, assemblé aux autres par des transitions ε (spontanées, en pointillés). Cet automate est non déterministe : depuis un état, plusieurs chemins sont possibles.',
  },
  AFD: {
    titre: 'Déterminisation par sous-ensembles',
    texte: 'Chaque état A, B, C… regroupe un ensemble d’états de l’AFN-ε (ε-fermeture, puis Transiter). Pour chaque lettre, il n’y a plus qu’une seule flèche possible : c’est cet automate, complété si besoin, qui sert à tester les mots.',
  },
  'AFD minimal': {
    titre: 'Minimisation par partitions successives',
    texte: 'On sépare d’abord états finaux et non finaux (Π0), puis on découpe chaque groupe tant que ses états ne réagissent pas de la même façon à chaque lettre. Chaque groupe stable devient un état q0, q1… Le langage reconnu est inchangé.',
  },
}

function carte(titre: string, id: string): HTMLElement {
  const section = element('section', { classe: 'carte', attributs: { 'aria-labelledby': id } })
  section.append(element('h2', { classe: 'carte-titre', texte: titre, attributs: { id } }))
  return section
}

export function creerEcranAutomates(entree: EntreeAutomates): HTMLElement {
  const { resultat, vue } = entree
  const ecran = element('section', { classe: 'ecran ecran-automates', attributs: { 'aria-labelledby': 'titre-automates' } })

  const entete = element('header', { classe: 'entete-ecran entete-ligne' })
  const textes = element('div')
  textes.append(
    element('p', { classe: 'surtitre', texte: 'Étape 2 sur 3 · Automates' }),
    element('h1', { texte: 'Les automates de votre langage', attributs: { id: 'titre-automates' } }),
  )
  const rappel = element('p', { classe: 'rappel-langage' })
  rappel.append(
    element('span', { classe: 'texte-discret', texte: 'Langage' }),
    element('code', { classe: 'rappel-expression', texte: entree.expression }),
    element('span', { classe: 'texte-discret', texte: `sur Σ = { ${resultat.alphabet.join(', ')} }` }),
  )
  textes.append(rappel)

  const resume = element('div', { classe: 'chiffres', attributs: { 'aria-label': 'Nombre d’états à chaque étape' } })
  for (const [valeur, libelle] of [
    [resultat.resume.etatsAfn, 'AFN-ε'],
    [resultat.resume.etatsAfdComplet, resultat.puitsAjoute ? 'AFD complété' : 'AFD'],
    [resultat.resume.etatsMinimal, 'AFD minimal'],
  ] as const) {
    const chiffre = element('div', { classe: 'chiffre' })
    chiffre.append(element('span', { classe: 'chiffre-valeur', texte: String(valeur) }), element('span', { classe: 'chiffre-libelle', texte: `${libelle}` }))
    resume.append(chiffre)
  }
  entete.append(textes, resume)
  ecran.append(entete)

  ecran.append(element('p', {
    classe: 'phrase-resume',
    texte: `${pluriel(resultat.resume.etatsAfdComplet, 'état')} → ${pluriel(resultat.resume.etatsMinimal, 'état')} après minimisation. `
      + (resultat.resume.etatsAfdComplet === resultat.resume.etatsMinimal
        ? 'L’AFD était déjà minimal.'
        : `${resultat.resume.etatsAfdComplet - resultat.resume.etatsMinimal} état(s) équivalent(s) fusionné(s).`),
  }))

  if (resultat.puitsAjoute) {
    ecran.append(creerMessage(
      'attention',
      'Certaines lettres n’avaient aucune transition depuis certains états. Elles mènent maintenant vers p, un état non final qui boucle sur lui-même : un mot qui y entre ne peut plus être accepté.',
      undefined,
      'AFD complété : état puits p ajouté',
    ))
  }

  ecran.append(creerOnglets([
    { vue: 'AFN-ε', methode: 'Thompson', etats: resultat.resume.etatsAfn },
    { vue: 'AFD', methode: resultat.puitsAjoute ? 'sous-ensembles + puits' : 'sous-ensembles', etats: resultat.resume.etatsAfdComplet },
    { vue: 'AFD minimal', methode: 'partitions', etats: resultat.resume.etatsMinimal },
  ], vue, entree.changerVue))

  const automate = vue === 'AFN-ε' ? resultat.afnEpsilon : vue === 'AFD' ? resultat.afdComplet : resultat.afdMinimal
  const panneau = element('div', { classe: 'grille-automates', attributs: { id: 'panneau-automate', role: 'tabpanel' } })

  // Colonne dessin
  const carteDessin = element('section', { classe: 'carte carte-dessin', attributs: { 'aria-labelledby': 'titre-dessin' } })
  const barre = element('div', { classe: 'carte-entete' })
  const titreDessin = element('div')
  titreDessin.append(
    element('h2', { classe: 'carte-titre', texte: vue === 'AFD' && resultat.puitsAjoute ? 'AFD complété' : vue, attributs: { id: 'titre-dessin' } }),
    element('p', { classe: 'texte-discret', texte: EXPLICATIONS[vue].titre }),
  )
  const zoom = element('div', { classe: 'commandes-zoom', attributs: { role: 'group', 'aria-label': 'Zoom du dessin' } })
  const moins = bouton('−', 'bouton-icone', () => entree.changerZoom(Math.max(0.5, Math.round((entree.zoom - 0.2) * 10) / 10)))
  moins.setAttribute('aria-label', 'Réduire le dessin')
  moins.disabled = entree.zoom <= 0.5
  const plus = bouton('+', 'bouton-icone', () => entree.changerZoom(Math.min(2, Math.round((entree.zoom + 0.2) * 10) / 10)))
  plus.setAttribute('aria-label', 'Agrandir le dessin')
  plus.disabled = entree.zoom >= 2
  const reinitialiser = bouton('Ajuster', 'bouton bouton-discret', () => entree.changerZoom(1))
  reinitialiser.setAttribute('aria-label', 'Réinitialiser le zoom')
  zoom.append(moins, element('span', { classe: 'zoom-valeur', texte: `${Math.round(entree.zoom * 100)} %`, attributs: { 'aria-live': 'polite' } }), plus, reinitialiser)
  barre.append(titreDessin, zoom)

  const zone = element('div', {
    classe: 'zone-dessin', attributs: { tabindex: '0', role: 'region', 'aria-label': 'Dessin de l’automate (défilable si nécessaire)' },
  })
  const dessin = dessinerAutomate(automate, { masquerPuits: entree.masquerPuits && vue !== 'AFN-ε' })
  dessin.style.width = `${Math.round(Number(dessin.dataset.largeur ?? 400) * entree.zoom)}px`
  dessin.style.maxWidth = entree.zoom === 1 ? '100%' : 'none'
  zone.append(dessin)

  const elementsLegende: ElementLegende[] = ['initial', 'final']
  if (vue === 'AFN-ε') elementsLegende.push('epsilon')
  if (vue !== 'AFN-ε' && automate.etats.some((etat) => etat.estPuits)) elementsLegende.push('puits')
  carteDessin.append(barre, zone, creerLegende(elementsLegende))

  if (resultat.puitsAjoute && vue !== 'AFN-ε') {
    const controle = element('label', { classe: 'case-a-cocher' })
    const caseMasquer = element('input', { attributs: { type: 'checkbox' } })
    caseMasquer.checked = entree.masquerPuits
    caseMasquer.addEventListener('change', () => entree.changerMasquage(caseMasquer.checked))
    controle.append(caseMasquer, element('span', { texte: 'Masquer l’état puits sur le dessin (il reste dans la table)' }))
    carteDessin.append(controle)
  }
  const explication = element('div', { classe: 'encart-explication' })
  explication.append(element('strong', { texte: EXPLICATIONS[vue].titre }), element('p', { texte: EXPLICATIONS[vue].texte }))
  carteDessin.append(explication)

  // Colonne détails
  const details = element('div', { classe: 'colonne-details' })
  const carteTable = carte('Table de transitions δ', 'titre-table')
  carteTable.append(
    element('p', { classe: 'texte-discret', texte: 'Ligne = état de départ, colonne = lettre lue, case = état d’arrivée. → marque l’état initial, * les états finaux.' }),
    creerTableTransitions(automate, { composition: vue !== 'AFN-ε', legende: `Transitions de l’automate ${vue}` }),
  )
  details.append(carteTable)

  if (vue === 'AFN-ε') {
    const carteDonnees = carte('Analyse de l’expression', 'titre-analyse')
    const liste = element('dl', { classe: 'liste-definitions' })
    liste.append(
      element('dt', { texte: 'Forme postfixée' }), element('dd', { classe: 'police-mono', texte: resultat.postfixe }),
      element('dt', { texte: 'État initial' }), element('dd', { classe: 'police-mono', texte: String(resultat.afnEpsilon.initial) }),
      element('dt', { texte: 'État final' }), element('dd', { classe: 'police-mono', texte: resultat.afnEpsilon.finaux.join(', ') }),
      element('dt', { texte: 'Transitions ε' }),
      element('dd', { texte: String(resultat.afnEpsilon.transitions.filter((transition) => transition.symbole === 'ε').length) }),
    )
    carteDonnees.append(liste)
    details.append(carteDonnees)
  }

  if (vue === 'AFD') {
    const carteComposition = carte('Détats : états de l’AFD', 'titre-composition')
    const nomsDetats = resultat.etapesDtran.map((etape) => etape.nom)
    carteComposition.append(
      element('p', { classe: 'texte-discret', texte: `Détats est l’ensemble des états obtenus pendant la déterminisation. Chacun regroupe des états de l’AFN-ε : on part de ε-fermeture(${resultat.afnEpsilon.initial}), puis on calcule ε-fermeture(Transiter(T, a)) pour chaque lettre. Un état est final s’il contient l’état final de l’AFN-ε.` }),
      element('p', { classe: 'formule-detats police-mono', texte: `Détats = { ${nomsDetats.join(', ')} }` }),
    )
    const liste = element('ul', { classe: 'liste-composition' })
    for (const etat of resultat.afdComplet.etats) {
      const item = element('li', { classe: resultat.afdComplet.finaux.includes(etat.id) ? 'final' : '' })
      item.append(
        element('strong', { classe: 'police-mono', texte: etat.nom }),
        element('code', { texte: etat.estPuits ? 'état puits (ajouté)' : formaterEnsemble(etat.contenu ?? []) }),
      )
      liste.append(item)
    }
    carteComposition.append(liste)
    details.append(carteComposition)
  }

  if (vue === 'AFD minimal') {
    const cartePartitions = carte('Partitions successives', 'titre-partitions')
    cartePartitions.append(element('p', { classe: 'texte-discret', texte: 'Π0 sépare états finaux et non finaux. On raffine jusqu’à ce que la partition ne change plus.' }))
    const liste = element('ol', { classe: 'liste-partitions' })
    resultat.partitions.forEach((partition, index) => {
      const stable = index === resultat.partitions.length - 1
      const item = element('li', { classe: stable ? 'stable' : '' })
      const groupes = element('div', { classe: 'groupes' })
      for (const groupe of partition) groupes.append(element('code', { classe: 'groupe', texte: formaterEnsemble(groupe) }))
      item.append(element('span', { classe: 'pi', texte: `Π${index}` }), groupes)
      if (stable) item.append(element('span', { classe: 'badge badge-succes', texte: `stable : Π${index} = Π${index - 1}` }))
      liste.append(item)
    })
    cartePartitions.append(liste)
    const correspondance = element('ul', { classe: 'liste-composition' })
    for (const etat of resultat.afdMinimal.etats) {
      const item = element('li', { classe: resultat.afdMinimal.finaux.includes(etat.id) ? 'final' : '' })
      item.append(element('strong', { classe: 'police-mono', texte: etat.nom }), element('code', { texte: formaterEnsemble(etat.contenu ?? []) }))
      correspondance.append(item)
    }
    cartePartitions.append(element('h3', { classe: 'sous-titre', texte: 'États obtenus' }), correspondance)
    details.append(cartePartitions)
  }

  panneau.append(carteDessin, details)
  ecran.append(panneau)
  return ecran
}
