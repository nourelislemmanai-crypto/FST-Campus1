# FSTSBZ Campus — Plan de l'application Android

Dernière mise à jour : 5 décembre 2026. **Document de planification
uniquement.**

> **Aucun développement Android ne démarre avant la validation du
> rapport final par l'utilisateur.** Ce document prépare le travail :
> architecture, périmètre, ordre des modules et dépendances. Le dossier
> `android/` du dépôt est aujourd'hui vide : aucun projet Android
> n'existe. Aucun code n'est écrit ici, aucune dépendance n'est
> installée, aucun compte ni service n'est créé.

## 1. Décisions et périmètre

Décisions validées le 5 décembre 2026 (`docs/ROADMAP.md` §8,
`docs/architecture.md` §9) :

- **Android natif uniquement** : Java + XML, Android Studio. **Pas de
  WebView, pas de Capacitor, pas d'emballage de l'application web.**
- **Même backend que le site web** : le même projet Supabase
  (PostgreSQL, Auth, Storage, RLS). Aucun backend séparé, aucune
  duplication des règles métier : les tables, les politiques RLS et les
  règles de publication des notes sont celles de
  `docs/supabase-integration-plan.md`.
- **Utilisateurs** : Étudiant, Enseignant, Administrateur.
- **Langues** : français et arabe, avec RTL réel.
- **Carte du campus simple** : plan statique avec points d'intérêt,
  sans navigation intérieure ni GPS.
- **Modules de vie de campus inclus** : Objets trouvés, Stages et Clubs
  font partie du périmètre, au même titre que les modules académiques.

Conséquence directe : l'application Android ne peut pas fonctionner
avant que le backend soit en place. Elle dépend du plan d'intégration
Supabase (§11) : sans migrations appliquées, sans premier
administrateur et sans données officielles, l'application n'a rien à
afficher d'autre qu'un écran de configuration — exactement comme le
web aujourd'hui.

## 2. Architecture

### 2.1 Structure du projet

```text
android/
├── app/
│   ├── src/main/
│   │   ├── java/com/fstsbzcampus/
│   │   │   ├── MainActivity.java        # activité unique + Navigation
│   │   │   ├── data/
│   │   │   │   ├── api/                 # clients Retrofit (PostgREST, Auth, Storage)
│   │   │   │   ├── local/               # base Room (cache hors-ligne)
│   │   │   │   ├── repository/          # un repository par module
│   │   │   │   └── model/               # modèles (miroirs des types web)
│   │   │   ├── ui/
│   │   │   │   ├── auth/                # connexion, inscription, mot de passe oublié
│   │   │   │   ├── home/                # accueil public
│   │   │   │   ├── student/             # espace étudiant
│   │   │   │   ├── teacher/             # espace enseignant
│   │   │   │   ├── admin/               # espace administration
│   │   │   │   └── modules/             # un package par module (annonces, notes, …)
│   │   │   └── util/                    # session, langue/RTL, téléchargements, notifications
│   │   ├── res/
│   │   │   ├── layout/                  # écrans XML (un layout par écran/fragment)
│   │   │   ├── values/ / values-ar/     # chaînes FR (défaut) et AR, couleurs, thèmes
│   │   │   ├── drawable/                # icônes vectorielles, logo
│   │   │   └── navigation/              # graphe de navigation
│   │   └── AndroidManifest.xml
│   └── build.gradle                     # dépendances (voir §2.3)
```

### 2.2 Modèle : activité unique + MVVM + repository

- **Activité unique** (`MainActivity`) + Navigation Component
  (fragments, graphe de navigation, destinations par rôle). La
  navigation par rôle reprend les trois espaces du web :
  `StudentLayout`, `TeacherLayout`, `AdminLayout`
  (`web/src/layouts/`).
- **MVVM** : un `ViewModel` par écran, `LiveData` / `StateFlow` vers
  l'interface, aucune requête réseau dans les fragments.
- **Couche repository** : un repository par module (ex.
  `AnnouncementsRepository`, `GradesRepository`), seule couche qui
  parle au réseau. Les écrans ne connaissent que les repositories.
  C'est le pendant Android des services web de
  `web/src/services/` (modèle : `services/announcements.ts`).
- **Modèles** : miroirs des types TypeScript de
  `web/src/types/database.ts` (`Profile`, `AcademicAnnouncement`,
  `NotificationRecord`, …), des futures tables de
  `docs/supabase-integration-plan.md` §2.2 et des types démo
  `web/src/features/demo/types.ts` (`StudyNote`, `FlashcardDeck`,
  `Flashcard`, `CalendarEvent`) pour les nouveaux modules. Mêmes noms de champs
  (`title_fr`, `title_ar`, `is_published`, …) pour que web et Android
  lisent les mêmes lignes.

### 2.3 Accès à Supabase depuis Android

**Il n'existe pas de SDK Android officiel Supabase.** L'accès se fait
par les API REST de Supabase, via Retrofit + OkHttp :

| API Supabase | Usage Android |
|---|---|
| PostgREST (`/rest/v1/...`) | Lecture/écriture des tables, avec l'en-tête `Authorization: Bearer <jwt>` et `apikey: <publishable>` ; la RLS s'applique exactement comme pour le web |
| GoTrue (`/auth/v1/...`) | Inscription, connexion, rafraîchissement du jeton, mot de passe oublié, déconnexion |
| Storage (`/storage/v1/...`) | Upload et téléchargement via URL signées |
| Realtime | Optionnel, pour les notifications en direct (voir §6) |

Dépendances prévues (à valider au démarrage du projet) : Retrofit,
OkHttp, Gson/Moshi, Room, Navigation Component, Lifecycle ViewModel,
WorkManager (synchronisation), Firebase Cloud Messaging (notifications
push, §6). **Aucune clé secrète ni JWT `service_role` dans
l'application** : seule la clé publishable
(`sb_publishable_...`) est embarquée, comme la variable
`VITE_SUPABASE_PUBLISHABLE_KEY` côté web. L'ancienne clé secrète
exposée doit être réinitialisée avant toute chose
(`docs/supabase-integration-plan.md` §11, étape 0).

### 2.4 Règles communes avec le web

- La sécurité est la RLS côté PostgreSQL, pas le code Android : un
  étudiant ne peut pas lire les notes d'un autre, même en appelant
  l'API directement.
- Les gardes de navigation par rôle sont des contrôles d'ergonomie,
  comme `RoleRoute` côté web.
- Aucune donnée officielle inventée : états vides, filtres et
  formulaires tant que l'administration n'a pas saisi les données.
- Mêmes règles de calcul des notes que le web : calcul côté base à
  partir de `grading_rules`, jamais dans l'application (les poids démo
  CC 0,4 / examen 0,6 de `web/src/features/demo/gradingRules.ts` sont
  des exemples non officiels).

## 3. Modules et parité avec le web

L'application reprend les **21 modules démo** du web
(`web/src/features/demo/modules.ts`, routes `/modules/*`), dans le
**même ordre que la feuille de route** (`docs/ROADMAP.md` §6 et
`docs/supabase-integration-plan.md` §11, étape 6) :

| Phase | Modules | Priorité |
|---|---|---|
| 1 | Annonces | P1 — première valeur visible, table déjà prévue |
| 2 | Structure académique (départements, niveaux, groupes, matières, salles) | P1 — nécessaire à tous les modules suivants |
| 3 | Documents | P1 — services administratifs |
| 4 | Emploi du temps | P2 — dépend de la structure et des salles |
| 5 | Ressources / Cours (années, spécialités, chapitres) | P2 — dépend de la structure et du Storage ; espaces par matière (`/matieres`, `/cours/:subjectId`) : onglets Cours/Examens/Enregistrements, sections Cours/TD/TP/Corrigés, chapitres avec progression, panneau « Autres matières » |
| 6 | Notes et résultats | P2 — le plus sensible : validation et publication |
| 7 | Examens | P2 — réutilise matières et Storage ; sujets filtrés par matière/chapitre/semestre/année |
| 8 | Objets trouvés, Stages, Clubs et événements | P3 — vie de campus |
| 9 | Carte du campus (plan statique, points d'intérêt) | P4 — après stabilisation des bâtiments et salles |
| 10 | Planificateur, Notes, Flashcards, Calendrier, Services, Communauté, Messagerie, Notifications, Favoris | Transverses — après les modules académiques ; tableaux de bord modulaires (widgets citation, Pomodoro, tâches, notes, flashcards, calendrier, progression, événements à venir) |
| 11 | Assistant FST | P5 — uniquement sur des données publiées et vérifiées ; routeur par mots-clés d'abord, LLM ensuite via Edge Function (voir §10) |

Parité ne veut pas dire copie écran par écran : chaque module reprend
les **mêmes données, les mêmes règles et les mêmes permissions** que le
web, avec une interface adaptée au mobile (listes, recherche, filtres,
détail plein écran). Les fonctionnalités qui n'ont pas de sens sur
mobile en première version (saisie massive de notes par l'enseignant,
administration complète de la structure) restent d'abord sur le web ;
l'application mobile les expose en lecture et en validation simple,
puis en écriture complète dans un second temps.

Fonctionnalités par rôle (même matrice que le web) :

- **Étudiant** : annonces de son niveau/groupe, emploi du temps de
  son groupe, ressources de ses matières, espaces par matière
  (Cours/TD/TP/Examens/Corrigés), sujets d'examen publiés,
  **ses notes publiées uniquement**, documents, objets trouvés, stages,
  clubs, carte, planificateur, notes personnelles, flashcards,
  calendrier, services aux étudiants, communauté, messagerie, notifications,
  favoris.
- **Enseignant** : annonces de ses groupes, ses créneaux, gestion de
  ses ressources, espaces par matière de ses matières,
  **saisie et soumission des notes** (brouillon →
  soumis), sujets d'examen de ses matières, notes personnelles,
  flashcards, calendrier.
- **Admin** : publication des annonces, gestion de la structure et des
  utilisateurs, **relecture et publication des notes** (seul l'admin
  publie), validation des offres de stage, modération, contenus
  Services (sections d'information, FAQ, contacts, calendrier
  universitaire).

## 4. Authentification et sessions

- **Supabase Auth (GoTrue)** : email + mot de passe, mêmes comptes
  que le web. Inscription publique limitée aux rôles `student` et
  `teacher` ; le rôle `admin` est attribué manuellement par SQL
  (`docs/supabase-integration-plan.md` §7).
- **Session** : jeton d'accès + jeton de rafraîchissement stockés dans
  `EncryptedSharedPreferences` (jamais en clair, jamais dans une base
  Room non chiffrée). Rafraîchissement automatique avant expiration ;
  déconnexion efface les jetons **et** le cache local (§5).
- **Navigation par rôle** : après connexion, le graphe de navigation
  démarre sur l'espace du rôle lu dans `profiles.role` ; un étudiant
  ne peut pas atteindre une destination admin (garde de navigation +
  RLS côté base).
- **Mot de passe oublié** : envoi du lien email, ouverture du lien de
  réinitialisation (deep link vers l'écran de réinitialisation, mêmes
  Redirect URLs que le web : `/auth/reset-password`).
- **Confirmation d'email** : même comportement que le web — message
  « vérifiez votre email » tant que la session n'est pas créée.
- **Écrans FR/AR** : connexion, inscription, mot de passe oublié et
  compte traduits dès la première version, comme les pages
  `/auth/*` du web.
- **Mode hors-ligne** : sans session, seules les pages publiques
  (accueil, annonces publiques) sont consultables à partir du cache ;
  les espaces de rôle exigent une session valide.

## 5. Stratégie hors-ligne et cache

- **Cache local Room** : une table Room par type de contenu consulté
  hors-ligne (annonces publiées, emploi du temps publié, documents
  téléchargés, ressources consultées). Le cache est un **miroir en
  lecture seule** des données publiées : il ne remplace jamais le
  serveur comme source de vérité.
- **Ce qui est mis en cache** : contenus publiés (annonces, emploi du
  temps, documents, sujets d'examen, carte). **Ce qui n'est jamais mis
  en cache en clair** : les notes et résultats — ils sont rechargés à
  chaque ouverture de l'écran, uniquement sur session valide, et ne
  sont pas persistés dans Room. Les tâches du planificateur, les notes
  personnelles, les flashcards, les événements de calendrier manuels
  et les favoris, données personnelles, sont stockés localement et
  synchronisés quand le réseau revient.
- **Synchronisation** : WorkManager, déclenchée à l'ouverture de
  l'application et au retour du réseau ; `pull` des contenus publiés
  modifiés depuis la dernière synchronisation (`updated_at`), `push`
  des créations locales (tâche, note, paquet de flashcards, événement
  de calendrier manuel, favori, message, déclaration d'objet
  trouvé) avec gestion des conflits (le serveur gagne, l'utilisateur
  est informé).
- **Indicateur d'état** : chaque écran affiche « hors-ligne — données
  du <date> » quand il montre du cache ; aucune donnée périmée n'est
  présentée comme fraîche.
- **Limites** : le cache ne contient que les données que l'utilisateur
  a le droit de voir (la RLS filtre déjà côté serveur) ; vider le cache
  à la déconnexion ; taille maximale du cache à fixer (proposer 100 Mo,
  hors fichiers téléchargés).

## 6. Notifications (push)

- **Transport** : Firebase Cloud Messaging (FCM). Le jeton FCM de
  l'appareil est enregistré dans une table dédiée (par exemple
  `device_tokens` : `user_id`, `token`, `platform = 'android'`,
  `created_at`) au moment de la connexion, et supprimé à la
  déconnexion.
- **Déclenchement** : les événements qui créent une notification en
  base (`notifications`, table Stage 5) doivent aussi déclencher un
  push. Deux options, à trancher au démarrage de la phase
  notifications : (a) une Edge Function Supabase appelée par trigger
  ou webhook, qui envoie le push via l'API FCM ; (b) un service
  Realtime côté application. **L'option (a) est recommandée** : le
  push doit arriver même si l'application est fermée. Le dossier
  `supabase/functions/` est aujourd'hui vide : l'Edge Function est à
  écrire.
- **Contenu** : titre et corps bilingues (FR/AR selon
  `profiles.preferred_language`), lien profond vers l'écran concerné
  (annonce, résultat publié, message). **Jamais de note ni de donnée
  privée dans le corps de la notification push** : le push dit « un
  nouveau résultat est publié », l'application affiche le détail après
  authentification.
- **Préférences** : l'utilisateur choisit les types de notifications
  qu'il reçoit (annonces, résultats, messages, événements) dans
  l'écran Compte ; le choix est stocké en base et respecté par
  l'Edge Function.

## 7. Téléchargement de fichiers (documents, examens)

- **Source** : buckets Storage du plan Supabase
  (`docs/supabase-integration-plan.md` §8) : `course-resources`,
  `documents`, `exam-papers`. L'application ne télécharge que via
  **URL signée** à durée limitée, obtenue après vérification des
  droits (matière, groupe, audience).
- **Mécanisme** : `DownloadManager` système (téléchargement en
  arrière-plan, reprise après coupure, notification de fin) ou
  téléchargement direct OkHttp pour les petits fichiers. Fichiers
  stockés dans le répertoire privé de l'application (pas de
  `READ_EXTERNAL_STORAGE` large) ; partage via `FileProvider`
  uniquement.
- **Formats** : PDF uniquement pour les documents officiels et les
  sujets d'examen ; visualisation dans une visionneuse PDF intégrée
  (pas de WebView : utiliser une bibliothèque de rendu PDF native).
  Images JPEG/PNG pour les photos d'objets trouvés et les logos.
- **Hors-ligne** : les fichiers téléchargés restent consultables sans
  réseau ; un bouton « Supprimer le fichier local » libère l'espace.
  Les fichiers de notes ou de documents restreints sont supprimés du
  stockage local à la déconnexion.

## 8. Confidentialité des notes sur l'appareil

- Un étudiant ne voit que **ses propres notes publiées** ; la requête
  est filtrée côté base (`grades.student_id = auth.uid()`, statut
  `published`) — l'application n'applique pas ce filtre elle-même.
- **Aucune persistance locale des notes** (§5) : pas de cache Room,
  pas de fichier, pas de capture dans les journaux. L'écran des
  résultats recharge depuis le serveur à chaque ouverture.
- **Aucune note dans les notifications push** (§6), aucune note dans
  les aperçus d'écran récent : `FLAG_SECURE` sur l'écran des résultats
  pour empêcher les captures d'écran et l'aperçu dans le sélecteur
  d'applications récentes.
- Un enseignant ne voit que les notes de ses groupes et matières
  (`teacher_groups` / `teacher_subjects`) ; l'application ne présente
  **aucun bouton « Publier »** côté enseignant — la publication est
  réservée à l'admin, comme sur le web (vérifié par la QA démo, cas
  négatif).
- Les journaux de l'application (`Logcat`) ne contiennent jamais de
  note, d'email, de jeton ou de contenu de message.

## 9. FR/AR et RTL

- **Chaînes** : `res/values/strings.xml` (français, langue par
  défaut) et `res/values-ar/strings.xml` (arabe). Toute chaîne
  affichée passe par les ressources — aucune chaîne en dur dans le
  code, comme les traductions centralisées du web
  (`web/src/features/i18n/translations.ts`).
- **RTL** : `android:supportsRtl="true"` dans le manifeste ; layouts
  avec `start`/`end` (jamais `left`/`right`) ; sens de lecture testé
  en arabe sur chaque écran. Police **Cairo** pour l'arabe, **Inter**
  pour le français — mêmes polices que le web
  (`web/src/index.css`).
- **Sélecteur de langue** : dans l'application (comme le
  `LanguageSwitcher` du web), mémorisé en préférence locale et
  synchronisé avec `profiles.preferred_language` quand l'utilisateur
  est connecté. Changement de langue sans redémarrage de
  l'application (re-création de l'activité).
- **Contenus bilingues** : titres et corps affichés en `*_fr` ou
  `*_ar` selon la langue choisie, avec repli sur le français si la
  version arabe est absente — même règle que le web.
- **Assistant** : mêmes mots-clés FR/AR/darija que l'assistant démo
  du web (`/modules/assistant`) en première version.

## 10. Design system (identique au web)

Palette et typographies reprises de `web/src/index.css` (`@theme`
Tailwind v4) — **même identité visuelle sur web et Android** :

| Token | Valeur |
|---|---|
| Navy | `#173B67` (couleur principale, barre d'application, titres) |
| Blue | `#2879C8` (actions, liens) |
| Teal | `#20A68A` (succès, validations) |
| Fond clair | `#F2F5F9` (fond des écrans) |
| Blanc | `#FFFFFF` (cartes, surfaces) |
| Accent orange | `#F59E0B` (accents, badges) |
| Police FR | Inter |
| Police AR | Cairo |

- Thème Material 3 avec ces couleurs (`res/values/colors.xml`,
  `themes.xml`) ; composants : cartes blanches sur fond `#F2F5F9`,
  boutons navy/bleu, badges orange/teal — mêmes rôles que les
  composants `web/src/components/ui/` (`Button`, `Card`, `Badge`).
- Logo FSTSBZ Campus et slogan « Apprendre · Réussir · Innover »
  (affiche partagée par l'utilisateur le 5 décembre 2026) : l'image
  Hero/Banner est intégrée sur la page d'accueil web après la QA ;
  l'application Android reprend le même logo et la même bannière sur
  son écran d'accueil, sans remplacer le logo officiel.
- La palette est temporaire : elle sera remplacée par l'identité
  officielle de la FST Sidi Bouzid quand elle sera disponible (même
  remarque que côté web).
- Accessibilité : contrastes vérifiés, tailles de texte adaptables,
  navigation au clavier / TalkBack sur les écrans principaux.

## 11. Build et publication

- **Gradle** : projet Android Studio standard, `minSdk` et
  `targetSdk` à fixer au démarrage (proposer `minSdk 26`, `targetSdk`
  34, à confirmer selon les appareils ciblés par l'établissement).
- **Variantes** : `debug` (développement, URL Supabase de test) et
  `release` (production). Les URL et la clé publishable vivent dans
  `local.properties` / `BuildConfig`, jamais dans Git.
- **Signature** : keystore de publication conservé hors du dépôt,
  mots de passe dans le trousseau local, jamais dans le code.
- **Livrables** : APK de test pour la validation interne, puis AAB
  pour Google Play (ou APK direct si la distribution se fait hors
  Play — à décider avec l'établissement). Versionnage sémantique
  (`versionCode` incrémental, `versionName` `x.y.z`).
- **Taille** : objectif APK < 30 Mo (polices Inter/Cairo embarquées,
  pas de WebView, pas de moteur embarqué).

## 12. Tests

- **Tests unitaires** (JUnit) : repositories (réponses PostgREST
  simulées), calculs d'affichage, règles de visibilité par rôle,
  formatage des dates FR/AR.
- **Tests d'interface** (Espresso) : connexion, navigation par rôle,
  liste des annonces, ouverture d'un document, bascule FR/AR.
- **Tests par rôle** (critiques, comme la QA web) : avec un compte de
  chaque rôle — étudiant A ne voit pas les notes de l'étudiant B ;
  enseignant sans bouton « Publier » ; admin seul à publier ;
  enseignant limité à ses groupes/matières ; annonces ciblées par
  niveau visibles par l'enseignant après la correction
  (`docs/supabase-integration-plan.md` §6.4).
- **Tests manuels** : chaque écran à 390 px de large (téléphone) et
  sur tablette, en FR et en AR, RTL vérifié ; mode hors-ligne ;
  interruption (appel entrant, rotation d'écran) sans perte de
  session ; déconnexion efface cache et fichiers restreints.
- **Qualité** : `lint` Android sans erreur bloquante avant chaque
  livraison ; aucune donnée réelle dans les tests (comptes et données
  de test dédiés, jamais les données officielles).

## 13. Feuille de route phasée et dépendances

**Dépendance globale : le backend doit être en place avant
l'application.** Aucune phase Android ne démarre tant que la phase
correspondante du plan Supabase n'est pas validée.

| Phase Android | Contenu | Dépend de (plan Supabase) |
|---|---|---|
| 0 — Cadre | Projet Android Studio, Gradle, navigation, thème (palette §10), FR/AR + RTL, écrans auth (connexion/inscription/mot de passe oublié) | Étape 1–3 : migrations Stage 5, premier admin, auth réelle testée |
| 1 — Annonces | Liste publique, détail, ciblage par rôle/département/niveau, création admin | Bascule Annonces + correction §6.4 |
| 2 — Structure | Départements, niveaux, groupes, matières, salles (lecture + admin) | Bascule Structure académique |
| 3 — Documents + Examens | Bibliothèque, téléchargement PDF, sujets par matière/chapitre/semestre/année | Buckets Storage + bascules Documents et Examens |
| 4 — Emploi du temps + Ressources | Emploi du temps du groupe, ressources par matière/chapitre, espaces par matière (`/matieres`, `/cours/:subjectId`), cache hors-ligne | Bascules Emploi du temps et Ressources |
| 5 — Notes et résultats | Saisie/soumission enseignant, relecture/publication admin, consultation étudiant (notes publiées uniquement) | Bascule Notes + `grading_rules` saisies par l'administration |
| 6 — Vie de campus | Objets trouvés, stages, clubs et événements | Bascules correspondantes |
| 7 — Carte | Plan statique, bâtiments, points d'intérêt | Bascule Carte |
| 8 — Transverses | Planificateur, Notes, Flashcards, Calendrier, Services, communauté, messagerie, notifications push (Edge Function FCM), favoris, tableaux de bord modulaires (widgets) | Bascules correspondantes + Edge Function notifications |
| 9 — Assistant | Routeur par mots-clés FR/AR/darija sur données publiées, puis LLM via Edge Function | Données publiées vérifiées ; clés IA côté serveur uniquement |

Chaque phase se termine par : tests unitaires + Espresso, vérification
manuelle FR/AR (téléphone et tablette), revue de la RLS par rôle, mise
à jour de `DEVELOPMENT_PROGRESS.md` (étape 9 : Android natif) et de ce
document. Aucune phase ne démarre sans validation de la précédente.

## 14. Points à trancher avant de démarrer

1. **SDK Supabase** : pas de SDK Android officiel — confirmer
   l'approche Retrofit + PostgREST/Auth/Storage REST (§2.3) ou évaluer
   une bibliothèque communautaire au démarrage de la phase 0.
2. **Notifications push** : Edge Function Supabase + FCM (§6, option
   recommandée) ou Realtime. Trancher avant la phase 8.
3. **Distribution** : Google Play (AAB) ou APK direct ? À décider
   avec l'établissement avant la première livraison.
4. **Appareils ciblés** : `minSdk` / `targetSdk` (§11) selon le parc
   d'appareils des étudiants.
5. **Saisie des notes sur mobile** : lecture et validation simple en
   phase 5, saisie complète reportée — confirmer avec les enseignants.
6. **Assistant LLM** : routeur par mots-clés d'abord (comme la démo
   web) ; le LLM exige une Edge Function et des clés côté serveur —
   phase 9 uniquement, jamais dans l'application.
7. **Visionneuse PDF** : choisir la bibliothèque de rendu PDF native
   (pas de WebView) à la phase 3.
8. **Nom de l'application et identifiant de package** : à confirmer
   (`com.fstsbzcampus` est une proposition dans ce plan, pas une décision).
