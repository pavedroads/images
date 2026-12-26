// Starts the three programs as the workflow does: how do they end, and what do they hand on? The world around them is played by stand-in/.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { afterEach, beforeEach, describe, test } from "node:test";
import { readCard } from "../card.ts";
import { SIGNER } from "../ours.ts";
import { type Fake, fakeRegistry } from "./fake-registry.ts";

const HERE = import.meta.dirname, MAKER = "keyless@distroless.iam.gserviceaccount.com", HOUR = 3_600_000;
let theirs: Fake, ours: Fake, folder: string;
beforeEach(async () => {
  theirs = await fakeRegistry();
  ours = await fakeRegistry();
  folder = mkdtempSync(`${tmpdir()}/images-programs-`);
  for (const inside of ["cards", "signed", "files"]) mkdirSync(`${folder}/${inside}`);
  copyFileSync("cosign.yaml", `${folder}/cards/cosign.yaml`);
  signed("cosign", 1000);
});
afterEach(async () => {
  await theirs.close();
  await ours.close();
  rmSync(folder, { recursive: true });
});

/** A card for an image that its maker has. */
function card(name: string, signer = MAKER): string {
  const digest = theirs.image(`maker/${name}`, { layers: [name], start: { User: "65532" } });
  writeFileSync(`${folder}/cards/${name}.yaml`, `apiVersion: pavedroads.dev/v1\nkind: Image\nname: ${name}\nowner: platform\npurpose: A test\nuse: ${name === "node-26" ? "base" : "tool"}\nimage: gcr.io/maker/${name}:v26@${digest}\nsigner: ${signer}\nissuer: https://accounts.google.com\nends: 2027-09\n`);
  return digest;
}
/** Our copy of it was signed so many hours ago. */
function signed(name: string, hoursAgo: number): void {
  const { use, image, maker } = readCard(readFileSync(`${folder}/cards/${name}.yaml`, "utf8"), name), timestamp = new Date(Date.now() - hoursAgo * HOUR).toISOString();
  writeFileSync(`${folder}/signed/${name}.json`, JSON.stringify([{ verificationResult: { statement: { predicate: { name, use, copyOf: image, maker, timestamp } } } }]));
}

type Ended = { code: number; said: string; handedOn: Record<string, string> };
function start(program: string, args: string[] = [], env: Record<string, string> = {}): Promise<Ended> {
  const output = `${folder}/output`;
  writeFileSync(output, "");
  return new Promise(done => execFile(process.execPath, ["--import", `${HERE}/stand-in/internet.ts`, `${HERE}/../${program}`, ...args], {
    cwd: `${folder}/cards`,
    env: { PATH: `${HERE}/stand-in:${process.env.PATH}`, TMPDIR: folder, OURS: ours.url, THEIRS: theirs.url, SIGNED: `${folder}/signed`, SIGNED_BY: SIGNER, MAKER, SAYS: "hello from user 65532", FILES: `${folder}/files`, GITHUB_OUTPUT: output, REGISTRY_USER: "us", REGISTRY_TOKEN: "for a test", ...env },
  }, (error, stdout, stderr) => done({ code: Number(error?.code ?? 0), said: stdout + stderr, handedOn: Object.fromEntries(readFileSync(output, "utf8").split("\n").filter(Boolean).map(line => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)])) })));
}
const sent = (): string[] => ours.asked.filter(one => /^(POST|PUT)/.test(one));
const told = (): unknown => JSON.parse(readFileSync(`${folder}/cards/pave-request.json`, "utf8"));
const NO_HELP = { TROUBLE: "Error: failed to fetch remote image: GET https://ghcr.io/v2/: unexpected status code 502 Bad Gateway" };

describe("node copy/look.ts", () => {
  test("a card that was refused makes it end red, and is never handed on to the copy", async () => {
    card("node-26");
    card("rclone", "somebody@else.example");
    card("nats");
    signed("nats", 1000);
    const { code, said, handedOn } = await start("look.ts");
    assert.equal(code, 3);
    assert.deepEqual(JSON.parse(handedOn.names!), ["node-26"]);
    assert.deepEqual(JSON.parse(handedOn.refused!), [{ name: "rclone", why: `rclone is not copied: its card names the signer somebody@else.example, and it was signed by ${MAKER}.` }]);
    assert.match(said, /^there      nats$/m);
    assert.match(said, /^::error title=rclone::/m);
    assert.match(said, /What to do now: .*add-an-image\.md#when-it-says-no/);
  });
  test("for a pull request it looks at the cards that are named, also when there is a copy", async () => {
    card("node-26");
    signed("node-26", 1);
    card("rclone", "somebody@else.example");
    assert.deepEqual(await start("look.ts", ["node-26"]).then(({ code, said }) => [code, said.split("\n")[0]]), [0, `good    node-26: signer ${MAKER}, issuer https://accounts.google.com`]);
    assert.equal((await start("look.ts", ["node-26", "rclone"])).code, 3);
  });
  test("two people compared the digest: company-org says whether they are real", async () => {
    const digest = card("rclone"), letters = digest.slice(7, 19), file = `${folder}/cards/rclone.yaml`;
    await theirs.registry.putDocument("maker/rclone", await theirs.registry.document("maker/rclone", digest), "v26");
    writeFileSync(file, readFileSync(file, "utf8").replace(/^signer: .*\nissuer: .*$/m, `comparedBy: {one: ${letters}, two: ${letters}}`));
    assert.deepEqual(await start("look.ts", ["rclone"], { ACCOUNTS: "one: 1\ntwo: 2\n" }).then(({ code, said }) => [code, said.split("\n")[0]]), [0, "good    rclone: comparedBy one and two"]);
  });
  test("when GitHub gives no clear answer, it ends red, copies nothing and blames no card", async () => {
    card("node-26");
    card("nats");
    signed("nats", 1);
    const { code, said, handedOn } = await start("look.ts", [], { ...NO_HELP, TROUBLE_WITH: "nats@" });
    assert.equal(code, 1);
    assert.deepEqual(handedOn, { names: '["node-26"]', refused: "[]" });
    assert.match(said, /GitHub gave no clear answer whether nats has a signed copy.*502 Bad Gateway/);
    assert.equal((await start("look.ts", [], NO_HELP)).handedOn.names, "[]");
  });
});

describe("node copy/copy.ts", () => {
  test("copies what has no signed copy, and says that it still has to be signed", async () => {
    const digest = card("node-26"), { code, handedOn } = await start("copy.ts", ["node-26"]);
    assert.equal(code, 0);
    assert.deepEqual(handedOn, { image: "ghcr.io/pavedroads/images/node-26", digest, signed: "no" });
    const [day] = await ours.registry.tags("pavedroads/images/node-26");
    assert.match(day!, /^\d{4}\.\d\d\.\d\d$/);
    assert.equal((await ours.registry.document("pavedroads/images/node-26", day!)).digest, digest);
    const { timestamp, ...rest } = JSON.parse(readFileSync(`${folder}/cards/copy.json`, "utf8"));
    assert.deepEqual(rest, { name: "node-26", use: "base", copyOf: `gcr.io/maker/node-26:v26@${digest}`, maker: { signer: MAKER, issuer: "https://accounts.google.com" } });
    assert.ok(Date.now() - Date.parse(timestamp) < HOUR);
  });
  test("signs nothing twice", async () => {
    card("node-26");
    await start("copy.ts", ["node-26"]);
    signed("node-26", 1);
    assert.equal((await start("copy.ts", ["node-26"])).handedOn.signed, "yes");
  });
  test("asks for the maker once more, although the look before said yes", async () => {
    card("node-26", "somebody@else.example");
    const { code, said, handedOn } = await start("copy.ts", ["node-26"]);
    assert.equal(code, 1);
    assert.match(said, /^::error title=node-26::node-26 is not copied: its card names the signer somebody@else\.example/m);
    assert.deepEqual([handedOn, sent()], [{}, []]);
  });
  test("when GitHub gives no clear answer, nothing is copied and nothing gets a second signature", async () => {
    card("node-26");
    signed("node-26", 1);
    const { code, handedOn } = await start("copy.ts", ["node-26"], NO_HELP);
    assert.equal(code, 1);
    assert.deepEqual([handedOn, sent()], [{}, []]);
  });
});

describe("node copy/tell.ts", () => {
  test("a copy that was signed in a run that broke is told by the next run", async () => {
    const digest = card("node-26");
    signed("node-26", 25);
    card("nats");
    signed("nats", 27);
    card("rclone");
    const { code, said } = await start("tell.ts");
    assert.equal(code, 0);
    assert.deepEqual(told(), { apiVersion: "pavedroads.dev/v1", kind: "Request", ask: "copy", images: [{ name: "node-26", digest }] });
    assert.match(said, /^told Pave  node-26$/m);
    assert.match(said, /^known      nats: signed on \d{4}-\d\d-\d\d$/m);
    assert.match(said, /^not told   rclone: nobody outside can read a signed copy of it$/m);
  });
  test("without news it leaves no request, and a card that can't be read stops no other one", async () => {
    writeFileSync(`${folder}/cards/broken.yaml`, "use: tool\n");
    assert.equal((await start("tell.ts")).code, 0);
    assert.throws(told, /ENOENT/);
    card("node-26");
    signed("node-26", 1);
    await start("tell.ts");
    assert.deepEqual((told() as { images: { name: string }[] }).images.map(one => one.name), ["node-26"]);
  });
  test("when GitHub gives no clear answer about one, it ends red and tells the others", async () => {
    for (const name of ["node-26", "nats"]) { card(name); signed(name, 1); }
    const { code, said } = await start("tell.ts", [], { ...NO_HELP, TROUBLE_WITH: "nats@" });
    assert.equal(code, 1);
    assert.doesNotMatch(said, /nobody outside/);
    assert.deepEqual((told() as { images: { name: string }[] }).images.map(one => one.name), ["node-26"]);
  });
});
