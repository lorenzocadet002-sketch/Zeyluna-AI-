import type { AgentDesktopBridge } from "../../../contracts/desktop-bridge";

export type RouterProviderId =
  | "local"
  | "anthropic-api"
  | "openai-api"
  | "openrouter"
  | "custom-endpoint";

export interface RouterProvider {
  readonly id: RouterProviderId;
  readonly label: string;
  readonly description: string;
  readonly usageDescription: string;
  readonly usageSource: "cursor" | "external";
}

export const DEFAULT_ROUTER_PROVIDER: RouterProviderId = "local";
export const ROUTER_PROVIDER_PERSISTENCE_KEY = "settings.router-provider.v1";

/**
 * Friend Router architecture, Zeyluna routing rules: your own API keys or
 * local models only. No personal subscription, OAuth or provider CLI.
 */
export const ROUTER_PROVIDERS: readonly RouterProvider[] = [
  {
    id: "local",
    label: "Local model",
    description: "A model running on your own machine (Ollama, LM Studio, llama.cpp). No cloud, no external account.",
    usageDescription: "Local usage only: no billing, no cloud credits. Tokens are counted in Usage & Billing.",
    usageSource: "cursor",
  },
  {
    id: "anthropic-api",
    label: "Anthropic API key",
    description: "Your own Anthropic API key. Requests go to Anthropic with your key, on your account.",
    usageDescription: "Spend and limits stay on your Anthropic account; recorded tokens and cost appear in Usage & Billing.",
    usageSource: "external",
  },
  {
    id: "openai-api",
    label: "OpenAI API key",
    description: "Your own OpenAI API key. Requests go to OpenAI with your key, on your account.",
    usageDescription: "Spend and limits stay on your OpenAI account; recorded tokens and cost appear in Usage & Billing.",
    usageSource: "external",
  },
  {
    id: "openrouter",
    label: "OpenRouter API key",
    description: "Your own OpenRouter API key, for the models available through your account.",
    usageDescription: "OpenRouter spend and limits stay on your account; recorded tokens and cost appear in Usage & Billing.",
    usageSource: "external",
  },
  {
    id: "custom-endpoint",
    label: "Custom endpoint",
    description: "Any OpenAI-compatible endpoint you control, with your own key if it needs one.",
    usageDescription: "Billing stays with that endpoint; recorded tokens appear in Usage & Billing.",
    usageSource: "external",
  },
];

const ROUTER_PROVIDER_IDS = new Set<RouterProviderId>(
  ROUTER_PROVIDERS.map((provider) => provider.id),
);

export function isRouterProviderId(value: unknown): value is RouterProviderId {
  return typeof value === "string" && ROUTER_PROVIDER_IDS.has(value as RouterProviderId);
}

export function routerProviderById(id: RouterProviderId): RouterProvider {
  return ROUTER_PROVIDERS.find((provider) => provider.id === id) ?? ROUTER_PROVIDERS[0]!;
}

export function parseRouterProviderPreference(raw: string | null): RouterProviderId {
  if (raw == null) return DEFAULT_ROUTER_PROVIDER;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value == null || Array.isArray(value))
      return DEFAULT_ROUTER_PROVIDER;
    const record = value as Record<string, unknown>;
    if (record.schemaVersion !== 1) return DEFAULT_ROUTER_PROVIDER;
    const legacy: Record<string, RouterProviderId> = {
      cursor: "local",
      "claude-code": "anthropic-api",
      codex: "openai-api",
    };
    if (typeof record.provider === "string" && legacy[record.provider])
      return legacy[record.provider]!;
    if (!isRouterProviderId(record.provider)) return DEFAULT_ROUTER_PROVIDER;
    return record.provider;
  } catch {
    return DEFAULT_ROUTER_PROVIDER;
  }
}

export type RouterProviderPersistence = Pick<
  AgentDesktopBridge["clientPersistence"],
  "read" | "write"
>;

export async function loadRouterProvider(
  persistence: RouterProviderPersistence,
): Promise<RouterProviderId> {
  return parseRouterProviderPreference(await persistence.read(ROUTER_PROVIDER_PERSISTENCE_KEY));
}

export async function saveRouterProvider(
  persistence: RouterProviderPersistence,
  provider: RouterProviderId,
): Promise<void> {
  if (!isRouterProviderId(provider)) throw new Error("Unknown router provider.");
  await persistence.write(
    ROUTER_PROVIDER_PERSISTENCE_KEY,
    JSON.stringify({ schemaVersion: 1, provider }),
  );
}
