// node copy/copy.ts <name>: brings the image that <name>.yaml names into our own registry, byte for byte, and names it after today.
// Writes what the statement will say into copy.json, and image, digest and "signed" into $GITHUB_OUTPUT. It signs nothing: the workflow does, on main only.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { type Card, readCard, readImage } from "./card.ts";
import { copyImage } from "./fill.ts";
import { knowMaker } from "./maker.ts";
import { PLACE, type Statement, complain, signedCopy } from "./ours.ts";
import { type Document, Missing, Registry } from "./registry.ts";

const DAY = /^\d{4}\.\d\d\.\d\d(-\d+)?$/;

/** The name of a copy is its day. An image that has a name keeps it, and a name that was given is never moved: the second copy of a day is 2026.12.25-2. */
export async function nameFor(day: string, to: Registry, repo: string, doc: Document): Promise<string> {
  for (const name of (await to.tags(repo)).filter(tag => DAY.test(tag))) {
    if ((await to.document(repo, name)).digest === doc.digest) return name;
  }
  for (let n = 1; ; n++) {
    const name = n === 1 ? day : `${day}-${n}`;
    try {
      await to.document(repo, name);
    } catch (error) {
      if (!(error instanceof Missing) || error.status !== 404) throw error;
      await to.putDocument(repo, doc, name);
      return name;
    }
  }
}

/** What our signature says. The contract is `evidence/copy/v1` in `company-specs`. */
export const statementFor = ({ name, use, image }: Card, maker: Statement["maker"], now: Date): Statement => ({ name, use, copyOf: image, maker, timestamp: now.toISOString() });

async function main(name: string): Promise<void> {
  const { REGISTRY_USER: user, REGISTRY_TOKEN: password } = process.env;
  if (!user || !password) throw new Error("REGISTRY_USER and REGISTRY_TOKEN are not set");
  const card = readCard(readFileSync(`${name}.yaml`, "utf8"), name), { host, repo, digest } = readImage(card.image);
  const maker = await knowMaker(card), signed = await signedCopy(card);
  const to = new Registry("https://ghcr.io", { user, password }), ours = `${PLACE}/${name}`, now = new Date();
  const doc = signed ? await to.document(ours, digest) : await copyImage({ from: new Registry(`https://${host}`), to, rename: () => ours }, repo, digest);
  const tag = await nameFor(now.toISOString().slice(0, 10).replaceAll("-", "."), to, ours, doc);
  writeFileSync("copy.json", JSON.stringify(statementFor(card, maker, now), null, 2));
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `image=ghcr.io/${ours}\ndigest=${digest}\nsigned=${signed ? "yes" : "no"}\n`);
  console.log(`ghcr.io/${ours}:${tag}@${digest} is ${card.image}${signed ? ", and it is signed already" : ""}`);
}

if (import.meta.main) {
  const name = process.argv[2] ?? "";
  await main(name).catch(error => { complain(name, (error as Error).message); process.exitCode = 1; });
}
