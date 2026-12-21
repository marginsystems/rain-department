import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PNG } from "pngjs";
import { DataUtils } from "three";

for (const {
  name,
  cells: [x, y, z],
} of JSON.parse(readFileSync("probes.json"))) {
  test(
    name + " contains finite, directional SH and seven padded volumes",
    () => {
      const buf = readFileSync(name + ".sh.bin");
      const stride = x * y * 8;
      assert.equal(buf.length, stride * (z + 2) * 7);
      for (let i = 0; i < 7; i++) {
        const base = i * stride * (z + 2);
        const slice = (j) =>
          buf.subarray(base + j * stride, base + (j + 1) * stride);
        assert.deepEqual(slice(0), slice(1));
        assert.deepEqual(slice(z), slice(z + 1));
      }
      let directional = false;
      for (let i = 0; i < buf.length; i += 2) {
        const v = DataUtils.fromHalfFloat(buf.readUInt16LE(i));
        assert(Number.isFinite(v));
        if (i >= stride * (z + 2) && Math.abs(v) > 0.001) directional = true;
      }
      assert(directional);
    },
  );
}
test("rain hits CRT, desktop, and open floor", () => {
  const hits = readFileSync("rain.bin");
  assert.equal(hits.length, 512 * 384 * 2);
  function at(x, z) {
    const u = Math.floor((x / 2.36 + 0.5) * 512),
      v = Math.floor(((z + 0.38) / 1.69) * 384);
    return hits.readUInt16LE(2 * (v * 512 + u));
  }
  assert.equal(at(-0.1, -0.18), 1193);
  assert.equal(at(0.46, 0.34), 758);
  assert.equal(at(0, 1.25), 0);
});
test("cloud and receiver maps carry both density and light data", () => {
  const cloud = readFileSync("anvil.bin");
  assert.equal(cloud.length, 288 * 96 * 288 * 2);
  for (const name of ["desk", "floor", "partition"]) {
    const { data } = PNG.sync.read(readFileSync(name + ".png"));
    for (const channel of [0, 1, 2])
      assert(data.some((v, i) => i % 4 === channel && v > 15 && v < 250));
  }
  assert(cloud.some((v, i) => i % 2 === 1 && v > 120 && cloud[i - 1] > 0));
});
