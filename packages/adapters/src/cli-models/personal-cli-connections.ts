/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import { existsSync } from "node:fs";
import type { ModelCatalogEntry } from "@rakazo/contracts";
import { ConnectionSetupError } from "@rakazo/contracts";
import type { PrismaClient } from "@rakazo/db";
import {
  assertModelProviderAllowed,
  modelProviderAllowed,
  modelProviderAllowlist,
} from "../models/model-provider-allowlist.js";
import type { ModelProviderDefinition } from "../models/model-provider-registry.js";
import { assertZeylunaApiKeyOnly } from "../models/zeyluna-provider-policy.js";
import { modelProviderDefinition } from "../models/model-provider-registry.js";
import type { AcpAgentDescriptor } from "../runtime/acp/acp-agent.js";
import type { ProbedCliModels } from "../runtime/acp/acp-probe.js";
import { probeAcpAgent, raceAbort } from "../runtime/acp/acp-probe.js";
import { agentCli, connectableAgentClis } from "./agent-clis.js";
import { personalCliAccessCheck } from "./personal-access.js";

type PersonalCliConnectionInfo = {
  descriptor: AcpAgentDescriptor;
  connection: NonNullable<ModelProviderDefinition["cliConnection"]>;
};

export type PersonalCliHostCheck = () => boolean;
export type PersonalCliProber = (
  descriptor: AcpAgentDescriptor,
  options?: { signal?: AbortSignal },
) => Promise<ProbedCliModels>;

/**
 * Returns the agent CLI descriptor and settings metadata when `provider` is offered as a personal
 * local CLI connection in Settings → Models.
 */
export function connectablePersonalCli(provider: string): PersonalCliConnectionInfo | undefined {
  const descriptor = agentCli(provider);
  const connection = modelProviderDefinition(provider)?.cliConnection;
  if (!descriptor || !connection) return undefined;
  return { descriptor, connection };
}

/**
 * Personal local CLI connections run on the user's own host OS (desktop native stack or source
 * checkout), never inside Docker containers that lack the host CLI binary and OS keychain.
 */
export function isPersonalCliHostEligible(): boolean {
  return (
    !existsSync("/.dockerenv") &&
    !existsSync("/run/.containerenv") &&
    process.env.RAKAZO_LOOPBACK_HOST !== "host.docker.internal"
  );
}

export function personalCliHostRefusal(descriptor: Pick<AcpAgentDescriptor, "label">): string {
  return `${descriptor.label} is only available on a personal local install running directly on this computer.`;
}

/**
 * Catalogue CLI personnelle : toujours vide dans Zeyluna AI.
 * Une CLI déjà connectée à un abonnement personnel n'est jamais proposée ;
 * seules les clés API fournisseurs et les modèles locaux connectent.
 */
export async function personalCliCatalogEntries(_deps: {
  prisma: PrismaClient;
  billingEnabled?: boolean;
  hostEligible?: PersonalCliHostCheck;
}): Promise<ModelCatalogEntry[]> {
  return [];
}

type InFlightProbe = {
  promise: Promise<ProbedCliModels>;
  controller: AbortController;
  waiters: number;
};

const inFlightPersonalCliProbes = new Map<string, InFlightProbe>();

/**
 * Verifies that `provider` is an eligible personal local CLI on this install (allowed by the
 * allowlist, single-user, non-billing, and running on an eligible host).
 */
export async function assertPersonalCliAvailable(
  provider: string,
  deps: {
    prisma: PrismaClient;
    billingEnabled?: boolean;
    hostEligible?: PersonalCliHostCheck;
  },
): Promise<PersonalCliConnectionInfo> {
  // Verrou serveur, pas seulement catalogue masqué.
  assertZeylunaApiKeyOnly(provider);
  assertModelProviderAllowed(provider);
  const info = connectablePersonalCli(provider);
  if (!info) {
    throw new ConnectionSetupError("This provider does not support local CLI connections.");
  }
  const refusal = await personalCliAccessCheck(deps)();
  if (refusal) throw new ConnectionSetupError(refusal);
  const hostEligible = deps.hostEligible ?? isPersonalCliHostEligible;
  if (!hostEligible()) {
    throw new ConnectionSetupError(personalCliHostRefusal(info.descriptor));
  }
  return info;
}

/**
 * Verifies eligibility, host availability, and local CLI sign-in, then returns the models the CLI
 * offers for this personal account.
 */
export async function probePersonalCliModels(
  provider: string,
  deps: {
    prisma: PrismaClient;
    billingEnabled?: boolean;
    hostEligible?: PersonalCliHostCheck;
    probe?: PersonalCliProber;
  },
  signal?: AbortSignal,
): Promise<ProbedCliModels> {
  const info = await assertPersonalCliAvailable(provider, deps);
  if (deps.probe) {
    return deps.probe(info.descriptor, { signal });
  }
  if (signal?.aborted) {
    throw new ConnectionSetupError(`Cancelled checking ${info.descriptor.label}.`);
  }
  let entry = inFlightPersonalCliProbes.get(info.descriptor.id);
  if (!entry) {
    const controller = new AbortController();
    const promise = probeAcpAgent(info.descriptor, { signal: controller.signal }).finally(() => {
      if (inFlightPersonalCliProbes.get(info.descriptor.id)?.promise === promise) {
        inFlightPersonalCliProbes.delete(info.descriptor.id);
      }
    });
    entry = { promise, controller, waiters: 0 };
    inFlightPersonalCliProbes.set(info.descriptor.id, entry);
  }
  entry.waiters += 1;
  const active = entry;
  try {
    if (!signal) return await active.promise;
    return await raceAbort(
      active.promise,
      signal,
      () => new ConnectionSetupError(`Cancelled checking ${info.descriptor.label}.`),
    );
  } finally {
    active.waiters -= 1;
    if (active.waiters === 0) {
      if (inFlightPersonalCliProbes.get(info.descriptor.id) === active) {
        inFlightPersonalCliProbes.delete(info.descriptor.id);
      }
      active.controller.abort();
    }
  }
}
