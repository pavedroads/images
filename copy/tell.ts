// node copy/tell.ts <name>...: which of these copies can everybody read now, with our signature? Those are written into pave-request.json, and Pave tells each app that stands on one.
// It runs without a sign-in to the registry, so it sees what a stranger sees.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { readCard, readImage } from "./card.ts";
import { signedCopy } from "./ours.ts";

export type Request = { apiVersion: string; kind: "Request"; ask: "copy"; images: { name: string; digest: string }[] };
export const request = (images: Request["images"]): Request => ({ apiVersion: "pavedroads.dev/v1", kind: "Request", ask: "copy", images });

if (import.meta.main) {
  const there: Request["images"] = [];
  for (const name of process.argv.slice(2)) {
    const card = existsSync(`${name}.yaml`) ? readCard(readFileSync(`${name}.yaml`, "utf8"), name) : undefined;
    if (card && await signedCopy(card)) there.push({ name, digest: readImage(card.image).digest });
    console.log(there.at(-1)?.name === name ? `told Pave  ${name}` : `not told   ${name}: nobody outside can read a signed copy of it`);
  }
  if (there.length > 0) writeFileSync("pave-request.json", JSON.stringify(request(there), null, 2));
}
