# Prompt : rédaction du rapport de TP « Auto-Check »

> À donner tel quel à l'agent IA chargé de rédiger le rapport. Projet : TP de **Langages formels et compilation** (INF321, Université de Dschang), thème **reconnaissance de langage régulier**. L'application s'appelle **Auto-Check**.

---

## 0. Ta mission

Tu rédiges le **rapport final du TP** qui accompagne l'application Auto-Check. Le lecteur est l'**enseignant** (Prof. Tchoupé Tchendji Maurice), qui connaît parfaitement la théorie. Il veut vérifier trois choses :

1. les **méthodes de son support de cours** ont été suivies à la lettre (Thompson, ε-fermeture, Transiter, Détats/Dtran, état puits, partitions successives, algorithme de reconnaissance, configurations) ;
2. l'application **fonctionne** et le **jeu de tests** le prouve (cas de référence `(a|b)*abb` inclus) ;
3. l'équipe sait **expliquer ses choix** de conception et leurs limites.

Ton : académique, sobre, précis, en **français**. Phrases courtes. Pas de remplissage, pas de superlatifs, pas de marketing.

---

## 1. Règles impératives

1. **Lis toutes les sources (§2) avant d'écrire.** Le code fait foi : si un document et le code divergent, décris ce que fait le code et signale l'écart.
2. **N'invente aucun résultat.** Chaque chiffre (nombre d'états, de tests, partitions, configurations) doit être **vérifié** en exécutant le code ou en lisant les tests. Lance `npm test` dans `app-tp-automate/` et reporte le nombre exact de tests et de fichiers de test qui passent.
3. **Cite le support de cours** par numéro de diapositive quand tu rappelles une méthode (ex. « algorithme de reconnaissance, diapositive 68 »).
4. **Respecte la terminologie du cours** :
   - **Détats** : l'ensemble des états de l'AFD construits pendant la déterminisation (ex. Détats = {A, B, C, D, E}) ;
   - **Dtran** : la table de transition de l'AFD obtenue (diapositives 79 à 81) ;
   - **ε-fermeture(T)** et **Transiter(T, a)** (diapositives 77 et 78) ;
   - **configuration** (q, w), relation ⊢, acceptation (q0, w) ⊢* (q, ε) avec q ∈ F (diapositives 63 et 64) ;
   - **état puits / état mort** (diapositives 58 et 83 à 84) ;
   - **partitions successives** Π0, Π1… (diapositives 83 à 86) ;
   - **algorithme de reconnaissance** (diapositive 68), et non « algorithme du cours ».
5. **Distingue clairement** ce qui vient du cours et ce qui est un **complément** ajouté par l'équipe (diagnostic des refus, correction la plus proche, dessin SVG, animation). Présente ces compléments comme des aides pédagogiques, jamais comme des méthodes du cours.
6. **Laisse des emplacements** visibles pour ce que tu ne peux pas connaître : `[NOM DU CHEF DE GROUPE]`, `[MEMBRE 1]`, `[DATE DE RENDU]`, `[RÉPARTITION DES TÂCHES]`. Ne les remplis pas toi-même.
7. **Captures d'écran** : produis-les toi-même à partir de l'application lancée en local (§7). Si tu ne peux pas, laisse un cadre `[CAPTURE : description précise de ce qu'elle doit montrer]`.
8. Format de sortie : **LaTeX compilable avec xelatex** (classe `report` ou `article`, `babel` français, `amsmath`, `tikz` autorisé pour les automates), dans le même esprit que le document de conception. Fichier principal : `rapport/rapport.tex`, figures dans `rapport/figures/`. Si l'utilisateur demande un autre format (Word, Markdown), adapte sans changer le contenu.

---

## 2. Sources à lire (dans cet ordre)

| Source | Chemin | Ce que tu y trouves |
|---|---|---|
| Document de conception | `TP_Langages_Formels_Conception.pdf` (fourni par l'utilisateur) | Objectifs, exigences E1 à E8, architecture prévue, écrans, plan, jeu de tests (§8) |
| Support de cours | `Support - Théorie des langages et introduction à la compilation-IN3.pdf` (fourni par l'utilisateur) | Définitions et algorithmes officiels, numéros de diapositives |
| Brief d'implémentation | `BRIEF IMPLEMENTATION AUTO CHECK.md` | Spécifications détaillées, messages d'erreur exacts, tests de référence, décisions par défaut |
| README | `app-tp-automate/README.md` | Commandes, structure, fonctionnalités, hypothèses retenues |
| Code source | `app-tp-automate/src/` | La réalité de l'implémentation (voir §4) |
| Tests | `app-tp-automate/tests/` | Les preuves de bon fonctionnement |
| Application en ligne | https://auto-check-app.vercel.app/ | Version web déployée (vérifie qu'elle correspond au code avant de la citer) |

---

## 3. Contexte à présenter

- **But du TP** : l'utilisateur saisit un alphabet Σ, puis une expression régulière vérifiée en arrière-plan ; le programme construit l'automate, l'affiche et le minimise ; l'utilisateur saisit un mot, le programme répond s'il appartient au langage et montre la séquence de configurations.
- **Ordre logique** : l'automate est construit dès que l'expression est valide ; le test des mots s'appuie sur l'AFD **complété**.
- **Choix de livraison** : le document de conception prévoyait une application de bureau Electron. L'équipe a **finalement livré une application web** (TypeScript, Vite), déployée sur Vercel, utilisable sans installation depuis un navigateur. Présente ce choix, ses avantages (aucune installation, multiplateforme, mobile) et le fait qu'Electron reste possible sans réécriture (le code n'utilise ni réseau ni API spécifique).

---

## 4. Architecture réelle à décrire

Pile : **TypeScript strict**, HTML, CSS, **Vite** (build), **Vitest** (tests), aucune dépendance d'exécution, aucun framework d'interface.

| Dossier / fichier | Rôle |
|---|---|
| `src/model/types.ts`, `automate.ts` | Types partagés (`Automate`, `Transition`, `EtatInfo`, `Noeud`, `ErreurSaisie`) et utilitaires purs (table déterministe, complétude, états accessibles) |
| `src/regex/tokeniser.ts`, `analyseur.ts`, `validateur.ts`, `erreurs.ts`, `postfixe.ts` | Découpage en jetons, **analyse par descente récursive** vers un arbre syntaxique, validation de l'alphabet et de l'expression, messages d'erreur avec position et conseil, forme postfixée |
| `src/algo/construction/thompson.ts` | ER → AFN-ε (Thompson) |
| `src/algo/construction/epsilon.ts` | ε-fermeture et Transiter |
| `src/algo/construction/determinisation.ts` | AFN-ε → AFD (Détats, Dtran) |
| `src/algo/construction/completion.ts` | Ajout de l'état puits `p` |
| `src/algo/construction/minimisation.ts` | Partitions successives |
| `src/algo/reconnaissance/algoSupport.ts`, `configurations.ts`, `parcoursAutomate.ts`, `verdict.ts` | Les trois méthodes de reconnaissance et leur comparaison |
| `src/algo/reconnaissance/diagnostic.ts` | Complément : explication d'un refus et correction la plus proche |
| `src/algo/pipeline.ts` | Chaîne complète : alphabet + expression → tous les automates |
| `src/state/appState.ts` | Magasin d'état partagé entre les écrans |
| `src/ui/` | Trois écrans, composants, dessin SVG (`dessin/layout.ts`, `dessin/dessinAutomate.ts`), textes d'explication (`utils/explications.ts`) |

Points à souligner : `model`, `regex` et `algo` sont des **fonctions pures**, sans DOM, testées en ligne de commande ; l'interface n'est qu'un habillage. Insère un schéma de la chaîne de traitement : ER → arbre/postfixe → AFN-ε → AFD → AFD complété → AFD minimal, et test du mot sur l'AFD complété.

---

## 5. Contenu technique à expliquer (vérifie chaque point dans le code)

### 5.1 Analyse de l'expression régulière
- Syntaxe prise en charge : `ε`, symbole, union `|`, concaténation implicite, `*`, `+`, `?`, parenthèses. Priorités : `* + ?` > concaténation > `|`, associativité à gauche (diapositive 49).
- Grammaire de la descente récursive : `expr := terme ('|' terme)*` ; `terme := facteur+` ; `facteur := base ('*' | '+' | '?')*` ; `base := SYMBOLE | 'ε' | '(' expr ')'`. Fais le lien avec l'analyse par descente récursive du cours (partie analyse syntaxique, diapositives 47 à 53).
- La **première erreur rencontrée de gauche à droite** est signalée avec sa position (1 = premier caractère) et un conseil de correction.
- Reproduis le tableau des **codes d'erreur et messages exacts** (`src/regex/erreurs.ts`) : alphabet vide, symbole long, doublon, symbole réservé, expression vide, caractère inconnu, parenthèse non fermée, parenthèse non ouverte, parenthèses vides, opérateur sans opérande, union sans opérande, mot hors alphabet.
- Forme postfixée : `(a|b)*abb` → `ab|*a.b.b.`.
- Notation de l'union isolée dans la constante `SYMBOLE_UNION` (le cours utilise parfois `+` pour l'union).

### 5.2 Construction de Thompson (diapositives 74 à 76)
- Règles : ε, symbole, union, concaténation (fusion de l'état final du premier avec l'état initial du second), étoile ; `r+ = r r*`, `r? = r|ε`.
- Ordre d'allocation des numéros qui redonne **exactement la numérotation du cours** : pour `(a|b)*abb`, 11 états numérotés de 0 à 10, initial 0, final 10. Donne la liste des transitions et dessine l'AFN.

### 5.3 Déterminisation (diapositives 77 à 81)
- Algorithme : état de départ = ε-fermeture(q0) ; tant qu'un état T de **Détats** n'est pas marqué, pour chaque lettre a : U = ε-fermeture(Transiter(T, a)) ; si U est nouveau, l'ajouter à Détats ; Dtran[T, a] = U.
- Résultat sur l'exemple : **Détats = {A, B, C, D, E}** avec A = {0,1,2,4,7}, B = {1,2,3,4,6,7,8}, C = {1,2,4,5,6,7}, D = {1,2,4,5,6,7,9}, E = {1,2,4,5,6,7,10} ; état de départ A, état d'acceptation E ; table **Dtran** : A→(B, C), B→(B, D), C→(B, C), D→(B, E), E→(B, C).
- Un ensemble vide ne crée pas d'état : la transition reste absente (d'où la complétion).

### 5.4 Complétion (diapositive 58)
- Si une transition manque, ajout d'un état puits `p`, non final, bouclant sur toutes les lettres. Exemple `ab` sur {a, b} : AFD à 3 états, complété à 4 états avec `p`. Pour `(a|b)*abb`, aucun puits n'est ajouté.

### 5.5 Minimisation (diapositives 82 à 86)
- Π0 = {F, Q∖F}, raffinement jusqu'à stabilité, un représentant par groupe.
- Résultat sur l'exemple : Π0 = {{E}, {A,B,C,D}}, Π1 = {{E}, {A,B,C}, {D}}, Π2 = Π3 = {{E}, {D}, {A,C}, {B}} ; AFD minimal à 4 états q0 = {A,C}, q1 = B, q2 = D, q3 = E.
- **Écart assumé avec l'étape (5) du cours** : l'application **conserve l'état puits** dans l'AFD minimal (pour garder une fonction de transition totale et tester les mots), et propose seulement de le masquer sur le dessin. Explique ce choix.

### 5.6 Reconnaissance d'un mot : trois méthodes qui doivent concorder
1. **Algorithme de reconnaissance** (diapositive 68) : `q := q0 ; pour chaque lettre c : q := transition(q, c) ; si q ∈ F alors « oui » sinon « non »`.
2. **Méthode des configurations** (diapositives 63 et 64) : (q0, w) ⊢ (q1, w′) ⊢ … ⊢ (q, ε). Exemples à reproduire : `aabb` → (q0, aabb) ⊢ (q1, abb) ⊢ (q1, bb) ⊢ (q2, b) ⊢ (q3, ε), accepté ; `abba` → (q0, abba) ⊢ (q1, bba) ⊢ (q2, ba) ⊢ (q3, a) ⊢ (q1, ε), refusé.
3. **Parcours de l'automate** (diapositive 59) : recherche d'un chemin dans le graphe à partir de la liste des transitions ; ce chemin est surligné sur le dessin.
- `verdict.ts` lance les trois méthodes sur l'AFD complété et signale toute discordance. Un contrôle supplémentaire est fait sur l'AFD minimal.
- Vérification préalable : un mot contenant un symbole hors de Σ est rejeté avec un message dédié.

### 5.7 Complément pédagogique : explication des refus (`diagnostic.ts`, `explications.ts`)
- Distinction de deux causes de refus :
  - **fin non finale** : le mot est lu en entier mais s'arrête dans un état non final ; l'application calcule le **plus court suffixe** qui mène à un état final (parcours en largeur) ;
  - **impasse** : à une lettre donnée, l'automate entre dans un état depuis lequel aucun état final n'est accessible (état puits ou état « mort ») ; l'application indique la position, la lettre fautive et les lettres qui permettaient encore de continuer.
- **Correction la plus proche** : mot accepté à distance d'édition minimale (ajout, suppression, remplacement de lettres), calculée par un parcours 0-1 sur les couples (état, nombre de lettres lues). Exemples : `ab` → ajouter « b » à la fin → `abb` ; `abba` → supprimer la 4e lettre → `abb` ; pour `ab` sur `ba` : deux remplacements → `ab`.
- Présente cette partie comme un **apport de l'équipe** qui rend l'outil plus pédagogique, appuyé sur les notions du cours (états accessibles, états productifs).

### 5.8 Dessin des automates
- SVG généré à la main : état initial pointé par une flèche « initial », états finaux en double cercle, état puits en pointillés, transitions regroupées (`a, b`), boucles, arcs de retour courbés, ε-transitions en tirets.
- Placement : pour l'AFN-ε, couches par **plus long chemin** (disposition du cours, de 0 à 10) ; pour les AFD, couches par **parcours en largeur**.

---

## 6. Interface à présenter (avec captures)

L'application comporte **trois écrans** reliés par une barre d'étapes (une étape n'est accessible que si la précédente est valide) :

1. **Langage** : saisie de l'alphabet et de l'expression, validation en direct (message vert « Expression valide » ou message rouge avec position, caractère fautif souligné et conseil), exemples cliquables, bouton « Construire l'automate ».
2. **Automates** : onglets AFN-ε / AFD / AFD minimal avec nombre d'états ; dessin avec zoom ; table de transitions δ ; pour l'AFD, l'ensemble **Détats** et le contenu de chaque état ; pour l'AFD minimal, les partitions Π0…Πn et les états obtenus ; bandeau « AFD complété : état puits p ajouté » le cas échéant.
3. **Test d'un mot** : verdict « … appartient / n'appartient pas au langage », explication « Pourquoi », propositions « Comment le faire accepter ? », séquence de configurations et tableau de lecture pas à pas, vérification par les trois méthodes, chemin surligné et animation, historique des mots testés.

Mentionne aussi : thèmes clair et sombre, interface responsive (mobile, tablette, ordinateur), accessibilité (clavier, messages lus par les lecteurs d'écran, jamais la couleur seule).

---

## 7. Captures d'écran à produire

Lance l'application : `cd app-tp-automate && npm install && npm run dev`, puis ouvre http://localhost:5173/. Produis au minimum :

| Figure | Contenu |
|---|---|
| F1 | Écran 1 avec `(a|b)*abb` sur {a, b} et « Expression valide » |
| F2 | Écran 1 avec une erreur, par exemple `(a|c` : message, position, caractère souligné, conseil |
| F3 | Écran 2, onglet AFN-ε de `(a|b)*abb` (états 0 à 10) |
| F4 | Écran 2, onglet AFD : Détats = {A, B, C, D, E} et table de transitions |
| F5 | Écran 2, onglet AFD minimal : partitions Π0 à Π3 et 4 états |
| F6 | Écran 2 pour `ab` : bandeau « AFD complété : état puits p ajouté » |
| F7 | Écran 3, mot accepté `aabb` : verdict, configurations, trois méthodes |
| F8 | Écran 3, mot refusé `abba` : explication et correction proposée |
| F9 | Écran 3, langage `ab`, mot `ba` : impasse vers l'état puits, transition fautive en rouge |
| F10 | Vue mobile (largeur 390 px) d'un des écrans |

---

## 8. Jeu de tests à présenter

- Commandes : `npm test` (Vitest), `npm run build`. Donne le **nombre exact** de tests et de fichiers de test qui passent (au moment de la rédaction : 77 tests dans 5 fichiers, à revérifier).
- Fichiers : `tests/regex/validateur.test.ts`, `tests/algo/pipeline.test.ts`, `tests/algo/diagnostic.test.ts`, `tests/ui/explication.test.ts`, `tests/ui/layout.test.ts`.
- Reprends en tableau le **jeu de tests du document de conception (§8)** et indique pour chaque ligne le résultat obtenu :

| Expression | Alphabet | Acceptés | Refusés |
|---|---|---|---|
| `(a|b)*abb` | {a, b} | abb, aabb, babb, ababb | ab, abba, ε |
| `a*b` | {a, b} | b, aab | a, ba |
| `(ab)*` | {a, b} | ε, ab, abab | a, aba, ba |
| `a+b?` | {a, b} | a, aaa, ab, aab | b, abb |
| `(0|1)*1` | {0, 1} | 1, 01, 101 | ε, 10 |
| `a(ab|a)*b` | {a, b} | ab, aab, aaab, aabb | a, b, abb |
| `a*bc+` | {a, b, c} | bc, abcc, aabc | b, ac, bcb |
| `a(b|c)*` | {a, b, c} | a, abcb, ac | ba, aa |
| `ab` (complétion) | {a, b} | ab | a, b, abb, ba |

- Expressions invalides : `(a|b`, `|a`, `a|`, `*a`, `()`, `a)`, `abc`, expression vide, alphabet vide, `a, a`, `ab` comme symbole ; donne le code et la position attendus.
- Invariants : nombre d'états de l'AFD minimal (`(a|b)*abb` → 4, `(ab)*` → 3, `a*b` → 3, `ab*` → 3, `(0|1)*1` → 2, `ab` → 4) ; `a*` accepte ε ; **concordance des trois méthodes** sur tous les mots ; la correction proposée est toujours acceptée.

---

## 9. Plan du rapport attendu

1. **Page de garde** : Université de Dschang, Faculté des Sciences, Département de Mathématiques-Informatique ; INF321 Langages formels et compilation ; titre « Auto-Check : reconnaissance de langage régulier » ; enseignant ; `[NOM DU CHEF DE GROUPE]`, `[MEMBRES]`, `[DATE DE RENDU]`.
2. **Résumé** (10 lignes au plus).
3. **Introduction** : contexte, objectifs, plan du rapport.
4. **Cahier des charges** : exigences E1 à E8 et non fonctionnelles, avec un tableau « exigence → où elle est couverte → statut ».
5. **Rappels théoriques** (diapositives citées) : alphabet, mot, langage, expressions régulières et priorités, AFN-ε / AFN / AFD, configurations, théorème de Kleene.
6. **Conception et architecture** (§4) avec schéma de la chaîne de traitement.
7. **Réalisation des algorithmes** (§5.1 à §5.6) avec pseudo-code et exemple déroulé `(a|b)*abb` à chaque étape.
8. **Compléments pédagogiques** (§5.7, §5.8).
9. **Interface utilisateur** (§6) avec captures (§7).
10. **Tests et validation** (§8).
11. **Déploiement** : version web sur Vercel, commandes, possibilité d'Electron.
12. **Organisation du travail** : `[RÉPARTITION DES TÂCHES]`, dépôt Git, étapes du plan de réalisation.
13. **Difficultés rencontrées, limites et perspectives** : notation de l'union (`|` ou `+`), classes de caractères `[a-z]` non prises en charge, ensemble vide ∅ absent de la syntaxe, état puits conservé dans l'AFD minimal, version de bureau non livrée, pistes d'amélioration.
14. **Conclusion**.
15. **Annexes** : guide d'utilisation pas à pas, tableau complet des messages d'erreur, extraits de code commentés (Thompson, déterminisation, minimisation, reconnaissance), sortie complète de `npm test`.

Longueur visée : **20 à 30 pages** hors annexes.

---

## 10. Points à vérifier avant de rendre

- Chaque chiffre et chaque table de l'exemple `(a|b)*abb` correspond **exactement** à la sortie du code et au support de cours.
- La terminologie du §1.4 est respectée partout (Détats, Dtran, ε-fermeture, Transiter, configuration, algorithme de reconnaissance).
- Les compléments de l'équipe sont présentés comme tels.
- Les emplacements `[...]` restent visibles pour l'équipe.
- Le document compile sans erreur.
