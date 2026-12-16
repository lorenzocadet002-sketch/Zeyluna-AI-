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

// Main Zeyluna AI interface: the friend's visual design in front,
// the real Zeyluna features behind the /rpc adapter. In the real
// installation the established account pages stay in charge of
// sign-up/sign-in (Better Auth): with no session we hand over to them
// and come back here afterwards. Preview/demo builds keep demo mode.
async function hasRealSession(): Promise<boolean | null> {
  try {
    const response = await fetch("/api/auth/get-session", { credentials: "include" });
    if (!response.ok) return null;
    const session = (await response.json().catch(() => null)) as {
      user?: unknown;
    } | null;
    return session?.user != null;
  } catch {
    return null;
  }
}

async function start() {
  const realInstallation =
    (window as unknown as { __zeylunaRealInstallation?: boolean }).__zeylunaRealInstallation ===
    true;
  const session = realInstallation ? await hasRealSession() : true;
  if (session === null) {
    const root = document.getElementById("root");
    if (root)
      root.innerHTML =
        '<div style="padding:48px 24px">Zeyluna AI<small style="display:block;margin-top:8px">Can\'t reach the server. <button onclick="location.reload()">Retry now</button></small></div>';
    return;
  }
  if (realInstallation && !session) {
    let returning = false;
    try {
      returning = window.localStorage.getItem("zeyluna.signed-in-before") === "1";
    } catch {
      returning = false;
    }
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.replace(`${returning ? "/sign-in" : "/sign-up"}?next=${next}`);
    return;
  }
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
}

void start();

if (import.meta.hot) {
  import.meta.hot.accept();
}
