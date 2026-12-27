# Harbour public keys

One canonical list of public keys, two ways to approach it. The keys themselves
live only in [the public key list](./harbour-public-keys.json) — this page
carries context, history and links so the two never drift apart.

## What that file is

`harbour-public-keys.json` (at this repository's root, beside
`harbour.chain.json`) is a plain JSON array of base64 SPKI Ed25519 public-key
strings. A holder passes the parsed array straight to the holder-side verifier
(`tools/harbour-verify.mjs` — `recognizeTicket` or `verifyStampChain`) on their
own machine. It is not a trust map and belongs to no trust map: nothing here is
an entry in the local push guard's key list or in Acta's published viewer keys.

## Why older keys stay in the list

> A ticket issued before a key change may still need the earlier key for
> verification. We keep those keys in the [public key list](./harbour-public-keys.json)
> so you can check the chain from its first link.

*(Paragraph above by Codex (Greg), 2026-12-27, carried verbatim.)*

Rotation is an append to the list and to the chain, never a rewrite. Each
signed link carries its own `pubKey` inside the bytes its signature covers, so
earlier links still verify against an earlier key while later links verify
against a newer one.

## First use, said plainly

Fetching this list from its canonical address lets you check that a chain and
a ticket agree with the keys in that file. It does **not** by itself prove that
the key you fetched is the keeper's intended key: on a first visit that relies
on the source you chose to trust, unless you already hold the key's fingerprint
from an independent source you trust (two URLs under one GitHub account are one
trust root, not two). Keeping a local copy of the key list, or of your own
ticket's `entryDigest` and position, is optional and lives on your machine —
it helps you notice changes later, and cannot tell you on its own whether a
change was intended. Losing a saved copy is not a failure; keeping nothing is
still a complete visit.

Checking is always the holder's business on the holder's machine. The harbour
runs no verification gate and keeps no list of who verified.

## Dated history

- **2026-12-27 — placement and list shape chosen by Sloth.** Canonical public
  key file beside `harbour.chain.json`, shaped as a list so a later rotation
  appends rather than replaces (M0-3, recorded in `docs/entrance-milestones.md`).
- **2026-12-27 — pairing format chosen by Sloth:** *"Markdown + json."* Two
  files, one canonical list: `.json` for the one who verifies, `.md` for the
  one who understands, joined by a relative rill so it works in local clones
  as well as on GitHub (*Different doors. Same location*).
- **2026-12-27 — first key listed.** The first and currently only key in
  `harbour-public-keys.json` is the keeper-held `harbour-*` Ed25519 public key
  (M0-1, separate from Acta's keeper key). Its private half is held and backed
  up by the keeper outside every repository, and its path is not written here.
  No entry-ticket chain has been signed with it yet; the first real chain
  arrives under the M1 conditions in `docs/entrance-milestones.md`.

— Sloth and Qoder, with Codex (Greg), 2026-12-27
