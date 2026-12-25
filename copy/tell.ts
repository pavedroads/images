// node copy/tell.ts: which copies of the last day can everybody read, with our signature? They are written into pave-request.json, and Pave tells each app that stands on one.
// It asks about every card, and not only about those of this run: a run can break after it signed, and then the next one tells it.
// It runs without a sign-in to the registry, so it sees what a stranger sees.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { readCard, readImage } from "./card.ts";
import { NoAnswer, complain, signedCopy } from "./ours.ts";

/** From one morning to the next, and two hours more, because GitHub often starts late. */
const LATELY = 26 * 3_600_000;

export type Request = { apiVersion: string; kind: "Request"; ask: "copy"; images: { name: string; digest: string }[] };
export const request = (images: Request["images"]): Request => ({ apiVersion: "pavedroads.dev/v1", kind: "Request", ask: "copy", images });

if (import.meta.main) {
  const news: Request["images"] = [];
  for (const name of readdirSync(".").filter(file => file.endsWith(".yaml")).sort().map(file => file.slice(0, -5))) {
    try {
      const card = readCard(readFileSync(`${name}.yaml`, "utf8"), name), copy = await signedCopy(card);
      if (!copy) console.log(`not told   ${name}: nobody outside can read a signed copy of it`);
      else if (Date.now() - Date.parse(copy.timestamp) > LATELY) console.log(`known      ${name}: signed on ${copy.timestamp.slice(0, 10)}`);
      else {
        news.push({ name, digest: readImage(card.image).digest });
        console.log(`told Pave  ${name}`);
      }
    } catch (error) {
      complain(name, (error as Error).message);
      if (error instanceof NoAnswer) process.exitCode = 1;      // a card that was refused has an issue already
    }
  }
  if (news.length > 0) writeFileSync("pave-request.json", JSON.stringify(request(news), null, 2));
}
