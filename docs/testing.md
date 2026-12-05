# FSTSBZ Campus — Tests et vérifications

Dernière mise à jour : 5 décembre 2026 (lots A/B/C de la démo frontend,
branche `feat/frontend-demo-12-modules`).

## 1. Commandes exactes

Toutes les commandes s’exécutent depuis `web/` :

```bash
cd web
npm install        # installer les dépendances (Node 20+, npm 10+ ; testé Node 26 / npm 11)
npm run lint       # oxlint
npm run build      # tsc -b && vite build
npm run preview    # prévisualisation du build de production
npm run dev        # serveur de développement sur http://localhost:5173
```

Scripts définis dans `web/package.json` : `dev` → `vite`,
`build` → `tsc -b && vite build`, `lint` → `oxlint`,
`preview` → `vite preview`.

## 2. Résultats réellement obtenus (5 décembre 2026)

| Vérification | Résultat |
|---|---|
| `npm run lint` (lots A, B, C) | ✅ 0 avertissement, 0 erreur |
| `npm run build` (lots A, B, C) | ✅ TypeScript + Vite OK (avertissement de taille de bundle uniquement, déjà présent à l’étape 5b) |
| Tests automatisés | ⛔ **Aucun** : il n’existe pas de lanceur de tests dans le projet (pas de Vitest, Jest ou Playwright) et aucun test automatisé n’a été écrit. |

Les résultats ci-dessus concernent la compilation et le lint uniquement.
Aucun test navigateur en direct n’a été effectué pour les lots A/B/C dans
cette session (pas de navigateur disponible) : voir la checklist manuelle
ci-dessous, **en attente**.

## 3. Checklist de QA manuelle — EN ATTENTE (à faire par le parent)

À vérifier dans un navigateur réel, en FR et en AR, à 390 px et à 1440 px :

- [ ] Toutes les routes de `web/src/App.tsx` s’ouvrent sans erreur :
      `/`, `/annonces`, `/modules`, `/cours`, `/matieres`,
      `/cours/:subjectId` (une matière existante et une inexistante), les
      21 routes `/modules/*` (dont `/modules/notes`, `/modules/flashcards`,
      `/modules/calendrier`, `/modules/services`), `/auth/*`, `/compte`,
      `/espace/etudiant`, `/espace/etudiant/notifications`,
      `/espace/enseignant`, `/espace/enseignant/annonces`,
      `/espace/administration`, `/espace/administration/annonces`,
      `/acces-refuse`, page 404.
- [ ] Les 3 tableaux de bord de rôle affichent leurs modules et leur
      navigation propre (Student / Teacher / AdminLayout).
- [ ] FR/AR + RTL : bascule de langue, direction du document, police Cairo
      en arabe, aucun débordement horizontal (`scrollWidth` égal au viewport)
      à 390 px et à 1440 px.
- [ ] Formulaires et actions démo : création d’annonce, filtres (examens,
      ressources, cours), favoris des clubs, tâches et Pomodoro du
      planificateur, publications et commentaires de la communauté, envoi de
      message, marquage des notifications comme lues, réinitialisation des
      données démo depuis `/modules`.
- [ ] Circuit des notes : enseignant crée un brouillon → soumet → l’admin
      publie → l’étudiant ne voit que les notes publiées ; journal d’audit
      (`gradeAudit`) alimenté à chaque étape.
- [ ] Badges de correction des examens et filtres de la bibliothèque
      d’examens.
- [ ] `/cours` : onglets années / spécialités, chapitres, filtres de
      ressources, cartes matières vers les espaces matières ; `/matieres` :
      recherche, cartes avec icône circulaire et indicateurs de progression
      (tâches terminées + flashcards connues ; « aucune donnée » quand la
      démo n’a ni tâche ni carte pour la matière) ; espace matière
      `/cours/:subjectId` : bannière avec compteurs et bouton « Poursuivre
      le chapitre », fil d’Ariane, onglets Cours / Examens /
      Enregistrements, sections repliables, chapitres avec progression,
      panneau « Autres matières » avec progression par matière.
- [ ] Nouveaux modules : création / modification / suppression de notes
      (lien matière / chapitre), paquets et cartes de flashcards, mode étude
      (retourner, connu / à revoir, progression par paquet), calendrier
      (vues mois / semaine / jour, événements démo + échéances des tâches +
      événements de clubs, aucune date d’examen présentée comme réelle),
      services étudiants (contenu démo uniquement, contacts = exemples).
- [ ] Tableaux de bord : citation du jour (démo, FR/AR, bouton « Commencer
      à apprendre »), minuteur Pomodoro circulaire (même minuteur que le
      planificateur, pastilles de sessions du jour), tâches, calendrier,
      événements à venir, notes, flashcards, progression — composition
      propre à chaque rôle (étudiant / enseignant / admin) ; widgets vides :
      message + bouton d’action vers le module.
- [ ] Filtres documents / examens / ressources par matière, chapitre,
      semestre et année universitaire.
- [ ] Assistant : requêtes en français, en arabe et en darija, réponses
      pertinentes, aucun débordement.
- [ ] Favoris des clubs : ajout/retrait, persistance après rechargement,
      page `/modules/favoris`.
- [ ] Console navigateur : aucune erreur applicative sur les parcours ci-dessus.
- [ ] Aucun lien cassé (navigation header/footer, hub des modules,
      tableaux de bord).

## 4. Ce qui est vérifié par le build uniquement

`npm run build` (TypeScript strict + Vite) garantit : imports résolus,
types cohérents, pages lazy-loadées compilées. Il ne garantit pas le rendu
visuel, le RTL, les interactions ni l’absence d’erreurs d’exécution : c’est
le rôle de la checklist ci-dessus.

## 5. Rappel — vérifications des étapes précédentes

Les étapes 4, 5 et 5b ont été vérifiées manuellement à 390 px et 1440 px,
en FR et en AR (navigation, menu mobile, formulaires d’authentification,
écran de configuration, console sans erreur). Voir
`DEVELOPMENT_PROGRESS.md` pour le détail. Ces vérifications ne couvrent pas
les pages des lots A/B/C.
