// The programs can be right and the workflow around them wrong. So this reads copy.yml and holds the lines that decide who signs, and when.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { parse } from "yaml";
import { COPY } from "../ours.ts";

type Step = { name?: string; id?: string; if?: string; uses?: string; run?: string; with?: Record<string, unknown> };
type Job = { needs?: string | string[]; if?: string; permissions: Record<string, string>; steps: Step[]; outputs?: Record<string, string> };
const { on, permissions, jobs } = parse(readFileSync(".github/workflows/copy.yml", "utf8")) as { on: Record<string, any>; permissions: object; jobs: Record<string, Job> };
const { look, copy, tell, issue } = jobs as Record<"look" | "copy" | "tell" | "issue", Job>, MAIN = "github.ref == 'refs/heads/main'";
const step = (job: Job, what: RegExp): Step => job.steps.find(one => what.test(`${one.uses} ${one.run}`))!;
const handedOn = (list: string): string => `\${{ !cancelled() && needs.look.outputs.${list} != '' && needs.look.outputs.${list} != '[]' }}`;

describe("the workflow that signs", () => {
  test("does nothing from another branch, and nobody's pull request starts it", () => {
    assert.deepEqual(Object.keys(on).sort(), ["push", "repository_dispatch", "schedule", "workflow_dispatch"]);
    assert.deepEqual(on.repository_dispatch, { types: ["copy"] }, "it runs on main, and what the sender wrote is read by nobody");
    assert.doesNotMatch(JSON.stringify(jobs), /client_payload/);
    assert.deepEqual(on.push.branches, ["main"]);
    assert.equal(look.if, MAIN);
    assert.equal(tell.if, `\${{ !cancelled() && ${MAIN} }}`);
    assert.deepEqual([copy.needs, issue.needs], ["look", "look"], "without the look they have nothing to do");
    assert.deepEqual([copy.if, issue.if], [handedOn("names"), handedOn("refused")]);
  });
  test("signs once, in the one job that may", () => {
    const sign = step(copy, /^actions\/attest@/);
    assert.equal(sign.if, "steps.copy.outputs.signed == 'no'");
    assert.equal(sign.with!["predicate-type"], COPY);
    assert.equal(copy.steps.find(one => one.id === "copy")!.run, 'node copy/copy.ts "$NAME" | tee -a "$GITHUB_STEP_SUMMARY"');
    assert.deepEqual(permissions, {});
    assert.deepEqual(Object.entries(jobs).filter(([, job]) => /write/.test(JSON.stringify(job.permissions))).map(([name, job]) => [name, Object.keys(job.permissions).filter(right => job.permissions[right] === "write")]), [["copy", ["packages", "id-token", "attestations"]], ["issue", ["issues"]]]);
  });
  test("a refused card gets an issue and leaves the run green, and everything else that breaks makes it red", () => {
    assert.equal(step(look, /copy\/look\.ts/).run, "node copy/look.ts || [ $? = 3 ]");
    assert.deepEqual(look.outputs, { names: "${{ steps.look.outputs.names }}", refused: "${{ steps.look.outputs.refused }}" });
  });
  test("every run tells about the copies of the last day, also when it copied nothing", () => {
    assert.deepEqual(tell.needs, ["look", "copy"]);
    assert.equal(step(tell, /copy\/tell\.ts/).run, 'node copy/tell.ts | tee -a "$GITHUB_STEP_SUMMARY"');
    assert.equal(step(tell, /^actions\/upload-artifact@/).if, "${{ !cancelled() }}");
  });
});
