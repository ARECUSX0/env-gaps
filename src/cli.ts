#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs, styleText } from "node:util";
import { compare } from "./compare.js";
import { readEnvKeys } from "./envfile.js";
import { scanProject } from "./scan.js";

const HELP = `Usage: env-gaps [folder] [flags]

Compares the env keys used in your code with .env.example and .env.
Checks the current folder if you don't give one.

Flags:
  --json     Print the result as JSON
  --help     Show this help
  --version  Show the version

Exit codes:
  0  No errors (unused keys are only warnings)
  1  Keys are missing, .env.example was not found, or a flag is wrong`;

type Colour = "red" | "yellow" | "green";

// Checked here because styleText doesn't check it on older Node versions.
const useColour = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR;

process.exitCode = main();

/** Runs the command and returns the exit code. */
function main(): number {
  const args = readArgs();
  if (!args) return 1;

  if (args.values.help) {
    console.log(HELP);
    return 0;
  }
  if (args.values.version) {
    console.log(readVersion());
    return 0;
  }

  const folder = args.positionals[0] ?? ".";
  const exampleKeys = readEnvKeys(join(folder, ".env.example"));
  if (!exampleKeys) {
    console.error(`No .env.example found in ${folder.replaceAll("\\", "/")}`);
    return 1;
  }

  const usages = scanProject(folder);
  const envKeys = readEnvKeys(join(folder, ".env"));
  const envFileFound = envKeys !== null;
  const result = compare(new Set(usages.keys()), exampleKeys, envKeys);
  const { missingFromExample, unusedInExample, missingFromEnv } = result;
  const hasErrors = missingFromExample.length > 0 || missingFromEnv.length > 0;

  if (args.values.json) {
    console.log(JSON.stringify({ ...result, envFileFound }, null, 2));
    return hasErrors ? 1 : 0;
  }

  console.log("Missing from .env.example (used in code):");
  printKeys(missingFromExample, "red", usages);

  console.log("\nUnused in .env.example (warning only):");
  printKeys(unusedInExample, "yellow");

  console.log("\nMissing from .env (listed in .env.example):");
  if (envFileFound) printKeys(missingFromEnv, "red");
  else console.log("  No .env found - skipped that check.");

  if (!hasErrors && unusedInExample.length === 0) {
    console.log(`\n${paint("green", "All good")}`);
  }
  return hasErrors ? 1 : 0;
}

/** Reads the command line, or prints a short error and returns null if a flag is wrong. */
function readArgs() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        json: { type: "boolean" },
        help: { type: "boolean" },
        version: { type: "boolean" },
      },
    });
  } catch (error) {
    // Node's message starts with "Unknown option '--x'", then adds advice we don't need.
    const [reason] = (error as Error).message.split(". ");
    console.error(`${reason}\nRun "env-gaps --help" to see the flags.`);
    return null;
  }
}

function readVersion(): string {
  const path = new URL("../package.json", import.meta.url);
  return JSON.parse(readFileSync(path, "utf8")).version;
}

/** Prints key names, each followed by the places that use it (if given). */
function printKeys(keys: string[], colour: Colour, usages?: Map<string, string[]>): void {
  if (keys.length === 0) console.log(`  ${paint("green", "None")}`);
  for (const key of keys) {
    console.log(`  ${paint(colour, key)}`);
    for (const place of usages?.get(key) ?? []) console.log(`    ${place}`);
  }
}

function paint(colour: Colour, text: string): string {
  // validateStream: false turns off styleText's own check, so only useColour decides.
  return useColour ? styleText(colour, text, { validateStream: false }) : text;
}
