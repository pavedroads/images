#!/usr/bin/env bash
# Makes hello.jar, the tiny program that a Java base has to start. look.ts calls it before it looks at one. It is made each time, so no program lies in Git.
set -euo pipefail
cd "$(dirname "$0")"
classes=$(mktemp -d)
trap 'rm -r "$classes"' EXIT
javac --release 21 -d "$classes" Hello.java
jar --create --file hello.jar --main-class Hello -C "$classes" Hello.class
