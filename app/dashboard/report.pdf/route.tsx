/**
 * /dashboard/report.pdf: the same run report as report.json, laid out for
 * reading. Prerendered: it reads no request data.
 */
import { renderToBuffer } from "@react-pdf/renderer";
import { cacheLife } from "next/cache";
import { runReport } from "../_lib/report";
import { ReportDocument } from "./report-document";

async function pdf() {
  "use cache";
  cacheLife("max");
  const report = runReport();
  // The PDF is dated by the run, "2026-12-01__10-07-37", not by the build.
  const created = new Date(`${report.run.run_id.slice(0, 10)}T00:00:00Z`);
  return new Uint8Array(await renderToBuffer(<ReportDocument report={report} created={created} />));
}

export async function GET() {
  return new Response(await pdf(), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="tessera-report.pdf"',
    },
  });
}
