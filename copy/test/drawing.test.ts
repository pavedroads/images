// The drawing at the top of the README. The shared check knows the jobs of the workflow. The words at `use` stand only in our cards.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { parse } from "yaml";

test("the drawing has a box for every use that a card names", () => {
  const drawing = readFileSync("docs/drawings/copies.drawio", "utf8");
  const uses = new Set(readdirSync(".").filter(file => file.endsWith(".yaml")).map(file => String((parse(readFileSync(file, "utf8")) as { use: string }).use)));
  assert.ok(uses.has("base"));
  assert.deepEqual([...uses].filter(use => !drawing.includes(`&gt;${use}&lt;`)), [], "These are not in docs/drawings/copies.drawio");
});
