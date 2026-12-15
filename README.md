<!-- Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. -->
# Zeyluna AI

**Your infrastructure. Your models. Your intelligence.**

Zeyluna AI is a local, open-source AI agent application. It runs on your machine, with no imposed website, cloud, VPS or prepaid credits. You connect your own provider API keys, or your compatible local models; credits and limits remain managed on the provider side.

## Interface

![Zeyluna AI conversation](./docs/screenshots/zeyluna/01-conversation.png)

![Zeyluna AI extensions](./docs/screenshots/zeyluna/02-extensions.png)

![Zeyluna AI settings](./docs/screenshots/zeyluna/03-settings.png)

![Zeyluna AI channels](./docs/screenshots/zeyluna/04-channels.png)

Real screenshots of the main Zeyluna AI interface (`apps/zeyluna-skin`), rendered locally in clearly labelled demo mode: example agents and messages, no real model or container. With a valid session, the same interface connects to the Rakazo 0.30.0 features via `/rpc` (agents, conversations, sending, approvals).

## Principles

- Local execution and data under your control.
- No imposed AI subscription; API keys from third-party providers, open source or paid, chosen by the user.
- Usage interface: requests, RPM/RPD limits, tokens and concurrency when they are declared or observed; no unknown limit is invented.
- Visible agent computer, logged actions and human control takes priority.
- Connectors only after explicit activation by the user.
- No imposed telemetry or centralised collection.

## Status

Version 0.30.0 published in this repository; no binary release published at this stage. Full installation, Docker/PostgreSQL, real model and native installers: **NOT TESTED** in the build environment.

## Origin and licence

Zeyluna AI is built on an optimised local architecture, assembled from open components and in-house developments. Some open components are distributed under the Apache 2.0 licence; attributions are given in `NOTICE` and `THIRD-PARTY-NOTICES.md`. Identity, user experience and product development are handled by Zeyluna.

Apache 2.0 licence: see `LICENSE`, `NOTICE` and `THIRD-PARTY-NOTICES.md`.
