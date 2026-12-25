// Keep the renderer out of the critical path for showing the first HTML.
// Emit compressed game data separately so hosts need no HTTP compression.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
const out = ".generated";
mkdirSync(out, { recursive: true });
const packs = [
  ["weather", ["anvil.bin", "rain.bin"]],
  ["office", ["office.sh.bin", "d7.sh.bin"]],
];
if (existsSync("private/motion.bin")) {
  packs[1][1].push("private/motion.bin");
  if (existsSync("private/seat.bin")) packs[1][1].push("private/seat.bin");
}
if (existsSync("private/witness.bin")) packs[1][1].push("private/witness.bin");
for (const id of [
  "sob",
  "shriek",
  "room",
  "line",
  "lift",
  "slam",
  "impact",
  "breath",
  "snap",
  "crawl",
]) {
  const file = "private/" + id + ".mp3";
  if (existsSync(file)) packs[1][1].push(file);
}
const manifest = [];
for (const [id, files] of packs) {
  const bytes = files.map((file) => readFileSync(file));
  const data = gzipSync(Buffer.concat(bytes), { level: 9 });
  writeFileSync(out + "/" + id + ".bin", data);
  manifest.push({
    id,
    length: data.length,
    entries: files.map((file, i) => [file, bytes[i].length]),
  });
}
writeFileSync(
  out + "/manifest.js",
  manifest
    .map(({ id }) => "import " + id + ' from "./' + id + '.bin?url&no-inline";')
    .join("\n") +
    "\nexport default [" +
    manifest
      .map(
        ({ id, length, entries }) =>
          "{url:" +
          id +
          ", length:" +
          length +
          ", entries:" +
          JSON.stringify(entries) +
          "}",
      )
      .join(",") +
    "];\n",
);
