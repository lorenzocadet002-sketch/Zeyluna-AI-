/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */

import {
  acquireProductionRendererRuntime,
  mountProductionRenderer,
  requireProductionRendererMount,
} from "./production/bootstrap";
import { ProductionRenderer } from "./production/ProductionRenderer";
import { RootShellErrorBoundary } from "./recovered/features/window-chrome/root-shell-state";
import { installZeylunaBridge } from "./zeyluna/adapter";
import { ZeylunaMotionProvider } from "./zeyluna/motion/ZeylunaMotion";

// Main Zeyluna AI interface: visual design from the friend,
// Zeyluna 0.30.0 features behind the /rpc adapter.
// No overlay from the old Accessible version is mounted here.
installZeylunaBridge();

const mount = requireProductionRendererMount(document.getElementById("root"));
const runtime = acquireProductionRendererRuntime(window);
mountProductionRenderer(
  mount,
  <RootShellErrorBoundary>
    <ZeylunaMotionProvider>
      <ProductionRenderer {...runtime} />
    </ZeylunaMotionProvider>
  </RootShellErrorBoundary>,
);

if (import.meta.hot) {
  import.meta.hot.accept();
}
