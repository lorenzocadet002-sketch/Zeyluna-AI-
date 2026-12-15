/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import avatarReferenceImage from "./avatar-reference.png";

// Avatar exact haute qualité 0.13.1 : source nette 1600x1600 de
// l'avatar Muse actuel (boule noire mate, yeux blancs verticaux),
// jamais la capture floue basse qualité utilisée en 0.12.2.
// Seul le fond blanc extérieur a été rendu transparent ; les pixels
// opaques de la boule sont inchangés, aucun contour inventé, aucun
// motif lune ni étoile. Recadrage carré x=287, y=350, 938x938.
// Source unique pour toutes les surfaces ; empreinte verrouillée
// par test (tests/test_interface.py).
export const AVATAR_REFERENCE_IMAGE: string = avatarReferenceImage;

export const AVATAR_REFERENCE = {
  sourceSha256: "8acbbe30ff3eca0407d3c1fa1c444e14c2ada34d158c38573a153116bcaf973a",
  assetSha256: "2dbae6a7fe265e801580d2559763d9de6f5f822d25dd0d95a8f3973cc4a4c853",
  sourceSize: { width: 1600, height: 1600 },
  crop: { x: 287, y: 350, width: 938, height: 938 },
} as const;
