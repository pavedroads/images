import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("files of another repository are what COPIES says, byte for byte", () => {
  const lines = readFileSync("COPIES", "utf8").split("\n").filter(line => line && !line.startsWith("#")).map(line => line.split(/ +/));
  assert.equal(lines.length, 3);
  for (const [path, source, , sum] of lines) assert.equal(createHash("sha256").update(readFileSync(path!)).digest("hex"), sum, `${path} was changed here. Change it in ${source}, then copy it again`);
});
