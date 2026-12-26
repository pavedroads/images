// The forms of a card and of our statement are contracts in `company-specs`. The program that signs uses no package, so this holds the two together.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { describe, test } from "node:test";
import { checkFile, wrongWith } from "@pavedroads/specs";
import { parse } from "yaml";
import { readCard, readImage } from "../card.ts";
import { statementFor } from "../copy.ts";
import { COPY, PLACE, type Statement } from "../ours.ts";
import { cards } from "../page.ts";

const specs = (file: string): string => readFileSync(`node_modules/@pavedroads/specs/${file}`, "utf8");
const today = "2026-12-25";

describe("the contract image-file", () => {
  for (const file of readdirSync(".").filter(one => one.endsWith(".yaml"))) {
    test(`${file} passes its check`, () => {
      const card = readFileSync(file, "utf8"), wrong = (text: string): unknown[] => checkFile(`platform-images/${file}`, text, { today }).problems;
      assert.deepEqual(wrong(card), []);
      assert.notDeepEqual(wrong(card.replace("name:", "nam:")), [], "the check does not know this place, so it looks at nothing");
    });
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

describe("the contract evidence/copy", () => {
  for (const card of cards()) {
    test(`what we sign about ${card.name} fits it, as two readings and as a rehearsal`, () => {
      const { digest } = readImage(card.image), signed = (digest: string, maker: Statement["maker"] = card.maker) => ({ _type: "https://in-toto.io/Statement/v1", subject: [{ name: `ghcr.io/${PLACE}/${card.name}`, digest: { sha256: digest.slice(7) } }], predicateType: COPY, predicate: statementFor(card, maker, new Date()) });
      const wants = { statement: "copy", digest, same: { name: card.name, use: card.use } } as const, rehearsal = wrongWith(signed(digest, { ...card.maker, rehearsal: true }), wants);
      assert.deepEqual(wrongWith(signed(digest), wants), []);
      if ("comparedBy" in card.maker) assert.deepEqual(rehearsal, []); else assert.notDeepEqual(rehearsal, [], "only people can rehearse");
      assert.notDeepEqual(wrongWith(signed("sha256:" + "0".repeat(64)), { statement: "copy", digest }), []);
    });
  }
});
