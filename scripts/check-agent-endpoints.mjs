// Checks the agent-facing endpoints of a running site.
// Usage: node scripts/check-agent-endpoints.mjs [base URL]   (default http://localhost:3000)
// Absolute links are checked against SITE_URL (default https://tessera.atharv.site).
const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/+$/, "");
const site = (process.env.SITE_URL ?? "https://tessera.atharv.site").replace(/\/+$/, "");
let failed = 0;

function check(name, ok, detail = "") {
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${!ok && detail ? `\n     ${detail}` : ""}`);
  if (!ok) failed++;
}

async function get(path, headers = {}) {
  const res = await fetch(base + path, { headers, redirect: "follow" });
  return { status: res.status, type: res.headers.get("content-type") ?? "", body: await res.text() };
}

const robots = await get("/robots.txt");
check("robots.txt 200", robots.status === 200, String(robots.status));
check("robots.txt Content-Signal", /^Content-Signal: .*ai-train=(yes|no)/m.test(robots.body), robots.body);
check("robots.txt Sitemap on site domain", robots.body.includes(`Sitemap: ${site}/sitemap.xml`), robots.body);

const llms = await get("/llms.txt");
check("llms.txt 200", llms.status === 200, String(llms.status));
check("llms.txt When to use section", /^## When to use$/m.test(llms.body));
check("llms.txt links on site domain only", !/vercel\.app/.test(llms.body) && llms.body.includes(`(${site}/index.md)`));

const sitemap = await get("/sitemap.xml");
check("sitemap on site domain", sitemap.status === 200 && sitemap.body.includes(`<loc>${site}</loc>`) && !/vercel\.app/.test(sitemap.body));

for (const path of ["/__agent-404-probe", "/dashboard/tasks/task_999", "/nope.md"]) {
  const r = await get(path, { Accept: "text/markdown" });
  check(`${path} markdown 404`, r.status === 404 && r.type.startsWith("text/markdown") && r.body.length >= 20 && r.body.includes("/llms.txt"), `${r.status} ${r.type} ${r.body.slice(0, 80)}`);
}

const html404 = await get("/__agent-404-probe", { Accept: "text/html" });
check("browser 404 still HTML", html404.status === 404 && html404.type.startsWith("text/html"), `${html404.status} ${html404.type}`);

const twin = await get("/dashboard", { Accept: "text/markdown" });
check("existing twin still 200 markdown", twin.status === 200 && twin.type.startsWith("text/markdown"), `${twin.status} ${twin.type}`);
const task = await get("/dashboard/tasks/task_001.md");
check("existing task twin still 200", task.status === 200 && !task.body.includes("Task not found"), String(task.status));

const home = await get("/", { Accept: "text/html" });
const levels = [...home.body.matchAll(/<h([1-6])[\s>]/g)].map((m) => +m[1]);
const skip = levels.findIndex((l, i) => i > 0 && l > Math.max(...levels.slice(0, i)) + 1);
check("homepage headings do not skip levels", skip === -1, `levels: ${levels.join(",")}`);
check("homepage canonical on site domain", home.body.includes(`href="${site}"`) && !/tessera1\.vercel\.app/.test(home.body));

console.log(failed ? `\n${failed} check(s) failed` : "\nall checks passed");
process.exit(failed ? 1 : 0);
