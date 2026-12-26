# Spec Delta

## Purpose

How an image of somebody else becomes our signed copy, and how the apps on it hear of a new one.

## ADDED Requirements

### Requirement: The maker's proof comes first

Before it is copied, an image SHALL pass the proof that its file names (`company-specs/image-file`). The same maker signs other images too, so the digest SHALL match as well. When nobody signs it, and its maker fills no second place, two people SHALL have compared this very digest.

#### Scenario: Signed by somebody else

- **WHEN** the new `node-26` is signed by somebody else than its file says
- **THEN** no copy is made, apps keep the copy they have, and Tom has an issue that names both signers

#### Scenario: Nobody signs it

- **WHEN** Mateo wants a newer build of the unsigned helper that backs up our databases
- **THEN** no copy is made until Elin and Daniel have both read its digest

### Requirement: Tried and looked at before we sign

A tiny program SHALL start on every new base, as user 65532, and Porthos SHALL look at the image (`security-scanning/look`). There SHALL be no new copy when the program does not start, when a base for the four types has a shell, or when Porthos finds a serious flaw that the copy before did not have.

#### Scenario: It does not start

- **WHEN** the maker's newest Java image can't start our tiny Java program
- **THEN** it is not copied, and refunds hears nothing of it

### Requirement: The copy is the same image

The copy SHALL have the maker's digest, for every kind of machine, and anybody SHALL be able to read it without signing in.

#### Scenario: The auditor compares

- **WHEN** the auditor reads the digest of `java-25:2026.12.24` at the maker and at our address
- **THEN** both are the same

### Requirement: Our signature says copy, and only main gives it

Each copy SHALL carry our statement "our copy of", never that we built it (`company-specs/evidence`). Only the copy workflow on `main` of `platform-images` can give one that counts. Whoever changes it, or a program it runs, needs two other readers, one from Security (`security-guardrails/approval`).

#### Scenario: From a branch

- **GIVEN** somebody changed the copy workflow on a branch, and signed a strange image with it
- **WHEN** refunds is built on that image
- **THEN** `platform-workflows/base-lock` refuses it, because the signature names the branch

### Requirement: Named after the day, written once

The name of a copy SHALL be its day, such as `2026.12.24`, and a second one on that day ends in `-2`. A name SHALL never be given twice or moved, there is no `latest`, and no copy is deleted. A run that is started again adds only what is missing.

#### Scenario: Two on one day

- **WHEN** the maker brings a fix at noon, after the morning's copy
- **THEN** the new copy is `2026.12.24-2`, and `2026.12.24` stays as it was

### Requirement: The apps hear of it at once

When a copy is signed, the run SHALL tell Pave, and Pave starts Dependabot in each app on it (`platform-cli/clock`). When a run breaks after it signed, the next one tells it. Dependabot's own look every working day finds what was missed.

#### Scenario: Twenty minutes past six

- **GIVEN** Porthos found a flaw in both bases at 06:00, and their maker has mended it
- **WHEN** both new copies are signed at 06:12
- **THEN** at 06:20 each of the five apps has a pull request that moves one line

### Requirement: The README opens with the way of a copy

The README SHALL open with a drawing of the way of an image from its maker to our signed copy, and of everybody who stands on it. It SHALL name every job of the workflow that copies, and every word that a card can have at `use`.

#### Scenario: A fifth job

- **WHEN** a pull request adds a job to `copy.yml`, and leaves the drawing as it was
- **THEN** the check is red, and names the job

#### Scenario: A card with a new word

- **WHEN** Elin writes a card whose `use` is a word that the drawing does not have
- **THEN** the test fails, and names the word
