/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import { app } from "electron";

/** The preload offers `pageApps` only to app windows started with this argument. */
export const PAGE_APPS_ARGUMENT = "--zeyluna-page-apps";

/** Installed page apps start from Zeyluna AI's own installed files, so only a packaged Zeyluna AI makes them. */
export function pageAppsSupported() {
  return app.isPackaged;
}
