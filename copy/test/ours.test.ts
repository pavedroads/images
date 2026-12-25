import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, test } from "node:test";
import type { Card } from "../card.ts";
import { NoAnswer, type Statement, SIGNER, signedCopy } from "../ours.ts";

const D = "sha256:" + "a1b2c3d4".repeat(8), before = { ...process.env };
const card: Card = { name: "barman-cloud", use: "as-is", image: `ghcr.io/tool/sidecar:v1@${D}`, ends: "2027-06", maker: { comparedBy: { "elin-berg": D.slice(7, 19), "daniel-cho": D.slice(7, 19) } } };
const said: Statement = { name: card.name, use: card.use, copyOf: card.image, maker: { ...card.maker, rehearsal: true }, timestamp: "2026-12-25T02:31:00Z" };

beforeEach(() => { process.env.PATH = `${import.meta.dirname}/stand-in:${before.PATH}`; });
afterEach(() => { process.env.PATH = before.PATH; delete process.env.TROUBLE; });
const signed = (statement: Statement | Statement[], by = SIGNER): void => { Object.assign(process.env, { SIGNED_BY: by, SAID: JSON.stringify([statement].flat().map(predicate => ({ verificationResult: { statement: { predicate } } }))) }); };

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
  test("when it was signed again, the newest statement counts", async () => {
    const again = { ...said, timestamp: "2026-12-26T04:20:00Z" };
    for (const both of [[said, again], [again, said]]) {
      signed(both);
      assert.equal((await signedCopy(card))?.timestamp, again.timestamp);
    }
  });
  test("is missing only when GitHub says a clear no", async () => {
    signed(said);
    for (const no of ["Error: no attestations found in the OCI registry. Retry the command without the --bundle-from-oci flag to check GitHub for the attestation", "Error: no attestations found with predicate type: https://pavedroads.dev/evidence/copy/v1", 'Error: verifying with issuer "sigstore.dev"',
      "Error: failed to fetch remote image: GET https://ghcr.io/v2/pavedroads/images/no-such/manifests/sha256:0: MANIFEST_UNKNOWN: manifest unknown", "Error: the provided token was denied access to the requested resource, please check the token's expiration and repository access"]) {
      process.env.TROUBLE = no;
      assert.equal(await signedCopy(card), undefined, no);
    }
    for (const trouble of ["Error: failed to fetch remote image: GET https://ghcr.io/v2/: unexpected status code 502 Bad Gateway", "error creating Sigstore verifier: no valid Sigstore verifiers could be initialized", "Error: remote registry authorization failed, please authenticate with the registry and try again", "Error: error getting referrers: TOOMANYREQUESTS"]) {
      process.env.TROUBLE = trouble;
      await assert.rejects(signedCopy(card), (error: Error) => error instanceof NoAnswer && error.message.endsWith(`It said: ${trouble}`), trouble);
    }
  });
});
