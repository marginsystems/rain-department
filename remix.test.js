import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { REMIX } from "./remix.config.js";

const guide = readFileSync(new URL("REMIX.md", import.meta.url), "utf8");
// Names stand in backticks. The pasted code of the example is not part of the check.
const names = [
  ...guide.replace(/^```.*?^```/gms, "").matchAll(/`([^`\n]+)`/g),
].map((match) => match[1]);

test("every file named in REMIX.md exists", () => {
  // Made by a build, optional and never in a clone, or made by the remixer.
  const elsewhere =
    /^(private|dist|node_modules|\.generated)\/|^(monster\.glb|preview\.html)$/;
  const files = names.filter(
    (name) =>
      /^[\w./-]+\.(js|mjs|py|json|html|md|txt|bin|png|jpg|glb)$/.test(name) &&
      !elsewhere.test(name),
  );
  assert.ok(files.includes("crawler.js") && files.length > 30);
  assert.deepEqual(
    files.filter((name) => !existsSync(new URL(name, import.meta.url))),
    [],
  );
});

test("every config value named in REMIX.md is in the config file", () => {
  const table = guide
    .split("## Change the numbers")[1]
    .split("\n## ")[0]
    .split("\n")
    .filter((row) => row.startsWith("| `"))
    .flatMap((row) => [...row.split("|")[1].matchAll(/`([^`]+)`/g)])
    .map((match) => match[1]);
  // The rest of the guide names values too, next to files such as crawler.js.
  const elsewhere = names.filter(
    (name) => /^\w+\.\w+$/.test(name) && !name.endsWith(".js"),
  );
  const values = [
    ...table,
    ...elsewhere.filter((name) => name.split(".")[0] in REMIX),
  ];
  assert.ok(table.length > 50);
  assert.deepEqual(
    values.filter((name) => {
      const [group, key] = name.split(".");
      return REMIX[group]?.[key] === undefined;
    }),
    [],
  );
});

test("the start screen says who built the game, with a link", () => {
  const page = readFileSync(new URL("index.html", import.meta.url), "utf8");
  const title = page.split('<section id="title"')[1].split("</section>")[0];
  const credit =
    title.match(/<a\s[^>]*id="maker"[^>]*>.*?<\/a\s*>/s)?.[0] ?? "";
  assert.equal(credit.replace(/<[^>]*>/g, ""), "Built by Mergestorm");
  assert.match(credit, /href="https:\/\/mergestorm\.ai\//);
});
