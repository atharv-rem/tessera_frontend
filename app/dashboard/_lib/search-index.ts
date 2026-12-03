/** What the dashboard's command palette can find: pages, tasks, and each task's files. Built at build time and served as /dashboard/search.json. */
import { NAV } from "../_components/nav";
import { candidates, packageFiles } from "./tessera";

export type SearchItem = {
  id: string;
  group: "Pages" | "Tasks" | "Files";
  label: string;
  /** Second line, and extra text to match on. */
  hint: string;
  href: string;
};

/** The tab or section of a task page that shows a package file. */
function fileHref(short: string, path: string): string {
  const base = `/dashboard/tasks/${short}`;
  if (path === "instruction.md" || path === "requirements.md") return `${base}#instruction`;
  if (path.endsWith("reference.patch")) return `${base}#patch`;
  if (path.startsWith("tests/feature/") || path.endsWith("fail_to_pass.json") || path.endsWith("pass_to_pass.json")) return `${base}#tests`;
  if (path.endsWith("validation_report.json") || path.endsWith("rejected.json")) return `${base}#gates`;
  // Dockerfile, solve.sh, grade.py, test.sh, task.toml: shipped in the download at the top of the page.
  return base;
}

export function searchIndex(): { items: SearchItem[] } {
  const all = candidates();
  const pages: SearchItem[] = [
    { id: "page:/", group: "Pages", label: "Home", hint: "Landing page", href: "/" },
    ...NAV.flatMap((g) =>
      g.items.map((i) => ({ id: `page:${i.href}`, group: "Pages" as const, label: i.label, hint: g.label, href: i.href }))
    ),
  ];
  const tasks: SearchItem[] = all.map((c) => ({
    id: `task:${c.short}`,
    group: "Tasks",
    label: `${c.short} · ${c.title}`,
    hint: `${c.status === "accepted" ? "Accepted" : "Rejected"} · ${c.module} · ${c.id}`,
    href: `/dashboard/tasks/${c.short}`,
  }));
  const files: SearchItem[] = all.flatMap((c) => {
    const paths =
      c.status === "accepted"
        ? [...packageFiles(c.id), "validation_report.json"]
        : ["requirements.md", "reference.patch", "rejected.json", "validation_report.json"];
    return paths.map((p) => ({
      id: `file:${c.short}:${p}`,
      group: "Files" as const,
      label: p,
      hint: `${c.short} · ${c.title}`,
      href: fileHref(c.short, p),
    }));
  });
  return { items: [...pages, ...tasks, ...files] };
}
