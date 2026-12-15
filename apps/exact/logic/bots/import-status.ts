/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import type { AgentImportNeed, AgentImportStatus } from "@rakazo/contracts";
import { englishImportNeed, importNeedMessage } from "@rakazo/i18n/import-need";

export function need(item: AgentImportNeed): string {
  return englishImportNeed(importNeedMessage(item));
}

export function importStatusText(status: AgentImportStatus): string {
  switch (status.kind) {
    case "ready":
      return "Ready";
    case "needs_setup":
      return status.needs.map(need).join(", ");
    case "needs_review":
      return "Contains code to run";
    case "unsupported":
      return status.reason === "not_in_catalog"
        ? "Not in Zeyluna AI's catalog"
        : "Not supported in Zeyluna AI";
  }
}
