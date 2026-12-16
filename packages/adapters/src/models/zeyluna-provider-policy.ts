/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import { ClientError } from "@zeyluna/core";

/**
 * Zeyluna AI provider policy (Lorenzo's decision, 2026-12-15).
 *
 * Simple principle: Zeyluna never connects a personal AI subscription
 * (ChatGPT Plus/Pro, Claude Pro/Max, Copilot, SuperGrok, an already
 * signed-in local CLI…). The user only connects:
 *   1. an API key from a third-party, open-source, or paid provider; or
 *   2. a local / OpenAI-compatible model they host themselves.
 *
 * Why: consumer subscriptions are not meant to be resold or driven by a
 * third-party application, their limits are opaque, and the account can
 * be blocked. With an API key, the contract is clear: credits, balance,
 * billing, and limits stay on the provider side. Zeyluna holds no
 * credits, resells nothing, and invents no unknown limit: it only shows
 * what the user declared or what is observed in the provider's headers.
 */

/** Providers whose only Zeyluna AI path was the OAuth subscription. */
export const ZEYLUNA_SUBSCRIPTION_ONLY_PROVIDERS = new Set([
  "openai-codex", // ChatGPT Plus/Pro via device-code
  "github-copilot", // Copilot via device-code
]);

/** Personal CLIs: the session already signed in on the host machine. */
export const ZEYLUNA_PERSONAL_CLI_PROVIDERS = new Set([
  "claude-code",
  "opencode-cli",
  "antigravity-cli",
  "kimi-code-cli",
]);

export const ZEYLUNA_API_KEY_ONLY_MESSAGE =
  "Zeyluna AI only connects provider API keys (third-party, open-source, or paid) " +
  "or compatible local models. Personal AI subscriptions (OAuth or an already signed-in CLI) " +
  "are not accepted: credits, balance, and limits stay managed on the provider side.";

/** True if this provider must no longer appear or connect. */
export function zeylunaProviderBlocked(provider: string): boolean {
  return (
    ZEYLUNA_SUBSCRIPTION_ONLY_PROVIDERS.has(provider) ||
    ZEYLUNA_PERSONAL_CLI_PROVIDERS.has(provider)
  );
}

/**
 * Server lock: any OAuth/CLI attempt, even from an older interface, is
 * refused here. Hiding a button is never enough; the rule must hold on
 * the API side.
 */
export function assertZeylunaApiKeyOnly(provider?: string): never {
  throw new ClientError(
    "FORBIDDEN",
    provider
      ? `${ZEYLUNA_API_KEY_ONLY_MESSAGE} (rejected provider: ${provider})`
      : ZEYLUNA_API_KEY_ONLY_MESSAGE,
    "zeyluna_api_key_only",
  );
}

/**
 * Usage limits for an API key, as shown in Usage.
 * All fields are optional: unknown = absent, never invented.
 * NVIDIA NIM example: generous requests per minute declared by the user,
 * tokens per minute and concurrency depending on their account.
 */
export interface ZeylunaUsageLimits {
  /** Requests per minute (RPM). */
  requestsPerMinute?: number;
  /** Requests per day (RPD). */
  requestsPerDay?: number;
  /** Tokens per minute (TPM). */
  tokensPerMinute?: number;
  /** Tokens per day. */
  tokensPerDay?: number;
  /** Maximum concurrent calls. */
  concurrency?: number;
  /** Remaining balance/credits reported by the provider, if known. */
  providerBalance?: string;
  /** Honest provenance: declared, observed in headers, or unknown. */
  source: "declared" | "observed" | "unknown";
}

const positive = (value: unknown): number | undefined => {
  const n = typeof value === "string" ? Number(value) : (value as number);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined;
};

/**
 * Reads the limits declared in the connection's shared settings
 * (never a provider-specific environment variable).
 * No default value: without a declaration, the limit stays unknown.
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
 * Reads the limits observed in the provider's response headers
 * (x-ratelimit-*, retry-after). These are observed facts, not promises:
 * Usage shows them as "observed".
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

/** Readable summary for Usage; "unknown" rather than an invented number. */
export function usageLimitsSummary(limits: ZeylunaUsageLimits): string {
  const parts: string[] = [];
  if (limits.requestsPerMinute) parts.push(`${limits.requestsPerMinute} req/min`);
  if (limits.requestsPerDay) parts.push(`${limits.requestsPerDay} req/day`);
  if (limits.tokensPerMinute) parts.push(`${limits.tokensPerMinute} tokens/min`);
  if (limits.tokensPerDay) parts.push(`${limits.tokensPerDay} tokens/day`);
  if (limits.concurrency) parts.push(`${limits.concurrency} concurrent calls`);
  if (limits.providerBalance) parts.push(`provider balance: ${limits.providerBalance}`);
  if (!parts.length) return "Limits managed on the provider side (not declared).";
  return `${parts.join(" · ")} (${limits.source === "declared" ? "declared" : "observed"})`;
}
