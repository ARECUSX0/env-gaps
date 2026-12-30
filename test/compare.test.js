import assert from "node:assert/strict";
import { test } from "node:test";
import { compare } from "../dist/compare.js";

const used = new Set(["SHARED", "NEW_B", "NEW_A"]);
const example = new Set(["SHARED", "OLD_B", "OLD_A"]);

test("compare finds each kind of gap, sorted", () => {
  assert.deepEqual(compare(used, example, new Set(["SHARED", "ONLY_IN_ENV"])), {
    missingFromExample: ["NEW_A", "NEW_B"],
    unusedInExample: ["OLD_A", "OLD_B"],
    missingFromEnv: ["OLD_A", "OLD_B"],
  });
});

test("compare skips the .env check when .env doesn't exist", () => {
  assert.deepEqual(compare(used, example, null).missingFromEnv, []);
});

test("compare treats an empty .env as missing every key", () => {
  assert.deepEqual(compare(used, example, new Set()).missingFromEnv, ["OLD_A", "OLD_B", "SHARED"]);
});

test("compare never reports built-in names as unused", () => {
  const result = compare(new Set(), new Set(["NODE_ENV", "MODE", "OLD"]), null);
  assert.deepEqual(result.unusedInExample, ["OLD"]);
});
