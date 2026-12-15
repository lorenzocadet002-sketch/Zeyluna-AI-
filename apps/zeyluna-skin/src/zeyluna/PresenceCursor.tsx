/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
// Présence Zeyluna AI dans Zeyluna Computer (0.14.12) : souris
// verte assortie au fond, suivie par le bot exact animé selon
// l'état sûr application/Gateway. Jamais permanente : le code
// d'arrière-plan reste invisible, le rendu n'apparaît que pour une
// action IA visible réellement journalisée par le Gateway (clic,
// fenêtre agrandie/réduite/fermée, superposition, déplacement,
// focus), puis s'efface. Le relais humain masque immédiatement la
// présence IA. Aucun accès direct au modèle : seuls les événements
// du journal partagé sont lus.
import { useEffect, useRef, useState } from "react";
import { AnimatedReferenceBall } from "./RealisticBall";

type AppId = "browser" | "terminal" | "files" | "settings";
type AnyRecord = Record<string, any>;

const APP_LABEL: Record<AppId, string> = {
  browser: "Navigateur", terminal: "Terminal",
  files: "Fichiers", settings: "Réglages",
};

/** Actions IA visibles par l'utilisateur dans l'ordinateur partagé.
 * Tout le reste (lecture, arrière-plan isolé, bail seul) ne rend
 * aucune présence. */
export const PRESENCE_VISIBLE_ACTIONS = new Set([
  "app_open", "app_close", "app_minimize", "app_focus",
  "app_maximize", "app_restore", "app_move",
  "browser_open", "terminal_create", "terminal_input",
  "terminal_close", "files_write", "files_mkdir", "files_rename",
  "files_move", "files_copy", "files_delete", "files_upload",
  "settings_update", "lifecycle_start", "lifecycle_stop",
]);

function appFor(action: string, payload: AnyRecord): AppId | null {
  const named = String(payload.app ?? payload.appId ?? "");
  if (named === "browser" || named === "terminal"
      || named === "files" || named === "settings") return named;
  if (action.startsWith("browser_")) return "browser";
  if (action.startsWith("terminal_")) return "terminal";
  if (action.startsWith("files_")) return "files";
  if (action === "settings_update") return "settings";
  return null;
}

function labelFor(action: string, app: AppId | null): string {
  const name = app ? APP_LABEL[app] : "l’ordinateur";
  const map: Record<string, string> = {
    app_open: `Ouvre ${name}`, app_close: `Ferme ${name}`,
    app_minimize: `Réduit ${name}`, app_focus: `Premier plan : ${name}`,
    app_maximize: `Agrandit ${name}`, app_restore: `Restaure ${name}`,
    app_move: `Déplace ${name}`, browser_open: "Ouvre une page",
    terminal_create: "Ouvre le terminal",
    terminal_input: "Écrit dans le terminal",
    terminal_close: "Ferme le terminal",
    files_write: "Écrit un fichier", files_mkdir: "Crée un dossier",
    files_rename: "Renomme", files_move: "Déplace un fichier",
    files_copy: "Copie un fichier", files_delete: "Supprime",
    files_upload: "Envoie un fichier",
    settings_update: "Modifie les réglages",
    lifecycle_start: "Démarre l’ordinateur",
    lifecycle_stop: "Arrête l’ordinateur",
  };
  return map[action] ?? name;
}

interface PresenceJob {
  seq: number;
  action: string;
  app: AppId | null;
  label: string;
}

interface PresenceCursorProps {
  desktopRef: React.RefObject<HTMLDivElement | null>;
  events: AnyRecord[];
  /** Relais humain prioritaire : masque la présence IA. */
  humanControl: boolean;
  /** Ordinateur réellement visible à l'écran. */
  visible: boolean;
  reducedMotion: boolean;
}

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export function PresenceCursor({
  desktopRef, events, humanControl, visible, reducedMotion,
}: PresenceCursorProps) {
  const [job, setJob] = useState<PresenceJob | null>(null);
  const [phase, setPhase] = useState<"travel" | "click" | "fade">("travel");
  const cursorRef = useRef<HTMLDivElement>(null);
  const botRef = useRef<HTMLDivElement>(null);
  const pulseRef = useRef<HTMLSpanElement>(null);
  const queueRef = useRef<PresenceJob[]>([]);
  const lastSeqRef = useRef<number | null>(null);
  const posRef = useRef<{ x: number; y: number } | null>(null);
  const botPosRef = useRef<{ x: number; y: number } | null>(null);
  const playingRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef(0);
  const stateRef = useRef({ humanControl, visible, reducedMotion });
  stateRef.current = { humanControl, visible, reducedMotion };

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    cancelAnimationFrame(rafRef.current);
  };
  const later = (ms: number, fn: () => void) => {
    timersRef.current.push(window.setTimeout(fn, ms));
  };

  const targetPoint = (current: PresenceJob) => {
    const desktop = desktopRef.current;
    if (!desktop) return null;
    const desk = desktop.getBoundingClientRect();
    const rel = (rect: DOMRect, fx: number, fy: number) => ({
      x: clamp(rect.left - desk.left + rect.width * fx, 14, desk.width - 14),
      y: clamp(rect.top - desk.top + rect.height * fy, 14, desk.height - 14),
    });
    if (current.app) {
      const win = desktop.querySelector<HTMLElement>(
        `[data-app-window="${current.app}"]`);
      const winVisible = win && !win.classList.contains("zc-window--hidden")
        && win.getBoundingClientRect().width > 40;
      if (winVisible) {
        const rect = win.getBoundingClientRect();
        if (current.action === "app_close")
          return { x: rect.right - desk.left - 24, y: rect.top - desk.top + 20 };
        if (current.action === "app_minimize")
          return { x: rect.right - desk.left - 82, y: rect.top - desk.top + 20 };
        if (current.action === "app_maximize" || current.action === "app_restore")
          return { x: rect.right - desk.left - 53, y: rect.top - desk.top + 20 };
        if (current.action.startsWith("files_")
            || current.action === "browser_open"
            || current.action === "terminal_input")
          return rel(rect, 0.5, 0.42);
        return { x: rect.left - desk.left + Math.min(90, rect.width * 0.3),
                 y: rect.top - desk.top + 20 };
      }
      const dock = desktop.querySelector<HTMLElement>(
        `[data-dock-item="${current.app}"]`);
      if (dock) return rel(dock.getBoundingClientRect(), 0.5, 0.5);
    }
    return { x: desk.width / 2, y: desk.height / 2 };
  };

  const place = (x: number, y: number, botX: number, botY: number) => {
    if (cursorRef.current)
      cursorRef.current.style.transform = `translate(${x}px, ${y}px)`;
    if (botRef.current)
      botRef.current.style.transform = `translate(${botX}px, ${botY}px)`;
    if (pulseRef.current)
      pulseRef.current.style.transform = `translate(${x}px, ${y}px)`;
  };

  const finishAll = () => {
    setPhase("fade");
    later(420, () => {
      playingRef.current = false;
      posRef.current = null;
      botPosRef.current = null;
      setJob(null);
    });
  };

  const playNext = () => {
    const { humanControl: human, visible: shown } = stateRef.current;
    if (human || !shown) {
      queueRef.current = [];
      playingRef.current = false;
      setJob(null);
      return;
    }
    const next = queueRef.current.shift();
    if (!next) { finishAll(); return; }
    playingRef.current = true;
    setJob(next);
    setPhase("travel");
    // Laisser le rendu se monter avant de mesurer la cible réelle.
    later(30, () => {
      const desktop = desktopRef.current;
      const target = targetPoint(next);
      if (!desktop || !target) { playNext(); return; }
      const desk = desktop.getBoundingClientRect();
      const start = posRef.current
        ?? { x: desk.width / 2, y: desk.height - 70 };
      if (!botPosRef.current)
        botPosRef.current = { x: start.x - 40, y: start.y + 24 };
      const distance = Math.hypot(target.x - start.x, target.y - start.y);
      const duration = stateRef.current.reducedMotion
        ? 0 : clamp(380 + distance * 0.85, 420, 1050);
      const t0 = performance.now();
      const tick = (now: number) => {
        if (stateRef.current.humanControl || !stateRef.current.visible) {
          queueRef.current = [];
          playingRef.current = false;
          setJob(null);
          return;
        }
        const ratio = duration === 0 ? 1
          : clamp((now - t0) / duration, 0, 1);
        const eased = easeInOut(ratio);
        // Trajectoire légèrement courbée, comme un geste réel.
        const bend = Math.sin(eased * Math.PI)
          * clamp(distance * 0.08, 0, 34);
        const x = start.x + (target.x - start.x) * eased;
        const y = start.y + (target.y - start.y) * eased - bend;
        posRef.current = { x, y };
        // Le bot exact suit la souris avec un léger retard vivant,
        // décalé en bas à gauche comme dans la référence.
        const bot = botPosRef.current ?? { x: x - 40, y: y + 24 };
        bot.x += ((x - 40) - bot.x) * 0.16;
        bot.y += ((y + 24) - bot.y) * 0.16;
        botPosRef.current = bot;
        place(x, y, bot.x, bot.y);
        if (ratio < 1) {
          rafRef.current = requestAnimationFrame(tick);
          return;
        }
        setPhase("click");
        later(stateRef.current.reducedMotion ? 260 : 430, playNext);
      };
      rafRef.current = requestAnimationFrame(tick);
    });
  };

  /* Nouveaux événements IA visibles du journal Gateway partagé.
     L'historique au premier snapshot ne rejoue rien. */
  useEffect(() => {
    const seqs = events.map((e) => Number(e.seq)).filter(Number.isFinite);
    const maxSeq = seqs.length ? Math.max(...seqs) : 0;
    if (lastSeqRef.current === null) {
      lastSeqRef.current = maxSeq;
      return;
    }
    const fresh = events
      .filter((e) => Number(e.seq) > (lastSeqRef.current ?? 0))
      .sort((a, b) => Number(a.seq) - Number(b.seq));
    lastSeqRef.current = Math.max(lastSeqRef.current, maxSeq);
    if (humanControl || !visible) return;
    for (const event of fresh) {
      const action = String(event.action ?? "");
      if (String(event.actor ?? "") !== "ai") continue;
      if (!PRESENCE_VISIBLE_ACTIONS.has(action)) continue;
      const payload = (event.payload ?? {}) as AnyRecord;
      const app = appFor(action, payload);
      const duplicate = queueRef.current.some(
        (queued) => queued.action === action && queued.app === app);
      if (duplicate) continue;
      queueRef.current.push({
        seq: Number(event.seq), action, app,
        label: labelFor(action, app),
      });
    }
    if (queueRef.current.length && !playingRef.current) playNext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, humanControl, visible]);

  /* Relais humain : priorité absolue, présence IA masquée net. */
  useEffect(() => {
    if (!humanControl && visible) return;
    clearTimers();
    queueRef.current = [];
    playingRef.current = false;
    posRef.current = null;
    botPosRef.current = null;
    setJob(null);
  }, [humanControl, visible]);

  useEffect(() => clearTimers, []);

  if (!job || humanControl || !visible) return null;
  return (
    <div className={`zc-presence zc-presence--${phase}`}
      data-zeyluna-presence="souris-verte-bot"
      data-presence-action={job.action}
      data-presence-app={job.app ?? ""}
      data-presence-phase={phase}
      aria-hidden="true">
      <span ref={pulseRef} className="zc-presence__pulse" />
      <div ref={botRef} className="zc-presence__bot">
        <AnimatedReferenceBall size={36} surface="presence-ordinateur" />
      </div>
      <div ref={cursorRef} className="zc-presence__cursor">
        <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
          <path d="M5 3.5 19.5 12 12.6 13.4 15.8 20.5 12.9 21.8 9.8 14.9 5.6 18.6Z"
            fill="#22c55e" stroke="#ecfdf5" strokeWidth="1.6"
            strokeLinejoin="round" />
        </svg>
        <span className="zc-presence__label">{job.label}</span>
      </div>
    </div>
  );
}
