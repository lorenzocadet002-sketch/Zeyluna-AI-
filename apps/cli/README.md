<!-- Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. -->
# Zeyluna AI CLI

Chat with your [Zeyluna AI](https://github.com/lorenzocadet002-sketch/Zeyluna-AI-) bots and delegate tasks from a terminal or script.

## Install

Requires Node.js 24 or later.

```sh
git clone https://github.com/lorenzocadet002-sketch/Zeyluna-AI-.git && cd Zeyluna-AI- && corepack enable && pnpm install && pnpm --filter ./apps/cli build
```

## Connect to Zeyluna AI

In Zeyluna AI, open **Settings → API keys** and create a key. Run `zeyluna login`
and enter your Zeyluna AI server URL and API key when prompted.

```sh
zeyluna login
zeyluna bots
```

## Chat and delegate tasks

Use a bot's exact name or the ID shown by `zeyluna bots`. The examples use a bot
named `Research`.

```sh
zeyluna chat Research "Summarize this week's release notes"
zeyluna task create Research "Compare these three vendors and report back"
zeyluna task get TASK_ID
zeyluna task wait TASK_ID
zeyluna task send TASK_ID "Include pricing in the comparison"
```

Replace `TASK_ID` with the ID printed by `zeyluna task create`. Add `--wait` to
`task create` or `task send` to wait in the same command. Add `--json` to bot,
chat, or task commands for machine-readable output. For scripts, set
`ZEYLUNA_URL` and `ZEYLUNA_API_KEY` to override the saved login.

Run `zeyluna --help` for command options. See the
[Zeyluna AI API documentation](https://github.com/lorenzocadet002-sketch/Zeyluna-AI-)
for more on authentication, tasks, and callbacks.
