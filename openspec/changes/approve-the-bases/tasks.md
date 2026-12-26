# Tasks

## 1. Try what nobody has tried

- [x] 1.1 Copy `java-25`, the first image that `platform-workflows` waits for, with a first form of the workflow on `main`: check its maker, copy, sign as our copy, read it back without a sign-in. Compare the digest with the maker's, see that our statement names `platform-images`, `main` and the `use`, and write down whether its maker's signature came along. If a new package is private at first, an owner opens it by hand, once for each image: find that out before group 3.
  - Seen on 25 December 2026, for thirteen images: the digest is the maker's, our statement names `platform-images`, `main` and the `use`. The maker's signature does not come along, and stays at the address that our statement names. The new packages were private at first, and an owner opened them. New ones in two other repositories were public from their first push.
- [ ] 1.2 Let Pave's App start Dependabot in one of our repositories through the API. See that the pull request moves one line, and that it comes within ten minutes.
  - Open: Pave's App is there, and makes Dependabot look at once when there is a new copy (tested in `platform-cli`). Nobody has seen it bring a real new digest yet.
- [ ] 1.3 Build `debian-13` twice on one day, for two kinds of machine. Compare the layers: one above Debian's in each. Compare the packages: the same list twice.
  - Open: `debian-13` is not written yet.
- [ ] 1.4 Go through the images that the three clusters start: about sixty, counted on 25 December. The list shows for each one its maker, its proof and its licence, and first of all those that we may not copy in public, or whose maker signs nothing and has no second place. A mirror that only follows the first place does not count, and on 25 December we knew nothing better for `nats-box` and `nats-exporter`. `buildkit` is signed after all: by the shared builder of Docker, on the record beside the image of each machine. Where there is no second place, as for `barman-cloud`, two people read the digest from two networks and write that into the file (`company-specs/image-file`). While one real person is alone, that one reads it from both, and the file says "no second person". The day when we look again goes into `team-platform/org/calendar.yaml`.
  - Open: thirteen are on the list, and the others are not. For `barman-cloud`, `nats-box` and `nats-exporter` a program read the digest on two networks. The two names in the files are invented, so a person still has to do it.

## 2. The list

- [ ] 2.1 Write the files for `java-25`, `node-26`, `debian-13` and the tools of the shared build, because `platform-workflows` waits for them. Then write one for each image that the clusters start. The check of `company-specs/image-file` passes for all.
  - Open: the thirteen that are there pass the check. `debian-13` and the rest of what the clusters start are missing.
- [ ] 2.2 Write the check for a new image, in one run with `repository.yml`, so that a red one holds the merge up. A licence that forbids a public copy, a base that starts as root, a line with `latest` and a file without a digest are each refused.
  - Open: all four are refused, and so are a wrong signer and a changed digest. `repository.yml` runs beside this check, and `main` takes a change by pull request only. But a red check holds nothing up yet: `company-org` has to name the checks that a merge needs.
- [ ] 2.3 Write what was turned down, why, and what to use instead into one plain file, `turned-down.yaml`. With `platform-cli/portal-pages`, see it on the page of the list in the portal, beside what is on it and a link to our form "a wish". Test it later with a person from another team who wants Python: they find the answer without help.
  - Open: the page is in the portal since 25 December: each image, until when it is looked after, which apps stand on it, and what was turned down. The file `turned-down.yaml` is not written yet, so the reasons stand in `LIST.md`, and nobody has tried the question about Python.
- [ ] 2.4 Let Dependabot move one digest, then change the signer in the same pull request. With `security-guardrails/approval`, see that the first goes in, and that the second waits for Security.
  - Open: Dependabot reads our files and moves the one line `image:`. Nobody has changed a signer in such a request yet, to see that it waits for Security.
- [ ] 2.5 Take one image off with one yes from Security. See that the next build on it is refused, that what runs goes on, and that its team hears of it. Then name one day of another in `security-guardrails/blocked.yaml`: a build on that day is refused, one on the day before passes.
  - Open: an image that stands in `blocked.yaml` is not copied, and the shared build refuses to build on it (tests, here and in `platform-workflows`). No image was taken off with a yes from Security yet.
- [ ] 2.6 By hand, later, because it takes a person who knows the law: let them read the licences. Their answer stands on the page of the list, so that a team can see it.
  - Open: by hand, later.

## 3. The copies

- [x] 3.1 Write the check of the maker for all four ways that the file knows. The tests show a wrong signer, a wrong digest, a second registry that disagrees, and an unsigned image in one place whose digest moved while the two names stayed: nothing is copied.
  - Seen on 25 December 2026 with real images, for all four ways. Three pull requests with a wrong file were refused on GitHub, and closed.
- [ ] 3.2 Write a tiny program in Java, in Node and for the shell of `debian-13`. Give the run a base that can't start them, then the maker's Java image with a shell. See that it stops both times.
  - Open: done for Java and Node, with a real base that can't start them and the maker's Java image with a shell. `debian-13` has no tiny program yet.
- [x] 3.3 Write the copy workflow. Break it after each step and start it again: the test shows one copy, one name and one signature.
  - Seen: broken before the name and before the signature, in a test. Broken after the signature, on GitHub: the second run signed nothing again, and there is one copy, one name and one signature. That first run ended before it told Pave, and five copies were forgotten. Now the next run tells them, also when it copies nothing: seen on GitHub, thirteen of thirteen.
- [ ] 3.4 Make two copies on one day. See `-2`, see that the first name still means the first image, and that a try to move it stops the run.
  - Open: seen in a test only. No maker had a second build on that day.
- [ ] 3.5 Copy what the clusters start. At first their store was filled straight from the makers. See that each image there is now our copy with our statement, and that the clusters start from nothing with the last check on (`platform-clusters/last-check`).
  - Open: the databases, topics and files of the apps start from our copies. The platform itself still starts from the makers' images.
- [ ] 3.6 Sign a strange image from a branch, and push another one by hand under our name. See that `platform-workflows/base-lock` refuses both. Let Dependabot move a line of the copy workflow, change one of the programs it runs, and see that both wait for two readers besides the writer, one from Security (`security-guardrails/approval`).
  - Open: a strange thing that was signed from a branch is refused when the check names `main`, and believed when it names only our repository. `platform-workflows/base-lock` was not asked yet.
- [ ] 3.7 Tell Pave about a new copy of `node-26`, on which the five apps of the demo stand. See that each has a pull request within ten minutes. Leave one out on purpose, and see that it has one after Dependabot's next look.
  - Open: Pave hears of every copy, and makes Dependabot look at once in each app that stands on it (tested in `platform-cli`). Since the five apps are there, no new `node-26` has come, so nobody has seen the five requests.
- [ ] 3.8 Let Porthos look inside the run. Until it does, the run says "not looked". A base with a serious flaw that the last copy did not have is refused, and one with an old flaw goes through.
  - Open: the run does not ask Porthos yet, so it says "not looked".
- [x] 3.9 Draw the way of a copy, and show it at the top of the README. A test compares the drawing with the cards, and the check of `platform-workflows` with the jobs. Seen on 26 December: with one more word at `use`, and with one more job, it was red and named it.

## 4. Our own base

- [ ] 4.1 Write `debian-13` with its one layer. The test compares it with Debian's image: certificates, one user, newer packages, nothing else.
  - Open: not begun.
- [ ] 4.2 Let Pave start its build every working day, together with `platform-cli/clock`. See that a day without news publishes nothing, and that a mended package is out the next morning.
  - Open: not begun.
- [ ] 4.3 Name `debian-13` in a Dockerfile of type `api`, and start the bare image in a cell. Both are refused, and the first answer names the right base.
  - Open: not begun.

## 5. The end of a base

- [ ] 5.1 Give a test base an end that is near, and move the clock of the test. See the issue for Platform, the pull requests after that, and the refusal on the first day of the next month.
  - Open: Pave writes a card 90 days before the end (tested in `platform-cli`), and an image on a base that has ended gets no "ready" (tested in `security-scanning`). The requests that move the apps are not written yet.
- [ ] 5.2 On that day, start the old app again on another machine and go back to the version before it. Both work, and the test shows it.
  - Open: not begun.
- [ ] 5.3 With `platform-cli/portal-pages`, see the ends, what follows and the apps that still stand on each base on the page of the list. Compare it by hand with the Dockerfiles of all apps.
  - Open: the page is there, with the ends and the apps on each base. Nobody has compared it with the Dockerfiles by hand.
- [ ] 5.4 Compare every end with what its maker says, once a month. Change one month in a test, and see that every date that hangs on it moves.
  - Open: not begun.
