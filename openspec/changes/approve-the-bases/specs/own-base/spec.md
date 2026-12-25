# Spec Delta

## Purpose

`debian-13` is the one base that we build ourselves. It is for components of type `custom` only: old programs, and those that need a shell or a package of Debian. What it shares with the other bases stands in `platform-images/copies`.

## ADDED Requirements

### Requirement: Debian and one layer of ours

`debian-13` SHALL be Debian's own small image and one layer on top. That layer holds the certificates, a user without rights (65532) and the fixes that Debian has published by that day, and nothing else. A program that needs more brings it in its own Dockerfile.

#### Scenario: What is in it?

- **WHEN** Amara compares `debian-13` with Debian's own image of that day
- **THEN** Amara finds one more layer, with certificates, one user and newer versions of packages that were there before

### Requirement: Only for custom

A Dockerfile of the four types that names `debian-13` SHALL be refused, because a shell in the base helps a thief. The same holds for every base that we build. The other bases are open to `custom` as well.

#### Scenario: Owen wants a shell

- **WHEN** Owen writes `debian-13` into the Dockerfile of refunds to look around in it
- **THEN** `app / check` refuses the line and names `java-25`
- **AND** it points to `pave access request`, the way to look inside for an hour

### Requirement: Two places must agree

Debian signs no images. So its image SHALL be taken only when two places that others run name the same digest, and Debian's makers name it too in their public list. This proves only that nobody changed one of them, and the page of the list says so (`platform-images/approved-list`).

#### Scenario: One place was changed

- **WHEN** the second registry names another digest than the one in the file
- **THEN** nothing is built, the last `debian-13` stays, and Platform is asked to look

### Requirement: Built again when something changed

Every working day `debian-13` SHALL be built again. When a package in it has a newer version, or Debian has a new image, the result SHALL be tried, looked at, named after the day and told to the apps, as in `platform-images/copies`. When nothing changed, nothing is published.

#### Scenario: A fix between two images of Debian

- **GIVEN** Debian mends a library on a Tuesday, and brings its own new image twelve days later
- **WHEN** Wednesday's build has run
- **THEN** `debian-13` has the mended library, and each `custom` app that stands on it has a pull request

### Requirement: We say that we built it

Its signature SHALL say that the repository `platform-images` built it, from which commit and on which digest of Debian. The workflow that gives it changes only as the copy workflow does (`platform-images/copies`). `platform-workflows/base-lock` accepts it as a base. No cluster SHALL start it as a program.

#### Scenario: Somebody starts the bare base

- **WHEN** `debian-13` itself should start in the cell of refunds
- **THEN** `platform-clusters/last-check` refuses it, although our own signature is on it
