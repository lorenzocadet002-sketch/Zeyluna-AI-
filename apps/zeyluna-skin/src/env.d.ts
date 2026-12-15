/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import type { Root } from "react-dom/client";
import type { CoordinatorPortBridge, DesktopBridge } from "./recovered/contracts/desktop-bridge";

declare global {
  interface Window {
    __grokDevRoot?: Root;
    desktop?: DesktopBridge;
    coordinatorPort?: CoordinatorPortBridge;
  }
}

declare module "*.png" {
  const src: string;
  export default src;
}

export {};
