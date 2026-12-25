# The images we may use

An image that nobody of us made starts nowhere, unless it has a card here. No build stands on it, and no cluster takes it. That is the aim: today the clusters still start many images that have no card yet ([task 3.5](openspec/changes/approve-the-bases/tasks.md)).

You miss one? [Ask for it](https://github.com/pavedroads/platform-images/issues/new/choose) with the form "a wish", or [add it yourself](add-an-image.md).

An app names our copy: `ghcr.io/pavedroads/images/node-26:2026.12.25@sha256:...`. The tag is the day of the copy, and the digest decides.

<!-- from here on: node copy/page.ts -->

| Name | What for | Whose | How we know its maker | Licence | Ends |
|---|---|---|---|---|---|
| [`java-25`](java-25.yaml) | Runs a program written in Java 25 | `gcr.io/distroless/java25-debian13` | Signed by `keyless@distroless.iam.gserviceaccount.com` | [GPL-2.0-only WITH Classpath-exception-2.0](https://openjdk.org/legal/gplv2+ce.html) | 2027-09 |
| [`node-26`](node-26.yaml) | Runs a program written for Node 26 | `gcr.io/distroless/nodejs26-debian13` | Signed by `keyless@distroless.iam.gserviceaccount.com` | [MIT](https://github.com/nodejs/node/blob/main/LICENSE) | 2027-09 |
| [`buildkit`](buildkit.yaml) | Makes our images | `docker.io/moby/buildkit` | Signed by the workflow `docker/github-builder: bake.yml` | [Apache-2.0](https://github.com/moby/buildkit/blob/master/LICENSE) | 2027-06 |
| [`cosign`](cosign.yaml) | Checks who signed an image | `ghcr.io/sigstore/cosign/cosign` | Signed by `keyless@projectsigstore.iam.gserviceaccount.com` | [Apache-2.0](https://github.com/sigstore/cosign/blob/main/LICENSE) | 2027-06 |
| [`syft`](syft.yaml) | Lists the parts of an image | `ghcr.io/anchore/syft` | Signed by nobody. The same digest lies at `docker.io/anchore/syft`, which its maker fills too | [Apache-2.0](https://github.com/anchore/syft/blob/main/LICENSE) | 2027-06 |
| [`barman-cloud`](barman-cloud.yaml) | Sends copies of a database away | `ghcr.io/cloudnative-pg/plugin-barman-cloud-sidecar` | **Signed by nobody, and in one place only.** Compared by elin-berg and daniel-cho, see below | [Apache-2.0 AND GPL-3.0-or-later](https://github.com/EnterpriseDB/barman/blob/master/LICENSE) | 2027-06 |
| [`cnpg`](cnpg.yaml) | Runs the databases, and its program goes into their pods | `ghcr.io/cloudnative-pg/cloudnative-pg` | Signed by the workflow `cloudnative-pg/cloudnative-pg: release-publish.yml` | [Apache-2.0](https://github.com/cloudnative-pg/cloudnative-pg/blob/main/LICENSE) | 2027-06 |
| [`nats-box`](nats-box.yaml) | Sets a topic up | `docker.io/natsio/nats-box` | **Signed by nobody, and in one place only.** Compared by elin-berg and daniel-cho, see below | [Apache-2.0](https://github.com/nats-io/nats-box/blob/main/LICENSE) | 2027-06 |
| [`nats-exporter`](nats-exporter.yaml) | Figures of a topic | `docker.io/natsio/prometheus-nats-exporter` | **Signed by nobody, and in one place only.** Compared by elin-berg and daniel-cho, see below | [Apache-2.0](https://github.com/nats-io/prometheus-nats-exporter/blob/main/LICENSE) | 2027-06 |
| [`nats`](nats.yaml) | The server behind the word topic | `docker.io/library/nats` | Signed by nobody. The same digest lies at `public.ecr.aws/docker/library/nats`, which its maker fills too | [Apache-2.0](https://github.com/nats-io/nats-server/blob/main/LICENSE) | 2027-06 |
| [`postgres-18`](postgres-18.yaml) | The database behind the word database | `ghcr.io/cloudnative-pg/postgresql` | Signed by the workflow `cloudnative-pg/postgres-containers: bake_targets.yml` | [PostgreSQL](https://www.postgresql.org/about/licence/) | 2027-06 |
| [`rclone`](rclone.yaml) | Sends copies of files away | `docker.io/rclone/rclone` | Signed by nobody. The same digest lies at `ghcr.io/rclone/rclone`, which its maker fills too | [MIT](https://github.com/rclone/rclone/blob/master/COPYING) | 2027-06 |
| [`seaweedfs`](seaweedfs.yaml) | The server behind the word files | `docker.io/chrislusf/seaweedfs` | Signed by the workflow `seaweedfs/seaweedfs: container_release_unified.yml` | [Apache-2.0](https://github.com/seaweedfs/seaweedfs/blob/master/LICENSE) | 2027-06 |

<!-- up to here -->

**Apps stand on** `java-25` and `node-26` only. `tool` helps while we build or look, and never ships. `as-is` runs unchanged. The word stands in each card, and in our signature.
Every month under "Ends" is a guess today, because the makers name none.
Nobody who knows the law has read the licences yet.

## Signed by nobody, and in one place only

`barman-cloud`, `nats-box` and `nats-exporter`. Their makers sign nothing and publish in one place. So two people read the digest on two networks, and each writes its first twelve letters into the card. That shows only that nobody changed the image on the way to us. It says nothing about the maker.

On 25 December 2026 a program read the three digests on two networks, one at home and one at GitHub, and saw the same. The two people in the cards are invented, like our whole example company. So this was a rehearsal, and our signed statement says so. **No real person has compared them yet.** The mark goes away when both names on a card are real accounts of ours, or one is, and the other place says `no second person`.

## Turned down, and why

As we saw it on 24 December 2026.

| Image | Why not | Take instead | We look again |
|---|---|---|---|
| Python, from Google (`gcr.io/distroless/python3-debian13`) | Debian's Python 3.13.5 with old open flaws. For 11 of them the makers of Python have had a fix for weeks or months | A component of type `custom` on `debian-13`, our own base. **It is not built yet**, so tell us about your need | March 2027 |
| Python, from Red Hat (`registry.access.redhat.com/hi/python`) | New, signed and mended fast. But our scanner can't read it, and "could not look" must never count as "clean" | The same | When our scanner can read it |
| Java, from Red Hat (`registry.access.redhat.com/hi/openjdk`) | The fixes of October 2026 came 32 days late | `java-25` | June 2027 |
| A base for Go (`gcr.io/distroless/static-debian13`) | Many other images of Google stand on the same layers, so a strange one would pass for it | `custom`, as above | When a team needs Go |
| Docker's hardened images | They ask for a sign-in, and a public copy is not part of the free plan | `java-25`, `node-26` | June 2027 |
| Chainguard's free images | Always the newest version only, and their terms speak against copies | `java-25`, `node-26` | June 2027 |
| Ubuntu's small images | Signed by nobody, and there is no Node | `java-25`, `node-26` | June 2027 |
| Plain Debian (`debian:trixie-slim`) | Many images on the web stand on it, so a strange one would pass for ours | `debian-13`, once it is there | |
