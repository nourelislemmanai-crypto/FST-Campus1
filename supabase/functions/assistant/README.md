# Edge Function `assistant` — FSTSBZ Campus

**Statut : DÉPLOYÉ le 2026-12-14 (configuration Gemini), test API réel en attente.**
Le secret `AI_API_KEY` doit contenir la clé Gemini AI Studio — remplacement
non confirmé à ce jour. Ne pas déclarer l'assistant « vérifié » avant les
smoke tests 8–10 du guide de bascule.

Cette fonction est le **seul** point d'appel au fournisseur d'IA. Le frontend
(web et APK) appelle uniquement cette fonction ; il n'appelle jamais le
fournisseur directement et ne contient jamais de clé d'IA.

Références : `fst-campus-qa/backend-batches/B7-SECURE-AI-RAG.md` (lot B7),
`fst-campus-qa/ROADMAP-CONSOLIDEE.md` Phase 8 (T8.6–T8.12),
`fst-campus-qa/chatbot/CHATBOT-TEST-HARNESS.md` (batterie de 20 questions).

## Ce que fait la fonction

`POST /functions/v1/assistant` (corps : `{ question, history? }`) :

1. **Authentification** — JWT Supabase obligatoire. Les appels anonymes ou
   sans token valide sont rejetés (401). `verify_jwt = true` est aussi activé
   dans `supabase/config.toml`.
2. **Validation + rate limiting** — question de 1 à 2000 caractères, historique
   limité aux 10 derniers messages ; limite de 20 requêtes / 10 min par
   utilisateur (en mémoire par instance) ; dépassement → 429, mode dégradé.
3. **Refus des données personnelles** — toute demande portant sur les notes,
   messages ou données d'un autre utilisateur est refusée immédiatement,
   sans appel au LLM.
4. **RAG sur documents vérifiés uniquement** — recherche par mots-clés dans
   `assistant_chunks` (avec métadonnées de `assistant_documents`, statut
   `actif` uniquement), via le JWT de l'appelant (RLS appliquée). Jamais le
   web ouvert, jamais de contenu inventé. Si les tables n'existent pas encore
   (lot B7 non appliqué), la recherche retourne vide : les questions
   factuelles sont alors refusées honnêtement au lieu d'être devinées.
5. **Garde-fou « source ou je ne sais pas »** — une question
   factuelle/administrative FSTSBZ (date, horaire, salle, résultat,
   inscription, annonce, contact…) sans source vérifiée est refusée avec un
   message prédéfini, sans appel LLM. L'aide pédagogique générale reste
   possible, étiquetée `[Aide générale]`.
6. **Appel LLM côté serveur uniquement** — la clé est lue uniquement depuis
   la variable serveur `AI_API_KEY` (voir § Secret). Clé absente,
   fournisseur indisponible ou quota dépassé → réponse en mode dégradé
   explicite (`mode: "degraded"`), le frontend rebascule alors vers le
   routeur par mots-clés existant.
7. **Réponse** — `{ answer, sources: [{ title, reference, label }],
   language, needs_clarification, mode }`, avec `label` valant
   `Officiel — source` ou `Aide générale`, `mode` valant `rag`, `general`,
   `refused` ou `degraded`.
8. **Suivi des coûts** — chaque appel enregistre dans `assistant_usage`
   (quand la table existe) : utilisateur, date, tokens entrants/sortants,
   coût estimé. Les logs ne contiennent jamais la question, la réponse, ni
   la clé.

## Secret serveur requis (nom uniquement — AUCUNE valeur ici)

| Variable | Contenu | Où la définir |
|---|---|---|
| `AI_API_KEY` | Clé Gemini AI Studio (palier gratuit) — endpoint compatible OpenAI `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`, modèle `gemini-2.5-flash` | Secret Supabase (voir § Activation) |

- Fournisseur actuel : **Gemini** (choisi par l'utilisateur le
  2026-12-14, commit `d0dbf88`, endpoint compatible OpenAI). L'ancien
  fournisseur APInex n'est plus utilisé. Si le fournisseur change un
  jour, modifier les constantes en tête de `index.ts` (`PROVIDER`,
  `MODEL`, `LLM_API_URL`, `SECRET_ENV_NAME`) — un seul endroit.
- **Ne jamais** mettre cette clé (ni aucune clé) dans le frontend, dans une
  variable `VITE_`, dans Git, dans `localStorage`, dans l'APK, ni dans ce
  dossier. Une clé exposée doit être révoquée immédiatement.
- Les variables `SUPABASE_URL` et `SUPABASE_ANON_KEY` sont fournies
  automatiquement par l'environnement d'exécution des Edge Functions ;
  elles ne sont pas à définir manuellement.

## Prérequis avant activation

- [x] Fournisseur : **Gemini** `gemini-2.5-flash` (palier gratuit),
      déployé le 2026-12-14.
- [ ] Confirmer que le secret `AI_API_KEY` contient bien la clé Gemini
      AI Studio, puis passer les smoke tests assistant 8–10.
- [ ] Nouvelle clé obtenue via un canal sécurisé (l'ancienne clé exposée
      est révoquée et ne doit jamais être utilisée).
- [ ] Lot B1 validé (auth réelle, RLS) et tables B7 créées
      (`assistant_documents`, `assistant_chunks`, `assistant_usage`,
      `assistant_quotas`, `assistant_conversations`, `assistant_messages`)
      avec leurs politiques RLS.
- [ ] Base documentaire amorcée (T8.6) : au moins un document vérifié ingéré
      par l'admin (source + date + type + visibilité obligatoires) ;
      autorisations écrites des enseignants (T8.D3) pour leurs supports.
- [ ] Autorisation indépendante de l'utilisateur pour le déploiement.

## Activation (à exécuter UNIQUEMENT après autorisation — commandes documentées, non exécutées)

```bash
# 1. Définir le secret côté serveur (remplacer <...> par la clé reçue
#    via le canal sécurisé ; ne jamais coller la clé dans un fichier).
supabase secrets set AI_API_KEY=<clé-reçue-via-canal-sécurisé>

# 2. Déployer la fonction.
supabase functions deploy assistant

# 3. Vérifier (sans clé dans la commande) :
curl -i -X POST https://<PROJECT_REF>.supabase.co/functions/v1/assistant \
  -H "Authorization: Bearer <JWT_UTILISATEUR>" \
  -H "Content-Type: application/json" \
  -d '{"question":"Quels sont les départements de la FST Sidi Bouzid ?"}'
```

Le frontend appellera ensuite cette URL avec le JWT de la session
Supabase ; il n'appellera jamais le fournisseur directement.

## Vérification du code (sans déploiement, sans secret)

```bash
deno check supabase/functions/assistant/index.ts
```

Sans Deno installé localement, une vérification de syntaxe TypeScript
(transpilation seule, sans résolution des imports distants) suffit pour
valider la structure ; le `deno check` complet est à refaire avant le
déploiement. Aucune commande `supabase login`, `supabase link`,
`supabase functions deploy` ou `supabase secrets set` ne doit être exécutée
dans le cadre de cette préparation.

## Évolution prévue

- Recherche vectorielle (RPC `match_assistant_chunks` + embeddings pgvector)
  quand le fournisseur d'embeddings est confirmé (T8.D1).
- Quota durable par utilisateur/jour via `assistant_quotas` (aujourd'hui :
  rate limiting en mémoire + quota journalier par défaut de 30).
- Tableau de bord admin des coûts depuis `assistant_usage` (T8.11).
