import type { Metadata } from "next";
import { Card } from "@/components/arc/card/card";
import { MetricCard } from "@/components/arc/metric-card/metric-card";
import { InlineMd, PageHeader, Section } from "../_components/page-parts";
import { ledger, modelRoles, summary } from "../_lib/tessera";
import { DataTable } from "../_components/data-table";
import styles from "../dashboard.module.css";

export const metadata: Metadata = { title: "Cost & models — Tessera dashboard" };

export default function Cost() {
  const l = ledger();
  const s = summary();
  const byModel = new Map<string, { model: string; calls: number; cacheHits: number; input: number; output: number; cost: number }>();
  for (const e of l.entries) {
    const m = byModel.get(e.model) ?? { model: e.model, calls: 0, cacheHits: 0, input: 0, output: 0, cost: 0 };
    m.calls += 1;
    m.cacheHits += e.cache_hit ? 1 : 0;
    m.input += e.input_tokens;
    m.output += e.output_tokens;
    m.cost += e.cost_usd;
    byModel.set(e.model, m);
  }
  const models = [...byModel.values()].map((m) => ({ ...m, tokens: m.input + m.output, costUsd: m.cost }));
  const roles = modelRoles();

  return (
    <main className={styles.page}>
      <PageHeader
        title="Cost & models"
        lede="What the run cost, from the pipeline's call ledger. Costs are estimates from public prices."
      />

      <section className={styles.kpis} aria-label="Run totals">
        <MetricCard label="Model calls" value={l.total_calls} context={`${l.cache_hits} served from cache`} />
        <MetricCard label="Input tokens" value={l.total_input_tokens} context="Sent to the models" />
        <MetricCard label="Output tokens" value={l.total_output_tokens} context="Written by the models" />
        <MetricCard label="Cost" value={Math.round(l.total_cost_usd * 100)} suffix="¢" context={`$${l.total_cost_usd.toFixed(4)} estimated`} />
        <MetricCard label="Wall time" value={Math.round(s.wall_time_s)} suffix=" s" context={`About ${Math.round(s.wall_time_s / 60)} minutes`} />
      </section>

      <Section title="By model">
        <DataTable
          rows={models}
          rowKey="model"
          caption="Calls, tokens and cost for each model"
          defaultSort={{ key: "calls", direction: "desc" }}
          minWidth={760}
          columns={[
            { key: "model", label: "Model", sortable: true, format: "nowrap" },
            { key: "calls", label: "Calls", sortable: true, numeric: true, format: "int" },
            { key: "cacheHits", label: "Cache hits", sortable: true, numeric: true, format: "int" },
            { key: "input", label: "Input tokens", sortable: true, numeric: true, format: "int" },
            { key: "output", label: "Output tokens", sortable: true, numeric: true, format: "int" },
            { key: "tokens", label: "Total tokens", sortable: true, numeric: true, format: "int" },
            { key: "costUsd", label: "Cost", sortable: true, numeric: true, format: "usd" },
          ]}
        />
      </Section>

      <div className={styles.split}>
        {[...new Set(roles.map((r) => r.model))].map((model) => (
          <Card
            key={model}
            title={model}
            description={roles.filter((r) => r.model === model).map((r) => r.role.replace(/\s*\(`[^`]+`\)/, "")).join(", ")}
            meta={`${byModel.get(model)?.calls ?? 0} calls in this run`}
          >
            <ul className={styles.list} style={{ gap: 12, marginTop: 12 }}>
              {roles
                .filter((r) => r.model === model)
                .map((r) => (
                  <li key={r.role} style={{ fontSize: "var(--text-sm)", color: "var(--text-secondary)" }}>
                    <strong style={{ fontWeight: 500, color: "var(--foreground)" }}>
                      <InlineMd>{r.role}</InlineMd>
                    </strong>
                    : <InlineMd>{r.does}</InlineMd>
                  </li>
                ))}
            </ul>
          </Card>
        ))}
      </div>
      <p className={styles.caption}>Roles come from docs/MODELS.md, section 1.</p>
    </main>
  );
}
