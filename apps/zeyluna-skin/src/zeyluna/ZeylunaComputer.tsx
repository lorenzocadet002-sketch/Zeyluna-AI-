/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
// Zeyluna Computer 0.14.12 — disposition imposée : volet latéral
// gauche étroit, chat au centre jusqu'à la limite, ordinateur à
// droite environ 45 % en fond noir : rectangle ordinateur
// légèrement plus petit, en haut en hauteur, distance agréable du milieu, contour
// noir tout autour ; « Prendre le relais » caché au repos,
// visible seulement quand Zeyluna utilise réellement la machine
// (activité gateway/journal) ; plein
// écran bordé par
// l'application, bouton « Rendre la main », retour à la colonne. Langage visuel original : fond vert ondulé (formes
// verticales douces translucides), Dock vert très translucide, barre
// supérieure presque transparente, fenêtres blanches givrées
// semi-translucides. Ressources CSS/SVG inline uniquement, aucun
// asset externe, aucun contenu personnel repris d'une référence.
// Quatre applications réelles seulement : Navigateur, Terminal,
// Fichiers, Réglages. Toutes les données viennent du backend local
// (GET/POST /computer) ; sans backend, le bureau s'affiche et dit
// honnêtement qu'il est indisponible, sans faux succès.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { clearZeylunaAnimationState, setZeylunaAnimationState, zeylunaApi } from "./adapter";
import { PresenceCursor } from "./PresenceCursor";
import "./ZeylunaComputer.css";

type AppId = "browser" | "terminal" | "files" | "settings";
type AnyRecord = Record<string, any>;

const APPS: { id: AppId; label: string }[] = [
  { id: "browser", label: "Navigateur" },
  { id: "terminal", label: "Terminal" },
  { id: "files", label: "Fichiers" },
  { id: "settings", label: "Réglages" },
];
const APP_LABEL: Record<AppId, string> = {
  browser: "Navigateur", terminal: "Terminal", files: "Fichiers", settings: "Réglages",
};

/* ---------- Normalisation défensive du contrat backend ---------- */
const rec = (v: unknown): AnyRecord => (v && typeof v === "object" && !Array.isArray(v) ? (v as AnyRecord) : {});
const str = (v: unknown): string => (typeof v === "string" ? v : v == null ? "" : String(v));
const num = (v: unknown, fallback: number): number => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
};
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface Settings {
  background: string;
  dockTransparency: number; // opacité du Dock, 8..80 (%)
  menuTransparency: number; // opacité de la barre, 0..80 (%)
  blur: number; // 0..32 px
  magnification: boolean;
  reduceMotion: boolean;
  networkMode: string;
  requireConfirmations: boolean;
  allowBackground: boolean;
  allowHumanControl: boolean;
}
const DEFAULT_SETTINGS: Settings = {
  background: "green-waves",
  dockTransparency: 32,
  menuTransparency: 20,
  blur: 22,
  magnification: true,
  reduceMotion: false,
  networkMode: "internet-sans-reseau-local",
  requireConfirmations: true,
  allowBackground: true,
  allowHumanControl: true,
};
function normalizeSettings(raw: unknown): Settings {
  const s = rec(raw);
  const pick = (...keys: string[]) => keys.map((k) => s[k]).find((v) => v !== undefined);
  const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
  const bgRaw = str(pick("wallpaper", "background")).toLowerCase();
  const netRaw = str(pick("networkMode")).toLowerCase();
  return {
    background: bgRaw.includes("deep") || bgRaw.includes("profond") ? "green-deep"
      : bgRaw.includes("light") || bgRaw.includes("clair") ? "green-light" : "green-waves",
    dockTransparency: clamp(num(pick("dockTransparency", "dockOpacity"), DEFAULT_SETTINGS.dockTransparency), 8, 80),
    menuTransparency: clamp(num(pick("menuTransparency", "menuOpacity"), DEFAULT_SETTINGS.menuTransparency), 0, 80),
    blur: clamp(num(pick("blur", "blurRadius"), DEFAULT_SETTINGS.blur), 0, 32),
    magnification: bool(pick("dockMagnification", "magnification"), DEFAULT_SETTINGS.magnification),
    reduceMotion: bool(pick("reduceMotion", "reducedMotion"), DEFAULT_SETTINGS.reduceMotion),
    networkMode: ["ouvert-explicite", "on", "open", "ouvert"].includes(netRaw)
      ? "ouvert-explicite" : "internet-sans-reseau-local",
    requireConfirmations: bool(pick("requireConfirmations", "confirmations"), DEFAULT_SETTINGS.requireConfirmations),
    allowBackground: bool(pick("allowBackground", "backgroundTasks"), DEFAULT_SETTINGS.allowBackground),
    allowHumanControl: bool(pick("allowHumanControl", "humanControl"), DEFAULT_SETTINGS.allowHumanControl),
  };
}
function settingsPayload(s: Settings): AnyRecord {
  // Clés canoniques du snapshot uniquement (transparences en %).
  return {
    wallpaper: s.background,
    dockTransparency: s.dockTransparency,
    menuTransparency: s.menuTransparency,
    blur: s.blur,
    reduceMotion: s.reduceMotion,
    dockMagnification: s.magnification,
    networkMode: s.networkMode,
    requireConfirmations: s.requireConfirmations,
    allowBackground: s.allowBackground,
    allowHumanControl: s.allowHumanControl,
  };
}

interface Snapshot {
  raw: AnyRecord;
  version: string;
  lifecycle: AnyRecord;
  lease: AnyRecord;
  activity: AnyRecord;
  settings: Settings;
  apps: Record<AppId, AnyRecord>;
  events: AnyRecord[];
  journalSeq: number | null;
  background: AnyRecord;
  limits: AnyRecord;
}
function normalizeSnapshot(data: unknown): Snapshot | null {
  const root = rec(data);
  const snap = rec(root.snapshot ?? (rec(root.result).lifecycle ? root.result : root));
  if (!Object.keys(snap).length) return null;
  const appsRaw = rec(snap.apps);
  return {
    raw: snap,
    version: str(snap.version),
    lifecycle: rec(snap.lifecycle),
    lease: rec(snap.lease),
    activity: rec(snap.activity),
    settings: normalizeSettings(snap.settings),
    apps: {
      browser: rec(appsRaw.browser), terminal: rec(appsRaw.terminal),
      files: rec(appsRaw.files), settings: rec(appsRaw.settings),
    },
    events: Array.isArray(snap.events) ? snap.events.map(rec) : [],
    journalSeq: snap.journalSeq == null ? null : num(snap.journalSeq, 0),
    background: rec(snap.background),
    limits: rec(snap.limits),
  };
}

type ActionResult = { ok: boolean; result: AnyRecord; error: string };
interface Ctx {
  snapshot: Snapshot | null;
  online: boolean;
  loading: boolean;
  leaseOwner: "human" | "ai" | "free" | "unknown";
  aiActive: boolean;
  action: (action: string, params?: AnyRecord) => Promise<ActionResult>;
  refresh: () => Promise<void>;
  openApp: (id: AppId) => void;
}

function leaseOwnerOf(snap: Snapshot | null): Ctx["leaseOwner"] {
  if (!snap) return "unknown";
  const owner = str(snap.lease.owner).toLowerCase();
  if (!owner || owner === "none" || owner === "free" || owner === "null") return "free";
  if (["human", "user", "vous", "manual"].includes(owner)) return "human";
  return "ai";
}
function networkLabel(mode: string): string {
  return mode === "ouvert-explicite" ? "ouvert explicite"
    : mode === "internet-sans-reseau-local" ? "internet, sans réseau local"
    : mode || "inconnu";
}
function stateLabel(state: string): string {
  const map: Record<string, string> = {
    running: "En marche", ready: "Prêt", started: "Démarré", active: "Actif",
    stopped: "Arrêté", starting: "Démarrage…", stopping: "Arrêt…",
    unavailable: "Indisponible", error: "Erreur", idle: "En attente",
    "not-started": "Non démarré", offline: "Hors ligne",
  };
  return map[state.toLowerCase()] ?? state;
}
function lifecycleReason(snap: Snapshot | null, online: boolean): string {
  if (!online) return "Service local indisponible : le backend Zeyluna AI ne répond pas sur cette machine.";
  const lc = snap?.lifecycle ?? {};
  return str(lc.reason) || (str(lc.state) ? `État de l’ordinateur : ${stateLabel(str(lc.state))}.` : "Ordinateur non démarré.");
}
function isLoopbackUrl(value: string): boolean {
  try {
    const url = new URL(value, location.href);
    if (url.origin === location.origin) return true;
    return (url.protocol === "http:" || url.protocol === "https:") &&
      ["127.0.0.1", "localhost", "::1", "[::1]"].includes(url.hostname);
  } catch { return false; }
}
function formatClock(date: Date): string {
  const day = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short" }).format(date);
  const time = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(date);
  return `${day} · ${time}`;
}
function limitLabel(key: string): string {
  const map: Record<string, string> = {
    leaseTtlSeconds: "Durée du relais", maxFileBytes: "Taille max. d’un fichier",
    maxUploadBytes: "Taille max. d’un envoi", maxDownloadBytes: "Taille max. d’un téléchargement",
    maxBackground: "Tâches d’arrière-plan max.", eventsReturned: "Événements du journal affichés",
    terminalBackend: "Terminal", backgroundPrefix: "Dossier d’arrière-plan isolé",
  };
  return map[key] ?? `Limite · ${key}`;
}
function limitValue(key: string, value: unknown): string {
  if (key === "leaseTtlSeconds") return `${num(value, 0)} s`;
  if (key.endsWith("Bytes")) return formatSize(num(value, 0));
  if (key === "terminalBackend") {
    return value === "container" ? "dans l’ordinateur"
      : value === "substitute-pty" ? "substitution (test)" : str(value);
  }
  return str(value);
}
function eventLabel(action: string): string {
  const map: Record<string, string> = {
    lease_acquire: "Relais pris", lease_release: "Contrôle rendu",
    lease_expired: "Relais expiré", settings_update: "Réglages modifiés",
    app_open: "Application ouverte", app_close: "Application fermée",
    app_minimize: "Application minimisée", app_focus: "Application au premier plan",
    app_maximize: "Fenêtre agrandie", app_restore: "Fenêtre restaurée",
    app_move: "Fenêtre déplacée",
    lifecycle_start: "Ordinateur démarré", lifecycle_stop: "Ordinateur arrêté",
    browser_open: "Page ouverte", terminal_create: "Session terminal créée",
    terminal_input: "Saisie terminal", terminal_close: "Session terminal fermée",
    files_write: "Fichier écrit", files_mkdir: "Dossier créé",
    files_rename: "Renommage", files_move: "Déplacement", files_copy: "Copie",
    files_delete: "Suppression", files_upload: "Fichier envoyé",
    background_register: "Tâche d’arrière-plan enregistrée",
    background_complete: "Tâche d’arrière-plan terminée",
  };
  return map[action] ?? action;
}
function formatEventTime(v: unknown): string {
  const raw = typeof v === "number" ? v : Date.parse(str(v));
  if (!Number.isFinite(raw) || !raw) return "";
  return new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date(raw));
}

/* ---------- Icônes SVG originales, homogènes vert/blanc ---------- */
function AppIcon({ id }: { id: AppId }) {
  const common = {
    fill: "none", stroke: "currentColor", strokeWidth: 1.9,
    strokeLinecap: "round" as const, strokeLinejoin: "round" as const,
    viewBox: "0 0 24 24", "aria-hidden": true,
  };
  if (id === "browser") return (
    <svg {...common}><circle cx="12" cy="12" r="8.6" /><path d="M3.4 12h17.2M12 3.4c2.5 2.4 3.7 5.3 3.7 8.6S14.5 18.2 12 20.6c-2.5-2.4-3.7-5.3-3.7-8.6S9.5 5.8 12 3.4Z" /></svg>
  );
  if (id === "terminal") return (
    <svg {...common}><rect x="3.2" y="4.6" width="17.6" height="14.8" rx="3" /><path d="m7 9.2 3.4 2.8L7 14.8M12.6 15.4h4.6" /></svg>
  );
  if (id === "files") return (
    <svg {...common}><path d="M3.4 7.2A1.8 1.8 0 0 1 5.2 5.4h4l2 2.4h7.6a1.8 1.8 0 0 1 1.8 1.8v7a1.8 1.8 0 0 1-1.8 1.8H5.2a1.8 1.8 0 0 1-1.8-1.8Z" /><path d="M3.4 10.2h17.2" /></svg>
  );
  return (
    <svg {...common}><path d="M5 7.5h8M17.5 7.5H19M5 12h2.5M12 12h7M5 16.5h10.5M20 16.5h-1" /><circle cx="15.2" cy="7.5" r="2.1" /><circle cx="9.7" cy="12" r="2.1" /><circle cx="17.8" cy="16.5" r="2.1" /></svg>
  );
}
const Glyph = {
  minimize: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M5 12h14" /></svg>,
  maximize: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><rect x="5.5" y="5.5" width="13" height="13" rx="2.5" /></svg>,
  restore: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><rect x="8" y="8" width="11" height="11" rx="2.5" /><path d="M16 8V6.5A1.5 1.5 0 0 0 14.5 5h-8A1.5 1.5 0 0 0 5 6.5v8A1.5 1.5 0 0 0 6.5 16H8" /></svg>,
  close: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="m6 6 12 12M18 6 6 18" /></svg>,
  collapse: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m9 5 7 7-7 7" /></svg>,
  expand: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" /></svg>,
  shrink: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5" /></svg>,
  monitor: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden><rect x="3" y="4.5" width="18" height="12.5" rx="2.5" /><path d="M9.5 20.5h5M12 17v3.5" /></svg>,
};

/* Formes verticales ondulées originales, translucides, floutées en
   une seule couche : le fond vert fait l'identité, rien d'autre. */
function Waves() {
  const bands: { d: string; fill: string }[] = [
    { d: "M-60,-40 C60,180 -20,420 70,660 C140,850 60,980 90,1060 L-60,1060 Z", fill: "rgba(255,255,255,0.34)" },
    { d: "M120,-40 C220,200 110,430 210,670 C290,860 200,980 240,1060 L60,1060 C30,820 130,640 60,420 C0,230 60,90 40,-40 Z", fill: "rgba(10,92,52,0.22)" },
    { d: "M330,-40 C430,190 320,440 420,680 C500,870 410,980 450,1060 L250,1060 C220,820 320,630 250,410 C190,220 250,80 230,-40 Z", fill: "rgba(205,248,218,0.4)" },
    { d: "M540,-40 C640,200 530,430 630,670 C710,860 620,980 660,1060 L460,1060 C430,820 530,640 460,420 C400,230 460,90 440,-40 Z", fill: "rgba(8,78,44,0.24)" },
    { d: "M750,-40 C850,190 740,440 840,680 C920,870 830,980 870,1060 L670,1060 C640,820 740,630 670,410 C610,220 670,80 650,-40 Z", fill: "rgba(255,255,255,0.3)" },
    { d: "M1060,-40 L1060,1060 L880,1060 C850,820 950,640 880,420 C820,230 880,90 860,-40 Z", fill: "rgba(12,102,58,0.26)" },
  ];
  return (
    <svg className="zc-waves" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden>
      {bands.map((b, i) => <path key={i} d={b.d} fill={b.fill} />)}
    </svg>
  );
}

/* ---------- Navigateur : écran réel ou indisponibilité honnête ---------- */
function BrowserApp({ ctx }: { ctx: Ctx }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const lc = ctx.snapshot?.lifecycle ?? {};
  const screenUrl = str(lc.screenUrl);
  const screenOk = Boolean(screenUrl) && isLoopbackUrl(screenUrl);
  const running = Boolean(screenUrl) || ["running", "ready", "started", "active"].includes(str(lc.state).toLowerCase());

  const open = async () => {
    const raw = url.trim();
    if (!raw) { setError("Saisissez une adresse à ouvrir."); return; }
    const target = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
    let parsed: URL;
    try { parsed = new URL(target); } catch { setError("Adresse invalide."); return; }
    if (!["http:", "https:"].includes(parsed.protocol)) {
      setError("Seules les adresses http et https peuvent être ouvertes dans l’ordinateur.");
      return;
    }
    setBusy(true); setError(""); setNotice("");
    const res = await ctx.action("browser_open", { url: parsed.href });
    setBusy(false);
    if (res.ok) setNotice(str(res.result.message) || "Demande d’ouverture confirmée par l’ordinateur.");
    else setError(res.error);
  };
  const start = async () => {
    setBusy(true); setError(""); setNotice("");
    const res = await ctx.action("lifecycle_start");
    setBusy(false);
    if (res.ok) setNotice(str(res.result.message) || "Démarrage de l’ordinateur confirmé par le service local.");
    else setError(res.error);
  };

  return (
    <div className="zc-app">
      <form className="zc-toolbar" onSubmit={(e) => { e.preventDefault(); void open(); }}>
        <input className="zc-input" type="text" inputMode="url" autoComplete="off" spellCheck={false}
          placeholder="Adresse à ouvrir dans l’ordinateur" aria-label="Adresse à ouvrir"
          value={url} onChange={(e) => setUrl(e.target.value)} />
        <button className="zc-btn zc-btn--primary" type="submit" disabled={busy}>
          {busy ? "Ouverture…" : "Ouvrir"}
        </button>
      </form>
      {error ? <p className="zc-error" role="alert">{error}</p> : null}
      {notice ? <p className="zc-ok" role="status">{notice}</p> : null}
      {screenOk ? (
        <iframe key={screenUrl} className="zc-screen" title="Zeyluna Computer" src={screenUrl}
          sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-pointer-lock allow-downloads"
          referrerPolicy="no-referrer" allow="clipboard-read; clipboard-write; fullscreen" />
      ) : (
        <div className="zc-empty">
          <div className="zc-empty__card">
            <p className="zc-empty__title">{ctx.loading ? "Connexion à l’ordinateur…" : "Écran de l’ordinateur indisponible"}</p>
            <p className="zc-empty__text">
              {screenUrl && !screenOk
                ? "L’adresse d’écran fournie par le service local n’est pas une adresse locale (loopback) : elle n’est pas affichée, par sécurité."
                : lifecycleReason(ctx.snapshot, ctx.online)}
            </p>
            <p className="zc-empty__text">
              Aucun navigateur de remplacement n’est affiché ici : seul l’écran réel de
              l’ordinateur Zeyluna Computer apparaîtra, une fois démarré.
            </p>
            {!running ? (
              <button className="zc-btn zc-btn--primary" type="button" disabled={busy || !ctx.online} onClick={() => void start()}>
                Démarrer l’ordinateur
              </button>
            ) : (
              <button className="zc-btn" type="button" disabled={busy} onClick={() => void ctx.refresh()}>
                Vérifier à nouveau
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Terminal : session réelle, jamais d'interpréteur fictif ---------- */
function TerminalApp({ ctx, active }: { ctx: Ctx; active: boolean }) {
  const [sessionId, setSessionId] = useState("");
  const [output, setOutput] = useState("");
  const [line, setLine] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [exited, setExited] = useState(false);
  const [substitute, setSubstitute] = useState(false);
  const offsetRef = useRef(0);
  const historyRef = useRef<string[]>([]);
  const historyIdxRef = useRef(-1);
  const outRef = useRef<HTMLDivElement>(null);
  const sizeRef = useRef({ cols: 100, rows: 28 });
  const creatingRef = useRef(false);
  const { action } = ctx;
  const lc = ctx.snapshot?.lifecycle ?? {};
  const available = ctx.online && (Boolean(lc.controlAvailable) ||
    ["running", "ready", "started", "active"].includes(str(lc.state).toLowerCase()));

  const appendOutput = useCallback((result: AnyRecord) => {
    const chunk = str(result.output ?? result.text ?? result.chunk ?? result.data);
    const nextOffset = result.nextOffset ?? result.offset ?? result.cursor;
    if (typeof nextOffset === "number") offsetRef.current = nextOffset;
    if (chunk) {
      setOutput((prev) => {
        const next = chunk.length >= prev.length && chunk.startsWith(prev) ? chunk : prev + chunk;
        return next.length > 200_000 ? next.slice(next.length - 200_000) : next;
      });
    }
    if (result.exited || result.alive === false ||
        ["exited", "closed", "ended"].includes(str(result.state).toLowerCase())) setExited(true);
    if (typeof result.substitute === "boolean") setSubstitute(result.substitute);
  }, []);

  const create = useCallback(async () => {
    if (creatingRef.current) return;
    creatingRef.current = true;
    setBusy(true); setError("");
    const { cols, rows } = sizeRef.current;
    const res = await action("terminal_create", { cols, rows, columns: cols });
    creatingRef.current = false;
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    const id = str(res.result.sessionId ?? res.result.id ?? res.result.session ?? rec(res.result.terminal).sessionId ?? rec(res.result.terminal).id);
    if (!id) { setError("Le service local n’a pas fourni d’identifiant de session terminal."); return; }
    offsetRef.current = 0;
    setOutput("");
    setExited(false);
    setSessionId(id);
    appendOutput(res.result);
  }, [action, appendOutput]);

  // Première ouverture : créer la session si l'ordinateur est prêt.
  // La fenêtre reste montée quand elle est minimisée : la session et
  // sa sortie sont conservées.
  useEffect(() => {
    if (active && available && !sessionId && !error) void create();
  }, [active, available, sessionId, error, create]);

  // Sortie : interrogation régulière tant que la session existe,
  // y compris fenêtre minimisée (keep-alive).
  useEffect(() => {
    if (!sessionId || exited) return;
    let stopped = false;
    const poll = async () => {
      if (document.hidden) return;
      const res = await action("terminal_output", {
        sessionId, id: sessionId, offset: offsetRef.current, since: offsetRef.current,
      });
      if (stopped) return;
      if (res.ok) appendOutput(res.result);
      else setError(res.error);
    };
    const timer = window.setInterval(() => void poll(), 1100);
    void poll();
    return () => { stopped = true; window.clearInterval(timer); };
  }, [sessionId, exited, action, appendOutput]);

  // Défilement automatique seulement si déjà en bas.
  useEffect(() => {
    const node = outRef.current;
    if (node && node.scrollHeight - node.scrollTop - node.clientHeight < 90) {
      node.scrollTop = node.scrollHeight;
    }
  }, [output]);

  // Taille approximative transmise au backend.
  useEffect(() => {
    const node = outRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    let timer = 0;
    const observer = new ResizeObserver(() => {
      const cols = clamp(Math.floor(node.clientWidth / 7.6), 20, 300);
      const rows = clamp(Math.floor(node.clientHeight / 19.4), 5, 120);
      if (cols === sizeRef.current.cols && rows === sizeRef.current.rows) return;
      sizeRef.current = { cols, rows };
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (sessionId) void action("terminal_resize", { sessionId, id: sessionId, cols, rows, columns: cols });
      }, 350);
    });
    observer.observe(node);
    return () => { observer.disconnect(); window.clearTimeout(timer); };
  }, [sessionId, action]);

  const send = async (data: string, recordHistory: boolean) => {
    if (!sessionId) return;
    setBusy(true); setError("");
    const res = await ctx.action("terminal_input", {
      sessionId, id: sessionId, input: data, data, text: data,
    });
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    if (recordHistory) {
      historyRef.current = [data.replace(/\n$/, ""), ...historyRef.current].slice(0, 60);
      historyIdxRef.current = -1;
      setLine("");
    }
    appendOutput(res.result);
  };
  const closeSession = async () => {
    if (!sessionId) return;
    setBusy(true); setError("");
    const res = await ctx.action("terminal_close", { sessionId, id: sessionId });
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    setSessionId("");
    setExited(false);
    setOutput("");
    offsetRef.current = 0;
  };

  if (!sessionId) {
    return (
      <div className="zc-app">
        {error ? <p className="zc-error" role="alert" style={{ marginTop: 12 }}>{error}</p> : null}
        <div className="zc-empty">
          <div className="zc-empty__card">
            <p className="zc-empty__title">{ctx.loading ? "Connexion à l’ordinateur…" : "Aucune session terminal"}</p>
            <p className="zc-empty__text">
              {available
                ? "Créez une session réelle dans l’ordinateur Zeyluna Computer."
                : lifecycleReason(ctx.snapshot, ctx.online)}
            </p>
            <p className="zc-empty__text">Aucun interpréteur fictif n’est simulé dans cette fenêtre.</p>
            <button className="zc-btn zc-btn--primary" type="button" disabled={busy || !ctx.online}
              onClick={() => { setError(""); void create(); }}>
              {busy ? "Création…" : "Nouvelle session"}
            </button>
            {!available && ctx.online ? (
              <button className="zc-btn" type="button" disabled={busy}
                onClick={() => void ctx.action("lifecycle_start").then((r) => { if (!r.ok) setError(r.error); })}>
                Démarrer l’ordinateur
              </button>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="zc-app">
      <div className="zc-toolbar">
        <span className="zc-note">Session {substitute ? "de substitution (environnement de test)" : "dans l’ordinateur"} · {exited ? "terminée" : "active"}</span>
        <span style={{ flex: 1 }} />
        <button className="zc-btn zc-btn--small" type="button" disabled={busy || exited}
          onClick={() => void send("\u0003", false)}>Ctrl+C</button>
        <button className="zc-btn zc-btn--small zc-btn--danger" type="button" disabled={busy}
          onClick={() => void closeSession()}>Fermer la session</button>
      </div>
      {error ? <p className="zc-error" role="alert">{error}</p> : null}
      <div className="zc-term" ref={outRef} aria-label="Sortie du terminal">
        <pre>{output || "…"}</pre>
      </div>
      <form className="zc-term__row" onSubmit={(e) => { e.preventDefault(); void send(`${line}\n`, true); }}>
        <span className="zc-term__prompt" aria-hidden>$</span>
        <input className="zc-input zc-term__input" type="text" autoComplete="off" spellCheck={false}
          aria-label="Commande à envoyer au terminal" placeholder="Commande, puis Entrée"
          value={line} disabled={busy || exited}
          onChange={(e) => setLine(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              const hist = historyRef.current;
              if (!hist.length) return;
              historyIdxRef.current = e.key === "ArrowUp"
                ? clamp(historyIdxRef.current + 1, 0, hist.length - 1)
                : clamp(historyIdxRef.current - 1, -1, hist.length - 1);
              setLine(historyIdxRef.current < 0 ? "" : hist[historyIdxRef.current]);
            }
          }} />
        <button className="zc-btn zc-btn--primary" type="submit" disabled={busy || exited}>Envoyer</button>
      </form>
    </div>
  );
}

/* ---------- Fichiers : vrai système de fichiers du backend ---------- */
interface FileEntry { name: string; path: string; isDir: boolean; size: number | null; modified: string }
function normalizeEntries(result: AnyRecord, dir: string): FileEntry[] {
  const list = [result.entries, result.files, result.items, result.children]
    .find((v) => Array.isArray(v)) as unknown[] | undefined;
  if (!list) return [];
  return list.map((raw) => {
    const e = rec(raw);
    const name = str(e.name ?? e.filename) || str(e.path).split("/").filter(Boolean).pop() || "";
    const type = str(e.type ?? e.kind).toLowerCase();
    return {
      name,
      path: str(e.path) || joinPath(dir, name),
      isDir: Boolean(e.isDirectory ?? e.isDir ?? e.directory) || ["dir", "directory", "folder"].includes(type),
      size: e.size == null ? null : num(e.size, 0),
      modified: str(e.modifiedAt ?? e.modified ?? e.mtime),
    };
  }).filter((e) => e.name)
    .sort((a, b) => Number(b.isDir) - Number(a.isDir) || a.name.localeCompare(b.name, "fr"));
}
function joinPath(dir: string, name: string): string {
  if (!dir || dir === "/") return dir === "/" ? `/${name}` : name;
  return `${dir.replace(/\/$/, "")}/${name}`;
}
function parentPath(path: string): string {
  const clean = path.replace(/\/$/, "");
  const idx = clean.lastIndexOf("/");
  if (idx <= 0) return clean.startsWith("/") ? "/" : "";
  return clean.slice(0, idx);
}
function formatSize(size: number | null): string {
  if (size == null) return "";
  if (size < 1024) return `${size} o`;
  if (size < 1024 ** 2) return `${(size / 1024).toFixed(1)} Ko`;
  if (size < 1024 ** 3) return `${(size / 1024 ** 2).toFixed(1)} Mo`;
  return `${(size / 1024 ** 3).toFixed(2)} Go`;
}
type FileDialog =
  | { kind: "rename"; entry: FileEntry }
  | { kind: "move"; entry: FileEntry }
  | { kind: "copy"; entry: FileEntry }
  | { kind: "delete"; entry: FileEntry }
  | null;

function FilesApp({ ctx, registerEscape }: { ctx: Ctx; registerEscape: (fn: (() => boolean) | null) => void }) {
  const [path, setPath] = useState("");
  const [entries, setEntries] = useState<FileEntry[] | null>(null);
  const [selected, setSelected] = useState<FileEntry | null>(null);
  const [content, setContent] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [newName, setNewName] = useState("");
  const [dialog, setDialog] = useState<FileDialog>(null);
  const [dialogValue, setDialogValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const { action } = ctx;
  const loadedRef = useRef(false);
  const uploadRef = useRef<HTMLInputElement>(null);

  // Échap ferme d'abord le dialogue, sans rien détruire.
  useEffect(() => {
    registerEscape(dialog ? () => { setDialog(null); return true; } : null);
    return () => registerEscape(null);
  }, [dialog, registerEscape]);

  const list = useCallback(async (dir: string) => {
    setBusy(true); setError("");
    const res = await action("files_list", { path: dir });
    setBusy(false);
    if (!res.ok) { setError(res.error); setEntries(null); return false; }
    const reported = str(res.result.path);
    setPath(reported === "." ? "" : reported || dir);
    setEntries(normalizeEntries(res.result, dir));
    loadedRef.current = true;
    return true;
  }, [action]);

  useEffect(() => { if (ctx.online && !loadedRef.current) void list(""); }, [ctx.online, list]);

  const run = async (fn: () => Promise<ActionResult>, success: string, after?: () => Promise<void>) => {
    setBusy(true); setError(""); setNotice("");
    const res = await fn();
    setBusy(false);
    if (!res.ok) { setError(res.error); return false; }
    setNotice(str(res.result.message) || success);
    if (after) await after();
    return true;
  };

  const openEntry = async (entry: FileEntry) => {
    setSelected(entry);
    if (entry.isDir) {
      setContent(null); setDirty(false);
      await list(entry.path);
      return;
    }
    setBusy(true); setError(""); setNotice("");
    const res = await ctx.action("files_read", { path: entry.path });
    setBusy(false);
    if (!res.ok) { setError(res.error); setContent(null); return; }
    const text = res.result.content ?? res.result.text;
    if (typeof text !== "string") {
      setContent(null);
      setNotice("Fichier non textuel ou trop volumineux pour l’éditeur : utilisez Télécharger.");
      return;
    }
    setContent(text);
    setDirty(false);
  };

  const save = () => {
    if (!selected || content == null) return;
    void run(
      () => ctx.action("files_write", { path: selected.path, content, text: content }),
      "Fichier enregistré, confirmation du service local reçue.",
      async () => { setDirty(false); await list(path); },
    );
  };
  const create = (isDir: boolean) => {
    const name = newName.trim();
    if (!name || name.includes("/")) { setError("Nom invalide : saisissez un nom sans « / »."); return; }
    const target = joinPath(path, name);
    void run(
      () => isDir
        ? ctx.action("files_mkdir", { path: target })
        : ctx.action("files_write", { path: target, content: "", text: "" }),
      isDir ? "Dossier créé, confirmation du service local reçue." : "Fichier créé, confirmation du service local reçue.",
      async () => { setNewName(""); await list(path); },
    );
  };
  const confirmDialog = () => {
    if (!dialog) return;
    const entry = dialog.entry;
    const value = dialogValue.trim();
    if (dialog.kind === "delete") {
      void run(
        () => ctx.action("files_delete", { path: entry.path, confirm: true }),
        "Suppression confirmée par le service local.",
        async () => {
          setDialog(null);
          if (selected?.path === entry.path) { setSelected(null); setContent(null); }
          await list(path);
        },
      );
      return;
    }
    if (!value) { setError("Saisissez une destination."); return; }
    const destination = dialog.kind === "rename"
      ? (value.includes("/") ? value : joinPath(parentPath(entry.path), value))
      : value;
    const actionName = dialog.kind === "rename" ? "files_rename" : dialog.kind === "move" ? "files_move" : "files_copy";
    void run(
      () => ctx.action(actionName, {
        path: entry.path, from: entry.path, source: entry.path,
        to: destination, destination, target: destination,
        newName: dialog.kind === "rename" ? value : undefined,
      }),
      "Opération confirmée par le service local.",
      async () => { setDialog(null); await list(path); },
    );
  };
  const upload = async (file: File) => {
    if (file.size > 25 * 1024 * 1024) { setError("Fichier trop volumineux pour l’envoi (25 Mo maximum ici)."); return; }
    const buffer = await file.arrayBuffer();
    let binary = "";
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.length; i += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    const base64 = btoa(binary);
    await run(
      () => ctx.action("files_upload", {
        path, directory: path, name: file.name, filename: file.name,
        contentBase64: base64, dataBase64: base64, base64,
      }),
      "Envoi confirmé par le service local.",
      async () => { await list(path); },
    );
  };
  const download = async (entry: FileEntry) => {
    setBusy(true); setError(""); setNotice("");
    const res = await ctx.action("files_download", { path: entry.path });
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    const base64 = str(res.result.contentBase64 ?? res.result.dataBase64 ?? res.result.base64);
    const text = typeof res.result.content === "string" ? res.result.content : "";
    let blob: Blob;
    if (base64) {
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      blob = new Blob([bytes], { type: str(res.result.mimeType ?? res.result.contentType) || "application/octet-stream" });
    } else if (text) {
      blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    } else {
      setError("Le service local n’a renvoyé aucun contenu téléchargeable.");
      return;
    }
    const href = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = str(res.result.name ?? res.result.filename) || entry.name;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(href), 4000);
    setNotice("Téléchargement préparé depuis le contenu renvoyé par le service local.");
  };

  const crumbs = path.split("/").filter(Boolean);
  return (
    <div className="zc-app" style={{ position: "relative" }}>
      <div className="zc-toolbar">
        <button className="zc-btn zc-btn--small" type="button" disabled={busy || !path}
          onClick={() => void list(parentPath(path))}>← Parent</button>
        <nav className="zc-crumbs" aria-label="Chemin du dossier">
          <button className="zc-crumb" type="button" onClick={() => void list(path.startsWith("/") ? "/" : "")}>
            {path.startsWith("/") ? "/" : "Accueil"}
          </button>
          {crumbs.map((segment, i) => (
            <span key={i}>
              <span aria-hidden>/</span>
              <button className="zc-crumb" type="button"
                onClick={() => void list(`${path.startsWith("/") ? "/" : ""}${crumbs.slice(0, i + 1).join("/")}`)}>
                {segment}
              </button>
            </span>
          ))}
        </nav>
        <span style={{ flex: 1 }} />
        <button className="zc-btn zc-btn--small" type="button" disabled={busy} onClick={() => void list(path)}>
          Actualiser
        </button>
      </div>
      <div className="zc-toolbar" style={{ paddingTop: 0 }}>
        <input className="zc-input" type="text" placeholder="Nom du nouveau fichier ou dossier"
          aria-label="Nom du nouveau fichier ou dossier" value={newName}
          onChange={(e) => setNewName(e.target.value)} />
        <button className="zc-btn zc-btn--small" type="button" disabled={busy} onClick={() => create(false)}>Nouveau fichier</button>
        <button className="zc-btn zc-btn--small" type="button" disabled={busy} onClick={() => create(true)}>Nouveau dossier</button>
        <button className="zc-btn zc-btn--small" type="button" disabled={busy}
          onClick={() => uploadRef.current?.click()}>Envoyer un fichier…</button>
        <input ref={uploadRef} type="file" hidden aria-label="Choisir un fichier à envoyer"
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload(f); }} />
      </div>
      {error ? <p className="zc-error" role="alert">{error}</p> : null}
      {notice ? <p className="zc-ok" role="status">{notice}</p> : null}
      {!ctx.online && entries === null ? (
        <div className="zc-empty">
          <div className="zc-empty__card">
            <p className="zc-empty__title">{ctx.loading ? "Connexion au service local…" : "Fichiers indisponibles"}</p>
            <p className="zc-empty__text">{lifecycleReason(ctx.snapshot, ctx.online)}</p>
            <button className="zc-btn" type="button" disabled={busy} onClick={() => void list(path)}>Réessayer</button>
          </div>
        </div>
      ) : (
        <>
          <div className="zc-scroll" style={{ flex: content == null ? 1 : "0 1 42%" }}>
            {entries === null ? <p className="zc-note">Chargement du dossier…</p>
              : entries.length === 0 ? <p className="zc-note">Dossier vide.</p>
              : (
                <ul className="zc-filelist">
                  {entries.map((entry) => (
                    <li key={entry.path}>
                      <button type="button"
                        className={`zc-filerow${selected?.path === entry.path ? " zc-filerow--selected" : ""}`}
                        onClick={() => void openEntry(entry)}>
                        {entry.isDir
                          ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden><path d="M3.4 7.2A1.8 1.8 0 0 1 5.2 5.4h4l2 2.4h7.6a1.8 1.8 0 0 1 1.8 1.8v7a1.8 1.8 0 0 1-1.8 1.8H5.2a1.8 1.8 0 0 1-1.8-1.8Z" /></svg>
                          : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden><path d="M6 3.5h8L19 8.5v12H6Z" /><path d="M14 3.5v5h5" /></svg>}
                        <span className="zc-filerow__name">{entry.name}</span>
                        <span className="zc-filerow__meta">
                          {entry.isDir ? "Dossier" : formatSize(entry.size)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
          </div>
          {selected ? (
            <div className="zc-toolbar" style={{ borderTop: "1px solid rgba(18,90,54,.12)" }}>
              <span className="zc-note" style={{ fontWeight: 600 }}>{selected.name}</span>
              <span style={{ flex: 1 }} />
              {!selected.isDir ? (
                <button className="zc-btn zc-btn--small" type="button" disabled={busy}
                  onClick={() => void download(selected)}>Télécharger</button>
              ) : null}
              <button className="zc-btn zc-btn--small" type="button" disabled={busy}
                onClick={() => { setDialogValue(selected.name); setDialog({ kind: "rename", entry: selected }); }}>Renommer</button>
              <button className="zc-btn zc-btn--small" type="button" disabled={busy}
                onClick={() => { setDialogValue(selected.path); setDialog({ kind: "move", entry: selected }); }}>Déplacer</button>
              <button className="zc-btn zc-btn--small" type="button" disabled={busy}
                onClick={() => { setDialogValue(`${selected.path}.copie`); setDialog({ kind: "copy", entry: selected }); }}>Copier</button>
              <button className="zc-btn zc-btn--small zc-btn--danger" type="button" disabled={busy}
                onClick={() => setDialog({ kind: "delete", entry: selected })}>Supprimer</button>
            </div>
          ) : null}
          {content != null && selected ? (
            <div className="zc-editor">
              <label className="zc-note" htmlFor="zc-file-editor">
                Contenu texte de {selected.name}{dirty ? " · modifications non enregistrées" : ""}
              </label>
              <textarea id="zc-file-editor" className="zc-textarea" value={content}
                onChange={(e) => { setContent(e.target.value); setDirty(true); }} />
              <div>
                <button className="zc-btn zc-btn--primary" type="button" disabled={busy || !dirty} onClick={save}>
                  Enregistrer
                </button>
              </div>
            </div>
          ) : null}
        </>
      )}
      {dialog ? (
        <div className="zc-dialogwrap">
          <div className="zc-dialog" role="alertdialog" aria-modal="true"
            aria-label={dialog.kind === "delete" ? "Confirmer la suppression" : "Opération sur le fichier"}>
            <h3>
              {dialog.kind === "delete" ? "Supprimer définitivement ?"
                : dialog.kind === "rename" ? "Renommer"
                : dialog.kind === "move" ? "Déplacer vers"
                : "Copier vers"}
            </h3>
            {dialog.kind === "delete" ? (
              <p>« {dialog.entry.name} » sera supprimé par le service local. Cette action est irréversible.</p>
            ) : (
              <>
                <p>{dialog.kind === "rename" ? "Nouveau nom (ou chemin complet) :" : "Chemin de destination complet :"}</p>
                <input className="zc-input" type="text" autoFocus value={dialogValue}
                  aria-label="Destination" onChange={(e) => setDialogValue(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") confirmDialog(); }} />
              </>
            )}
            <div className="zc-dialog__actions">
              <button className="zc-btn" type="button" disabled={busy} onClick={() => setDialog(null)}>Annuler</button>
              <button className={`zc-btn ${dialog.kind === "delete" ? "zc-btn--danger" : "zc-btn--primary"}`}
                type="button" disabled={busy} onClick={confirmDialog}>
                {busy ? "En cours…" : dialog.kind === "delete" ? "Supprimer" : "Confirmer"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ---------- Réglages : contrôles réels persistants uniquement ---------- */
function Switch({ checked, onChange, label, disabled }: {
  checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean;
}) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label}
      className="zc-switch" disabled={disabled} onClick={() => onChange(!checked)} />
  );
}
function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="zc-row">
      <span className="zc-row__label"><span>{label}</span>{hint ? <small>{hint}</small> : null}</span>
      {children}
    </div>
  );
}

interface SettingsProps {
  ctx: Ctx;
  settings: Settings;
  commit: (next: Settings) => Promise<boolean>;
  preview: (next: Settings) => void;
  saving: boolean;
  saveError: string;
}
function SettingsApp({ ctx, settings, commit, preview, saving, saveError }: SettingsProps) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const snap = ctx.snapshot;
  const lc = snap?.lifecycle ?? {};
  const lease = snap?.lease ?? {};
  const owner = ctx.leaseOwner;
  const policyEnforced = Boolean(lc.networkPolicyEnforced);
  const sliderTimer = useRef(0);

  const commitSoon = (next: Settings) => {
    preview(next);
    window.clearTimeout(sliderTimer.current);
    sliderTimer.current = window.setTimeout(() => void commit(next), 550);
  };
  const run = async (name: string, params?: AnyRecord) => {
    setBusy(name); setError(""); setNotice("");
    const res = await ctx.action(name, params);
    setBusy("");
    if (res.ok) setNotice(str(res.result.message) || "Confirmé par le service local.");
    else setError(res.error);
  };
  const backgroundActive = snap?.background.active;
  const backgroundLabel = Array.isArray(backgroundActive)
    ? (backgroundActive.length
        ? backgroundActive.map((t) => str(rec(t).label) || "tâche").join(", ")
        : "Aucune")
    : typeof backgroundActive === "number" ? `${backgroundActive} tâche(s)`
    : backgroundActive ? "Actif" : "Aucune";
  const expiry = lease.expiresAt == null ? "" :
    formatEventTime(typeof lease.expiresAt === "number" && lease.expiresAt < 1e12
      ? lease.expiresAt * 1000 : lease.expiresAt);
  const limitRows = Object.entries(snap?.limits ?? {})
    .filter(([, v]) => ["string", "number", "boolean"].includes(typeof v))
    .slice(0, 8);

  return (
    <div className="zc-app">
      <div className="zc-scroll" style={{ paddingTop: 12 }}>
        {saveError ? <p className="zc-error" role="alert" style={{ margin: "0 0 12px" }}>{saveError}</p> : null}
        {error ? <p className="zc-error" role="alert" style={{ margin: "0 0 12px" }}>{error}</p> : null}
        {notice ? <p className="zc-ok" role="status" style={{ margin: "0 0 12px" }}>{notice}</p> : null}
        {!ctx.online ? (
          <p className="zc-warn" style={{ margin: "0 0 14px" }}>
            {ctx.loading ? "Connexion au service local…" :
              "Service local indisponible : les réglages affichés sont les valeurs par défaut et ne peuvent pas être enregistrés."}
          </p>
        ) : null}

        <section className="zc-section">
          <h3>Contrôle humain</h3>
          <div className="zc-card">
            <Row label="Contrôle actuel"
              hint={owner === "human"
                ? "Vous avez le relais : l’interaction de Zeyluna AI est suspendue. Les tâches d’arrière-plan isolées peuvent continuer."
                : owner === "ai" ? "Zeyluna AI pilote l’ordinateur."
                : owner === "free" ? "Personne ne pilote l’ordinateur en ce moment."
                : "État inconnu sans le service local."}>
              <span className="zc-row__value">
                {owner === "human" ? "Vous" : owner === "ai" ? "Zeyluna AI" : owner === "free" ? "Libre" : "Inconnu"}
              </span>
            </Row>
            {owner === "human" || ctx.aiActive ? (
            <Row label="Relais" hint="Prendre le relais suspend l’interaction de Zeyluna AI jusqu’à ce que vous rendiez le contrôle.">
              {owner === "human" ? (
                <button className="zc-btn zc-btn--primary" type="button" disabled={Boolean(busy)}
                  onClick={() => void run("lease_release", { owner: "human", fencing: lease.fencing })}>
                  {busy === "lease_release" ? "…" : "Rendre le contrôle"}
                </button>
              ) : (
                <button className="zc-btn zc-btn--primary" type="button"
                  disabled={Boolean(busy) || !ctx.online || !settings.allowHumanControl}
                  onClick={() => void run("lease_acquire", { owner: "human" })}>
                  {busy === "lease_acquire" ? "…" : "Prendre le relais"}
                </button>
              )}
            </Row>
            ) : null}
            {lease.fencing != null ? (
              <Row label="Jeton de contrôle"><span className="zc-row__value">{str(lease.fencing)}</span></Row>
            ) : null}
            {expiry ? (
              <Row label="Expiration du relais"><span className="zc-row__value">{expiry}</span></Row>
            ) : null}
          </div>
        </section>

        <section className="zc-section">
          <h3>Apparence du bureau</h3>
          <div className="zc-card">
            <Row label="Fond vert ondulé" hint="Formes verticales douces translucides, identité Zeyluna Computer.">
              <select className="zc-select" aria-label="Fond vert ondulé" value={settings.background}
                disabled={!ctx.online}
                onChange={(e) => void commit({ ...settings, background: e.target.value })}>
                <option value="green-waves">Vert ondulé</option>
                <option value="green-deep">Vert profond</option>
                <option value="green-light">Vert clair</option>
              </select>
            </Row>
            <Row label="Transparence du Dock" hint={`Opacité ${settings.dockTransparency} % — le fond ondulé reste visible au travers.`}>
              <input className="zc-range" type="range" min={8} max={80} step={1}
                aria-label="Opacité du Dock" value={settings.dockTransparency} disabled={!ctx.online}
                onChange={(e) => commitSoon({ ...settings, dockTransparency: Number(e.target.value) })} />
            </Row>
            <Row label="Transparence de la barre supérieure" hint={`Opacité ${settings.menuTransparency} % — barre presque transparente et discrète.`}>
              <input className="zc-range" type="range" min={0} max={80} step={1}
                aria-label="Opacité de la barre supérieure" value={settings.menuTransparency} disabled={!ctx.online}
                onChange={(e) => commitSoon({ ...settings, menuTransparency: Number(e.target.value) })} />
            </Row>
            <Row label="Flou du verre" hint={`${settings.blur} px (maximum 32), une seule couche par surface.`}>
              <input className="zc-range" type="range" min={0} max={32} step={1}
                aria-label="Flou du verre" value={settings.blur} disabled={!ctx.online}
                onChange={(e) => commitSoon({ ...settings, blur: Number(e.target.value) })} />
            </Row>
            <Row label="Grossissement du Dock" hint="Les icônes grandissent sous le pointeur.">
              <Switch label="Grossissement du Dock" checked={settings.magnification} disabled={!ctx.online}
                onChange={(v) => void commit({ ...settings, magnification: v })} />
            </Row>
            <Row label="Réduire les animations" hint="Désactive rebonds, grossissement et transitions du bureau.">
              <Switch label="Réduire les animations" checked={settings.reduceMotion} disabled={!ctx.online}
                onChange={(v) => void commit({ ...settings, reduceMotion: v })} />
            </Row>
          </div>
          {saving ? <p className="zc-note" role="status">Enregistrement des réglages…</p> : null}
        </section>

        <section className="zc-section">
          <h3>Réseau</h3>
          <div className="zc-card">
            <Row label="Mode réseau de l’ordinateur"
              hint={`État rapporté : ${networkLabel(str(lc.networkMode))} · politique ${policyEnforced ? "appliquée" : "non appliquée"}.`}>
              <select className="zc-select" aria-label="Mode réseau" value={settings.networkMode}
                disabled={!ctx.online}
                onChange={(e) => void commit({ ...settings, networkMode: e.target.value })}>
                <option value="internet-sans-reseau-local">Internet, sans réseau local</option>
                <option value="ouvert-explicite">Réseau ouvert (explicite)</option>
              </select>
            </Row>
          </div>
          {ctx.online && !policyEnforced ? (
            <p className="zc-warn" role="alert">
              Attention : la politique réseau n’est pas appliquée par l’environnement
              d’exécution actuel. Ce réglage est enregistré, mais il ne coupe pas
              réellement le réseau de l’ordinateur.
            </p>
          ) : null}
        </section>

        <section className="zc-section">
          <h3>Zeyluna AI</h3>
          <div className="zc-card">
            <Row label="Contrôle humain autorisé" hint="Permet de prendre le relais de l’ordinateur à tout moment.">
              <Switch label="Contrôle humain autorisé" checked={settings.allowHumanControl} disabled={!ctx.online}
                onChange={(v) => void commit({ ...settings, allowHumanControl: v })} />
            </Row>
            <Row label="Tâches d’arrière-plan isolées" hint="Peuvent continuer pendant que vous avez le relais.">
              <Switch label="Tâches d’arrière-plan isolées" checked={settings.allowBackground} disabled={!ctx.online}
                onChange={(v) => void commit({ ...settings, allowBackground: v })} />
            </Row>
            <Row label="Confirmations avant actions sensibles" hint="Zeyluna AI demande votre accord avant les actions sensibles ou spéciales.">
              <Switch label="Confirmations avant actions sensibles" checked={settings.requireConfirmations} disabled={!ctx.online}
                onChange={(v) => void commit({ ...settings, requireConfirmations: v })} />
            </Row>
          </div>
        </section>

        <section className="zc-section">
          <h3>Ordinateur</h3>
          <div className="zc-card">
            <Row label="État"><span className="zc-row__value">{lc.state ? stateLabel(str(lc.state)) : (ctx.online ? "inconnu" : "indisponible")}</span></Row>
            {lc.reason ? <Row label="Raison"><span className="zc-row__value">{str(lc.reason)}</span></Row> : null}
            {lc.runtime ? <Row label="Environnement"><span className="zc-row__value">{str(lc.runtime)}</span></Row> : null}
            {lc.image ? <Row label="Image"><span className="zc-row__value">{str(lc.image)}</span></Row> : null}
            {lc.container ? <Row label="Conteneur"><span className="zc-row__value">{str(lc.container)}</span></Row> : null}
            <Row label="Écran"><span className="zc-row__value">{lc.screenUrl ? "Disponible (adresse locale)" : "Indisponible"}</span></Row>
            <Row label="Tâches d’arrière-plan"><span className="zc-row__value">{backgroundLabel}</span></Row>
            <Row label="Journal"><span className="zc-row__value">{snap?.journalSeq == null ? "—" : `n° ${snap.journalSeq}`}</span></Row>
            {snap?.version ? <Row label="Version du service"><span className="zc-row__value">{snap.version}</span></Row> : null}
            {limitRows.map(([key, value]) => (
              <Row key={key} label={limitLabel(key)}>
                <span className="zc-row__value">{limitValue(key, value)}</span>
              </Row>
            ))}
            <Row label="Cycle de vie" hint="Démarrer ou arrêter l’ordinateur Zeyluna Computer.">
              <span style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
                <button className="zc-btn zc-btn--small zc-btn--primary" type="button"
                  disabled={Boolean(busy) || !ctx.online}
                  onClick={() => void run("lifecycle_start")}>
                  {busy === "lifecycle_start" ? "…" : "Démarrer"}
                </button>
                <button className="zc-btn zc-btn--small zc-btn--danger" type="button"
                  disabled={Boolean(busy) || !ctx.online}
                  onClick={() => void run("lifecycle_stop")}>
                  {busy === "lifecycle_stop" ? "…" : "Arrêter"}
                </button>
              </span>
            </Row>
          </div>
        </section>

        <section className="zc-section">
          <h3>Événements récents</h3>
          <div className="zc-card" style={{ padding: "12px 14px" }}>
            {snap && snap.events.length ? (
              <ul className="zc-events">
                {snap.events.slice(-14).reverse().map((event, i) => {
                  const payload = rec(event.payload);
                  const detail = str(payload.app ?? payload.path ?? payload.destination ?? payload.url);
                  const actor = str(event.actor);
                  return (
                    <li key={i}>
                      <time>{formatEventTime(event.ts ?? event.at ?? event.time ?? event.timestamp ?? event.timestampMs)}</time>
                      <span>
                        {eventLabel(str(event.action ?? event.type)) || str(event.message) || "Événement"}
                        {detail ? <span className="zc-note"> · {detail}</span> : null}
                        {actor ? <span className="zc-note"> · {actor === "user" ? "vous" : actor === "ai" ? "Zeyluna AI" : actor}</span> : null}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="zc-note" style={{ margin: 0 }}>
                {ctx.online ? "Aucun événement récent rapporté par le journal." : "Journal indisponible sans le service local."}
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

/* ---------- Fenêtres, Dock, barre supérieure, mise en page ---------- */
interface WinState {
  mounted: boolean; open: boolean; minimized: boolean; maximized: boolean;
  launching: boolean; x: number; y: number; w: number; h: number; z: number;
}
const defaultWin = (i: number): WinState => ({
  mounted: false, open: false, minimized: false, maximized: false, launching: false,
  x: 36 + i * 34, y: 64 + i * 30, w: 560, h: 460, z: 10 + i,
});

export function ZeylunaComputer() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [online, setOnline] = useState(false);
  const [loading, setLoading] = useState(true);
  // Desktop uniquement (0.14.12) : panneau mobile et bouton flottant
  // mobile abandonnés. Sous 1180px, le panneau est masqué en CSS.
  const [collapsed, setCollapsed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [windows, setWindows] = useState<Record<AppId, WinState>>({
    browser: defaultWin(0), terminal: defaultWin(1), files: defaultWin(2), settings: defaultWin(3),
  });
  const [focusId, setFocusId] = useState<AppId | null>(null);
  const [clock, setClock] = useState(() => new Date());
  const [desktopSize, setDesktopSize] = useState({ w: 720, h: 800 });
  const [dockScales, setDockScales] = useState<Partial<Record<AppId, number>>>({});
  const [transientError, setTransientError] = useState("");
  const [leaseBusy, setLeaseBusy] = useState(false);
  const [pendingSettings, setPendingSettings] = useState<Settings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsError, setSettingsError] = useState("");
  const [systemReduced, setSystemReduced] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  const panelRef = useRef<HTMLElement>(null);
  const desktopRef = useRef<HTMLDivElement>(null);
  const zRef = useRef(20);
  const lastLocalRef = useRef<Partial<Record<AppId, number>>>({});
  const lastRefreshRef = useRef(0);
  const filesEscapeRef = useRef<(() => boolean) | null>(null);
  const dragRef = useRef<{ id: AppId; mode: "move" | "resize"; startX: number; startY: number; win: WinState } | null>(null);
  const rootOriginalRef = useRef<{ width: string; marginRight: string; transition: string } | null>(null);
  const errorTimerRef = useRef(0);
  const snapshotJsonRef = useRef("");
  const focusIdRef = useRef<AppId | null>(null);
  const applySnapshot = useCallback((data: unknown): boolean => {
    const snap = normalizeSnapshot(data);
    if (!snap) return false;
    const json = JSON.stringify(snap.raw);
    if (json !== snapshotJsonRef.current) {
      snapshotJsonRef.current = json;
      setSnapshot(snap);
    }
    setOnline(true);
    return true;
  }, []);

  const settings = pendingSettings ?? snapshot?.settings ?? DEFAULT_SETTINGS;
  const reducedMotion = settings.reduceMotion || systemReduced;
  const owner = leaseOwnerOf(snapshot);
  // Relais conditionnel (0.14.12) : activité IA réelle rapportée par
  // le gateway (bail IA, opération en cours ou action journalisée
  // récente), jamais feinte côté interface. Au repos : rien.
  const aiActive = owner === "ai" || snapshot?.activity.active === true;
  const panelVisible = !collapsed;

  // Avatar synchronisé sur l'activité réelle du Gateway : navigateur
  // utilisé par l'IA = recherche, autre action = travail. Aucun
  // accès direct au modèle, aucun état feint côté interface.
  useEffect(() => {
    if (!aiActive) {
      clearZeylunaAnimationState("computer-gateway");
      return;
    }
    const browser = snapshot?.apps.browser ?? {};
    const lastAction = str(snapshot?.activity.lastAction).toLowerCase();
    const searching =
      (str(browser.actor).toLowerCase() === "ai"
        && ["open", "running", "active", "visible"].includes(str(browser.state).toLowerCase()))
      || /browser|web|search|navigateur|recherche/.test(lastAction);
    setZeylunaAnimationState(searching ? "searching" : "working", "computer-gateway");
  }, [aiActive, snapshot]);
  useEffect(() => () => clearZeylunaAnimationState("computer-gateway"), []);

  const showError = useCallback((message: string) => {
    setTransientError(message);
    window.clearTimeout(errorTimerRef.current);
    errorTimerRef.current = window.setTimeout(() => setTransientError(""), 7000);
  }, []);

  const refresh = useCallback(async () => {
    lastRefreshRef.current = Date.now();
    if (location.protocol === "file:") { setOnline(false); setLoading(false); return; }
    try {
      const data = await zeylunaApi("/computer");
      if (!applySnapshot(data)) setOnline(false);
    } catch {
      setOnline(false);
    } finally {
      setLoading(false);
    }
  }, [applySnapshot]);

  const action = useCallback(async (name: string, params: AnyRecord = {}): Promise<ActionResult> => {
    if (location.protocol === "file:") {
      return { ok: false, result: {}, error: "Service local indisponible en ouverture autonome (fichier) : démarrez Zeyluna AI pour piloter l’ordinateur." };
    }
    try {
      const data = rec(await zeylunaApi("/computer", { action: name, ...params }));
      applySnapshot(data);
      const rawResult = data.result ?? data;
      const result: AnyRecord = Array.isArray(rawResult) ? { entries: rawResult }
        : typeof rawResult === "string" ? { output: rawResult, content: rawResult }
        : rec(rawResult);
      if (data.ok === false) {
        return { ok: false, result, error: str(data.error) || "Le service local a refusé l’action." };
      }
      return { ok: true, result, error: "" };
    } catch (err) {
      // Le backend a pu répondre avec un snapshot d'erreur que
      // zeylunaApi ne transmet pas : on resynchronise, sans inventer.
      if (Date.now() - lastRefreshRef.current > 3000) void refresh();
      return { ok: false, result: {}, error: err instanceof Error ? err.message : "Service local indisponible." };
    }
  }, [refresh, applySnapshot]);

  const focusApp = useCallback((id: AppId, notify = true) => {
    if (focusIdRef.current !== id && notify) void action("app_focus", { app: id, appId: id });
    focusIdRef.current = id;
    setFocusId(id);
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], z: ++zRef.current } }));
  }, [action]);

  const openApp = useCallback((id: AppId) => {
    lastLocalRef.current[id] = Date.now();
    setWindows((prev) => ({
      ...prev,
      [id]: { ...prev[id], mounted: true, open: true, minimized: false, launching: !prev[id].open, z: ++zRef.current },
    }));
    focusIdRef.current = id;
    setFocusId(id);
    void action("app_open", { app: id, appId: id }).then((res) => {
      setWindows((prev) => ({ ...prev, [id]: { ...prev[id], launching: false } }));
      if (!res.ok) showError(`${APP_LABEL[id]} : ${res.error}`);
    });
  }, [action, showError]);

  const closeApp = useCallback((id: AppId) => {
    lastLocalRef.current[id] = Date.now();
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], open: false, minimized: false, maximized: false } }));
    if (focusIdRef.current === id) { focusIdRef.current = null; setFocusId(null); }
    void action("app_close", { app: id, appId: id }).then((res) => {
      if (!res.ok) showError(`${APP_LABEL[id]} : ${res.error}`);
    });
  }, [action, showError]);

  const minimizeApp = useCallback((id: AppId) => {
    lastLocalRef.current[id] = Date.now();
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], minimized: true } }));
    if (focusIdRef.current === id) { focusIdRef.current = null; setFocusId(null); }
    void action("app_minimize", { app: id, appId: id }).then((res) => {
      if (!res.ok) showError(`${APP_LABEL[id]} : ${res.error}`);
    });
  }, [action, showError]);

  /* Agrandir/restaurer : vraie action partagée journalisée par le
     Gateway, visible des deux côtés (présence souris verte + bot
     quand l'IA l'effectue). */
  const toggleMaximize = useCallback((id: AppId) => {
    lastLocalRef.current[id] = Date.now();
    const next = !windows[id].maximized;
    setWindows((prev) => ({ ...prev, [id]: { ...prev[id], maximized: next } }));
    focusApp(id, false);
    void action(next ? "app_maximize" : "app_restore",
      { app: id, appId: id }).then((res) => {
      if (!res.ok) showError(`${APP_LABEL[id]} : ${res.error}`);
    });
  }, [action, focusApp, showError, windows]);

  const ctx: Ctx = useMemo(() => ({
    snapshot, online, loading, leaseOwner: owner, aiActive, action, refresh, openApp,
  }), [snapshot, online, loading, owner, aiActive, action, refresh, openApp]);

  /* Synchronisation honnête avec l'état rapporté par le backend
     (ex. application ouverte par Zeyluna AI), sans écraser une
     action locale toute récente encore en vol. */
  useEffect(() => {
    if (!snapshot) return;
    setWindows((prev) => {
      let next = prev;
      for (const { id } of APPS) {
        if (Date.now() - (lastLocalRef.current[id] ?? 0) < 2500) continue;
        const state = str(snapshot.apps[id].state).toLowerCase();
        const patch: Partial<WinState> | null =
          ["open", "running", "active", "visible"].includes(state)
            ? { mounted: true, open: true, minimized: false }
            : state === "minimized" ? { mounted: true, open: true, minimized: true }
            : ["closed", "stopped"].includes(state) ? { open: false, minimized: false }
            : null;
        if (!patch) continue;
        // Géométrie partagée Gateway : agrandi et position en
        // fractions du bureau, superposée à côté des autres
        // fenêtres, jamais retirée de l'espace commun.
        const shared = snapshot.apps[id];
        if (typeof shared.maximized === "boolean")
          patch.maximized = shared.maximized && patch.open !== false;
        if (typeof shared.x === "number" && typeof shared.y === "number") {
          patch.x = Math.round(shared.x * desktopSize.w);
          patch.y = Math.round(shared.y * desktopSize.h);
        }
        const win = next[id];
        if (win.open === patch.open && win.minimized === patch.minimized
            && win.mounted === (patch.mounted ?? win.mounted)
            && win.maximized === (patch.maximized ?? win.maximized)
            && win.x === (patch.x ?? win.x) && win.y === (patch.y ?? win.y)) continue;
        if (next === prev) next = { ...prev };
        next[id] = { ...win, ...patch, z: patch.open && !win.open ? ++zRef.current : win.z };
      }
      return next;
    });
  }, [snapshot, desktopSize]);

  /* Chargement + interrogation du snapshot, horloge réelle. */
  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 1200);
    return () => window.clearInterval(timer);
  }, [refresh]);
  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  /* Relais humain : battement de cœur pour garder le lease. */
  const fencing = snapshot?.lease.fencing;
  useEffect(() => {
    if (owner !== "human") return;
    const beat = () => void action("lease_heartbeat", { owner: "human", fencing });
    const timer = window.setInterval(beat, 20000);
    return () => window.clearInterval(timer);
  }, [owner, fencing, action]);

  /* Mouvement réduit système. */
  useEffect(() => {
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onRm = () => setSystemReduced(rm.matches);
    rm.addEventListener("change", onRm);
    return () => rm.removeEventListener("change", onRm);
  }, []);

  /* Colonne desktop permanente : elle pousse #root (largeur réduite
     + margin-right), jamais de superposition sur l'interface. */
  useEffect(() => {
    const root = document.getElementById("root");
    if (!root) return;
    if (!rootOriginalRef.current) {
      rootOriginalRef.current = {
        width: root.style.width, marginRight: root.style.marginRight, transition: root.style.transition,
      };
    }
    const original = rootOriginalRef.current;
    const apply = () => {
      if (panelVisible && !fullscreen && panelRef.current) {
        const w = panelRef.current.offsetWidth;
        root.style.transition = reducedMotion ? "none" : "width 280ms ease, margin-right 280ms ease";
        root.style.width = `calc(100% - ${w}px)`;
        root.style.marginRight = `${w}px`;
        document.documentElement.style.setProperty("--zc-panel-width", `${w}px`);
      } else {
        root.style.width = original.width;
        root.style.marginRight = original.marginRight;
        root.style.transition = original.transition;
        document.documentElement.style.setProperty("--zc-panel-width", "0px");
      }
    };
    apply();
    const observer = panelRef.current && typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(apply) : null;
    if (observer && panelRef.current) observer.observe(panelRef.current);
    window.addEventListener("resize", apply);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", apply);
      root.style.width = original.width;
      root.style.marginRight = original.marginRight;
      root.style.transition = original.transition;
      document.documentElement.style.removeProperty("--zc-panel-width");
    };
  }, [panelVisible, fullscreen, reducedMotion]);

  /* Taille du bureau pour borner les fenêtres. */
  useEffect(() => {
    const node = desktopRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      const w = Math.round(node.clientWidth);
      const h = Math.round(node.clientHeight);
      setDesktopSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const previewSettings = useCallback((next: Settings) => setPendingSettings(next), []);
  const commitSettings = useCallback(async (next: Settings): Promise<boolean> => {
    setPendingSettings(next);
    setSavingSettings(true);
    setSettingsError("");
    const payload = settingsPayload(next);
    const res = await action("settings_update", { settings: payload, ...payload });
    setSavingSettings(false);
    if (res.ok) {
      await refresh();
      setPendingSettings(null);
      return true;
    }
    // Aucun succès optimiste : retour aux valeurs du backend.
    setPendingSettings(null);
    setSettingsError(`Réglages non enregistrés : ${res.error}`);
    return false;
  }, [action, refresh]);

  const registerEscape = useCallback((fn: (() => boolean) | null) => {
    filesEscapeRef.current = fn;
  }, []);

  const collapsePanel = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    setFullscreen(false);
    setCollapsed(true);
  }, []);

  /* Prise de contrôle : cliquer le rectangle ordinateur passe en
     plein écran et prend le relais ; « Rendre la main » le libère.
     Aucun succès optimiste : l'état vient du snapshot backend. */
  const takeControl = useCallback(async () => {
    if (owner === "human" || leaseBusy) return;
    setLeaseBusy(true);
    const res = await action("lease_acquire", { owner: "human" });
    setLeaseBusy(false);
    if (!res.ok) showError(`Prise de contrôle : ${res.error}`);
  }, [owner, leaseBusy, action, showError]);
  const giveBackControl = useCallback(async () => {
    if (owner !== "human" || leaseBusy) return;
    setLeaseBusy(true);
    const res = await action("lease_release", { owner: "human", fencing: snapshot?.lease.fencing });
    setLeaseBusy(false);
    if (!res.ok) showError(`Rendre la main : ${res.error}`);
  }, [owner, leaseBusy, action, showError, snapshot]);
  const enterFullscreen = useCallback(() => {
    setFullscreen(true);
    void takeControl();
  }, [takeControl]);

  /* Échap hiérarchique, jamais destructeur en saisie :
     dialogue > saisie (perte de focus) > plein écran > fenêtre
     maximisée > repli du panneau. */
  const onPanelKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Escape") return;
    if (filesEscapeRef.current?.()) { event.preventDefault(); return; }
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, select, [contenteditable='true']")) {
      target.blur();
      event.preventDefault();
      return;
    }
    event.preventDefault();
    if (fullscreen) { setFullscreen(false); return; }
    if (focusId && windows[focusId].maximized && windows[focusId].open) {
      toggleMaximize(focusId);
      return;
    }
    collapsePanel();
  };

  /* Glisser / redimensionner aux Pointer Events (souris + tactile). */
  const startDrag = (id: AppId, mode: "move" | "resize") => (event: ReactPointerEvent) => {
    if ((event.target as HTMLElement).closest("button")) return;
    if (windows[id].maximized) return;
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    dragRef.current = { id, mode, startX: event.clientX, startY: event.clientY, win: windows[id] };
    focusApp(id);
  };
  const moveDrag = (event: ReactPointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    const dw = desktopSize.w;
    const dh = desktopSize.h;
    setWindows((prev) => {
      const win = prev[drag.id];
      if (drag.mode === "move") {
        return { ...prev, [drag.id]: { ...win,
          x: clamp(drag.win.x + dx, 4, Math.max(4, dw - Math.min(win.w, dw - 16) - 4)),
          y: clamp(drag.win.y + dy, 46, Math.max(46, dh - 120)) } };
      }
      return { ...prev, [drag.id]: { ...win,
        w: clamp(drag.win.w + dx, Math.min(300, dw - 16), dw - 12),
        h: clamp(drag.win.h + dy, 220, dh - 104) } };
    });
  };
  const endDrag = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag || drag.mode !== "move") return;
    const win = windows[drag.id];
    if (win.x === drag.win.x && win.y === drag.win.y) return;
    lastLocalRef.current[drag.id] = Date.now();
    void action("app_move", {
      app: drag.id, appId: drag.id,
      x: desktopSize.w ? win.x / desktopSize.w : 0,
      y: desktopSize.h ? win.y / desktopSize.h : 0,
    }).then((res) => {
      if (!res.ok) showError(`${APP_LABEL[drag.id]} : ${res.error}`);
    });
  };

  /* Grossissement du Dock : transform uniquement, selon la distance. */
  const onDockMove = (event: ReactPointerEvent) => {
    if (!settings.magnification || reducedMotion || event.pointerType === "touch") return;
    const dock = event.currentTarget as HTMLElement;
    const next: Partial<Record<AppId, number>> = {};
    dock.querySelectorAll<HTMLElement>("[data-dock-item]").forEach((item) => {
      const rect = item.getBoundingClientRect();
      const distance = Math.abs(event.clientX - (rect.left + rect.width / 2));
      next[item.dataset.dockItem as AppId] = 1 + 0.45 * Math.exp(-((distance / 62) ** 2));
    });
    setDockScales(next);
  };

  const activeApp = focusId && windows[focusId].open && !windows[focusId].minimized ? focusId : null;
  const lc = snapshot?.lifecycle ?? {};
  const networkText = !online ? "Hors ligne"
    : `Réseau ${networkLabel(str(lc.networkMode) || settings.networkMode)}${lc.networkPolicyEnforced ? " · politique appliquée" : " · politique non appliquée"}`;
  const leaseLabel = owner === "human" ? "Prise de contrôle en cours"
    : aiActive ? "Zeyluna AI utilise l’ordinateur"
    : owner === "free" ? "Contrôle : libre" : "Contrôle : inconnu";
  const leaseShort = owner === "human" ? "Vous"
    : aiActive ? "Zeyluna AI"
    : owner === "free" ? "Libre" : "Inconnu";
  const controlText = owner === "human" ? "C’est vous qui dirigez"
    : aiActive ? "Zeyluna AI utilise l’ordinateur"
    : "Personne ne dirige l’ordinateur";
  const bgClass = settings.background === "green-deep" ? " zc-desktop--deep"
    : settings.background === "green-light" ? " zc-desktop--light" : "";

  const renderContent = (id: AppId) => {
    if (id === "browser") return <BrowserApp ctx={ctx} />;
    if (id === "terminal") {
      return <TerminalApp ctx={ctx} active={windows.terminal.open && !windows.terminal.minimized} />;
    }
    if (id === "files") return <FilesApp ctx={ctx} registerEscape={registerEscape} />;
    return (
      <SettingsApp ctx={ctx} settings={settings} commit={commitSettings}
        preview={previewSettings} saving={savingSettings} saveError={settingsError} />
    );
  };

  const renderWindow = (id: AppId) => {
    const win = windows[id];
    if (!win.mounted) return null;
    const hidden = !win.open || win.minimized;
    const dw = desktopSize.w;
    const dh = desktopSize.h;
    const width = Math.min(win.w, Math.max(260, dw - 16));
    const height = Math.min(win.h, Math.max(200, dh - 104));
    const actor = str(snapshot?.apps[id].actor).toLowerCase();
    const style: React.CSSProperties = win.maximized
      ? { left: 8, top: 48, right: 8, bottom: 96, zIndex: win.z }
      : {
          left: clamp(win.x, 4, Math.max(4, dw - width - 4)),
          top: clamp(win.y, 46, Math.max(46, dh - height - 92)),
          width, height, zIndex: win.z,
        };
    return (
      <section key={id} role="dialog" data-app-window={id} aria-label={APP_LABEL[id]} aria-hidden={hidden}
        {...(hidden ? { inert: true } : {})}
        className={`zc-window${hidden ? " zc-window--hidden" : ""}${activeApp !== id ? " zc-window--inactive" : ""}`}
        style={style}
        onPointerDown={() => { if (activeApp !== id) focusApp(id); }}>
        <div className="zc-window__bar"
          onPointerDown={startDrag(id, "move")} onPointerMove={moveDrag}
          onPointerUp={endDrag} onPointerCancel={endDrag}
          onDoubleClick={() => toggleMaximize(id)}>
          <span className="zc-window__title">{APP_LABEL[id]}</span>
          {actor ? (
            <span className="zc-window__actor">
              {actor === "human" || actor === "user" ? "par vous" : "par Zeyluna AI"}
            </span>
          ) : null}
          <span className="zc-window__controls">
            <button type="button" className="zc-winbtn" aria-label={`Minimiser ${APP_LABEL[id]}`}
              onClick={() => minimizeApp(id)}>{Glyph.minimize}</button>
            <button type="button" className="zc-winbtn"
              aria-label={win.maximized ? `Restaurer ${APP_LABEL[id]}` : `Maximiser ${APP_LABEL[id]}`}
              onClick={() => toggleMaximize(id)}>
              {win.maximized ? Glyph.restore : Glyph.maximize}
            </button>
            <button type="button" className="zc-winbtn zc-winbtn--close" aria-label={`Fermer ${APP_LABEL[id]}`}
              onClick={() => closeApp(id)}>{Glyph.close}</button>
          </span>
        </div>
        <div className="zc-window__body">{renderContent(id)}</div>
        {!win.maximized ? (
          <div className="zc-window__resize" aria-hidden
            onPointerDown={startDrag(id, "resize")} onPointerMove={moveDrag}
            onPointerUp={endDrag} onPointerCancel={endDrag} />
        ) : null}
      </section>
    );
  };

  return (
    <div className={`zc-root${reducedMotion ? " zc-reduced" : ""}`}>
      {!panelVisible ? (
        <button type="button" className="zc-fab"
          style={{ "--zc-blur": `${settings.blur}px` } as React.CSSProperties}
          aria-label="Ouvrir Zeyluna Computer"
          onClick={() => setCollapsed(false)}>
          {Glyph.monitor}
          <span>Zeyluna Computer</span>
        </button>
      ) : null}
      <section ref={panelRef} role="region" aria-label="Zeyluna Computer"
        aria-hidden={!panelVisible}
        {...(!panelVisible ? { inert: true } : {})}
        className={`zc-panel${fullscreen ? " zc-panel--fullscreen" : ""}${!panelVisible ? " zc-panel--collapsed" : ""}`}
        style={{
          "--zc-blur": `${settings.blur}px`,
          "--zc-dock-alpha": settings.dockTransparency / 100,
          "--zc-menu-alpha": settings.menuTransparency / 100,
        } as React.CSSProperties}
        onKeyDown={onPanelKeyDown}>
        <div className="zc-column">
          <header className="zc-column__head">
            <div className="zc-column__titles">
              <span className="zc-column__title">Zeyluna Computer</span>
              <span className="zc-column__status">{leaseLabel}</span>
            </div>
            <button type="button" className="zc-headbtn"
              aria-label={fullscreen ? "Retour à la colonne" : "Plein écran et prise de contrôle"}
              onClick={() => { if (fullscreen) setFullscreen(false); else enterFullscreen(); }}>
              {fullscreen ? Glyph.shrink : Glyph.expand}
              {fullscreen ? <span>Retour à la colonne</span> : null}
            </button>
            <button type="button" className="zc-headbtn"
              aria-label="Replier Zeyluna Computer"
              onClick={collapsePanel}>
              {Glyph.collapse}
              <span>Replier</span>
            </button>
          </header>

          <div ref={desktopRef}
            className={`zc-desktop${bgClass}${fullscreen ? " zc-desktop--fullscreen" : " zc-desktop--rectangle"}`}
            role="group"
            aria-label={fullscreen
              ? "Ordinateur Zeyluna Computer en plein écran"
              : "Rectangle ordinateur Zeyluna Computer, cliquer pour le plein écran et la prise de contrôle"}
            onClick={(event) => {
              if (fullscreen) return;
              if ((event.target as HTMLElement).closest(
                ".zc-window, .zc-dock, .zc-menubar, button, input, textarea, select, a")) return;
              enterFullscreen();
            }}
            onPointerDown={(event) => { if (event.target === event.currentTarget) { focusIdRef.current = null; setFocusId(null); } }}>
            <Waves />
            <div className="zc-desktop-shade" aria-hidden />

            <header className="zc-menubar">
              <span className="zc-menubar__app">{activeApp ? APP_LABEL[activeApp] : "Bureau"}</span>
              <button type="button" onClick={() => openApp("settings")}
                className={`zc-badge${owner === "human" ? " zc-badge--human" : aiActive ? " zc-badge--ai" : !online ? " zc-badge--offline" : ""}`}
                aria-label={`${leaseLabel}. Ouvrir les réglages du contrôle.`}>
                <span className="zc-badge__dot" aria-hidden />
                {leaseShort}
              </button>
              <span className="zc-menubar__spacer" />
              <span className="zc-menubar__clock">{formatClock(clock)}</span>
            </header>

            {owner === "human" ? (
              <p className="zc-banner" role="status">
                Contrôle humain actif : l’interaction de Zeyluna AI est suspendue.
                Les tâches d’arrière-plan isolées peuvent continuer.
              </p>
            ) : null}
            {transientError ? (
              <p className="zc-banner zc-banner--error" role="alert"
                style={owner === "human" ? { top: 92 } : undefined}>{transientError}</p>
            ) : !online ? (
              <p className="zc-banner zc-banner--error" role="status"
                style={owner === "human" ? { top: 92 } : undefined}>
                {loading ? "Connexion au service local…"
                  : "Service local indisponible : bureau affiché sans données réelles, rien n’est simulé."}
              </p>
            ) : null}

            {APPS.map(({ id }) => renderWindow(id))}

            <div className="zc-dockwrap">
              <nav className="zc-dock" aria-label="Applications de Zeyluna Computer"
                onPointerMove={onDockMove} onPointerLeave={() => setDockScales({})}>
                {APPS.map(({ id, label }) => {
                  const win = windows[id];
                  const scale = dockScales[id] ?? 1;
                  return (
                    <button key={id} type="button" data-dock-item={id} data-label={label}
                      className={`zc-dock__item${win.launching ? " zc-dock__item--launching" : ""}`}
                      aria-label={`${label}${win.open ? (win.minimized ? ", minimisée" : ", ouverte") : ""}`}
                      onClick={() => openApp(id)}>
                      <span className={`zc-dock__tile zc-dock__tile--${id}`}
                        style={win.launching ? undefined : {
                          transform: `translateY(${-(scale - 1) * 20}px) scale(${scale})`,
                        }}>
                        <AppIcon id={id} />
                      </span>
                      <span aria-hidden className={`zc-dock__dot${win.open && !win.minimized ? " zc-dock__dot--open" : win.open ? " zc-dock__dot--minimized" : ""}`} />
                    </button>
                  );
                })}
              </nav>
            </div>

            <PresenceCursor desktopRef={desktopRef}
              events={snapshot?.events ?? []}
              humanControl={owner === "human"}
              visible={panelVisible}
              reducedMotion={reducedMotion} />
          </div>

          {owner === "human" || aiActive ? (
          <div className="zc-controlbar">
            <span className="zc-controlbar__who" aria-hidden>
              {owner === "human" ? "●" : "○"}
            </span>
            <div className="zc-controlbar__text">
              <strong>{controlText}</strong>
              <small title={networkText}>{networkText}</small>
            </div>
            {owner === "human" ? (
              <button type="button" className="zc-handbtn zc-handbtn--give"
                disabled={leaseBusy} onClick={() => void giveBackControl()}>
                {leaseBusy ? "…" : "Rendre la main"}
              </button>
            ) : (
              <button type="button" className="zc-handbtn zc-handbtn--take"
                disabled={leaseBusy || !settings.allowHumanControl}
                onClick={enterFullscreen}>
                {leaseBusy ? "…" : "Prendre le relais"}
              </button>
            )}
          </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
