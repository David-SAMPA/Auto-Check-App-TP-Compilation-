import type { ResultatPipeline } from '../algo/pipeline'

export type Theme = 'light' | 'dark'
export type VueAutomate = 'AFN-ε' | 'AFD' | 'AFD minimal'
export type AutomateTest = 'AFD minimal' | 'AFD'
export type ResultatConstruit = Extract<ResultatPipeline, { ok: true }>

export interface EntreeHistorique {
  mot: string
  accepte: boolean
}

export interface AppState {
  etape: 1 | 2 | 3
  theme: Theme
  alphabetSaisie: string
  expression: string
  resultat: ResultatConstruit | null
  vueAutomate: VueAutomate
  masquerPuits: boolean
  zoom: number
  automateTest: AutomateTest
  motSaisi: string
  motTeste: string | null
  // Nombre de lettres déjà lues dans l'animation ; null = chemin complet affiché.
  progression: number | null
  lectureActive: boolean
  historique: EntreeHistorique[]
}

export function creerEtatInitial(theme: Theme): AppState {
  return {
    etape: 1,
    theme,
    alphabetSaisie: 'a, b',
    expression: '(a|b)*abb',
    resultat: null,
    vueAutomate: 'AFD minimal',
    masquerPuits: false,
    zoom: 1,
    automateTest: 'AFD minimal',
    motSaisi: '',
    motTeste: null,
    progression: null,
    lectureActive: false,
    historique: [],
  }
}

export function creerMagasin(initial: AppState): {
  lire: () => AppState
  modifier: (miseAJour: Partial<AppState>) => void
  abonner: (ecouteur: (etat: AppState) => void) => () => void
} {
  let etat = initial
  const ecouteurs = new Set<(etat: AppState) => void>()
  return {
    lire: () => etat,
    modifier: (miseAJour) => {
      etat = { ...etat, ...miseAJour }
      for (const ecouteur of ecouteurs) ecouteur(etat)
    },
    abonner: (ecouteur) => {
      ecouteurs.add(ecouteur)
      return () => ecouteurs.delete(ecouteur)
    },
  }
}
