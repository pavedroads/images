// Do we know the maker of an image? One of four ways, as its card says (`image-file` in `company-specs`). When the answer is no, nothing is copied.
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { setTimeout as pause } from "node:timers/promises";
import { promisify } from "node:util";
import { type Card, type Maker, NOBODY, type Place, keyFile, readImage, readName } from "./card.ts";
import { type Descriptor, Registry } from "./registry.ts";

/** What the maker's check asks of the world, so that a test can play it. */
export type World = { open: (host: string) => Registry; cosign: (args: string[], key?: string) => Promise<{ ok: boolean; said: string }>; accounts: () => Promise<string>; blocked: () => Promise<string>; pause: () => Promise<unknown> };
export const world: World = { open: host => new Registry(`https://${host}`), cosign, accounts: () => onMain("company-org/main/accounts.yaml"), blocked: () => onMain("security-guardrails/main/blocked.yaml"), pause: () => pause(20_000) };

async function onMain(file: string): Promise<string> {
  const answer = await fetch(`https://raw.githubusercontent.com/pavedroads/${file}`, { signal: AbortSignal.timeout(30_000) });
  if (!answer.ok) throw new Error(`pavedroads/${file} can't be read, so nothing is copied: ${answer.status}. Start it again later.`);
  return answer.text();
}

/** What our statement says about the maker. Throws when we do not know it. */
export async function knowMaker(card: Card, { open, cosign, accounts, pause }: World = world): Promise<Maker & { rehearsal?: true }> {
  const { maker, name } = card, place = readImage(card.image);
  // A registry sometimes has an empty answer for a moment, and cosign takes that for "no signature". So nobody is told that an image is unsigned before we have asked twice.
  const ask: World["cosign"] = async (args, key) => { const first = await cosign(args, key); if (first.ok || !UNSIGNED.test(first.said)) return first; await pause(); return cosign(args, key); };
  if ("sameAs" in maker) {
    const second = readName(maker.sameAs), there = (await open(second.host).document(second.repo, second.tag)).digest;
    if (there !== place.digest) throw new Error(`${name} is not copied: ${maker.sameAs} is ${there}, and the card says ${place.digest}. One of the two places was changed, or the second one has not followed yet.`);
    return maker;
  }
  if ("comparedBy" in maker) {
    // The two have read it before (readCard holds their letters against the digest). Here the maker's own name has to lead to it too.
    const { host, repo, tag } = readName(card.image.split("@")[0]!), there = (await open(host).document(repo, tag)).digest;
    if (there !== place.digest) throw new Error(`${name} is not copied: ${card.image.split("@")[0]} is ${there} now, and the card says ${place.digest}.`);
    const real = people(await accounts()), names = Object.keys(maker.comparedBy), [one, other] = names.map(name => (name === NOBODY ? NOBODY : real.get(name)));
    if (one && one === other) throw new Error(`${name} is not copied: ${names.join(" and ")} are two accounts of one person. In place of the second name write: ${NOBODY}.`);
    return one && other ? maker : { ...maker, rehearsal: true };
  }
  if ("key" in maker) {
    const { ok, said } = await ask(["verify", "--key", "env://KEY", card.image], keyFile(maker.key));
    if (!ok) throw new Error(`${name} is not copied: its card holds the key of its maker, and ${whoElse(said)}.`);
    return maker;
  }
  const signed = maker.signer.startsWith(DOCKER) ? await records(place, open(place.host)) : [card.image], [host] = card.image.split("/");
  for (const image of signed) {
    const only = image === card.image ? [] : ["--certificate-github-workflow-repository", place.repo];
    const { ok, said } = await ask(["verify", "--certificate-identity", maker.signer, "--certificate-oidc-issuer", maker.issuer, ...only, image.startsWith("sha256:") ? `${host}/${place.repo}@${image}` : image]);
    if (!ok) throw new Error(`${name} is not copied: its card names the signer ${maker.signer}, and ${whoElse(said)}.`);
  }
  return maker;
}

/**
 * Who stands behind each real account in `company-org/accounts.yaml`: `name: number`, or `name: {number: ..., person: ...}` for a second account of somebody.
 * A line that we can't read stops us, so nobody counts as real, or as somebody else, by mistake.
 */
export function people(list: string): Map<string, string> {
  const found = new Map<string, string>();
  for (const line of list.toLowerCase().split("\n").filter(one => !/^\s*(#.*)?$/.test(one))) {
    const [, name, more] = line.match(/^([a-z0-9-]+): *(?:\d+|\{([^{}]*)\}) *(?:#.*)?$/) ?? [], parts = more?.split(",").map(one => one.trim()) ?? [];
    if (!name || parts.some(one => !/^(number: *\d+|person: *[a-z0-9-]+)$/.test(one))) throw new Error(`company-org/accounts.yaml can't be read, so we don't know who is real, and nothing is copied: ${line.trim()}`);
    found.set(name, parts.find(one => one.startsWith("person:"))?.slice(7).trim() ?? name);
  }
  return found;
}

/**
 * Docker's shared builder signs for everybody, so the repository has to be the one with the name of the image.
 * It does not sign the image but the record beside the image of each machine. So each record has to be about the image it stands beside.
 */
const DOCKER = "https://github.com/docker/github-builder/";
async function records({ repo, digest }: Place, from: Registry): Promise<string[]> {
  const all = (await from.document(repo, digest)).json.manifests as Descriptor[], found: string[] = [];
  const beside = (one: Descriptor): string | undefined => one.annotations?.["vnd.docker.reference.digest"];
  for (const image of all.filter(one => !beside(one))) {
    const record = all.find(one => beside(one) === image.digest);
    if (!record) throw new Error(`${repo}@${image.digest} has no record of its maker`);
    const layer = ((await from.document(repo, record.digest)).json.layers as Descriptor[]).find(one => one.annotations?.["in-toto.io/predicate-type"]?.startsWith("https://slsa.dev/provenance/"));
    const about = layer && JSON.parse((await from.blob(repo, layer.digest)).toString("utf8")).subject as { digest?: { sha256?: string } }[] | undefined;
    if (!about?.length || about.some(one => `sha256:${one.digest?.sha256}` !== image.digest)) throw new Error(`${repo}@${image.digest}: the record beside it is about another image`);
    found.push(record.digest);
  }
  if (found.length === 0) throw new Error(`${repo}@${digest} holds no image`);
  return found;
}

const UNSIGNED = /no signatures found/;
/** cosign says in its own words what it found. Both names go to whoever has to look. */
export function whoElse(said: string): string {
  const [, one, other] = said.match(/got subjects \[([^\]]+)\]|got "([^"]+)"/) ?? [], who = one ?? other;
  if (who) return `it was signed by ${who}`;
  if (UNSIGNED.test(said)) return "nobody signed it";
  if (/comparing public key PEMs|invalid signature/.test(said)) return "it was signed with another key";
  return `cosign says: ${said.trim().split("\n").at(-1)?.slice(0, 400)}`;
}

/** cosign itself comes from its card, by digest. It may read the internet, and nothing here. */
async function cosign(args: string[], key?: string): Promise<{ ok: boolean; said: string }> {
  const image = readFileSync("cosign.yaml", "utf8").match(/^image: (\S+)/m)?.[1] ?? "";
  readImage(image);
  const alone = ["run", "--rm", "--read-only", "--cap-drop", "ALL", "--security-opt", "no-new-privileges", "--tmpfs", "/tmp:mode=1777", "--env", "TUF_ROOT=/tmp/tuf", ...(key ? ["--env", "KEY"] : [])];
  try {
    await promisify(execFile)("docker", [...alone, image, ...args], { timeout: 180_000, maxBuffer: 64 * 1024 * 1024, env: { ...process.env, KEY: key } });
    return { ok: true, said: "" };
  } catch (error) {
    return { ok: false, said: (error as { stderr?: string }).stderr || (error as Error).message };
  }
}
