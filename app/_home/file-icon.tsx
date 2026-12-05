import { createFileTreeIconResolver, getBuiltInSpriteSheet } from "@pierre/trees";
import { repoFiles, repoTreeOptions } from "./repo-tree-options";

/*
 * The tree's own file icon, for use outside its shadow root (the editor tabs).
 * Each icon's symbol is copied out of the library's sprite sheet, so nothing
 * depends on ids shared with the tree.
 *
 * The icons are resolved on the server (repoFileIcons, called from the page)
 * for the few files the window holds, and only those reach the browser: the
 * resolver and the whole sprite sheet would be about 16 kB of gzipped JS.
 */

/** One icon: its viewBox, inner SVG and colour. */
type Icon = { viewBox: string; body: string; color: string };
/** The window's icons, each stored once, and which one each file uses. */
export type RepoFileIcons = { icons: Record<string, Icon>; byPath: Record<string, string> };

/* The library's icon colours (light, dark), for the file types in the repo. */
const COLORS: Record<string, string> = {
  bash: "light-dark(#199f43, #5ecc71)",
  docker: "light-dark(#1a85d4, #69b1ff)",
  git: "light-dark(#ff8c5b, #d5512f)",
  json: "light-dark(#d47628, #ffa359)",
  markdown: "light-dark(#199f43, #5ecc71)",
  python: "light-dark(#1a85d4, #69b1ff)",
  yml: "light-dark(#d52c36, #ff6762)",
};
const GRAY = "light-dark(#84848a, #adadb1)";

/** Server only: the icon of every file in the window. */
export function repoFileIcons(): RepoFileIcons {
  const resolver = createFileTreeIconResolver(repoTreeOptions.icons);
  const sprite = getBuiltInSpriteSheet("complete");
  const out: RepoFileIcons = { icons: {}, byPath: {} };
  for (const path of Object.keys(repoFiles)) {
    const icon = resolver.resolveIcon("file-tree-icon-file", path);
    const color = COLORS[("token" in icon && icon.token) || ""] ?? GRAY;
    const key = `${icon.name} ${color}`;
    if (!(key in out.icons)) {
      const symbol = sprite.match(new RegExp(`<symbol id="${icon.name}" viewBox="([^"]+)"[^>]*>([\\s\\S]*?)</symbol>`));
      if (!symbol) continue;
      out.icons[key] = { viewBox: symbol[1], body: symbol[2], color };
    }
    out.byPath[path] = key;
  }
  return out;
}
