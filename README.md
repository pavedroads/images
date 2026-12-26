# platform-images

The approved base images and tools, and our signed copies of them. What it promises, and how far it is: [the spec](openspec/changes/approve-the-bases/proposal.md), and [what is done and what is not](openspec/changes/approve-the-bases/tasks.md).

Every app stands on an image that strangers made. Here is the short list of those we may use: one small file for each, a card. A workflow checks who made the image, copies it byte for byte into our own registry, and signs that it is our copy. Apps are built on these copies and on nothing else. The clusters start them too, and beside them the programs that make up Kubernetes and the platform. Most of those have no card yet: they stand with their digests on [a list in `platform-clusters`](https://github.com/pavedroads/platform-clusters/blob/main/stores/images.list), and the clusters start nothing that is on neither list.

![A card names an image that somebody else made. After a merge, and every morning, a workflow checks where the image comes from, copies it unchanged into our registry and signs the copy, or tells Platform why not. Apps are built on these copies, and our build and our clusters use them too.](docs/drawings/copies.png)

*Its source is [copies.drawio](docs/drawings/copies.drawio), and [this is how to change it](https://pavedroads.github.io/company-handbook/do/change-a-drawing/).*

| You want to | Go to |
|---|---|
| see what is on the list, and what was turned down | [The list](LIST.md) |
| add an image, or understand a red check | [How to add an image](add-an-image.md) |
| know why it is built this way | The spec: [why and what](openspec/changes/approve-the-bases/proposal.md), [how](openspec/changes/approve-the-bases/design.md), [what is done and what is not](openspec/changes/approve-the-bases/tasks.md). It was written first, and it is what we build against |

## Try it in five minutes

Anybody can check a copy, from any computer, with [GitHub's command](https://cli.github.com) and any account:

```console
$ gh attestation verify oci://ghcr.io/pavedroads/images/node-26@sha256:1999add58ac3e8267655ac284abb7a518edd4bc39c2d41fa77beb50844421661 \
    --owner pavedroads --cert-identity https://github.com/pavedroads/platform-images/.github/workflows/copy.yml@refs/heads/main \
    --predicate-type https://pavedroads.dev/evidence/copy/v1
```

To look at an image yourself you need Docker and Node 26, and for a Java base also a Java kit (JDK), 21 or newer. This changes nothing:

```console
$ npm ci && npm test
$ node copy/look.ts node-26
good    node-26: signer keyless@distroless.iam.gserviceaccount.com, issuer https://accounts.google.com
not looked for known flaws in these: this program does not ask Porthos, our scanner, yet. Porthos looks at every base each day at 05:00
```

## How a copy comes out

There are no versions here: `main` is the truth. When a card on `main` has no signed copy yet, the workflow [`copy`](.github/workflows/copy.yml) makes one within a few minutes, and tells Pave, so that the apps on it hear of it. It also looks every morning, and catches up on what a broken run left undone.

- The name of a copy is its day, such as `2026.12.25`, and a second one on that day ends in `-2`. A name is never moved, and no copy is deleted.
- Only this workflow on `main` can sign. So a strange image under our name is worth nothing: whoever checks it finds no signature of ours.
- When a maker's signature is wrong, or a digest changed, nothing is copied. The apps keep what they have, and Platform gets an issue.

What is not there yet stands in [the tasks](openspec/changes/approve-the-bases/tasks.md).

This repository belongs to Platform. It is one of several that make up [Paved Roads](https://github.com/pavedroads), a small and complete example of a developer platform. Licence: [MIT](LICENSE).
