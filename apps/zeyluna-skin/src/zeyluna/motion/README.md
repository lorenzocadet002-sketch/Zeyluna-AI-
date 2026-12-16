# Zeyluna motion layer (additive)

Added without removing or truncating any existing interface code.

- **Motion** (MIT) — `ZeylunaMotionProvider` wraps the whole interface
  (spring transitions, reduced-motion respected), `PanelSlide` for the
  visible computer panel, `Reveal` for chat messages and cards.
- **affectUI free components** (MIT, no Pro) — approval / tool-call card
  pattern adapted in Zeyluna's own design (`ApprovalCard`); the real
  approval flow and callbacks are unchanged.
- **Lottie** (`lottie-web`, MIT) — `LottieAvatarHalo`, an original pulse
  animation loaded dynamically around the avatar; the avatar asset is
  untouched.

Promo videos live outside the product core in `tools/promo-video`
(Motion Canvas, MIT).
