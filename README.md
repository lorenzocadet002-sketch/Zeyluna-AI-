<!-- Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. -->
# Zeyluna AI

**Your infrastructure. Your models. Your intelligence.**

Zeyluna AI is a local, open-source AI agent application. It runs on your machine, with no imposed website, cloud, VPS or prepaid credits. You connect your own provider API keys, or your compatible local models; credits and limits remain managed on the provider side.

## Install

Requirements: Linux or macOS with Docker Engine 26+ and the Docker Compose plugin, plus `curl` and OpenSSL. On Windows, run the same commands in WSL2 with Docker Desktop integration enabled. A machine with 2 vCPUs and 4 GB of RAM is the documented minimum; each running agent computer can use up to 2 GB more.

```bash
mkdir -p zeyluna-ai && cd zeyluna-ai &&
curl -fsSLO https://raw.githubusercontent.com/lorenzocadet002-sketch/Zeyluna-AI-/main/infra/compose/zeyluna-install.sh &&
bash zeyluna-install.sh
```

Then open <http://127.0.0.1:5173>, create your account, and connect your own provider API key or a compatible local model. The installer downloads the Compose configuration from this repository, creates a local `.env` with random secrets, pulls the published Zeyluna AI images, and starts the stack. Back up the generated `.env`: encrypted content cannot be recovered without its `ENCRYPTION_KEY`. Behind a proxy or a forwarded port (for example GitHub Codespaces), the installer detects the forwarded HTTPS address and configures account creation for it automatically.

Full guide: [Self-hosting Zeyluna AI](./docs/self-host.md).

## Interface

![Zeyluna AI conversation](./docs/screenshots/zeyluna/01-conversation.png)

![Zeyluna AI extensions](./docs/screenshots/zeyluna/02-extensions.png)

![Zeyluna AI settings](./docs/screenshots/zeyluna/03-settings.png)

![Zeyluna AI channels](./docs/screenshots/zeyluna/04-channels.png)

Real screenshots of the main Zeyluna AI interface (`apps/zeyluna-skin`), rendered locally in clearly labelled demo mode: example agents and messages, no real model or container. With a valid session, the same interface connects to the Zeyluna 0.30.0 features via `/rpc` (agents, conversations, sending, approvals).

## Principles

- Local execution and data under your control.
- No imposed AI subscription; API keys from third-party providers, open source or paid, chosen by the user.
- Usage interface: requests, RPM/RPD limits, tokens and concurrency when they are declared or observed; no unknown limit is invented.
- Visible agent computer, logged actions and human control takes priority.
- Connectors only after explicit activation by the user.
- No imposed telemetry or centralised collection.

## Status

Version 0.31.4. The main visual interface is served in the real installation, with account creation, agents, approvals, Usage and the visible computer behind it. Published Docker images provide the supported installation path above. The exact public installation commands are exercised end to end on a clean GitHub Linux runner by the [Installation test workflow](https://github.com/lorenzocadet002-sketch/Zeyluna-AI-/actions/workflows/installation-test.yml), including a visual-interface reachability check and account creation behind a simulated proxy origin. Native desktop installers and a full installation on a representative user machine remain **NOT TESTED**; report installation problems through GitHub Issues.

## Origin and licence

Zeyluna AI is built on an optimised local architecture, assembled from open components and in-house developments. Some open components are distributed under the Apache 2.0 licence; attributions are given in `NOTICE` and `THIRD-PARTY-NOTICES.md`. Identity, user experience and product development are handled by Zeyluna.

Apache 2.0 licence: see `LICENSE`, `NOTICE` and `THIRD-PARTY-NOTICES.md`.
