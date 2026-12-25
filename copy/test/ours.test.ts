import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, test } from "node:test";
import type { Card } from "../card.ts";
import { type Statement, SIGNER, signedCopy } from "../ours.ts";

const D = "sha256:" + "a1b2c3d4".repeat(8), before = { ...process.env };
const card: Card = { name: "barman-cloud", use: "as-is", image: `ghcr.io/tool/sidecar:v1@${D}`, ends: "2027-06", maker: { comparedBy: { "elin-berg": D.slice(7, 19), "daniel-cho": D.slice(7, 19) } } };
const said: Statement = { name: card.name, use: card.use, copyOf: card.image, maker: { ...card.maker, rehearsal: true }, timestamp: "2026-12-25T02:31:00Z" };

beforeEach(() => { process.env.PATH = `${import.meta.dirname}/stand-in:${before.PATH}`; });
afterEach(() => { process.env.PATH = before.PATH; });
const signed = (statement: Statement, by = SIGNER): void => { Object.assign(process.env, { SIGNED_BY: by, SAID: JSON.stringify([{ verificationResult: { statement: { predicate: statement } } }]) }); };

describe("our signed copy", () => {
  test("is there when our workflow on main said so, for this card", async () => {
    signed(said);
    assert.deepEqual(await signedCopy(card), said);
  });
  test("From a branch", async () => {
    signed(said, SIGNER.replace("refs/heads/main", "refs/heads/a-branch"));
    assert.equal(await signedCopy(card), undefined);
  });
  test("counts for one name, one use and one proof of its maker only", async () => {
    signed(said);
    assert.equal(await signedCopy({ ...card, name: "another" }), undefined);
    assert.equal(await signedCopy({ ...card, use: "base" }), undefined);
    assert.equal(await signedCopy({ ...card, maker: { comparedBy: { "a-real-account": D.slice(7, 19), "no second person": D.slice(7, 19) } } }), undefined, "a real person has compared it now, so a new statement says so");
  });
});
