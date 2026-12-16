/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
// Single bridge from the visual skin -> Zeyluna AI 0.30.0 features.
// The skin only replaces the rendering. Options, connectors, computer,
// approvals and communication go through the same bridges as apps/web:
// same-origin RPC (/rpc), session cookies, legacy Space header.
export const ZEYLUNA_BRIDGE = {
  rpc: "/rpc",
  auth: "/api/auth",
  voiceTranscribe: "/api/voice/transcribe",
  voiceSpeak: "/api/voice/speak",
  artifacts: "/api/artifacts",
} as const;
export function bridgeHeaders(spaceId?: string | null): Headers {
  const h = new Headers();
  if (spaceId) h.set("x-zeyluna-space-id", spaceId); // bridge identifier, not a visible identity
  return h;
}
