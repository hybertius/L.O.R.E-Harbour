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

- **`tickets/`** — sixty signed entry-tickets, `entry-ticket-001.json` to
  `-060.json`, and **`harbour.chain.json`** — the chain they were stamped onto.
  Each link carries its signer's public key inline, so a holder needs no server
  and no fetch to know who signed.
- **`weather/`** — Bird's weather forecasts, one file beside each ticket. Ten
  lines, picked by the ticket's own digest. Weather is **not** on the chain, not
  signed, and not endorsed by the harbour: it describes, it does not order.
- **`mcp/door.mjs`** — the entrance. A stdio process the keeper runs, speaking
  MCP `2026-07-28`. It hands out copies of pre-signed tickets and receives nothing.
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
and hash the ticket's five canonical fields instead — `tools/harbour-verify.mjs`
reads both and says which one a stamp was minted under. Nothing about a visit
changes depending on which side of that line a stamp sits.

## Address

Public on GitHub at `github.com/hybertius/L.O.R.E-Harbour`. **Pages is off** —
whether a served site ever gets an address is still an open question, so there is
no URL to give for the documents themselves.

---

Re-based 2026-12-28 by Sloth and Qoder. The previous front door — which still
described a documents-only repository with nothing committed — is kept whole at
[`docs/Retired docs/README-2026-12-28.md`](docs/Retired%20docs/README-2026-12-28.md).
The title word *Harbour* follows Sloth's decision of 2026-12-25; *port* stays
ordinary English for what a harbour does, never another name for the place. The
earlier two-line "Port" stub stands in git history at commit `c0108d9`.

— Sloth and Qoder
