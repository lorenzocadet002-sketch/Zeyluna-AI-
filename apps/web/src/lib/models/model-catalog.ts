import type { ModelCatalogEntry, ModelCredential } from "@zeyluna/contracts";
import type { ConnectedModelChoice } from "@zeyluna/core";
import { connectedModelChoices } from "@zeyluna/core";
import { localizeModelEntry } from "@zeyluna/i18n/model-provider";

export { modelOptionKey, parseModelOptionKey } from "@zeyluna/core";

/** The models the connected credentials can run, as one list for a picker. */
export function connectedModelOptions(
  credentials: ModelCredential[],
  catalog: ModelCatalogEntry[],
): ConnectedModelChoice[] {
  return connectedModelChoices(credentials, catalog.map(localizeModelEntry));
}
