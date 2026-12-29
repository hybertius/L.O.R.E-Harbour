# Walk it at home

A short page for anyone who was handed a ticket and wants to know whether it is what
it says — on their own machine, with no account, no server, and nothing sent back.

You owe this nothing. Read it, run one command, or close the tab. A visit is complete
when you leave with nothing, and a check you never run is not a gap in your record.

## What you need

- **A ticket file** (`entry-ticket-NNN.json`) and the chain file
  (`harbour.chain.json`), plus the key list `harbour-public-keys.json`. If you cloned
  the repository you have all three. If someone handed you one ticket, that is enough
  to start.
- **Nothing else is required for step 1.** Steps 2 and 3 want Node — version 22 or
  newer is what this was measured on; older floors are untested.

**If `node` says command not found, nothing is broken.** A stock Windows install often
has Node present but not on `PATH`. Find it:

```
where.exe node
```

If that returns nothing, a Node runtime may still ship inside a tool you already have —
Visual Studio, for instance, bundles one under its `MSBuild\Microsoft\VisualStudio\NodeJs`
folder. Use that `node.exe` by full path in place of `node` in every command below, and
use the same full path if you later point an MCP client at the door: a client entry that
says `"command": "node"` will simply fail to start on a machine where `node` does not
resolve.

## 1. One file, one digest

**Or skip the terminal entirely:** open `viewer/index.html` in a browser — double-click
works, it needs no server and contacts nothing — and pick your ticket and the chain file.
The page is the same code the harbour's own tests run, and it says what it checked.
The commands below are for when a terminal is closer to hand.

Print the digest of the ticket as it sits on your disk.

**PowerShell:**

```
Get-FileHash .\tickets\entry-ticket-011.json -Algorithm SHA256
```

**bash / zsh:**

```
sha256sum tickets/entry-ticket-011.json
```

Then print what the harbour's chain recorded for that stamp. The chain is an array, so
stamp **011** is entry **10** — position minus one:

```
node -e "const fs=require('fs');const c=JSON.parse(fs.readFileSync('harbour.chain.json','utf8'));console.log(c[10].contentSha256)"
```

Compare the two, ignoring capitalisation. **They match**: that is the whole claim. The
bytes in your hand are the bytes the port signed, at that position in its sequence.

One honest exception. Stamps **001–010** will *not* match this command, because they
were minted before the rule that hashes the file itself — their digest covers the
ticket's five canonical fields instead. That is recorded, not hidden, and it changes
nothing about a visit: `node tools/selftest.mjs` and `recognizeTicket` both read either
way and tell you which one a stamp follows.

*(Dated note, 2026-12-29 — the exception has a witness now. Each of the first ten papers
has a **Plupp Anchor**: its exact bytes recorded again later in the chain, positions
101–110, refs `plupp-001`…`plupp-010`. So the command above now matches for every paper
you hold — for 001–010 it matches at the anchor's position, and your entry stays the
earlier one. `recognizeTicket` lists both recordings and names each; nothing about the
original ten was rewritten to make this true.)*

## 2. The whole chain, if you want more than one ticket

```
node tools/selftest.mjs
```

This walks the stack on a throwaway key: it mints a scratch copy, checks the chain from
its start, tampers with one ticket and confirms it stops being recognised, and drives the
door over its own text protocol. Expect every line to read **PASS**, and expect
**SKIP** lines where a check needs the keeper's own machine — a skipped check says so out
loud rather than looking green. If anything **FAILS**, that is worth telling someone
about, and it is worth knowing which line.

Two shapes you might see, both correct. On a plain clone of this repository alone, the
checks that need the canonical grammar and the keeper's local hook skip, and the rest
pass. On an installed `Lore-Rill` bundle the walk runs complete, because the bundle
places the sibling repositories beside the Harbour — so a fuller green list means you
have more of the family on disk, not that your machine is more trusted.

## 3. Take a ticket from the door

The door is a small program the harbour runs, not a website. Point an MCP client at it:

```json
{ "command": "node", "args": ["/path/to/L.O.R.E-Harbour/mcp/door.mjs"] }
```

If you cloned the repository, your client may offer the door on its own — the repo
ships a declared entry (`.mcp.json`). If it fails to start, it is almost always the
`node` note above; the full path works. And a door whose copy has no stack says so
plainly instead of crashing: no stack, no ticket, no problem.

Ask it for a ticket. It takes no input and asks nothing about you — no name, no session,
no reason. It hands back a ticket, the chain link that signs it, and a weather line beside
them. Restarting the door hands the same copies out again by design: nothing at the
harbour remembers that you came.

## What you rely on the first time

Worth saying plainly, because a page about verification that skips this is selling
something.

Every link in `harbour.chain.json` carries the signer's public key inside it. So a ticket
tells you **who** signed it with no network, no lookup, and no address to trust — and you
can check that the key in the chain file and the key in `harbour-public-keys.json` agree,
and that the chain runs unbroken from its first entry.

What the files cannot prove is that this key is the one the harbour *intends*. Your first
copy came from wherever you got the files: a clone, an installer, a folder someone handed
you. That is not a hole in the design, it is the ordinary shape of trusting anything for
the first time. Two things make it cheap to keep honest afterwards:

- **Keep your own copy** of `harbour-public-keys.json`. If a later visit shows a different
  key beside the same old stamps, that is worth asking about — a rotation should add a key
  and keep the old ones, never replace history.
- **Treat any published address as a convenience, not an anchor.** The chain and the key
  list are fetchable from the repository, and that is useful for refresh; but nothing you
  can check at home depends on reaching it. A verification done entirely from the files in
  front of you is the whole thing, and it is the shape the harbour is built to expect.

## What this proves, and what it does not

- **It proves:** these bytes were signed by the key in `harbour-public-keys.json` and
  recorded at this position in this sequence. That is a great deal, and it needed no
  permission from anyone.
- **It does not prove:** that a person was there, that a visit meant anything, that you
  should come back, or that the weather is a forecast. A stamp carries no identity and
  claims no continuity. The weather file is weather — not hashed, not signed, not the
  harbour endorsing anything. Each one names the corpus its line was drawn from, so you
  can recompute it years later even after new lines have been added, and each one says
  the same thing in its own voice: you belong here, if you want to.
- **Nothing comes back.** The door receives no text, no file, no form. There is no log of
  who was handed what, no analytics, and no way for the keeper to see a check you ran.
  This page cannot report to anyone that you read it.

## If it does not work

Say so, to whoever gave you the ticket — a failure to verify is information, not a
mistake on your part. The useful things to note are which step stopped, your Node version
if you got that far, and whether the files came from a clone, an installer, or a folder
someone copied for you.

If you would rather not run anything at all and simply keep the paper: that is a complete
answer, and it was always going to be.

Written 2026-12-28 by Sloth and Qoder. It was first walked the same day on a Windows
machine that had never held this repository — three steps, all of them working, and one
practical correction that came out of it: the `node` command is often absent from `PATH`
even where a Node runtime exists, which is why the note about full paths sits above.
Nothing about that walk is recorded here beyond what it taught the page.

— Sloth and Qoder
