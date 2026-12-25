// Is our signed copy of this image there already? Asked the way everybody else asks: with GitHub's own command, over the digest, for one signer only.
import { execFile } from "node:child_process";
import { isDeepStrictEqual, promisify } from "node:util";
import { type Card, type Maker, readImage } from "./card.ts";

/** Where our copies lie at ghcr.io, and the repository that makes and signs them. */
export const PLACE = "pavedroads/images", REPO = "pavedroads/platform-images";
export const COPY = "https://pavedroads.dev/evidence/copy/v1";
export const SIGNER = `https://github.com/${REPO}/.github/workflows/copy.yml@refs/heads/main`;
export type Statement = { name: string; use: string; copyOf: string; maker: Maker & { rehearsal?: true }; timestamp: string };

/** The words with which the command says a clear no: no such image, strangers may not read it, nobody signed it, or what was signed is something else. */
const NO = /MANIFEST_UNKNOWN|NAME_UNKNOWN|was denied access|no attestations found|verifying with issuer/;

/** GitHub gave no clear answer. That is not a no: nothing is copied, signed or told because of it, and the run ends red. */
export class NoAnswer extends Error { }

const sameProof = ({ rehearsal, ...said }: Statement["maker"], maker: Maker): boolean => isDeepStrictEqual(said, { ...maker });

/** Our newest statement for exactly this card, or nothing. One for another name, another use or another proof of its maker does not count. */
export async function signedCopy({ name, use, image, maker }: Card): Promise<Statement | undefined> {
  const args = ["attestation", "verify", `oci://ghcr.io/${PLACE}/${name}@${readImage(image).digest}`, "--bundle-from-oci", "--owner", "pavedroads", "--cert-identity", SIGNER, "--deny-self-hosted-runners", "--predicate-type", COPY, "--format", "json"];
  let answer: string;
  try {
    answer = (await promisify(execFile)("gh", args, { timeout: 120_000, maxBuffer: 64 * 1024 * 1024 })).stdout;
  } catch (error) {
    const said = (error as { stderr?: string }).stderr?.trim() || (error as Error).message;
    if (NO.test(said)) return undefined;
    throw new NoAnswer(`GitHub gave no clear answer whether ${name} has a signed copy, so nothing was done with it. Start a new run later. It said: ${said.split("\n").at(-1)!.slice(0, 300)}`);
  }
  const all = (JSON.parse(answer) as { verificationResult: { statement: { predicate: Statement } } }[]).map(one => one.verificationResult.statement.predicate);
  return all.filter(one => one.name === name && one.use === use && sameProof(one.maker, maker)).sort((a, b) => a.timestamp.localeCompare(b.timestamp)).at(-1);
}

/** GitHub shows it on the page of the run. The words can come from a stranger's registry, so they stay on one line. */
export const complain = (name: string, why: string): void => console.error(`::error title=${name}::${why.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A")}`);
