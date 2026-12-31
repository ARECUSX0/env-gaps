import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";

const CLI = fileURLToPath(new URL("../dist/cli.js", import.meta.url));
const BASIC = fileURLToPath(new URL("./fixtures/basic", import.meta.url));
const PACKAGE = new URL("../package.json", import.meta.url);

// Output is piped in tests, so this makes the CLI believe it is a terminal.
const FAKE_TERMINAL = ["--import", "data:text/javascript,process.stdout.isTTY=true"];

const ESC = "\x1b";
const red = (text) => `${ESC}[31m${text}${ESC}[39m`;
const green = (text) => `${ESC}[32m${text}${ESC}[39m`;
const yellow = (text) => `${ESC}[33m${text}${ESC}[39m`;

function runCli(args, { nodeArgs = [], noColor = "" } = {}) {
  const env = { ...process.env, NO_COLOR: noColor };
  return new Promise((resolve) => {
    execFile(process.execPath, [...nodeArgs, CLI, ...args], { env }, (error, stdout, stderr) => {
      resolve({ status: error ? error.code : 0, stdout, stderr });
    });
  });
}

function makeFolder(t, files) {
  const folder = mkdtempSync(join(tmpdir(), "env-gaps-"));
  t.after(() => rmSync(folder, { recursive: true }));
  for (const [name, text] of Object.entries(files)) writeFileSync(join(folder, name), text);
  return folder;
}

const CLEAN = { "app.js": "process.env.KEY;", ".env.example": "KEY=\n", ".env": "KEY=fake\n" };

// Each test starts a new Node process, so run a few at the same time.
describe("cli flags", { concurrency: 4 }, () => {
  test("--json prints only the result and never a value", async () => {
    const { status, stdout, stderr } = await runCli([BASIC, "--json"], { nodeArgs: FAKE_TERMINAL });
    assert.equal(status, 1);
    assert.equal(stderr, "");
    assert.ok(!stdout.includes(ESC));
    assert.ok(!stdout.includes("fake-not-a-real-secret"));
    assert.deepEqual(JSON.parse(stdout), {
      missingFromExample: ["DB_URL", "VITE_PUBLIC_URL"],
      unusedInExample: ["OLD_KEY"],
      missingFromEnv: ["OLD_KEY"],
      envFileFound: true,
    });
  });

  test("--json exits 0 with only warnings, and says when .env is missing", async (t) => {
    const { status, stdout } = await runCli(["--json", makeFolder(t, { ".env.example": "OLD=\n" })]);
    assert.equal(status, 0);
    assert.deepEqual(JSON.parse(stdout), {
      missingFromExample: [],
      unusedInExample: ["OLD"],
      missingFromEnv: [],
      envFileFound: false,
    });
  });

  test("--json keeps the missing .env.example message on stderr", async (t) => {
    const { status, stdout, stderr } = await runCli(["--json", makeFolder(t, {})]);
    assert.equal(status, 1);
    assert.equal(stdout, "");
    assert.match(stderr, /^No \.env\.example found/);
  });

  test("--help shows usage, flags and exit codes", async () => {
    const { status, stdout } = await runCli(["--help"]);
    assert.equal(status, 0);
    for (const text of ["Usage:", "--json", "--help", "--version", "Exit codes:"]) {
      assert.ok(stdout.includes(text), text);
    }
  });

  test("--version prints the version from package.json", async () => {
    const { status, stdout } = await runCli(["--version"]);
    assert.equal(status, 0);
    assert.equal(stdout, `${JSON.parse(readFileSync(PACKAGE, "utf8")).version}\n`);
  });

  test("an unknown flag prints a short error without a stack trace", async () => {
    const { status, stdout, stderr } = await runCli(["--nope"]);
    assert.equal(status, 1);
    assert.equal(stdout, "");
    assert.equal(stderr, `Unknown option '--nope'\nRun "env-gaps --help" to see the flags.\n`);
  });

  test("a terminal gets red errors and yellow warnings", async () => {
    const { stdout } = await runCli([BASIC], { nodeArgs: FAKE_TERMINAL });
    assert.ok(stdout.includes(red("DB_URL")));
    assert.ok(stdout.includes(yellow("OLD_KEY")));
    assert.ok(stdout.includes(red("OLD_KEY")));
    assert.ok(!stdout.includes("All good"));
  });

  test("a clean project gets a green None and All good", async (t) => {
    const { status, stdout } = await runCli([makeFolder(t, CLEAN)], { nodeArgs: FAKE_TERMINAL });
    assert.equal(status, 0);
    assert.ok(stdout.includes(green("None")));
    assert.ok(stdout.endsWith(`\n${green("All good")}\n`));
  });

  test("warnings alone don't print All good", async (t) => {
    const { status, stdout } = await runCli([makeFolder(t, { ".env.example": "OLD=\n" })]);
    assert.equal(status, 0);
    assert.ok(!stdout.includes("All good"));
  });

  test("NO_COLOR turns colours off in a terminal", async () => {
    const { stdout } = await runCli([BASIC], { nodeArgs: FAKE_TERMINAL, noColor: "1" });
    assert.ok(stdout.includes("DB_URL"));
    assert.ok(!stdout.includes(ESC));
  });

  test("piped output has no colours", async () => {
    const { stdout } = await runCli([BASIC]);
    assert.ok(stdout.includes("DB_URL"));
    assert.ok(!stdout.includes(ESC));
  });
});
