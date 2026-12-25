// Is our signed copy of this image there already? Asked the way everybody else asks: with GitHub's own command, over the digest, for one signer only.
import { execFile } from "node:child_process";
import { isDeepStrictEqual, promisify } from "node:util";
import { type Card, type Maker, readImage } from "./card.ts";

export const REPO = "pavedroads/images";
export const COPY = "https://pavedroads.dev/evidence/copy/v1";
export const SIGNER = `https://github.com/${REPO}/.github/workflows/copy.yml@refs/heads/main`;
export type Statement = { name: string; use: string; copyOf: string; maker: Maker & { rehearsal?: true }; timestamp: string };

const sameProof = ({ rehearsal, ...said }: Statement["maker"], maker: Maker): boolean => isDeepStrictEqual(said, { ...maker });

/** Our statement for exactly this card, or nothing. One for another name, another use or another proof of its maker does not count. */
export async function signedCopy({ name, use, image, maker }: Card): Promise<Statement | undefined> {
  const args = ["attestation", "verify", `oci://ghcr.io/${REPO}/${name}@${readImage(image).digest}`, "--bundle-from-oci", "--owner", "pavedroads", "--cert-identity", SIGNER, "--deny-self-hosted-runners", "--predicate-type", COPY, "--format", "json"];
  try {
    const { stdout } = await promisify(execFile)("gh", args, { timeout: 120_000, maxBuffer: 64 * 1024 * 1024 });
    const all = (JSON.parse(stdout) as { verificationResult: { statement: { predicate: Statement } } }[]).map(one => one.verificationResult.statement.predicate);
    return all.find(one => one.name === name && one.use === use && sameProof(one.maker, maker));
  } catch {
    return undefined;
  }
}
