# How to add an image

You need one small file, a card. Platform writes it, Security agrees, and a workflow does the rest: it checks the maker, copies the image byte for byte into our own registry, and signs that it is our copy.

Look at [the list](LIST.md) first. Perhaps it is there already, or we turned it down and say why.

## 1. Write the card

`<name>.yaml`, beside the others. This is [`node-26.yaml`](node-26.yaml):

```yaml
apiVersion: pavedroads.dev/v1
kind: Image
name: node-26
owner: platform
purpose: Runs a program written for Node 26
use: base
image: gcr.io/distroless/nodejs26-debian13:nonroot@sha256:1999add58ac3e8267655ac284abb7a518edd4bc39c2d41fa77beb50844421661
signer: keyless@distroless.iam.gserviceaccount.com
issuer: https://accounts.google.com
# The month is a guess, because its maker names none.
ends: 2027-09
```

- **name** is the name of the file.
- **use** says what it is for: apps stand on a `base`, a `tool` helps while we build or look and never ships, `as-is` runs unchanged, such as a database.
- **image** has the registry in front, the maker's tag (never `latest`), and the digest behind. Find the digest with `docker buildx imagetools inspect <image>:<tag>`.
- **ends** is the month in which its maker stops mending it, without a day. With a day in it, Dependabot skips the file and says nothing. Is it a guess? Say so in a comment on the line above, and leave the line itself clean: other programs read it as it stands.

## 2. Say how we know its maker

In exactly one of these ways. Take the first one that works:

| The maker | You write |
|---|---|
| signs the image | `signer` and `issuer`. See who signed it: `docker run --rm ghcr.io/sigstore/cosign/cosign verify --certificate-identity-regexp . --certificate-oidc-issuer-regexp . <image>`. Is that really the maker? Look at their own pages |
| signs it with a key | `key`, the maker's public key itself on one line, without BEGIN and END. Take it from their own pages |
| signs nothing, and fills a second place too | `sameAs: ghcr.io/anchore/syft:v1.58.0`, the second place with its tag. The same digest has to lie there. A mirror that only follows the first place is no second one, and neither is our own copy |
| signs nothing, and publishes in one place only | `comparedBy: {elin-berg: c669259e20ed, daniel-cho: c669259e20ed}`. Two people read the digest on two networks, for example in the office and at home, and each writes its first twelve letters. Is there only one real person? They read it on both, and in place of the second name stands `no second person`. Write the names as on GitHub, in lower case. When one of them is no real account of ours, our signed statement says that it was only a rehearsal |

## 3. Try it

With Node 26 and Docker, from this folder. A Java base also needs a Java kit (JDK), 21 or newer, because we try it with a tiny Java program. It changes nothing:

```console
$ node copy/look.ts node-26
good    node-26: signer keyless@distroless.iam.gserviceaccount.com, issuer https://accounts.google.com
```

It looks at the licence, the maker and the digest. A base also has to start as user 65532, bring no shell, and run a tiny program. A base for a new language needs a tiny program of its own in `copy/try`.

Every image needs a line in [`copy/licences.json`](copy/licences.json), also when it names its licence itself: read the licence at its maker, and write down what it is and where it stands. Then `npm run page` writes the list anew.

## 4. Open a pull request

The same look runs there. This is how it will be: somebody from Security agrees before a new image comes in, and so do they when the address, the signer or the use of an old one changes. Today a pull request needs nobody's yes yet, and a red check does not hold it up ([task 2.2](openspec/changes/approve-the-bases/tasks.md)).

After the merge the workflow [`copy`](.github/workflows/copy.yml) makes the copy within a few minutes: `ghcr.io/pavedroads/images/<name>`, named after the day.

**When a card is refused there,** Platform gets an issue with the reason, and the other images are copied all the same. **When the run ends red,** something else went wrong: it says why, and most answers stand in the table below. Mend it, then start a new run: open [`copy`](https://github.com/pavedroads/platform-images/actions/workflows/copy.yml) and press "Run workflow". It copies only what is missing and signs nothing twice. It also tells Pave about each copy of the last day, so nothing that the red run signed is forgotten.

A new package can be read by everybody from its first push. Should one stay private, the run prints an address, and an owner of the organisation makes it public there.

Check it from anywhere:

```console
$ gh attestation verify oci://ghcr.io/pavedroads/images/node-26@sha256:1999add58ac3e8267655ac284abb7a518edd4bc39c2d41fa77beb50844421661 \
    --owner pavedroads --cert-identity https://github.com/pavedroads/platform-images/.github/workflows/copy.yml@refs/heads/main \
    --predicate-type https://pavedroads.dev/evidence/copy/v1
```

## When it says no

Nothing is copied then, and the apps keep the copy they have.

| You read | What to do |
|---|---|
| `<name>.yaml:7: ...`, or `write registry/name:tag...` | A line of the card is wrong. The message says which one, and what to write. [A whole card](#1-write-the-card) stands above |
| `its card names the signer ...`, and `it was signed by ...` | Somebody else signed it. Did the maker change their way of signing, and do they say so on their own pages? Then change `signer`, and Security reads it. If not, leave it, and tell Security |
| `its maker has no image with the digest ...` | Most often a letter was changed by hand. Take the digest from the maker again |
| `its card holds the key of its maker`, and `it was signed with another key` | Did the maker say on their own pages that they have a new key? Then change `key`, and Security reads it. If not, leave it, and tell Security |
| `nobody signed it` | The maker did not sign this one. Take another build, or look at their pages: perhaps they stopped signing |
| `cosign says: ...` | The check of the signature did not get to its end. Most often that is the network, so try again. If it stays, tell Platform |
| `... has no record of its maker`, `the record beside it is about another image`, or `... holds no image` | Docker's shared builder signs a record beside the image of each machine, and here it is missing or a wrong one. Take another build, and tell Security |
| `it starts as ...`, or `it brings the shell ...` | The maker has a second image for that, often called `nonroot`. Take its digest |
| `it holds nothing for ...` | Our apps are built for these two machines. Take an image that has one of them |
| `our tiny program should say ...` | The base can't start it, or starts it as somebody else. What came instead stands behind it. Take another build |
| `nobody has written a tiny program for it` | The name of a base begins with its language, such as `node-26`. For a new language put a program into `copy/try` that prints `hello from user` and the number of its user, and name it in `copy/look.ts` |
| `our tiny Java program was not made` | Install a Java kit (JDK), 21 or newer, and try again. Only a Java base needs it |
| `... are two accounts of one person` | One person can't be both. Somebody else reads the digest too, or `no second person` stands in place of the second name |
| `the digest begins with ... now, and ... compared another one` | A new digest needs both people again. Each reads it on another network and writes the new letters |
| `... so it is no second place` | Is there another registry that the maker fills? If not, two people compare the digest: `comparedBy` |
| `... is ..., and the card says ...` | The two places differ. Often the second one is only late, so wait an hour. If it stays, tell Security |
| `... is ... now, and the card says ...` | The maker's name leads to another image than the two people read. Is it a new build? Then both read the new digest. If the maker says nothing about it, tell Security |
| `the card is about version ..., and ... is another one` | A new version gets a card of its own, such as `postgres-19.yaml`. So nobody moves to it unseen |
| `... is another image tomorrow` | Never name `latest`. Take the tag of one version |
| `its licence is ...` | Take another image. Our copies are public, and this licence may forbid that |
| `nobody has read its licence` | Read it at the maker, and write it into [`copy/licences.json`](copy/licences.json) with the address where it stands. Every image needs that line, also when it names its licence itself |
| `Security blocked this one image` | Take another build of it. The list is `blocked.yaml` in [security-guardrails](https://github.com/pavedroads/security-guardrails) |
| `GitHub gave no clear answer ...`, or `... can't be read, so ...` | It is not the card. We could not see our own copy, or one of our own lists. Start a new run later. If it stays, tell Platform |
| `the registry answers ...`, `no token for ...`, or `... wants a sign-in` | The maker's registry has trouble, or wants a sign-in. Try again later. We copy only what everybody can fetch without one |
| `the registry sent something else` | What came does not fit its digest. Try again, and if it stays, tell Security |

## A new build of an image we have

Dependabot looks every working day and moves the digest in the card. When nothing else changes and every check passes, that is only a new version of the same thing. An image that two people compare waits for both.
A new version often needs a second line by hand: the tag stands in `sameAs`, or in the name of the signer.

## Taking one off

Delete the card. From then on no build stands on the image. What runs goes on, and the copies stay. To block one single day of an image, Security writes its digest into `blocked.yaml` in [security-guardrails](https://github.com/pavedroads/security-guardrails).
