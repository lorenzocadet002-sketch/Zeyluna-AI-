/* Zeyluna AI contributors, 2026. Additive Lottie layer (lottie-web, MIT).
   Plays a small original pulse animation behind/around the avatar.
   The avatar asset itself is untouched; this only adds a living halo.
   lottie-web is loaded dynamically so it never blocks first paint. */
import type { CSSProperties } from "react";
import { useEffect, useRef } from "react";

/** Original minimal Lottie data: a soft breathing ring. */
const PULSE_ANIMATION = {
  v: "5.7.4",
  fr: 30,
  ip: 0,
  op: 60,
  w: 200,
  h: 200,
  nm: "zeyluna-pulse",
  ddd: 0,
  assets: [],
  layers: [
    {
      ddd: 0,
      ind: 1,
      ty: 4,
      nm: "ring",
      sr: 1,
      ks: {
        o: {
          a: 1,
          k: [
            { t: 0, s: [55] },
            { t: 30, s: [15] },
            { t: 60, s: [55] },
          ],
        },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [100, 100, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: {
          a: 1,
          k: [
            { t: 0, s: [70, 70, 100] },
            { t: 30, s: [100, 100, 100] },
            { t: 60, s: [70, 70, 100] },
          ],
        },
      },
      ao: 0,
      shapes: [
        { ty: "el", p: { a: 0, k: [0, 0] }, s: { a: 0, k: [160, 160] } },
        { ty: "st", c: { a: 0, k: [0.35, 0.85, 0.55, 1] }, o: { a: 0, k: 100 }, w: { a: 0, k: 6 } },
      ],
      ip: 0,
      op: 60,
      st: 0,
    },
  ],
};

export function LottieAvatarHalo({ size = 96, style }: { size?: number; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    let animation: { destroy: () => void } | undefined;
    void import("lottie-web").then((lottie) => {
      if (cancelled || !ref.current) return;
      animation = lottie.default.loadAnimation({
        container: ref.current,
        renderer: "svg",
        loop: true,
        autoplay: true,
        animationData: PULSE_ANIMATION,
      });
    });
    return () => {
      cancelled = true;
      animation?.destroy();
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      style={{ width: size, height: size, pointerEvents: "none", ...style }}
    />
  );
}
