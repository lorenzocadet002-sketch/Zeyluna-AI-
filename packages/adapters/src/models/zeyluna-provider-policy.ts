/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import { ClientError } from "@rakazo/core";

/**
 * Politique fournisseurs Zeyluna AI (décision Lorenzo, 2026-12-15).
 *
 * Principe simple : Zeyluna ne branche jamais un abonnement IA personnel
 * (ChatGPT Plus/Pro, Claude Pro/Max, Copilot, SuperGrok, CLI locale déjà
 * connectée…). L'utilisateur connecte uniquement :
 *   1. une clé API d'un fournisseur tiers, open source ou payant ; ou
 *   2. un modèle local / compatible OpenAI qu'il héberge lui-même.
 *
 * Pourquoi : les abonnements grand public ne sont pas faits pour être
 * revendus ou pilotés par une application tierce, leurs limites sont
 * opaques, et le compte peut être bloqué. Avec une clé API, le contrat est
 * clair : crédits, solde, facturation et limites restent côté fournisseur.
 * Zeyluna ne détient aucun crédit, ne revend rien et n'invente aucune
 * limite inconnue : il affiche seulement ce qui est déclaré par
 * l'utilisateur ou observé dans les en-têtes du fournisseur.
 */

/** Fournisseurs dont l'unique voie Zeyluna AI était l'abonnement OAuth. */
export const ZEYLUNA_SUBSCRIPTION_ONLY_PROVIDERS = new Set([
  "openai-codex", // ChatGPT Plus/Pro via device-code
  "github-copilot", // Copilot via device-code
]);

/** CLI personnelles : la session déjà connectée sur la machine de l'hôte. */
export const ZEYLUNA_PERSONAL_CLI_PROVIDERS = new Set([
  "claude-code",
  "opencode-cli",
  "antigravity-cli",
  "kimi-code-cli",
]);

export const ZEYLUNA_API_KEY_ONLY_MESSAGE =
  "Zeyluna AI connecte uniquement des clés API de fournisseurs (tiers, open source ou payants) " +
  "ou des modèles locaux compatibles. Les abonnements IA personnels (OAuth ou CLI déjà connectée) " +
  "ne sont pas acceptés : les crédits, le solde et les limites restent gérés côté fournisseur.";

/** Vrai si ce fournisseur ne doit plus apparaître ni se connecter. */
export function zeylunaProviderBlocked(provider: string): boolean {
  return (
    ZEYLUNA_SUBSCRIPTION_ONLY_PROVIDERS.has(provider) ||
    ZEYLUNA_PERSONAL_CLI_PROVIDERS.has(provider)
  );
}

/**
 * Verrou serveur : toute tentative OAuth/CLI, même depuis une ancienne
 * interface, est refusée ici. Cacher un bouton ne suffit jamais ; la règle
 * doit tenir côté API.
 */
export function assertZeylunaApiKeyOnly(provider?: string): never {
  throw new ClientError(
    "FORBIDDEN",
    provider ? `${ZEYLUNA_API_KEY_ONLY_MESSAGE} (fournisseur refusé : ${provider})` : ZEYLUNA_API_KEY_ONLY_MESSAGE,
    "zeyluna_api_key_only",
  );
}

/**
 * Limites d'usage d'une clé API, telles qu'affichées dans Usage.
 * Tous les champs sont optionnels : inconnu = absent, jamais inventé.
 * Exemple NVIDIA NIM : requêtes par minute généreuses déclarées par
 * l'utilisateur, tokens par minute et concurrence selon son compte.
 */
export interface ZeylunaUsageLimits {
  /** Requêtes par minute (RPM). */
  requestsPerMinute?: number;
  /** Requêtes par jour (RPD). */
  requestsPerDay?: number;
  /** Tokens par minute (TPM). */
  tokensPerMinute?: number;
  /** Tokens par jour. */
  tokensPerDay?: number;
  /** Appels simultanés maximum. */
  concurrency?: number;
  /** Solde/crédits restants rapportés par le fournisseur, si connus. */
  providerBalance?: string;
  /** Provenance honnête : déclarée, observée dans les en-têtes, ou inconnue. */
  source: "declared" | "observed" | "unknown";
}

const positive = (value: unknown): number | undefined => {
  const n = typeof value === "string" ? Number(value) : (value as number);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined;
};

/**
 * Lit les limites déclarées dans les réglages partagés de la connexion
 * (jamais une variable d'environnement propre à un fournisseur).
 * Aucune valeur par défaut : sans déclaration, la limite reste inconnue.
 */
export function declaredUsageLimits(settings: {
  requestsPerMinute?: unknown;
  requestsPerDay?: unknown;
  tokensPerMinute?: unknown;
  tokensPerDay?: unknown;
  concurrency?: unknown;
  providerBalance?: string;
}): ZeylunaUsageLimits {
  const limits: ZeylunaUsageLimits = {
    requestsPerMinute: positive(settings.requestsPerMinute),
    requestsPerDay: positive(settings.requestsPerDay),
    tokensPerMinute: positive(settings.tokensPerMinute),
    tokensPerDay: positive(settings.tokensPerDay),
    concurrency: positive(settings.concurrency),
    providerBalance: settings.providerBalance,
    source: "unknown",
  };
  if (Object.values(limits).some((v) => typeof v === "number") || limits.providerBalance)
    limits.source = "declared";
  return limits;
}

/**
 * Lit les limites observées dans les en-têtes de réponse fournisseur
 * (x-ratelimit-*, retry-after). Ce sont des faits observés, pas des
 * promesses : Usage les affiche comme « observées ».
 */
export function observedUsageLimits(headers: Headers): ZeylunaUsageLimits {
  const get = (name: string) => positive(headers.get(name) ?? undefined);
  const limits: ZeylunaUsageLimits = {
    requestsPerMinute:
      get("x-ratelimit-limit-requests") ?? get("x-ratelimit-limit-rpm") ?? get("ratelimit-limit"),
    tokensPerMinute: get("x-ratelimit-limit-tokens") ?? get("x-ratelimit-limit-tpm"),
    concurrency: get("x-ratelimit-limit-concurrency"),
    source: "unknown",
  };
  if (Object.values(limits).some((v) => typeof v === "number")) limits.source = "observed";
  return limits;
}

/** Résumé lisible pour Usage ; « inconnu » plutôt qu'un chiffre inventé. */
export function usageLimitsSummary(limits: ZeylunaUsageLimits): string {
  const parts: string[] = [];
  if (limits.requestsPerMinute) parts.push(`${limits.requestsPerMinute} req/min`);
  if (limits.requestsPerDay) parts.push(`${limits.requestsPerDay} req/jour`);
  if (limits.tokensPerMinute) parts.push(`${limits.tokensPerMinute} tokens/min`);
  if (limits.tokensPerDay) parts.push(`${limits.tokensPerDay} tokens/jour`);
  if (limits.concurrency) parts.push(`${limits.concurrency} appels simultanés`);
  if (limits.providerBalance) parts.push(`solde fournisseur : ${limits.providerBalance}`);
  if (!parts.length) return "Limites gérées côté fournisseur (non déclarées).";
  return `${parts.join(" · ")} (${limits.source === "declared" ? "déclarées" : "observées"})`;
}
