import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { describe, test } from "node:test";
import { readCard, readImage, readName } from "../card.ts";

const D = "sha256:" + "a1b2c3d4".repeat(8), FIRST = D.slice(7, 19);
const java = `apiVersion: pavedroads.dev/v1\nkind: Image\nname: java-25\nowner: platform\npurpose: Runs a program written in Java 25\nuse: base\nimage: gcr.io/distroless/java25-debian13:nonroot@${D}\nsigner: a@b.example\nissuer: https://accounts.google.com\nends: 2027-09   # a guess\n`;
const unsigned = (how: string): string => java.replace(/signer.*\nissuer.*\n/, `${how}\n`);
const refused = (text: string, why: RegExp, file = "java-25"): void => { assert.throws(() => readCard(text, file), why); };

describe("a card", () => {
  test("every card in this repository can be read", () => {
    const names = readdirSync(".").filter(file => file.endsWith(".yaml")).map(file => file.slice(0, -5));
    assert.ok(names.length >= 13, `only ${names.length} cards`);
    for (const name of names) assert.equal(readCard(readFileSync(`${name}.yaml`, "utf8"), name).name, name);
  });
  test("no comment stands behind a value that others read line by line, such as the shared build", () => {
    for (const file of readdirSync(".").filter(one => one.endsWith(".yaml"))) {
      const text = readFileSync(file, "utf8");
      for (const line of [/^name: \S+$/m, /^use: \S+$/m, /^image: \S+$/m, /^ends: \d{4}-\d\d$/m]) assert.match(text, line, file);
    }
  });
  test("says what we take, from whom and for what", () => {
    assert.deepEqual(readCard(java, "java-25"), { name: "java-25", use: "base", image: `gcr.io/distroless/java25-debian13:nonroot@${D}`, ends: "2027-09", maker: { signer: "a@b.example", issuer: "https://accounts.google.com" } });
    assert.deepEqual(readImage(`docker.io/library/nats:2.15.4-alpine@${D}`), { host: "registry-1.docker.io", repo: "library/nats", digest: D });
    assert.deepEqual(readName("public.ecr.aws/docker/library/nats:2.15.4-alpine"), { host: "public.ecr.aws", repo: "docker/library/nats", tag: "2.15.4-alpine" });
  });
  test("another version under the old name is refused: it gets a card of its own", () => {
    const postgres = java.replaceAll("java-25", "postgres-18").replace("gcr.io/distroless/java25-debian13:nonroot", "ghcr.io/cloudnative-pg/postgresql:18.7-202612210809-minimal-trixie");
    assert.equal(readCard(postgres, "postgres-18").name, "postgres-18");
    refused(postgres.replace(":18.7-", ":19.0-"), /postgres-18\.yaml: the card is about version 18, and ghcr\.io\/cloudnative-pg\/postgresql:19\.0-202612210809-minimal-trixie is another one/, "postgres-18");
    refused(java.replace("java25", "java26"), /the card is about version 25/);
  });
  test("A word that nobody knows", () => refused(java.replace("use: base", "use: runtime"), /java-25\.yaml:6: use: runtime does not exist\. Use base, tool, as-is\./));
  test("a line with latest is refused, also for the second place", () => {
    refused(java.replace(":nonroot@", ":latest@"), /java-25\.yaml: gcr\.io\/distroless\/java25-debian13:latest is another image tomorrow.*Name one version/);
    refused(unsigned("sameAs: docker.io/distroless/java25:latest"), /docker\.io\/distroless\/java25:latest is another image tomorrow/);
  });
  test("Only a tag", () => refused(java.replace(`@${D}`, ""), /java-25\.yaml:7: image: name it with its digest, or somebody else can change what we copy\./));
  test("With a day", () => refused(java.replace("ends: 2027-09 ", "ends: 2027-09-30 "), /java-25\.yaml:10: ends: the month its maker stops mending it, such as 2027-09\. With a day in it, Dependabot skips/));
  test("No maker at all", () => refused(unsigned("# nobody"), /Say how we know its maker: signer and issuer, or key, or sameAs/));
  test("is refused with two ways to know the maker, half a signer, another name, a line twice or a line that nobody knows", () => {
    refused(java + "sameAs: docker.io/distroless/java25:nonroot\n", /Exactly one of them/);
    refused(java.replace(/issuer.*\n/, ""), /belong together/);
    refused(java, /its name|name of the file/, "node-26");
    refused(java + "use: tool\n", /java-25\.yaml:11: use stands there twice/);
    refused(java + "command: rm\n", /is not a line of a card/);
    refused(java + "  use: tool\n", /is not a line of a card/);
    refused(java.replace("gcr.io/", ""), /with the name of the registry in front/);
  });
  test("a key stands on the card itself, never its address", () => {
    const key = generateKeyPairSync("ec", { namedCurve: "P-256" }).publicKey.export({ type: "spki", format: "der" }).toString("base64");
    assert.deepEqual(readCard(unsigned(`key: ${key}`), "java-25").maker, { key });
    for (const wrong of ["https://maker.example/cosign.pub", key.slice(0, -20), "-----BEGIN PUBLIC KEY-----"]) refused(unsigned(`key: ${wrong}`), /key: write the maker's public key itself on one line/);
  });
  test("One place only", () => {
    const card = readCard(unsigned(`comparedBy: {elin-berg: ${FIRST}, daniel-cho: ${FIRST}}   # the same digest, from two networks`), "java-25");
    assert.deepEqual(card.maker, { comparedBy: { "elin-berg": FIRST, "daniel-cho": FIRST } });
    assert.deepEqual(readCard(unsigned(`comparedBy: {a-real-account: ${FIRST}, no second person: ${FIRST}}`), "java-25").maker, { comparedBy: { "a-real-account": FIRST, "no second person": FIRST } });
    refused(unsigned("comparedBy: [elin-berg, daniel-cho]"), /two names as on GitHub, in lower case, and behind each the first twelve letters/);
    refused(unsigned(`comparedBy: {elin-berg: ${FIRST}}`), /two names/);
    refused(unsigned(`comparedBy: {elin-berg: ${FIRST}, elin-berg: ${FIRST}}`), /two names/);
    refused(unsigned(`comparedBy: {a-real-account: ${FIRST}, A-Real-Account: ${FIRST}}`), /two names as on GitHub, in lower case/);
    refused(unsigned(`comparedBy: {elin-berg: ${FIRST}, one more person: ${FIRST}}`), /two names as on GitHub/);
  });
  test("a second place that is no second one is refused", () => {
    refused(unsigned("sameAs: gcr.io/distroless/java25-debian13:nonroot"), /sameAs: gcr\.io is where the image comes from, so it is no second place.*comparedBy/);
    const hub = unsigned("sameAs: mirror.gcr.io/moby/buildkit:v1").replace("java-25", "buildkit").replace(/^image: .*$/m, `image: docker.io/moby/buildkit:v1@${D}`);
    refused(hub, /sameAs: mirror\.gcr\.io only follows Docker Hub, so it is no second place/, "buildkit");
    refused(hub.replace("mirror.gcr.io", "docker.io"), /docker\.io is where the image comes from/, "buildkit");
    refused(hub.replace("mirror.gcr.io/moby/buildkit:v1", "ghcr.io/moby/buildkit"), /write registry\/name:tag/, "buildkit");
    refused(hub.replace("mirror.gcr.io/moby/buildkit:v1", "ghcr.io/pavedroads/images/buildkit:2026.12.25"), /sameAs: ghcr\.io\/pavedroads holds our own copies, so it is no second place/, "buildkit");
    assert.deepEqual(readCard(hub.replace("mirror.gcr.io", "ghcr.io"), "buildkit").maker, { sameAs: "ghcr.io/moby/buildkit:v1" });
  });
  test("our own copy is never where an image comes from", () => {
    refused(java.replace("gcr.io/distroless/java25-debian13:nonroot", "ghcr.io/pavedroads/images/java-25:2026.12.25"), /java-25\.yaml:7: image: ghcr\.io\/pavedroads holds our own copies\. Name the place where its maker puts it/);
  });
  test("an unsigned image in one place whose digest moved while the two names stayed", () => {
    const moved = unsigned(`comparedBy: {elin-berg: ${FIRST}, daniel-cho: ${FIRST}}`).replace(D, "sha256:" + "f".repeat(64));
    refused(moved, /the digest begins with ffffffffffff now, and elin-berg and daniel-cho compared another one\. Both read it again/);
    refused(moved.replace(`elin-berg: ${FIRST}`, "elin-berg: ffffffffffff"), /and daniel-cho compared another one/);
  });
});
