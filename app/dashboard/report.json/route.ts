/**
 * /dashboard/report.json: the run summary plus one entry per candidate (see
 * _lib/report.ts). Prerendered: it reads no request data.
 */
import { runReport } from "../_lib/report";

export function GET() {
  return new Response(JSON.stringify(runReport(), null, 2) + "\n", {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="tessera-report.json"',
    },
  });
}
