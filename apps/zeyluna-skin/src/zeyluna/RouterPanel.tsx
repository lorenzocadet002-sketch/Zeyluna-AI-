/* Zeyluna AI contributors, 2026. Router section restored in the friend's
   visual interface, fed by the real backend model RPC. Routing rules:
   your own API keys or local models only — no personal subscription,
   OAuth or provider CLI is ever offered here. */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  connectModel,
  disconnectModel,
  listModelCatalog,
  listModelCredentials,
  probeLocalModels,
  setDefaultModel,
} from "./adapter";

type AnyRecord = Record<string, any>;

const inputStyle = {
  width: "100%",
  padding: "8px 10px",
  borderRadius: 10,
  border: "1px solid rgba(255,255,255,0.16)",
  background: "rgba(255,255,255,0.04)",
  color: "inherit",
} as const;

export function ZeylunaRouterPanel() {
  const [catalog, setCatalog] = useState<AnyRecord[] | null>(null);
  const [credentials, setCredentials] = useState<AnyRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [provider, setProvider] = useState("");
  const [modelId, setModelId] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [baseUrl, setBaseUrl] = useState("http://host.docker.internal:11434/v1");
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const [entries, creds] = await Promise.all([listModelCatalog(), listModelCredentials()]);
    setCatalog(entries);
    setCredentials(creds);
  }, []);

  useEffect(() => {
    let active = true;
    refresh().catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : String(reason));
    });
    return () => {
      active = false;
    };
  }, [refresh]);

  const providers = useMemo(() => {
    const byId = new Map<string, AnyRecord[]>();
    for (const entry of catalog ?? []) {
      const auth = String(entry.auth ?? "");
      if (auth === "oauth" || auth === "cli") continue;
      if (entry.managed || entry.creditOfferingId) continue;
      const id = String(entry.provider ?? "");
      if (!id) continue;
      byId.set(id, [...(byId.get(id) ?? []), entry]);
    }
    return [...byId.entries()]
      .map(([id, entries]) => ({
        id,
        name: String(entries[0]?.providerName ?? id),
        entries,
        compatible: id === "openai-compatible" || entries.some((e) => e.endpointPresets),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [catalog]);

  const selected = providers.find((entry) => entry.id === provider) ?? providers[0];
  const visibleCredentials = credentials.filter(
    (cred) => cred.authKind === "api_key" || cred.authKind === "openai_compatible" || !cred.authKind,
  );

  const run = async (action: () => Promise<void>, done: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
      await refresh();
      setNotice(done);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  };

  if (catalog == null && error == null)
    return (
      <div className="sand-router-section">
        <p>Loading router…</p>
      </div>
    );

  return (
    <div className="sand-router-section" data-testid="zeyluna-router">
      <p style={{ opacity: 0.85, marginTop: 0 }}>
        Your infrastructure. Your models. Your intelligence. Connect your own API keys or a local
        model — no imposed cloud, no personal subscription sign-in.
      </p>
      {error ? (
        <p role="alert" style={{ color: "#ff8a8a" }}>
          {error}
        </p>
      ) : null}
      {notice ? <p role="status">{notice}</p> : null}

      <h3>Connections</h3>
      {visibleCredentials.length === 0 ? (
        <p style={{ opacity: 0.8 }}>No model connected yet. Add your API key or local model below.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 8 }}>
          {visibleCredentials.map((cred) => (
            <li
              key={String(cred.id)}
              style={{
                border: "1px solid rgba(255,255,255,0.14)",
                borderRadius: 12,
                padding: "10px 12px",
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                alignItems: "center",
              }}
            >
              <span>
                <strong>{String(cred.label ?? cred.provider)}</strong>
                <br />
                <small style={{ opacity: 0.75 }}>
                  {String(cred.provider)}
                  {cred.modelId ? ` · ${String(cred.modelId)}` : ""}
                  {cred.baseUrl ? ` · ${String(cred.baseUrl)}` : ""}
                  {cred.isDefault ? " · Default" : ""}
                </small>
              </span>
              <span style={{ display: "flex", gap: 8 }}>
                {!cred.isDefault && cred.modelId ? (
                  <button
                    disabled={busy}
                    onClick={() =>
                      void run(
                        () => setDefaultModel(String(cred.provider), String(cred.modelId)),
                        "Default model updated.",
                      )
                    }
                    type="button"
                  >
                    Make default
                  </button>
                ) : null}
                <button
                  disabled={busy}
                  onClick={() =>
                    void run(
                      () => disconnectModel(String(cred.provider), String(cred.id)),
                      "Connection removed.",
                    )
                  }
                  type="button"
                >
                  Disconnect
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <h3>Add a model</h3>
      <div style={{ display: "grid", gap: 10 }}>
        <label>
          Provider
          <select
            onChange={(event) => {
              setProvider(event.target.value);
              setModelId("");
            }}
            style={inputStyle}
            value={selected?.id ?? ""}
          >
            {providers.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.name}
              </option>
            ))}
          </select>
        </label>
        {selected?.compatible ? (
          <label>
            Endpoint URL (local model)
            <input
              onChange={(event) => setBaseUrl(event.target.value)}
              placeholder="http://host.docker.internal:11434/v1"
              style={inputStyle}
              value={baseUrl}
            />
          </label>
        ) : null}
        <label>
          Model
          {selected && selected.entries.length > 1 ? (
            <select
              onChange={(event) => setModelId(event.target.value)}
              style={inputStyle}
              value={modelId || String(selected.entries[0]?.id ?? "")}
            >
              {selected.entries.map((entry) => (
                <option key={String(entry.id)} value={String(entry.id)}>
                  {String(entry.label ?? entry.id)}
                </option>
              ))}
            </select>
          ) : (
            <input
              onChange={(event) => setModelId(event.target.value)}
              placeholder="Model id"
              style={inputStyle}
              value={modelId}
            />
          )}
        </label>
        <label>
          API key{selected?.compatible ? " (optional for a local model)" : ""}
          <input
            autoComplete="off"
            onChange={(event) => setApiKey(event.target.value)}
            placeholder="Your own API key"
            style={inputStyle}
            type="password"
            value={apiKey}
          />
        </label>
        <span style={{ display: "flex", gap: 8 }}>
          {selected?.compatible ? (
            <button
              disabled={busy || !baseUrl}
              onClick={() =>
                void run(async () => {
                  const models = await probeLocalModels(baseUrl, apiKey || undefined);
                  if (models[0]) setModelId(models[0]);
                  setNotice(
                    models.length
                      ? `Found ${models.length} model(s): ${models.slice(0, 5).join(", ")}`
                      : "No model reported by that endpoint.",
                  );
                }, "Endpoint checked.")
              }
              type="button"
            >
              Check endpoint
            </button>
          ) : null}
          <button
            disabled={busy || !selected}
            onClick={() =>
              void run(async () => {
                await connectModel({
                  provider: selected!.id,
                  apiKey: apiKey || undefined,
                  modelId: modelId || String(selected!.entries[0]?.id ?? "") || undefined,
                  baseUrl: selected!.compatible ? baseUrl : undefined,
                  makeDefault: true,
                });
                setApiKey("");
              }, "Model connected and set as default.")
            }
            type="button"
          >
            Connect
          </button>
        </span>
        <small style={{ opacity: 0.75 }}>
          Your key is sent to your own Zeyluna server and stored there. Spend and limits remain on
          your provider account; recorded usage appears in Usage &amp; Billing.
        </small>
      </div>
    </div>
  );
}
