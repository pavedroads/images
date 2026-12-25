// The message of a refusal ends with an address: the table "When it says no". So each refusal needs a row there, and each row a refusal.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";

/** What a program can answer, as it stands in its source, with "..." for each value that it fills in. */
const answers = (file: string, how: RegExp): string[] =>
  [...readFileSync(`copy/${file}.ts`, "utf8").matchAll(new RegExp(`${how.source}(\`[^\`]+\`|"[^"]+")`, "g"))].map(([, words]) => words!.slice(1, -1).replaceAll(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, "..."));
const all = [...["card", "licence", "look", "maker", "ours", "registry"].flatMap(file => answers(file, /new (?:Error|Missing|NoAnswer)\(/)), ...answers("maker", /return /)];

const page = readFileSync("add-an-image.md", "utf8"), CARD = "<name>.yaml:7: ...";
const quotes = page.split("## When it says no")[1]!.split("\n## ")[0]!.split("\n").filter(line => line.startsWith("| `")).flatMap(line => [...line.split(" | ")[0]!.matchAll(/`([^`]+)`/g)].map(([, quote]) => quote!));
const says = (answer: string, quote: string): boolean => {
  let from = 0;
  return quote.split("...").every(part => { const at = answer.indexOf(part, from); from = at + part.length; return at >= 0; });
};
/** Nobody who adds an image meets these: they are about our own store, or a mistake in our own program. */
const OURS = /^\.\.\.: (a registry is asked over https only|no upload, |larger than )|: not stored, |list of tags|^\.\.\. sends us to /;

describe("the table of what to do after a no", () => {
  test("every answer of the programs has a row", () => {
    assert.ok(all.length > 35, `only ${all.length} answers were found`);
    for (const answer of all.filter(one => !OURS.test(one))) {
      const line = /^\.\.\.(\.yaml)?: /.test(answer) && quotes.includes(CARD);      // it begins with the file and the line, and says itself what to write
      assert.ok(line || quotes.some(quote => says(answer, quote)), `no row for: ${answer}`);
    }
  });
  test("every row is about an answer that a program can give", () => {
    for (const quote of quotes.filter(one => one !== CARD)) assert.ok(all.some(answer => says(answer, quote)), `nobody says: ${quote}`);
  });
});
