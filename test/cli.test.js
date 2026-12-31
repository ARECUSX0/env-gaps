import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const CLI = fileURLToPath(new URL("../dist/cli.js", import.meta.url));
const BASIC = fileURLToPath(new URL("./fixtures/basic", import.meta.url));

const PYTHON = fileURLToPath(new URL("./fixtures/python", import.meta.url));

const BASIC_REPORT = `Missing from .env.example (used in code):
  DB_URL
    app.js:2
  VITE_PUBLIC_URL
    src/client.ts:1

Unused in .env.example (warning only):
  OLD_KEY

Missing from .env (listed in .env.example):
  OLD_KEY
`;

const PYTHON_REPORT = `Missing from .env.example (used in code):
  GETENV_DEFAULT_SINGLE
    app.py:14

Unused in .env.example (warning only):
  OLD_KEY

Missing from .env (listed in .env.example):
  OLD_KEY
`;

function runCli(args, cwd) {
  return spawnSync(process.execPath, [CLI, ...args], { cwd, encoding: "utf8" });
}

function makeFolder(t, files) {
  const folder = mkdtempSync(join(tmpdir(), "env-gaps-"));
  t.after(() => rmSync(folder, { recursive: true }));
  for (const [name, text] of Object.entries(files)) writeFileSync(join(folder, name), text);
  return folder;
}

test("cli reports every gap and never prints a value", () => {
  const { status, stdout, stderr } = runCli([BASIC]);
  assert.equal(status, 1);
  assert.equal(stdout, BASIC_REPORT);
  assert.ok(!(stdout + stderr).includes("fake-not-a-real-secret"));
});

test("cli reports gaps in a Python project and never prints a value", () => {
  const { status, stdout, stderr } = runCli([PYTHON]);
  assert.equal(status, 1);
  assert.equal(stdout, PYTHON_REPORT);
  assert.ok(!(stdout + stderr).includes("fake-not-a-real-secret"));
});

test("cli uses the current folder by default", () => {
  assert.equal(runCli([], BASIC).stdout, BASIC_REPORT);
});

test("cli exits 1 when .env.example doesn't exist", (t) => {
  const { status, stderr } = runCli([makeFolder(t, {})]);
  assert.equal(status, 1);
  assert.match(stderr, /No \.env\.example found/);
});

test("cli exits 0 with only unused keys and no .env", (t) => {
  const { status, stdout } = runCli([makeFolder(t, { ".env.example": "OLD_KEY=\n" })]);
  assert.equal(status, 0);
  assert.match(stdout, /OLD_KEY/);
  assert.match(stdout, /No \.env found - skipped that check\./);
});
