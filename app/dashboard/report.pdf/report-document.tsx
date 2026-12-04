/** The PDF layout of the run report, styled after the dashboard's Overview page. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Document, Page, Path, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import { plainReason } from "../_lib/reasons";
import type { runReport } from "../_lib/report";
import { candidates, funnel, shortId } from "../_lib/tessera";
import { Bars, Donut } from "./charts";
import { color } from "./theme";

const s = StyleSheet.create({
  page: { paddingTop: 34, paddingBottom: 58, paddingHorizontal: 36, fontFamily: "Figtree", fontSize: 9, color: color.ink },
  brandRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingBottom: 12, borderBottomWidth: 1, borderColor: color.border },
  brand: { flexDirection: "row", alignItems: "center", gap: 7 },
  brandName: { fontFamily: "Cal Sans", fontSize: 13 },
  title: { fontFamily: "Cal Sans", fontSize: 25, lineHeight: 1.2 },
  heading: { fontFamily: "Cal Sans", fontSize: 19, lineHeight: 1.2 },
  lede: { fontSize: 10.5, color: color.secondary, marginTop: 5 },
  card: { borderWidth: 1, borderColor: color.border, borderRadius: 8 },
  cardHead: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: color.border },
  cardTitle: { fontSize: 10.5, fontWeight: 600 },
  count: { fontSize: 7.5, fontWeight: 500, color: color.secondary, backgroundColor: color.surface, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1.5 },
  stats: { flexDirection: "row", marginTop: 18 },
  stat: { flex: 1, padding: 11, borderColor: color.border },
  statValue: { fontFamily: "Cal Sans", fontSize: 21, lineHeight: 1.15 },
  statSuffix: { fontSize: 11, color: color.muted },
  statLabel: { fontSize: 8.5, fontWeight: 600, marginTop: 3 },
  caption: { fontSize: 7.5, color: color.muted, marginTop: 1.5, lineHeight: 1.3 },
  row: { flexDirection: "row", alignItems: "center", gap: 11, paddingHorizontal: 12, paddingVertical: 9, borderColor: color.border },
  taskId: { width: 28, height: 28, borderWidth: 1, borderColor: color.border, borderRadius: 5, backgroundColor: color.surface, alignItems: "center", justifyContent: "center" },
  mono: { fontFamily: "Geist Mono", fontSize: 7.5 },
  pill: { fontSize: 7.5, fontWeight: 600, borderRadius: 5, paddingHorizontal: 7, paddingVertical: 2.5 },
  footer: { position: "absolute", left: 36, right: 36, bottom: 24, flexDirection: "row", justifyContent: "space-between", paddingTop: 8, borderTopWidth: 1, borderColor: color.border, fontSize: 7.5, color: color.muted },
});

const count = (n: number) => n.toLocaleString("en-US");

/** Cal Sans sets words very close, so its spaces are drawn larger, as the dashboard's word-spacing does. */
function spaced(text: string, size: number) {
  return text.split(" ").flatMap((word, i) => (i ? [<Text key={i} style={{ letterSpacing: size * 0.07 }}> </Text>, word] : [word]));
}

function Logo() {
  const svg = readFileSync(join(process.cwd(), "public", "logo.svg"), "utf8");
  return (
    <Svg width={12} height={13} viewBox="0 0 34 37">
      {[...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map(([, d]) => (
        <Path key={d} d={d} fill={color.brand} />
      ))}
    </Svg>
  );
}

function Frame({ date, children }: { date: string; children: React.ReactNode }) {
  return (
    <Page size="A4" style={s.page}>
      <View style={[s.brandRow, { marginBottom: 20 }]} fixed>
        <View style={s.brand}>
          <Logo />
          <Text style={s.brandName}>tessera</Text>
        </View>
        <Text style={{ fontSize: 8.5, color: color.muted }}>Run report · {date}</Text>
      </View>
      {children}
      <View style={s.footer} fixed>
        <Text>Every number comes from the run’s evidence files.</Text>
        <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
      </View>
    </Page>
  );
}

function Pill({ good, children }: { good: boolean; children: React.ReactNode }) {
  return (
    <Text style={[s.pill, good ? { color: color.goodText, backgroundColor: color.goodTint } : { color: color.badText, backgroundColor: color.badTint }]}>
      {children}
    </Text>
  );
}

function Card({ title, badge, children, style }: { title: string; badge?: number; children: React.ReactNode; style?: { marginTop?: number; width?: number; flex?: number } }) {
  return (
    <View style={[s.card, style ?? {}]}>
      <View style={s.cardHead} wrap={false} minPresenceAhead={50}>
        <Text style={s.cardTitle}>{title}</Text>
        {badge === undefined ? null : <Text style={s.count}>{badge}</Text>}
      </View>
      {children}
    </View>
  );
}

function TaskRow({ id, title, sub, mono, meta, first }: { id: string; title: string; sub: string; mono?: boolean; meta: React.ReactNode; first: boolean }) {
  return (
    <View style={[s.row, { borderTopWidth: first ? 0 : 1 }]} wrap={false}>
      <View style={s.taskId}>
        <Text style={[s.mono, { fontWeight: 600, color: color.secondary }]}>{shortId(id).replace(/^task_/, "")}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 9.5, fontWeight: 500 }}>{title}</Text>
        <Text style={[mono ? s.mono : { fontSize: 8.5 }, { color: color.muted, marginTop: 2 }]}>{sub}</Text>
      </View>
      {meta}
    </View>
  );
}

/** Shorter names for the funnel's stages, so they fit under the bars. */
const STAGE: Record<string, string> = { all: "Written", pre: "Precheck", g1g6: "Tests", harbor: "Harbor", n1: "New to Click", g7: "Solved" };

/** Plainer wording for the claims named in data/claims.json. The rest are used as written. */
const PLAIN_CLAIM: Record<string, string> = {
  mutants: "Planted bugs caught",
  mutation_rate: "Bug catch rate",
  nop: "Harbor: doing nothing scores 0",
  oracle: "Harbor: the right answer scores 1",
  regressions: "Click’s own tests still pass",
  novel: "New to Click",
  distinct: "No two tasks overlap",
  g7: "Solved blind on the first try",
  pipeline_tests: "Our pipeline tests passed",
  manual_edits: "Hand edits to the tasks",
  wall_time: "Run time (seconds)",
  harbor_both: "Passed both Harbor checks",
  repaired: "Accepted after an automatic repair",
};

/** Plainer wording for two reasons from _lib/reasons.ts. Any other reason is used as written there. */
const PLAIN_REASON: Record<string, string> = {
  "Portfolio quota: remaining slots needed for multi-module tasks.": "Too narrow. The places left were for tasks that span more of the code.",
  "Solver returned empty patch — rejected instead of guessed.": "The test solver produced no code, so we did not accept the task.",
};

function claimValue(id: string, v: string | number | boolean | null) {
  if (v === null) return "Not found";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (id === "cost") return `$${v}`;
  return typeof v === "number" ? count(v) : v;
}

export function ReportDocument({ report, created }: { report: ReturnType<typeof runReport>; created: Date }) {
  const { run, tasks, claims_audit: audit } = report;
  const all = candidates();
  const accepted = tasks.filter((t) => t.accepted);
  const rejected = all.filter((c) => c.status === "rejected");
  const harborOk = accepted.filter((t) => t.harbor?.nop === 0 && t.harbor?.oracle === 1).length;
  const solved = accepted.filter((t) => t.blind_solve?.reward === 1).length;
  const matched = audit.claims.filter((c) => c.matches).length;
  const date = created.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const seconds = Math.round(run.wall_time_s);

  const stats = [
    { value: run.accepted, suffix: ` of ${run.candidates}`, label: "Accepted", caption: `${run.rejected} rejected` },
    { value: run.mutants_caught, suffix: ` of ${run.mutants_total}`, label: "Bugs caught", caption: "Planted to test the tests" },
    { value: harborOk, suffix: ` of ${run.accepted}`, label: "Harbor checks", caption: "Official runner passed" },
    { value: solved, suffix: ` of ${run.accepted}`, label: "Blind solve", caption: "Solved from instructions" },
    { value: `$${run.estimated_cost_usd.toFixed(2)}`, suffix: "", label: "Cost", caption: "Estimated model spend" },
  ];
  const checks = [
    ["Bugs caught", "We plant small bugs in each solution. Good tests catch them."],
    ["Harbor checks", "The official runner. Doing nothing must score 0. The right answer must score 1."],
    ["Blind solve", "A separate AI solves the task using only its instructions."],
  ];
  const facts = [
    ["Target", run.target],
    ["Commit", run.base_commit.slice(0, 7)],
    ["Run time", `${Math.floor(seconds / 60)} min ${seconds % 60} s`],
    ["Model calls", count(run.model_calls)],
    ["Tokens", count(run.input_tokens + run.output_tokens)],
  ];

  return (
    <Document title={`Tessera run report, ${date}`} author="Tessera" creationDate={created} modificationDate={created}>
      <Frame date={date}>
        <Text style={s.title}>{spaced(`${run.accepted} of ${run.candidates} tasks passed every check`, 25)}</Text>
        <Text style={s.lede}>
          Tessera wrote {run.candidates} coding tasks for {run.target} and rejected {run.rejected}.
        </Text>

        <View style={[s.card, s.stats]}>
          {stats.map((st, i) => (
            <View key={st.label} style={[s.stat, { borderLeftWidth: i ? 1 : 0 }]}>
              <Text style={s.statValue}>
                {st.value}
                <Text style={s.statSuffix}>{spaced(st.suffix, 11)}</Text>
              </Text>
              <Text style={s.statLabel}>{st.label}</Text>
              <Text style={s.caption}>{st.caption}</Text>
            </View>
          ))}
        </View>

        <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
          <Card title="Tasks left after each check" style={{ width: 306 }}>
            <View style={{ padding: 12 }}>
              <Bars width={280} height={104} data={funnel().map((f) => ({ label: STAGE[f.key] ?? f.label, value: f.value }))} />
            </View>
          </Card>
          <Card title="Outcome" style={{ flex: 1 }}>
            <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 10, gap: 10 }}>
              <Donut part={run.accepted} total={run.candidates} totalLabel="tasks" size={96} />
              <View style={{ flexDirection: "row", gap: 12 }}>
                {[
                  ["Accepted", run.accepted, color.blue],
                  ["Rejected", run.rejected, color.lightBlue],
                ].map(([name, n, fill]) => (
                  <View key={name} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                    <View style={{ width: 6, height: 6, borderRadius: 1.5, backgroundColor: String(fill) }} />
                    <Text style={{ fontSize: 7.5, color: color.secondary }}>
                      {name} {n}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          </Card>
        </View>

        <Card title="What the checks mean" style={{ marginTop: 12 }}>
          <View style={{ flexDirection: "row" }}>
            {checks.map(([name, text], i) => (
              <View key={name} style={{ flex: 1, padding: 12, borderLeftWidth: i ? 1 : 0, borderColor: color.border }}>
                <Text style={{ fontSize: 8.5, fontWeight: 600 }}>{name}</Text>
                <Text style={{ fontSize: 8.5, color: color.secondary, marginTop: 3, lineHeight: 1.4 }}>{text}</Text>
              </View>
            ))}
          </View>
        </Card>

        <View style={{ flexDirection: "row", marginTop: 12, backgroundColor: color.surface, borderRadius: 8, padding: 12 }}>
          {facts.map(([name, value]) => (
            <View key={name} style={{ flexGrow: name === "Target" ? 1.5 : 1, flexBasis: 0 }}>
              <Text style={{ fontSize: 7.5, color: color.muted }}>{name}</Text>
              <Text style={[s.mono, { marginTop: 3 }]}>{value}</Text>
            </View>
          ))}
        </View>
      </Frame>

      <Frame date={date}>
        <Text style={s.heading}>Tasks</Text>
        <Text style={s.lede}>What passed, and why the rest did not.</Text>

        <Card title="Accepted" badge={accepted.length} style={{ marginTop: 16 }}>
          {accepted.map((t, i) => (
            <TaskRow
              key={t.task_id}
              first={!i}
              id={t.task_id}
              title={t.title}
              sub={t.module}
              mono
              meta={
                t.mutants ? (
                  <Text style={{ fontSize: 8, color: color.muted }}>
                    <Text style={{ color: color.ink, fontWeight: 600 }}>{t.mutants.killed}</Text>/{t.mutants.total} bugs caught
                  </Text>
                ) : null
              }
            />
          ))}
        </Card>

        <Card title="Rejected" badge={rejected.length} style={{ marginTop: 12 }}>
          {rejected.map((c, i) => {
            const reason = plainReason(c);
            return (
              <TaskRow
                key={c.id}
                first={!i}
                id={c.id}
                title={c.title}
                sub={(reason && (PLAIN_REASON[reason.brief] ?? reason.brief)) ?? c.reason ?? "No reason recorded."}
                meta={<Pill good={false}>{reason?.tag ?? "Rejected"}</Pill>}
              />
            );
          })}
        </Card>
      </Frame>

      <Frame date={date}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={s.heading}>{spaced("Claims audit", 19)}</Text>
          <Pill good={audit.all_match}>
            {matched} of {audit.claims.length} match
          </Pill>
        </View>
        <Text style={s.lede}>We recompute every headline number from the run files.</Text>

        <View style={[s.card, { marginTop: 16 }]}>
          <View style={[s.row, { paddingVertical: 7, backgroundColor: color.surface, borderTopLeftRadius: 7, borderTopRightRadius: 7, borderBottomWidth: 1 }]} fixed>
            {["Claim", "Stated", "Recomputed", "Result"].map((h, i) => (
              <Text key={h} style={[{ fontSize: 7.5, fontWeight: 600, color: color.secondary }, i ? { width: i === 3 ? 56 : 80 } : { flex: 1 }]}>
                {h}
              </Text>
            ))}
          </View>
          {audit.claims.map((c, i) => (
            <View key={c.id} style={[s.row, { paddingVertical: 6.5, borderTopWidth: i ? 1 : 0 }]} wrap={false}>
              <Text style={{ flex: 1 }}>{PLAIN_CLAIM[c.id] ?? c.claim}</Text>
              <Text style={[s.mono, { width: 80, color: color.muted }]}>{claimValue(c.id, c.stated)}</Text>
              <Text style={[s.mono, { width: 80 }]}>{claimValue(c.id, c.recomputed)}</Text>
              <View style={{ width: 56, alignItems: "flex-start" }}>
                <Pill good={c.matches}>{c.matches ? "Match" : "Differs"}</Pill>
              </View>
            </View>
          ))}
        </View>
      </Frame>
    </Document>
  );
}
