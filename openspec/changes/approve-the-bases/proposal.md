# Proposal

## Why

Every app stands on an image that strangers made: the language, a few libraries, and often a shell that nobody needs. If each team picks its own, nobody knows who mends them, and a fix takes weeks. With a short list and copies of our own, a mended base reaches all five apps the same morning.

## What Changes

- One small file for each image that we did not make: what for, who made it, how we know that, when it ends
- Platform proposes a new image, Security agrees. A new build of a known one goes in quickly
- Two bases for the four usual types of component, Java 25 and Node 26: small, without a shell, never as root
- Signed copies at our own address, named after the day, never moved or deleted
- One base that we build ourselves, `debian-13`, for components of type `custom` only
- Pave tells each app about a new copy at once, and about the end of a base 90 days before

## Capabilities

### New Capabilities

- `approved-list`: which images we may use, who agrees to a new one, how a team asks, how one is taken off
- `copies`: from the maker's proof to our signed copy, and how the apps hear of it
- `own-base`: `debian-13`, what is in it, who may use it, when it is built again
- `end-of-life`: the month a base ends, 90 days to move, nothing new afterwards

### Modified Capabilities

None. This is the first change.

## Impact

- Owner: Platform. A change of a workflow that signs needs two other readers, one from Security.
- Leans on `company-specs/image-file`, `company-specs/evidence`, `security-scanning/look`, `platform-cli/clock`, `platform-cli/portal-pages`, and `security-guardrails/rules` for blocked images.
- Used by `platform-workflows/base-lock`, which signs nothing on another base, and by `platform-clusters/last-check`, which starts nothing of others but these copies.
- Whatever the clusters run and we did not build needs a file here first: about sixty, most of the work.
- If this repository is broken, no new copy comes out. What is there stays.
