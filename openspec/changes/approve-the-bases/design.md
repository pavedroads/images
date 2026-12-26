# Design

## Context

Every app stands on an image that somebody else made, and so do our databases and OpenRiti. This repository holds one small file for each, and two workflows: one copies, one builds `debian-13`. Its copies are public, on GitHub's registry. We read the layers of about forty images, checked some signatures, and counted about sixty that our clusters start. The first thirteen copies were made on 25 December 2026. A digest is a fingerprint: change one byte, and it is another one.

![A card names an image that somebody else made. After a merge, and every morning, a workflow checks where the image comes from, copies it unchanged into our registry and signs the copy, or tells Platform why not. Apps are built on these copies, and our build and our clusters use them too.](../../../docs/drawings/copies.png)

## Goals / Non-Goals

**Goals:** a fix of a base reaches a team the same morning. Nobody has to know the list, because the first check names the right base. A strange image under our own name is worth nothing.

**Non-Goals:** the form of the file (`company-specs/image-file`), who refuses (`platform-workflows/base-lock`, `platform-clusters/last-check`), whether an app is good itself.

## Decisions

**Copy, don't build.** The maker has the fixes on the day they come out, and brings a new build about every week. Ours would be later, and one more thing to look after. Our signature says "our copy of", with name and `use`, as a statement of our own type, and not the usual "built by us". The maker's own signature stays at the maker, at the address that our statement names.

**Google's distroless on Debian 13 for Java and Node.** There is no shell in it, it starts as user 65532, and it is signed. Java's October fixes were in on the day Temurin had them. Looked at:
- Red Hat's hardened images: good and signed, but 32 days for the same fixes, and our scanner can't read them yet.
- Docker's hardened ones: always ask for a sign-in.
- Chainguard's free ones: the newest version only.
- Ubuntu's small ones: not signed.

**The digest decides, not the signature.** The same signer signs the image we want, the one that starts as root, the one with a shell, and the Python we turned down.

**A base of our own for `custom`.** Many images on the web stand on plain Debian, so plain Debian on our list would let them pass for ours. One layer of ours on top makes it unmistakable, and brings fixes in between: up to 25 days pass between two images of Debian. The digest changes with every build, so we compare the packages.

**Debian signs nothing,** so we compare Docker Hub, Amazon's public registry and the list that Debian's builders keep on GitHub. All three come from the same hands.

**`barman-cloud`, the helper that backs up our databases,** is unsigned and lies in one place only. So two people read its digest from two networks (`comparedBy` in `company-specs/image-file`). The file keeps the first letters of the digest behind each name, so a newer build needs both again. A mirror that only follows the first place is no second one.

**Not on the list today** (`turned-down.yaml`, shown in the portal): Python, because Google's has old open flaws and Red Hat's we can't look into. A base for Go, because all ten other images of Google that we tried stand on the same layers and would pass for it.

**The tag is the day,** without a letter and without `latest`, because Dependabot sorts tags and would go wrong with both. It reads the line `image:` in our files as it is, without quotes, and skips a file that holds a full date.

**Porthos looks inside the run,** in its published version and in a job that can't sign. So no run needs a token for another repository. It signs nothing here, because `ready` is about an app. The run may say no in public, because no app of ours stands on that image yet.

**Pave tells the apps.** The run leaves `pave-request.json` with the word `copy`, and Pave starts Dependabot in each app through GitHub's API, which can do that since 15 December 2026. Each run on `main` names every copy that was signed in the last 26 hours, not only its own, so one that a broken run signed is not forgotten. Pave reads green runs only. So a refused card opens an issue and leaves the run green, or it would hide the new copies of all others.

**No answer is not a no.** When GitHub does not say clearly whether our signed copy is there, the run copies, signs and tells nothing about that image, and ends red. A guess would sign a second time, or keep a copy from the apps.

## Risks / Trade-offs

- [The maker is broken into] → Its signature is real, and our copy is bad the same day. What helps: an app reaches only what its file names, a release starts with 10%, and Security takes the base off, or blocks that one day in `security-guardrails/blocked.yaml`.
- [Whoever may write here can push any image under our name, from any branch] → Only a signature from `main` counts, so every check names the workflow and `main`, never the repository alone, and Porthos compares the names with Git every day.
- [Until the check `approval` holds up a merge here, one person alone can change what gets our signature] → A change already needs a pull request, and the pages say what is missing. `company-org` switches the check on, before anybody else may write here.
- [One part of a cluster brings many images, and some start more by themselves] → Each needs a file, or it does not start. They move together with their part in `platform-clusters`, not by Dependabot here.
- [A public copy makes us a distributor] → We read each licence before the yes. Somebody who knows the law should read the first ones.
- [A new base breaks an app] → Each app tests it in its own pull request.
- [An image on GitHub's registry can't be made private again, and tidying up deletes proofs] → We copy only what may be public, and delete nothing.

## Not tried yet

- One whole copy with the look of Porthos in it. Everything else was seen on 25 December 2026: check, try, copy, sign, read back without a sign-in. The thirteen packages were private at first, and an owner opened them. Since then our organisation allows public packages, and a new one is public from its first push: seen in two other repositories, not here yet.
- Pave starting Dependabot through the API.
- `debian-13` for two kinds of machine.
- Which of the sixty their makers sign, and whether each licence allows a public copy.
