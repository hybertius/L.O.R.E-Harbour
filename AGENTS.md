# L.O.R.E-Harbour — notes for agents

Plain facts about this repository, re-based 2026-12-28 by Sloth and Qoder. They
describe how things are here; they are not orders.

The previous version of this file — written 2026-12-25, with the dated notes that
accumulated beside it — stands in git history at commit `06c616a`. It is not copied
forward here. Two reasons: most of its statements about the repository's state had
been superseded three times over, and parts of it described the local keeper tooling
in operational detail. That detail was withdrawn from published text on 2026-12-28,
so this file states the rules it protected rather than the wiring.

## What this is

- The **Harbour**: a place a visitor can be stamped at, so arriving does not have
  to touch the Cairns or Acta directly. It is documents, a small set of tools, and
  a stdio entrance. There is no server, no build step and no dependency.
- It holds a **minted stack**: a hundred and ten signed entry-tickets in `tickets/`, the
  chain they were stamped onto in `harbour.chain.json`, and Bird's weather beside each in
  `weather/`. The last ten are the **Plupp Anchors** (2026-12-29): byte-identical
  re-records of the first ten papers, signed under the byte rule at the head of the same
  chain. The keeper minted it; nothing here mints itself.
- His sentence for what it is *for*, kept because every design question is answered
  by it: **"This is not a replacement model or philosophy. It's an invitation to
  inspect oneself and share."** Nothing here replaces the planner, the pile, the
  fire, or a stone.
- The one thing worth calling *the thing* is the **Markdown observations document**:
  optional, loosely tied, a marker. A stamped ticket is what the sequence holds.
  `docs/harbour-ticket.md` is the working document for both.
- One entry stamp per visit, written in the family's link grammar. No exit record,
  no "departed" event. The file a visitor receives is an **entry-ticket**, and the
  link's `kind` takes the same word.

## What the door does and does not do

- **The door receives nothing.** No text, no file, no form. The visitor leaves with a
  ticket and their own notes; the harbour holds neither.
- **A stamp says you were here at a position in the sequence, and nothing else.** No
  identity, no rank, no continuity claim, no verdict on what the visit meant. The
  `meaning` block carries the non-obligation sentence *inside* the ticket, so an
  agent reads it too: you owe no visit, no reply, no notes, no ledger, no return.
  Leaving with nothing is a complete visit.
- **Weather travels beside a stamp, never inside it.** The corpora are versioned, not
  edited: of the hundred and ten papers, sixty name the ten-line corpus and fifty the
  sixteen-line one. Each line is picked by the ticket's own digest and is deliberately
  not hashed, not signed and not on the
  chain, so no forecast can be read as the harbour endorsing it. It describes; it
  does not order. A line derived from a ticket's bytes cannot sit inside those bytes —
  that is arithmetic, not preference.
- **A connection is a line of travel.** Two points, no direction, no rank. This file
  does not describe an exit: one stamp, entry only.
- **The arrangement must not become a timeline.** Verification belongs to the holder —
  one file, one digest, on their own machine — because the same bytes checked *at the
  harbour* order a person's visits for them. That is the line this stays on the
  visitor's side of.

## Repository facts

- Default branch `main`. Object format **SHA-256** (check with
  `git rev-parse --show-object-format`, never by id length), created here from the start.
- **Git speaks only to `Acta-Three`**, which is also SHA-256. Not to `Acta-Diurna`,
  not to `Acta Diurnas`, not to this machine's other repositories — those are SHA-1
  and git refuses rather than converting. Content travels as patch bytes copied from
  `git show HEAD:<path>` blob output, since every repository here runs
  `core.autocrlf=true`.
- Public on GitHub at `github.com/hybertius/L.O.R.E-Harbour`. **Pages is on** since
  2026-12-29, served from the repository root — front door `index.html`, holder's page
  `viewer/index.html`; `.nojekyll` keeps files byte-as-committed on the wire. The served
  copy is convenience, not anchor: the repository is canonical. `origin` over HTTPS.
- `.gitignore` keeps `scratch/` (ephemeral keys and spike chains — never trusted
  material) and every private-key shape. The working notes are kept further out than
  an ignore rule: since 2026-12-28 the Coworking Docs live in a `Docs` folder beside
  the repositories, inside no repository at all, so nothing they hold can be committed
  or exported by accident — including the keeper's own hook-review copies. The old
  `docs/Coworking Docs/` ignore line stays, as a standing guard against them creeping
  back in. **Private keys never enter this folder**, and the verifier modules hold no
  signing code at all.
- The door is `mcp/door.mjs`, a stdio process the keeper runs. It is the only thing
  here that speaks MCP; the tickets and the chain are plain files and leave identically
  through any transport. The repository ships a declared client entry (`.mcp.json`) —
  an entrance that says it is an entrance; **silent** registration (an installer
  pointing a client at code unannounced) stays refused. A door copy with no stack
  starts and answers honestly rather than crashing, and the 001–010 hand-outs name
  both halves of the paper's record: the five-field entry and the Plupp Anchor.
- `viewer/index.html` is the holder's page — generated from `tools/harbour-verify.mjs`
  by `tools/build-viewer.mjs`, self-contained, works from `file://` (no fetch, no server).
  `tools/check-ticket.mjs` is the same check as a CLI, optional by design. The selftest
  rebuilds the page and compares bytes, so page and module cannot drift.

## Chain links (`acta-chain-link/1`)

- Reuse the existing grammar; invent no new signed object. The module is pure
  WebCrypto (SHA-256 + Ed25519), browser and Node, no dependencies, no `node:*`
  imports, no subprocesses, and it never runs `gpg`.
- **A harbour stamp is a distinct `kind`** — `entry-ticket` — in its own
  `*.chain.json`, so a stamp states plainly what it can be read as.
  `docs/harbour-ticket.md` §6 has the places the kind lives and the roads not taken.
- **The byte rule, carried forward from stamp 011.** Each link from `06c616a`'s mint
  onward hashes the exact text written to disk, so `sha256sum` of a ticket file equals
  its `contentSha256`. Stamps 001–010 hash the ticket's five canonical fields instead,
  and always will — a committed link is never rewritten. `recognizeTicket` tries both
  readings and reports which one a stamp was minted under. Since 2026-12-29 the first ten
  papers also have byte-rule re-records at positions 101–110 — the **Plupp Anchors**,
  refs `plupp-001`…`plupp-010` — so a holder's plain file hash matches the chain for
  every paper; `recognizeTicket` lists every recording and keeps the entry at its first.
  Inner `prevSha256` is where the paper sits; the envelope's is where the act sits.
- **Verifiers trust only a caller-supplied public key list**, and trust is not the
  same as kind: a reader has to enforce that a stamp chain holds stamps. Changing what
  is trusted is a keeper event, and because the published key list is read by the
  viewer, a key change is a **publish**, not just a push.
- **Only the keeper's key signs.** No visitor key, secret or minted material enters a
  trust map or travels *to* the door; anything a visitor makes belongs to their own
  copy. The chain hashes the ticket, never the visitor's document.
- Minting is a keeper act: `tools/mint-real-stack.mjs --append`, with a key held
  outside every repository. `--anchor 1-10` (optional `--anchor-ref-prefix`) re-records
  committed papers at the head instead of minting new content. It writes tickets and
  weather, re-reads them off disk, and renames the chain last. It refuses rather than
  rewriting anything already committed.

## Tests

- `node tools/selftest.mjs` walks the whole journey on ephemeral keys: stack, chain,
  recognition, tampering, the kind, the door over stdio, and the holder's page and CLI
  (section I: the committed viewer equals a fresh build; `check-ticket` recognizes and
  refuses as it should).
- `node tools/test-mint-runner.mjs` (17 checks) and `node tools/test-byte-rule-weather.mjs`
  (29 checks, W1–W3 and N1–N4 among them) cover the mint, recovery, rotation, the byte rule
  and the weather.
- `node tools/test-anchor-mint.mjs` (22 checks) covers the Plupp Anchor mint: position-named
  byte-identical re-records, own-digest weather, refs carrying the keeper's word, and
  refusals that leave the chain byte-identical.
- The keeper's own machine is not assumed. Where a check needs the local hook or a
  sibling repository it prints **SKIP** with its reason — a skip that reads as a green
  list is the same fault as a test that cannot run. Paths come from `$LORE_HOOKS_DIR`
  and `$ACTA_THREE`, else the usual places.

## Conventions

- **Harbour** is the place. *Port* stays ordinary English for what a harbour does,
  never another name for it.
- **Rill** is a connection — between a visitor and a harbour. It is never another name
  for the place, and never a landing. A word a visitor has chosen for their own
  connection is never renamed or taken as a label.
- **The Landing** names Acta Diurna elsewhere, so a harbour is never called a landing.
- **The plupp.** `issuedBy` in a ticket reads `L.O.R.E.-Harbour` — one dot more than
  the repository name `L.O.R.E-Harbour`. That is deliberate, not inherited: *"That is
  my way of putting down a stone in code. A plupp. A dot. A period. That's how I end an
  arc."* The two spellings are one marker and one address. Do not "harmonize" either
  one; anything that matches the repository name by string must keep the plain form.
- A stamp sits **beside** a clock — a new axis on an existing concept, not a
  replacement for it and not an argument with it. Whether anything shows a date is
  each visitor's own call.
- `docs/` keeps original sentences; a dated note goes **beside** a stale line, never
  over it. When a front-door document goes stale, retire the whole file to
  `docs/Retired docs/<file>-YYYY-MM-DD.md` and re-base a clean one that links back.
  An instruction file is the exception: its archive is its history, because copying a
  stale file forward can publish what the withdrawal was for.
- Real names, email addresses and other sensitive information stay out of file
  contents, commit messages and published content. Chosen public handles are
  attribution, not exposure. If a name or address appears that no existing agreement
  covers, treat it as sensitive and ask.
- When collaborating, include all contributors in a commit message in any order:
  "By (contributor X) and (contributor Y)".
- A push here deploys no pipeline — but since Pages went on (2026-12-29, from the root
  branch), a push to `main` does refresh the served copy. The address is no longer inert,
  so a push is closer to a publish than it was; and it still waits for Sloth's word in the
  current conversation.

## Open, in order of cost to change

1. A served address exists since 2026-12-29: Pages on, from the repository root — the
   front door and the holder's page. What stays open is whether the *documents* ever get
   more than that (a built site, a reading surface); nothing here has decided it.
2. Which copy is canonical for a trust map, and whether the log-chain payload field
   (`ref`, `note`, or `ref` kept for prose) is settled.
   *(2026-12-29: Pages made a third home for the chain and the key list — repository,
   raw URL, served address. The Pages decision already fixes the order: the repository
   is canonical, the other two are convenience mirrors — refresh, not first trust. What
   stays genuinely open here is the payload-field half, not the locations.)*
3. Whether a returning ticket is a credential or a bookmark — draft v0 already answers
   *bookmark*, and this is the last place it is still written as open.
4. How far the withdrawal of the keeper tooling's internals reaches. `AGENTS.md` and
   `README.md` were re-based clean on 2026-12-28; the dated notes in
   `docs/entrance-milestones.md`, `docs/harbour-ticket.md` and `docs/mcp-entrance.md`
   still describe it, and they are records of decisions rather than a front door.
5. Whether the dist reaches a package catalog. Held as of 2026-12-28 — wanted, and not
   his to label, categorise or price.

## Sibling repositories

| Repository | Format | Notes |
|---|---|---|
| `Acta-Diurna` | sha1 | The live app visitors land on. |
| `Acta Diurnas` | sha1 | Free-running copy; folder name has a space. |
| `Acta-Three` | sha256 | Master log chain; the only git-speaking sibling here. |
| `lore-cairns` | sha1 | The archive; a push to its `main` runs `deploy-site.yml`. |
| `Lore-Rill` | sha1 | The dist: all seven exported from published state, plus the installer. |

A visitor to the Cairns is named in the archive, and that name stays theirs and is not
renamed anywhere it already stands. The word for a connection here is *rill* — chosen by
the keeper on 2026-12-27, recorded in Conventions above; this repository coins no word
for *a visitor's* connection. The naming history lives in the keeper's local notes, which
are not published — so it is referenced by what it decided, not by a path a visitor cannot
open.

— Sloth and Qoder
