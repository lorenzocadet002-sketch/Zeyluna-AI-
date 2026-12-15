/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import { useEffect, useRef, useState } from "react";
import {
  clearZeylunaAnimationState,
  setZeylunaAnimationState,
  setZeylunaAnimationTransient,
  zeylunaApi,
  type ZeylunaAnimationState
} from "./adapter";
import { AnimatedReferenceBall } from "./RealisticBall";

type Phase = "required" | "downloading" | "starting" | "ready" | "failed";

interface FirstLaunchState {
  phase: Phase;
  percent: number;
  error?: string | null;
  storageGb: number;
  recommendedRamGb: number;
  doctor?: {
    storage: { freeGb: number; requiredGb: number; recommendedGb: number };
    memory: { detectedGb: number; recommendedGb: number };
    processor: { cores: number; architecture: string };
    engine: { present: boolean };
    downloader?: { present: boolean };
    localConnection: { active: boolean };
    warnings: string[];
    blockers: string[];
  };
}

export function FirstLaunch() {
  const [state, setState] = useState<FirstLaunchState | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [loadAttempted, setLoadAttempted] = useState(false);
  const openedRef = useRef(false);

  const load = async () => {
    if (location.protocol === "file:") return;
    const next = await zeylunaApi("/first-launch").catch(() => null);
    setLoadAttempted(true);
    if (next?.phase) setState(next);
  };

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 700);
    return () => window.clearInterval(timer);
  }, []);

  // Le petit avatar d'installation suit la phase réelle rapportée
  // par l'application, tout le long puis à la fin : diagnostic
  // radar, attente orbit, téléchargement progress/receiving,
  // installation Working, réussite Done, échec Blocked, blocage
  // avant téléchargement, arrêt powering-down à la fermeture.
  // Aucun accès direct au modèle.
  useEffect(() => {
    if (location.protocol === "file:" || !loadAttempted) {
      clearZeylunaAnimationState("installation");
      return;
    }
    if (dismissed) {
      clearZeylunaAnimationState("installation");
      if (!openedRef.current) {
        openedRef.current = true;
        setZeylunaAnimationTransient("waking", 1600, "installation-open");
      }
      return;
    }
    let animation: ZeylunaAnimationState = "diagnostic";
    if (state?.phase === "required") {
      animation = state.doctor?.blockers.length ? "blocked" : "waiting";
    } else if (state?.phase === "downloading") animation = "downloading";
    else if (state?.phase === "starting") animation = "installing";
    else if (state?.phase === "ready") animation = "install-success";
    else if (state?.phase === "failed") animation = "install-failed";
    if (busy && state?.phase === "required") animation = "waiting";
    setZeylunaAnimationState(animation, "installation");
  }, [busy, dismissed, loadAttempted, state]);

  useEffect(() => {
    const poweringDown = () =>
      setZeylunaAnimationState("powering-down", "installation");
    window.addEventListener("beforeunload", poweringDown);
    return () => {
      window.removeEventListener("beforeunload", poweringDown);
      clearZeylunaAnimationState("installation");
    };
  }, []);

  if (!state || dismissed) return null;
  if (state.phase === "ready" && state.percent >= 100 && !busy) {
    // Prêt : confirmation brève, fermeture par l’utilisateur.
  }

  const confirm = async () => {
    setBusy(true);
    try {
      const next = await zeylunaApi("/first-launch", {
        explicit: true,
        acceptStorage: accepted
      });
      if (next?.phase) setState(next);
    } finally {
      setBusy(false);
    }
  };

  const percent = Math.max(0, Math.min(100, state.percent ?? 0));
  const inProgress = state.phase === "downloading" || state.phase === "starting";
  const step = state.phase === "ready" ? 3 : inProgress ? 2 : 1;

  /* Configuration à sa propre place (0.14.12) : interface séparée
     plein écran, opaque, avant toute l'architecture. Ni le chat ni
     l'ordinateur ne sont visibles derrière ; ils n'apparaissent
     qu'après la configuration terminée. */
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Configuration initiale — écran séparé"
      data-first-launch-screen="separate"
      style={{
        position: "fixed", inset: 0, zIndex: 9000, display: "grid",
        placeItems: "center", overflowY: "auto",
        background: "radial-gradient(120% 90% at 15% 0%, #123524 0%, #0a1f16 42%, #060809 100%)",
        padding: "40px 48px",
        boxSizing: "border-box", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
      }}
    >
      <div
        style={{
          width: "min(1080px, 100%)", display: "grid",
          gridTemplateColumns: "minmax(280px, 1fr) minmax(420px, 560px)",
          gap: 56, alignItems: "center", boxSizing: "border-box"
        }}
      >
        <div style={{ display: "grid", gap: 22, color: "#fcfcfc" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <AnimatedReferenceBall size={56} surface="installation" />
            <div>
              <strong style={{ fontSize: 22 }}>Zeyluna AI</strong>
              <div style={{ color: "rgba(252,252,252,.65)", fontSize: 14 }}>
                Votre infrastructure. Vos modèles. Votre intelligence.
              </div>
            </div>
          </div>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: "rgba(252,252,252,.82)", maxWidth: 420 }}>
            Cette étape se déroule avant l’ouverture de l’application,
            comme la commande d’installation dans le terminal de votre
            ordinateur. Le chat et l’ordinateur apparaîtront ensuite.
          </p>
          <ol style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 12, fontSize: 14 }}>
            {["Configuration et diagnostic local", "Téléchargement des composants", "Prêt — ouverture de l’application"].map((label, index) => (
              <li key={label} style={{ display: "flex", alignItems: "center", gap: 12, color: step === index + 1 ? "#fcfcfc" : "rgba(252,252,252,.5)", fontWeight: step === index + 1 ? 650 : 400 }}>
                <span style={{
                  width: 26, height: 26, flex: "none", borderRadius: 999, display: "grid", placeItems: "center",
                  fontSize: 13, fontWeight: 700,
                  background: step > index + 1 ? "#2fbf71" : step === index + 1 ? "#fafafa" : "rgba(252,252,252,.14)",
                  color: step === index + 1 ? "#141414" : "#fcfcfc"
                }}>{step > index + 1 ? "✓" : index + 1}</span>
                {label}
              </li>
            ))}
          </ol>
        </div>
      <section
        style={{
          width: "100%", background: "rgba(24,24,24,.92)", color: "#fcfcfc",
          border: "1px solid rgba(252,252,252,.14)", borderRadius: 18,
          padding: "32px 36px", boxSizing: "border-box", display: "grid", gap: 16,
          boxShadow: "0 24px 64px rgba(0,0,0,.45)"
        }}
      >

        {state.phase === "required" || state.phase === "failed" ? (
          <>
            <h1 style={{ fontSize: 20, margin: 0, fontWeight: 600 }}>
              Configuration initiale
            </h1>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "rgba(252,252,252,.82)" }}>
              Zeyluna AI s’exécute entièrement sur votre ordinateur.
              Le premier lancement requiert le téléchargement des composants
              d’exécution locale.
            </p>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, lineHeight: 1.7 }}>
              <li>Stockage requis : environ {state.storageGb} Go.</li>
              <li>Configuration requise : {state.recommendedRamGb} Go de mémoire ou plus.</li>
              <li>Aucun compte requis. Aucune clé d’accès requise.</li>
              <li>Les données restent sur votre ordinateur.</li>
              <li>Au démarrage, un mot de passe mémoire (12 caractères minimum, aucun défaut) sera demandé à chaque lancement.</li>
            </ul>
            {state.doctor ? (
              <div
                aria-label="Diagnostic local"
                style={{
                  border: "1px solid rgba(252,252,252,.14)", borderRadius: 10,
                  padding: "12px 14px", display: "grid", gap: 6,
                  fontSize: 13, lineHeight: 1.5,
                  color: "rgba(252,252,252,.82)"
                }}
              >
                <strong style={{ color: "#fcfcfc" }}>Diagnostic local</strong>
                <span>Espace libre détecté : {state.doctor.storage.freeGb.toFixed(1)} Go.</span>
                <span>Mémoire détectée : {state.doctor.memory.detectedGb.toFixed(1)} Go.</span>
                <span>Processeur : {state.doctor.processor.cores} cœur(s), {state.doctor.processor.architecture}.</span>
                <span>Moteur d’exécution locale : {state.doctor.engine.present ? "détecté" : "non détecté"}.</span>
                <span>Composant de téléchargement : {state.doctor.downloader?.present ? "détecté" : "non détecté"}.</span>
                <span>Connexion locale : {state.doctor.localConnection.active ? "active" : "inactive"}.</span>
                {state.doctor.warnings.map((warning) => (
                  <span key={warning} style={{ color: "#ffaf38" }}>{warning}</span>
                ))}
                {state.doctor.blockers.map((blocker) => (
                  <span key={blocker} role="alert" style={{ color: "#ff6961" }}>{blocker}</span>
                ))}
              </div>
            ) : null}
            {state.phase === "failed" ? (
              <p role="alert" style={{ margin: 0, fontSize: 13, color: "#ffaf38", lineHeight: 1.5 }}>
                Le téléchargement a été interrompu. Les données déjà
                téléchargées sont conservées ; la reprise continue où elle
                s’était arrêtée.
              </p>
            ) : null}
            <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 14, lineHeight: 1.45 }}>
              <input
                type="checkbox"
                checked={accepted}
                onChange={(event) => setAccepted(event.target.checked)}
                style={{ marginTop: 3 }}
              />
              <span>
                Je confirme disposer d’environ {state.storageGb} Go d’espace
                libre et j’autorise le téléchargement.
              </span>
            </label>
            <button
              type="button"
              disabled={!accepted || busy || Boolean(state.doctor?.blockers.length)}
              onClick={() => void confirm()}
              style={{
                minHeight: 40, borderRadius: 9, border: 0, fontSize: 14,
                fontWeight: 600, cursor: accepted ? "pointer" : "default",
                background: accepted ? "#fafafa" : "rgba(252,252,252,.18)",
                color: accepted ? "#141414" : "rgba(252,252,252,.5)"
              }}
            >
              {state.phase === "failed" ? "Reprendre le téléchargement" : "Télécharger et configurer"}
            </button>
          </>
        ) : null}

        {inProgress ? (
          <>
            <h1 style={{ fontSize: 20, margin: 0, fontWeight: 600 }}>
              {state.phase === "downloading" ? "Téléchargement en cours" : "Démarrage"}
            </h1>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "rgba(252,252,252,.82)" }}>
              {state.phase === "downloading"
                ? "Composants d’exécution locale. Vous pouvez fermer cette fenêtre ; la reprise est automatique."
                : "Démarrage de l’exécution locale."}
            </p>
            <div
              role="progressbar"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              style={{ height: 8, borderRadius: 999, background: "rgba(252,252,252,.14)", overflow: "hidden" }}
            >
              <div style={{ height: "100%", width: `${percent}%`, background: "#fafafa", transition: "width .4s ease" }} />
            </div>
            <div style={{ fontSize: 13, color: "rgba(252,252,252,.6)" }}>{percent} %</div>
          </>
        ) : null}

        {state.phase === "ready" ? (
          <>
            <h1 style={{ fontSize: 20, margin: 0, fontWeight: 600 }}>Prêt</h1>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "rgba(252,252,252,.82)" }}>
              Configuration terminée. Les prochains lancements sont automatiques.
            </p>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              style={{
                minHeight: 40, borderRadius: 9, border: 0, fontSize: 14,
                fontWeight: 600, cursor: "pointer", background: "#fafafa", color: "#141414"
              }}
            >
              Ouvrir Zeyluna AI
            </button>
          </>
        ) : null}
      </section>
      </div>
    </div>
  );
}
