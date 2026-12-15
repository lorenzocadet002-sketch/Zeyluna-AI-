/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import {
  subscribeZeylunaAnimationSnapshot,
  type ZeylunaAnimationSnapshot,
  type ZeylunaAnimationState
} from "./adapter";
import { ANIMATION_ASSIGNMENTS, animationFrame } from "./animation/assignments";
import { AVATAR_REFERENCE_IMAGE } from "./avatarReference";

// Boule compagnon Zeyluna AI 0.13.1 : avatar exact haute qualité,
// source nette 1600x1600, fond extérieur transparent. Aucun
// rendu procédural, aucune retouche, aucun motif lune ni étoile.
// Source unique AVATAR_REFERENCE_IMAGE pour toutes les surfaces :
// sidebar, en-tête, Channels, réglages, corps/outils, éditeur
// d'avatar et premier lancement. Les animations déplacent le
// corps entier sans le modifier.

interface ReferenceBallProps {
  size: number;
  className?: string;
  style?: CSSProperties;
}

export function ReferenceBall({ size, className, style }: ReferenceBallProps) {
  return (
    <img
      alt=""
      aria-hidden="true"
      className={className}
      data-zeyluna-ball="reference-exacte"
      draggable={false}
      height={size}
      src={AVATAR_REFERENCE_IMAGE}
      style={{ display: "block", height: size, objectFit: "contain", userSelect: "none", width: size, ...style }}
      width={size}
    />
  );
}

interface ReferenceBallSvgImageProps {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function ReferenceBallSvgImage({ x, y, width, height }: ReferenceBallSvgImageProps) {
  return (
    <image
      data-zeyluna-ball="reference-exacte"
      height={height}
      href={AVATAR_REFERENCE_IMAGE}
      preserveAspectRatio="xMidYMid meet"
      width={width}
      x={x}
      y={y}
    />
  );
}


interface AnimatedReferenceBallProps {
  size: number;
  surface: string;
  forceState?: ZeylunaAnimationState;
  paused?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** Même bot, même asset exact, sur chaque interface visible.
 * L'état vient uniquement du store sûr application/Gateway ; le
 * modèle n'est jamais connecté directement à l'avatar. Toutes les
 * surfaces partagent le même instant de début d'état, donc la même
 * phase d'animation. Utilité par surface : installation = étape
 * réelle, volet/en-tête = présence et activité, accueil = disponi-
 * bilité, éditeur = aperçu vivant du même compagnon. */
export function AnimatedReferenceBall({
  size, surface, forceState, paused = false, className, style
}: AnimatedReferenceBallProps) {
  const outerRef = useRef<HTMLSpanElement>(null);
  const bodyRef = useRef<HTMLSpanElement>(null);
  const morphRef = useRef<HTMLSpanElement>(null);
  const [snapshot, setSnapshot] = useState<ZeylunaAnimationSnapshot>(() => ({
    state: forceState ?? "idle", since: Date.now(), source: forceState ? "surface" : "application"
  }));

  useEffect(() => {
    if (forceState) {
      setSnapshot({ state: forceState, since: Date.now(), source: "surface" });
      return;
    }
    return subscribeZeylunaAnimationSnapshot(setSnapshot);
  }, [forceState]);

  const state = forceState ?? snapshot.state;
  const assignment = ANIMATION_ASSIGNMENTS[state];

  useEffect(() => {
    const outer = outerRef.current;
    const body = bodyRef.current;
    const morph = morphRef.current;
    if (!outer || !body) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const render = (nowMs: number) => {
      const elapsed = Math.max(0, (nowMs - snapshot.since) / 1000);
      const frame = animationFrame(state, paused || reduced ? 0 : elapsed, size);
      body.style.transform = paused || reduced ? "" : frame.transform;
      body.style.opacity = String(frame.opacity);
      outer.dataset.zeylunaClip = frame.clip;
      outer.dataset.zeylunaExpression = frame.expression ?? assignment.face ?? "";
      if (morph && assignment.morph && !paused && !reduced) {
        const cycle = (elapsed % 1.8) / 1.8;
        if (assignment.morph === "radar") {
          morph.style.transform = `scale(${0.72 + cycle * 0.42})`;
          morph.style.opacity = String(0.55 * (1 - cycle));
        } else if (assignment.morph === "orbit" || assignment.morph === "thinking") {
          morph.style.transform = `rotate(${elapsed * 140}deg)`;
          morph.style.opacity = "0.8";
        } else if (assignment.morph === "progress") {
          morph.style.transform = `rotate(${elapsed * 220}deg)`;
          morph.style.opacity = "0.9";
        } else if (assignment.morph === "powering-down") {
          morph.style.transform = `scale(${1 - Math.min(1, elapsed / 1.6) * 0.25})`;
          morph.style.opacity = String(Math.max(0, 0.7 - elapsed * 0.4));
        }
      } else if (morph) {
        morph.style.opacity = assignment.morph ? "0.35" : "0";
      }
    };
    render(Date.now());
    if (paused || reduced) return;
    let raf = 0;
    const tick = (time: number) => {
      render(performance.timeOrigin + time);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [assignment.face, assignment.morph, paused, size, snapshot.since, state]);

  return (
    <span
      ref={outerRef}
      aria-hidden="true"
      className={className}
      data-zeyluna-avatar-surface={surface}
      data-zeyluna-ball="reference-exacte"
      data-zeyluna-clips={assignment.clips.join(" ")}
      data-zeyluna-morph={assignment.morph ?? ""}
      data-zeyluna-state={state}
      data-zeyluna-state-source={forceState ? "surface" : snapshot.source}
      style={{
        display: "inline-block", flex: "none", height: size, overflow: "visible",
        pointerEvents: "none", position: "relative", width: size, ...style
      }}
    >
      {assignment.morph ? (
        <span
          ref={morphRef}
          aria-hidden="true"
          data-zeyluna-morph-ring={assignment.morph}
          style={{
            border: `${Math.max(1, size * 0.035)}px solid rgba(255,255,255,.55)`,
            borderTopColor: assignment.morph === "progress" ? "#2fbf71" : "rgba(255,255,255,.9)",
            borderRadius: "50%", boxSizing: "border-box", height: size * 1.08,
            left: -size * 0.04, opacity: 0, pointerEvents: "none",
            position: "absolute", top: -size * 0.04, width: size * 1.08
          }}
        />
      ) : null}
      <span
        ref={bodyRef}
        style={{ display: "block", height: size, willChange: "transform", width: size }}
      >
        <ReferenceBall size={size} />
      </span>
    </span>
  );
}
