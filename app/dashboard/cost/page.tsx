import { ActivityIcon, ArrowDownToLineIcon, ArrowUpFromLineIcon, CircleDollarSignIcon, CoinsIcon, CpuIcon, DatabaseIcon } from "lucide-react";
import type { Metadata } from "next";
import { dashboardMetadata } from "../_lib/page-metadata";
import { OpenAIIcon } from "@/components/openai-icon";
import { StatsBand } from "@/components/stats-band";
import { InlineMd, PageHeader } from "../_components/page-parts";
import { ledger, modelRoles, summary } from "../_lib/tessera";
import { DataTable } from "../_components/data-table";
import styles from "../dashboard.module.css";

export const metadata: Metadata = dashboardMetadata("/dashboard/cost", "Cost & models — Tessera dashboard");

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
    <main className={`${styles.page} ${styles.overview}`}>
      <PageHeader
        title="Cost & models"
        lede="What the run spent on AI model calls. Costs are estimates based on public prices."
      />

      <StatsBand
        label="Run totals"
        stats={[
          { label: "Model calls", value: l.total_calls, caption: `${l.cache_hits} reused from cache` },
          { label: "Input tokens", value: l.total_input_tokens, caption: "Sent to the models" },
          { label: "Output tokens", value: l.total_output_tokens, caption: "Written by the models" },
          { label: "Cost", value: Math.round(l.total_cost_usd * 100), suffix: "¢", caption: `$${l.total_cost_usd.toFixed(4)} estimated` },
          { label: "Run time", value: s.wall_time_s, suffix: "s", caption: `About ${Math.round(s.wall_time_s / 60)} minutes` },
        ]}
      />

      <section aria-label="By model">
        <h2 className={styles.sectionTitle}>By model</h2>
        <DataTable
          rows={models}
          rowKey="model"
          caption="Calls, tokens and cost for each model"
          defaultSort={{ key: "calls", direction: "desc" }}
          minWidth={1080}
          bare
          scrollOnPhone
          columns={[
            { key: "model", label: "Model", icon: <CpuIcon />, sortable: true, format: "model" },
            { key: "calls", label: "Calls", icon: <ActivityIcon />, sortable: true, numeric: true, format: "int" },
            { key: "cacheHits", label: "From cache", icon: <DatabaseIcon />, sortable: true, numeric: true, format: "int" },
            { key: "input", label: "Input tokens", icon: <ArrowDownToLineIcon />, sortable: true, numeric: true, format: "int" },
            { key: "output", label: "Output tokens", icon: <ArrowUpFromLineIcon />, sortable: true, numeric: true, format: "int" },
            { key: "tokens", label: "Total tokens", icon: <CoinsIcon />, sortable: true, numeric: true, format: "int" },
            { key: "costUsd", label: "Cost", icon: <CircleDollarSignIcon />, sortable: true, numeric: true, format: "usd" },
          ]}
        />
      </section>

      <div className={styles.modelGrid}>
        {[...new Set(roles.map((r) => r.model))].map((model) => (
          <article key={model} className={styles.modelCard}>
            <header className={styles.modelHead}>
              <h2 className={styles.modelTitle}>
                {/* Only OpenAI's models get OpenAI's mark. */}
                {model.startsWith("gpt-") ? <OpenAIIcon size={22} /> : null}
                {model}
              </h2>
              <span className={styles.modelCalls}>
                <ActivityIcon size={14} strokeWidth={2.25} aria-hidden="true" />
                {byModel.get(model)?.calls ?? 0} calls in this run
              </span>
            </header>
            <ul className={styles.modelRoles}>
              {roles
                .filter((r) => r.model === model)
                .map((r) => (
                  <li key={r.role}>
                    <strong>
                      <InlineMd>{r.role}</InlineMd>
                    </strong>
                    : <InlineMd>{r.does}</InlineMd>
                  </li>
                ))}
            </ul>
          </article>
        ))}
      </div>
    </main>
  );
}
