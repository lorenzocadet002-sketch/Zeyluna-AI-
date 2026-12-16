// Logical assignment of the supplied animations to the same Zeyluna AI bot.
//
// Trajectory source: assignments.json, exact extract of the clips
// assigned from recipes.json (durations and tracks unchanged, verified by
// the tests). The exact high-quality body is moved as a whole by the
// clip trajectory; no retouching of the eyes or outline, no
// procedural rendering. The supplied expressions are exposed as a state
// attribute: the exact asset is never redrawn to simulate them.

import type { ZeylunaAnimationState } from "../adapter";
import assignmentsData from "./assignments.json";

export interface AnimationAssignment {
  clips: string[];
  compactClips?: string[];
  morph?: string;
  face?: string;
  utility: string;
}

export const ANIMATION_ASSIGNMENTS: Record<ZeylunaAnimationState, AnimationAssignment> = {
  // Installation: the small avatar tells the real step, from
  // diagnostics to success or failure, then stops.
  diagnostic: {
    clips: ["Idle_B"],
    morph: "radar",
    face: "inspecting",
    utility: "local diagnostics in progress",
  },
  waiting: { clips: ["Idle_B"], morph: "orbit", utility: "waiting for confirmation" },
  downloading: {
    clips: ["Idle_B"],
    morph: "progress",
    utility: "downloading and receiving components",
  },
  installing: {
    clips: ["Working_A", "Working_B", "Working_C", "Working_D", "Working_E", "Working_F"],
    utility: "installation and startup",
  },
  "install-success": {
    clips: ["Done_B", "Done_A"],
    face: "happy",
    utility: "installation successful",
  },
  "install-failed": {
    clips: ["Blocked_B"],
    face: "sad",
    utility: "installation failed, retry possible",
  },
  blocked: { clips: ["Blocked_A"], face: "confused", utility: "blocked before download" },
  "powering-down": {
    clips: ["Idle_B"],
    morph: "powering-down",
    utility: "stopping the installation or the application",
  },
  // Application: same bot, same safe state synchronized everywhere.
  idle: {
    clips: ["Idle_B", "Idle_D", "Idle_B", "Idle_A"],
    compactClips: ["Idle_B"],
    utility: "idle, simple classic animation",
  },
  listening: { clips: ["Idle_D"], face: "calm", utility: "listening" },
  thinking: { clips: ["Idle_B"], morph: "thinking", utility: "thinking" },
  searching: { clips: ["Idle_B"], morph: "radar", utility: "searching" },
  working: {
    clips: ["Working_A", "Working_B", "Working_C", "Working_D", "Working_E", "Working_F"],
    utility: "working and computer",
  },
  streaming: {
    clips: ["Streaming_A", "Streaming_B", "Streaming_C"],
    utility: "response in progress",
  },
  approval: { clips: ["Rotation_C"], utility: "approval requested" },
  finished: { clips: ["Done_B", "Done_A"], face: "happy", utility: "finished" },
  failed: { clips: ["Blocked_B"], face: "sad", utility: "failed" },
  waking: { clips: ["Idle_B"], face: "surprised", utility: "waking" },
  sleeping: { clips: ["Idle_B"], face: "sleepy", utility: "sleep after inactivity" },
};

interface Keyframe {
  t: number;
  v: number[] | string;
  ease?: number[];
}
interface Clip {
  duration: number;
  tracks: Record<string, Keyframe[]>;
}

const CLIPS = (assignmentsData as { clips: Record<string, Clip> }).clips;

function sampleTrack(track: Keyframe[] | undefined, time: number): number[] | null {
  if (!track?.length) return null;
  const numeric = track.filter((frame) => Array.isArray(frame.v)) as { t: number; v: number[] }[];
  if (!numeric.length) return null;
  if (time <= numeric[0].t) return numeric[0].v;
  for (let index = 1; index < numeric.length; index += 1) {
    const previous = numeric[index - 1];
    const next = numeric[index];
    if (time > next.t) continue;
    const span = Math.max(0.0001, next.t - previous.t);
    const ratio = Math.min(1, Math.max(0, (time - previous.t) / span));
    // Symmetric easing: the supplied trajectory remains the
    // reference, without inventing new choreography.
    const eased = ratio * ratio * (3 - 2 * ratio);
    return previous.v.map((value, axis) => value + ((next.v[axis] ?? value) - value) * eased);
  }
  return numeric[numeric.length - 1].v;
}

function sampleExpression(track: Keyframe[] | undefined, time: number): string | null {
  if (!track?.length) return null;
  let current: string | null = null;
  for (const frame of track) {
    if (typeof frame.v === "string" && time >= frame.t) current = frame.v;
  }
  return current;
}

const clamp = (value: number, minimum: number, maximum: number) =>
  Math.min(maximum, Math.max(minimum, value));

export interface AnimationFrame {
  clip: string;
  expression: string | null;
  transform: string;
  opacity: number;
}

/** Animation frame at a given instant since the state began.
 * All surfaces share the same `since`, hence the same phase. */
export function animationFrame(
  state: ZeylunaAnimationState,
  elapsedSeconds: number,
  sizePx: number,
): AnimationFrame {
  const assignment = ANIMATION_ASSIGNMENTS[state] ?? ANIMATION_ASSIGNMENTS.idle;
  const names =
    sizePx <= 28 && assignment.compactClips?.length ? assignment.compactClips : assignment.clips;
  const clips = names.map((name) => ({ name, clip: CLIPS[name] })).filter((entry) => entry.clip);
  const total = clips.reduce((sum, entry) => sum + entry.clip.duration, 0) || 1;
  let time = ((elapsedSeconds % total) + total) % total;
  let selected = clips[0];
  for (const entry of clips) {
    if (time <= entry.clip.duration) {
      selected = entry;
      break;
    }
    time -= entry.clip.duration;
  }
  const tracks = selected.clip.tracks;
  const position = sampleTrack(tracks.position, time) ?? [0, 0];
  const rotation = sampleTrack(tracks.rotation, time) ?? [0, 0, 0];
  const scaleTrack = sampleTrack(tracks.scale, time);
  const squash = sampleTrack(tracks.squash, time) ?? [1, 1];
  const baseScale = scaleTrack ? clamp(scaleTrack[0] / 0.6, 0.82, 1.08) : 1;
  const scaleX = baseScale * clamp(squash[0] ?? 1, 0.88, 1.12);
  const scaleY = baseScale * clamp(squash[1] ?? 1, 0.88, 1.12);
  // Clip coordinates: y up, z rotation in degrees. The
  // x/y rotations of the spherical body become a slight movement
  // of the whole body, without distorting the exact asset in perspective.
  const translateX = clamp(
    (position[0] ?? 0) * sizePx * 0.42 + (rotation[1] ?? 0) * sizePx * 0.0015,
    -sizePx * 0.16,
    sizePx * 0.16,
  );
  const translateY = clamp(
    -(position[1] ?? 0) * sizePx * 0.42 + (rotation[0] ?? 0) * sizePx * 0.0012,
    -sizePx * 0.18,
    sizePx * 0.18,
  );
  const rotate = clamp(rotation[2] ?? 0, -28, 28);
  const expression = sampleExpression(tracks.expression, time) ?? assignment.face ?? null;
  const opacity =
    state === "powering-down"
      ? clamp(1 - Math.min(1, elapsedSeconds / 1.6) * 0.45, 0.55, 1)
      : state === "sleeping"
        ? 0.82
        : 1;
  return {
    clip: selected.name,
    expression,
    opacity,
    transform: `translate(${translateX.toFixed(2)}px, ${translateY.toFixed(2)}px) rotate(${rotate.toFixed(2)}deg) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`,
  };
}
