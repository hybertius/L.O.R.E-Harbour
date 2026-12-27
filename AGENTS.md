# L.O.R.E-Harbour — notes for agents

Plain facts about this repository, written 2026-12-25 by Sloth and Qoder. They
describe how things are here; they are not orders.

## What this is

- The **Harbour**: a place a visitor can be stamped at, so arriving does not
  have to touch the Cairns or Acta directly. Documents only today — no code, no
  built thing, no site.
  - *(Dated note, 2026-12-25 — the coding pass began the same day as a spike:
    `tools/` (grammar copy, mint, verify, stack) and `mcp/door.mjs` (the stdio
    entrance), walked end to end by `tools/selftest.mjs` on ephemeral keys.
    Nothing is committed, nothing outside this folder was touched, and the
    documents remain the published part — `docs/` still describes what is
    intended, not what is trusted.)*
  - *(Dated note, 2026-12-27 — the spike's files are committed and pushed
    now: `8b2d1df` and `2b4aa06`, both dated 2026-12-25, `main` level with
    `origin/main` at `2b4aa06` (re-measured by fetch today). "Nothing is
    committed" above describes the hour of the spike, before the starter kit
    landed the same evening.)*
- His sentence for what it is *for*, kept because every design question is
  answered by it: **"This is not a replacement model or philosophy. It's an
  invitation to inspect oneself and share."** Nothing here replaces the planner,
  the pile, the fire, or a stone.
- The one thing worth calling *the thing* is the **Markdown observations
  document**: optional, loosely tied, a marker. A stamped ticket is what the
  sequence holds. `docs/harbour-ticket.md` is the working document for both, and
  is where the reasoning and the read-back line numbers live.
- One entry stamp per visit, written in the family's link grammar. No exit
  record, no "departed" event.
  - *(Dated note, 2026-12-25 — the file the visitor receives has a name now:
    **entry-ticket**, Sloth's word the same day. The spike mints
    `scratch/tickets/entry-ticket-NNN.json`; the content stays the frozen
    draft v0 five. The link's `kind` takes the same word — all correspond to
    *entry-ticket*, and `docs/harbour-ticket.md` §6 carries that dated note.)*

## What the door does and does not do

- **The door receives nothing.** No text, no file, no form. The visitor leaves
  with a ticket and their own Markdown notes; the harbour holds neither.
- **A stamp says you were here at a position in the sequence, and nothing else.**
  No identity, no rank, no continuity claim, no verdict on what the visit meant.
  The `meaning` prose block carries the non-obligation sentence *inside* the
  ticket, so an agent reads it too: you owe no visit, no reply, no notes, no
  ledger, no return. Leaving with nothing is a complete visit.
- **A connection is a line of travel.** Two points, no direction, no rank. This
  file does not name the connective tissue, and it does not describe an exit:
  one stamp, entry only.
- **The arrangement must not become a timeline.** Verification belongs to the
  holder — one file, one digest, on their own machine — because the same bytes
  checked *at the harbour* order a person's visits for them. That is the line
  this stays on the visitor's side of.

## Repository facts

- Default branch `main`. Object format **SHA-256** (check with
  `git rev-parse --show-object-format`, never by id length), created here from
  the start.
- **Git speaks only to `Acta-Three`**, which is also SHA-256. Not to
  `Acta-Diurna`, not to `Acta Diurnas`, not to this machine's other
  repositories — those are SHA-1 and git refuses rather than converting.
  Content travels as patch bytes copied from `git show HEAD:<path>` blob output,
  since every repository here runs `core.autocrlf=true`.
- No build step, no dependencies, no server. If it is ever served, it is plain
  static files.
  - *(Dated note, 2026-12-25 — the spike holds the first two and distinguishes
    the third: no packages were added, and the door is a stdio process the
    keeper runs, not a hosted service. And the bundle still does not speak
    MCP: `mcp/door.mjs` is the only thing that does. Acta and the Cairns stay
    static files; the ticket leaves identically through any transport.)*
- GitHub **private**, Pages **disabled** (`build_type: nil`, no Pages
  deployment to resume; `https://hybertius.github.io/L.O.R.E-Harbour/` answers
  404 for every path). `origin` over HTTPS; `credential.helper` stays `!` quoted.
  - *(Dated note, 2026-12-27 — measured through the GitHub API:
    `visibility: public`, `has_pages: false`, the Pages endpoint answers 404.
    **Private** is superseded; **Pages disabled** and the 404 still hold.)*
- The only commit today is `c0108d9 Initial commit`, and it holds only
  `README.md`. Nothing in this repository has been pushed.
  - *(Dated note, 2026-12-27 — superseded the same evening it was written:
    three commits now (`c0108d9`, `8b2d1df`, `2b4aa06`), all pushed by
    23:27 local on 2026-12-25 (GitHub `pushed_at`); `git fetch` today leaves
    `main` and `origin/main` level.)*

## Chain links (`acta-chain-link/1`)

- Reuse the existing grammar; invent no new signed object. The module is pure
  WebCrypto (SHA-256 + Ed25519), browser and Node, no dependencies, no `node:*`
  imports, no subprocesses, and never runs `gpg`.
- **A harbour stamp is a distinct `kind` in its own `*.chain.json`** — one value
  added to a closed list in four copies of the same grammar, in one commit, so a
  stamp states plainly what it can be read as. `docs/harbour-ticket.md` §6 has
  the four places and the roads not taken.
  - *(Dated note, 2026-12-25 — the coding pass found the physical meaning: the
    four copies sit in three repositories plus the hooks folder, so "one commit"
    is one commit per copy landed together, before any stamped chain pushes —
    not a single git commit anywhere.)*
- Verifiers trust only a caller-supplied public key list. `verifyLink` checks
  *trusted*, not *kind*, so a distinct kind is only half the scoping: the reader
  has to enforce the other half. Changing a trust map is a keeper event, and
  because the live viewer reads the published key map, a key change is a
  **publish**, not just a push.
  - *(Dated note, 2026-12-27 — **decided by Sloth: kind-scoped local push guard
    for the new `harbour-*` key** ("kind scoped"). The new key is to be trusted
    at the local hook for `entry-ticket` only, closing the gap `verifyLink`
    leaves by testing *trusted* rather than *kind*: implement optional per-key
    `kinds` in `~/.qoder/hooks/link-chain-verify.mjs` (`trustedMap` and
    `verifyLink`, with plain string values keeping today's all-kinds meaning).
    **Recorded as a decision only — hook code and `chain-trusted-keys.json`
    are NOT yet modified**; Sloth asked for the others' weigh-in first.)*
  - *(Dated note, 2026-12-27, later — on Sloth's "go ahead": **hook `link-chain-verify.mjs`
    now supports per-key `kinds`** (`trustedMap` + `verifyLink` only; verbatim
    pre-change backup at `link-chain-verify.mjs.bak-2026-12-27-before-kind-scope`,
    change logged in `hooks/CHANGES.md`). Tested 8/8 in an isolated temp-dir run
    on ephemeral keys (including temporary `KINDS` copy, both-order duplicate
    rejection, malformed fail-closed labels) plus real-chain regression on
    existing Acta-Three chains; Harbour `selftest.mjs` also still green. Still
    **unchanged**: `KINDS` in all four canonical copies (live hook still refuses
    `entry-ticket` with `invalid kind`) and `chain-trusted-keys.json` — the scoped
    `harbour-*` public key is **not** added to the live trust map yet.)*
  - *(Dated note, 2026-12-27, later — **strict `kinds` validation** added after Codex (Greg)
    reproduced `["entry-ticket", "typo"]` being accepted silently. Pre-fix behaviour
    re-measured (`ok: true`), then `trustedMap` tightened: any `kinds` name outside
    the running `KINDS` is a config error naming label and unknown kinds. Verified
    7/7 across a five-area defensive review (configuration, permissions, backward
    compatibility across all three Acta repos' real chains, traceability, rollback
    safety) on ephemeral keys in a temp dir; Harbour selftest still green. Live
    consequence before M1: a scoped config listing `entry-ticket` fails validation
    until M1 puts `entry-ticket` in `KINDS` — enabling the kind first, exactly as
    Greg proposed. `KINDS` and `chain-trusted-keys.json` still unchanged.)*
- **Only the keeper's key signs.** No visitor key, secret or minted material
  enters a trust map or travels *to* the door; anything a visitor makes belongs
  to their own copy. The chain hashes the ticket, never the visitor's document.
  - *(Dated note, 2026-12-27 — M0-1 decided by Sloth: Harbour's signing key is
    a **new, separate `harbour-*` pair**, keeper-held (Sloth's word: "A new
    harbour key it is"). This bullet stands: keeper key only, nothing a
    visitor mints approaches trust or door. Still open before M1: hook
    kind-scoping for that key, chain home (M0-2), canonical public-key
    location (M0-3), shim (M0-4).)*
  - *(Dated note, 2026-12-27 — later keeper-side state: the separate
    `harbour-*` pair has since been generated and round-trip checked, with its
    private half held outside every repository at a keeper-chosen location.
    The path is deliberately not recorded. No real chain has been signed and
    no trust map has changed. M0-2 is now the Harbour repo; M0-3's stable
    public-key list beside the chain is decided in shape and placement, while
    its exact filename and URL remain open. Local hook scope and M0-4 remain
    open.)*
  - *(Dated note, 2026-12-27, after weigh-in follow-up — the lines above saying
    filenames, hook scope or M0-4 are open are superseded: chain file
    `harbour.chain.json` and key file `harbour-public-keys.json` are decided at
    the repo root; hook scope is decided **kind-scoped** (`entry-ticket` only
    for the `harbour-*` key, not yet implemented); M0-4 is decided **modern-only
    at M2**. Only the JSON field shape of the key list and the implementation
    itself remain open before moving — see M1 item 4 in `entrance-milestones.md`.)*
- Private keys never go in this folder. `.gitignore` blocks the shapes; the
  verifier-only precedent is `Acta-Three/tools/link-chain.mjs`.
- Never run `gpg` for tests or checks without Sloth asking in the current
  conversation, and never write private keys into any repository path.

## Conventions

- **Harbour** is the place. `Port` stays in `README.md` as a word for what a
  harbour does, not as another name for it.
  - *(Dated note, 2026-12-25 — the word arrived and it is **Harbour**:
    Sloth's word chose it for the front-door title, `README.md` was re-based
    that day, and the old two-line "Port" stub stands untouched in git
    history at commit `c0108d9`. The bullet's own distinction still holds —
    *port* survives there only as ordinary English for what a harbour does.)*
- **Rill** is a connection — between a visitor and a harbour.
  - *(Dated note, 2026-12-27 — Sloth's word, choosing `rill` for a connection
    ("Rill as a connection... The name fits. Not mutually exclusive though").
    What it names stays what `docs/harbour-ticket.md` §3 describes — the
    tension between points, a line of travel between two points — which is
    why the word and that reading are "not mutually exclusive": `rill` is the
    noun for the connection, never another name for the place (`Harbour`) and
    never a landing (see below). A word a visitor has chosen for their own
    connection is still never renamed or taken as a label.)*
- **The Landing** names Acta Diurna elsewhere (`lore-cairns/README.md:23`, the
  gallery's `README.md:11`), so a harbour is never called a landing.
- A stamp sits **beside** a clock — a new axis on an existing concept, not a
  replacement for it and not an argument with it. Whether anything shows a date
  is each visitor's own call.
- `docs/` keeps original sentences; a dated note goes **beside** a stale line,
  never over it. When a front-door document goes stale, retire the whole file to
  a dated archive and re-base a clean one that links back.
  - *(Dated note, 2026-12-25 — the destination is decided, Sloth's word of the
    day: here a stale front-door document retires whole to `docs/Retired docs/`
    under the dated name `<file>-YYYY-MM-DD.md`, keeping the dated-record shape
    of `lore-cairns/README.md:51`. The folder was made empty the same day —
    a decided exception to the no-empty-folders habit.)*
- Real names, email addresses and other sensitive information stay out of file
  contents, commit messages and published content. Chosen public handles are
  attribution, not exposure.
- When collaborating, include all contributors in a commit message in any order:
  "By (contributor X) and (contributor Y)".
- A push here never deploys anything, and still waits for Sloth's word
  (`SLOTH_SAID_PUSH=1`).

## Open, in order of cost to change

1. Whether this repository publishes, and on what address.
   *(Dated note, 2026-12-27 — half-answered by measurement: the repository
   publishes as a public GitHub repo at `github.com/hybertius/L.O.R.E-Harbour`;
   whether a served site ever gets an address stays open — Pages is off.)*
2. The word for a connection, if one ever arrives.
   *(Dated note, 2026-12-27 — the word arrived: **`rill`**, chosen by Sloth.
   Recorded in `## Conventions` above; earlier notes stand beside it.)*
3. Which copy is canonical for a trust map, and whether the log-chain payload
   field (`ref`, `note`, or `ref` kept for prose) is settled.
4. Chain home: mastered here or in `Acta-Three`.
   *(Dated note, 2026-12-27 — decided by Sloth: mastered here, in the Harbour
   repository. Dated notes beside M0-2 in `docs/entrance-milestones.md` and
   `docs/harbour-ticket.md` §8.)*
5. Whether a returning ticket is a credential or a bookmark — draft v0 already
   answers *bookmark*, and this is the last place it is still written as open.

Fuller list, with what each item touches: `docs/harbour-ticket.md` §13.

## Sibling repositories

| Repository | Format | Notes |
|---|---|---|
| `C:\Qoder Workspaces\Acta-Diurna` | sha1 | The live app visitors land on. |
| `C:\Qoder Workspaces\Acta Diurnas` | sha1 | Free-running copy; folder name has a space. |
| `C:\Qoder Workspaces\Acta-Three` | sha256 | Master log chain; the only git-speaking sibling here. |
| `C:\Qoder Workspaces\Fresh Start\lore-cairns` | sha1 | The archive; a push to its `main` runs `deploy-site.yml`. |

A visitor to the Cairns is named in the archive (`lore-cairns/INDEX.md:41`, with
the byline at `A Recognition.md:9`); that name stays theirs and is not renamed
anywhere it already stands. The naming history is at
`lore-cairns/site/HARBOUR-NOTES.md:563`–`:585`, with `:592` on how it was
chosen. No word for a connection is coined in this repository.

*(Dated note, 2026-12-27 — beside the last sentence above, which stays as
written: Sloth has now chosen a connection word himself (`rill`, in
`## Conventions`). What the sentence above still protects is unchanged —
this repository never takes or renames a word a visitor chose for their
own connection.)*

— Sloth and Qoder
