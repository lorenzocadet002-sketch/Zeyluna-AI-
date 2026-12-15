/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
// Adaptateur Zeyluna AI pour le frontend intégré.
// Le renderer reste le renderer ; seul le pont
// desktop/coordinateur est remplacé par le backend local Zeyluna
// (/status, /files, /ask, /approve, /module), écoute 127.0.0.1,
// jeton de session et en-tête anti-CSRF inchangés. Aucun cloud,
// aucun compte externe, aucune marque upstream affichée.

type AnyRecord = Record<string, any>;

const AGENT_ID = "zeyluna-ai";
const now = () => Date.now();

function sessionToken(): string {
  const fromHash = location.hash.slice(1);
  if (fromHash) {
    try { sessionStorage.setItem("zeyluna-session", fromHash); } catch { /* stockage refusé */ }
    return fromHash;
  }
  try { return sessionStorage.getItem("zeyluna-session") ?? ""; } catch { return ""; }
}

export async function zeylunaApi(path: string, body?: unknown): Promise<any> {
  const response = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      "X-Zeyluna-Session": sessionToken(),
      ...(body === undefined ? {} : { "content-type": "application/json" })
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error ?? `Service local indisponible (${response.status}).`);
  return data;
}

interface Entry extends AnyRecord { id: string; kind: string; timestampMs: number }

class ZeylunaCoordinator {
  entries: Entry[] = [];
  agents: AnyRecord[] = [this.agent()];
  pendingId: string | null = null;
  private seq = 0;
  private ports = new Set<MessagePort>();
  private statusCache: any = null;

  agent(): AnyRecord {
    return {
      id: AGENT_ID,
      name: "Zeyluna AI",
      description: "Votre infrastructure. Vos modèles. Votre intelligence.",
      title: "Assistant local",
      avatarShape: "blob",
      avatarColor: "black",
      updatedAt: now(),
      isPinned: true,
      isRunning: false,
      isGroup: false,
      isHiddenFromSidebar: false,
      memberIds: [],
      conversationPartnerIds: [],
      awaitingUserResponse: this.pendingId ? { reason: "Confirmation requise" } : null,
      lastEntry: this.entries.length
        ? { kind: "text", text: String(this.entries[this.entries.length - 1].text ?? "") }
        : { kind: "text", text: "Exécution locale. Voix désactivée par défaut." },
      lastMessagePreview: "Application locale"
    };
  }

  private emit(family: string, payload: unknown) {
    for (const port of this.ports) port.postMessage({ kind: "event", family, payload });
  }

  private append(entry: Entry) {
    this.entries.push(entry);
    this.agents = [this.agent()];
    this.emit("transcript", { type: "appended", agentId: AGENT_ID, entry });
    this.emit("agents", this.agents);
  }

  private snapshot() {
    this.emit("transcript", { type: "snapshot", activeAgentId: AGENT_ID, entries: this.entries });
    this.emit("agents", this.agents);
  }

  async status() {
    if (!this.statusCache) this.statusCache = await zeylunaApi("/status").catch(() => null);
    return this.statusCache;
  }

  async handle(method: string, args: AnyRecord = {}): Promise<unknown> {
    switch (method) {
      case "listAgents":
      case "searchAgents":
        await this.status();
        return this.agents;
      case "countAgents":
        return this.agents.length;
      case "createAgent":
      case "duplicateAgent":
        return this.agent();
      case "updateAgent":
        if (typeof args.name === "string" && args.name.trim()) this.agents[0].name = args.name.trim();
        this.emit("agents", this.agents);
        return this.agents[0];
      case "deleteAgents":
        return { deleted: [] };
      case "getAgentTranscriptTail":
      case "openAgentTail":
      case "getAgentTranscriptWindow":
        return { entries: this.entries, threadCounts: {} };
      case "getAgentThread":
        return { entries: [] };
      case "sendPrompt":
        return this.sendPrompt(args);
      case "resolveLocalToolPermission":
        return this.resolvePermission(args);
      case "resolveAutoReviewApproval":
        return this.resolvePermission({ requestId: args.requestId ?? args.id, resolution: "allow-once" });
      case "getTrays":
      case "listAllAutomations":
      case "getAgentAutomations":
      case "getAgentWorkflows":
      case "getSubagents":
      case "getAsyncTasks":
      case "getConversationOutline":
      case "searchMedia": {
        if (method === "searchMedia") {
          const files = await zeylunaApi("/files").catch(() => ({ files: [] }));
          return (files.files ?? []).map((f: any) => ({ id: f.name, name: f.name, path: f.name }));
        }
        return [];
      }
      case "getForeverBoxStatus":
      case "ensureForeverBox":
        return { agentId: AGENT_ID, state: "local" };
      case "isEgressTunnelAvailable":
      case "isAgentNetworkEnabled":
      case "isGlobalSearchEnabled":
        return false;
      case "getSharingState":
      case "getPluginSyncStatus":
      case "getListenerIntegrations":
      case "getSkillPublishTargets":
      case "getTeachRecordingStatus":
        return {};
      case "getAgentChannels":
      case "connectChannel":
      case "disconnectChannel":
      case "refreshChannel":
        // Canal local seulement : aucun canal externe n'est ouvert.
        return {
          manifests: [{
            platform: "local",
            displayName: "Discussion locale",
            blurb: "Aucun canal externe actif. La discussion reste sur cette machine, en 127.0.0.1.",
            credentialLabel: "Aucun identifiant requis",
            availability: "coming-soon",
            connectGuide: "Aucune connexion externe requise."
          }],
          connections: []
        };
      case "getCloudAgentInfo":
        return null;
      default:
        // Méthodes desktop sans équivalent local : réponse vide honnête,
        // jamais un faux succès cloud.
        if (/^(get|list|search)/.test(method)) return method.startsWith("list") || method.startsWith("search") ? [] : {};
        return {};
    }
  }

  private async sendPrompt(args: AnyRecord) {
    const prompt = String(args.prompt ?? "").trim();
    if (!prompt) throw new Error("Saisissez un message.");
    this.append({
      id: `user-${++this.seq}`,
      kind: "message",
      role: "user",
      author: "Vous",
      text: prompt,
      timestampMs: now(),
      clientNonce: args.clientNonce,
      delivery: "sent"
    });
    setZeylunaAnimationState("thinking", "prompt");
    try {
      const result = await zeylunaApi("/ask", { q: prompt });
      this.pendingId = result.pendingId ?? null;
      if (result.reply) {
        this.append({
          id: `zeyluna-${++this.seq}`,
          kind: "message",
          role: "assistant",
          author: "Zeyluna AI",
          text: String(result.reply),
          timestampMs: now(),
          delivery: "sent"
        });
      }
      clearZeylunaAnimationState("prompt");
      if (this.pendingId) {
        setZeylunaAnimationState("approval", "approval");
        this.append({
          id: `approval-${this.pendingId}`,
          kind: "send-message",
          permissionScope: "zeyluna-local",
          permissionScopeRevision: 1,
          timestampMs: now(),
          message: {
            type: "local-tool-permission",
            ask: {
              requestId: this.pendingId,
              status: "pending",
              action: "Action à confirmer",
              target: result.approvalDetail ?? "Détail indisponible"
            }
          }
        });
      } else if (result.reply) {
        setZeylunaAnimationTransient("streaming", Math.min(2400, Math.max(900, String(result.reply).length * 8)), "response");
        setTimeout(() => setZeylunaAnimationTransient("finished"), Math.min(2400, Math.max(900, String(result.reply).length * 8)));
      } else {
        setZeylunaAnimationTransient("finished");
      }
      return { accepted: true, pendingId: this.pendingId };
    } catch (error) {
      clearZeylunaAnimationState("prompt");
      setZeylunaAnimationTransient("failed");
      throw error;
    }
  }

  private markApprovalResolved(requestId: string, status: string) {
    for (const entry of this.entries) {
      if (entry.message?.type === "local-tool-permission" && entry.message.ask?.requestId === requestId) {
        entry.message.ask.status = status;
      }
    }
    this.snapshot();
  }

  private async resolvePermission(args: AnyRecord) {
    const resolution = String(args.resolution ?? "deny");
    if (resolution !== "allow-once") {
      this.markApprovalResolved(String(args.requestId ?? this.pendingId ?? ""), "denied");
      this.pendingId = null;
      clearZeylunaAnimationState("approval");
      setZeylunaAnimationTransient("failed");
      this.append({
        id: `zeyluna-${++this.seq}`, kind: "message", role: "assistant",
        author: "Zeyluna AI", text: "Action refusée. Aucune modification n’a été effectuée.",
        timestampMs: now(), delivery: "sent"
      });
      return {};
    }
    // Approbation exacte à usage unique : le backend vérifie le pendingId.
    clearZeylunaAnimationState("approval");
    setZeylunaAnimationState("working", "approval-execution");
    let result: any;
    try {
      result = await zeylunaApi("/approve", { pendingId: String(args.requestId ?? this.pendingId ?? "") });
    } catch (error) {
      clearZeylunaAnimationState("approval-execution");
      setZeylunaAnimationTransient("failed");
      throw error;
    }
    clearZeylunaAnimationState("approval-execution");
    this.markApprovalResolved(String(args.requestId ?? ""), "allow-once");
    this.pendingId = result.pendingId ?? null;
    if (this.pendingId) {
      setZeylunaAnimationState("approval", "approval");
      this.append({
        id: `approval-${this.pendingId}`, kind: "send-message",
        permissionScope: "zeyluna-local", permissionScopeRevision: 1,
        timestampMs: now(),
        message: { type: "local-tool-permission", ask: {
          requestId: this.pendingId, status: "pending",
          action: "Action à confirmer",
          target: result.approvalDetail ?? "Détail indisponible"
        } }
      });
    } else {
      setZeylunaAnimationTransient("finished");
    }
    if (result.reply) {
      this.append({
        id: `zeyluna-${++this.seq}`, kind: "message", role: "assistant",
        author: "Zeyluna AI", text: String(result.reply),
        timestampMs: now(), delivery: "sent"
      });
    }
    return result;
  }

  claim(consumer: { onPort(port: MessagePort): void }) {
    let released = false;
    return {
      request: () => {
        if (released) return;
        const channel = new MessageChannel();
        const server = channel.port2;
        this.ports.add(server);
        server.addEventListener("message", async (event) => {
          const frame = event.data as AnyRecord;
          if (frame.kind === "lifecycle" && frame.phase === "hello") {
            server.postMessage({ kind: "lifecycle", phase: "ready", protocolVersion: 1 });
            setTimeout(() => this.snapshot(), 0);
            return;
          }
          if (frame.kind === "request") {
            try {
              const value = await this.handle(String(frame.method), (frame.args ?? {}) as AnyRecord);
              server.postMessage({ kind: "reply", requestId: frame.requestId, outcome: { status: "ok", value } });
            } catch (error) {
              server.postMessage({
                kind: "reply", requestId: frame.requestId,
                outcome: { status: "failed", failure: { code: "zeyluna/local", message: error instanceof Error ? error.message : String(error) } }
              });
            }
          }
        });
        server.start();
        consumer.onPort(channel.port1);
      },
      release: () => { released = true; }
    };
  }
}

// État d'animation unique du même bot, partagé par toutes les
// surfaces visibles. Les avatars ne reçoivent que cet état sûr de
// l'application/Gateway : aucun accès direct au modèle, donc aucun
// contournement par l'animation. Chaque source réelle publie son
// état ; l'arbitrage par priorité empêche une source secondaire
// d'écraser l'installation, une approbation ou un travail en cours.
export type ZeylunaAnimationState =
  | "idle" | "listening" | "thinking" | "searching" | "working"
  | "streaming" | "approval" | "finished" | "failed" | "waking"
  | "sleeping" | "diagnostic" | "waiting" | "downloading"
  | "installing" | "install-success" | "install-failed" | "blocked"
  | "powering-down";

export interface ZeylunaAnimationSnapshot {
  state: ZeylunaAnimationState;
  since: number;
  source: string;
}

const ANIMATION_PRIORITY: Record<ZeylunaAnimationState, number> = {
  idle: 0, sleeping: 10, waking: 20, waiting: 30, listening: 40,
  thinking: 50, searching: 60, streaming: 65, working: 70,
  finished: 80, failed: 85, approval: 90, diagnostic: 95,
  downloading: 96, installing: 97, blocked: 98,
  "install-failed": 99, "install-success": 99, "powering-down": 100
};

interface AnimationClaim {
  state: ZeylunaAnimationState;
  since: number;
  sequence: number;
}

const animationClaims = new Map<string, AnimationClaim>();
const animationListeners = new Set<(state: ZeylunaAnimationState) => void>();
const animationSnapshotListeners = new Set<(snapshot: ZeylunaAnimationSnapshot) => void>();
let animationSequence = 0;
let animationSnapshot: ZeylunaAnimationSnapshot = {
  state: "idle", since: Date.now(), source: "application"
};

function publishAnimationSnapshot() {
  let winner: (AnimationClaim & { source: string }) | null = null;
  for (const [source, claim] of animationClaims) {
    if (
      winner == null
      || ANIMATION_PRIORITY[claim.state] > ANIMATION_PRIORITY[winner.state]
      || (ANIMATION_PRIORITY[claim.state] === ANIMATION_PRIORITY[winner.state]
        && claim.sequence > winner.sequence)
    ) winner = { ...claim, source };
  }
  const next: ZeylunaAnimationSnapshot = winner
    ? { state: winner.state, since: winner.since, source: winner.source }
    : { state: "idle", since: Date.now(), source: "application" };
  if (next.state === animationSnapshot.state && next.source === animationSnapshot.source) return;
  animationSnapshot = next;
  for (const listener of animationListeners) listener(next.state);
  for (const listener of animationSnapshotListeners) listener(next);
}

export function setZeylunaAnimationState(
  state: ZeylunaAnimationState,
  source = "application"
) {
  const current = animationClaims.get(source);
  if (current?.state === state) return;
  animationClaims.set(source, {
    state, since: Date.now(), sequence: ++animationSequence
  });
  publishAnimationSnapshot();
}

export function clearZeylunaAnimationState(source = "application") {
  if (animationClaims.delete(source)) publishAnimationSnapshot();
}

export function subscribeZeylunaAnimation(
  listener: (state: ZeylunaAnimationState) => void
) {
  animationListeners.add(listener);
  listener(animationSnapshot.state);
  return () => { animationListeners.delete(listener); };
}

export function subscribeZeylunaAnimationSnapshot(
  listener: (snapshot: ZeylunaAnimationSnapshot) => void
) {
  animationSnapshotListeners.add(listener);
  listener(animationSnapshot);
  return () => { animationSnapshotListeners.delete(listener); };
}

const animationTimers = new Map<string, ReturnType<typeof setTimeout>>();
export function setZeylunaAnimationTransient(
  state: "finished" | "failed" | "streaming" | "waking",
  ms = 1800,
  source = "transient"
) {
  const timer = animationTimers.get(source);
  if (timer) clearTimeout(timer);
  setZeylunaAnimationState(state, source);
  animationTimers.set(source, setTimeout(() => {
    animationTimers.delete(source);
    clearZeylunaAnimationState(source);
  }, ms));
}

function listenerStore<T>(initial: T) {
  const listeners = new Set<(value: T) => void>();
  let value = initial;
  return {
    get: () => value,
    set: (next: T) => { value = next; for (const l of listeners) l(value); },
    on: (listener: (value: T) => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; }
  };
}

export function installZeylunaBridge() {
  // Présence réelle : sommeil après cinq minutes sans interaction,
  // réveil bref au retour. Priorité basse, jamais devant un travail,
  // une approbation ou l'installation.
  let sleeping = false;
  let sleepTimer: ReturnType<typeof setTimeout> | null = null;
  const armSleep = () => {
    if (sleepTimer) clearTimeout(sleepTimer);
    sleepTimer = setTimeout(() => {
      sleeping = true;
      setZeylunaAnimationState("sleeping", "presence");
    }, 5 * 60 * 1000);
  };
  const notePresence = () => {
    if (sleeping) {
      sleeping = false;
      clearZeylunaAnimationState("presence");
      setZeylunaAnimationTransient("waking", 1600, "presence-waking");
    }
    armSleep();
  };
  window.addEventListener("pointerdown", notePresence, { passive: true });
  window.addEventListener("keydown", notePresence);
  armSleep();
  const coordinator = new ZeylunaCoordinator();
  const theme = listenerStore<{ preference: "system" | "light" | "dark"; resolved: "light" | "dark" }>({ preference: "dark", resolved: "dark" });
  const account = { kind: "logged-in" as const, authId: "zeyluna-local", displayName: "Lorenzo", email: "Compte local" };
  const persistenceData = new Map<string, unknown>();
  const clientPersistence = new Proxy({}, {
    get: (_target, prop) => {
      if (prop === "get") return async (key: string) => persistenceData.get(key) ?? null;
      if (prop === "set") return async (key: string, value: unknown) => { persistenceData.set(key, value); };
      if (prop === "delete") return async (key: string) => { persistenceData.delete(key); };
      if (prop === "onChanged") return () => () => {};
      return async (...args: unknown[]) => {
        // Persistance locale générique : dernière valeur par méthode.
        const key = String(prop);
        if (args.length) persistenceData.set(key, args[0]);
        return persistenceData.get(key) ?? null;
      };
    }
  });

  const mcpState = { servers: [], plugins: [] };
  const bridge: AnyRecord = {
    platform: "linux",
    isDev: false,
    openExternal: async (url: string) => { window.open(url, "_blank", "noopener,noreferrer"); },
    openCloudAgent: async () => {},
    resolveAttachmentMedia: async () => null,
    readAttachmentText: async () => null,
    readAttachmentBytes: async () => null,
    downloadAttachment: async () => false,
    getLinkMetadata: async () => null,
    stageAttachmentBytes: async (filename: string) => ({ path: filename, name: filename }),
    commitStagedAttachments: async (paths: string[]) => paths,
    discardStagedAttachment: async () => {},
    forceGatewayReconnect: async () => {},
    pickAvatarSource: async () => null,
    pickAvatarFile: async () => null,
    generateAgentAvatarImage: async () => "",
    onFocusAgent: () => () => {},
    onDeepLink: () => () => {},
    deepLinksReady: async () => {},
    getBoxMigrationStatus: async () => null,
    onBoxMigration: () => () => {},
    onDevBoxRebuild: () => () => {},
    onOpenFeedback: () => () => {},
    onOpenAbout: () => () => {},
    submitFeedback: async () => ({}),
    onWidgetGallery: () => () => {},
    onForceOnboarding: () => () => {},
    transcribeAudio: async () => ({ text: "" }),
    getWindowState: async () => ({ isMaximized: false, isFullScreen: false, isFocused: true }),
    onWindowStateEvent: () => () => {},
    getZoomFactor: () => 1,
    onZoomFactorEvent: () => () => {},
    windowControls: {
      minimize: async () => {}, toggleMaximize: async () => {}, close: async () => {},
      setTitleBarOverlayTone: async () => {}, resizeWidth: async () => 0
    },
    mcp: {
      list: async () => mcpState,
      effectivePlugins: async () => [],
      catalog: async () => [],
      teamPopularity: async () => ({}),
      pluginLogo: async () => null,
      install: async () => mcpState,
      updatePluginInstall: async () => mcpState,
      remove: async () => ({ state: mcpState, removed: false }),
      uninstallPlugin: async () => ({ state: mcpState, removed: false }),
      authenticate: async () => ({ status: "unavailable" }),
      renameAccount: async () => mcpState,
      removeAccount: async () => mcpState,
      setCustomInstructions: async () => mcpState,
      listServerTools: async () => [],
      toggleToolDisabled: async () => [],
      onAuthCompleted: () => () => {}
    },
    cursorAccount: {
      getStatus: async () => account,
      login: async () => account,
      cancelLogin: async () => account,
      logout: async () => account,
      updateName: async (name: string) => ({ ...account, displayName: name }),
      getAvatar: async () => null,
      getWeeklyUsage: async () => null,
      getUsageSummary: async () => ({
        isEnterprise: false, sandUsagePercent: 0, sandUsageResetTimestampMs: null,
        hasAvailableUsage: true, isSandTrial: false, hasEndedSandTrial: false,
        hasNonZeroIncludedLimit: false, canCancelSandTrial: false,
        onDemand: null, upgradeCta: null
      }),
      getPrReviewPreferences: async () => null,
      getPrivacyModeEnabled: async () => true,
      getSandAccess: async () => ({ state: "granted" }),
      getSandAccessFresh: async () => ({ state: "granted" }),
      invokeDashboardAction: async () => null,
      cancelTrial: async () => null,
      onStatusChanged: () => () => {}
    },
    experiments: {
      initialSnapshot: { featureGates: { sand_usage_page: true } },
      getSnapshot: async () => ({ featureGates: { sand_usage_page: true } }),
      applyFeatureFlagOverride: async () => {},
      refresh: async () => {},
      startRpcTraceWindow: async () => false,
      onChanged: () => () => {}
    },
    foreverBox: {
      forceRecreate: async () => ({}),
      update: async () => ({}),
      onVncUserPresence: () => () => {},
      onDevBoxPullProgress: () => () => {},
      egressTunnel: {
        initial: false, initialStatus: null,
        get: async () => false, set: async () => false,
        onChanged: () => () => {}, getStatus: async () => null, onStatusChanged: () => () => {}
      },
      webauthnProxy: {
        initial: false, get: async () => false, set: async () => false, onChanged: () => () => {}
      }
    },
    onboarding: { getSeen: async () => true, setSeen: async () => {}, onSkip: () => () => {} },
    telemetry: {
      reportAgentLoad: () => {}, reportBoxVisibility: () => {},
      reportSendLatency: () => {}, reportHeapMetrics: () => {}, reportSendAck: () => {}
    },
    timeZone: {
      get: async () => ({ timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, override: null }),
      setOverride: async (tz: string | null) => ({ timeZone: tz ?? Intl.DateTimeFormat().resolvedOptions().timeZone, override: tz })
    },
    autoReviewInstructions: {
      get: async () => ({ isEnabled: false, allowInstructions: [], blockInstructions: [] }),
      set: async (value: any) => ({
        isEnabled: Boolean(value?.isEnabled),
        allowInstructions: Array.isArray(value?.allowInstructions) ? value.allowInstructions.map(String) : [],
        blockInstructions: Array.isArray(value?.blockInstructions) ? value.blockInstructions.map(String) : []
      })
    },
    localToolPermission: {
      // Plafond prudent : jamais « toujours », approbation exacte à usage unique.
      get: async () => "ask",
      set: async () => "ask",
      ceiling: async () => "ask",
      recordApproval: async () => {},
      clearApprovals: async () => {}
    },
    theme: {
      get initial() { return theme.get(); },
      get: async () => theme.get(),
      set: async (preference: "system" | "light" | "dark") => {
        const resolved = preference === "light" ? "light" : "dark";
        theme.set({ preference, resolved });
        return theme.get();
      },
      onChanged: theme.on
    },
    secrets: {
      list: async () => ({ entries: [] }),
      reveal: async () => null,
      upsert: async () => ({ ok: false }),
      remove: async () => ({ ok: false })
    },
    agent: {
      clientPersistence,
      getPinnedAgents: async () => [AGENT_ID],
      setPinnedAgents: async (ids: string[]) => ids,
      getSidebarSections: async () => [],
      setSidebarSections: async () => []
    },
    update: {
      getStatus: async () => ({
        state: { type: "disabled", reason: "not-packaged" },
        currentVersion: "0.14.1", currentTrack: "stable",
        trackOverride: null, buildDefaultTrack: "stable",
        availableTracks: ["stable"], isTrackManagedByPolicy: false,
        isBelowMinimumVersion: false, autoUpdateWhenIdleOptIn: false,
        autoUpdateWhenIdleGateEnabled: false
      }),
      check: async () => bridge.update.getStatus(),
      setTrack: async () => bridge.update.getStatus(),
      quitAndInstall: async () => {},
      setAutoUpdateWhenIdleOptIn: async () => bridge.update.getStatus(),
      onStatusEvent: () => () => {},
      onStatusChanged: () => () => {}
    }
  };

  // Tout autre appel desktop sans équivalent local : fonction vide honnête.
  const safeBridge = new Proxy(bridge, {
    get(target, prop) {
      if (prop in target) return target[prop as string];
      return async () => null;
    }
  });

  const win = window as AnyRecord;
  win.desktop = safeBridge;
  win.coordinatorPort = coordinator;
  win.__zeyluna = { coordinator, api: zeylunaApi, version: "0.14.1", attribution: "generic" };
  return coordinator;
}
