import { construireTout } from '../algo/pipeline'
import { symbolesHorsAlphabet } from '../algo/reconnaissance/diagnostic'
import { verdict } from '../algo/reconnaissance/verdict'
import { creerEtatInitial, creerMagasin, type AppState, type Theme } from '../state/appState'
import { creerMarque } from './composants/logo'
import { creerStepper, type NumeroEtape } from './composants/stepper'
import { creerThemeToggle } from './composants/themeToggle'
import { creerEcranAutomates } from './ecrans/ecranAutomates'
import { creerEcranLangage } from './ecrans/ecranLangage'
import { creerEcranTest } from './ecrans/ecranTest'
import { bouton, element } from './utils/dom'

const CLE_THEME = 'auto-check-theme'
const DELAI_LECTURE = 750

function lireThemeInitial(): Theme {
  try {
    const memorise = localStorage.getItem(CLE_THEME)
    if (memorise === 'light' || memorise === 'dark') return memorise
  } catch {
    // Stockage indisponible : on suit la préférence du système.
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function memoriserTheme(theme: Theme): void {
  try {
    localStorage.setItem(CLE_THEME, theme)
  } catch {
    // La préférence ne sera simplement pas conservée.
  }
}

export function monterApplication(conteneur: HTMLElement): void {
  const magasin = creerMagasin(creerEtatInitial(lireThemeInitial()))
  let minuteur: number | undefined
  let entete: HTMLElement | null = null

  const arreterLecture = (): void => {
    if (minuteur !== undefined) window.clearInterval(minuteur)
    minuteur = undefined
  }

  const accessible = (etat: AppState) => (etape: NumeroEtape): boolean => etape === 1 || etat.resultat !== null

  const allerA = (etape: NumeroEtape): void => {
    arreterLecture()
    magasin.modifier({ etape, lectureActive: false, progression: null })
    rendre(true)
  }

  const creerEntete = (etat: AppState): HTMLElement => {
    const barre = element('header', { classe: 'entete-app' })
    const interieur = element('div', { classe: 'entete-interieur' })
    interieur.append(
      creerMarque(),
      creerStepper(etat.etape, accessible(etat), allerA),
      creerThemeToggle(etat.theme, () => {
        const theme: Theme = magasin.lire().theme === 'dark' ? 'light' : 'dark'
        memoriserTheme(theme)
        magasin.modifier({ theme })
        rendre()
      }),
    )
    barre.append(interieur)
    return barre
  }

  const tester = (mot: string): void => {
    arreterLecture()
    const courant = magasin.lire()
    if (!courant.resultat) return
    const miseAJour: Partial<AppState> = { motSaisi: mot, motTeste: mot, progression: null, lectureActive: false }
    if (symbolesHorsAlphabet(mot, courant.resultat.alphabet).length === 0) {
      const resultatMot = verdict(courant.resultat.afdComplet, mot)
      if (!('erreur' in resultatMot)) {
        miseAJour.historique = [
          { mot, accepte: resultatMot.accepte },
          ...courant.historique.filter((entree) => entree.mot !== mot),
        ].slice(0, 20)
      }
    }
    magasin.modifier(miseAJour)
    rendre()
  }

  const rejouer = (): void => {
    arreterLecture()
    const longueur = [...(magasin.lire().motTeste ?? '')].length
    if (longueur === 0) return
    magasin.modifier({ progression: 0, lectureActive: true })
    rendre()
    minuteur = window.setInterval(() => {
      const etat = magasin.lire()
      const suivante = (etat.progression ?? longueur) + 1
      if (suivante >= longueur) {
        arreterLecture()
        magasin.modifier({ progression: null, lectureActive: false })
      } else {
        magasin.modifier({ progression: suivante })
      }
      rendre()
    }, DELAI_LECTURE)
  }

  const creerPied = (etat: AppState): HTMLElement | null => {
    if (etat.etape === 1) return null
    const barre = element('nav', { classe: 'barre-actions', attributs: { 'aria-label': 'Navigation entre les étapes' } })
    const interieur = element('div', { classe: 'barre-actions-interieur' })
    if (etat.etape === 2) {
      interieur.append(
        bouton('← Modifier le langage', 'bouton bouton-secondaire', () => allerA(1)),
        bouton('Tester un mot →', 'bouton bouton-primaire', () => allerA(3)),
      )
    } else {
      interieur.append(
        bouton('← Automates', 'bouton bouton-secondaire', () => allerA(2)),
        bouton('Nouveau langage ↺', 'bouton bouton-primaire', () => {
          arreterLecture()
          magasin.modifier(creerEtatInitial(magasin.lire().theme))
          rendre(true)
        }),
      )
    }
    barre.append(interieur)
    return barre
  }

  const creerContenu = (etat: AppState): HTMLElement => {
    if (etat.etape === 1 || !etat.resultat) {
      return creerEcranLangage({
        alphabet: etat.alphabetSaisie,
        expression: etat.expression,
        changer: (alphabetSaisie, expression) => {
          const courant = magasin.lire()
          if (courant.alphabetSaisie === alphabetSaisie && courant.expression === expression) return
          const avaitResultat = courant.resultat !== null
          magasin.modifier({ alphabetSaisie, expression, resultat: null, motTeste: null, motSaisi: '', historique: [] })
          if (avaitResultat) rafraichirEntete()
        },
        validite: () => undefined,
        construire: () => {
          const courant = magasin.lire()
          const resultat = construireTout(courant.alphabetSaisie, courant.expression)
          if (!resultat.ok) return
          magasin.modifier({ resultat, etape: 2, vueAutomate: 'AFD minimal', masquerPuits: false, zoom: 1 })
          rendre(true)
        },
      })
    }
    const resultat = etat.resultat
    if (etat.etape === 2) {
      return creerEcranAutomates({
        resultat,
        expression: etat.expression,
        vue: etat.vueAutomate,
        masquerPuits: etat.masquerPuits,
        zoom: etat.zoom,
        changerVue: (vueAutomate) => { magasin.modifier({ vueAutomate, zoom: 1 }); rendre() },
        changerMasquage: (masquerPuits) => { magasin.modifier({ masquerPuits }); rendre() },
        changerZoom: (zoom) => { magasin.modifier({ zoom }); rendre() },
      })
    }
    return creerEcranTest({
      resultat,
      expression: etat.expression,
      motSaisi: etat.motSaisi,
      motTeste: etat.motTeste,
      automateTest: etat.automateTest,
      progression: etat.progression,
      lectureActive: etat.lectureActive,
      historique: etat.historique,
      saisir: (motSaisi) => magasin.modifier({ motSaisi }),
      tester,
      changerAutomate: (automateTest) => { arreterLecture(); magasin.modifier({ automateTest, lectureActive: false, progression: null }); rendre() },
      rejouer,
      pause: () => { arreterLecture(); magasin.modifier({ lectureActive: false }); rendre() },
      allerA: (progression) => { arreterLecture(); magasin.modifier({ progression, lectureActive: false }); rendre() },
      modifierLangage: () => allerA(1),
    })
  }

  const rafraichirEntete = (): void => {
    const nouvel = creerEntete(magasin.lire())
    entete?.replaceWith(nouvel)
    entete = nouvel
  }

  // Re-rendu complet ; le focus clavier est conservé sur l'élément de même identifiant.
  const rendre = (changementEcran = false): void => {
    const etat = magasin.lire()
    document.documentElement.dataset.theme = etat.theme
    const actif = document.activeElement instanceof HTMLElement ? document.activeElement.id : ''
    const coquille = element('div', { classe: `app-shell etape-${etat.etape}` })
    entete = creerEntete(etat)
    const principal = element('main', { classe: 'contenu-principal', attributs: { id: 'contenu' } })
    principal.append(creerContenu(etat))
    const piedPage = element('footer', { classe: 'pied-app' })
    piedPage.append(element('p', { texte: 'Auto-Check · TP Langages formels et compilation · Tous les calculs sont faits localement, sans connexion réseau.' }))
    const lienEvitement = element('a', { classe: 'lien-evitement', texte: 'Aller au contenu', attributs: { href: '#contenu' } })
    coquille.append(lienEvitement, entete, principal)
    const pied = creerPied(etat)
    if (pied) coquille.append(pied)
    coquille.append(piedPage)
    conteneur.replaceChildren(coquille)

    if (changementEcran) {
      window.scrollTo({ top: 0 })
      const titre = principal.querySelector<HTMLElement>('h1')
      titre?.setAttribute('tabindex', '-1')
      titre?.focus({ preventScroll: true })
    } else if (actif) {
      document.getElementById(actif)?.focus({ preventScroll: true })
    }
  }

  rendre()
}
