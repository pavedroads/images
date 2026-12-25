# Tasks

## 1. Try what nobody has tried

- [ ] 1.1 Copy `java-25`, the first image that `workflows` waits for, with a first form of the workflow on `main`: check its maker, copy, sign as our copy, read it back without a sign-in. Compare the digest with the maker's, see that our statement names `images`, `main` and the `use`, and write down whether its maker's signature came along. If a new package is private at first, an owner opens it by hand, once for each image: find that out before group 3.
- [ ] 1.2 Let Pave's App start Dependabot in one of our repositories through the API. See that the pull request moves one line, and that it comes within ten minutes.
- [ ] 1.3 Build `debian-13` twice on one day, for two kinds of machine. Compare the layers: one above Debian's in each. Compare the packages: the same list twice.
- [ ] 1.4 Go through the images that the three clusters start: about sixty, counted on 25 December. The list shows for each one its maker, its proof and its licence, and first of all those that we may not copy in public, or whose maker signs nothing and has no second place. A mirror that only follows the first place does not count, and on 25 December we knew nothing better for `buildkit`, `nats-box` and `nats-exporter`. Where there is no second place, as for `barman-cloud`, two people read the digest from two networks and write that into the file (`specs/image-file`). While one real person is alone, that one reads it from both, and the file says "no second person". The day when we look again goes into `team-platform/org/calendar.yaml`.

## 2. The list

- [ ] 2.1 Write the files for `java-25`, `node-26`, `debian-13` and the tools of the shared build, because `workflows` waits for them. Then write one for each image that the clusters start. The check of `specs/image-file` passes for all.
- [ ] 2.2 Write the check for a new image, in one run with `repository.yml`, so that a red one holds the merge up. A licence that forbids a public copy, a base that starts as root, a line with `latest` and a file without a digest are each refused.
- [ ] 2.3 Write what was turned down, why, and what to use instead into one plain file, `turned-down.yaml`. With `pave/portal-pages`, see it on the page of the list in the portal, beside what is on it and a link to our form "a wish". Test it later with a person from another team who wants Python: they find the answer without help.
- [ ] 2.4 Let Dependabot move one digest, then change the signer in the same pull request. With `guardrails/approval`, see that the first goes in, and that the second waits for Security.
- [ ] 2.5 Take one image off with one yes from Security. See that the next build on it is refused, that what runs goes on, and that its team hears of it. Then name one day of another in `guardrails/blocked.yaml`: a build on that day is refused, one on the day before passes.
- [ ] 2.6 By hand, later, because it takes a person who knows the law: let them read the licences. Their answer stands on the page of the list, so that a team can see it.

## 3. The copies

- [ ] 3.1 Write the check of the maker for all four ways that the file knows. The tests show a wrong signer, a wrong digest, a second registry that disagrees, and an unsigned image in one place whose digest moved while the two names stayed: nothing is copied.
- [ ] 3.2 Write a tiny program in Java, in Node and for the shell of `debian-13`. Give the run a base that can't start them, then the maker's Java image with a shell. See that it stops both times.
- [ ] 3.3 Write the copy workflow. Break it after each step and start it again: the test shows one copy, one name and one signature.
- [ ] 3.4 Make two copies on one day. See `-2`, see that the first name still means the first image, and that a try to move it stops the run.
- [ ] 3.5 Copy what the clusters start. At first their store was filled straight from the makers. See that each image there is now our copy with our statement, and that the clusters start from nothing with the last check on (`clusters/last-check`).
- [ ] 3.6 Sign a strange image from a branch, and push another one by hand under our name. See that `workflows/base-lock` refuses both. Let Dependabot move a line of the copy workflow, change one of the programs it runs, and see that both wait for two readers besides the writer, one from Security (`guardrails/approval`).
- [ ] 3.7 Tell Pave about a new copy of `node-26`, on which the five apps of the demo stand. See that each has a pull request within ten minutes. Leave one out on purpose, and see that it has one after Dependabot's next look.
- [ ] 3.8 Let Porthos look inside the run as soon as it has a version. Until then the run says "not looked". A base with a serious flaw that the last copy did not have is refused, and one with an old flaw goes through.

## 4. Our own base

- [ ] 4.1 Write `debian-13` with its one layer. The test compares it with Debian's image: certificates, one user, newer packages, nothing else.
- [ ] 4.2 Let Pave start its build every working day, together with `pave/clock`. See that a day without news publishes nothing, and that a mended package is out the next morning.
- [ ] 4.3 Name `debian-13` in a Dockerfile of type `api`, and start the bare image in a cell. Both are refused, and the first answer names the right base.

## 5. The end of a base

- [ ] 5.1 Give a test base an end that is near, and move the clock of the test. See the issue for Platform, the pull requests after that, and the refusal on the first day of the next month.
- [ ] 5.2 On that day, start the old app again on another machine and go back to the version before it. Both work, and the test shows it.
- [ ] 5.3 With `pave/portal-pages`, see the ends, what follows and the apps that still stand on each base on the page of the list. Compare it by hand with the Dockerfiles of all apps.
- [ ] 5.4 Compare every end with what its maker says, once a month. Change one month in a test, and see that every date that hangs on it moves.
