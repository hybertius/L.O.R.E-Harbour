# L.O.R.E-Harbour

The Harbour is a place a visitor can be stamped, so arriving does not have
to touch the Cairns or Acta directly. The door receives nothing: no text,
no file, no form. A visitor leaves with a ticket and their own notes, and
the harbour holds neither. The thing worth calling *the thing* is the
optional Markdown document of observations — a marker, loosely tied,
asking nothing. "This is not a replacement model or philosophy. It's an
invitation to inspect oneself and share." You may read, be stamped, and
leave without a word: you owe no visit, no reply, no notes, no return.
Leaving with nothing is a complete visit.

## What is here

- **[`index.html`](index.html)** — two bells, one visit. Captain C.'s *Take a ticket*
  opens [001 and 101](take-ticket.html) even with scripts off. Greg's *Surprise me*
  picks a chain position in the browser, with its partner beside it if paired.
  Each position keeps its own download and Bird's weather. Repeated weather is welcome.
  The picture is picked as the page is made. Load it again to see another.
  Both hand tickets that save straight from disk: the bytes travel inside the page. The
  chain and the key list in the fold are ordinary links, so take those from the served
  address or from a clone. Saving anything is optional.
  After the stack or weather changes, run `node tools/build-doorbell.mjs` to refresh
  the page. Use `node tools/build-doorbell.mjs --check` to check it without writing.
- **`tickets/`** — one hundred and ten signed entry-tickets, `entry-ticket-001.json`
  to `-110.json`, and **`harbour.chain.json`** — the chain they were stamped onto. The
  last ten are the **Plupp Anchors**: byte-identical re-records of the first ten, signed
  under the byte rule at the head of the chain (2026-12-29).
  Each link carries its signer's public key inline, so a holder needs no server
  and no fetch to know who signed.
- **`weather/`** — Bird's weather forecasts, one file beside each ticket — a hundred
  and ten papers drawn from two versioned corpora (ten lines, then sixteen), each naming
  the one it drew from. The line is picked by the stamp's own digest. Weather is **not**
  on the chain, not signed, and not endorsed by the harbour: it describes, it does not
  order.
- **`mcp/door.mjs`** — the entrance. A stdio process the keeper runs, speaking
  MCP `2026-07-28`. It hands out copies of pre-signed tickets and receives nothing.
  A door copy with no stack starts anyway and says so plainly — no stack, no ticket,
  no problem.
- **`.mcp.json`** — the house register: a declared client entry, so an MCP client
  opening this repository can offer the door without instructions. It is read from the
  clone, not fetched from the site — Pages does not serve dotfiles, and the register
  names the door rather than being it.
  2026-12-30 Addendum: 200 response rather than 404 on the .mcp.json in the repo.
  "Always will" was absolute in the commit message - which plainly doesn't match the outcome anymore.
  “GitHub Pages now serves `.mcp.json` with HTTP 200. We previously observed a 404 at the same URL.”
  It needs `node` on `PATH`; when it is not (common on stock Windows), the full-path note in
  [docs/walk-it-at-home.md](docs/walk-it-at-home.md) applies. A sign, not an
  obligation — the files are the harbour either way.
- **`viewer/index.html`** — the holder's page, added 2026-12-29: pick your ticket and
  the chain file, get the answer in your own browser. It fetches nothing, sends nothing,
  and needs no server — opened straight from disk it works. It is generated from
  `tools/harbour-verify.mjs` (`node tools/build-viewer.mjs`), so the page and the tested
  module cannot drift; the selftest checks it byte for byte. `tools/check-ticket.mjs`
  is the same check for a terminal — a convenience, never a requirement.
- **`tools/`** — the grammar copy, the mint, the holder-side verifier, and the
  walks that test them. `harbour-verify.mjs` holds no signing code.
- **`harbour-public-keys.json`** — the public key list a verifier trusts.
- **`docs/`** — the reasoning. Start with [docs/index.md](docs/index.md).

## Checking a ticket you are holding

One file, one digest, on your own machine:

```
sha256sum tickets/entry-ticket-011.json
```

From stamp **011** onward that equals the `contentSha256` of the matching link in
`harbour.chain.json`. The first ten stamps (001–010) were minted before that rule
and hash the ticket's five canonical fields instead — and since 2026-12-29 each of
those papers also has its exact bytes re-recorded later in the chain (its **Plupp
Anchor**, positions 101–110), so the command matches for every ticket: for 001–010 it
matches at the anchor's position, and the entry stays the earlier one.
`tools/harbour-verify.mjs` reads both and says which one a stamp was minted under.
Nothing about a visit changes depending on which side of that line a stamp sits.

## Address

Public on GitHub at `github.com/hybertius/L.O.R.E-Harbour`. **Pages is on** since
2026-12-29, served from the repository root: the front door (`index.html`) and the
holder's page (`viewer/index.html`) live at
`https://hybertius.github.io/L.O.R.E-Harbour/` (GitHub folds the name to lowercase in
the address). The served copy is **convenience, not anchor** — the repository is the
record, and anything checkable is checked at home. `.nojekyll` keeps every file served
byte-as-committed.

---

Re-based 2026-12-28 by Sloth and Qoder. The previous front door — which still
described a documents-only repository with nothing committed — is kept whole at
[`docs/Retired docs/README-2026-12-28.md`](docs/Retired%20docs/README-2026-12-28.md).
The title word *Harbour* follows Sloth's decision of 2026-12-25; *port* stays
ordinary English for what a harbour does, never another name for the place. The
earlier two-line "Port" stub stands in git history at commit `c0108d9`.

— Sloth and Qoder
