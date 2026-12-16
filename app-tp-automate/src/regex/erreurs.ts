import type { ErreurSaisie, Symbole } from '../model/types'

export const CODE_ERREUR = {
  ALPHABET_VIDE: 'ALPHABET_VIDE',
  SYMBOLE_LONG: 'SYMBOLE_LONG',
  SYMBOLE_DOUBLON: 'SYMBOLE_DOUBLON',
  SYMBOLE_RESERVE: 'SYMBOLE_RESERVE',
  EXPR_VIDE: 'EXPR_VIDE',
  CARACTERE_INCONNU: 'CARACTERE_INCONNU',
  PARENTHESE_NON_FERMEE: 'PARENTHESE_NON_FERMEE',
  PARENTHESE_NON_OUVERTE: 'PARENTHESE_NON_OUVERTE',
  PARENTHESES_VIDES: 'PARENTHESES_VIDES',
  OPERATEUR_SANS_OPERANDE: 'OPERATEUR_SANS_OPERANDE',
  UNION_SANS_OPERANDE: 'UNION_SANS_OPERANDE',
  MOT_HORS_ALPHABET: 'MOT_HORS_ALPHABET',
  SYNTAXE_INVALIDE: 'SYNTAXE_INVALIDE',
} as const

// Notation de l'union : choix isolé ici (à confirmer avec l'enseignant).
export const SYMBOLE_UNION = '|'
export const OPERATEURS_POSTFIXES = ['*', '+', '?'] as const
export const SYMBOLES_RESERVES = new Set([SYMBOLE_UNION, '*', '+', '?', '(', ')', 'ε'])

export function erreurAlphabetVide(): ErreurSaisie {
  return {
    code: CODE_ERREUR.ALPHABET_VIDE,
    message: 'Saisissez au moins un symbole.',
    conseil: 'Exemple : « a, b » pour un alphabet à deux lettres.',
  }
}

export function erreurSymboleLong(symbole = ''): ErreurSaisie {
  const decoupe = [...symbole].join(', ')
  return {
    code: CODE_ERREUR.SYMBOLE_LONG,
    message: 'Chaque symbole doit être un seul caractère.',
    conseil: symbole
      ? `« ${symbole} » compte ${[...symbole].length} caractères. Séparez-les : « ${decoupe} ».`
      : 'Séparez les symboles par une virgule ou un espace.',
  }
}

export function erreurSymboleDoublon(symbole: Symbole): ErreurSaisie {
  return {
    code: CODE_ERREUR.SYMBOLE_DOUBLON,
    message: `Le symbole « ${symbole} » apparaît deux fois.`,
    conseil: `Retirez la deuxième occurrence de « ${symbole} » : un alphabet ne contient chaque symbole qu'une fois.`,
  }
}

export function erreurSymboleReserve(symbole: Symbole): ErreurSaisie {
  return {
    code: CODE_ERREUR.SYMBOLE_RESERVE,
    message: `Le symbole « ${symbole} » est réservé à la syntaxe des expressions.`,
    conseil: 'Les caractères | * + ? ( ) ε servent à écrire l’expression. Choisissez une lettre ou un chiffre.',
  }
}

export function erreurExpressionVide(): ErreurSaisie {
  return {
    code: CODE_ERREUR.EXPR_VIDE,
    message: 'Saisissez une expression régulière.',
    conseil: 'Exemple : (a|b)*abb décrit les mots qui se terminent par abb. Pour le seul mot vide, écrivez ε.',
  }
}

export function erreurCaractereInconnu(symbole: Symbole, position: number): ErreurSaisie {
  return {
    code: CODE_ERREUR.CARACTERE_INCONNU,
    message: `Le caractère « ${symbole} » (position ${position}) n'appartient pas à l'alphabet.`,
    position,
    conseil: `Ajoutez « ${symbole} » à l’alphabet, ou retirez-le de l’expression.`,
  }
}

export function erreurParentheseNonFermee(position: number): ErreurSaisie {
  return {
    code: CODE_ERREUR.PARENTHESE_NON_FERMEE,
    message: `Parenthèse ouvrante sans parenthèse fermante (position ${position}).`,
    position,
    conseil: 'Ajoutez « ) » à la fin du groupe ouvert à cet endroit.',
  }
}

export function erreurParentheseNonOuverte(position: number): ErreurSaisie {
  return {
    code: CODE_ERREUR.PARENTHESE_NON_OUVERTE,
    message: `Parenthèse fermante sans parenthèse ouvrante (position ${position}).`,
    position,
    conseil: 'Retirez cette « ) », ou ajoutez la « ( » correspondante au début du groupe.',
  }
}

export function erreurParenthesesVides(position: number): ErreurSaisie {
  return {
    code: CODE_ERREUR.PARENTHESES_VIDES,
    message: `Parenthèses vides (position ${position}).`,
    position,
    conseil: 'Placez une expression entre les parenthèses, par exemple (ab), ou retirez-les. Pour le mot vide, écrivez ε.',
  }
}

export function erreurOperateurSansOperande(symbole: string, position: number): ErreurSaisie {
  return {
    code: CODE_ERREUR.OPERATEUR_SANS_OPERANDE,
    message: `L'opérateur « ${symbole} » (position ${position}) n'a rien à répéter.`,
    position,
    conseil: `Placez « ${symbole} » juste après un symbole ou un groupe : a${symbole} ou (ab)${symbole}.`,
  }
}

export function erreurUnionSansOperande(position: number): ErreurSaisie {
  return {
    code: CODE_ERREUR.UNION_SANS_OPERANDE,
    message: `L'union « ${SYMBOLE_UNION} » (position ${position}) a besoin d'une expression de chaque côté.`,
    position,
    conseil: `Écrivez une expression de part et d’autre, par exemple a${SYMBOLE_UNION}b. Pour « rien », utilisez ε : a${SYMBOLE_UNION}ε.`,
  }
}

export function erreurMotHorsAlphabet(): ErreurSaisie {
  return {
    code: CODE_ERREUR.MOT_HORS_ALPHABET,
    message: "Le mot contient un symbole qui n'est pas dans l'alphabet.",
  }
}

export function erreurSyntaxe(position: number): ErreurSaisie {
  return {
    code: CODE_ERREUR.SYNTAXE_INVALIDE,
    message: `Expression invalide (position ${position}).`,
    position,
    conseil: 'Vérifiez l’enchaînement des symboles et des opérateurs à cet endroit.',
  }
}
