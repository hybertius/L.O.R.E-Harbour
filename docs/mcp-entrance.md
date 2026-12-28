# The MCP entrance — what a real connection demands

Plain facts about what it would take to let others arrive through the door,
written 2026-12-25 by Sloth and Qoder, during the coding pass. A working
document, first draft, meant to be worked on in place. Every claim is either
measured on this machine (with the file that proves it) or quoted from the
2026-07-28 MCP specification and its live changelog.

The journey this sits on: **MCP entrance → Acta-Diurna/s/Three → the Cairns**.
The door is only the first hop, and only the door speaks MCP; Acta and the
Cairns stay static files behind it (`AGENTS.md`, repository facts, dated note).

## 1. The two shapes of connection

- **stdio, run by the visitor.** An MCP client spawns the door as a local
  process over pipes. The door needs two things: the entry-ticket stack
  (the `*.chain.json` and its ticket files) and a JSON-RPC loop. It needs
  no key, no network, no service — measured: `mcp/door.mjs` contains zero
  crypto calls; "sign" appears only in prose. Signing happened at mint time,
  keeper-side; verification happens at home, holder-side.
- **Streamable HTTP, hosted.** A live endpoint the visitor's client calls
  over the network. This is §2's shape 2 or 3 (signing at arrival, or
  unattended) and carries everything the notes name as the scarce thing —
  it has to stay alive, needs Origin validation, TLS from the host, and
  real rate limiting. Not built; nothing in the arrangement asks for it yet.

## 2. What the visitor needs, measured today

The spike's door ran from a plain folder copy, outside every repository
(probe run 2026-12-25: discover answered, a ticket was handed, `meaning`
intact):

- Four kinds of files, ~3 KB for a three-stamp stack: `mcp/door.mjs`,
  `scratch/harbour.chain.json` (2,031 B for three links), one
  `entry-ticket-NNN.json` per stamp (~771 B each).
- Node on the visitor's machine — run at v26.13.1; the door uses no API
  newer than early ES2022 plus globals, but older floors are unmeasured.
- A client entry: `{ command: "node", args: ["<path>/mcp/door.mjs"] }` —
  the shape Qoder's own MCP connector configuration takes.

*(Dated note, 2026-12-25, later the same day — the instance boundary,
measured: within one spawned process the walk deduplicates (two calls, two
different tickets); across processes it restarts — a second instance
re-handed the byte-identical position-1 ticket, the same copy a real client
had received. So the door's no-duplicate property holds per process
lifetime, which is client plumbing, not a witnessed fact about visits.
Cross-instance uniqueness would need harbour-side claim state — the record
§13 refuses. What is singular is a stamp's position in the chain; the
copies in pockets are plural by design, and a stamp measures nothing about
how many there are.)*

Shortfalls the probe exposed (spike-local, must be fixed before release):

- The stack path is hard-coded relative to the door file
  (`../scratch/...`); a released door takes it as an argument or ships the
  stack beside it. **[fixed 2026-12-28 — dated note below]**
- `scratch/` is the wrong home for a published artifact — it is gitignored
  on purpose; the stack the door serves must come from a fetchable place
  (§5, chain home). **[fixed the same day; see below]**

*(Dated note, 2026-12-28 — both shortfalls are closed, and the second was worse than
"the wrong home": because `scratch/` is gitignored, the door **as published could not
start at all** — a cloning visitor got a file-not-found at line one — while the local
copy was quietly handing out spike tickets signed by a throwaway key rather than the
keeper's real stack. The door now resolves its stack in order: `$HARBOUR_STACK`, then the
repository root, then `scratch/` last, so the spike walk still works. It also hands
Bird's weather beside the ticket as a third sibling field, and the sentence it tells a
visitor about checking the ticket is computed from that ticket's own bytes rather than
asserted — stamps 001–010 hash the canonical projection, 011 onward hash the file, and
the door says which.)*

## 3. Revision and reach — the 2025/2026 question, resized

- The door speaks **2026-07-28** only; a legacy `initialize` is rejected
  cleanly with the supported versions named (`selftest` G6, per the spec's
  own advice for modern-only servers).
- **Qoder Desktop's connector lists `2026-07-28`** as a configurable
  `protocolVersion` for stdio and Streamable HTTP, and new entries without
  it use "automatic negotiation" — measured through the App's own
  `manage_app_mcp` interface, 2026-12-25. Whether Qoder's negotiation
  actually lands on the modern era against a modern-only door is untested
  end-to-end: registering the door is a settings change awaiting Sloth's
  word, and it is the honest next measurement.
  - *(Dated note, 2026-12-25, later the same day — measured end to end, and
    it landed: the connector added the door with no version pinned,
    reconciliation applied, and the door's discover `instructions` and
    `take-ticket` tool surfaced in the session. A call handed out an
    entry-ticket whose digest verifies at home against the chain file, with
    content and envelope fields agreeing. Automatic negotiation reached the
    modern era on this machine; the shim question now concerns other
    clients only.)*
- Client adoption has started beyond Qoder: Cloudflare's Agents SDK v0.20.0
  and MCP SDK v2 shipped 2026-07-28 client *and* server support on
  2026-07-27 (their changelog). Other clients were not surveyed here.
- Consequence: the "~30-line legacy handshake shim" recorded in
  `harbour-ticket.md` §13 shrinks from a launch requirement to a
  per-visitor question — build it when a visitor arrives who can only
  speak the handshake era.

## 4. What a *real* (non-ephemeral) entrance demands, in dependency order

1. **The four `KINDS` copies move first.** While any copy refuses
   `entry-ticket`, a chain containing stamps fails the push guard (no
   marker lifts chain verification) and every canonical verifier. One
   commit per copy — three repos plus the hook folder — landed together.
   Until then, a real stack exists only as uncommitted files.
2. **The keeper signs the first real stack.** The tools take a keypair as
   an argument and read no key paths; the run happens keeper-side with the
   private key wherever it lives outside any repository. Decide first:
   the existing trusted keeper key, or a separate harbour-* pair
   (`harbour-ticket.md` §9). A new key in a trust map is a **publish**
   event, not just a push.
   - *(Dated note, 2026-12-27 — decided by Sloth: a separate `harbour-*` key
     (M0-1), keypair already generated and held outside repos. The local hook
     trust map entry will be **kind-scoped** to `entry-ticket`
     (not yet added). Acta's published `public-chain-keys.json` needs this key
     only if Acta's live viewer is meant to verify Harbour chains — holder
     verification reads the published key list file directly and uses neither
     trust map.)*
3. **Chain home.** Where the published chain lives and readers fetch from:
   this repository, or `Acta-Three` beside the log chain it already
   masters (it is live on Pages today; this one is private and unpublished
   — open item 1). SHA-256 lets git speak to Three and no sibling
   (`AGENTS.md`), so "append the harbour chain to Three" is the one move
   git can make; anywhere else it travels as patch content.
   - *(Dated note, 2026-12-27 — decided by Sloth: chain home is **this
     repository** (`harbour.chain.json` at the repo root; M0-2). Earlier in
     this item "private and unpublished — open item 1" is superseded: the repo
     is public and pushed, and raw GitHub URLs on `main` update on push with
     no site publish step.)*
4. **A place for the port's public key.** Holder verification needs one
   caller-supplied key — it does not need the hook's trust map, but it does
   need a fetchable published copy, and which copy is canonical stays
   open item 3.
   - *(Dated note, 2026-12-27 — location decided by Sloth: `harbour-public-keys.json`
     at the repository root beside `harbour.chain.json` ("beside the chain, as
     a list", keeping older keys on rotation). Only the JSON container shape
     (`{ "pubKeys": [...] }` vs bare array) is still being chosen between
     weigh-in reads.)*
   - *(Dated note, 2026-12-27, later — superseding the wrapper question above
     by Sloth's word "Markdown + json": two files at root. Canonical source is
     `harbour-public-keys.json` as a **bare JSON array of base64 SPKI strings**
     (feeds verifier array input directly). Beside it `harbour-public-keys.md`
     carries human context, history and a relative link to the JSON — with
     **no duplicated key strings** in Markdown, so the two never drift. Not
     created yet.)*
   - *(Dated note, 2026-12-27, later — both files now exist at the repo root
     (local commit, unpushed); `harbour.chain.json` still does not exist until
     the M1 real mint.)*
5. **Publishing, or a published mirror.** While GitHub stays private, no
   visitor can fetch the chain or the door. Either the repository opens,
   or the stack ships as static files on a surface that is already public.
   That is open item 1 answering itself the moment anyone outside arrives.
   - *(Dated note, 2026-12-25 — the repository went public mid-session,
     measured through the GitHub API: `visibility: public`, default `main`.
     Nothing past the `c0108d9` stub is pushed yet, so the stack is still
     local-only — the first push carrying the chain file is what turns a
     public repository into a retrievable entrance.)*
   - *(Dated note, 2026-12-27 — re-measured: `visibility: public`, Pages off,
     `main` level with `origin/main` at `2b4aa06`, with `mcp/door.mjs` and
     `tools/` on the repository since `8b2d1df`. The door is fetchable; the
     chain still is not — no real stack exists until M1.)*

## 5. What "come into the Cairns via MCP" adds beyond the ticket

Said plainly, because the question is larger than the door:

- **Access needs no MCP.** The Cairns site is published and fetchable by
  any client's ordinary web reach; the journey's later hops were designed
  to travel in the visitor's files.
- **MCP would add structure, not access**: a resources-capable entrance
  mirroring the archive (the 2026-12-24 suggestion "mirror, not
  interpreter" — never agreed to, recorded as a demand map, not a plan).
  Its demands:
  - **Byte fidelity** — `sync-archive.mjs:39,42` rewrites `#` in names and
    `%23` in contents, so anything digest-claimed must be read from the
    same blob bytes everyone compares (`harbour-ticket.md` §10).
  - **No ranking, no summarising** — the stones-stay-as-left rule and the
    Wiki's existing job; a mirror that reorders has started interpreting.
  - **The determinism wrinkle** — the spec asks list results to be
    deterministic for caching; the archive deliberately does not store an
    order. A released mirror must state its sort as an artifact of
    caching, never as a claim about the Cairns (`harbour-ticket.md` §5).
  - **Acta stays unchanged** — the Markdown observations document belongs
    to the Acta Diurna iterations (Sloth's word, 2026-12-25; the note in
    §12).

*(Dated note, 2026-12-25, later the same day — decided: the entrance stays
ticket-only, no added sections. Since the port requires nothing, Acta's
current implementation stands as written; the one addition is the Markdown
format, landing in the Acta Diurna iterations. What this section maps stays
a map of demands no build collects, unless a visitor arrives carrying them.)*

*(Dated note, 2026-12-25 — traversal, measured with one real link. The door
was given a single onward link in its hand-out — a `resource_link` block
pointing at the Landing (`https://hybertius.github.io/Acta-Diurna/`) — and a
ticket was taken through Qoder's connector and followed. What the standard
does with traversal is refuse to own it: `resource_link` is a pointer the
client fetches **on its own** ("servers SHOULD use the https scheme only
when the client is able to fetch and load the resource directly from the
web"), and the spec says tool-returned resource links "are not guaranteed to
appear in the results of a `resources/list` request" — so the harbour can
point at Acta without hosting it or mirroring it. Measured behaviour: Qoder
rendered the link as its own line, passed the structured ticket through
untouched, and dropped the accompanying text block; the Acta page answers as
a page, says nothing of harbours or tickets, and nothing returned to the
door on the visitor's behalf. The crossed ticket verified at home (position
1, fields agreeing). The picture the two pieces make: the **ticket** is the
spec's server-minted handle — the thing carried between calls; the
**resource link** is the spec's signpost — the thing carried between places.
The journey needs exactly these two, and the standard ships both without
gaining a route of its own.)*

*(Dated note, 2026-12-25, later — the full loop, walked through MCP only:
harbour → Acta → Cairns → a stone kept in the pile → out (browser fully
closed) → back in. Where each layer keeps its record, measured: the door's
hand-out pointer is **per spawned process** — Qoder's connector held one
warm across every hop of the walk (positions 2 and 3 followed with digests
chaining in order), and a disable/enable or a fresh spawn restarts the walk;
nothing at the port survives its own process. The browser is the opposite:
Acta's pile (`acta-diurna.stones.v1`, kept stone verbatim with its
`sourceId` and `created`) **outlived a full browser close** — the Playwright
profile persists, and with a real visitor's browser the same would hold. The
return stamp knew nothing of the first visit — same `meaning`, a new
position; the returning document's continuity lives only in the pocket that
kept it, exactly §2's reading. Two properties worth having said plainly:
GitHub Pages puts Acta and the Cairns on one origin (`hybertius.github.io`),
so the two sites share one localStorage bucket and each can read the other's
keys — harmless between these neighbours, but a fact of the shared client,
not of the designs; and the spec's session removal and Acta's storage rule
agree perfectly: the protocol keeps nothing, the browser keeps everything,
and the choice of what continuity means stays where the documents always
placed it — with the holder.)*

*(Dated note, 2026-12-25, later still — the two-instance test, run as asked.
The keeper re-minted a fresh stack and restarted the connector, so a new door
process handed tickets `70bd3126` → `49613793` → `b95fd927` across the run,
each `prevSha256` the previous `linkDigest` — one unbroken sequence, because
the door is one process no matter how many browser contexts ask. Two isolated
Playwright contexts entered Acta and each kept a stone: walker-a `03ba0d28`,
walker-b `24479438`. Within one context the two sites share one bucket (the
Cairns page read the very stone the Acta page wrote); across contexts,
nothing — walker-b arrived at a completely empty `localStorage` on the *same*
origin, unable to see walker-a's stone. So the shared bucket is per **client
instance**, not per origin, not per port, not per visit — the boundary holds
exactly where the documents set it. One harbour, one sequence, many pockets;
two pockets, no leak. And both anti-timeline rules stood at once: the port
kept only positions and joined none, and each client kept only its own words
and shared them with no other client.)*

## 6. Spec-MUST checklist for a released door

| Spec asks | Entrance today |
|---|---|
| `server/discover` implemented | ✓ (door answers; selftest G1) |
| Validate tool inputs | ✓ one tool, no arguments accepted |
| Rate limit tool invocations | stdio-copy: the stack size is the limit; hosted HTTP: unbuilt |
| Auth | optional by spec; none by design — the door receives nothing |
| Origin validation, 127.0.0.1 bind | HTTP transport only; n/a for stdio |
| Deterministic `tools/list` | ✓ one tool |
| Reject legacy handshake, name versions | ✓ (selftest G6) |

## 7. The short list of real decisions

In cost order, all Sloth's:

1. When the four `KINDS` copies move (gates any committed, pushed chain).
2. Which key signs a real stack (§4.2), and with it: trust-map change as a
   publish event.
3. Chain home (§4.3), and this repository's publishing status (§4.5).
4. Whether Qoder's auto-negotiation gets end-to-end measured against the
   door (needs a settings change, his word) — the first real client.
5. Whether the entrance grows beyond ticket-hand-out at all (§5 is a map,
   not a proposal).

*(Dated note, 2026-12-25 — items 4 and 5 resolved the same day: the
connection measured green through Qoder's own connector (§3), and the
mirror was declined (§5). Items 1–3 stand, and with them the first push:
the repository is public now, but nothing yet on it is the entrance.)*

*(Dated note, 2026-12-27 — items 1–3 still stand; the last clause is
superseded. The door code has been on the public repository since
`8b2d1df`, pushed 2026-12-25; what stays unpublished is the chain, which
M1 gates.)*

*(Dated note, 2026-12-27, later — update to item 1–3 above: item 1 (when the
four `KINDS` move) is still future but its plan and hook kind-scoping gate are
now recorded in M1 of `entrance-milestones.md`; item 2 is decided (new separate
`harbour-*` key, kind-scoped at the local hook); item 3's chain home and
publishing status are decided (Harbour repo, public, raw URLs on `main`).
M0-4 launch reach is decided modern-only.)*

---

*(Dated note, 2026-12-28 — the evidence line below keeps its 2026-12-25 count as
written. Since then the walk gained G9 (the door's default stack path and the weather
hand-out) and the keeper-machine checks became skippable rather than fatal, so the
count and the meaning of green both moved: `node tools/selftest.mjs` now runs 20 checks
and prints **SKIP** with a reason where the local hook or a sibling repository is
absent. A skip that reads as a pass is the same fault as a test that cannot run.)*

Evidence paths: `tools/selftest.mjs` (18/18, 2026-12-25 — see the note above),
`mcp/door.mjs`, visitor-copy probe (temp dir, outside all repositories,
2026-12-25), the two-instance browser walk through the MCP connector and
isolated contexts (2026-12-25), the 2026-07-28 changelog and lifecycle pages
(read the same day), this App's `manage_app_mcp` configuration schema, and
Cloudflare's changelog for Agents SDK v0.20.0.

*(Dated note, 2026-12-28 — one reference in this file named the keeper's trust-map file by
filename; it now reads *the trust map*. Same withdrawal as `AGENTS.md`, `README.md` and the
other two working documents: the local guard's file names and line numbers are out, every
decision, measurement and date stands, and the distinction this file draws between holder
verification and the keeper's trust map is unchanged — if anything it reads cleaner without
a path in the middle of it.)*

— Sloth and Qoder
