/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
// Zeyluna AI adapter: visual design from the friend, Zeyluna 0.30.0
// features. The renderer keeps its desktop/coordinator facade; behind it,
// agents, conversations, sends and approvals go through the same-origin
// Zeyluna RPC (/rpc, session cookies, legacy Space header).
// With no session and no reachable server (preview/screenshots), a clearly
// flagged local demo mode (window.__zeyluna.mode === "demo") shows the interface
// with sample data: no fake success is presented as real.
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";

type AnyRecord = Record<string, any>;

const DEMO_AGENT_ID = "zeyluna-ai-demo";
const now = () => Date.now();

const link = new RPCLink({
  url: () => `${window.location.origin}/rpc`,
  fetch: async (input: any, init: any) => {
    const headers = new Headers(init?.headers);
    try {
      const spaceId = window.localStorage.getItem("zeyluna:space-id");
      if (spaceId) headers.set("x-zeyluna-space-id", spaceId);
    } catch {
      /* storage denied */
    }
    return fetch(input, { ...init, headers, credentials: "include" });
  },
});
const rpc: AnyRecord = createORPCClient(link as any);

interface Entry extends AnyRecord {
  id: string;
  kind: string;
  timestampMs: number;
}

const BOT_HEX_TO_PERSONA: Record<string, string> = {
  "#ffffff": "gray", "#a97efe": "violet", "#8b5cf6": "violet", "#00c972": "green",
  "#10b981": "green", "#ff781c": "orange", "#f97316": "orange", "#1cc3b0": "cyan",
  "#06b6d4": "cyan", "#2a92fe": "blue", "#3b82f6": "blue", "#ffaf38": "yellow",
  "#f59e0b": "yellow", "#a27952": "brown", "#8d6e63": "brown", "#ff3e51": "red",
  "#ff5eb1": "magenta", "#959595": "gray",
};
const PERSONA_SHAPES = ["blob", "pebble", "squircle", "tablet", "wedge", "hex", "cloud", "teardrop"];

/** Real bot avatar value -> friend persona color/shape (or photo). */
function mapBotAvatar(bot: AnyRecord): AnyRecord {
  const raw = typeof bot.color === "string" ? bot.color.trim() : "";
  if (raw.startsWith("data:image/")) return { avatarDataUrl: raw, avatarColor: null, avatarShape: null };
  const [base, suffix] = raw.split("::");
  const persona = BOT_HEX_TO_PERSONA[(base ?? "").toLowerCase()];
  const shapeIndex = suffix?.startsWith("shape_") ? Number(suffix.slice(6)) : NaN;
  return {
    avatarDataUrl: null,
    // Unknown/absent color: null lets the persona resolver pick a stable
    // per-agent color instead of forcing every agent to the black ball.
    avatarColor: persona ?? null,
    avatarShape:
      Number.isInteger(shapeIndex) && PERSONA_SHAPES[shapeIndex]
        ? PERSONA_SHAPES[shapeIndex]
        : null,
  };
}

function mapBot(bot: AnyRecord): AnyRecord {
  return {
    id: String(bot.id),
    name: String(bot.name ?? "Zeyluna AI"),
    description: String(bot.description ?? ""),
    title: String(bot.title ?? ""),
    ...mapBotAvatar(bot),
    updatedAt: bot.updatedAt ? Date.parse(bot.updatedAt) || now() : now(),
    isPinned: Boolean(bot.pinned),
    isRunning: /running|working|active/i.test(String(bot.status ?? bot.threadStatus ?? "")),
    isGroup: false,
    isHiddenFromSidebar: Boolean(bot.archivedAt),
    memberIds: [],
    conversationPartnerIds: [],
    awaitingUserResponse: null,
    lastEntry: bot.preview ? { kind: "text", text: String(bot.preview) } : null,
    lastMessagePreview: bot.preview ? String(bot.preview) : null,
    threadId: bot.threadId,
    spaceId: bot.spaceId,
  };
}

function blockText(block: AnyRecord): string {
  if (!block || typeof block !== "object") return "";
  if (typeof block.text === "string") return block.text;
  if (block.kind === "card" && Array.isArray(block.lines))
    return block.lines.map((l: AnyRecord) => `${l.k}: ${l.v}`).join("\n");
  if (block.kind === "ask") return String(block.text ?? "");
  if (block.kind === "choice") return String(block.question ?? "");
  if (block.kind === "computer") return String(block.text ?? "");
  return "";
}

function mapMessage(message: AnyRecord, agentName: string): Entry {
  const blocks: AnyRecord[] = Array.isArray(message.blocks) ? message.blocks : [];
  const text = blocks.map(blockText).filter(Boolean).join("\n\n");
  const ask = blocks.find((b) => b.kind === "ask" && b.status === "pending");
  const base: Entry = {
    id: String(message.id),
    kind: "message",
    role: message.role === "user" ? "user" : "assistant",
    author: message.role === "user" ? (message.author?.name ?? "You") : agentName,
    text,
    timestampMs: message.createdAt ? Date.parse(message.createdAt) || now() : now(),
    delivery: "sent",
    seq: message.seq,
    runId: message.runId,
  };
  if (ask) {
    return {
      ...base,
      kind: "send-message",
      permissionScope: "zeyluna-zeyluna",
      permissionScopeRevision: 1,
      message: {
        type: "local-tool-permission",
        ask: {
          requestId: String(message.id),
          runId: message.runId,
          status: "pending",
          action: "Action to confirm",
          target: String(ask.detail ?? ask.text ?? "Details unavailable"),
        },
      },
    };
  }
  return base;
}

class ZeylunaCoordinator {
  mode: "zeyluna" | "demo" | "unknown" = "unknown";
  agents: AnyRecord[] = [];
  entriesByAgent = new Map<string, Entry[]>();
  activeAgentId: string | null = null;
  account: AnyRecord | null = null;
  private ports = new Set<MessagePort>();
  private seq = 0;
  private subscribed = new Set<string>();

  private demoAgent(): AnyRecord {
    return {
      id: DEMO_AGENT_ID,
      name: "Zeyluna AI",
      description: "Your infrastructure. Your models. Your intelligence.",
      title: "Local assistant",
      avatarShape: "blob",
      avatarColor: "black",
      updatedAt: now(),
      isPinned: true,
      isRunning: false,
      isGroup: false,
      isHiddenFromSidebar: false,
      memberIds: [],
      conversationPartnerIds: [],
      awaitingUserResponse: null,
      lastEntry: {
        kind: "text",
        text: "Local demo mode: connect your account for your real agents.",
      },
      lastMessagePreview: "Local demo mode",
    };
  }

  private demoEntries(): Entry[] {
    const t = now();
    return [
      {
        id: "demo-1",
        kind: "message",
        role: "assistant",
        author: "Zeyluna AI",
        text: "Hello, I am Zeyluna AI. Your infrastructure. Your models. Your intelligence.",
        timestampMs: t - 120000,
        delivery: "sent",
      },
      {
        id: "demo-2",
        kind: "message",
        role: "user",
        author: "You",
        text: "Sort my important emails and prepare a report on my recent project.",
        timestampMs: t - 60000,
        delivery: "sent",
      },
      {
        id: "demo-3",
        kind: "message",
        role: "assistant",
        author: "Zeyluna AI",
        text: "I'll take care of it on your visible computer. You can open the report, check every action and take back control at any time.",
        timestampMs: t - 30000,
        delivery: "sent",
      },
    ];
  }

  private emit(family: string, payload: unknown) {
    for (const port of this.ports) port.postMessage({ kind: "event", family, payload });
  }

  private snapshot(agentId = this.activeAgentId ?? this.agents[0]?.id) {
    if (agentId) {
      this.emit("transcript", {
        type: "snapshot",
        activeAgentId: agentId,
        entries: this.entriesByAgent.get(agentId) ?? [],
      });
    }
    this.emit("agents", this.agents);
  }

  async ensureMode(): Promise<"zeyluna" | "demo"> {
    if (this.mode !== "unknown") return this.mode;
    try {
      const bootstrap = await rpc.bootstrap({});
      this.mode = "zeyluna";
      this.account = bootstrap?.me ?? null;
      const bots = Array.isArray(bootstrap?.bots) ? bootstrap.bots : await rpc.bots.list();
      this.agents = bots.map(mapBot);
      if (bootstrap?.thread?.botId && Array.isArray(bootstrap.thread.messages)) {
        const bot = this.agents.find((a) => a.id === bootstrap.thread.botId);
        this.entriesByAgent.set(
          bootstrap.thread.botId,
          bootstrap.thread.messages.map((m: AnyRecord) => mapMessage(m, bot?.name ?? "Zeyluna AI")),
        );
      }
    } catch {
      this.mode = "demo";
      // Demo mirrors the friend architecture: a sidebar of several agents,
      // each with its own persona, clearly flagged as demo data.
      this.agents = [
        this.demoAgent(),
        { ...this.demoAgent(), id: "zeyluna-ai-demo-research", name: "Research", title: "Research agent", avatarColor: "violet", avatarShape: "hex", isPinned: false, lastMessagePreview: "Local demo mode" },
        { ...this.demoAgent(), id: "zeyluna-ai-demo-code", name: "Code", title: "Coding agent", avatarColor: "cyan", avatarShape: "squircle", isPinned: false, lastMessagePreview: "Local demo mode" },
        { ...this.demoAgent(), id: "zeyluna-ai-demo-ops", name: "Operations", title: "Operations agent", avatarColor: "orange", avatarShape: "pebble", isPinned: false, lastMessagePreview: "Local demo mode" },
      ];
      this.entriesByAgent.set(DEMO_AGENT_ID, this.demoEntries());
    }
    this.activeAgentId = this.agents[0]?.id ?? null;
    const win = window as AnyRecord;
    if (win.__zeyluna) win.__zeyluna.mode = this.mode;
    return this.mode;
  }

  private async loadTranscript(agentId: string): Promise<Entry[]> {
    await this.ensureMode();
    this.activeAgentId = agentId;
    if (this.mode === "demo") return this.entriesByAgent.get(agentId) ?? [];
    const agent = this.agents.find((a) => a.id === agentId);
    const snapshot = await rpc.threads.get({ botId: agentId });
    const entries = (snapshot.messages ?? []).map((m: AnyRecord) =>
      mapMessage(m, agent?.name ?? "Zeyluna AI"),
    );
    this.entriesByAgent.set(agentId, entries);
    this.subscribe(agentId, snapshot.cursor ?? -1);
    return entries;
  }

  private subscribe(agentId: string, cursor: number) {
    if (this.subscribed.has(agentId)) return;
    this.subscribed.add(agentId);
    void (async () => {
      try {
        const stream = await rpc.threads.subscribe({ botId: agentId, cursor });
        for await (const _event of stream as AsyncIterable<unknown>) {
          const entries = await this.loadTranscript(agentId).catch(() => null);
          if (entries) this.snapshot(agentId);
        }
      } catch {
        this.subscribed.delete(agentId);
      }
    })();
  }

  async handle(method: string, args: AnyRecord = {}): Promise<unknown> {
    await this.ensureMode();
    const demo = this.mode === "demo";
    switch (method) {
      case "listAgents":
      case "searchAgents": {
        if (!demo) {
          const bots = await rpc.bots.list();
          this.agents = bots.map(mapBot);
        }
        const query = String(args.query ?? "").toLowerCase();
        return query
          ? this.agents.filter((a) => String(a.name).toLowerCase().includes(query))
          : this.agents;
      }
      case "countAgents":
        return this.agents.length;
      case "createAgent": {
        if (demo) return this.demoAgent();
        const bot = await rpc.bots.create({
          name: String(args.name ?? "New agent"),
          description: String(args.description ?? ""),
          instructions: String(args.instructions ?? ""),
        });
        const mapped = mapBot(bot);
        this.agents = [...this.agents, mapped];
        this.emit("agents", this.agents);
        return mapped;
      }
      case "duplicateAgent": {
        if (demo) return this.demoAgent();
        const bot = await rpc.bots.duplicate({ botId: String(args.id ?? args.agentId) });
        const mapped = mapBot(bot);
        this.agents = [...this.agents, mapped];
        this.emit("agents", this.agents);
        return mapped;
      }
      case "updateAgent": {
        const id = String(args.id ?? args.agentId ?? this.activeAgentId ?? "");
        if (!demo && id) {
          const patch: AnyRecord = { botId: id };
          if (typeof args.name === "string" && args.name.trim()) patch.name = args.name.trim();
          if (typeof args.description === "string") patch.description = args.description;
          if (typeof args.instructions === "string") patch.instructions = args.instructions;
          if (typeof args.isPinned === "boolean") patch.pinned = args.isPinned;
          if (Object.keys(patch).length > 1) {
            const bot = await rpc.bots.update(patch);
            const mapped = mapBot(bot);
            this.agents = this.agents.map((a) => (a.id === id ? mapped : a));
            this.emit("agents", this.agents);
            return mapped;
          }
        }
        const agent = this.agents.find((a) => a.id === id) ?? this.agents[0];
        if (agent && typeof args.name === "string" && args.name.trim())
          agent.name = args.name.trim();
        this.emit("agents", this.agents);
        return agent;
      }
      case "deleteAgents": {
        const ids: string[] = Array.isArray(args.ids)
          ? args.ids.map(String)
          : [String(args.id ?? "")].filter(Boolean);
        if (!demo)
          for (const id of ids) await rpc.bots.remove({ botId: id, deleteMemories: false });
        this.agents = this.agents.filter((a) => !ids.includes(a.id));
        this.emit("agents", this.agents);
        return { deleted: ids };
      }
      case "getAgentTranscriptTail":
      case "openAgentTail":
      case "getAgentTranscriptWindow": {
        const agentId = String(
          args.id ?? args.agentId ?? this.activeAgentId ?? this.agents[0]?.id ?? "",
        );
        const entries = agentId ? await this.loadTranscript(agentId) : [];
        return { entries, threadCounts: {} };
      }
      case "getAgentThread": {
        const agentId = String(args.id ?? args.agentId ?? this.activeAgentId ?? "");
        return { entries: agentId ? await this.loadTranscript(agentId) : [] };
      }
      case "sendPrompt":
        return this.sendPrompt(args);
      case "resolveLocalToolPermission":
      case "resolveAutoReviewApproval":
        return this.resolvePermission(args);
      case "getTrays":
      case "listAllAutomations":
      case "getAgentAutomations":
      case "getAgentWorkflows":
      case "getSubagents":
      case "getAsyncTasks":
      case "getConversationOutline":
      case "searchMedia":
        return [];
      case "getForeverBoxStatus":
      case "ensureForeverBox":
        return {
          agentId: String(args.agentId ?? this.activeAgentId ?? ""),
          state: demo ? "demo" : "local",
        };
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
        return {
          manifests: [
            {
              platform: "local",
              displayName: "Local chat",
              blurb: "Channels are connected from Zeyluna AI settings, after explicit activation.",
              credentialLabel: "No credentials required",
              availability: "coming-soon",
              connectGuide: "Open settings to connect a channel.",
            },
          ],
          connections: [],
        };
      case "getCloudAgentInfo":
        return null;
      default:
        if (/^(get|list|search)/.test(method))
          return method.startsWith("list") || method.startsWith("search") ? [] : {};
        return {};
    }
  }

  private append(agentId: string, entry: Entry) {
    const entries = [...(this.entriesByAgent.get(agentId) ?? []), entry];
    this.entriesByAgent.set(agentId, entries);
    this.emit("transcript", { type: "appended", agentId, entry });
    this.emit("agents", this.agents);
  }

  private async sendPrompt(args: AnyRecord) {
    const prompt = String(args.prompt ?? args.text ?? "").trim();
    if (!prompt) throw new Error("Enter a message.");
    const agentId = String(
      args.agentId ?? args.id ?? this.activeAgentId ?? this.agents[0]?.id ?? "",
    );
    this.append(agentId, {
      id: `user-${++this.seq}`,
      kind: "message",
      role: "user",
      author: "You",
      text: prompt,
      timestampMs: now(),
      clientNonce: args.clientNonce,
      delivery: "sent",
    });
    if (this.mode === "demo") {
      this.append(agentId, {
        id: `zeyluna-${++this.seq}`,
        kind: "message",
        role: "assistant",
        author: "Zeyluna AI",
        text: "Local demo mode: this message was not sent to any model. Connect your account and your API keys for the real conversation.",
        timestampMs: now(),
        delivery: "sent",
      });
      return { accepted: true, demo: true };
    }
    const result = await rpc.threads.send({
      botId: agentId,
      text: prompt,
      clientNonce: typeof args.clientNonce === "string" ? args.clientNonce : undefined,
    });
    // The threads.subscribe stream refreshes the transcript; immediate
    // reread as a fallback if the stream is not open yet.
    setTimeout(() => {
      void this.loadTranscript(agentId)
        .then(() => this.snapshot(agentId))
        .catch(() => {});
    }, 1200);
    return { accepted: true, runId: result?.runId, taskId: result?.taskId };
  }

  private async resolvePermission(args: AnyRecord) {
    const agentId = String(args.agentId ?? this.activeAgentId ?? this.agents[0]?.id ?? "");
    const messageId = String(args.requestId ?? args.id ?? "");
    const resolution = String(args.resolution ?? "deny");
    // The real approval actions are allow / always / deny.
    const answer =
      resolution === "allow-once" || resolution === "approved"
        ? "allow"
        : resolution === "always"
          ? "always"
          : "deny";
    if (this.mode === "demo") return {};
    const entries = this.entriesByAgent.get(agentId) ?? [];
    const entry = entries.find((e) => e.id === messageId);
    const runId = entry?.message?.ask?.runId ?? entry?.runId;
    if (!runId) throw new Error("Approval not found: reload the conversation.");
    await rpc.threads.answer({
      botId: agentId,
      runId: String(runId),
      messageId,
      answer,
    });
    await this.loadTranscript(agentId).catch(() => null);
    this.snapshot(agentId);
    return {};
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
            await this.ensureMode().catch(() => null);
            setTimeout(() => this.snapshot(), 0);
            return;
          }
          if (frame.kind === "request") {
            try {
              const value = await this.handle(
                String(frame.method),
                (frame.args ?? {}) as AnyRecord,
              );
              server.postMessage({
                kind: "reply",
                requestId: frame.requestId,
                outcome: { status: "ok", value },
              });
            } catch (error) {
              server.postMessage({
                kind: "reply",
                requestId: frame.requestId,
                outcome: {
                  status: "failed",
                  failure: {
                    code: "zeyluna/zeyluna",
                    message: error instanceof Error ? error.message : String(error),
                  },
                },
              });
            }
          }
        });
        server.start();
        consumer.onPort(channel.port1);
      },
      release: () => {
        released = true;
      },
    };
  }
}

function listenerStore<T>(initial: T) {
  const listeners = new Set<(value: T) => void>();
  let value = initial;
  return {
    get: () => value,
    set: (next: T) => {
      value = next;
      for (const l of listeners) l(value);
    },
    on: (listener: (value: T) => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function installZeylunaBridge() {
  const coordinator = new ZeylunaCoordinator();
  const theme = listenerStore<{
    preference: "system" | "light" | "dark";
    resolved: "light" | "dark";
  }>({ preference: "dark", resolved: "dark" });
  const account = {
    kind: "logged-in" as const,
    authId: "zeyluna-local",
    displayName: "Zeyluna AI",
    email: "Local account",
  };
  const persistenceData = new Map<string, unknown>();
  const clientPersistence = new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === "get") return async (key: string) => persistenceData.get(key) ?? null;
        if (prop === "set")
          return async (key: string, value: unknown) => {
            persistenceData.set(key, value);
          };
        if (prop === "delete")
          return async (key: string) => {
            persistenceData.delete(key);
          };
        if (prop === "read") return async (key: string) => persistenceData.get(key) ?? null;
        if (prop === "write")
          return async (key: string, value: unknown) => {
            persistenceData.set(key, value);
          };
        if (prop === "remove")
          return async (key: string) => {
            persistenceData.delete(key);
          };
        if (prop === "onChanged") return () => () => {};
        return async (...args: unknown[]) => {
          const key = String(prop);
          if (args.length) persistenceData.set(key, args[0]);
          return persistenceData.get(key) ?? null;
        };
      },
    },
  );

  const mcpState = { servers: [], plugins: [] };
  const bridge: AnyRecord = {
    platform: "linux",
    isDev: false,
    openExternal: async (url: string) => {
      window.open(url, "_blank", "noopener,noreferrer");
    },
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
      minimize: async () => {},
      toggleMaximize: async () => {},
      close: async () => {},
      setTitleBarOverlayTone: async () => {},
      resizeWidth: async () => 0,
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
      onAuthCompleted: () => () => {},
    },
    cursorAccount: {
      getStatus: async () => {
        await coordinator.ensureMode().catch(() => null);
        const me = coordinator.account;
        return me
          ? {
              kind: "logged-in",
              authId: String(me.userId ?? "zeyluna"),
              displayName: String(me.name ?? "Zeyluna AI"),
              email: String(me.email ?? ""),
            }
          : account;
      },
      login: async () => {
        window.location.assign("/sign-in?next=%2Fapp");
        return account;
      },
      cancelLogin: async () => account,
      logout: async () => {
        await fetch("/api/auth/sign-out", {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: "{}",
        }).catch(() => null);
        window.location.assign("/sign-in?next=%2Fapp");
        return account;
      },
      updateName: async (name: string) => ({ ...account, displayName: name }),
      getAvatar: async () => null,
      getWeeklyUsage: async () => null,
      // Real usage from the Zeyluna backend (last 30 days), mapped onto
      // the summary shape the settings panel already understands, with
      // the full breakdown attached for the Usage section. Unknown
      // provider limits are never invented: cost is shown as recorded,
      // with no fabricated limit or percentage.
      getUsageSummary: async () => {
        await coordinator.ensureMode().catch(() => null);
        if (coordinator.mode === "demo") return null;
        const breakdown = await rpc.usage.breakdown({ range: "30d" });
        const totals = breakdown?.totals ?? {};
        return {
          isEnterprise: false,
          sandUsagePercent: null,
          sandUsageResetTimestampMs: null,
          hasAvailableUsage: true,
          isSandTrial: false,
          hasEndedSandTrial: false,
          hasNonZeroIncludedLimit: false,
          canCancelSandTrial: false,
          onDemand:
            typeof totals.costUsd === "number"
              ? {
                  usedCents: Math.round(totals.costUsd * 100),
                  limitCents: null,
                  resetTimestampMs: null,
                }
              : null,
          upgradeCta: null,
          zeylunaUsage: breakdown,
        };
      },
      getPrReviewPreferences: async () => null,
      getPrivacyModeEnabled: async () => true,
      getSandAccess: async () => ({ state: "granted" }),
      getSandAccessFresh: async () => ({ state: "granted" }),
      invokeDashboardAction: async () => null,
      cancelTrial: async () => null,
      onStatusChanged: () => () => {},
    },
    experiments: {
      initialSnapshot: { featureGates: { sand_usage_page: true } },
      getSnapshot: async () => ({ featureGates: { sand_usage_page: true } }),
      applyFeatureFlagOverride: async () => {},
      refresh: async () => {},
      startRpcTraceWindow: async () => false,
      onChanged: () => () => {},
    },
    foreverBox: {
      forceRecreate: async () => ({}),
      update: async () => ({}),
      onVncUserPresence: () => () => {},
      onDevBoxPullProgress: () => () => {},
      egressTunnel: {
        initial: false,
        initialStatus: null,
        get: async () => false,
        set: async () => false,
        onChanged: () => () => {},
        getStatus: async () => null,
        onStatusChanged: () => () => {},
      },
      webauthnProxy: {
        initial: false,
        get: async () => false,
        set: async () => false,
        onChanged: () => () => {},
      },
    },
    onboarding: { getSeen: async () => true, setSeen: async () => {}, onSkip: () => () => {} },
    telemetry: {
      reportAgentLoad: () => {},
      reportBoxVisibility: () => {},
      reportSendLatency: () => {},
      reportHeapMetrics: () => {},
      reportSendAck: () => {},
    },
    timeZone: {
      get: async () => ({
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        override: null,
      }),
      setOverride: async (tz: string | null) => ({
        timeZone: tz ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
        override: tz,
      }),
    },
    autoReviewInstructions: {
      get: async () => ({ isEnabled: false, allowInstructions: [], blockInstructions: [] }),
      set: async (value: any) => ({
        isEnabled: Boolean(value?.isEnabled),
        allowInstructions: Array.isArray(value?.allowInstructions)
          ? value.allowInstructions.map(String)
          : [],
        blockInstructions: Array.isArray(value?.blockInstructions)
          ? value.blockInstructions.map(String)
          : [],
      }),
    },
    localToolPermission: {
      get: async () => "ask",
      set: async () => "ask",
      ceiling: async () => "ask",
      recordApproval: async () => {},
      clearApprovals: async () => {},
    },
    theme: {
      get initial() {
        return theme.get();
      },
      get: async () => theme.get(),
      set: async (preference: "system" | "light" | "dark") => {
        const resolved = preference === "light" ? "light" : "dark";
        theme.set({ preference, resolved });
        return theme.get();
      },
      onChanged: theme.on,
    },
    secrets: {
      list: async () => ({ entries: [] }),
      reveal: async () => null,
      upsert: async () => ({ ok: false }),
      remove: async () => ({ ok: false }),
    },
    agent: {
      clientPersistence,
      getPinnedAgents: async () => coordinator.agents.filter((a) => a.isPinned).map((a) => a.id),
      setPinnedAgents: async (ids: string[]) => ids,
      getSidebarSections: async () => [],
      setSidebarSections: async () => [],
    },
    update: {
      getStatus: async () => ({
        state: { type: "disabled", reason: "not-packaged" },
        currentVersion: "0.30.0",
        currentTrack: "stable",
        trackOverride: null,
        buildDefaultTrack: "stable",
        availableTracks: ["stable"],
        isTrackManagedByPolicy: false,
        isBelowMinimumVersion: false,
        autoUpdateWhenIdleOptIn: false,
        autoUpdateWhenIdleGateEnabled: false,
      }),
      check: async () => bridge.update.getStatus(),
      setTrack: async () => bridge.update.getStatus(),
      quitAndInstall: async () => {},
      setAutoUpdateWhenIdleOptIn: async () => bridge.update.getStatus(),
      onStatusEvent: () => () => {},
      onStatusChanged: () => () => {},
    },
  };

  const safeBridge = new Proxy(bridge, {
    get(target, prop) {
      if (prop in target) return target[prop as string];
      return async () => null;
    },
  });

  const win = window as AnyRecord;
  win.desktop = safeBridge;
  win.coordinatorPort = coordinator;
  win.__zeyluna = { coordinator, rpc, version: "0.30.0", mode: "unknown", attribution: "generic" };
  return coordinator;
}

// Safe animation state shared by the visible avatars. No direct
// access to the model: only interface sources publish a state.
export type ZeylunaAnimationState =
  | "idle"
  | "listening"
  | "thinking"
  | "searching"
  | "working"
  | "streaming"
  | "approval"
  | "finished"
  | "failed"
  | "waking"
  | "sleeping"
  | "diagnostic"
  | "waiting"
  | "downloading"
  | "installing"
  | "install-success"
  | "install-failed"
  | "blocked"
  | "powering-down";
export interface ZeylunaAnimationSnapshot {
  state: ZeylunaAnimationState;
  since: number;
  source: string;
}
const animationClaims = new Map<string, ZeylunaAnimationSnapshot>();
const animationListeners = new Set<(snapshot: ZeylunaAnimationSnapshot) => void>();
let animationSnapshot: ZeylunaAnimationSnapshot = {
  state: "idle",
  since: Date.now(),
  source: "application",
};
function publishAnimation() {
  const claims = [...animationClaims.values()];
  animationSnapshot = claims.length
    ? claims[claims.length - 1]
    : { state: "idle", since: Date.now(), source: "application" };
  for (const listener of animationListeners) listener(animationSnapshot);
}
export function setZeylunaAnimationState(state: ZeylunaAnimationState, source = "application") {
  animationClaims.set(source, { state, since: Date.now(), source });
  publishAnimation();
}
export function clearZeylunaAnimationState(source = "application") {
  if (animationClaims.delete(source)) publishAnimation();
}
export function setZeylunaAnimationTransient(
  state: "finished" | "failed" | "streaming" | "waking",
  ms = 1800,
  source = "transient",
) {
  setZeylunaAnimationState(state, source);
  setTimeout(() => clearZeylunaAnimationState(source), ms);
}
export function subscribeZeylunaAnimationSnapshot(
  listener: (snapshot: ZeylunaAnimationSnapshot) => void,
) {
  animationListeners.add(listener);
  listener(animationSnapshot);
  return () => {
    animationListeners.delete(listener);
  };
}

/* Router helpers: real backend model RPC behind the friend Router section.
   API keys / local endpoints only; OAuth and provider CLI paths are never
   called from this interface. Demo mode refuses instead of faking success. */
function assertRealSession() {
  const win = window as AnyRecord;
  if (win.__zeyluna?.mode === "demo")
    throw new Error("Local demo mode: connect your account to manage real models.");
}
export async function listModelCatalog(): Promise<AnyRecord[]> {
  assertRealSession();
  return rpc.models.list();
}
export async function listModelCredentials(): Promise<AnyRecord[]> {
  assertRealSession();
  return rpc.models.credentials();
}
export async function connectModel(input: AnyRecord): Promise<AnyRecord> {
  assertRealSession();
  return rpc.models.connect(input);
}
export async function probeLocalModels(baseUrl: string, apiKey?: string): Promise<string[]> {
  assertRealSession();
  const result = await rpc.models.probeOpenAiCompatible({ baseUrl, apiKey });
  return Array.isArray(result?.models) ? result.models : [];
}
export async function setDefaultModel(provider: string, modelId: string): Promise<void> {
  assertRealSession();
  await rpc.models.setDefault({ provider, modelId });
}
export async function disconnectModel(provider: string, credentialId: string): Promise<void> {
  assertRealSession();
  await rpc.models.disconnect({ provider, credentialId });
}
