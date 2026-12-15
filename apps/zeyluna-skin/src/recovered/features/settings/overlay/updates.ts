import type { DesktopUpdateTrack } from "../../../contracts/desktop-bridge";
// @evidence src/app/dist/renderer/assets/index-BlqerJhg.js#L1

export type UpdateTrack = DesktopUpdateTrack;
export type UpdateTone = "default" | "error" | "ready";

export const UPDATE_TRACK_LABELS: Readonly<Record<UpdateTrack, string>> = {
  stable: "Stable",
  nightly: "Préversion",
  dogfood: "Interne"
};

/** Preserved verbatim as configuration evidence from the public 0.18 renderer. */
export const INTERNAL_RELEASE_TRACK_CONFIG_URL =
  "#zeyluna-local";

export type DisabledUpdateReason =
  | "not-packaged"
  | "lab-build"
  | "unsupported-platform"
  | "disabled-by-env";

export type LastUpdateCheck =
  | { result: "up-to-date" }
  | { result: "error"; errorMessage?: string | null };

export type UpdateState =
  | { type: "disabled"; reason: DisabledUpdateReason }
  | { type: "checking" }
  | { type: "available"; version: string }
  | { type: "downloading"; version: string; progress?: number | null }
  | { type: "staging"; version: string }
  | { type: "ready"; version: string; lastCheck?: LastUpdateCheck | null }
  | { type: "idle"; lastCheck?: LastUpdateCheck | null };

export interface UpdateStatus {
  state: UpdateState;
  currentTrack: UpdateTrack;
  currentVersion: string;
  isTrackManagedByPolicy?: boolean;
  autoUpdateWhenIdleOptIn?: boolean;
  autoUpdateWhenIdleGateEnabled?: boolean;
}

export interface UpdateStatusMessage {
  text: string;
  tone: UpdateTone;
}

export function updateTrackOption(track: UpdateTrack): { value: UpdateTrack; label: string } {
  return { value: track, label: UPDATE_TRACK_LABELS[track] };
}

export function disabledUpdateMessage(status: UpdateStatus): string {
  if (status.state.type !== "disabled") return "";
  switch (status.state.reason) {
    case "not-packaged":
      return "Mises à jour désactivées dans cette version de développement.";
    case "lab-build":
      return "Mises à jour automatiques désactivées pour cette version.";
    case "unsupported-platform":
      return "Mises à jour non disponibles sur cette plateforme.";
    case "disabled-by-env":
      return "Mises à jour désactivées par la configuration.";
  }
}

export function updateStatusMessage(status: UpdateStatus): UpdateStatusMessage {
  const state = status.state;
  switch (state.type) {
    case "disabled":
      return { text: disabledUpdateMessage(status), tone: "default" };
    case "checking":
      return { text: "Vérification des mises à jour…", tone: "default" };
    case "available":
      return { text: `Zeyluna AI ${state.version} est disponible.`, tone: "default" };
    case "downloading": {
      const progress = state.progress != null ? ` (${Math.round(state.progress * 100)}%)` : "";
      return { text: `Téléchargement de Zeyluna AI ${state.version}…${progress}`, tone: "default" };
    }
    case "staging":
      return { text: `Préparation de Zeyluna AI ${state.version}…`, tone: "default" };
    case "ready":
      return state.lastCheck?.result === "error"
        ? { text: `Échec de la vérification : ${state.lastCheck.errorMessage ?? "erreur inconnue"}. Zeyluna AI ${state.version} est prêt à être installé.`, tone: "error" }
        : { text: `Zeyluna AI ${state.version} est prêt. Redémarrez pour l’installer.`, tone: "ready" };
    case "idle":
      return state.lastCheck == null
        ? { text: "", tone: "default" }
        : state.lastCheck.result === "up-to-date"
          ? { text: "Application à jour.", tone: "default" }
          : { text: `Échec de la vérification : ${state.lastCheck.errorMessage ?? "erreur inconnue"}`, tone: "error" };
  }
}

export type EgressTunnelStatus =
  | { state: "connected"; activeStreams: number; relayedStreams: number }
  | { state: "connecting" }
  | { state: "off" };

export function egressTunnelStatusDescription(status: EgressTunnelStatus): string {
  switch (status.state) {
    case "connected":
      return status.activeStreams > 0
        ? `Connecté. Connexions actives : ${status.activeStreams}.`
        : "Connecté.";
    case "connecting":
      return "Connexion en cours…";
    case "off":
      return "Activé. En attente de connexion.";
  }
}
