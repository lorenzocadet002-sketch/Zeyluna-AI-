/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import { i18n } from "@lingui/core";
import { useLingui } from "@lingui/react/macro";
import type { AgentImportNeed, AgentImportStatus } from "@zeyluna/contracts";
import { englishImportNeed, importNeedMessage } from "@zeyluna/i18n/import-need";

/** Short labels for what an imported item needs, shared by the preview and the chat checklist. */
export function useImportStatusText() {
  const { t } = useLingui();
  const need = (item: AgentImportNeed): string => {
    const message = importNeedMessage(item);
    return i18n.locale ? i18n._(message) : englishImportNeed(message);
  };
  const status = (value: AgentImportStatus): string => {
    switch (value.kind) {
      case "ready":
        return t`Ready`;
      case "needs_setup":
        return value.needs.map(need).join(", ");
      case "needs_review":
        return t`Contains code to run`;
      case "unsupported":
        return value.reason === "not_in_catalog"
          ? t`Not in Zeyluna AI's catalog`
          : t`Not supported in Zeyluna AI`;
    }
  };
  return { need, status };
}
