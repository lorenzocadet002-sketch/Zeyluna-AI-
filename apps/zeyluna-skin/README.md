<!-- Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. -->
# Interface principale Zeyluna AI

Conception visuelle de l'ami, branchée sur les fonctionnalités Rakazo
0.30.0. Le renderer (`src/production`, `src/recovered`) ne remplace que
ce que l'utilisateur voit ; agents, conversations, envois, approbations,
options et ordinateur restent ceux de Rakazo, via l'adaptateur
`src/zeyluna/adapter.ts` :

- session valide : RPC même origine `/rpc` (cookies, en-tête Space),
  `bootstrap`, `bots.list/create/duplicate/update/remove`,
  `threads.get/send/subscribe/answer` ;
- sans session ni serveur joignable : mode démo local clairement signalé
  (`window.__zeyluna.mode === "demo"`), données d'exemple, aucun faux
  succès présenté comme réel.

Aucun overlay de l'ancienne version Accessible n'est monté. Les captures
du README racine viennent de cette interface rendue localement en mode
démo. Branchement RPC réel, modèle, conteneur et installeurs :
NON TESTÉS dans l'environnement de construction.

Build : `pnpm --filter @zeyluna/skin build` (sortie `dist/`).
