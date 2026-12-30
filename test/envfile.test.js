import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { readEnvKeys } from "../dist/envfile.js";

// Written at test time because .gitattributes would turn a committed CRLF file into LF.
function readKeysFrom(t, text) {
  const folder = mkdtempSync(join(tmpdir(), "env-gaps-"));
  t.after(() => rmSync(folder, { recursive: true }));
  const path = join(folder, ".env");
  writeFileSync(path, text);
  return readEnvKeys(path);
}

const LINES = [
  "# comment",
  "#COMMENTED=fake",
  "",
  "PLAIN=fake",
  "export EXPORTED=fake",
  "  SPACED = fake",
  "EMPTY=",
  'QUOTED="fake=1 # not a comment"',
  "not a key line",
];
const KEYS = new Set(["PLAIN", "EXPORTED", "SPACED", "EMPTY", "QUOTED"]);

test("readEnvKeys reads LF files", (t) => {
  assert.deepEqual(readKeysFrom(t, LINES.join("\n")), KEYS);
});

test("readEnvKeys reads CRLF files", (t) => {
  assert.deepEqual(readKeysFrom(t, LINES.join("\r\n")), KEYS);
});

test("readEnvKeys finds the first key after a Windows byte order mark", (t) => {
  assert.deepEqual(readKeysFrom(t, "\uFEFFFIRST=fake"), new Set(["FIRST"]));
});

test("readEnvKeys never returns part of a multi-line value", (t) => {
  const text = 'CERT="-----BEGIN-----\nfakeSecret==\n-----END-----"\nNEXT=fake';
  assert.deepEqual(readKeysFrom(t, text), new Set(["CERT", "NEXT"]));
});

test("readEnvKeys keeps reading after a quote that is never closed", (t) => {
  assert.deepEqual(readKeysFrom(t, 'BROKEN="fake\nNEXT=fake'), new Set(["BROKEN", "NEXT"]));
});

test("readEnvKeys returns null when the file doesn't exist", () => {
  assert.equal(readEnvKeys(join(tmpdir(), "env-gaps-missing", ".env")), null);
});
