// node copy/issue.ts: one issue for Platform for each card that was refused. What was refused comes in $REFUSED, from look.ts.
// The words in it come from strangers' registries, so they stand in a block of code: nobody is called by name, and nothing in them is a link.
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const { REFUSED = "[]", RUN = "" } = process.env, REPO = "pavedroads/platform-images";
const gh = async (...args: string[]): Promise<string> => (await promisify(execFile)("gh", args, { timeout: 60_000 })).stdout;

const open = (JSON.parse(await gh("issue", "list", "--repo", REPO, "--state", "open", "--author", "app/github-actions", "--limit", "200", "--json", "title")) as { title: string }[]).map(one => one.title);
for (const { name, why } of JSON.parse(REFUSED) as { name: string; why: string }[]) {
  const title = `${name} was not copied`;
  if (open.includes(title)) { console.log(`there is an open issue already: ${title}`); continue; }
  const body = `Nothing was copied, and the apps keep the copy they have.\n\n~~~text\n${why.replaceAll("~~~", "")}\n~~~\n\nWhat to do now stands on the page [How to add an image](https://github.com/${REPO}/blob/main/add-an-image.md#when-it-says-no). It happened in [this run](${RUN}). Close this issue when it is solved.\n`;
  console.log(await gh("issue", "create", "--repo", REPO, "--title", title, "--body", body));
}
