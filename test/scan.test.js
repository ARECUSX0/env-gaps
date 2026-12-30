import assert from "node:assert/strict";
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
