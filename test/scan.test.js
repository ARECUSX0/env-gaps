import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { scanProject } from "../dist/scan.js";

test("scanProject finds env keys and where they are used", () => {
  const root = fileURLToPath(new URL("./fixtures/scan", import.meta.url));

  assert.deepEqual(Object.fromEntries(scanProject(root)), {
    DOT_KEY: ["src/app.ts:1", "src/app.ts:3"],
    DOUBLE_KEY: ["src/app.ts:2"],
    SINGLE_KEY: ["src/app.ts:2"],
    FIRST: ["src/app.ts:7"],
    SECOND: ["src/app.ts:8"],
    THIRD: ["src/app.ts:9"],
    OTHER_KEY: ["src/app.ts:12"],
    VITE_URL: ["src/nested/Page.vue:1"],
  });
});

test("scanProject finds every Python pattern", () => {
  const root = fileURLToPath(new URL("./fixtures/python", import.meta.url));

  assert.deepEqual(Object.fromEntries(scanProject(root)), {
    BRACKET_DOUBLE: ["app.py:3"],
    BRACKET_SINGLE: ["app.py:4"],
    GET_DOUBLE: ["app.py:6"],
    GET_SINGLE: ["app.py:7"],
    GET_DEFAULT_DOUBLE: ["app.py:8"],
    GET_DEFAULT_SINGLE: ["app.py:9"],
    GETENV_DOUBLE: ["app.py:11"],
    GETENV_SINGLE: ["app.py:12"],
    GETENV_DEFAULT_DOUBLE: ["app.py:13"],
    GETENV_DEFAULT_SINGLE: ["app.py:14"],
  });
});

test("scanProject keeps Python and JS patterns apart and skips Python folders", (t) => {
  const root = mkdtempSync(join(tmpdir(), "env-gaps-"));
  t.after(() => rmSync(root, { recursive: true }));

  const both = 'process.env.JS_KEY;\nos.getenv("PY_KEY")\nos.environ["PY_KEY"]\n';
  for (const folder of ["src", "venv", ".venv", "__pycache__"]) {
    mkdirSync(join(root, folder));
    writeFileSync(join(root, folder, "main.py"), both);
  }
  writeFileSync(join(root, "src", "main.js"), both);

  assert.deepEqual(Object.fromEntries(scanProject(root)), {
    JS_KEY: ["src/main.js:1"],
    PY_KEY: ["src/main.py:2", "src/main.py:3"],
  });
});
