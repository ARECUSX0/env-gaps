import { readdirSync, readFileSync } from "node:fs";
import { extname, join, relative } from "node:path";

const SKIP_FOLDERS = new Set(["node_modules", ".git", "dist", "build", "coverage", ".next"]);
const EXTENSIONS = new Set([".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".vue", ".svelte"]);
export const BUILT_IN_KEYS = new Set(["NODE_ENV", "MODE", "DEV", "PROD", "BASE_URL", "SSR"]);

// Dynamic keys like process.env[name] can't be detected.
const DOT_KEY = /\b(?:process|import\.meta)\.env\.([A-Za-z_$][\w$]*)/g;
const BRACKET_KEY = /\bprocess\.env\[\s*(?:"([^"\n]+)"|'([^'\n]+)')\s*\]/g;
// Finds { A, B: renamed } = process.env, but not { A } = process.env.SOMETHING
const DESTRUCTURING = /\{([^{}]*)\}\s*=\s*process\.env\b(?!\s*(?:\?\.|\.|\[))/g;
// The key at the start of one destructured item, after any spaces or comments
const ITEM_KEY = /^(?:\s|\/\/.*|\/\*[\s\S]*?\*\/)*([A-Za-z_$][\w$]*)\s*(?:[:=\/]|$)/;

/** Returns each env key name with the "file:line" places that use it. */
export function scanProject(rootDir: string): Map<string, string[]> {
  const usages = new Map<string, string[]>();

  for (const path of findSourceFiles(rootDir)) {
    const file = relative(rootDir, path).replaceAll("\\", "/");
    const text = readFileSync(path, "utf8");

    for (const { key, index } of findKeys(text)) {
      if (BUILT_IN_KEYS.has(key)) continue;

      const line = text.slice(0, index).split("\n").length;
      const place = `${file}:${line}`;
      const places = usages.get(key) ?? [];
      if (!places.includes(place)) places.push(place);
      usages.set(key, places);
    }
  }

  return usages;
}

function findSourceFiles(folder: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_FOLDERS.has(entry.name)) files.push(...findSourceFiles(path));
    } else if (entry.isFile() && EXTENSIONS.has(extname(entry.name))) {
      files.push(path);
    }
  }
  return files;
}

function findKeys(text: string): { key: string; index: number }[] {
  const found: { key: string; index: number }[] = [];

  for (const match of text.matchAll(DOT_KEY)) {
    found.push({ key: match[1], index: match.index });
  }
  for (const match of text.matchAll(BRACKET_KEY)) {
    found.push({ key: match[1] ?? match[2], index: match.index });
  }
  for (const match of text.matchAll(DESTRUCTURING)) {
    let itemStart = match.index + 1; // skip the "{"
    for (const item of match[1].split(",")) {
      const itemMatch = item.match(ITEM_KEY);
      if (itemMatch) {
        const key = itemMatch[1];
        found.push({ key, index: itemStart + itemMatch[0].lastIndexOf(key) });
      }
      itemStart += item.length + 1; // skip the ","
    }
  }

  return found;
}
