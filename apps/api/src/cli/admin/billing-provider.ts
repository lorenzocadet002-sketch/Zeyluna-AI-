import type { BillingProvider } from "@zeyluna/adapter-kit";
import { StripeBillingProvider, stripeBillingConfigFromEnv } from "@zeyluna/adapters";
import type { AppEnv } from "../../env.js";

export function adminBillingProvider(env: AppEnv): BillingProvider | undefined {
  const config = stripeBillingConfigFromEnv(env);
  return config ? new StripeBillingProvider(config) : undefined;
}
