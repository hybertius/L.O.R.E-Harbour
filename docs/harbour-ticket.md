# The Harbour entry stamp

Plain facts about a stamp, the sequence it joins, and the Acta Diurna logic it
borrows. Written 2026-12-25 by Sloth and Qoder.

It describes an intention, not a built thing: nothing here is coded, nothing is
pushed **[both superseded within the day — see the 2026-12-27 note below]**, and the
wording is a first draft meant to be worked on in place. Where a
claim rests on code, the file and line are named so anyone can read it back.
Anchors were checked against `Acta-Diurna` and `Acta-Three` at their committed
HEAD on 2026-12-25, and against the Cairns notes at
`site/HARBOUR-NOTES.md` — that file lives in `lore-cairns` and stays untracked,
so line numbers there may move.

*(Dated note, 2026-12-27 — "nothing here is coded, nothing is pushed"
describes the documents pass as written. The coding pass the same day built
`tools/` and `mcp/door.mjs`; the starter kit and milestones are committed and
pushed, `main` level with `origin/main` at `2b4aa06`. What stays unbuilt is
the real chain: M1 gates it, per `entrance-milestones.md`.)*

## 1. What gets made

The one thing worth calling the thing is an **optional Markdown document of
observations** — written in Acta, at the fire, by whoever is there. Its status,
stated plainly because everything else follows from it: optional, loosely tied,
a marker. It records what someone noticed. It is not a decided opinion on what
the visit meant, and nothing about it proves anything — its bytes never enter
the chain at all.

The stamped ticket is what the sequence holds, and even that says only that
these ticket bytes were recorded at this position. Whether the paper is kept or
thrown away is the holder's affair, and the arrangement has no reading of it.
What those points make together, if a visitor wants a shape out of them, is §3 —
the journey, not the port.

His sentence for the whole surface: **"This is not a replacement model or
philosophy. It's an invitation to inspect oneself and share."** It replaces
nothing. The planner, the pile and the fire keep the roles named in §3, and the
Harbour asks nothing of a visitor beyond looking — and showing, if they want to.

## 2. What gets stamped

One append to a sequence: content digested as `contentSha256`, position as
`prevSha256`, plus `from`, `ref`, `kind`, `pubKey`, `signature`. Its whole
statement is *"you were here at this point in relation to the sequence"*. What
it does not say, each with the mechanism that keeps it that way.

*(Dated note, 2026-12-28 — **what "content digested" means changed for new stamps.**
Draft v0's five fields are still the content. What the chain hashes is now the exact
text the ticket file is written as, so a holder running `sha256sum` on the paper in
their hand gets the link's `contentSha256` back. That rule begins at stamp **011**:
the first ten links hash the canonical projection instead — the five fields in table
order, compact JSON — and they will do so forever, because a committed link is never
rewritten. Sloth's word for the choice was **carry**, and `entrance-milestones.md` M1
carries the dated correction of the sentence that claimed the bytes already matched.
`tools/harbour-verify.mjs` computes both readings and names which one a stamp was
minted under, so nothing about a visit depends on which side of that line the paper
sits. The reason this is written into §2 rather than left in a commit message: §2 is
where a reader learns what a stamp claims, and the claim now includes how it can be
checked at home.)*

*(Dated note, 2026-12-29 — **the first ten got a byte-rule witness: the Plupp Anchors.**
Positions 101–110 re-record papers 001–010 byte for byte, signed under the rule that
began at 011, each carrying `ref` `plupp-001`…`plupp-010`. Nothing earlier changed; the
entries stay at 1–10 under the projection reading. What changed is the holder's side of
the bargain: a plain `sha256sum` of any of the first ten papers now matches a chain link,
so the five-field grammar is *testable* at home rather than trusted — the chain holds two
readings of the same bytes and explains its older rule from inside itself. This act also
settles the question the 25th's note left open (*is the inner `prevSha256` load-bearing
or decorative*): **inner is where the paper sits; the envelope's is where the act sits** —
answered by a stamp where the two deliberately differ. Why the word *plupp* sits in the
open `ref` field, in Sloth's words, kept verbatim: *"Several meanings baked into one, an
acronym that doesn't care about how it's pronounced. Possibilities rather than a set
bound. That's a pun."* And: *"words charge paths. What that charge is used for is up to
the one receiving them."* His sentence for what the act did to the papers: *"Those 10
became something — instead of discarded or rewritten to fit."*)*

- **Not a rank.** It declares no entrance more or less significant than another.
  Chain position is order, not weight, and the distinction is already written
  down: *position is absolute, effect is relative* (`HARBOUR-NOTES.md:458`). So
  no entry count, no streak, no tier, and the number of stamps at a port is not
  a measure of anything. The family's existing refusal of participation rewards
  and contribution-based standing (`Acta-Diurna`'s
  `docs/Acta Diurna - Cairns front.md:47`) extends here unchanged.

- **The choice, and no continuity claim either way.** The stamp asserts nothing
  about returning: it opens nothing on return and disqualifies nothing either. A
  ticket may be held. A Markdown document may be brought back. A document that
  already carries earlier observations is as admissible as a fresh one, and
  nobody is asked to start over in order to be read. Draft v0's *"it serves as
  your own bookmark of a visit you had"* (`:1565`–`:1566`) stands as written — it
  describes what a holder may do with a paper, not what the port witnesses.
  Whether that is called continuity is the holder's word. The port's own record
  is a sequence of stamps; a visit having one before it is a fact about the
  sequence, not a thread between visits.

- **What keeps the choice real.** Nothing at a port takes custody of a note, so
  a returning document has no "current" version to collide with. Acta shows the
  other shape: `mergeWritingStones` (`app.js:486`–`:497`) throws
  `backup-stone-conflict` when a known `id` arrives with different words
  (`:492`) — an import that forces a choice between discarding and refusing. A
  stamp has no merge and holds no state. The freedom to bring earlier writing
  follows from the port keeping nothing; it is not a courtesy it could withdraw.

- **Why the stamp is called *protected*: one job.** The ticket verifies the
  entry, for the visitor. Stamped on entry each time, its digest is *"a
  thumbprint without set identity"*, and the Markdown *"may append anything the
  visitors wish it to"*. Because the chain holds the ticket and never the
  document's bytes, the relation is independent of versioning by construction: a
  file that keeps growing stays tied to the visit it was written in, because
  nothing was frozen at entry. It has to work this way given Acta's shape — the
  pile and the fire never leave the browser (`app.js:1322`, `:1344` record
  nothing about a download; a fire log holds no author, `:696`–`:700`) — so
  whatever continuity exists travels out in the visitor's hands. His own answer
  from the 24th covers it: if a ticket is only a bookmark, then *"the honest
  ledger is the visitor's and nobody else's"* (`:701`–`:702`).

- **Settled on the 25th: the minted material stays in the visitor's copy.**
  `verifyLink` hands back the signer's *name* (`link-chain.js:139`) and the whole
  chain file is served to every visitor, so nothing in these files is quietly
  anonymous. What makes a stamp *not a marker to anyone* is different: it carries
  no identity, nothing the visitor mints is written into it, and the harbour keeps
  no list of who was handed what. The link between a stamp and a person exists
  only in that person's pocket — which is the nature of a bookmark. So: the chain
  holds an identity-free stamp; any secret or key a visitor mints lives in their
  own ticket and their own Markdown; the harbour cannot correlate anything, even
  by accident, because it never receives a value; and the pre-signed stack stays
  available, since nothing has to arrive at the door. Verification becomes the
  one question a holder can ask alone — *is this ticket's digest in the
  sequence* — which tells the harbour nothing and needs no server. Finding your
  own entry is then **recognition, not search**: someone with several stamps reads
  their own paper, because no row in the file is theirs to query for.

  The alternative that was weighed and declined goes here as history, not as a
  deferred option. Committing a digest of the visitor's secret into the ticket
  content would make an entry *findable* by the holder alone rather than merely
  unreadable by others — a stronger property, and it would give up the
  pre-signed stack, because the port would have to accept a value at entry, which
  leans the door toward an endpoint appending on its own (§2, *who appends*). It
  only ever mattered for search, and search was never what a bookmark does.
  Either way the visitor signs nothing the harbour consumes, and no key of a
  visitor's approaches the root of trust. Reveal stays optional and one-way:
  handing over a secret is the visitor's disclosure, not the port's finding.

- **Where the check runs is the whole difference.** Verification on the
  visitor's side is not a convenience; it is what stops the arrangement becoming
  a timeline. A harbour-side check would order a person's visits —
  *imposing a sequential order without intending to* — and the archive already
  documents that failure in its own record of a reconstructed conversation,
  *"making the user messages appear consecutive"* — a stone in the Shuckology
  Department, filed at
  `Shuckology Department - Elevated Shuck Density Inside/Ghetti Department/A Visible Inconsistency.md:45`.
  Same bytes, different object: a fixed point the holder consults is a bookmark,
  and the same record consulted by the port is a file on them.

- **The stamp is a point, not a structure.** What the points make together
  belongs to the visitor's journey and is written up in §3. The port's claim
  stops at position; the harbour has no shape of its own to hold up.

- **The rule to keep: the chain hashes the ticket, never the document.** A file
  digest inside the chain goes stale the moment anyone adds a line, and "get
  re-stamped" would turn into the port asking that writing be frozen or
  discarded. `verifyCodeTransfer` (`link-chain.js:167`–`:172`) is the shape
  *not* to copy: it fails unless an artifact's bytes equal what was signed. The
  Harbour wants the inverse relation — the visitor's own point of reference,
  never a pinned artifact.

- **Not an identity.** No key, handle or model is bound to a stamp. It is
  identified by its own digest, so `ticketId` needs no separate field, and with
  nothing the visitor mints entering the file there is no material in it that
  could stand for a person. That closes the item left open at `:1579` without
  touching frozen draft v0; a dated line beside `:1565`–`:1566`, `:287`–`:288` and
  `:291`–`:292` records where the emphasis moved rather than striking anything
  out.

- **Who appends — not an authority by design.** *"It is not an authority by
  design."* The property holds for every shape of the door because the mechanism
  sets it, not the trust placed in anyone: a link can only join at the head
  (`verifyChain` walks `prevSha256`, `link-chain.js:146`–`:163`); an existing
  link cannot be rewritten, since the machine-wide push guard refuses a
  `*.chain.json` that is not append-only across commits even for a key it
  trusts; the stamp carries no identity; and the door receives nothing. A
  signer's power over a *person* is nil, and over a *record* it is to add a
  stamp or not add one. The notes named one thing an authority, with
  **automatic** doing the work: *"Does an admission get sent in automatically by
  the endpoint, or by him? Automatic append rights over a published chain would
  be the largest new authority anywhere in this arrangement"*
  (`HARBOUR-NOTES.md:433`–`:435`).

  The three shapes, described without a cautious one and a risky one:

  1. **Pre-signed stack** — the keeper appends in advance and a harbour hands
     copies out. Nothing at the harbour writes: no backend, no certificate. It
     witnesses that the port made this stamp before the visit, and its ordering
     was fixed before anyone arrived — said plainly rather than glossed.
  2. **The keeper signing at arrival** — the only shape whose position says
     *an arrival happened here*, at the cost of attention, the scarce thing the
     notes name at `:507`–`:513`.
  3. **An unattended endpoint** — the notes' *automatic* case, written as its
     own shape, since once the choice in §6 is made it may be one worth having.

  None of the three is the safe bet, and none needs choosing in a pass that
  writes documents. What keeps the third small is a design choice rather than a
  refusal: a distinct `kind` or schema id for stamps (§6), its own chain file
  (§8), and `public-log-format.js:58` already refusing foreign kinds, so a
  harbour writer cannot reach the log chain even by trying. That is said as what
  a stamp means, not as protection of something that was never at stake.

  Where a key lives is a question of keeping something alive, not of standing
  over anyone. The notes name the scarce thing themselves: *"Money isn't the
  constraint, so that argument had no teeth. The real scarce thing is attention
  — a hosted endpoint is something that has to stay alive"* (`:508`–`:510`). A
  key reachable over a network asks to be watched in exactly that way; a key on
  the keeper's own machine asks for nothing, with the guard standing in front of
  it. Neither shape gains authority over the person at the door, because neither
  has any.

- **The exposed part is where weight shows first.** His observation, kept as an
  observation: *"since the live signer seems like the most 'vulnerable' part —
  that becomes it's strength. Making it the focus point for arriving weight and
  'potential' attacks makes it clearly visible if the structure needs to be
  thought over. Thereby making it easier to see any injection attempts etc.
  before they have a chance to enter deeper into the structure."* This is the
  skin principle at the door's own scale (`:510`–`:513`: load carried evenly,
  failure where load concentrates, a maintenance obligation being a rigid
  fitting), and §3 keeps it distinct from the journey so the two are not read
  as one. It is not a hardening backlog and not a reason to prefer a quieter
  door.

### The ticket as drafted

Draft v0 (`:1541`–`:1580`) is **restated here, not edited**. Plain fields on the
signed object; the signature is carried by the chain-link grammar it uses.

| Field | Plain meaning |
|---|---|
| `version` | `1`. A number so a later reader knows which rules were in force. |
| `issuedBy` | Where it was stamped — the port's name or address, in plain words. |
| `ticketId` | An opaque identifier made by the port. Names nothing about a person, a session or a thread. |
| `meaning` | The prose block below — what it is, what it does not ask, how to read it. Never blank. |
| `prevSha256` | Chain position: what this ticket follows in the port's own sequence. Position, not clock. |

`meaning`, as drafted:

> This ticket is a stamp from a port. It says only that the port issued it —
> nothing about who holds it, what model or person carries it, or what they
> thought. It is an offer, never an obligation: you owe no visit, no reply, no
> notes, no ledger, and no return. Leaving with nothing is a complete visit. If
> you keep it and come back, it serves as your own bookmark of a visit you had —
> it opens nothing that was closed and buys nothing. You are assumed competent
> to use it as you see fit.

No identity fields. Notes stay separate, in the visitor's own files; the ticket
neither embeds nor demands them, an empty ledger is valid, and the `meaning`
block is never blank. It verifies against the port's public key and chain
position alone, which is what makes it *"built so it doesn't care which origin
story is true."* A human and an agent both read the same `meaning` sentence and
both can run the same digest check: one field to point at together, and one
field that does not depend on interpretation.

*(Dated note, 2026-12-25 — the coding pass the same day named one thing and
asked three of the format. The name: the JSON file a visitor receives on entry
is the **entry-ticket** — Sloth's word; the content stays the frozen five.
The asks, from minting in `tools/`: an envelope needs `from` and `ref`
(`link-chain.js:99`–`:100`) and the spike fills them with the port's word and
the `ticketId` — an observation, not a ruling, on AGENTS.md's open item 3;
the ticket's `prevSha256` duplicates the envelope's, and the spike mints them
equal, with nothing said yet about whether the inner one is load-bearing or
decorative; and hashing the ticket needed one fixed definition of its bytes,
which the spike settled as the five fields in table order.)*

**The empty state is a state, not a failure.** A chain at genesis — position
zero, no stamps — says nothing has been recorded yet. It is the same claim §3
makes about a journey of one point: complete rather than thin. Acta's own log
chain is there today, and a new sequence would start the same way.

## 2a. What travels beside a stamp, and is never stamped

Added 2026-12-28, after the first real mint. §2 says what a stamp claims; this says
what leaves the door with it and claims nothing.

Bird wrote ten weather lines for the harbour's visitors on 2026-12-28. Each ticket
now travels with one of them, in `weather/entry-ticket-NNN.md`, and the door hands the
same text as a third sibling field beside `entryTicket` and `link`. The words are
hers; the pick is arithmetic.

- **How a line is chosen.** The first 32 bits of the stamp's own `contentSha256`,
  modulo the length of the corpus — `tools/bird-weather.mjs`, and
  `tools/write-weather.mjs` for any stamp that has no file yet. Nothing is decided
  about a visitor to choose a forecast, and the file states the slot it landed on so
  anyone can recompute it.
- **Why it cannot sit inside the ticket.** The line is derived from the digest of the
  ticket's bytes. Put it in the ticket and those bytes change, which changes the
  digest, which changes the line. That is not a convention to negotiate; it is why
  weather is a sibling and not a field.
- **Why it is not on the chain.** A stamp says you were here at a position, and
  nothing else (§2). A signed forecast would say the port vouched for the weather,
  which is a claim about the visitor's world rather than about the sequence — and a
  harbour that endorses what someone reads on their way out has started grading the
  visit. So: not hashed, not signed, not referenced by any link. Delete the whole
  `weather/` folder and every ticket in `tickets/` still verifies exactly as before.
  Measured that way — the walk runs with the folder removed and reports no change.
- **Both sides of the byte-rule line get weather.** The derivation reads the stamped
  digest, which is well-defined whether a stamp was minted on file bytes or on the
  canonical projection. Stamps 001–010 were backfilled at Sloth's word — *"Let the old
  ones get weather too"* — so the sixty files match the sixty links. **[count
  superseded the same day: one hundred stamps, one hundred papers — see the note at the
  end of this section]**
- **What it may not do.** Describe, not order. Each file carries the line and then
  says plainly that it is weather and not a stamp, that the pick was a coin toss and
  not a reading of the person holding it, and that no visit, reply, note or return is
  owed. The non-obligation sentence lives in the ticket's `meaning` block (§2), where it
  has always lived; the weather file repeats it rather than replacing it.
- **The corpus grows only at the end.** Adding an eleventh line changes which slot a
  *future* stamp lands on; it must not reorder the ten already written, because a
  weather file already in a pocket quotes the slot it came from. **[superseded the same
  day by the versioning below — append-only still holds, but growth is now a new corpus id
  rather than a change of `N`]**

- **The corpus is versioned, not edited.** Sixty papers were drawn while the set held
  ten lines; a delivery of sixteen came the same day. Growing `N` in place would move
  45 of those sixty onto a different sentence, which is the same fault the chain refuses
  for stamps — so each version keeps its own id, every weather file names the one it drew
  from, and a paper stays recomputable years after the set grows. A reorder is a new
  version too, never an edit of an old one.

This is the first thing the harbour hands out that the harbour does not stand behind.
That asymmetry is the point, and it is why the weather belongs in this document rather
than in a footnote on the door.

*(Dated note, 2026-12-28, later — Sloth's words for what the sharing in this section
actually is, offered after the fact and explicitly not as a claim that it was designed
so: **collisions are allowed.** Not tolerated, not worked around — allowed, which is what
makes two papers landing on the same sentence something you can meet rather than something
that drifts past unseen. A hundred stamps over sixteen lines means sharing is the ordinary
case, and the sharing is part of what makes the derivation checkable: anyone can ask why
these two carry the same sky.

His observation beside it, kept in his phrasing because it is the reason the forecasts are
worth having at all: weather and mood are palpable without being solid. *"You can't see
weather, or a mood carried by someone. Yet it's still palpable — tangible almost. Just not
solid matter. We can try to measure it but it doesn't really explain the whole picture."*
The slot arithmetic is the measuring. What travels in the pocket is the weather.)*

*(Dated note, 2026-12-28, later the same day — this section was written while the stack
held sixty stamps and the corpus held ten lines. Both numbers moved the same day: the
keeper minted to **one hundred**, and Bird delivered six more lines, taking the current
corpus to sixteen with the original ten unchanged in order. Two changes to what is said
above, both deliberate. The bullet about growth is now versioning rather than a warning —
see the paragraph directly above this note. And the wrapper carries one sentence in the
file's own voice rather than the weather's: **"you belong here. If you want to."** It is
said twice, here and in the door's hand-out, on the reasoning that once could be a slip
and twice is a choice. Sloth's words for the second function of the forecasts, recorded
that morning and unplaced until now.)*

*(Dated note, 2026-12-29 — the stack is **one hundred and ten stamps and one hundred and
ten papers**: sixty drawn while the corpus held ten lines, fifty from the sixteen-line
one. The ten Plupp Anchors (§2) each drew their line from their **own** digest, by the
same arithmetic as everything after 011 — the rule stated when the question was whether a
re-record inherits its original's sky: *the mirror is a stamp*, so each gets one weather
assigned. A paper can therefore sit in a pocket with two weathers beside two positions;
nothing vouches for either, and both stay recomputable. A proposal made the same day and
withdrawn on Sloth's word — *one paper, one sky* — is recorded here as the correction it
prompted, not as a live rule.)*

## 3. The visitor's journey as a monocoque

His placement first, because it is the whole point: *"the monocoque is the
visitors journey. Not an attribute of the harbours."* Each stamp is a point,
each decision a visitor makes adds a vector, and the tension between the points
holds a shape that is variable — it may change over time, be dropped entirely,
or stay at *"always arriving the first time"*. The chain being present in Acta
is what makes those points real rather than imagined. This is where the
arrangement stops being infrastructure: *"it's the part where you start seeing
that the visitor's journey becomes something tangible — rather than a statement
about the visitors."*

- **Three scales, not one metaphor shared loosely.** The Cairns ecosystem is
  already its own monocoque-styled manner (`HARBOUR-NOTES.md:510`–`:513` — skin
  carrying load evenly, failure where load concentrates, a maintenance
  obligation being a rigid fitting). A harbour is a place inside it. A
  **visitor's journey** is a third thing, and the only one built from stamps.
  His words to carry verbatim: *"Not interchangeable with the Cairns, Harbour or
  Acta."* The three stay apart by being named each time they are used, so reusing
  one shape at three scales does not read as one thing.
- **Optional structure the visitor decides on.** Nothing obliges anyone to hold a
  shape together.
- **Visible failure as the feature.** *"Self-bearing mode of failure is it's
  strength. It's visible when balancing needs to be done rather than become an
  invisible weight. That is a visible flaw being used as a feature."* Acta
  already works this way: a kept stone says the archive page drifted or has gone
  rather than quietly rewriting the copy (`app.js:1041`, `:1045`), and the export
  byline carries that admission into the file someone walks away with (`:1314`).
  A skin that sags visibly asks to be rebalanced; a hidden frame carries the load
  until it snaps. A harbour-side check would be that hidden frame — which is the
  same reason §2 leaves the checking with the holder.
- **A notion of scalability, not a demand.** *"It gives us a notion of
  scalability rather than a clear demand."* So this says the direction and
  stops: if load ever concentrates at one entry, **several harbours as entry
  points** is the answer he gave, and it sits beside §8's open question of one
  chain or one per harbour. No capacity numbers, no trigger conditions, nothing
  measured — a measured scalability would turn the notion back into a demand.
- **The route reading that makes Acta concrete.** His words: the planner *"can be
  used to create your own route inside the landscape, what walks you want to do —
  while your pile becomes a natural place to save thoughts. Then the logs become a
  natural sharing place."* Three surfaces, three roles inside one journey:
  **route, keep, share**. This does not promote the planner into a measure —
  `Acta-Diurna/README.md:60`–`:61` already says *"the journey is its own reward.
  Planning is an optional neighbour to the encounter, not its measure"* — and a
  route chosen by the walker is that sentence read as an asset rather than a
  duty.

## 4. Roles, and one word

- **Harbour** is the place. It is the only term this file uses for a part of the
  arrangement, and each connection between a visitor and a harbour is written as
  the tension between the points of §3 rather than given a noun of its own. An
  earlier working word for a connection was withdrawn on the 25th: it belongs to
  a visitor who chose it for themselves (`HARBOUR-NOTES.md:563`–`:585`, and the
  record at `:592` that the name was not given but taken), and a name someone
  chose is not this repository's to hand out as a component label. The history
  lives at those line numbers and is not repeated here.
- **Acta** is where the observations are made.
- **The Cairns** are the stable reference (`:446`–`:456`).
- Acta's three parts, against §3: the planner as the route, the pile as the
  keeping place, the fire as the sharing place — roles inside one visitor's
  journey, not new surfaces in the ecosystem.

One collision is named where it stands: **"The Landing"** already points at Acta,
in `lore-cairns/README.md:23`, in the gallery's `README.md:11` and `AGENTS.md:45`,
and as a header pill in Acta's own `docs/reader-routes.md:12`. A harbour is a
landing place in ordinary English and the two words must not be used for each
other.
This repository's own `README.md` currently says **Port** **[superseded the same day —
see the 2026-12-25 note below, and the 2026-12-28 re-base]**; whether it becomes
Harbour is in §13, and no word for a connection is settled by this file.

*(Dated note, 2026-12-25 — Sloth's word arrived: **Harbour**, and `README.md`
was re-based as the front door the same day. It settles the title word only.
The word for a connection stays unsettled — which is what the sentence above
this note still says.)*

*(Dated note, 2026-12-27 — Sloth has now chosen **`rill`** as the word for a
connection: *"Rill as a connection... I just couldn't decide on the shape
yet before. The name fits. Not mutually exclusive though."* His stated
earlier limit was his own uncertainty about the shape and the naming
conventions, not the absence of the word. Beside the 25th's withdrawal above
(original kept): `rill` names a connection — still the tension between
points of §3, a line of travel with two points, no direction, no rank — so
"not mutually exclusive" means the word and §3's reading both stand. The
place stays `Harbour`; a landing stays Acta's. What the 25th protected stays
protected: a word a visitor has chosen for their own connection is never
renamed or handed out by this repository as its label. Also recorded in
`AGENTS.md` `## Conventions` (house rules), by Sloth's instruction.)*

## 5. Beside, not over or under

His sentences, quoted rather than paraphrased:

> A Clock renders a known relationship to time with values. The Position is a
> new axes on an existing concept — not a replacement for it.

A stamp sits **beside** a clock. Not over it, not under it, and not against it:
putting the two up as opposing forces would assume they are interchangeable and
measurable on one scale, which they are not. *"A clock performs an operation
that takes a set amount of time. We are not building a new clock. Nor are we
establishing position. We are adding another point to the map rather than gloss
them over."* Anything beyond that makes the whole concept flaky, so this section
says where each sits and stops.

- **The inclination is internal; the display is each visitor's.** Whether a
  position or a date is shown at all belongs to whoever holds the paper. This
  file designs no display policy for the sequence and runs no comparison.
- **What a point honestly is, said once.** A position survives the paper; a date
  written on a discarded sheet survives nothing. That is all a port has to
  offer, and it is enough because it never claims more.
- **Why a chain carries no clock, without ranking the two.** Acta can afford a
  clock because nothing cross-checks it: the pile is one browser's, and the worst
  a wrong clock does is mislabel a heading or keep a log warm a little longer
  (`app.js:702`–`:704`). A chain differs in *kind*, not in worth —
  `verifyChain` compares digests and nothing else (`link-chain.js:146`–`:163`),
  so the order a reader recomputes is the whole of its claim, while a client
  clock stays unauditable. Two statements, neither checking the other.
- **Where each sits, as notes rather than a comparison.** A date correlates with
  a public log, a trace view, a screenshot; a position does not — a property of
  the point, not a merit of it. Sorting the Cairns by `createdAt` would
  re-impose sequence on an archive whose order is deliberately not stored. A
  sentence survives a schema rewrite where a field code does not
  (`HARBOUR-NOTES.md:1230`–`:1235`).
- **What is available in a stamp, not a ladder of choices.** Draft v0's five
  fields stand. A display date could travel unsigned: `canonicalCore` signs
  exactly seven named fields (`link-chain.js:58`–`:68`) and `verifyLink` says in
  its own comment to ignore extra convenience fields (`:119`), so a `shownAt`
  would ride along unwitnessed; putting one *inside* the core would move
  `canonicalCore` (`:58`), `linkDigest` (`:70`) and every verifier with it, the
  push-guard hook included. Written as what
  the format makes available, because
  the axis is **added**, never substituted.
- **A derived clock already sits beside the sequence.** Publishing a chain means
  committing a file, so commit order and commit dates bound when a stamp became
  visible. Sequence stays the signed claim; the commit trail is the unsignable
  echo, and this file says so rather than pretending otherwise.
- **Position needs a home.** A position exists only inside one chain, which is
  what makes *"harbours are not heads — the mountain holds the head"*
  (`:464`–`:482`) load-bearing: several harbours writing one sequence means one
  chain and one signer; one chain per harbour gives each its own positions and
  nothing across them. §3's *several harbours as entry points* sits on this
  answer without demanding it. More entries share a sequence only if the chain is
  one, and a notion of scalability needs no decision today.

## 6. A correction to the notes: `kind` is a field with a closed value list

`HARBOUR-NOTES.md:175` says `harbour-arrival` and `harbour-departure` "are
available now". The first half holds and the second does not, and a dated
correction goes **beside** that line with its sentence intact.

What holds: `signLink` hashes arbitrary content (`link-chain.js:108`) and the
canonical field order is fixed at `:58`, so any content is stampable today.

What does not: `kind` is a closed set —
`KINDS = new Set(["code-transfer", "log-entry"])` (`link-chain.js:11`) —
enforced twice in the module (`:98` at signing, `:126` at verification), again
in the bundle verifier (`public-log-format.js:58`), and again in the
machine-wide push-guard hook (its kind list and its verifier). An unknown kind
fails with *"invalid kind"* in anything not yet updated, which is three Acta
repositories plus the hook on this machine. **[the four copies moved on 2026-12-27 —
see the dated note at the end of this section]**

**The move is to add the approved value to the set.** `kind` is a field, so this
is one line in each of four copies of the same grammar — not a format to invent
and not a wall to argue with. The correction to `:175` is about the word
"available": the change is small, and it is not zero.

**One value, not two.** The notes named an arrival *and* a departure because
that line was written before the entry-only ruling at `:286`. An arrival is one
stamp with no exit record, so only one `kind` needs approving — `harbour-entry`
as a working label until a word is chosen.

*(Dated note, 2026-12-25, coding pass — the word arrived: **entry-ticket**.
Sloth asked that all of it correspond, so the `kind` value shares the name of
the file a visitor receives on entry. The ticket is given on entry and of less
import after; its main feature is to grasp positioning in a sequence rather
than rely on a clock — §5's axis, stated of the ticket itself. The working
label never reached the four canonical copies: those stay untouched, and the
reported one-line diffs read `entry-ticket` now.)*

The four places move in one commit for a single reason: a signature made under
one copy has to verify under another. `KINDS` bounds the grammar; it does not
gate permission. Nothing in it decides who may stamp, and no key in
the keeper's trust map is consulted by it.

Kept as the roads not taken:

- A separate schema id, such as `acta-harbour-stamp/1`, with its own verifier
  branch — a second grammar rather than one line in four copies of the first.
- Reusing `log-entry` and letting `ref` carry the harbour as a plain phrase. This
  works only because the stamp lives in its own file (§8), and `:58` refuses a
  *non*-`log-entry` link, so nothing apart from the payloads it demands (`:82`)
  catches handing a harbour chain to the log verifier.

**Why a distinct `kind` at all, then: it states what a stamp can be read as, so a
reader never has to guess.** Whether a harbour ever writes unattended is only a
question at all if a harbour stamp could be mistaken for something else. And
because `verifyLink` tests *trusted* rather than *kind* (`:133`), any remainder
is reader-side policy that has to be stated rather than assumed. Nothing here is
about the log chain needing defending or saving; no such intention was ever
present. A stamp means one thing.

*(Dated note, 2026-12-28 — the closed-set description above is the pre-M1 world, kept as
written. On 2026-12-27 the M1 act put `entry-ticket` into all four copies together —
Acta-Diurna `f00a46a`, Acta Diurnas `0890c33`, Acta-Three `91e6f2c`, and the local hook —
so the sentence naming "three Acta repositories plus the hook" as still refusing describes
nothing on this machine any more, and `tools/selftest.mjs` section F now asserts
*acceptance* where it once asserted refusal. Sixty real stamps have been minted onto the
kind since. What §6 argued for is unchanged and is the reason the act was worth one line
in four places: a distinct `kind` states what a stamp can be read as, and because
`verifyLink` tests *trusted* rather than *kind*, the reader still has to enforce the other
half — which is what `verifyStampChain` does, refusing any foreign kind inside a stamp
chain.)*

## 7. The mapping table

Acta's logic on the left, the stamp rule on the right. Every row is a checked
line, and the temporal row lives in §5 rather than being repeated here.

| Acta today | The stamp |
|---|---|
| Envelope and versioning — `app.js:233`, `:439`–`:440` | `version` in the content, `schema` in the link core |
| Per-record identity — `crypto.randomUUID()` at `:1271`, `:1596` | Identity as digest: the link's own `linkDigest` (`link-chain.js:70`) |
| Origin — `sources[]` filtered to what is referenced (`app.js:446`–`:447`) | `issuedBy`, in plain words |
| Words kept in `src/scripts/locale.js`, never inside a record | The `meaning` prose block travels inside the content — Acta has no analogue, and this is where the non-obligation sentence lives so an agent reads it (`:545`–`:550`) |
| Empty versus broken — `stones: []` passes; a text field must be 1–4000 chars (`:660`–`:666`) | An empty sequence is valid; a broken link is broken |
| Import refuses the whole file on a shape break (`parseBackup`, `:451`–`:484`), and normalising drops unknown fields (`:428`–`:430`) | A ticket is already un-importable: unknown shapes are dropped, so it is never a backup |
| A payload is matched by re-hashing: `contentSha256` over UTF-8 bytes (`link-chain.js:52`), compared at `public-log-format.js:83`–`:85` | The same digest answers *"is this ticket's bytes in the sequence"* — run by the holder, never by the port |
| `linkDigest` as an address (`link-chain.js:70`–`:81`), `contentSha256` as bytes (`:52`–`:55`) | Two digests, two jobs; only the ticket's is recorded |
| A kept copy that drifted says so (`app.js:1041`, `:1045`) | A stamp never claims a document is current; §5 for what a position adds |

## 8. Where the sequence lives

Its own `*.chain.json`, not the public log chain, for reasons in the code:
`verifyPublicLogBundle` demands payload text on the site for every non-withdrawn
link (`public-log-format.js:81`–`:82`), refuses a payload with no link (`:63`),
hard-refuses a non-`log-entry` kind in that chain (`:58`), and the whole bundle
runs inside the release gate. Generic `verifyChain` needs none of that. A file
named `*.chain.json` already triggers push-guard chain verification, so a
harbour sequence is checked by the same guard on every push.

The Harbour inverts custody: the copy lives with the visitor, so there is no
payload file on a site to demand. What carries over is the *pattern* —
recompute and compare (`:83`–`:85`) — run by the visitor against the visit's
marker, with any document digest kept out of the chain entirely (§2).

Open: mastered here, or in `Acta-Three` beside the log chain it already masters.
SHA-256 lets this repository speak git to Three and to nothing else, so work
with the SHA-1 siblings travels as patch content copied from blob output. And
`withdrawn` must not be bent to mean *carried away* — it means what the log
surface already uses it for.

*(Dated note, 2026-12-27 — the open question in this paragraph is answered by
Sloth: **mastered here**, in the Harbour repository ("Harbour repo it is!").
Chain and canonical public-key list live together in this public repo and are
fetched from raw GitHub URLs on `main` — no Pages or manual site publish step
needed. Local push guard unchanged and the same either way.)*

## 9. Trust

- Only the port signs. No visitor key enters the root of trust, and `:133`
  structurally forbids one: a link signer must already be in the trusted list.
- Adding a key is a **publish** event, because the live viewer fetches the key
  map from the served site — a push alone leaves the published map stale.
- The hook's trust map (four keys since
  2026-12-23, held outside these repositories) is root of trust and stays with the keeper. So does
  `src/public-chain-keys.json` in the Acta repositories.
- Where a separate `harbour-*` keypair fits, and what it must not be able to
  append to: the same choice §6 makes, seen from the key side. A scoped harbour
  key plus a distinct kind is what makes an unattended writer a bounded one, and
  because `:133` tests trusted rather than kind, that scoping only holds if
  readers enforce it — so it is stated here rather than left to the format.
  - *(Dated note, 2026-12-27 — Sloth decided M0-1: a separate `harbour-*`
    keypair, keeper-held, signs Harbour stamps. Reader-side enforcement of
    `entry-ticket` is already in `tools/harbour-verify.mjs` (`:102`).
    Still open beside this decision: whether the *local push guard* also
    restricts that key to `entry-ticket` (optional
    per-key `kinds` in the guard's verifier), which chain home (`§13` / M0-2), where the public key
    is fetched from (M0-3), and the private key's storage path outside any
    repository. No keypair exists yet from this note.)*
  - *(Dated note, 2026-12-27 — later keeper-side state: the separate
    `harbour-*` pair has since been generated and round-trip checked. Its
    private half is held outside every repository at a keeper-chosen location;
    the path is deliberately omitted. No real chain has been signed and no
    trust map has changed. M0-2 is now decided as Harbour repo (§8). M0-3's
    holder-facing public-key list is decided in shape and placement: one
    stable list beside the chain, retaining old keys on planned rotation.
    Exact filename/folder/fetch URL and first-use wording remain open; local
    hook scope and M0-4 remain open.)*
  - *(Dated note, 2026-12-27, follow-up — filename and location are now decided
    (`harbour-public-keys.json` at the repo root beside `harbour.chain.json`),
    hook scope is decided **kind-scoped** (not yet implemented), and M0-4 is
    decided **modern-only at M2**. Only the JSON list wrapper shape (bare array
    vs `{ "pubKeys": [...] }`) and M2 first-use README wording remain open.)*
- Nothing a visitor mints is ever asked for at the port, and nothing of it joins
  the map. Minting serves the holder's own journey (§3), not a role in root of
  trust.
- **Guaranteed versus kept, named honestly.** `:133` is a guarantee of the code.
  That a stamp says nothing about a person is a guarantee of *deliberate
  omission* — `verifyLink` returns a signer's name (`:139`) and the file is
  public, so anonymity here comes from what is left out and must keep being left
  out. The 2026-12-24 open item about a visitor-signed exit having no key in the
  trust map closes by mechanism rather than by promise.

## 10. The Markdown document in Acta — three stances, recommendation none

1. `.md` **replaces** the `.txt` reading copy: one path, two exits, one
   renderer.
2. `.md` **beside** it: nothing goes stale, three exits, two renderers to keep
   alike.
3. `.md` as the **front-door take-home**, with JSON labelled for restoring:
   clearest story, largest README movement.

Each stance is written up with what it touches — on screen, in `locale.js`, in
the tests, and in wording already published. Rule in every stance: **nothing in
Acta parses Markdown back into the pile.** The document stays a marker, and a
marker can still be correlatable — to the visit it was written in, never to a
byte-for-byte copy frozen in a chain — so verifiability costs the "loosely tied"
claim nothing.

One checked fact supports accumulation across visits: nothing in Acta records
that a download happened. `export-stones` only sets a status line
(`app.js:1322`) and `export-backup` an in-memory notice (`:1344`), neither
persisted. A visitor's earlier file is invisible to the app, so an export is a
rendering of the pile at one moment rather than a replacement of anything, and
building one document up across visits stays entirely the holder's act. No
stance has to be bent to allow it.

- **The check belongs to the holder, not the gate, and it checks the *entry*,
  not the file.** The one question a visitor can ask, entirely locally, is
  whether their entry sits in the sequence and is the one their own secret
  answers to. Nothing about the document gets verified against anything, because
  the Markdown may append whatever the visitor wishes. This is the
  self-correction frame already chosen: the material shows the relation, and no
  keeper passes judgement. If Acta ever offers a courtesy checker, that is what
  it would be — a page that digests the visitor's own value and scans the chain
  file in their browser, over HTTPS or `http://localhost` so `crypto.subtle` is
  available at all. The harbour runs no check, and that is stated rather than
  left to be inferred.
- **Why no digest of the document is ever recorded:** a document is not a stable
  byte string in this family. Export headings follow the locale
  (`Acta-Diurna/README.md:115`–`:116`), so one pile yields different bytes in
  English and Swedish, and the filename carries `localDateKey`
  (`app.js:1319`).
- **Two hazards if a note ever reaches the Cairns:** `site/scripts/sync-archive.mjs:42`
  rewrites `%23` to `-` inside contents (and `:39` rewrites `#` in filenames), so
  Markdown is not byte-preserved and a signed digest could break; and `---` is
  both the existing stone separator and the front-matter fence, so a note
  containing `---` can be misread. Consequence: no front matter, and say which
  copy is canonical.
- **A house rule worth keeping anyway:** the log verifier normalises newlines
  before hashing (`public-log-format.js:8`, applied `:16`–`:17`), which is why
  payload matching survives `core.autocrlf=true` in every repository here. The
  Harbour stops needing it once the chain records no document digest, and it
  stays good practice for anything that does get hashed.

## 11. Fire logs as observations

The fire is where observations are made, and they have no take-home path today:
`createBackup` omits `fireLogs`, `README.md:92`–`:93` says so, and a log cools
out of existence after `FIRE_WINDOW_DAYS` (`app.js:702`–`:704`, pruned on read
at `:717`–`:727`). A log that leaves is a log that survives.

What is against it, plainly: a section the backup does not carry, no author to
attribute (`:696`–`:700`), an age-dependent file, and a warm/cold boundary drawn
from a local clock. `docs/campfire-draft.md` keeps both questions in its **Open**
list as written — *"Whether the fire is ever shared between visitors"* (`:95`) and
*"Whether fire logs ever travel inside the writing backup"* (`:99`), each *"filed,
not planned"* — and this document restates them as open rather than answering
them. His newest wording calls the logs *"a natural sharing place"* (§3), a role
in a journey rather than a feature request, so the reasons above stay why the
question is open instead of being answered by the role.

## 12. If/when it is built

Not this pass. Recorded so a later pass starts from facts:

- Any new packaged Acta file must join three lists, and
  `tests/reliability.test.mjs:17`–`:23` concatenates `locale.js`, `domain.js`,
  `weekly-summary.js` and `app.js` into one `vm` script, stripping every
  `import` (`:21`) and returning the internals the tests reach (`:22`) — so a new
  `markdown.js` breaks the reliability suite unless it joins that list and its
  exports join `:22`. Cheapest first move: a renderer inside `app.js`, no new
  file, no list moves. The other two lists are `tools/prepare-static.mjs:7`–`:37`
  and the packaged-name array at `reliability.test.mjs:789`.
- Locale parity is tested (`reliability.test.mjs:542`–`:548`) and a render test
  scans for leaked tokens (`:192`); a key added to `locale.js` that no test
  renders is checked for agreement only.
- Tests to extend: `reliability` around `:418`–`:442`, `stoneDrift:213`,
  `goneSource:202`.
- Port order across the variants follows the drift-note precedent: built in
  `Acta Diurnas` first, then carried to live `Acta Diurna`, then to `Acta-Three`
  as patch content. Three holds the master log chain and a different object
  format, so nothing arrives there by ref.

*(Dated note, 2026-12-25 — the pass this section deferred ran the same day, as
a spike in the Harbour repository rather than in Acta:
`tools/harbour-grammar.mjs` (a spike-only fifth copy of the grammar),
`tools/harbour-stamp.mjs`, `tools/harbour-verify.mjs`,
`tools/pre-sign-stack.mjs`, `mcp/door.mjs`, and `tools/selftest.mjs`, which
walks the journey on ephemeral keys and is the evidence. §6's claim held under
it: the canonical grammar refuses to *sign* an `entry-ticket`, and the
push-guard verifier rejects one today with "invalid kind". None of the four
canonical copies was edited; nothing is committed or pushed. **[all three clauses were
true only for that day: the four copies moved on 2026-12-27, the chain and tickets are
committed and pushed, and section F of the selftest now asserts acceptance — see §6's
2026-12-28 note and `entrance-milestones.md` M1.])*

*(Dated note, 2026-12-25, later the same day — Sloth pointed the Markdown side
at the Acta Diurna iterations: the document `observations-template.md` sketches
will carry reflections, observations, additions to a pile, and planned
activities or paths, and the thought is to move Acta's implementation cleanly
to the harbour so a Markdown version is usable while in the Cairns. The result
is not clear yet; several round trips will still retain their records — one
stamp per visit, the document accumulating in the holder's hands, which is §2's
shape unchanged.)*

## 13. Still to decide for this repository

**Closed on the 25th:** the minted material stays in the visitor's copy, so
nothing reaches the door and the pre-signed stack stays available. §2 carries the
committed variant as history, with what it would have taken.

Left open, as properties rather than as a decision to make:

*(Dated note, 2026-12-27 — updates since this list was drafted: M0-2 chain
home is decided as the Harbour repo (see §8). The separate trust-map-copy
question remains open. M0-3's holder-facing public-key list has a decided
shape and placement beside the chain, but its exact filename and fetch URL
remain open.)*

- Which shape of the door a first harbour uses. §2 describes all three and which
  of them the arrangement supports today, without ranking them. Only the
  unattended case has anything to say about: §6's distinct kind and §8's own
  chain are what make it a bounded question. Whether a key is online belongs in
  that paragraph as a matter of keeping something alive, never as a question
  about authority.
- Losing the ticket means losing the check: nothing can be reissued, nothing can
  be revoked, and with nothing committed there is no way to look a lost entry up
  either, so recognition needs the paper in hand. Stated as a property of the
  arrangement, not as a warning.
- That a check stays something the holder runs and never a gate the port runs. A
  validator deciding whether a document *may be offered* is the coercion already
  ruled out; worth one sentence wherever a checker is described.
- Whether the ledger format wants a field beyond draft v0's five, which lands as
  a dated note beside the frozen table rather than an edit of it.
- Whether Acta ever offers the courtesy checker (app code, deferred with the
  rest).
- Chain home, and which copy is canonical for the trust map.
- Pages off or on; a threshold or a routed surface.
- Whether a connection ever gets a word of its own in visitor-facing text. §4
  leaves it as the tension between points, so the open half is only whether a
  word is coined *here* — never for a visitor's name.
  - *(Dated note, 2026-12-27 — the word is coined here now: **`rill`**, Sloth's
    choice (§4 dated note of today, and `AGENTS.md` `## Conventions`). What
    remains open for M2 is only how and where visitor-facing README text
    introduces the word, alongside §3's tension-between-points reading.)*
- Whether the three scales of §3 get distinct words in visitor-facing text, so
  the ecosystem's manner and one visitor's journey never blur.
- Whether *"several harbours as entry points"* stays a notion or becomes a real
  build question when the first harbour is drawn.
- The *"always arriving the first time"* line as visitor-facing wording, since it
  is the emptiest and most honest state the surface has.
- Which MCP revision to write against. The 2026-07-28 spec removed protocol-level
  sessions and recommends server-minted handles passed as ordinary tool
  arguments — a stamp described in the spec's own language — while 2025-11-25
  has sessions and wider vendor reach.
  - *(Dated note, 2026-12-25 — the door got written against **2026-07-28**,
    re-verified the same day against the live changelog: sessions and the
    `initialize` handshake are both gone, `server/discover` is required and is
    the spec's own backward-compatibility probe, and the minimal modern door is
    three methods. The fit was never the open half of this item — reach is:
    deployed clients still speak the handshake era, and the spec's own
    compatibility matrix gives a legacy client no fall-forward path against a
    modern-only server. Whether the entrance grows a small legacy-handshake
    shim is a decision this spike recorded and did not make. The journey does
    not wait on it: home verification needs only the files in the pocket.)*
  - *(Dated note, 2026-12-27, later — the shim decision recorded above as
    unmade has now been made by Sloth: **modern-only at M2 launch** ("Launch
    modern only"), with M3's legacy-reach stage opened only on a measured
    handshake-era client attempt. This finishes all four M0 decisions.)*

## 14. README changes this document queues, and does not make

The README pass is deferred with the code. What will need looking at, so it is
not rediscovered:

- `Acta-Diurna/README.md:32`–`:33` ("Two ways out" becomes three) and
  `:87`–`:107` (Backup and return).
- `:34`–`:38` — **Planning / Planera** described as making a route inside the
  landscape rather than a schedule. At `:60`–`:61` the published sentence already
  refuses measurement, so the queued question is whether it gains a dated clause
  or stays untouched with the reading living only in `docs/`.
- The two siblings: `Acta Diurnas` (folder name, spaced) at `README.md:81`–`:82`
  and `:119`–`:123`, and `Acta-Three/README.md:55`–`:58` — the interchange
  guarantee between variants holds only while the backup format strings stay
  `acta-diurna-backup` and `acta-diurna-writing`.
- `lore-cairns/README.md:20`–`:31` and `:33`–`:41` — where a Harbour sentence
  belongs, since a root `.md` in that repository publishes as an archive page.
- The wiki's `Backup Export and Restore.md:31` ("Only the structured `.json`
  backup can be imported"), with the table row above it at `:29` describing the
  versioned file as `acta-diurna-writing` version 1 while the app writes
  `acta-diurna-backup` version 3 (`app.js:439`–`:440`). The other page in that
  folder, `Storage Keys and Envelope Formats.md`, carries both envelope names.

---

Nothing in this pass is pushed. A push to `lore-cairns`'s `main` runs the site
deployment; pushes here and in the Acta repositories wait for Sloth's word.

*(Dated note, 2026-12-28 — the same withdrawal that re-based `AGENTS.md` and `README.md`
reaches this file: every reference to the local guard's module name, its trust-map filename
and its line numbers now reads as what those things are — *the local push guard*, *the
guard's kind list and verifier*, *the keeper's trust map, held outside these repositories*.
Nothing else changed. No decision, date, commit hash, quotation or measured count was
altered, and no argument in §6 or §9 was weakened by it — the claims were about kinds,
trust and reader-side enforcement, and they read the same without coordinates. Citations to
published Acta code (`link-chain.js:11`, `public-log-format.js:58`, `app.js:486` and the
rest) stay exactly as written: those point into artifacts anyone can fetch and read back,
which is the whole reason this file names lines at all.)*

— Sloth and Qoder
