/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import { describe, expect, it } from "vitest";
import {
  assertZeylunaApiKeyOnly,
  declaredUsageLimits,
  observedUsageLimits,
  usageLimitsSummary,
  zeylunaProviderBlocked,
} from "./zeyluna-provider-policy.js";

describe("politique fournisseurs Zeyluna", () => {
  it("bloque les abonnements OAuth et les CLI personnelles, pas les clés API", () => {
    // Abonnement-seul et CLI déjà connectée : refusés.
    expect(zeylunaProviderBlocked("openai-codex")).toBe(true);
    expect(zeylunaProviderBlocked("github-copilot")).toBe(true);
    expect(zeylunaProviderBlocked("claude-code")).toBe(true);
    // Fournisseurs à clé API, tiers/open source/payants : autorisés.
    for (const provider of ["openai", "anthropic", "nvidia", "openrouter", "xai", "local"])
      expect(zeylunaProviderBlocked(provider)).toBe(false);
    expect(() => assertZeylunaApiKeyOnly("openai-codex")).toThrow(/clés API/);
  });

  it("affiche les limites déclarées type NVIDIA sans inventer les inconnues", () => {
    const declared = declaredUsageLimits({ requestsPerMinute: 40, concurrency: 4 });
    expect(declared).toMatchObject({ requestsPerMinute: 40, concurrency: 4, source: "declared" });
    expect(usageLimitsSummary(declared)).toContain("40 req/min");
    expect(usageLimitsSummary(declaredUsageLimits({}))).toContain("côté fournisseur");
  });

  it("lit les limites observées dans les en-têtes fournisseur", () => {
    const observed = observedUsageLimits(
      new Headers({ "x-ratelimit-limit-requests": "60", "x-ratelimit-limit-tokens": "100000" }),
    );
    expect(observed).toMatchObject({
      requestsPerMinute: 60,
      tokensPerMinute: 100000,
      source: "observed",
    });
  });
});
