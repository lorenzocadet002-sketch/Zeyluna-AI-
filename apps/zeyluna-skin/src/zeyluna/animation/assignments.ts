/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
// Attribution logique des animations fournies au même bot Zeyluna AI.
//
// Source des trajectoires : assignments.json, extrait exact des clips
// attribués de recipes.json (durées et pistes inchangées, vérifié par
// les tests). Le corps exact haute qualité est déplacé entier par la
// trajectoire du clip ; aucune retouche des yeux ni du contour, aucun
// rendu procédural. Les expressions fournies sont exposées en attribut
// d'état : l'asset exact n'est jamais redessiné pour les simuler.
import assignmentsData from "./assignments.json";
import type { ZeylunaAnimationState } from "../adapter";

export interface AnimationAssignment {
  clips: string[];
  compactClips?: string[];
  morph?: string;
  face?: string;
  utility: string;
}

export const ANIMATION_ASSIGNMENTS: Record<ZeylunaAnimationState, AnimationAssignment> = {
  // Installation : le petit avatar raconte l'étape réelle, du
  // diagnostic à la réussite ou à l'échec, puis s'arrête.
  diagnostic: { clips: ["Idle_B"], morph: "radar", face: "inspecting", utility: "diagnostic local en cours" },
  waiting: { clips: ["Idle_B"], morph: "orbit", utility: "attente de confirmation" },
  downloading: { clips: ["Idle_B"], morph: "progress", utility: "téléchargement et réception des composants" },
  installing: { clips: ["Working_A", "Working_B", "Working_C", "Working_D", "Working_E", "Working_F"], utility: "installation et démarrage" },
  "install-success": { clips: ["Done_B", "Done_A"], face: "happy", utility: "installation réussie" },
  "install-failed": { clips: ["Blocked_B"], face: "sad", utility: "installation échouée, reprise possible" },
  blocked: { clips: ["Blocked_A"], face: "confused", utility: "bloqué avant téléchargement" },
  "powering-down": { clips: ["Idle_B"], morph: "powering-down", utility: "arrêt de l'installation ou de l'application" },
  // Application : même bot, même état sûr synchronisé partout.
  idle: { clips: ["Idle_B", "Idle_D", "Idle_B", "Idle_A"], compactClips: ["Idle_B"], utility: "repos, animation simple et classique" },
  listening: { clips: ["Idle_D"], face: "calm", utility: "écoute" },
  thinking: { clips: ["Idle_B"], morph: "thinking", utility: "réflexion" },
  searching: { clips: ["Idle_B"], morph: "radar", utility: "recherche" },
  working: { clips: ["Working_A", "Working_B", "Working_C", "Working_D", "Working_E", "Working_F"], utility: "travail et ordinateur" },
  streaming: { clips: ["Streaming_A", "Streaming_B", "Streaming_C"], utility: "réponse en cours" },
  approval: { clips: ["Rotation_C"], utility: "approbation demandée" },
  finished: { clips: ["Done_B", "Done_A"], face: "happy", utility: "terminé" },
  failed: { clips: ["Blocked_B"], face: "sad", utility: "échec" },
  waking: { clips: ["Idle_B"], face: "surprised", utility: "réveil" },
  sleeping: { clips: ["Idle_B"], face: "sleepy", utility: "sommeil après inactivité" }
};

interface Keyframe { t: number; v: number[] | string; ease?: number[] }
interface Clip { duration: number; tracks: Record<string, Keyframe[]> }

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
    // Adoucissement symétrique : la trajectoire fournie reste la
    // référence, sans inventer de nouvelle chorégraphie.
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

/** Image d'animation à un instant donné depuis le début de l'état.
 * Toutes les surfaces partagent le même `since`, donc la même phase. */
export function animationFrame(
  state: ZeylunaAnimationState,
  elapsedSeconds: number,
  sizePx: number
): AnimationFrame {
  const assignment = ANIMATION_ASSIGNMENTS[state] ?? ANIMATION_ASSIGNMENTS.idle;
  const names = sizePx <= 28 && assignment.compactClips?.length
    ? assignment.compactClips
    : assignment.clips;
  const clips = names.map((name) => ({ name, clip: CLIPS[name] })).filter((entry) => entry.clip);
  const total = clips.reduce((sum, entry) => sum + entry.clip.duration, 0) || 1;
  let time = ((elapsedSeconds % total) + total) % total;
  let selected = clips[0];
  for (const entry of clips) {
    if (time <= entry.clip.duration) { selected = entry; break; }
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
  // Coordonnées du clip : y vers le haut, rotation z en degrés. Les
  // rotations x/y du corps sphérique deviennent un léger déplacement
  // du corps entier, sans déformer l'asset exact en perspective.
  const translateX = clamp((position[0] ?? 0) * sizePx * 0.42 + (rotation[1] ?? 0) * sizePx * 0.0015, -sizePx * 0.16, sizePx * 0.16);
  const translateY = clamp(-(position[1] ?? 0) * sizePx * 0.42 + (rotation[0] ?? 0) * sizePx * 0.0012, -sizePx * 0.18, sizePx * 0.18);
  const rotate = clamp(rotation[2] ?? 0, -28, 28);
  const expression = sampleExpression(tracks.expression, time) ?? assignment.face ?? null;
  const opacity = state === "powering-down"
    ? clamp(1 - Math.min(1, elapsedSeconds / 1.6) * 0.45, 0.55, 1)
    : state === "sleeping" ? 0.82 : 1;
  return {
    clip: selected.name,
    expression,
    opacity,
    transform: `translate(${translateX.toFixed(2)}px, ${translateY.toFixed(2)}px) rotate(${rotate.toFixed(2)}deg) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`
  };
}
