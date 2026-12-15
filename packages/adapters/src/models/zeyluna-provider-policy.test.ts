/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import { describe, expect, it } from "vitest";
import {
  assertZeylunaApiKeyOnly,
  declaredUsageLimits,
  observedUsageLimits,
  usageLimitsSummary,
  zeylunaProviderBlocked,
} from "./zeyluna-provider-policy.js";

describe("Zeyluna provider policy", () => {
  it("blocks OAuth subscriptions and personal CLIs, not API keys", () => {
    // Subscription-only and already signed-in CLI: rejected.
    expect(zeylunaProviderBlocked("openai-codex")).toBe(true);
    expect(zeylunaProviderBlocked("github-copilot")).toBe(true);
    expect(zeylunaProviderBlocked("claude-code")).toBe(true);
    // API-key providers, third-party/open-source/paid: allowed.
    for (const provider of ["openai", "anthropic", "nvidia", "openrouter", "xai", "local"])
      expect(zeylunaProviderBlocked(provider)).toBe(false);
    expect(() => assertZeylunaApiKeyOnly("openai-codex")).toThrow(/API keys/);
  });

  it("shows NVIDIA-style declared limits without inventing unknown ones", () => {
    const declared = declaredUsageLimits({ requestsPerMinute: 40, concurrency: 4 });
    expect(declared).toMatchObject({ requestsPerMinute: 40, concurrency: 4, source: "declared" });
    expect(usageLimitsSummary(declared)).toContain("40 req/min");
    expect(usageLimitsSummary(declaredUsageLimits({}))).toContain("provider side");
  });

  it("reads limits observed in provider headers", () => {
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
