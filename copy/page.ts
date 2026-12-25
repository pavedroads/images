// node copy/page.ts: writes the table of LIST.md from the cards. The words around the table are written by hand.
// A test compares the two, so the page can't fall behind.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { type Card, readCard } from "./card.ts";
import { type Licences, licences } from "./licence.ts";

const BEGIN = "<!-- from here on: node copy/page.ts -->", END = "<!-- up to here -->";
const USES: Record<string, string> = { base: "Apps stand on it", tool: "Helps while we build or look. Never ships", "as-is": "Runs unchanged" };

export const cards = (folder = "."): Card[] =>
  readdirSync(folder).filter(file => file.endsWith(".yaml")).sort().map(file => readCard(readFileSync(`${folder}/${file}`, "utf8"), file.slice(0, -5)));

/** Without the tag, so that a new version of the same image changes nothing here. */
const place = (image: string): string => `\`${image.split("@")[0]!.replace(/:[^:/]+$/, "")}\``;
const purpose = (name: string): string => readFileSync(`${name}.yaml`, "utf8").match(/^purpose: (.+)$/m)?.[1] ?? "";

function proof({ maker }: Card): string {
  if ("sameAs" in maker) return `Signed by nobody. The same digest lies at ${place(maker.sameAs)}, which its maker fills too`;
  if ("comparedBy" in maker) return `**Signed by nobody, and in one place only.** Compared by ${Object.keys(maker.comparedBy).join(" and ")}, see below`;
  if ("key" in maker) return "Signed with a key of its maker";
  return maker.signer.startsWith("https://github.com/") ? `Signed by the workflow \`${maker.signer.replace("https://github.com/", "").replace("/.github/workflows/", ": ").replace(/@.*/, "")}\`` : `Signed by \`${maker.signer}\``;
}

export function table(all: Card[], read: Licences): string {
  const rows = Object.keys(USES).flatMap(use => all.filter(card => card.use === use).map(card => {
    const licence = read[card.name];
    return `| [\`${card.name}\`](${card.name}.yaml) | ${purpose(card.name)} | ${place(card.image)} | ${proof(card)} | ${licence ? `[${licence.licence}](${licence.read})` : "Nobody has read it"} | ${card.ends} |`;
  }));
  return ["| Name | What for | Whose | How we know its maker | Licence | Ends |", "|---|---|---|---|---|---|", ...rows].join("\n");
}

export function page(old: string): string {
  const [before, rest] = old.split(BEGIN), after = rest?.split(END)[1];
  if (before === undefined || after === undefined) throw new Error(`LIST.md has lost its two lines "${BEGIN}" and "${END}"`);
  return `${before}${BEGIN}\n\n${table(cards(), licences())}\n\n${END}${after}`;
}

if (import.meta.main) writeFileSync("LIST.md", page(readFileSync("LIST.md", "utf8")));
