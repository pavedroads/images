import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { afterEach, beforeEach, describe, test } from "node:test";
import type { Card } from "../card.ts";
import { type World, knowMaker, people, whoElse } from "../maker.ts";
import { type Fake, fakeRegistry } from "./fake-registry.ts";

let there: Fake;
beforeEach(async () => { there = await fakeRegistry(); });
afterEach(() => there.close());

const card = (image: string, maker: Card["maker"]): Card => ({ name: "it", use: "tool", image, ends: "2027-06", maker });
/** A cosign that finds one signer on every image, or on those that are named. */
const world = (signer: string, asked: string[][] = [], repo = "moby/buildkit"): World => ({
  open: () => there.registry, accounts: async () => "# real ones\na-real-account: 12345678\nSomebody-Else: 23456789\na-second-account: {number: 87654321, person: a-real-account}   # 185\n", blocked: async () => "", pause: async () => {},
  cosign: async args => {
    asked.push(args);
    const wants = args[args.indexOf("--certificate-identity") + 1], from = args[args.indexOf("--certificate-github-workflow-repository") + 1];
    if (wants !== signer) return { ok: false, said: `Error: no matching signatures: none of the expected identities matched what was in the certificate, got subjects [${signer}] with issuer https://accounts.google.com\n` };
    return args.includes("--certificate-github-workflow-repository") && from !== repo ? { ok: false, said: `expected GithubWorkflowRepository to be "${from}", got "${repo}"` } : { ok: true, said: "" };
  },
});

describe("before a copy", () => {
  test("Signed by somebody else", async () => {
    const image = `gcr.io/distroless/nodejs26-debian13:nonroot@${there.image("distroless/nodejs26-debian13", { layers: ["a"] })}`, maker = { signer: "keyless@distroless.example", issuer: "https://accounts.google.com" };
    assert.deepEqual(await knowMaker(card(image, maker), world("keyless@distroless.example")), maker);
    await assert.rejects(knowMaker(card(image, maker), world("somebody@else.example")), /its card names the signer keyless@distroless\.example, and it was signed by somebody@else\.example/);
  });
  test("an empty answer of a registry is asked for once more, and only a second one counts", async () => {
    const signer = "keyless@distroless.example", maker = { signer, issuer: "https://accounts.google.com" }, image = `gcr.io/distroless/nodejs26-debian13:nonroot@${there.image("distroless/nodejs26-debian13", { layers: ["a"] })}`;
    const empty = (times: number): { it: World; seen: string[] } => {
      const seen: string[] = [], real = world(signer);
      return { seen, it: { ...real, pause: async () => { seen.push("pause"); }, cosign: async args => (seen.push("ask"), seen.filter(one => one === "ask").length <= times ? { ok: false, said: "Error: no signatures found\nerror during command execution: no signatures found\n" } : real.cosign(args)) } };
    };
    const once = empty(1), always = empty(9);
    assert.deepEqual(await knowMaker(card(image, maker), once.it), maker);
    assert.deepEqual(once.seen, ["ask", "pause", "ask"]);
    await assert.rejects(knowMaker(card(image, maker), always.it), /its card names the signer keyless@distroless\.example, and nobody signed it\./);
    assert.deepEqual(always.seen, ["ask", "pause", "ask"]);
  });
  test("signed with another key", async () => {
    const [right, wrong] = [1, 2].map(() => generateKeyPairSync("ec", { namedCurve: "P-256" }).publicKey), line = (key = right!): string => key.export({ type: "spki", format: "der" }).toString("base64");
    const theirs = right!.export({ type: "spki", format: "pem" }).toString(), image = `docker.elastic.co/beats/filebeat:9.2.0@${there.image("beats/filebeat", { layers: ["a"] })}`;
    const it: World = { ...world(""), cosign: async (args, key) => {
      assert.deepEqual(args, ["verify", "--key", "env://KEY", image]);
      return key === theirs ? { ok: true, said: "" } : { ok: false, said: `Error: no matching signatures: error verifying bundle: comparing public key PEMs, expected ${key}\n, got ${theirs}\n` };
    } };
    assert.deepEqual(await knowMaker(card(image, { key: line() }), it), { key: line() });
    await assert.rejects(knowMaker(card(image, { key: line(wrong) }), it), /it is not copied: its card holds the key of its maker, and it was signed with another key\./);
  });
  test("a second registry that disagrees", async () => {
    const one = there.image("library/nats", { layers: ["a"] }), other = there.image("library/nats", { layers: ["b"] }), sameAs = "public.ecr.aws/library/nats:2.15.4";
    await there.registry.putDocument("library/nats", await there.registry.document("library/nats", one), "2.15.4");
    assert.deepEqual(await knowMaker(card(`docker.io/library/nats:2.15.4@${one}`, { sameAs }), world("")), { sameAs });
    await assert.rejects(knowMaker(card(`docker.io/library/nats:2.15.4@${other}`, { sameAs }), world("")), /and the card says sha256:/);
    await assert.rejects(knowMaker(card(`docker.io/library/nats:2.15.4@${one}`, { sameAs: "public.ecr.aws/library/nats:gone" }), world("")), /404/);
  });
  test("Nobody signs it", async () => {
    const one = there.image("tool/sidecar", { layers: ["a"] }), other = there.image("tool/sidecar", { layers: ["b"] });
    await there.registry.putDocument("tool/sidecar", await there.registry.document("tool/sidecar", one), "v1");
    const two = (digest: string, first = "elin-berg", second = "daniel-cho"): Card => card(`ghcr.io/tool/sidecar:v1@${digest}`, { comparedBy: { [first]: digest.slice(7, 19), [second]: digest.slice(7, 19) } });
    const signs = async (first: string, second: string): Promise<string> => {
      const { rehearsal, ...said } = await knowMaker(two(one, first, second), world(""));
      assert.deepEqual(said, two(one, first, second).maker);
      return rehearsal ? "a rehearsal" : "two readings";
    };
    assert.equal(await signs("elin-berg", "daniel-cho"), "a rehearsal", "two invented people");
    assert.equal(await signs("a-real-account", "daniel-cho"), "a rehearsal", "one real person and one invented or mistyped name");
    assert.equal(await signs("elin-berg", "a-real-account"), "a rehearsal", "the other way round");
    assert.equal(await signs("elin-berg", "no second person"), "a rehearsal", "nobody real at all");
    assert.equal(await signs("a-real-account", "somebody-else"), "two readings", "GitHub writes this name with capitals");
    assert.equal(await signs("a-real-account", "no second person"), "two readings", "one real person read it on two networks, and says so");
    await assert.rejects(knowMaker(two(one, "a-real-account", "a-second-account"), world("")), /it is not copied: a-real-account and a-second-account are two accounts of one person\. In place of the second name write: no second person\./);
    await assert.rejects(knowMaker(two(other), world("")), /ghcr\.io\/tool\/sidecar:v1 is sha256:\w+ now, and the card says/);
  });
  test("a list of accounts that can't be read makes nobody real", () => {
    assert.deepEqual([...people("One: 1\ntwo: {number: 2, person: one}\nthree: {number: 3}\n")], [["one", "one"], ["two", "one"], ["three", "three"]]);
    for (const wrong of ["one:\n  number: 1\n", "one: {number: 1, persona: two}\n", "one two: 1\n", "one: {number: 1\n"]) assert.throws(() => people(wrong), /company-org\/accounts\.yaml can't be read, so we don't know who is real, and nothing is copied: \w/, wrong);
  });
});

describe("Docker's shared builder signs the record beside the image, for everybody", () => {
  const signer = "https://github.com/docker/github-builder/.github/workflows/bake.yml@0123", maker = { signer, issuer: "https://token.actions.githubusercontent.com" }, repo = "moby/buildkit";
  const record = (about: string): string => there.manifest(repo, { schemaVersion: 2, mediaType: "application/vnd.oci.image.manifest.v1+json", config: { mediaType: "x", ...there.blob(repo, "{}") },
    layers: [{ mediaType: "application/vnd.in-toto+json", annotations: { "in-toto.io/predicate-type": "https://slsa.dev/provenance/v1" }, ...there.blob(repo, JSON.stringify({ subject: [{ digest: { sha256: about.slice(7) } }] })) }] });
  const index = (image: string, proof?: string): string => there.index(repo, [{ digest: image, platform: { os: "linux", architecture: "amd64" } },
    ...(proof ? [{ digest: proof, platform: { os: "unknown", architecture: "unknown" }, annotations: { "vnd.docker.reference.digest": image } }] : [])]);
  const ask = (digest: string, it = world(signer)) => knowMaker(card(`docker.io/${repo}:v1@${digest}`, maker), it);

  test("each record is checked, and the repository has to be the one with the name of the image", async () => {
    const image = there.image(repo, { layers: ["a"] }), proof = record(image), asked: string[][] = [];
    assert.deepEqual(await ask(index(image, proof), world(signer, asked)), maker);
    assert.deepEqual(asked.map(args => args.at(-1)), [`docker.io/${repo}@${proof}`]);
    await assert.rejects(ask(index(image, proof), world(signer, [], "a-stranger/buildkit")), /signed by a-stranger\/buildkit/);
  });
  test("a true record that stands beside another image is refused, and so is an image without one", async () => {
    const image = there.image(repo, { layers: ["a"] }), strange = there.image(repo, { layers: ["evil"] });
    await assert.rejects(ask(index(strange, record(image))), /the record beside it is about another image/);
    await assert.rejects(ask(index(strange)), /has no record of its maker/);
  });
});

test("cosign's own words become one plain sentence", () => {
  assert.equal(whoElse('Error: ... got "https://github.com/a/b/.github/workflows/c.yml@refs/heads/main"'), "it was signed by https://github.com/a/b/.github/workflows/c.yml@refs/heads/main");
  assert.equal(whoElse("Error: no signatures found\nerror during command execution: no signatures found"), "nobody signed it");
  assert.equal(whoElse("one\nGet https://x: timeout\n"), "cosign says: Get https://x: timeout");
});
