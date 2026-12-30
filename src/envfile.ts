import { existsSync, readFileSync } from "node:fs";

const KEY_LINE = /^\s*(?:export\s+)?([\w.-]+)\s*=\s*(["'`]?)/;

/** Returns only the key names in an env file, or null if the file doesn't exist. */
export function readEnvKeys(path: string): Set<string> | null {
  if (!existsSync(path)) return null;

  const keys = new Set<string>();
  const lines = readFileSync(path, "utf8").split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(KEY_LINE);
    if (!match) continue; // blank line, comment, or not KEY=value

    const [start, key, quote] = match;
    keys.add(key);

    // Skip the rest of a multi-line quoted value, so part of a secret is never mistaken for a key.
    if (quote && !lines[i].slice(start.length).includes(quote)) {
      const end = lines.findIndex((line, index) => index > i && line.includes(quote));
      if (end !== -1) i = end;
    }
  }

  return keys;
}
