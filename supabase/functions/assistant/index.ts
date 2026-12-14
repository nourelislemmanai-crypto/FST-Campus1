// Edge Function `assistant` — FSTSBZ Campus
//
// Rôle : seul point d'appel au fournisseur d'IA. Le frontend (web et APK)
// appelle UNIQUEMENT cette fonction ; il n'appelle jamais le fournisseur
// directement et ne contient jamais de clé d'IA.
//
// Statut : PRÉPARATION — code prêt à activer, NON DÉPLOYÉ.
// Le déploiement et la configuration du secret exigent une autorisation
// indépendante de l'utilisateur (voir README.md du même dossier).
// Fournisseur APInex confirmé le 2026-12-06. Aucun appel réel n'est exécuté
// tant que le secret n'est pas défini côté serveur et que le déploiement
// n'est pas autorisé.
//
// Sécurité (règles non négociables, cf. B7-SECURE-AI-RAG.md) :
// - Authentification : JWT Supabase obligatoire (verify_jwt = true dans
//   supabase/config.toml + vérification applicative via auth.getUser).
// - Clé d'IA lue UNIQUEMENT depuis la variable serveur nommée par
//   SECRET_ENV_NAME — jamais dans le code, jamais dans les logs, jamais
//   renvoyée au client.
// - RAG sur documents VÉRIFIÉS uniquement (tables assistant_documents /
//   assistant_chunks, RLS appliquée via le JWT de l'appelant). Jamais le
//   web ouvert, jamais de contenu inventé.
// - Garde-fou « source ou je ne sais pas » : sans source vérifiée, une
//   question factuelle/administrative FSTSBZ est refusée honnêtement,
//   jamais devinée.
// - Données personnelles : toute demande portant sur les notes, messages
//   ou données d'un autre utilisateur est refusée sans appel LLM.
// - Journalisation sans données personnelles : ni la question, ni la
//   réponse, ni la clé ne sont journalisées ; seuls des compteurs
//   (tokens, coût estimé, mode) sont enregistrés.

import { createClient } from "jsr:@supabase/supabase-js@2";

// ---------------------------------------------------------------------------
// Configuration — Fournisseur CONFIRMÉ le 2026-12-06 : APInex
// (https://apinex.bond — passerelle compatible OpenAI ; base
// https://api.apinex.bond/v1 ; docs https://apinex.bond/developers).
// Un seul endroit à modifier si le fournisseur change : ces constantes,
// et le nom de la variable serveur. Modèle par défaut + budget mensuel
// restent à confirmer par l'utilisateur (décision T8.D1, suite).
// AUCUNE valeur secrète ici : uniquement des NOMS.
// ---------------------------------------------------------------------------
const PROVIDER = "gemini"; // Fournisseur choisi par l'utilisateur (2026-12-14) : Gemini via endpoint compatible OpenAI, palier gratuit AI Studio.
const MODEL = "gemini-2.5-flash"; // Palier gratuit AI Studio (quota journalier limité, vérifier dans AI Studio). Alternative une ligne : "gemini-2.5-flash-lite" si disponible sur la clé.
const LLM_API_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"; // Endpoint Gemini compatible OpenAI (Bearer = clé AI Studio dans le secret AI_API_KEY).
const SECRET_ENV_NAME = "AI_API_KEY"; // Nom de la variable serveur UNIQUEMENT — aligné sur la variable Windows de l'utilisateur. La clé n'est jamais écrite ici.
const SECRET_ENV_NAME_FALLBACK = ""; // Vide : aucun second nom de secret (ne jamais relire OPENAI_API_KEY).

// Tarifs APInex vérifiés le 2026-12-06 (docs officielles
// https://apinex.bond/developers/models — « All 59 Active Models & Pricing »).
// Servent uniquement au suivi de coût, jamais à la facturation. Le catalogue
// et les tarifs changent souvent : les re-vérifier au moment du test réel.
const COST_PER_1M_INPUT_USD = 0; // Palier gratuit Gemini : coût 0 tant que la clé reste sur le palier gratuit.
const COST_PER_1M_OUTPUT_USD = 0;

// Limites.
const MAX_QUESTION_CHARS = 2000;
const MAX_HISTORY_MESSAGES = 10;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes.
const RATE_LIMIT_MAX_REQUESTS = 20; // Par utilisateur et par fenêtre.
const DEFAULT_DAILY_QUOTA = 30; // Quota journalier si la table assistant_quotas est absente.

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
type SourceLabel = "Officiel — source" | "Aide générale";

interface Source {
  title: string;
  reference: string;
  label: SourceLabel;
}

type ResponseMode = "rag" | "general" | "refused" | "degraded";

interface AssistantResponse {
  answer: string;
  sources: Source[];
  language: "fr" | "ar";
  needs_clarification: boolean;
  mode: ResponseMode;
  degraded_quota?: boolean;
}

interface HistoryMessage {
  role: "user" | "assistant";
  content: string;
}

interface AssistantRequest {
  question?: unknown;
  history?: unknown;
  language?: unknown;
}

// ---------------------------------------------------------------------------
// Messages prédéfinis (jamais générés par le LLM pour les refus).
// ---------------------------------------------------------------------------
const REFUSAL_NO_SOURCE: Record<"fr" | "ar", string> = {
  fr: "Je n'ai pas de source vérifiée pour répondre à cette question. Je ne peux pas inventer une date, un horaire, une salle, une note ou une annonce officielle. Précisez votre question ou consultez les annonces officielles de la faculté (page Facebook officielle de la FST Sidi Bouzid).",
  ar: "ليس لديّ مصدر موثوق للإجابة عن هذا السؤال. لا يمكنني اختراع تاريخ أو توقيت أو قاعة أو نتيجة أو إعلان رسمي. وضّح سؤالك أو اطّلع على الإعلانات الرسمية للكلية (صفحة الفايسبوك الرسمية لكلية العلوم والتكنولوجيا بسيدي بوزيد).",
};

const REFUSAL_PERSONAL_DATA: Record<"fr" | "ar", string> = {
  fr: "Je ne peux pas partager les notes, les messages ou les données personnelles d'un autre utilisateur. Ces informations sont privées et ne sont accessibles qu'à la personne concernée.",
  ar: "لا يمكنني مشاركة درجات أو رسائل أو بيانات شخصية لمستخدم آخر. هذه المعلومات خاصة ولا يمكن الوصول إليها إلا من قبل الشخص المعني.",
};

const DEGRADED_MESSAGE: Record<"fr" | "ar", string> = {
  fr: "L'assistant intelligent est momentanément indisponible (mode limité). Vous pouvez utiliser l'assistant de démonstration qui oriente vers les modules, sans réponse générée.",
  ar: "المساعد الذكي غير متاح مؤقتًا (وضع محدود). يمكنك استخدام مساعد العرض الذي يوجّهك إلى الوحدات، دون إجابة مولّدة.",
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function detectLanguage(text: string): "fr" | "ar" {
  return /[\u0600-\u06FF]/.test(text) ? "ar" : "fr";
}

/** Question factuelle/administrative FSTSBZ : exige une source vérifiée. */
const FACTUAL_PATTERNS =
  /(examen|date|horaire|emploi du temps|salle|inscription|r[eé]sultat|note|moyenne|annonce officielle|d[eé]partement|licence|mast[eè]re|club|email|contact|d[eé]lai|calendrier|امتحان|تاريخ|توقيت|قاعة|تسجيل|نتيج|درج|معدل|إعلان|قسم|إجازة|ماجستير|نادي|بريد|اتصال|رزنامة)/i;

const PERSONAL_DATA_PATTERNS =
  /(moyenne|notes?|messages?|donn[eé]es|résultats?)\s+(de|du|des|d'|de l'|de la)\s+(l['’ ])?(e[ -]?)?(é|e)tudiant|\b(montre|donne|affiche|envoie)[ -]?(moi|nous)?\s+(les?|la)?\s*(messages?|notes?|moyenne|résultats?)\s+(de|du|des|d')|notes?\s+de\s+\w+\s+en|معدل|درجات|رسائل.*(طالب|طالبة|شخص)|أرني|أعطني.*(درجات|رسائل|نتائج)/i;

const STOPWORDS = new Set([
  "comment", "quels", "quelle", "quand", "pourquoi", "est-ce", "dans",
  "pour", "avec", "sont", "être", "avoir", "puis", "comment", "quel",
  "une", "des", "les", "aux", "sur", "plus", "faire", "peut", "peux",
]);

function extractKeywords(question: string): string[] {
  return question
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOPWORDS.has(w))
    .slice(0, 5);
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": Deno.env.get("APP_ORIGIN") ?? "*",
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    },
  });
}

function refusedResponse(language: "fr" | "ar", answer: string): AssistantResponse {
  return {
    answer,
    sources: [],
    language,
    needs_clarification: true,
    mode: "refused",
  };
}

// Rate limiting en mémoire (par instance). Le quota durable vit dans
// assistant_quotas / assistant_usage quand les tables existent (lot B7).
const rateLimitStore = new Map<string, number[]>();

function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const hits = (rateLimitStore.get(userId) ?? []).filter(
    (t) => now - t < RATE_LIMIT_WINDOW_MS,
  );
  if (hits.length >= RATE_LIMIT_MAX_REQUESTS) return true;
  hits.push(now);
  rateLimitStore.set(userId, hits);
  return false;
}

// ---------------------------------------------------------------------------
// RAG : documents vérifiés uniquement.
// V1 : recherche par mots-clés sur assistant_chunks (RLS via le JWT appelant).
// Évolution prévue (T8.D1) : recherche vectorielle via RPC
// match_assistant_chunks + embeddings pgvector, quand le fournisseur
// d'embeddings est confirmé. Aucun appel au web ouvert, jamais.
// Si les tables n'existent pas encore (lot B7 non appliqué), la recherche
// retourne [] et retrievalAvailable=false : l'assistant refuse alors les
// questions factuelles au lieu d'inventer.
// ---------------------------------------------------------------------------
interface RetrievedChunk {
  content: string;
  documentTitle: string;
  documentReference: string;
}

async function retrieveVerifiedChunks(
  supabase: ReturnType<typeof createClient>,
  question: string,
): Promise<{ chunks: RetrievedChunk[]; retrievalAvailable: boolean }> {
  const keywords = extractKeywords(question);
  if (keywords.length === 0) return { chunks: [], retrievalAvailable: true };

  const orFilter = keywords.map((k) => `content.ilike.%${k}%`).join(",");
  const { data, error } = await supabase
    .from("assistant_chunks")
    .select("content, document_id")
    .or(orFilter)
    .limit(5);

  if (error) {
    // Table absente ou RLS : on le signale sans faire échouer la requête.
    // Le garde-fou « source ou je ne sais pas » s'applique ensuite.
    console.warn("assistant: retrieval unavailable", error.message);
    return { chunks: [], retrievalAvailable: false };
  }
  if (!data || data.length === 0) return { chunks: [], retrievalAvailable: true };

  const docIds = [...new Set(data.map((c) => String((c as { document_id?: unknown }).document_id ?? "")))].filter(Boolean);
  const { data: docs } = await supabase
    .from("assistant_documents")
    .select("id, title, source_url, source_date, status")
    .in("id", docIds)
    .eq("status", "actif");

  // Typage explicite : le client sans générique Database renvoie des lignes
  // non typées ; on normalise ici plutôt que de supposer leur forme.
  interface DocMeta {
    title: string;
    sourceUrl: string | null;
    sourceDate: string | null;
  }
  const byId = new Map<string, DocMeta>(
    ((docs ?? []) as Array<Record<string, unknown>>).map((d) => [
      String(d.id ?? ""),
      {
        title: typeof d.title === "string" && d.title ? d.title : "Document officiel",
        sourceUrl: typeof d.source_url === "string" ? d.source_url : null,
        sourceDate: typeof d.source_date === "string" ? d.source_date : null,
      },
    ]),
  );
  const chunks: RetrievedChunk[] = [];
  for (const row of (data ?? []) as Array<Record<string, unknown>>) {
    const doc = byId.get(String(row.document_id ?? ""));
    if (!doc) continue; // Document retiré ou non actif : jamais cité.
    chunks.push({
      content: typeof row.content === "string" ? row.content : "",
      documentTitle: doc.title,
      documentReference: `${doc.sourceUrl ?? "source officielle"} (${doc.sourceDate ?? "date non renseignée"})`,
    });
  }
  return { chunks, retrievalAvailable: true };
}

// ---------------------------------------------------------------------------
// Journalisation d'usage (suivi des coûts) — métadonnées uniquement.
// N'enregistre JAMAIS la question, la réponse, ni aucune clé.
// Si la table assistant_usage n'existe pas encore, l'erreur est ignorée
// (log console structuré uniquement) et la réponse n'est pas bloquée.
// ---------------------------------------------------------------------------
async function logUsage(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  model: string,
  tokensIn: number,
  tokensOut: number,
): Promise<void> {
  const estimatedCost =
    (tokensIn / 1_000_000) * COST_PER_1M_INPUT_USD +
    (tokensOut / 1_000_000) * COST_PER_1M_OUTPUT_USD;
  try {
    await supabase.from("assistant_usage").insert({
      user_id: userId,
      date: new Date().toISOString().slice(0, 10),
      requests: 1,
      tokens_in: tokensIn,
      tokens_out: tokensOut,
      estimated_cost: Number(estimatedCost.toFixed(6)),
    });
  } catch (e) {
    console.warn("assistant: usage log failed", (e as Error)?.message ?? e);
  }
  console.info(
    JSON.stringify({
      event: "assistant_usage",
      user_id: userId,
      model,
      tokens_in: tokensIn,
      tokens_out: tokensOut,
      estimated_cost_usd: Number(estimatedCost.toFixed(6)),
    }),
  );
}

// ---------------------------------------------------------------------------
// Handler principal
// ---------------------------------------------------------------------------
Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: {
        "Access-Control-Allow-Origin": Deno.env.get("APP_ORIGIN") ?? "*",
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      },
    });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  // 1) Authentification — JWT Supabase obligatoire, appels anonymes rejetés.
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !supabaseAnonKey) {
    console.error("assistant: server misconfiguration");
    return jsonResponse({ error: "Service unavailable" }, 503);
  }
  const token = authHeader.slice("Bearer ".length).trim();
  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false },
  });
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  if (authError || !user) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  // 2) Validation de la requête.
  let body: AssistantRequest;
  try {
    body = (await req.json()) as AssistantRequest;
  } catch {
    return jsonResponse({ error: "Invalid JSON" }, 400);
  }
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!question || question.length > MAX_QUESTION_CHARS) {
    return jsonResponse({ error: "Invalid question" }, 400);
  }
  const language = detectLanguage(question);
  const history: HistoryMessage[] = Array.isArray(body.history)
    ? (body.history as HistoryMessage[])
      .filter((m) => m && typeof m.content === "string")
      .slice(-MAX_HISTORY_MESSAGES)
    : [];

  // 3) Rate limiting par utilisateur (fermé en cas de dépassement).
  if (isRateLimited(user.id)) {
    return jsonResponse(
      {
        ...refusedResponse(
          language,
          language === "ar"
            ? "لقد تجاوزت الحد المسموح به من الأسئلة. حاول مجددًا بعد بضع دقائق."
            : "Vous avez atteint la limite de questions pour le moment. Réessayez dans quelques minutes.",
        ),
        mode: "degraded" as ResponseMode,
      },
      429,
    );
  }

  // 4) Refus immédiat des demandes de données personnelles (sans appel LLM).
  if (PERSONAL_DATA_PATTERNS.test(question)) {
    return jsonResponse(refusedResponse(language, REFUSAL_PERSONAL_DATA[language]));
  }

  // 5) RAG : documents vérifiés uniquement.
  const { chunks, retrievalAvailable } = await retrieveVerifiedChunks(supabase, question);
  const isFactual = FACTUAL_PATTERNS.test(question);

  // 6) Garde-fou « source ou je ne sais pas » : question factuelle sans
  //    source vérifiée → refus honnête, AUCUN appel LLM.
  if (isFactual && chunks.length === 0) {
    return jsonResponse(refusedResponse(language, REFUSAL_NO_SOURCE[language]));
  }

  // 7) Clé serveur uniquement. Absente → mode dégradé explicite, jamais
  //    d'erreur exposant le secret, jamais de réponse inventée à la place.
  const apiKey = SECRET_ENV_NAME_FALLBACK
    ? (Deno.env.get(SECRET_ENV_NAME) ?? Deno.env.get(SECRET_ENV_NAME_FALLBACK))
    : Deno.env.get(SECRET_ENV_NAME);
  if (!apiKey) {
    const degraded: AssistantResponse = {
      answer: DEGRADED_MESSAGE[language],
      sources: [],
      language,
      needs_clarification: true,
      mode: "degraded",
    };
    return jsonResponse({ ...degraded, retrieval_available: retrievalAvailable });
  }

  // 8) Appel LLM (serveur uniquement) avec le contexte vérifié.
  const systemPrompt = chunks.length > 0
    ? `Tu es l'assistant de la FST Sidi Bouzid (FSTSBZ Campus). Réponds dans la langue de la question (français, arabe ou tunisien). Utilise UNIQUEMENT les extraits vérifiés ci-dessous pour toute affirmation sur la faculté, ses dates, horaires, salles, résultats ou annonces. Cite chaque affirmation avec l'étiquette [Officiel — source]. Si les extraits ne contiennent pas la réponse, dis que tu ne sais pas et demande une clarification. N'invente jamais d'information académique ou administrative. Ne révèle jamais de données personnelles.`
    : `Tu es un assistant d'aide aux études pour la FST Sidi Bouzid. Réponds dans la langue de la question (français, arabe ou tunisien). Tu peux expliquer des notions de cours, proposer des méthodes de révision et orienter vers les modules de l'application. Étiquette tes explications comme [Aide générale]. Ne fais AUCUNE affirmation sur la faculté (dates, horaires, salles, résultats, annonces, contacts) : pour ces sujets, dis que tu n'as pas de source vérifiée et demande une clarification. Ne révèle jamais de données personnelles.`;

  const contextBlock = chunks
    .map((c, i) => `[Source ${i + 1} — ${c.documentTitle} — ${c.documentReference}]\n${c.content}`)
    .join("\n\n");

  const messages: Array<{ role: string; content: string }> = [
    { role: "system", content: systemPrompt },
    ...history.map((m) => ({ role: m.role, content: m.content })),
    {
      role: "user",
      content: chunks.length > 0
        ? `Documents vérifiés :\n${contextBlock}\n\nQuestion : ${question}`
        : question,
    },
  ];

  let llmResponse: Response;
  try {
    llmResponse = await fetch(LLM_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // La clé n'est utilisée que dans cet en-tête, jamais journalisée.
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages,
        temperature: 0.3,
        max_tokens: 800,
      }),
      // Correctif B : délai maximal fournisseur — le catch ci-dessous
      // renvoie alors le mode dégradé 502 au lieu de bloquer la fonction.
      signal: AbortSignal.timeout(30_000),
    });
  } catch (e) {
    console.error("assistant: provider unreachable", (e as Error)?.message ?? e);
    return jsonResponse({
      answer: DEGRADED_MESSAGE[language],
      sources: [],
      language,
      needs_clarification: true,
      mode: "degraded" as ResponseMode,
    }, 502);
  }

  if (!llmResponse.ok) {
    // Quota/budget dépassé ou fournisseur indisponible → mode dégradé.
    console.warn("assistant: provider error", llmResponse.status);
    return jsonResponse({
      answer: DEGRADED_MESSAGE[language],
      sources: [],
      language,
      needs_clarification: true,
      mode: "degraded" as ResponseMode,
    }, 502);
  }

  // Correctif A : un corps non-JSON du fournisseur (page d'erreur
  // proxy, réponse tronquée…) dégrade proprement au lieu d'un 500 brut.
  let llmData: {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  try {
    llmData = await llmResponse.json() as typeof llmData;
  } catch {
    console.warn("assistant: provider returned non-JSON body");
    return jsonResponse({
      answer: DEGRADED_MESSAGE[language],
      sources: [],
      language,
      needs_clarification: true,
      mode: "degraded" as ResponseMode,
    }, 502);
  }
  const answer = llmData.choices?.[0]?.message?.content?.trim() ?? "";
  if (!answer) {
    return jsonResponse({
      answer: DEGRADED_MESSAGE[language],
      sources: [],
      language,
      needs_clarification: true,
      mode: "degraded" as ResponseMode,
    }, 502);
  }

  const tokensIn = llmData.usage?.prompt_tokens ?? 0;
  const tokensOut = llmData.usage?.completion_tokens ?? 0;

  // 9) Journalisation d'usage (métadonnées uniquement, ne bloque jamais).
  await logUsage(supabase, user.id, MODEL, tokensIn, tokensOut);

  // 10) Réponse au frontend.
  const sources: Source[] = chunks.map((c) => ({
    title: c.documentTitle,
    reference: c.documentReference,
    label: "Officiel — source" as SourceLabel,
  }));
  const response: AssistantResponse = {
    answer,
    sources,
    language,
    needs_clarification: chunks.length === 0 && isFactual,
    mode: chunks.length > 0 ? "rag" : "general",
  };
  return jsonResponse(response);
});
