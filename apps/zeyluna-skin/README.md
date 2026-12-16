<!-- Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. -->
# Zeyluna AI main interface

The companion's visual design, connected to the Zeyluna
0.30.0 features. The renderer (`src/production`, `src/recovered`) only replaces
what the user sees; agents, conversations, sending, approvals,
options and computer remain Zeyluna's, via the
`src/zeyluna/adapter.ts` adapter:

- valid session: same-origin RPC `/rpc` (cookies, Space header),
  `bootstrap`, `bots.list/create/duplicate/update/remove`,
  `threads.get/send/subscribe/answer`;
- no session and no reachable server: clearly labelled local demo mode
  (`window.__zeyluna.mode === "demo"`), example data, no fake
  success presented as real.

No overlay from the former Accessible version is mounted. The screenshots
in the root README come from this interface rendered locally in demo
mode. Real RPC connection, model, container and installers:
NOT TESTED in the build environment.

Build: `pnpm --filter @zeyluna/skin build` (output `dist/`).
