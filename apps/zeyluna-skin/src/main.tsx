/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import { ProductionRenderer } from "./production/ProductionRenderer";
import { acquireProductionRendererRuntime, mountProductionRenderer, requireProductionRendererMount } from "./production/bootstrap";
import { RootShellErrorBoundary } from "./recovered/features/window-chrome/root-shell-state";
import { installZeylunaBridge } from "./zeyluna/adapter";

// Interface principale Zeyluna AI : conception visuelle de l'ami,
// fonctionnalités Rakazo 0.30.0 derrière l'adaptateur /rpc.
// Aucun overlay de l'ancienne version Accessible n'est monté ici.
installZeylunaBridge();

const mount = requireProductionRendererMount(document.getElementById("root"));
const runtime = acquireProductionRendererRuntime(window);
mountProductionRenderer(
  mount,
  <RootShellErrorBoundary>
    <ProductionRenderer {...runtime} />
  </RootShellErrorBoundary>,
);

if (import.meta.hot) {
  import.meta.hot.accept();
}
