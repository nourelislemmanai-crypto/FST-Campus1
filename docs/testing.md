# FSTSBZ Campus — Tests et vérifications

Dernière mise à jour : 6 décembre 2026 (Mode Démo et tableau de bord
étudiant, branche `feat/frontend-demo-12-modules`, HEAD `7ccb9ee`).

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
| `npm run lint` (Mode Démo + tableau de bord, HEAD `7ccb9ee`) | ✅ 0 avertissement, 0 erreur |
| `npm run build` (Mode Démo + tableau de bord, HEAD `7ccb9ee`) | ✅ TypeScript + Vite OK (~787 ms–1,3 s) |
| QA navigateur Mode Démo (6 déc. 2026) | ✅ 5 scénarios, tous PASS, 0 bug (§6) |
| QA navigateur tableau de bord étudiant (6 déc. 2026) | ✅ 14/15 PASS, 2 bugs trouvés puis corrigés (§7) |
| Re-vérification B1/B2 (6 déc. 2026) | ✅ 11/11 PASS, 0 bug restant (§7) |

Les résultats ci-dessus concernent la compilation et le lint uniquement.
Aucun test navigateur en direct n’a été effectué pour les lots A/B/C dans
cette session (pas de navigateur disponible) : voir la checklist manuelle
ci-dessous, **en attente**.

## 3. Checklist de QA manuelle — EN ATTENTE (à faire par le parent)

Les points du tableau de bord étudiant et du Mode Démo sont désormais
couverts par les QA navigateur des §6–§7 ci-dessous ; le reste de cette
checklist (autres modules, tableaux de bord enseignant/admin en
profondeur, circuit des notes complet, assistant) reste à vérifier
manuellement.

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

## 6. QA Mode Démo — 6 décembre 2026, tous PASS, 0 bug

Rapport : `~/workspace/fst-campus-qa/demo-mode/REPORT.md` (21 captures,
résultats JSON, scripts). Branche `feat/frontend-demo-12-modules`, HEAD
`359007e`. Chrome headless local 158 piloté par CDP ; aucune modification
de fichier source ; serveurs et Chrome arrêtés en fin de run ; aucun
`web/.env.local` créé.

| Scénario | Résultat |
|---|---|
| **A — Démo activée** (dev, `VITE_DEMO_MODE=true`, sans vars Supabase) | ✅ Connexion démo 3 rôles → tableaux de bord avec bannière « Démo » ; déconnexion ; rôle incorrect → `/acces-refuse` ; `/compte` : profils fictifs en champs désactivés + notice lecture seule, admin : 5 permissions ; inscription / mot de passe oublié : notice démo ; pages modules ; AR RTL ; aucun débordement 390/1440 px ; **0 erreur console, 0 requête en échec, 0 appel supabase.co** |
| **B — Démo désactivée** (dev, sans variable, sans vars Supabase) | ✅ `/auth/login` et `/auth/register` affichent `ConfigErrorPage`, pas de connexion démo ; pages publiques toujours rendues ; session démo périmée effacée et sans effet |
| **C — Mode réel intact** (build avec vars fictives bien formées `https://test-ref.supabase.co` / `sb_publishable_test123`, `vite preview`) | ✅ Formulaires réels email + mot de passe, pas de démo, pas de `ConfigErrorPage`, aucune marque démo ; 0 erreur console, 0 requête en échec |
| **D — Sécurité production** (build avec `VITE_DEMO_MODE=true`, sans vars Supabase, `vite preview`) | ✅ `/auth/login` et `/auth/register` affichent `ConfigErrorPage`, **aucune connexion démo dans le build de production** ; session démo périmée sans effet |
| **E — Préséance de l’auth réelle** (dev, variable activée + vars Supabase fictives) | ✅ Formulaires réels, démo non proposée malgré la variable ; session démo sans effet |

Limites honnêtes : la connexion réelle n’a pas été tentée (aucun vrai
projet Supabase — non revendiquée) ; le libellé démo des données
(`/modules`, « données locales de démonstration ») apparaît aussi en
mode réel (étiquetage pré-existant, pas une fuite du Mode Démo) ; le
formulaire réel s’affiche lentement contre un hôte fictif injoignable
(vérification de session en attente), sans que cela soit un défaut de
l’application. Les 10 FAIL bruts initiaux étaient des artefacts du
harnais, chacun re-vérifié PASS (voir le rapport).

Commandes utilisées (depuis `web/`) :

```bash
VITE_DEMO_MODE=true npm run dev -- --port 5173 --host 127.0.0.1   # A, E
npm run dev -- --port 5173 --host 127.0.0.1                        # B
VITE_SUPABASE_URL=https://test-ref.supabase.co \
  VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_test123 npm run build  # C, E
VITE_DEMO_MODE=true npm run build                                  # D
npm run preview -- --port 4173 --host 127.0.0.1                    # C, D
```

## 7. QA tableau de bord étudiant (layout maquette) — 6 décembre 2026

Rapport : `~/workspace/fst-campus-qa/dashboard-mockup/REPORT.md`
(7 captures, résultats JSON, scripts). Re-vérification :
`~/workspace/fst-campus-qa/dashboard-mockup/recheck/REPORT.md`.
Branche `feat/frontend-demo-12-modules`, HEAD `01eacda` puis `7ccb9ee`
après correctifs. Chrome headless local piloté par CDP, dev
`VITE_DEMO_MODE=true` sans vars Supabase, connexion démo Étudiant ;
aucune modification de fichier source ; base démo restaurée au seed
exact après chaque run.

**Premier run (HEAD `01eacda`) : 14/15 PASS.**

| Check | Résultat |
|---|---|
| Hero + 4 statistiques | ✅ « Bonjour, Étudiante Démo ! », poster visible, « Voir mon profil » → `/compte`, badge « FSTSBZ Sidi Bouzid » ; 6 matières, examen 15 déc. 2026, 4 tâches, 20 % + 100 min |
| Mes matières | ✅ 4 cartes avec chips / progression, clic → `/cours/sub-web` |
| Mon calendrier | ✅ Grille décembre 2026, 6 déc. surligné, 11 pastilles, prev/next Nov↔Déc, « Tout voir » → `/modules/calendrier` |
| Prochains examens | ✅ Session d’examens 15 déc. 2026, aucune date 2025 |
| Pomodoro | ✅ 25:00 → 24:57 au clic, « Pause », réinitialisation → 25:00 |
| Ressources rapides | ✅ 4 tuiles vers les bons modules |
| Clubs | ✅ Rejoindre 42 → 43 → 42, « Quitter » ↔ « Rejoindre » |
| Annonces, citation, notes, flashcards, accès rapides, événements, progression | ✅ Contenus démo rendus |
| Sidebar étudiant | ✅ Fond navy `rgb(23,59,103)`, actif bleu, badge « Mode Démo — Données simulées » |
| Aucune donnée maquette | ✅ Ni « Jane Doe », ni 72 %, ni déc. 2025 ; le 20 % affiché est calculé |
| Responsive + console | ✅ Aucun débordement 390/768/1440 px ; 0 erreur console, 0 requête en échec, 0 appel Supabase |
| AR | ✅ `dir=rtl`, titres arabes, sidebar navy à droite, aucun débordement 1440/390 px |
| Tableaux de bord enseignant / admin | ✅ Sidebar claire, pas de crash |
| Régression login/logout, `/compte` | ✅ Déconnexion, reconnexion, profil fictif 4/4 champs désactivés |
| To-do → statistique | ❌ **B1** (voir ci-dessous) |

**B1 (majeur) — statistique « Tâches en cours » figée après avoir
coché une tâche.** Cause : chaque `useDemoCollection` gardait son
propre état local ; `update()` ne rafraîchissait que l’instance
appelante. Correctif (`7ccb9ee`) : publication de chaque écriture du
magasin (`subscribeCollection` dans `store.ts`) et re-lecture des
instances à la notification.

**B2 (mineur) — titres de tâches invisibles à 1440 px.** Cause : la
ligne mono-ligne (`truncate` + bloc matière·date `shrink-0`) écrasait
le titre à 0 px dans la colonne étroite. Correctif (`7ccb9ee`) : ligne
sur deux lignes (case + titre enveloppé, matière·date dessous).

**Re-vérification (HEAD `7ccb9ee`) : 11/11 PASS, 0 bug restant.**
B1 mesuré : clic réel → stat 4 → **3** et Progression « 1 sur 5 » →
« **2 sur 5** » à T+1 s, T+2 s, T+3 s, **sans rechargement** ;
contre-vérification : tâche créée dans `/modules/planner` → stat 3 →
**4** et « **2 sur 6** » au retour sur le tableau de bord. B2 mesuré :
titres **201 px à 1440 px** et **252 px à 390 px**, `scrollWidth =
clientWidth` (aucune troncature), rendu sur 2 lignes. Régression :
hero, statistiques, matières, calendrier, Pomodoro, 0 débordement
390/1440 px, 0 erreur console.
