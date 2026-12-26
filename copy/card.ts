// Reads a card. It is flat, one `name: value` on a line, so no YAML library is needed where we sign.
// The whole form is the contract `image-file` in the repository `company-specs`. Here stands what a copy leans on, and nothing unknown is let through.
import { createPublicKey } from "node:crypto";
import { isDigest } from "./registry.ts";

export const NOBODY = "no second person";
export type Maker = { signer: string; issuer: string } | { key: string } | { sameAs: string } | { comparedBy: Record<string, string> };
export type Card = { name: string; use: string; image: string; ends: string; maker: Maker };
export type Place = { host: string; repo: string; digest: string };

const KEYS = ["apiVersion", "kind", "name", "owner", "purpose", "use", "image", "signer", "issuer", "key", "sameAs", "comparedBy", "build", "next", "ends"];
const LINE = /^([A-Za-z]+): +(?:"([^"\\]*)"|'([^']*)'|([^\s"'#].*?))(?: +#.*)?$/;

/** `file` is the name of the file without `.yaml`. */
export function readCard(text: string, file: string): Card {
  const lines = new Map<string, { value: string; at: string }>();
  for (const [k, line] of text.split("\n").entries()) {
    if (/^\s*(#.*)?$/.test(line)) continue;
    const [, key = "", ...values] = line.match(LINE) ?? [], at = `${file}.yaml:${k + 1}`;
    if (!KEYS.includes(key)) throw new Error(`${at}: "${line.trim()}" is not a line of a card. The page add-an-image.md shows one.`);
    if (lines.has(key)) throw new Error(`${at}: ${key} stands there twice.`);
    lines.set(key, { value: values.find(value => value !== undefined)!, at });
  }
  const is = (key: string, right: (value: string) => boolean, no: (value: string) => string): string => {
    const { value = "", at = `${file}.yaml` } = lines.get(key) ?? {};
    if (!right(value)) throw new Error(`${at}: ${no(value)}`);
    return value;
  };
  is("kind", v => v === "Image", () => "kind: a card says Image.");
  const name = is("name", v => v === file && /^[a-z0-9][a-z0-9.-]{0,39}$/.test(v), v => `name: ${v || "nothing"}. It has to be the name of the file.`);
  const use = is("use", v => ["base", "tool", "as-is"].includes(v), v => `use: ${v} does not exist. Use base, tool, as-is.`);
  const image = is("image", v => /@sha256:[0-9a-f]{64}$/.test(v), () => "image: name it with its digest, or somebody else can change what we copy.");
  is("image", v => !v.startsWith(OURS), () => "image: ghcr.io/pavedroads holds our own copies. Name the place where its maker puts it.");
  const place = readImage(image), version = lines.has("build") ? undefined : name.match(/-(\d+)$/)?.[1];
  if (version && !new RegExp(`(^|\\D)${version}(\\D|$)`).test(image.split("@")[0]!)) {
    throw new Error(`${file}.yaml: the card is about version ${version}, and ${image.split("@")[0]} is another one. A new version gets a card of its own, so that nobody moves to it unseen.`);
  }
  const moving = [image.split("@")[0]!, lines.get("sameAs")?.value ?? ""].find(one => one.endsWith(":latest"));
  if (moving) throw new Error(`${file}.yaml: ${moving} is another image tomorrow, and nobody sees what changed. Name one version.`);
  const ends = is("ends", v => /^20\d\d-(0[1-9]|1[0-2])$/.test(v), () => "ends: the month its maker stops mending it, such as 2027-09. With a day in it, Dependabot skips this file and says nothing.");
  return { name, use, image, ends, maker: readMaker(key => lines.get(key)?.value, `${file}.yaml`, place) };
}

/** What lies here is our own copy, so it proves nothing about the image that it was made of. */
const OURS = "ghcr.io/pavedroads/";
/** These only follow Docker Hub. When somebody changes an image there, they change with it. */
const MIRRORS = ["mirror.gcr.io", "registry-1.docker.io", "index.docker.io", "registry.hub.docker.com"];

function readMaker(value: (key: string) => string | undefined, file: string, place: Place): Maker {
  const signer = value("signer"), issuer = value("issuer"), key = value("key"), sameAs = value("sameAs"), comparedBy = value("comparedBy");
  if ([signer ?? issuer, key, sameAs, comparedBy].filter(Boolean).length !== 1) {
    throw new Error(`${file}: Say how we know its maker: signer and issuer, or key, or sameAs for a maker who signs nothing, or comparedBy if there is no second place. Exactly one of them.`);
  }
  if (key) {
    keyFile(key, file);
    return { key };
  }
  if (sameAs) {
    const second = sameAs.split("/")[0]!;
    const no = sameAs.startsWith(OURS) ? "ghcr.io/pavedroads holds our own copies" : door(second) === place.host ? `${second} is where the image comes from` : MIRRORS.includes(second) ? `${second} only follows Docker Hub` : undefined;
    if (no) throw new Error(`${file}: sameAs: ${no}, so it is no second place. Is there no other one that the maker fills? Then two people compare the digest: comparedBy.`);
    readName(sameAs);
    return { sameAs };
  }
  if (comparedBy) return { comparedBy: readTwo(comparedBy, file, place.digest) };
  if (!signer || !issuer) throw new Error(`${file}: signer and issuer belong together.`);
  return { signer, issuer };
}

/** The card holds the public key itself, on one line. With the address of a key, whoever changes that page would change the maker. */
export function keyFile(line: string, file = "the card"): string {
  try {
    return createPublicKey({ key: Buffer.from(line, "base64"), format: "der", type: "spki" }).export({ type: "spki", format: "pem" }).toString();
  } catch {
    throw new Error(`${file}: key: write the maker's public key itself on one line, without the lines BEGIN and END.`);
  }
}

/** `{elin-berg: c669259e20ed, daniel-cho: c669259e20ed}`: who read which digest. So a new digest needs both again. */
function readTwo(text: string, file: string, digest: string): Record<string, string> {
  const inside = text.match(/^\{(.*)\}$/)?.[1]?.split(",").map(one => one.match(/^ *(no second person|[a-z0-9]+(?:-[a-z0-9]+)*): *["']?([0-9a-f]{12})["']? *$/)?.slice(1)) ?? [];
  const two = Object.fromEntries(inside.map(one => one ?? ["", ""])), names = Object.keys(two), first = digest.slice(7, 19);
  if (inside.length !== 2 || names.length !== 2 || names.includes("")) {
    throw new Error(`${file}: comparedBy: two names as on GitHub, in lower case, and behind each the first twelve letters of the digest they read, such as {elin-berg: ${first}, daniel-cho: ${first}}.`);
  }
  const late = names.filter(name => two[name] !== first);
  if (late.length > 0) throw new Error(`${file}: the digest begins with ${first} now, and ${late.join(" and ")} compared another one. Both read it again, from two networks, before we copy it.`);
  return two;
}

/** Docker Hub answers at another name than the one that people write. */
const door = (host: string): string => (host === "docker.io" ? "registry-1.docker.io" : host);

export function readImage(image: string): Place {
  const [, host = "", repo = "", digest = ""] = image.match(/^([a-z0-9.-]+\.[a-z]+)\/([a-z0-9/._-]+?)(?::[\w.-]+)?@(sha256:[0-9a-f]{64})$/) ?? [];
  if (!isDigest(digest)) throw new Error(`"${image}": write registry/name:tag@sha256:digest, with the name of the registry in front.`);
  return { host: door(host), repo, digest };
}

export function readName(name: string): { host: string; repo: string; tag: string } {
  const [, host, repo, tag] = name.match(/^([a-z0-9.-]+\.[a-z]+)\/([a-z0-9/._-]+):([\w.-]+)$/) ?? [];
  if (!host || !repo || !tag) throw new Error(`"${name}": write registry/name:tag, with the name of the registry in front.`);
  return { host: door(host), repo, tag };
}
