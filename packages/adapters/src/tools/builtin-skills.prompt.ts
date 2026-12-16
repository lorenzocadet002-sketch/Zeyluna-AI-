/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import { buildSkillMd } from "@zeyluna/core";

const ZEYLUNA_DOCS: ReadonlyArray<readonly [topics: string, url: string]> = [
  ["Getting started, first bot, what Zeyluna AI does", "https://zeyluna.com/docs.md"],
  [
    "Creating bots, chatting, bot settings, sidebar, search",
    "https://zeyluna.com/docs/bots-and-chats.md",
  ],
  [
    "Importing an OpenClaw, Hermes, Grok Bot or ChatGPT agent",
    "https://zeyluna.com/docs/import-an-agent.md",
  ],
  [
    "Connecting apps and integrations (Gmail, GitHub, MCP tools)",
    "https://zeyluna.com/docs/integrations.md",
  ],
  ["Slack, Telegram, WhatsApp and other chat apps", "https://zeyluna.com/docs/messaging-apps.md"],
  ["Routines, schedules and triggers", "https://zeyluna.com/docs/routines.md"],
  ["The bot's computer, files, using your own computer", "https://zeyluna.com/docs/computer.md"],
  ["Memory", "https://zeyluna.com/docs/memory.md"],
  ["Skills", "https://zeyluna.com/docs/skills.md"],
  ["Approvals, Allow and Block lists", "https://zeyluna.com/docs/approvals.md"],
  ["Group chats, bots working together, subagents", "https://zeyluna.com/docs/groups.md"],
  ["Voice, calls, spoken replies", "https://zeyluna.com/docs/voice-and-calls.md"],
  ["Models, providers, API keys, fallbacks, usage", "https://zeyluna.com/docs/models.md"],
  ["Spaces", "https://zeyluna.com/docs/spaces.md"],
  ["Saved credentials and website logins", "https://zeyluna.com/docs/bot-secrets.md"],
  [
    "Account, preferences, data export, credits, plans, billing",
    "https://zeyluna.com/docs/account.md",
  ],
  ["Desktop app", "https://zeyluna.com/docs/desktop-app.md"],
  ["Mobile app", "https://zeyluna.com/docs/mobile-app.md"],
  ["Bots that create and manage bots", "https://zeyluna.com/docs/fleet-management.md"],
  ["Building a plugin", "https://zeyluna.com/docs/build-a-plugin.md"],
  ["Self-hosting", "https://zeyluna.com/docs/self-host.md"],
  ["Self-hosted server configuration", "https://zeyluna.com/docs/self-host-configuration.md"],
  ["Release notes, what changed in each version", "https://zeyluna.com/changelog.md"],
];

/** Fixed URLs, so fetching one can't carry anything out of a run. */
export const ZEYLUNA_DOCS_URLS = ZEYLUNA_DOCS.map(([, url]) => url);

/**
 * Built-in Agent Skills (SKILL.md recipes) available to every user.
 * Only generic how-tos; no account-specific content.
 * Descriptions show in the / picker (truncated at 72) and inject every turn in the skills catalog.
 */
const SKILLS: Array<{ name: string; description: string; body: string }> = [
  {
    name: "Grill Me",
    description: "Interview me relentlessly about a plan or design until we align.",
    body: `Interview the user relentlessly about every aspect of their plan or design until you reach a shared understanding. Walk down each branch of the decision tree, resolving dependencies between decisions one by one. For each question, provide your recommended answer.

Ask one question at a time.

If a question can be answered by exploring the codebase or available context, explore it instead of asking.`,
  },
  {
    name: "Zeyluna AI",
    description: "What Zeyluna AI is and how to use it: chat apps, computers, billing, hosting",
    body: `Answer questions about Zeyluna AI itself from its docs. Fetch the matching page with web_fetch before answering, then answer briefly in your own words and link the page. If fetching fails or is unavailable, answer only what this index says and link the page. Never invent menus, buttons, or steps the page doesn't show. Account-specific facts (credit balance, plan, usage) aren't in the docs: point to the screen that shows them.

${ZEYLUNA_DOCS.map(([topics, url]) => `- ${topics}: ${url}`).join("\n")}

In the release notes, entries under Unreleased are not in a release yet, and a self-hosted server may run an older release than the newest one listed.

Zeyluna AI is open source; its code is at github.com/lorenzocadet002-sketch/Zeyluna-AI-.`,
  },
];

export const BUILTIN_AGENT_SKILLS: Array<{
  name: string;
  description: string;
  content: string;
}> = SKILLS.map(({ name, description, body }) => ({
  name,
  description,
  content: buildSkillMd({ name, description, body }),
}));
