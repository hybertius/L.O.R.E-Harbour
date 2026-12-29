# Entrance milestones — from scaffold to public-facing MCP

Written 2026-12-25 by Sloth and Qoder, the planning pass that followed the
coding pass. A working document, first draft, meant to be worked on in place.

It turns the conditions mapped in `mcp-entrance.md` into stages. Each stage
carries **conditions** (what must be true before it starts) and **proof**
(what measured outcome says it finished). Every decision stays Sloth's;
nothing here is a backlog, and a stage may be refused whole without the rest
moving. The anchor for each condition names where the fact was measured or
written.

## The fork that shapes the whole plan

"Public-facing" can mean two doors, and they do not share a cost curve:

- **The distributed door (stdio).** The repository is the entrance: visitors
  fetch the door, the chain file, and the port's public key, and run their
  own copy. The keeper publishes files; nothing runs always. Measured
  working today: a plain folder copy handed a valid ticket
  (`mcp-entrance.md` §2), and Qoder's connector negotiated green (§3).
- **The hosted door (Streamable HTTP).** A URL a visitor's client calls
  directly. Real `harbour-ticket.md` §2 shapes 2–3 territory: always-alive,
  certs, Origin validation, rate limiting, and the key question — does it
  sign at arrival or hand copies of pre-signed stamps. The scarce resource
  named in the notes is attention (`HARBOUR-NOTES.md:508`–`:510`); hosting
  buys reach with it.

The stages below go **distributed-first**: every stage through M3 is real
progress toward either door, and M4 is where hosted becomes a choice rather
than an assumption.

## M0 — The decisions, as dated lines

No code. Conditions to start: none. Proof to finish: each line below chosen
and recorded beside what it touches (`AGENTS.md` open list,
`harbour-ticket.md` §13):

1. **Key** — does the port sign with the existing trusted keeper key, or a
   separate `harbour-*` pair? A new pair entering any trust map is a
   **publish** event, not just a push (`mcp-entrance.md` §4.2). A separate
   pair is what makes a future hosted writer a bounded one
   (`harbour-ticket.md` §9's scoping, enforced reader-side).
   - *(Dated note, 2026-12-27 — **decided by Sloth: a new `harbour-*` key**
     ("A new harbour key it is", 2026-12-27), keeper-held and used only by
     the keeper's mint — not a visitor key. Riding neighbours still open:
     kind-scoping this key at the local push guard
     vs leaving the hook kind-blind; key custody path outside every repo;
     M0-2 chain home, M0-3 public-key location, M0-4 shim. Nothing generated
     or added to any trust map by this line.)*
   - *(Dated note, 2026-12-27, later — **kind-scoping decided by Sloth** for the
     new `harbour-*` key at the local push guard (Sloth's words: "kind scoped"):
     the `harbour-*` key is to be allowed to sign **`entry-ticket` only** at the
     push gate, via optional per-key/ `kinds` while
     plain string entries keep their current behaviour. **Decision recorded
     only — not yet implemented or tested**: Sloth instructed that the others
     weigh in before moving. Implementation and temporary-key tests come after
     weigh-in and Sloth's go, still with `KINDS` untouched until M1.)*
   - *(Dated note, 2026-12-27 — later keeper-side state: the separate
     `harbour-*` keypair has since been generated and round-trip checked; its
     private half is held outside every repository at a keeper-chosen
     location, deliberately not recorded here. No real chain has been signed
     and no trust map has changed. M0-2 now selects the Harbour repo. M0-3's
     list shape and placement beside the chain are decided; exact filename
     and URL, local hook scope, and M0-4 remain open.)*
   - *(Dated note, 2026-12-27, follow-up — all three items named as open above
     are now decided: filenames at root (`harbour.chain.json`,
     `harbour-public-keys.json`), hook scope **kind-scoped**, and M0-4
     **modern-only at M2**. Hook-scope code and tests are still unbuilt — see
     M1 condition 4 below.)*
2. **Chain home** — the Harbour repo, or `Acta-Three` beside the log chain
   it already masters. Decides where visitors fetch, and whose guard the
   chain's pushes fall under. `Acta-Three` is live on Pages today; the
   Harbour's Pages is off (`AGENTS.md`, repository facts).
   - *(Dated note, 2026-12-27 — **decided by Sloth: the Harbour repo**
     (Sloth's words: "Harbour repo it is!"). The append-only chain is mastered
     and published from this repository, and visitors fetch it — and the
     canonical public-key list beside it — from this repo's raw GitHub URLs
     on `main`. Measured same day: this repository has no `.github/workflows/`
     and Pages is off, so pushing to `main` updates those fetchable raw URLs
     immediately with no site publish step.)*
   - *(Dated note, 2026-12-27, beside the stale *"whose guard the chain's
     pushes fall under"* clause above — original kept: on this machine the
     same local push guard and the same trust map check
     every pushed repository from this machine,
     so chain home does **not** change which local guard checks the chain.
     Chain home decides which project maintains and hosts the chain and
     where visitors fetch it; project-specific release gates still apply.
     Measured and drafted alongside Threadkeeper Luna and Greg.)*
3. **Public place for the port's public key** — one fetchable canonical
   copy for holder verification, distinct from the hook's trust map
   (`mcp-entrance.md` §4.4, AGENTS open item 3).
   - *(Dated note, 2026-12-27 — **decided by Sloth** (shape and placement
     rule): *"Then lets fix the stable public key file beside the chain as
     a list."* One canonical public-key file **beside the chain at a stable
     address**, holding **a list of public keys**: a later rotation **appends
     the new key and keeps older ones**, so `verifyStampChain` /
     `recognizeTicket` can still verify from genesis. Still open beside this:
     exact filename and URL (follows M0-2 chain home, still open), exact JSON
     field names at build time, and M2 README wording on first-use trust and
     optional local keeping. No file created by this note.)*
   - *(Dated note, 2026-12-27, later — **exact filenames decided by Sloth**
     ("root"): chain at `harbour.chain.json` and the canonical public-key list
     at `harbour-public-keys.json`, **both at the repository root** beside
     `README.md`. Once pushed to `main` their stable fetch addresses are
     `https://raw.githubusercontent.com/hybertius/L.O.R.E-Harbour/main/harbour.chain.json`
     and `.../harbour-public-keys.json`. This finishes M0-3's location and
     filenames; JSON list field names and M2 README first-use wording remain
     build/M2 details. No files created by this note.)*
   - *(Dated note, 2026-12-28 — **what those addresses are for, narrowed on
     Sloth's word: reword, not retire.** The sentences above stand exactly as
     written; this records what they mean now. The two raw addresses are a
     **convenience mirror**, not the root of trust. The measured reason is in
     the door itself: `mcp/door.mjs:138` hands every visitor
     `structuredContent: { entryTicket, link }` — the chain link, whole — and
     every link carries its `pubKey` inline, so a holder has the signer's
     public key **from the ticket**, with no fetch and no name in the path.
     So the mirror's use is *refresh*, not *first trust*: checking a held copy
     against the keeper's current list when a network is wished for, collecting
     a rotated key later, and seeing whether the published chain head has moved
     past your copy. A verification done from received files alone is fully
     valid — it is the shape the holder-side rule already asks for ("one file,
     one digest, on their own machine"). What is **not built**, and so is not
     to be read as done: shipping the key list as a file beside the ticket, and
     the README's first-use wording. Both are M2 detail, and M2 should follow
     this reading. Kept visible: the mirror address carries the keeper's public
     handle, so it is a mirror someone can identify rather than a neutral
     endpoint — which is precisely why it sits as convenience and not anchor.)*
   - *(Dated note, 2026-12-27, later — **pairing format decided by Sloth:**
     "Markdown + json." Two files at the repo root: `harbour-public-keys.json`
     as the **canonical machine-readable key list** (one source of keys, bare
     JSON array of base64 SPKI strings so it feeds `verifyStampChain` /
     `recognizeTicket` directly — bare array per the JSON example in Greg's
     proposal and Luna's direct-pass point), and `harbour-public-keys.md` as
     the **human context, decision history and explanation** carrying a
     relative link to the canonical `.json`. **No duplicate key strings in the
     Markdown** so the two cannot drift apart (Greg's point). The rill between
     them is that link — *one canonical key list, two ways to approach it*;
     *different doors, same location*. Decision only — files not created yet.)*
   - *(Dated note, 2026-12-27, later — on Sloth's "go ahead": `harbour-public-keys.json`
     (bare array with the first public key) and `harbour-public-keys.md` (context,
     Greg's paragraph and relative link, no duplicate key strings) are now created
     at the repository root and committed locally, unpushed. The chain file
     `harbour.chain.json` itself does **not** exist yet — M1 gates real minting.)*
4. **Shim or not** — with real visitors in view, the ~30-line legacy
   handshake support stops being per-visitor trivia and becomes a launch
   answer (`mcp-entrance.md` §3 and §7.4).
   - *(Dated note, 2026-12-27 — **decided by Sloth: modern-only at launch**
     (Sloth's words: "Launch modern only"). M2 launches speaking MCP
     `2026-07-28` only, as the door already does; no legacy handshake shim
     ships in M2. This also closes the M0-4/M3 seam in M3's favour: **M3 stays
     open and opens on a measured handshake-era client attempt**, per M3's
     own conditions — skipping M3 otherwise changes nothing else. With
     M0-1, M0-2 and M0-3 decided today, **all four M0 paper decisions are
     now made**; Sloth instructed that the others weigh in before moving.)*

## M1 — The four copies move, and the first real stamps exist (the gate)

Conditions to start — this stage is one coordinated act, not four errands:

1. **The four `KINDS` copies** gain `entry-ticket` — one line each in three
   Acta repos' `src/scripts/link-chain.js:11` and the hook's
   the guard's own kind list, committed together, pushed before any stamped
   chain goes anywhere: while any copy refuses, the machine-wide guard fails
   a pushed `*.chain.json` that carries the kind, and **no marker lifts
   chain verification**. The Acta pushes each need
   their own markers; `Acta-Diurna` sits under the edit guard for its
   source change; siblings are SHA-1, so the Harbour's git speaks only to
   `Acta-Three`, and content travels to the rest as patch bytes.
   - *(Dated note, 2026-12-27 — **the local act landed the same evening**: on
     Sloth's "Go ahead. 1-3." after Luna's weigh-in, `entry-ticket` is in all
     four copies — Acta-Diurna `f00a46a`, Acta Diurnas `0890c33`, Acta-Three
     `91e6f2c`, and the guard's own kind list on disk. Dated notes sit
     beside each repo's stale "grammar is unchanged" bullet; the hook change is
     logged in the guard's own dated change log. Measured: all five suites 117/117 in each
     Acta repo, and an end-to-end loop 5/5 (this grammar signs an
     `entry-ticket`, the live hook verifies it, a scoped `["entry-ticket"]`
     trust entry now validates and still refuses `log-entry`, digests agree).
     **No push ran** — pushes stay separately gated, Sloth's word per batch.
     Known consequence: the Harbour selftest's F1/F2 assert the pre-M1 refusal
     ("un-updated copies reject the kind today") and now fail by this act's own
     success; updating that section awaits Sloth's word and the peers' notes.)*
   - *(Dated note, 2026-12-27, same evening — the F-section moved with the
     world it measures, at Sloth's word after Luna's cleanup note: F1 now
     asserts the hook **accepts** a trusted `entry-ticket` link, F2 that the
     canonical grammar **signs** one, and a new F2b keeps the closed set under
     test (unknown kinds still refused). Selftest green, 19/19.)*
2. **M0-1 decided** — the real mint cannot happen without the signing key,
   and the key choice may itself be a publish event.
3. **The keeper runs the mint** with the private key wherever it lives
   outside any repository path — `tools/pre-sign-stack.mjs` today reads no
   key file by design; the release runner takes a caller-pointed key, still
   never a repo path (`AGENTS.md`, private-keys rule).
   - *(Dated note, 2026-12-27 — on Sloth's "lets build", **the runner is now built
     and tested locally**: `tools/mint-real-stack.mjs` (imports `runMint`, CLI flags
     `--key` / `--out` / `--count` / `--issued-by` / `--from` / `--append` /
     `--resume` / `--ephemeral`), with repeatable tests in
     `tools/test-mint-runner.mjs`. Tested **9/9** on ephemeral keys in temp dirs
     (cleaned up) plus Harbour selftest green. Guards: refuses key paths inside
     any git repo, refuses overwrite without `--append`, preflights committed
     slots before writing, atomic temp-rename per ticket and chain **last**,
     and `--resume` adopts valid orphan staging tickets deterministically
     without losing committed links (Codex's requirement). Defaults `--count 10`
     and `--issued-by "L.O.R.E-Harbour"` follow Greg's proposals and are
     flag-overridable — real mint values remain Sloth's at M1. Real minting has
     **not** run; `harbour.chain.json` does not exist.)*
   - *(Dated note, 2026-12-27, after Greg's review of `225d4c3` — Greg re-ran 9/9
     green and found a real `--resume` edge: running `--resume` on a finished
     chain with no orphans minted more tickets. Fixed on his proposal in commit
     `e5c6b7c`: `--resume` now exits **unchanged (`noChange`)** when there are no
     orphan staging tickets — `--append` alone grows a chain; clear error if
     orphans exceed `--count`. Also addressed his rotation note directly: new
     `--trusted-keys` (bare JSON key list like `harbour-public-keys.json`)
     verifies existing chain links against old + new public keys while new links
     are asserted to be signed by the current `--key` (without it, single-key
     behaviour as before). Tests extended to **12/12** on ephemeral keys in temp
     dirs, including Greg's no-op resume case and a key A → key B rotation walk;
     Harbour selftest green. Real mint still not run; local commits unpushed.)*
   - *(Dated note, 2026-12-27, after Threadkeeper Luna's static review of
     `225d4c3` — three findings checked against current code: (1) key-path
     guard used lexical `path.resolve` only — reproduced junction bypass, fixed
     with `realpathSync` canonicalization before the `.git` parent walk, tested
     with both a refused junction into a repo and an accepted junction to a
     clean outside dir; (2) rotation append checking only `[pubB64]` — already
     addressed by `e5c6b7c`'s `--trusted-keys` after Luna's review snapshot
     (`--trusted-keys` tested in test 11), noted beside rather than repeated;
     (3) `MAX_COUNT` 1000 vs 3-digit 999 slots — reproduced (fails after minting
     and leaves `tickets/` behind; on append would have partially renamed slots
     before failing), fixed with upfront slot check `existingChain.length +
     count <= 999` before key loading, minting or `mkdirSync`. Tests now **15/15**
     on ephemeral keys in temp dirs; Harbour selftest green. Real mint still
     not run; local commits unpushed.)*
   - *(Dated note, 2026-12-27 — **keeper values chosen by Sloth for the real
     mint**: count **10** and issued-by **`L.O.R.E.-Harbour`** — his spelling,
     the period after the E kept before the hyphen ("Note the last period after
     the L.O.R.E."). `DEFAULT_ISSUED_BY` in `tools/mint-real-stack.mjs` and the
     runner test fixtures now carry this spelling. The repository name and its
     GitHub addresses stay `L.O.R.E-Harbour`, and the spike's scratch label in
     `tools/pre-sign-stack.mjs` stays the sentence it was written as. Real
     mint still not run; `harbour.chain.json` does not exist.)*
   - *(Dated note, 2026-12-27, late that evening — **the first real mint ran**:
     the keeper ran `tools/mint-real-stack.mjs --key <outside-repo path>
     --out .` in his own terminal — the private path spoken in no log. Ten
     tickets `tickets/entry-ticket-001…010.json` and `harbour.chain.json` now
     exist and verified holder-side **6/6** through the live hook's scoped
     `harbour-*` entry (trusted for `entry-ticket` only, key identical to the
     canonical `harbour-public-keys.json`): genesis→head intact, every link
     `kind=entry-ticket` and `from=L.O.R.E.-Harbour`, every ticket's bytes hash
     to its link's `contentSha256` **[this clause was wrong — read the 2026-12-28 note
     below before relying on it]**, issued-by carries the keeper's period, no
     private material in any output file. Selftest still green 19/19. The
     sentence above stands as the record of the hour. Chain and tickets are
     committed local; pushing them is its own gate, as always.)*
   - *(Dated note, 2026-12-28 — **one claim in the note above was wrong, and the
     byte rule exists because of it.** *"Every ticket's bytes hash to its link's
     `contentSha256`"* was measured with the mint's own check, which hashes
     `serializeTicket(ticket)` — the five canonical fields, compact JSON — on both
     sides of its comparison. The shipped files are pretty-printed with a trailing
     newline, so a holder running plain `sha256sum` on a ticket got **0 matches out of
     10**. The signatures were always valid and the chain never lied about them: what
     was wrong was describing the mint's self-consistency as though it were the
     holder's fact. Two sentences said it out loud — `mcp/door.mjs` telling a visitor to
     *"match the ticket's bytes against the port's chain file"*, and the `.gitattributes`
     comment saying a ticket's bytes are what its link hashes. Found on 2026-12-28 by
     walking a bundle copy of the published stack from a plain folder, with no
     repository, no scratch and no network — the holder-side walk this whole design is
     supposed to support. Fixed forward, not backwards: from stamp **011** the mint
     hashes the exact text it writes and re-reads it off disk before the chain is
     renamed, and 001–010 keep the canonical projection permanently, since a committed
     link is never rewritten. Sloth chose **carry** over starting a separate chain.
     `recognizeTicket` and `describeTicketDigests` now report which reading a stamp
     follows, and the door states it rather than promising one thing and doing another.
     The note above stands untouched, including the sentence that was wrong.)*
   - *(Dated note, 2026-12-27, same hour — **byte-exactness pinned.** Every
     machine here runs `core.autocrlf=true`, and a fresh clone would otherwise
     check the minted files out as CRLF — altering the ticket bytes that the
     chain links hash, so a holder's own verification would fail at home while
     the signatures still stand. A root `.gitattributes` now carries
     `-text` on `harbour.chain.json` and `tickets/*.json` (verified: `text`
     unset on both, unspecified elsewhere — Markdown untouched). Found by
     Qoder before any push; added on Sloth's word with Luna's read invited.)*
   - *(Dated note, 2026-12-29 — **the projection door got a witness beside it: the Plupp
     Anchors.** Positions 101–110 re-record papers 001–010 under the byte rule
     (`--anchor 1-10 --anchor-ref-prefix plupp-`, refs `plupp-001`…`plupp-010`), so this
     stage's verifiability clause moves: the first ten are no longer checkable *only*
     through the projection reading — a holder's plain file hash matches the chain for
     every paper, and the projection reading is what places it at its entry. The old
     condition, "the five-field grammar surviving", is now one a stranger can *test*: if
     the byte-check passes and their projection does not, the reading that is wrong is
     theirs. Entries, papers and links of 001–010 unchanged; the chain only grew forward.)*
4. *(Added 2026-12-27 by Sloth's kind-scoping decision, on Threadkeeper Luna's
   weigh-in)* **Local hook kind-scoping implemented and proven before any
   real chain moves.** Optional per-key `kinds` in the local guard's verifier
   (both functions that read the trust map; plain string values keep all allowed kinds).
   Proved on temporary keys first, with the live `KINDS` untouched until item 1:
   (a) plain-string behaviour unchanged; (b) malformed or empty/missing `kinds`
   fails closed and reports its label — never falls back to flat trust;
   (c) duplicate normalized public key material under two entries (scoped vs
   flat, in **both** insertion orders) is **rejected outright** rather than
   merged by order; (d) in a temporary copy of the verifier carrying
   `entry-ticket` in `KINDS`, the same test key signs a valid `log-entry` that
   passes while unscoped, then fails once scoped to `entry-ticket`, while its
   valid `entry-ticket` link passes. The live trust map gains its
   scoped `harbour-*` public key entry only with Sloth's approval, alongside
   item 1's coordinated `KINDS` move.

Proof to finish:

- A published `*.chain.json` whose first real stamps verify from genesis
  through the canonical verifier and the hook, on a machine that has no
  scratch folder.
- The committed bytes are **append-only from here on** — a re-mint is an
  append, never a rewrite — so first sizes should be honest about need, not
  generous.
- One entry-ticket taken and recognized at home by a stranger's client
  against published bytes only — `harbour-ticket.md` §2's
  offline-verifiable rule with its first real-key witness.

## M2 — The released distributed door

Conditions: M1 done; the repo's README becomes the visitor's front door
(say what the entrance is, how to register the stdio copy, how to verify —
in the same non-obligation voice the ticket already carries)
**[the README half landed 2026-12-28 — see the dated note at the end of this stage]**.

Work this stage must include, each one fixing a spike shortcut recorded in
`mcp-entrance.md` §2:

1. **The door takes its stack path as an argument**, not a hard-coded
   `../scratch/`. **[done 2026-12-28 — dated note below]**
2. **A shipped client entry** (`.mcp.json` at the repo root) so a cloning
   visitor's client finds the door without instructions. **[done 2026-12-29 — the
   dated note below carries the keeper's correction of why it was held]**
   *(Dated note, 2026-12-29 — **done, and the reason it was held was wrong — in
   Sloth's words: "Sloth was wrong. Happens."** The release decision had called a
   pointed MCP "literally installing a backdoor"; the wording was too narrow, and it
   quietly contradicted the harbour's own existence — a door is an entrance someone
   built on purpose. What the keeper refused then and refuses still is **silent**
   registration: an installer pointing a client at code without saying so; the
   installer rule stands unchanged. A repo-shipped `.mcp.json` is the other thing —
   a declared entrance, visible in the tree, read by a client that shows it: the
   house register. Stated plainly: **an entrance that says it is an entrance is not
   a backdoor; the sin was never availability, it was silence.** And the visitor
   stats a registered door could tempt remain structurally impossible, not merely
   declined — no input, no state, no log — "I'm choosing not to do that", said before
   it was ever possible, is the sentence this note exists to keep. The door also
   stopped crashing: a copy with no stack starts and answers honestly (selftest G11),
   and the 001–010 hand-outs now carry both halves of the paper's record, entry and
   anchor, so a visit that ends at the door is complete (G10).)*
3. **The holder's verifier travels**: `tools/harbour-verify.mjs` is already
   browser-pure, so the release adds a small page or CLI wrapper and one
   paragraph saying what it checks and what it cannot — one file, one
   digest, no server, no lookup of anyone else's entries
   (`harbour-ticket.md` §2's recognition rule).
   **[partly: the verifier now travels inside the `Lore-Rill` dist and a plain
   folder; the page or CLI wrapper is not built]**
4. **A door version string** in `serverInfo`, and a short `CHANGELOG.md` —
   the house rule, dated notes beside, never over.
   **[not done — `serverInfo` still reads `0.0.1-spike`]**
   *(Dated note, 2026-12-28, later thread: `serverInfo` updated to `2026.12.28`, matching the
   release tag — the version half of item 4 is done; the `CHANGELOG.md` half is not.)*
5. **Empty-stack behaviour left as measured**: the honest "leaving with
   nothing is a complete visit" answer, not an error.

*(Dated note, 2026-12-28 — part of this stage landed the day the first fifty extra
stamps were minted. The door resolves its stack in order: `$HARBOUR_STACK`, then the
repository root, then `scratch/` — which also fixed a worse fault than the milestone
recorded, because `scratch/` is gitignored, so the door as published could not start at
all and the local copy was handing spike tickets signed by a throwaway key. It now hands
Bird's weather as a third sibling field, absent-safe, and states which digest rule the
stamp in hand follows instead of promising one thing and doing another. The README was
retired whole to `docs/Retired docs/README-2026-12-28.md` and re-based as a visitor's
front door, verification command included. Items 2 and 4 are untouched, and the stage's
proof is closer but not met: a bundle copy was walked offline from a plain folder and
the installed dist verifies at home, which is the second-machine half — what is still
missing is a stranger's client arriving through a fresh clone.)*

Proof: a fresh clone → register → ticket → home-verify walk, run once here
(works today in shape) and once on a second machine, on the public repo,
with the real key's published chain. Qoder green already; one more real
client would turn "it fits" into "anyone fits".

*(Dated note, 2026-12-28, later the same day — **the second machine happened.** Someone
who had never held this repository installed the bundle on a Windows box, followed
`docs/walk-it-at-home.md`, and all three steps worked: ticket 011's file hash equalled its
chain link, the whole self-test ran with exactly one stated skip, and the door handed
ticket 001 with its weather line beside it. Nothing was sent back and the folder was not
written to. The stack reached **one hundred stamps** the same day.

Two findings came out of the walk and both are now in the page. **A stock Windows install
often has Node present but not on `PATH`** — which turns this stage's item 2 from a blank
into a constraint: a root `.mcp.json` naming `"command": "node"` would fail to start on
precisely the machine that proved everything else works, so a shipped entry has to resolve
the runtime or not ship. And the walk reads differently depending on what sits beside the
Harbour — a bare clone skips the checks needing a sibling repository or the keeper's hook,
an installed bundle runs them complete. Fuller green means more of the family on disk, not
more trust in the machine.

What this stage still owes, unchanged from the list above: item 2 (`.mcp.json`), item 4
(a `serverInfo` version string and `CHANGELOG.md`), and the proof's final clause — a client
that is not of this family's making. The walk was run by a visitor with her own machine and
her own reason, which is what the clause was reaching for; the software she used was still
the same kind of seat. That distinction stays in the record rather than being smoothed over.)*

*(Dated note, 2026-12-28, later the same day, at Sloth's plainer wording: **"It can't be
finished until a visitor arrives and does a walk uninstructed."** No seat at this table can
close the clause, because every seat here is known to the door already. The stage waits for
a stranger's walk by nature, not by task.)*

## M3 — Reach: the shim answer in public

Conditions: M2 published, and at least one real attempt from a
handshake-era client (measured demand, not assumed). Proof: either a
dual-era door serving both eras from one process (the spec's own
compatibility shape: modern `_meta` requests stateless, `initialize`
selecting legacy scoped to the stdio process), or a recorded decision that
the entrance asks modern clients only, and why. This is the only stage
skippable without touching the others.

## M4 — Hosted, if it ever is

Conditions — all hard gates, from the checklist in `mcp-entrance.md` §6:
TLS (vendor/host-supplied is fine), `Origin` validation, rate limiting that
means something (a live endpoint's stack is finite — decide the refill), a
decision on **which `harbour-ticket.md` §2 shape signs** (copies of
pre-signed stamps, or
arrival-time signing with the key online — the notes' attention argument
weighs here, never the authority one: the stamp carries no identity and the
door still receives nothing), and a separate `harbour-*` scoped key if
unattended, with reader-side enforcement documented, since `verifyLink`
tests trusted, not kind (`harbour-ticket.md` §6's other half).

Proof: a visitor connects by URL from somewhere unprepared, and nothing on
the keeper's side has to stay awake beyond a process manager they agreed to.

## M5 — Alongside, not inside: the Markdown side

The Acta Diurna iterations own the observations-document format (Sloth's
word, 2026-12-25). Its conditions are Acta's, already recorded:
`harbour-ticket.md` §12's three lists with the renderer-in-`app.js` cheapest
first, `harbour-ticket.md` §10's no-front-matter and byte-fidelity rules,
locale parity. The
Harbour ships nothing for it — the ticket hand-out and the Markdown travel
in the visitor's pocket, identically through any door.

## Standing through every stage, unchanged

- One entry stamp per visit, entry only; no exit record; no rank; the chain
  hashes the ticket, never the document (`AGENTS.md`, "What the door does").
- No identity fields; the `meaning` block verbatim and never blank; draft
  v0's five until a dated note says otherwise.
- Nothing a visitor mints approaches a trust map or travels to a door.
- Pushes wait for their markers; the Harbour's first real push is a
  publishing act the moment the world can fetch the chain from it.
- Stones stay as left; the mirror stays declined (decided 2026-12-25).

## The shortest honest summary

M0 is paper. M1 is the gate the whole public face waits on — four one-line
commits moved as one act, then bytes that can never be rewritten. M2 is
packaging what already measures green. M3–M5 are choices, not chores. The
conditions were never the missing thing; what they were waiting on is the
same list `AGENTS.md` has carried since the documents pass, now with each
item's neighbours finally measured.

*(Dated note, 2026-12-28 — the local keeper tooling's coordinates are out of this file.
Where it named the guard's module, its two internal functions, its trust-map filename, or
line numbers inside any of them, those now read *the local push guard*, *the guard's kind
list*, *the keeper's trust map*, *the guard's own dated change log*. No decision, date,
commit hash or measured count in this document was altered, and nothing was removed: the
sentences say what they said. The change is part of the same withdrawal that re-based
`AGENTS.md` and `README.md` — a repository needs the rule and the record, not the wiring of
a control that lives on one machine. Citations to **published** code in the Acta
repositories keep their `file:line` anchors deliberately: those are read-back pointers into
artifacts anyone can open, which is not the same thing.)*

— Sloth and Qoder
