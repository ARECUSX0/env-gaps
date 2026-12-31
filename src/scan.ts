import { readdirSync, readFileSync } from "node:fs";
import { extname, join, relative } from "node:path";

const SKIP_FOLDERS = new Set([
  "node_modules", ".git", "dist", "build", "coverage", ".next",
  "venv", ".venv", "__pycache__",
]);
const JS_EXTENSIONS = new Set([".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".vue", ".svelte"]);
const PYTHON_EXTENSION = ".py";
export const BUILT_IN_KEYS = new Set(["NODE_ENV", "MODE", "DEV", "PROD", "BASE_URL", "SSR"]);

// Dynamic keys like process.env[name] can't be detected.
const DOT_KEY = /\b(?:process|import\.meta)\.env\.([A-Za-z_$][\w$]*)/g;
const BRACKET_KEY = /\bprocess\.env\[\s*(?:"([^"\n]+)"|'([^'\n]+)')\s*\]/g;
// Finds { A, B: renamed } = process.env, but not { A } = process.env.SOMETHING
const DESTRUCTURING = /\{([^{}]*)\}\s*=\s*process\.env\b(?!\s*(?:\?\.|\.|\[))/g;
// The key at the start of one destructured item, after any spaces or comments
const ITEM_KEY = /^(?:\s|\/\/.*|\/\*[\s\S]*?\*\/)*([A-Za-z_$][\w$]*)\s*(?:[:=\/]|$)/;

// Python: os.environ["KEY"]
const PY_BRACKET_KEY = /\bos\.environ\[\s*(?:"([^"\n]+)"|'([^'\n]+)')\s*\]/g;
// Python: os.environ.get("KEY") and os.getenv("KEY"), with or without a default
const PY_CALL_KEY = /\bos\.(?:environ\.get|getenv)\(\s*(?:"([^"\n]+)"|'([^'\n]+)')\s*[,)]/g;

/** Returns each env key name with the "file:line" places that use it. */
export function scanProject(rootDir: string): Map<string, string[]> {
  const usages = new Map<string, string[]>();

  for (const path of findSourceFiles(rootDir)) {
    const file = relative(rootDir, path).replaceAll("\\", "/");
    const text = readFileSync(path, "utf8");

    const found = extname(path) === PYTHON_EXTENSION ? findPythonKeys(text) : findJsKeys(text);
    found.sort((a, b) => a.index - b.index); // list places in line order
    for (const { key, index } of found) {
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
    } else if (entry.isFile() && isSourceFile(entry.name)) {
      files.push(path);
    }
  }
  return files;
}

function isSourceFile(name: string): boolean {
  const extension = extname(name);
  return JS_EXTENSIONS.has(extension) || extension === PYTHON_EXTENSION;
}

interface FoundKey {
  key: string;
  index: number;
}

function findPythonKeys(text: string): FoundKey[] {
  const matches = [...text.matchAll(PY_BRACKET_KEY), ...text.matchAll(PY_CALL_KEY)];
  return matches.map((match) => ({ key: match[1] ?? match[2], index: match.index }));
}

function findJsKeys(text: string): FoundKey[] {
  const found: FoundKey[] = [];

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
