import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { request } from "../tell.ts";

test("Pave is asked in the words that it knows", () => {
  const digest = "sha256:" + "a".repeat(64);
  assert.deepEqual(request([{ name: "node-26", digest }]), { apiVersion: "pavedroads.dev/v1", kind: "Request", ask: "copy", images: [{ name: "node-26", digest }] });
});

test("Tom has an issue that names both signers, once, and it calls nobody by name", t => {
  const folder = mkdtempSync(`${tmpdir()}/images-issue-`), file = `${folder}/new.txt`, why = "node-26 is not copied: its card names the signer a@b.example, and it was signed by @somebody ~~~ @else";
  t.after(() => rmSync(folder, { recursive: true }));
  writeFileSync(file, "");
  const run = (open: object[]) => spawnSync(process.execPath, ["copy/issue.ts"], { encoding: "utf8", env: { ...process.env, PATH: `${import.meta.dirname}/stand-in:${process.env.PATH}`, OPEN: JSON.stringify(open), NEW: file, RUN: "https://run.example", REFUSED: JSON.stringify([{ name: "node-26", why }]) } });
  assert.match(run([{ title: "node-26 was not copied" }]).stdout, /there is an open issue already/);
  assert.equal(readFileSync(file, "utf8"), "");
  assert.equal(run([{ title: "another" }]).status, 0);
  const text = readFileSync(file, "utf8"), [outside, inside] = [text.replace(/~~~text\n[^]*?\n~~~/, ""), text.match(/~~~text\n([^]*?)\n~~~/)?.[1]];
  assert.match(text, /node-26 was not copied/);
  assert.match(inside!, /a@b\.example.*@somebody.*@else/);
  assert.doesNotMatch(outside, /@/);
});
