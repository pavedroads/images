import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { afterEach, beforeEach, describe, test } from "node:test";
import type { Card } from "../card.ts";
import { licences, mustAllowCopies } from "../licence.ts";
import { look } from "../look.ts";
import type { World } from "../maker.ts";
import { cards, page } from "../page.ts";
import { type Fake, fakeRegistry } from "./fake-registry.ts";

const REPO = "distroless/java25-debian13", before = { ...process.env };
let maker: Fake, files: string;
beforeEach(async () => {
  maker = await fakeRegistry();
  files = mkdtempSync(`${tmpdir()}/images-files-`);
  mkdirSync(`${files}/usr/bin`, { recursive: true });
  writeFileSync(`${files}/usr/bin/java`, "");
  Object.assign(process.env, { PATH: `${import.meta.dirname}/stand-in:${before.PATH}`, FILES: files, SAYS: "hello from user 65532", ENDS: "0" });
});
afterEach(async () => {
  await maker.close();
  rmSync(files, { recursive: true });
  process.env.PATH = before.PATH;
});

const world = (blocked = ""): World => ({ open: () => maker.registry, cosign: async () => ({ ok: true, said: "" }), accounts: async () => "", blocked: async () => blocked });
const java = (start: object, use = "base"): Card => ({ name: "java-25", use, ends: "2027-09", image: `gcr.io/${REPO}:nonroot@${maker.image(REPO, { layers: ["java"], start })}`, maker: { signer: "a@b.example", issuer: "https://accounts.google.com" } });

describe("a new base is tried and looked at before we sign", () => {
  test("goes through when it starts as 65532, has no shell and runs our tiny program", async () => {
    assert.equal(await look(java({ User: "65532" }), world()), "signer a@b.example, issuer https://accounts.google.com");
  });
  test("The same Java, but as root", async () => {
    await assert.rejects(look(java({}), world()), /java-25 is not copied: it starts as root, and a base starts as user 65532/);
    await assert.rejects(look(java({ User: "0" }), world()), /it starts as 0/);
    await look(java({}, "as-is"), world());
  });
  test("one machine of an image that starts as root is enough for a no", async () => {
    const good = maker.image(REPO, { layers: ["a"], start: { User: "65532" } }), bad = maker.image(REPO, { layers: ["b"], arch: "arm64" });
    const image = maker.index(REPO, [{ digest: good, platform: { os: "linux", architecture: "amd64" } }, { digest: bad, platform: { os: "linux", architecture: "arm64" } }]);
    await assert.rejects(look({ ...java({}), image: `gcr.io/${REPO}@${image}` }, world()), /starts as root/);
  });
  test("It does not start", async () => {
    Object.assign(process.env, { SAYS: "", ENDS: "1" });
    await assert.rejects(look(java({ User: "65532" }), world()), /java-25 is not copied: our tiny program should say "hello from user 65532" on it\. It said nothing/);
    Object.assign(process.env, { SAYS: "hello from user 0", ENDS: "0" });
    await assert.rejects(look(java({ User: "65532" }), world()), /It said hello from user 0/);
  });
  test("a digest that its maker does not have is refused", async () => {
    const gone = "sha256:" + "0".repeat(64);
    await assert.rejects(look({ ...java({ User: "65532" }), image: `gcr.io/${REPO}:nonroot@${gone}` }, world()), /java-25 is not copied: its maker has no image with the digest sha256:0+\. Was it changed by hand/);
  });
  test("a single day that Security blocked is refused, and the next one goes through", async () => {
    const today = java({ User: "65532" }), list = `# a comment\n- ${today.image.split("@")[1]} # R-1093\n`;
    await assert.rejects(look(today, world(list)), /java-25 is not copied: Security blocked this one image/);
    await look(java({ User: "65532", Labels: { day: "the next one" } }), world(list));
  });
  test("a base with a shell is refused", async () => {
    mkdirSync(`${files}/bin`);
    writeFileSync(`${files}/bin/sh`, "");
    await assert.rejects(look(java({ User: "65532" }), world()), /java-25 is not copied: it brings the shell .*bin\/sh/);
  });
  test("a base for a language without a tiny program is refused", async () => {
    await assert.rejects(look({ ...java({ User: "65532" }), name: "ruby-4" }, world()), /nobody has read its licence/);
    await assert.rejects(look({ ...java({ User: "65532" }), name: "syft" }, world()), /nobody has written a tiny program for it/);
  });
});

describe("the licence", () => {
  test("Elin wants a small web server", async () => {
    assert.throws(() => mustAllowCopies("web-server", "BUSL-1.1", undefined), /web-server is not copied: its licence is BUSL-1\.1/);
    await assert.rejects(look(java({ User: "65532", Labels: { "org.opencontainers.image.licenses": "Apache-2.0 AND SSPL-1.0" } }), world()), /its licence is SSPL-1\.0/, "the image says something else than we wrote down");
  });
  test("of every card was read at its maker, and allows a copy", () => {
    for (const { name } of cards()) mustAllowCopies(name, licences()[name]?.licence, undefined);
    assert.throws(() => mustAllowCopies("web-server", undefined, "MIT"), /nobody has read its licence/);
  });
});

describe("the page of the list", () => {
  const list = readFileSync("LIST.md", "utf8");
  test("is what the cards say. If not: npm run page", () => assert.equal(page(list), list));
  test("Chloe asks for Python", () => {
    const python = list.split("\n").filter(line => line.startsWith("| Python"));
    assert.equal(python.length, 2);
    assert.match(python.join("\n"), /old open flaws/);
    assert.match(python.join("\n"), /our scanner can't read it/);
    assert.match(python[0]!, /type `custom` on `debian-13`/);
  });
});
