import { createFileTreeIconResolver, getBuiltInSpriteSheet } from "@pierre/trees";
import { repoTreeOptions } from "./repo-tree-options";

/*
 * The tree's own file icon, for use outside its shadow root (the editor tabs).
 * Each icon's symbol is copied out of the library's sprite sheet, so nothing
 * depends on ids shared with the tree.
 */

const resolver = createFileTreeIconResolver(repoTreeOptions.icons);
const sprite = getBuiltInSpriteSheet("complete");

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

export function FileIcon({ path, className }: { path: string; className?: string }) {
  const icon = resolver.resolveIcon("file-tree-icon-file", path);
  const symbol = sprite.match(new RegExp(`<symbol id="${icon.name}" viewBox="([^"]+)"[^>]*>([\\s\\S]*?)</symbol>`));
  if (!symbol) return null;
  return (
    <svg
      aria-hidden
      viewBox={symbol[1]}
      fill="currentColor"
      className={className}
      style={{ color: COLORS[("token" in icon && icon.token) || ""] ?? GRAY }}
      dangerouslySetInnerHTML={{ __html: symbol[2] }}
    />
  );
}
