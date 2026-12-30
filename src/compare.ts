import { BUILT_IN_KEYS } from "./scan.js";

export interface Comparison {
  /** Error: used in code, not in .env.example */
  missingFromExample: string[];
  /** Warning: in .env.example, never used in code */
  unusedInExample: string[];
  /** Error: in .env.example, not in .env (always empty if .env doesn't exist) */
  missingFromEnv: string[];
}

export function compare(
  usedKeys: Set<string>,
  exampleKeys: Set<string>,
  envKeys: Set<string> | null,
): Comparison {
  return {
    missingFromExample: keysNotIn(usedKeys, exampleKeys),
    // The scanner ignores built-in names, so we can't tell if they are unused.
    unusedInExample: keysNotIn(exampleKeys, usedKeys).filter((key) => !BUILT_IN_KEYS.has(key)),
    missingFromEnv: envKeys ? keysNotIn(exampleKeys, envKeys) : [],
  };
}

function keysNotIn(keys: Set<string>, other: Set<string>): string[] {
  return [...keys].filter((key) => !other.has(key)).sort();
}
