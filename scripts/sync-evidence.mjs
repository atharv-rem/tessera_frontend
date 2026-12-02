// Copies the Batch 3 run summary from a local Tessera checkout so the landing
// page reads its numbers from the same file the pipeline wrote.
// Usage: npm run sync:evidence  (set TESSERA_REPO if the repo is not at ../Tessera)
import { copyFileSync } from "node:fs";
import { resolve } from "node:path";

const repo = resolve(process.env.TESSERA_REPO ?? "../Tessera");
const from = resolve(repo, "evidence/runs/batch3/run_summary.json");
const to = resolve("data/batch3/run_summary.json");
copyFileSync(from, to);
console.log(`Copied ${from} -> ${to}`);
