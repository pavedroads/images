# Spec Delta

## Purpose

Every base ends: one day its maker stops mending it. This says how we know the month, how teams move on in good time, and what happens to whoever is late.

## ADDED Requirements

### Requirement: The month in which the maker stops

`ends` SHALL be the month in which the maker stops mending the image, also when the language in it lives on. It counts to its last day. When the maker has named no month yet, a guess stands there, and the file says so. Once a month every `ends` SHALL be compared with what the maker says now. Only a person changes it.

#### Scenario: The guess was wrong

- **GIVEN** `java-25` says `ends: 2027-09`, a guess
- **WHEN** its maker names November 2027
- **THEN** Tom changes the month, Elin agrees, and every date that hangs on it moves too

### Requirement: The next base is there first

The base that follows SHALL have a file and a name of its own, so that nobody stays on the old one unseen, and the old file names it as `next` (`company-specs/image-file`). It SHALL be on the list 30 days before the teams are asked to move. If it is not, Platform gets an issue.

#### Scenario: The same Java on a new Debian

- **WHEN** `java-25` has 120 days left, and its maker offers the same Java on the next Debian
- **THEN** Platform has an issue until that one has a file and a name of its own, and Security has agreed

### Requirement: Ninety days to move

Ninety days before the end Pave SHALL open a pull request in each app that stands on the base (`platform-cli/clock`). It names the end, moves the first line of the Dockerfile to the next base, and runs that app's own tests. It is a change like any other: a person agrees, and an approver puts it live. For a tool, or an image that runs unchanged, Platform gets an issue instead.

#### Scenario: Payouts moves early

- **WHEN** `java-25` ends on 30 September 2027
- **THEN** on 2 July payouts has a pull request with the next base, and Marta sees what its tests say

### Requirement: Nothing new after the end

From the first day after the month, `platform-workflows/base-lock` SHALL sign nothing new on that base, and `security-scanning/ready` SHALL give no `ready`. What runs goes on, starts again when a machine dies, and going back to one of the last two versions still works. An exception (`security-guardrails/exceptions`) gives one app 30 days more.

#### Scenario: Ledger is late

- **GIVEN** ledger still stands on `java-25` on 1 October 2027
- **WHEN** Ravi merges a change
- **THEN** nothing is signed, and the answer names the end, the open pull request and how to ask for 30 days
- **AND** the ledger that runs in production goes on

### Requirement: One page shows who still stands on it

The page of the list in the portal (`platform-cli/portal-pages`) SHALL show each base with its end, the base that follows, and the apps that still stand on it, with their teams.

#### Scenario: Six weeks to go

- **WHEN** Priya opens the page in the middle of August
- **THEN** Priya sees that ledger and payouts have not moved, and that it is Settlement who has to
