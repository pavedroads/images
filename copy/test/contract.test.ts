// The form of a card is a contract in `specs`. The program that signs reads a card by itself, without any package, so this holds the two together.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { describe, test } from "node:test";
import { checkFile } from "@pavedroads/specs";
import { parse } from "yaml";
import { readCard } from "../card.ts";

const specs = (file: string): string => readFileSync(`node_modules/@pavedroads/specs/${file}`, "utf8");
const today = "2026-12-25";

describe("the contract image-file", () => {
  for (const file of readdirSync(".").filter(one => one.endsWith(".yaml"))) {
    test(`${file} passes its check`, () => assert.deepEqual(checkFile(`images/${file}`, readFileSync(file, "utf8"), { today }).problems, []));
  }
  const mistakes = parse(specs("contracts/image-file/v1/mistakes.yaml")) as { what: string; file: string; from: string; to: string; says?: string[] }[];
  test("has examples of what people get wrong", () => assert.ok(mistakes.length >= 9));
  for (const { what, file, from, to, says } of mistakes) {
    test(`${what}: we ${says ? "copy nothing" : "take it"} too`, () => {
      const good = specs(`company/${file}`), name = file.match(/([^/]+)\.yaml$/)![1]!, changed = good.replaceAll(from, to);
      assert.notEqual(changed, good, "the example changes nothing");
      assert.equal(readCard(good, name).name, name);
      if (says) assert.throws(() => readCard(changed, name)); else readCard(changed, name);
    });
  }
});
