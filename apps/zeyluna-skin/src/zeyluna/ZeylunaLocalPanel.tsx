/* Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. */
import { useEffect, useState } from "react";
import { zeylunaApi } from "./adapter";

type AnyRecord = Record<string, any>;

const card: React.CSSProperties = {
  display: "grid", gap: 6, padding: 13, minWidth: 0, boxSizing: "border-box",
  background: "var(--cursor-bg-secondary, #292929)",
  border: "1px solid var(--cursor-border-secondary, #393939)",
  borderRadius: 9
};
const muted: React.CSSProperties = { color: "var(--cursor-text-secondary, #aaa)", fontSize: 11, lineHeight: 1.45 };


export function ZeylunaLocalPanel() {
  const [status, setStatus] = useState<AnyRecord | null>(null);
  const [files, setFiles] = useState<AnyRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = async () => {
    const [s, f] = await Promise.all([
      zeylunaApi("/status").catch(() => null),
      zeylunaApi("/files").catch(() => ({ files: [] }))
    ]);
    const nextStatus = s?.status ?? s;
    setStatus(nextStatus);
    setFiles(Array.isArray(f?.files) ? f.files : []);
    setError(s ? null : "Service local indisponible.");
  };

  useEffect(() => { void load(); }, []);

  const toggleModule = async (name: string, enabled: boolean) => {
    setBusy(name);
    try {
      await zeylunaApi("/module", {
        module: name,
        action: enabled ? "deactivate" : "activate",
        explicit: true
      });
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(null);
    }
  };


  const modules: [string, AnyRecord][] = status?.modules ? Object.entries(status.modules) : [];
  const moduleLabels: Record<string, string> = {
    "hyperon": "Raisonnement logique",
    "ai-scientist": "Recherche expérimentale",
    "darwin-godel": "Évaluation de variantes",
    "group-evolving": "Base de connaissances partagée",
    "alien": "Simulation"
  };

  return (
    <div style={{ display: "grid", gap: 16, minWidth: 0 }}>
      {error ? <p role="status" style={{ ...muted, margin: 0 }}>{error}</p> : null}

      <section style={card} aria-label="Intelligence locale">
        <strong>Intelligence locale</strong>
        <span>Exécution locale. Aucun choix de modèle requis.</span>
        <span style={muted}>
          Stockage requis : environ 20 Go. Configuration recommandée : 32 Go de mémoire ou plus.
          État : non installé. Installation sur demande explicite uniquement.
        </span>
        <span style={muted}>Aucun compte requis. Aucune clé d’accès requise.</span>
      </section>

      <section style={card} aria-label="Corps et ordinateur complet">
        <strong>Corps et ordinateur complet</strong>
        <span>{status?.body?.active
          ? "Corps actif. Ordinateur complet disponible."
          : "Corps inactif. Configuration initiale requise."}</span>
        <span style={muted}>
          Navigateur, bureau, fichiers, code, commandes et web, réseau
          ouvert dans l’ordinateur. Confirmation seulement pour le
          spécial ou sensible.
        </span>
        <span style={muted}>{status?.body?.sandbox ?? "Espace de travail confiné."}</span>
      </section>

      <section style={card} aria-label="Voix">
        <strong>Voix</strong>
        <span>{"Voix française féminine. Désactivée par défaut."}</span>
        <span style={muted}>Activation manuelle requise. Une confirmation vocale ne vaut pas approbation.</span>
      </section>

      <section style={card} aria-label="Mémoire">
        <strong>Mémoire</strong>
        <span>Stockage local chiffré.</span>
        <span style={muted}>Le contenu n’est pas affiché dans les réglages.</span>
      </section>

      <section style={card} aria-label="Fichiers locaux">
        <strong>Fichiers locaux</strong>
        {files.length === 0
          ? <span style={muted}>Aucun fichier accessible dans l’espace de travail local.</span>
          : <ul style={{ margin: 0, paddingLeft: 18 }}>{files.slice(0, 50).map((file) => (
              <li key={String(file.name)}>{String(file.name)}{file.size != null ? ` · ${file.size} octets` : ""}</li>
            ))}</ul>}
        <span style={muted}>Accès limité à l’espace de travail local.</span>
      </section>

      <section style={card} aria-label="MCP">
        <strong>MCP</strong>
        <span>{status?.body?.mcpServers?.length ? "Serveurs locaux déclarés. Chaque appel requiert une confirmation." : "Aucun serveur MCP actif."}</span>
        <span style={muted}>Chaque appel requiert une confirmation.</span>
      </section>

      <section style={card} aria-label="Modules">
        <strong>Modules</strong>
        {modules.length === 0
          ? <span style={muted}>Désactivés par défaut. État indisponible.</span>
          : modules.map(([name, spec]) => (
              <div key={name} style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", minWidth: 0 }}>
                <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{moduleLabels[name] ?? "Module"}<br /><span style={muted}>{spec.enabled ? "Activé" : "Désactivé"}</span></span>
                <button disabled={busy === name} onClick={() => void toggleModule(name, Boolean(spec.enabled))} type="button">
                  {spec.enabled ? "Désactiver" : "Activer"}
                </button>
              </div>
            ))}
      </section>
    </div>
  );
}
