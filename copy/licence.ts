// Does the licence of an image let us give a copy to everybody? A person reads it at the maker and writes it into licences.json, with the address where it stands.
// The image often says it in a label too, and then both have to be right. Somebody who knows the law has not read them yet: LIST.md says so.
import { readFileSync } from "node:fs";

/** Licences that let anybody pass a program on, unchanged. A new one comes in through a pull request that Security reads. */
const ALLOWED = ["Apache-2.0", "MIT", "ISC", "BSD-2-Clause", "BSD-3-Clause", "PostgreSQL", "MPL-2.0", "LGPL-2.1-or-later", "GPL-2.0-only", "GPL-2.0-or-later", "GPL-3.0-only", "GPL-3.0-or-later", "GPL-2.0-only WITH Classpath-exception-2.0"];

export type Licences = Record<string, { licence: string; read: string }>;
export const licences = (): Licences => JSON.parse(readFileSync(`${import.meta.dirname}/licences.json`, "utf8"));

export function mustAllowCopies(name: string, ours: string | undefined, label: string | undefined): void {
  const no = [ours, label].filter(one => one !== undefined).flatMap(one => one.replaceAll(/[()]/g, "").split(/ (?:AND|OR) /)).find(one => !ALLOWED.includes(one.trim()));
  if (no) throw new Error(`${name} is not copied: its licence is ${no}, and we don't know that it lets us give a copy to everybody. Take another image, or ask Security.`);
  if (!ours) throw new Error(`${name} is not copied: nobody has read its licence. Read it at its maker, and write it into copy/licences.json with the address where it stands.`);
}
