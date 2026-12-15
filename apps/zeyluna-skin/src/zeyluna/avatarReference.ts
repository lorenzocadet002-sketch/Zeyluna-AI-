import avatarReferenceImage from "./avatar-reference.png";

// Exact high-quality 0.13.1 avatar: sharp 1600x1600 source from
// the current Muse avatar (matte black ball, vertical white eyes),
// never the blurry low-quality capture used in 0.12.2.
// Only the outer white background was made transparent; the opaque
// pixels of the ball are unchanged, no invented outline, no
// moon or star motif. Square crop x=287, y=350, 938x938.
// Single source for every surface; fingerprint locked
// by test (tests/test_interface.py).
export const AVATAR_REFERENCE_IMAGE: string = avatarReferenceImage;

export const AVATAR_REFERENCE = {
  sourceSha256: "8acbbe30ff3eca0407d3c1fa1c444e14c2ada34d158c38573a153116bcaf973a",
  assetSha256: "2dbae6a7fe265e801580d2559763d9de6f5f822d25dd0d95a8f3973cc4a4c853",
  sourceSize: { width: 1600, height: 1600 },
  crop: { x: 287, y: 350, width: 938, height: 938 },
} as const;
