import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  rmSync,
  writeFileSync,
  readFileSync,
  mkdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

test("weather and office payloads round-trip without leaking stale motion into public builds", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "rain-pack-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, "private"));
  const files = [
    "anvil.bin",
    "rain.bin",
    "office.sh.bin",
    "d7.sh.bin",
    "private/motion.bin",
  ];
  for (const f of files) writeFileSync(join(cwd, f), f);
  const run = () =>
    execFileSync(
      process.execPath,
      [fileURLToPath(new URL("./pack.mjs", import.meta.url))],
      { cwd },
    );
  const packed = (id) =>
    gunzipSync(readFileSync(join(cwd, ".generated", id + ".bin"))).toString();
  run();
  assert.equal(packed("weather"), files.slice(0, 2).join(""));
  assert.equal(packed("office"), files.slice(2).join(""));
  rmSync(join(cwd, files[4]));
  run();
  assert.equal(packed("office"), files.slice(2, 4).join(""));
  assert(
    !readFileSync(join(cwd, ".generated", "manifest.js"), "utf8").includes(
      "motion.bin",
    ),
  );
});
