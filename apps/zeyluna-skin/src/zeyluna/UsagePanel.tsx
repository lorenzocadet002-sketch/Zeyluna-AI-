/* Zeyluna AI contributors, 2026. Usage section restored in the friend's
   visual interface, fed by the real backend breakdown attached by the
   adapter (rpc.usage.breakdown, last 30 days). Provider limits stay on
   the provider side; unknown limits are never invented. */

type AnyRecord = Record<string, any>;

function numberLabel(value: unknown): string {
  return typeof value === "number" && Number.isFinite(value)
    ? new Intl.NumberFormat("en-US").format(value)
    : "—";
}

function costLabel(value: unknown): string {
  return typeof value === "number" && Number.isFinite(value)
    ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value)
    : "—";
}

export function ZeylunaUsagePanel({ state }: { state?: AnyRecord }) {
  const breakdown: AnyRecord | undefined = state?.summary?.zeylunaUsage;
  if (state?.status === "loading" && !breakdown)
    return (
      <div className="sand-usage-section">
        <p>Loading usage…</p>
      </div>
    );
  if (state?.status === "failed" && !breakdown)
    return (
      <div className="sand-usage-section">
        <p>Could not load usage.</p>
      </div>
    );
  if (!breakdown)
    return (
      <div className="sand-usage-section">
        <p>Usage is available once your account is connected.</p>
      </div>
    );
  const totals: AnyRecord = breakdown.totals ?? {};
  const models: AnyRecord[] = Array.isArray(breakdown.models) ? breakdown.models : [];
  const bots: AnyRecord[] = Array.isArray(breakdown.bots) ? breakdown.bots : [];
  return (
    <div className="sand-usage-section" data-testid="zeyluna-usage">
      <p style={{ opacity: 0.8, marginTop: 0 }}>
        Last 30 days, from your own infrastructure. Provider limits remain managed on the provider
        side.
      </p>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
          gap: 10,
        }}
      >
        {[
          ["Runs", numberLabel(totals.runs)],
          ["Model calls", numberLabel(totals.modelCalls)],
          ["Input tokens", numberLabel(totals.inputTokens)],
          ["Output tokens", numberLabel(totals.outputTokens)],
          ["Total tokens", numberLabel(totals.totalTokens)],
          ["Recorded cost", costLabel(totals.costUsd)],
        ].map(([label, value]) => (
          <div
            key={label}
            style={{
              border: "1px solid rgba(255,255,255,0.14)",
              borderRadius: 12,
              padding: "10px 12px",
            }}
          >
            <small style={{ opacity: 0.75 }}>{label}</small>
            <div style={{ fontSize: 18, fontWeight: 650 }}>{value}</div>
          </div>
        ))}
      </div>
      {totals.tokensPartial ? (
        <p style={{ opacity: 0.75 }}>Some calls did not report a token count.</p>
      ) : null}
      {typeof totals.unpricedCalls === "number" && totals.unpricedCalls > 0 ? (
        <p style={{ opacity: 0.75 }}>
          {numberLabel(totals.unpricedCalls)} call(s) have no recorded price and are not included in
          the cost.
        </p>
      ) : null}
      {models.length > 0 ? (
        <>
          <h3>By model</h3>
          <ul>
            {models.map((model) => (
              <li key={`${model.provider}/${model.model}`}>
                {String(model.provider)} / {String(model.model)} — {numberLabel(model.totalTokens)}{" "}
                tokens, {costLabel(model.costUsd)}
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {bots.length > 0 ? (
        <>
          <h3>By agent</h3>
          <ul>
            {bots.map((bot) => (
              <li key={String(bot.id)}>
                {String(bot.name ?? "Deleted agent")} — {numberLabel(bot.runs)} runs,{" "}
                {numberLabel(bot.totalTokens)} tokens, {costLabel(bot.costUsd)}
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {models.length === 0 && bots.length === 0 ? <p>No usage in this period yet.</p> : null}
    </div>
  );
}
