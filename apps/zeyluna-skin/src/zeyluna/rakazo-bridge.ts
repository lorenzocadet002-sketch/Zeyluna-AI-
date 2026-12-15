/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
// Pont unique peau visuelle -> fonctionnalités Zeyluna AI 0.30.0.
// La peau ne remplace que le rendu. Options, connecteurs, ordinateur,
// approbations et communication passent par les mêmes ponts que apps/web :
// RPC même origine (/rpc), session cookies, en-tête Space historique.
export const RAKAZO_BRIDGE = {
  rpc: "/rpc",
  auth: "/api/auth",
  voiceTranscribe: "/api/voice/transcribe",
  voiceSpeak: "/api/voice/speak",
  artifacts: "/api/artifacts",
} as const;
export function bridgeHeaders(spaceId?: string | null): Headers {
  const h = new Headers();
  if (spaceId) h.set("x-rakazo-space-id", spaceId); // identifiant de pont, pas identité visible
  return h;
}
