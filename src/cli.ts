#!/usr/bin/env node
import { join } from "node:path";
import { compare } from "./compare.js";
import { readEnvKeys } from "./envfile.js";
import { scanProject } from "./scan.js";

const folder = process.argv[2] ?? ".";
const exampleKeys = readEnvKeys(join(folder, ".env.example"));

if (exampleKeys) {
  report(exampleKeys);
} else {
  console.error(`No .env.example found in ${folder.replaceAll("\\", "/")}`);
  process.exitCode = 1;
}

function report(exampleKeys: Set<string>): void {
  const usages = scanProject(folder);
  const envKeys = readEnvKeys(join(folder, ".env"));
  const result = compare(new Set(usages.keys()), exampleKeys, envKeys);

  console.log("Missing from .env.example (used in code):");
  printKeys(result.missingFromExample, usages);

  console.log("\nUnused in .env.example (warning only):");
  printKeys(result.unusedInExample);

  console.log("\nMissing from .env (listed in .env.example):");
  if (envKeys) printKeys(result.missingFromEnv);
  else console.log("  No .env found - skipped that check.");

  if (result.missingFromExample.length > 0 || result.missingFromEnv.length > 0) {
    process.exitCode = 1;
  }
}

/** Prints key names, each followed by the places that use it (if given). */
function printKeys(keys: string[], usages?: Map<string, string[]>): void {
  if (keys.length === 0) console.log("  None");
  for (const key of keys) {
    console.log(`  ${key}`);
    for (const place of usages?.get(key) ?? []) console.log(`    ${place}`);
  }
}
