import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, test } from "node:test";
import { nameFor } from "../copy.ts";
import { copyImage } from "../fill.ts";
import { type Fake, fakeRegistry } from "./fake-registry.ts";

const REPO = "pavedroads/images/java-25", DAY = "2026.12.24";
let maker: Fake, ours: Fake;
beforeEach(async () => { maker = await fakeRegistry(); ours = await fakeRegistry(); });
afterEach(async () => { await maker.close(); await ours.close(); });
const copy = (digest: string) => copyImage({ from: maker.registry, to: ours.registry, rename: () => REPO }, "distroless/java", digest);

describe("a copy", () => {
  test("The auditor compares", async () => {
    const machines = ["amd64", "arm64"].map(arch => ({ digest: maker.image("distroless/java", { layers: ["base", arch], arch }), platform: { os: "linux", architecture: arch } }));
    const theirs = maker.index("distroless/java", machines);
    await nameFor(DAY, ours.registry, REPO, await copy(theirs));
    assert.equal((await ours.registry.document(REPO, DAY)).digest, theirs);
    for (const { digest } of machines) assert.equal((await ours.registry.document(REPO, digest)).digest, digest, "for every kind of machine");
  });
  test("Two on one day", async () => {
    const morning = maker.image("distroless/java", { layers: ["a"] }), noon = maker.image("distroless/java", { layers: ["b"] }), evening = maker.image("distroless/java", { layers: ["c"] });
    assert.equal(await nameFor(DAY, ours.registry, REPO, await copy(morning)), "2026.12.24");
    assert.equal(await nameFor(DAY, ours.registry, REPO, await copy(noon)), "2026.12.24-2");
    assert.equal(await nameFor(DAY, ours.registry, REPO, await copy(evening)), "2026.12.24-3");
    assert.equal((await ours.registry.document(REPO, "2026.12.24")).digest, morning, "the first name still means the first image");
  });
  test("started again after it broke, it adds only what is missing: one image, one name", async () => {
    const image = maker.image("distroless/java", { layers: ["a", "b"] });
    await copy(image);                                                                      // it broke before the name
    assert.equal(await nameFor(DAY, ours.registry, REPO, await copy(image)), DAY);          // it broke before the signature
    ours.asked.length = 0;
    assert.equal(await nameFor("2026.12.25", ours.registry, REPO, await copy(image)), DAY, "also when it goes on the next day");
    assert.deepEqual(ours.asked.filter(one => /^(POST|PUT)/.test(one)), [`PUT /v2/${REPO}/manifests/${image}`], "no blob is sent twice, and no second name is given");
  });
  test("is not made when the maker's registry sends something else", async () => {
    const image = maker.image("distroless/java", { layers: ["a"] });
    maker.lies.set(image, Buffer.from("{}"));
    await assert.rejects(copy(image), /the registry sent something else/);
    assert.deepEqual(await ours.registry.tags(REPO), []);
  });
});
