import { reconnaitreAlgoSupport } from '../../algo/reconnaissance/algoSupport'
import { formaterConfigurations } from '../../algo/reconnaissance/configurations'
import { diagnostiquer, motsAcceptes, symbolesHorsAlphabet } from '../../algo/reconnaissance/diagnostic'
import { verdict } from '../../algo/reconnaissance/verdict'
import type { Automate } from '../../model/types'
import type { AutomateTest, EntreeHistorique, ResultatConstruit } from '../../state/appState'
import { creerHistorique } from '../composants/historique'
import { creerLegende, type ElementLegende } from '../composants/legende'
import { creerMessage } from '../composants/message'
import { dessinerAutomate } from '../dessin/dessinAutomate'
import { bouton, element } from '../utils/dom'
import { expliquerVerdict } from '../utils/explications'
import { formaterMot, listeEnFrancais, nomEtatAffiche, ordinal } from '../utils/format'

export interface EntreeTest {
  resultat: ResultatConstruit
  expression: string
  motSaisi: string
  motTeste: string | null
  automateTest: AutomateTest
  progression: number | null
  lectureActive: boolean
  historique: EntreeHistorique[]
  saisir: (mot: string) => void
  tester: (mot: string) => void
  changerAutomate: (automate: AutomateTest) => void
  rejouer: () => void
  pause: () => void
  allerA: (progression: number | null) => void
  modifierLangage: () => void
}

type ResultatVerdict = Exclude<ReturnType<typeof verdict>, { erreur: unknown }>

function verdictSur(auto: Automate, mot: string): ResultatVerdict {
  const resultat = verdict(auto, mot)
  if ('erreur' in resultat) throw new Error(resultat.erreur.message)
  return resultat
}

// Premiers mots refusés (du plus court au plus long), pour donner des contre-exemples.
function motsRefuses(auto: Automate, nombre: number): string[] {
  const resultat: string[] = []
  let niveau = ['']
  for (let longueur = 0; longueur <= 4 && resultat.length < nombre; longueur += 1) {
    for (const mot of niveau) {
      if (!reconnaitreAlgoSupport(auto, mot).accepte) resultat.push(mot)
      if (resultat.length >= nombre) break
    }
    niveau = niveau.flatMap((mot) => auto.alphabet.map((symbole) => mot + symbole)).slice(0, 2000)
  }
  return resultat
}

function puceMot(mot: string, accepte: boolean, tester: (mot: string) => void): HTMLButtonElement {
  const puce = element('button', {
    classe: `puce-mot ${accepte ? 'accepte' : 'refuse'}`,
    attributs: { type: 'button', 'aria-label': `Tester ${mot || 'le mot vide'} (${accepte ? 'accepté' : 'refusé'})` },
  })
  puce.append(
    element('span', { texte: accepte ? '✓' : '✗', attributs: { 'aria-hidden': 'true' } }),
    element('code', { texte: formaterMot(mot) }),
  )
  puce.addEventListener('click', () => tester(mot))
  return puce
}

function carte(titre: string, id: string, classe = ''): HTMLElement {
  const section = element('section', { classe: `carte ${classe}`.trim(), attributs: { 'aria-labelledby': id } })
  section.append(element('h2', { classe: 'carte-titre', texte: titre, attributs: { id } }))
  return section
}

export function creerEcranTest(entree: EntreeTest): HTMLElement {
  const { resultat } = entree
  const automate = entree.automateTest === 'AFD' ? resultat.afdComplet : resultat.afdMinimal
  const nomAutomate = entree.automateTest === 'AFD' ? (resultat.puitsAjoute ? 'AFD complété' : 'AFD') : 'AFD minimal'
  const ecran = element('section', { classe: 'ecran ecran-test', attributs: { 'aria-labelledby': 'titre-test' } })

  const entete = element('header', { classe: 'entete-ecran' })
  const rappel = element('p', { classe: 'rappel-langage' })
  rappel.append(
    element('span', { classe: 'texte-discret', texte: 'Langage' }),
    element('code', { classe: 'rappel-expression', texte: entree.expression }),
    element('span', { classe: 'texte-discret', texte: `sur Σ = { ${resultat.alphabet.join(', ')} }` }),
  )
  entete.append(
    element('p', { classe: 'surtitre', texte: 'Étape 3 sur 3 · Test d’un mot' }),
    element('h1', { texte: 'Ce mot appartient-il au langage ?', attributs: { id: 'titre-test' } }),
    rappel,
  )
  ecran.append(entete)

  const grille = element('div', { classe: 'grille-test' })
  const colonne = element('div', { classe: 'colonne-resultat' })

  // Saisie du mot
  const formulaire = element('form', { classe: 'carte formulaire-test', attributs: { novalidate: 'true' } })
  formulaire.append(element('label', { classe: 'champ-libelle', texte: 'Mot à tester', attributs: { for: 'champ-mot' } }))
  const ligne = element('div', { classe: 'ligne-saisie' })
  const saisie = element('input', {
    classe: 'champ-texte police-mono',
    attributs: {
      id: 'champ-mot', type: 'text', value: entree.motSaisi, placeholder: 'ex. aabb — vide ou ε pour le mot vide',
      autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-describedby': 'aide-mot', enterkeyhint: 'go',
    },
  })
  saisie.addEventListener('input', () => entree.saisir(saisie.value))
  ligne.append(saisie, element('button', { classe: 'bouton bouton-primaire', texte: 'Tester', attributs: { type: 'submit' } }))
  formulaire.append(ligne, element('p', {
    classe: 'champ-aide', texte: `Symboles autorisés : ${resultat.alphabet.join(', ')}. Laissez vide (ou tapez ε) pour tester le mot vide.`, attributs: { id: 'aide-mot' },
  }))
  formulaire.addEventListener('submit', (event) => {
    event.preventDefault()
    entree.tester(saisie.value.trim() === 'ε' ? '' : saisie.value.trim())
  })
  const suggestionsRapides = element('div', { classe: 'mots-exemples' })
  const acceptes = motsAcceptes(resultat.afdMinimal, 4)
  const refuses = motsRefuses(resultat.afdMinimal, 3)
  if (acceptes.length > 0) {
    const groupe = element('div', { classe: 'groupe-puces' })
    groupe.append(element('span', { classe: 'texte-discret', texte: 'Acceptés :' }), ...acceptes.map((mot) => puceMot(mot, true, entree.tester)))
    suggestionsRapides.append(groupe)
  }
  if (refuses.length > 0) {
    const groupe = element('div', { classe: 'groupe-puces' })
    groupe.append(element('span', { classe: 'texte-discret', texte: 'Refusés :' }), ...refuses.map((mot) => puceMot(mot, false, entree.tester)))
    suggestionsRapides.append(groupe)
  }
  formulaire.append(suggestionsRapides)
  colonne.append(formulaire)

  const mot = entree.motTeste
  let cheminDessin: Parameters<typeof dessinerAutomate>[1] = {}
  let lettres: string[] = []
  let progression = 0
  let positionImpasse: number | null = null

  if (mot !== null) {
    const inconnus = symbolesHorsAlphabet(mot, resultat.alphabet)
    if (inconnus.length > 0) {
      const carteErreur = element('section', { classe: 'carte verdict verdict-erreur', attributs: { role: 'alert' } })
      const tete = element('div', { classe: 'verdict-tete' })
      tete.append(element('span', { classe: 'verdict-icone', texte: '!', attributs: { 'aria-hidden': 'true' } }))
      const titre = element('div')
      titre.append(
        element('p', { classe: 'verdict-etiquette', texte: 'Saisie invalide' }),
        element('h2', { classe: 'verdict-titre', texte: 'Le mot contient un symbole qui n\'est pas dans l\'alphabet.' }),
      )
      tete.append(titre)
      carteErreur.append(tete)
      const pourquoi = element('ul', { classe: 'liste-pourquoi' })
      for (const inconnu of inconnus) {
        pourquoi.append(element('li', { texte: `« ${inconnu.symbole} » (${ordinal(inconnu.position)} lettre) n’appartient pas à Σ = { ${resultat.alphabet.join(', ')} } : l’automate n’a aucune flèche pour ce symbole.` }))
      }
      carteErreur.append(pourquoi, element('h3', { classe: 'sous-titre', texte: 'Comment procéder ?' }))
      const solutions = element('div', { classe: 'liste-suggestions' })
      const nettoye = [...mot].filter((symbole) => resultat.alphabet.includes(symbole)).join('')
      const suggestionRetrait = element('div', { classe: 'suggestion' })
      suggestionRetrait.append(
        element('strong', { texte: 'Retirer les symboles inconnus' }),
        element('p', { texte: `Le mot devient « ${formaterMot(nettoye)} ».` }),
        bouton(`Tester « ${formaterMot(nettoye)} »`, 'bouton bouton-secondaire', () => entree.tester(nettoye)),
      )
      const symbolesUniques = [...new Set(inconnus.map((inconnu) => `« ${inconnu.symbole} »`))]
      const suggestionAlphabet = element('div', { classe: 'suggestion' })
      suggestionAlphabet.append(
        element('strong', { texte: 'Agrandir l’alphabet' }),
        element('p', { texte: `Revenez à l’étape 1 pour ajouter ${listeEnFrancais(symbolesUniques)} à l’alphabet, et à l’expression si besoin.` }),
        bouton('Modifier le langage', 'bouton bouton-secondaire', entree.modifierLangage),
      )
      solutions.append(suggestionRetrait, suggestionAlphabet)
      carteErreur.append(solutions)
      colonne.append(carteErreur)
    } else {
      const officiel = verdictSur(resultat.afdComplet, mot)
      const affiche = automate === resultat.afdComplet ? officiel : verdictSur(automate, mot)
      const controle = automate === resultat.afdComplet ? verdictSur(resultat.afdMinimal, mot) : affiche
      const diagnostic = diagnostiquer(automate, mot)
      const explication = expliquerVerdict(automate, mot, diagnostic)
      lettres = [...mot]
      progression = entree.progression === null ? lettres.length : Math.min(entree.progression, lettres.length)
      const complet = progression >= lettres.length
      const impasse = diagnostic.impasse
      positionImpasse = impasse?.position ?? null
      cheminDessin = {
        chemin: { etats: affiche.chemin.etats.slice(0, progression + 1), transitions: affiche.chemin.transitions.slice(0, progression) },
        etatCourant: affiche.chemin.etats[progression],
        ...(complet ? { arrivee: { etat: diagnostic.etatArrivee, accepte: officiel.accepte } } : {}),
        ...(impasse && progression >= impasse.position
          ? { impasse: { de: impasse.etatAvant, symbole: impasse.symbole, vers: impasse.etatApres } }
          : {}),
      }

      // Verdict
      const carteVerdict = element('section', {
        classe: `carte verdict ${officiel.accepte ? 'verdict-accepte' : 'verdict-refuse'}`,
        attributs: { role: 'status', 'aria-live': 'polite', 'aria-labelledby': 'titre-verdict' },
      })
      const tete = element('div', { classe: 'verdict-tete' })
      tete.append(element('span', { classe: 'verdict-icone', texte: officiel.accepte ? '✓' : '✗', attributs: { 'aria-hidden': 'true' } }))
      const titres = element('div')
      const titre = element('h2', { classe: 'verdict-titre', attributs: { id: 'titre-verdict' } })
      titre.append(
        element('code', { classe: 'verdict-mot', texte: formaterMot(mot) }),
        document.createTextNode(officiel.accepte ? ' appartient au langage' : ' n’appartient pas au langage'),
      )
      titres.append(
        element('p', { classe: 'verdict-etiquette', texte: officiel.accepte ? 'Mot accepté' : 'Mot refusé' }),
        titre,
        element('p', { classe: 'verdict-resume', texte: explication.resume }),
      )
      tete.append(titres)
      carteVerdict.append(tete)

      carteVerdict.append(element('h3', { classe: 'sous-titre', texte: officiel.accepte ? 'Pourquoi il est accepté' : 'Pourquoi il est refusé' }))
      const pourquoi = element('ol', { classe: 'liste-pourquoi' })
      for (const phrase of explication.pourquoi) pourquoi.append(element('li', { texte: phrase }))
      carteVerdict.append(pourquoi)

      if (!officiel.accepte && explication.suggestions.length > 0) {
        carteVerdict.append(element('h3', { classe: 'sous-titre', texte: 'Comment le faire accepter ?' }))
        const suggestions = element('div', { classe: 'liste-suggestions' })
        for (const suggestion of explication.suggestions) {
          const bloc = element('div', { classe: 'suggestion' })
          const avantApres = element('p', { classe: 'avant-apres' })
          avantApres.append(
            element('code', { classe: 'mot-avant', texte: formaterMot(mot) }),
            element('span', { classe: 'fleche', texte: '→', attributs: { 'aria-label': 'devient' } }),
            element('code', { classe: 'mot-apres', texte: formaterMot(suggestion.mot) }),
          )
          bloc.append(
            element('strong', { texte: suggestion.titre }),
            element('p', { texte: suggestion.detail }),
            avantApres,
            bouton(`Tester « ${formaterMot(suggestion.mot)} »`, 'bouton bouton-secondaire', () => entree.tester(suggestion.mot)),
          )
          suggestions.append(bloc)
        }
        carteVerdict.append(suggestions)
      }
      colonne.append(carteVerdict)

      // Lecture pas à pas (configurations)
      const carteLecture = carte('Séquence de configurations', 'titre-configurations')
      carteLecture.append(
        element('p', { classe: 'texte-discret', texte: `Une configuration (q, w) donne l’état courant q et la partie w du mot qu’il reste à lire. États de l’${nomAutomate}.` }),
        element('p', {
          classe: 'trace-configurations police-mono',
          texte: `${formaterConfigurations(affiche.configurations, automate)}${officiel.accepte ? ' ✓' : ' ✗'}`,
          attributs: { tabindex: '0', role: 'region', 'aria-label': 'Séquence de configurations' },
        }),
      )
      const cadreTable = element('div', { classe: 'table-scroll', attributs: { tabindex: '0', role: 'region', 'aria-label': 'Lecture lettre par lettre' } })
      const table = element('table', { classe: 'table-lecture' })
      const tete2 = element('thead')
      const ligneTete = element('tr')
      for (const libelle of ['Pas', 'Configuration', 'Lettre lue', 'Transition']) ligneTete.append(element('th', { texte: libelle, attributs: { scope: 'col' } }))
      tete2.append(ligneTete)
      const corps = element('tbody')
      affiche.configurations.forEach((configuration, index) => {
        const derniere = index === affiche.configurations.length - 1
        const symbole = lettres[index]
        const suivant = affiche.configurations[index + 1]
        const estImpasse = impasse !== null && impasse.position === index + 1
        const ligneTable = element('tr', {
          classe: [index === progression && !complet ? 'courante' : '', estImpasse ? 'ligne-impasse' : '', derniere ? 'ligne-fin' : ''].filter(Boolean).join(' '),
        })
        const nomEtat = nomEtatAffiche(automate, configuration.etat)
        ligneTable.append(
          element('td', { texte: String(index) }),
          element('td', { classe: 'police-mono', texte: `(${nomEtat}, ${formaterMot(configuration.reste)})` }),
        )
        if (derniere || symbole === undefined || !suivant) {
          const final = automate.finaux.includes(configuration.etat)
          ligneTable.append(
            element('td', { texte: 'fin du mot' }),
            element('td', { classe: final ? 'texte-succes' : 'texte-erreur', texte: `${nomEtat} ${final ? '∈' : '∉'} F : ${final ? 'accepté ✓' : 'refusé ✗'}` }),
          )
        } else {
          const transition = element('td', { classe: 'police-mono' })
          transition.textContent = `δ(${nomEtat}, ${symbole}) = ${nomEtatAffiche(automate, suivant.etat)}`
          if (estImpasse) transition.append(element('span', { classe: 'badge badge-erreur', texte: 'sans issue' }))
          ligneTable.append(element('td', { classe: 'police-mono', texte: symbole }), transition)
        }
        corps.append(ligneTable)
      })
      table.append(tete2, corps)
      cadreTable.append(table)
      carteLecture.append(cadreTable)
      colonne.append(carteLecture)

      // Vérification croisée
      const carteMethodes = carte('Vérification par trois méthodes', 'titre-methodes')
      carteMethodes.append(element('p', { classe: 'texte-discret', texte: `Calculées sur l’AFD${resultat.puitsAjoute ? ' complété' : ''}, elles doivent toujours donner la même réponse.` }))
      const liste = element('ul', { classe: 'liste-methodes' })
      const descriptions: Record<string, string> = {
        'Algorithme de reconnaissance': 'q := transition(q, c) pour chaque lettre, puis q ∈ F ?',
        Configurations: '(q0, w) ⊢ … ⊢ (q, ε), puis q ∈ F ?',
        "Parcours de l'automate": 'chemin d’étiquettes w dans le graphe',
      }
      for (const methode of [...officiel.methodes, { nom: `Contrôle sur l’${entree.automateTest === 'AFD' ? 'AFD minimal' : nomAutomate}`, accepte: controle.accepte }]) {
        const item = element('li', { classe: methode.accepte ? 'ok' : 'non' })
        const texte = element('span', { classe: 'methode-texte' })
        texte.append(element('strong', { texte: methode.nom }), element('span', { classe: 'texte-discret', texte: descriptions[methode.nom] ?? 'même langage, moins d’états' }))
        item.append(element('span', { classe: 'methode-icone', texte: methode.accepte ? '✓' : '✗', attributs: { 'aria-hidden': 'true' } }), texte,
          element('span', { classe: 'methode-reponse', texte: methode.accepte ? 'oui' : 'non' }))
        liste.append(item)
      }
      carteMethodes.append(liste)
      const concordance = officiel.concordance && controle.accepte === officiel.accepte
      carteMethodes.append(concordance
        ? creerMessage('succes', 'Toutes les méthodes donnent la même réponse.')
        : creerMessage('erreur', 'Les trois méthodes ne donnent pas la même réponse : anomalie détectée.'))
      colonne.append(carteMethodes)
    }
  } else {
    colonne.append(creerMessage('info', 'Saisissez un mot puis appuyez sur « Tester » (ou Entrée). Vous pouvez aussi cliquer sur un exemple ci-dessus.'))
  }
  colonne.append(creerHistorique(entree.historique, entree.tester))

  // Colonne dessin
  const carteDessin = element('section', { classe: 'carte carte-dessin carte-dessin-test', attributs: { 'aria-labelledby': 'titre-chemin' } })
  const barre = element('div', { classe: 'carte-entete' })
  barre.append(element('h2', { classe: 'carte-titre', texte: 'Chemin sur l’automate', attributs: { id: 'titre-chemin' } }))
  const bascule = element('div', { classe: 'segment', attributs: { role: 'group', 'aria-label': 'Automate affiché' } })
  for (const [valeur, libelle] of [['AFD minimal', 'AFD minimal'], ['AFD', resultat.puitsAjoute ? 'AFD complété' : 'AFD']] as const) {
    const option = bouton(libelle, 'segment-option', () => entree.changerAutomate(valeur))
    option.setAttribute('aria-pressed', String(entree.automateTest === valeur))
    bascule.append(option)
  }
  barre.append(bascule)
  carteDessin.append(barre)

  if (mot !== null && cheminDessin.chemin) {
    const lecture = element('div', { classe: 'lecteur' })
    const ruban = element('div', { classe: 'ruban', attributs: { 'aria-label': `Lecture du mot ${formaterMot(mot)}` } })
    if (lettres.length === 0) ruban.append(element('span', { classe: 'case-ruban vide', texte: 'ε' }))
    lettres.forEach((lettre, index) => {
      const statut = index < progression ? 'lue' : index === progression ? 'courante' : 'a-lire'
      const bloque = positionImpasse === index + 1 && progression > index
      ruban.append(element('span', { classe: `case-ruban ${statut}${bloque ? ' bloquee' : ''}`, texte: lettre }))
    })
    const commandes = element('div', { classe: 'commandes-lecture' })
    const debut = bouton('⏮', 'bouton-icone', () => entree.allerA(0))
    debut.setAttribute('aria-label', 'Revenir au début')
    debut.disabled = progression === 0 || lettres.length === 0
    const precedent = bouton('◀', 'bouton-icone', () => entree.allerA(Math.max(0, progression - 1)))
    precedent.setAttribute('aria-label', 'Lettre précédente')
    precedent.disabled = progression === 0
    const lecteur = bouton(entree.lectureActive ? 'Pause' : 'Rejouer', 'bouton bouton-secondaire', entree.lectureActive ? entree.pause : entree.rejouer)
    lecteur.disabled = lettres.length === 0
    const suivant = bouton('▶', 'bouton-icone', () => entree.allerA(progression + 1 >= lettres.length ? null : progression + 1))
    suivant.setAttribute('aria-label', 'Lettre suivante')
    suivant.disabled = progression >= lettres.length
    const fin = bouton('⏭', 'bouton-icone', () => entree.allerA(null))
    fin.setAttribute('aria-label', 'Aller à la fin')
    fin.disabled = progression >= lettres.length
    commandes.append(debut, precedent, lecteur, suivant, fin)
    const etat = cheminDessin.etatCourant
    const statut = element('p', {
      classe: 'statut-lecture',
      texte: lettres.length === 0
        ? `Mot vide : l’automate reste dans ${nomEtatAffiche(automate, automate.initial)}.`
        : progression >= lettres.length
          ? `Lecture terminée dans ${etat === undefined ? '?' : nomEtatAffiche(automate, etat)}.`
          : `Lettre ${progression + 1} sur ${lettres.length} : lecture de « ${lettres[progression] ?? ''} » depuis ${etat === undefined ? '?' : nomEtatAffiche(automate, etat)}.`,
      attributs: { 'aria-live': 'polite' },
    })
    lecture.append(ruban, statut, commandes)
    carteDessin.append(lecture)
  }

  const zone = element('div', { classe: 'zone-dessin', attributs: { tabindex: '0', role: 'region', 'aria-label': 'Automate et chemin parcouru' } })
  const dessin = dessinerAutomate(automate, cheminDessin)
  dessin.style.width = `${dessin.dataset.largeur ?? 400}px`
  dessin.style.maxWidth = '100%'
  zone.append(dessin)
  const elementsLegende: ElementLegende[] = ['initial', 'final', 'chemin']
  if (automate.etats.some((etat) => etat.estPuits)) elementsLegende.push('puits')
  if (cheminDessin.impasse) elementsLegende.push('impasse')
  carteDessin.append(zone, creerLegende(elementsLegende))

  grille.append(colonne, carteDessin)
  ecran.append(grille)
  return ecran
}
