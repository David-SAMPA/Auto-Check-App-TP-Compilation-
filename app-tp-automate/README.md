# Auto-Check

Application web pédagogique de construction, minimisation et parcours d'automates finis pour le TP de langages formels et compilation. Cette phase produit une application statique, sans service distant ni dépendance d'exécution.

## Installation et commandes

Prérequis : Node.js compatible avec Vite 8.

```sh
npm install
npm run dev
npm test
npm run build
npm run preview
```

Le build est généré dans `dist/` et utilise des chemins relatifs pour pouvoir être servi depuis un sous-dossier. L'application propose trois étapes: définition du langage, visualisation de l'AFN-ε/AFD/AFD minimal, puis reconnaissance d'un mot avec trace et historique.

## Structure

- `src/model` : types et utilitaires purs sur les automates.
- `src/regex` : tokenisation, analyse syntaxique, validation et postfixe.
- `src/algo` : Thompson, déterminisation, complétion, minimisation et reconnaissance.
- `src/ui` et `src/styles` : écrans web, composants accessibles et dessin SVG.
- `tests` : cas de référence Vitest exécutés dans Node.js.

## Fonctionnalités

- **Écran 1 · Langage** : validation en direct, erreurs avec position, caractère fautif souligné et conseil de correction ; barre d'insertion des opérateurs (dont ε) ; exemples prêts à l'emploi ; rappel de la syntaxe.
- **Écran 2 · Automates** : AFN-ε (Thompson), AFD complété (table Dtran et composition des états), AFD minimal (partitions Π0…Πn) ; dessin SVG avec zoom ; signalement de l'état puits.
- **Écran 3 · Test** : verdict, explication du résultat, séquence de configurations, lecture pas à pas animée, vérification par les trois méthodes et contrôle sur l'AFD minimal, historique.
- **Explication d'un refus** (`src/algo/reconnaissance/diagnostic.ts`) : Auto-Check distingue un mot qui s'arrête dans un état non final (il indique la fin manquante) d'un mot qui entre dans un état sans issue (il indique la lettre fautive et les lettres encore possibles). Il propose aussi la **correction la plus proche** (distance d'édition minimale : ajout, suppression ou remplacement de lettres), à tester en un clic.

## Hypothèses

- `|` désigne l'union et `+` signifie « une fois ou plus »; cette notation devra être confirmée auprès de l'enseignant.
- La minimisation part de l'AFD complété; les mots sont évalués sur cet automate complet.
- Les positions dans les messages d'erreur commencent à 1 ; la première erreur rencontrée de gauche à droite est signalée.
- La notation de l'union est isolée dans la constante `SYMBOLE_UNION` (`src/regex/erreurs.ts`).
- L'écran 3 affiche par défaut le chemin sur l'AFD minimal (mêmes noms d'états que la séquence de configurations du cours). Une bascule permet d'afficher l'AFD complété, sur lequel les trois méthodes sont exécutées.
- Le stockage du thème est facultatif et protégé contre les restrictions du navigateur.
- L'interface est conçue mobile-first; les dessins et tableaux larges défilent à l'intérieur de leur propre conteneur.

La version desktop, Electron et le site vitrine sont hors périmètre de cette phase. Le code algorithmique ne dépend pas du DOM et reste séparé de l'interface.