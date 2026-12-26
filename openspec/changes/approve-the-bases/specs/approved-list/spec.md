# Spec Delta

## Purpose

Which images of others we may use, who agreed to them, and how a team gets one that is missing. What stands in a file is `company-specs/image-file`. Who refuses the rest is `platform-workflows/base-lock` and `platform-clusters/last-check`.

## ADDED Requirements

### Requirement: Platform proposes, Security agrees

A new image SHALL need somebody from Platform who writes its file and somebody from Security who agrees. Before the yes both SHALL see who makes it, who mends it and until when, that its licence allows a public copy, what Porthos found in it, and which app needs it.

#### Scenario: Elin wants a small web server

- **GIVEN** Elin has written a file for an image whose licence forbids a public copy
- **WHEN** Daniel opens the pull request
- **THEN** the check has already refused it, and names the licence

### Requirement: A new build of a known image goes quickly

When only the digest in a file changes, it SHALL count as a new version of the same thing (`company-org/dependency-updates`), so that a fix is not held up. One that two people compare (`company-specs/image-file`) waits for them. When any other line changes, a person SHALL read it, and a new address, signer or use needs Security, like a new image.

#### Scenario: Only the digest

- **GIVEN** Platform is at level 3 for updates
- **WHEN** Dependabot moves the digest of `java-25`, and every check passes
- **THEN** it goes in without a person

#### Scenario: The signer too

- **WHEN** the same pull request also changes the line `signer`
- **THEN** it waits until Amara or Daniel has agreed

### Requirement: The list begins with three bases

It SHALL begin with two bases for the four types (`platform-archetypes/component-types`), `java-25` and `node-26`, one for type `custom`, `debian-13`, the tools that build and look, and whatever the clusters run unchanged, such as the database and OpenRiti. No base of ours SHALL start as root, and no line SHALL hold a name such as `latest` that points to something else tomorrow.

#### Scenario: The same Java, but as root

- **WHEN** Tom proposes the maker's other Java image, which starts as root
- **THEN** the check refuses it: a base starts as user 65532

### Requirement: What is not on it says why

For an image that we looked at and turned down, the page of the list in the portal (`platform-cli/portal-pages`) SHALL say why, what to use instead, and when we look again. A team SHALL be able to ask for another image with our form "a wish" (`.github/front-door`), and a person answers.

#### Scenario: Chloe asks for Python

- **WHEN** Chloe looks for a base for Python on that page
- **THEN** it shows what was found: one had old open flaws, and our scanner can't read the other
- **AND** it names the way that is open today: type `custom` on `debian-13`

### Requirement: Taken off at once, by one person

One person from Security SHALL be able, alone, to take an image off, or to block a single day of it with a line in `security-guardrails/blocked.yaml` (`security-guardrails/approval`). From then on nothing new is signed on it, and what stands on it gets no new `ready` (`security-scanning/ready`). What runs goes on, unless Security stops that too. Each team on it hears what to use now.

#### Scenario: A maker was broken into

- **WHEN** Daniel takes `node-26` off at 09:00
- **THEN** a build of merchant-app at 09:05 is not signed, and its answer says why
- **AND** the merchant-app that customers use runs on
