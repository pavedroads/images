// Looks at an image before we copy it, in a job that can neither write nor sign:
// is its card right, has Security nothing against it, does its licence allow a copy, do we know its maker, and for a base: does it start as 65532, has it no shell, does a tiny program run on it?
//   node copy/look.ts                  every card without a signed copy of ours
//   node copy/look.ts node-26 nats     only these, also when there is a copy. For a pull request
// It ends with 0 when all is well, with 3 when a card was refused, and with 1 when something broke or GitHub gave no clear answer.
import { execFile } from "node:child_process";
import { appendFileSync, readFileSync, readdirSync } from "node:fs";
import { promisify } from "node:util";
import { type Card, readCard, readImage } from "./card.ts";
import { licences, mustAllowCopies } from "./licence.ts";
import { type World, knowMaker, world } from "./maker.ts";
import { NoAnswer, complain, signedCopy } from "./ours.ts";
import { type Descriptor, Missing, type Registry } from "./registry.ts";

const run = (program: string, args: string[]) => promisify(execFile)(program, args, { timeout: 300_000, maxBuffer: 256 * 1024 * 1024 });
export const NOBODY_ELSE = "65532";
/** The machines that our apps are built for. Whatever a base holds for others, nothing of ours stands on it. */
const MACHINES = ["linux/amd64", "linux/arm64"];

export type About = { machine: string; digest: string; user: string; licence: string | undefined };
/** What the image says about itself, for each machine it was built for. */
export async function about(from: Registry, repo: string, digest: string): Promise<About[]> {
  const top = (await from.document(repo, digest)).json, found: About[] = [];
  const images = (top.manifests as Descriptor[] | undefined)?.filter(one => one.platform?.architecture !== "unknown").map(one => one.digest) ?? [digest];
  for (const image of images) {
    const { os, architecture, config } = JSON.parse((await from.blob(repo, (await from.document(repo, image)).json.config.digest)).toString("utf8")) as { os?: string; architecture?: string; config?: { User?: string; Labels?: Record<string, string> | null } };
    found.push({ machine: `${os}/${architecture}`, digest: image, user: config?.User || "root", licence: config?.Labels?.["org.opencontainers.image.licenses"] });
  }
  return found;
}

export function mustBeNobody(name: string, all: string[]): void {
  const wrong = all.find(user => !/^65532(:65532)?$/.test(user));
  if (wrong || all.length === 0) throw new Error(`${name} is not copied: it starts as ${wrong ?? "nobody knows whom"}, and a base starts as user ${NOBODY_ELSE}. The maker has often a second image for that, such as "nonroot".`);
}

/** The names of all files, one on a line, as "docker export" gives them. */
export function mustHaveNoShell(name: string, machine: string, files: string): void {
  const shell = files.split("\n").find(file => /(^|\/)(sh|bash|dash|ash|zsh|ksh|busybox|toybox)$/.test(file) && !file.startsWith("usr/share/"));
  if (shell) throw new Error(`${name} is not copied: it brings the shell /${shell} (${machine}), and a base for the four types has none, because a shell helps a thief.`);
}

/** The names of all files of an image, also of one for another machine: nothing in it starts. */
async function filesOf(name: string, image: string, machine: string): Promise<string> {
  const box = (await run("docker", ["create", "--name", `images-look-${name}-${process.pid}-${machine.split("/")[1]}`, "--platform", machine, "--network", "none", image, "nothing"])).stdout.trim();
  try {
    return (await run("bash", ["-c", 'set -o pipefail; docker export "$1" | tar -t', "files", box])).stdout;
  } finally {
    await run("docker", ["rm", box]);
  }
}

/** One tiny program for each language. A base for another language needs one first. */
const TRY = `${import.meta.dirname}/try`, TINY: Record<string, string> = { node: "hello.js", java: "hello.jar" };

export async function mustStart(name: string, image: string): Promise<void> {
  const tiny = TINY[name.split("-")[0]!];
  if (!tiny) throw new Error(`${name} is not copied: nobody has written a tiny program for it. Put one into copy/try and its name into copy/look.ts.`);
  if (tiny === "hello.jar") await run(`${TRY}/make.sh`, []).catch(error => { throw new Error(`${name} is not copied: our tiny Java program was not made, so we can't try it. That needs a Java kit (JDK), 21 or newer, on this computer. It said: ${String(error.stderr || error.message).trim().slice(0, 300)}`); });
  const box = ["run", "--rm", "--network", "none", "--read-only", "--cap-drop", "ALL", "--security-opt", "no-new-privileges", "--memory", "256m", "--volume", `${TRY}:/try:ro`];
  const said = await run("docker", [...box, image, `/try/${tiny}`]).then(done => done.stdout.trim(), error => `nothing, and ended with "${String(error.stderr || error.message).trim().slice(0, 300)}"`);
  if (said !== `hello from user ${NOBODY_ELSE}`) throw new Error(`${name} is not copied: our tiny program should say "hello from user ${NOBODY_ELSE}" on it. It said ${said}.`);
}

export async function look(card: Card, it: World = world): Promise<string> {
  const { host, repo, digest } = readImage(card.image);
  if ((await it.blocked()).includes(digest)) throw new Error(`${card.name} is not copied: Security blocked this one image. Take another build of it.`);
  const machines = await about(it.open(host), repo, digest).catch(error => {
    throw error instanceof Missing && error.status === 404 ? new Error(`${card.name} is not copied: its maker has no image with the digest ${digest}. Was it changed by hand? Take it from the maker again.`) : error;
  });
  for (const { licence } of machines) mustAllowCopies(card.name, licences()[card.name]?.licence, licence);
  const maker = await knowMaker(card, it);
  if (card.use === "base") {
    mustBeNobody(card.name, machines.map(one => one.user));
    const ours = machines.filter(one => MACHINES.includes(one.machine));
    if (ours.length === 0) throw new Error(`${card.name} is not copied: it holds nothing for ${MACHINES.join(" or ")}, and our apps are built for these.`);
    for (const { machine, digest } of ours) {
      mustHaveNoShell(card.name, machine, await filesOf(card.name, card.image.replace(/@.*/, `@${digest}`), machine));
    }
    await mustStart(card.name, card.image);
  }
  return Object.entries(maker).map(([way, what]) => `${way} ${typeof what === "object" ? Object.keys(what).join(" and ") : what}`).join(", ");
}

if (import.meta.main) {
  const asked = process.argv.slice(2), good: string[] = [], refused: { name: string; why: string }[] = [], said: string[] = [];
  const say = (line: string): void => { console.log(line); said.push(line); };
  let unsure = false;
  const all = readdirSync(".").filter(file => file.endsWith(".yaml")).map(file => file.slice(0, -5));
  for (const name of asked.length > 0 ? asked : all) {
    try {
      const card = readCard(readFileSync(`${name}.yaml`, "utf8"), name);
      if (asked.length === 0 && await signedCopy(card)) { say(`there      ${name}`); continue; }
      say(`${asked.length > 0 ? "good" : "missing"}    ${name}: ${await look(card)}`);
      good.push(name);
    } catch (error) {
      const why = (error as Error).message;
      if (error instanceof NoAnswer) unsure = true;      // nobody refused this card, so Platform gets no issue about it
      else refused.push({ name, why });
      said.push(`${error instanceof NoAnswer ? "no answer " : "refused   "} ${name}: ${why}`);
      complain(name, why);
    }
  }
  if (good.length > 0) say("not looked for known flaws in these: Porthos, our scanner, has no version yet that could be asked here. It looks at every base each day at 05:00");
  // Words of strangers' registries stand in it, so it is a block of code: nothing in it is a link.
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `~~~text\n${said.join("\n").replaceAll("~~~", "")}\n~~~\n`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `names=${JSON.stringify(good)}\nrefused=${JSON.stringify(refused)}\n`);
  if (refused.length > 0) {
    console.log("What to do now: https://github.com/pavedroads/platform-images/blob/main/add-an-image.md#when-it-says-no");
    process.exitCode = 3;
  }
  if (unsure) process.exitCode = 1;
}
