# CHANGELOG

Dated entries, newest first. This file is the short ledger; the reasoning lives beside
the lines it corrects in `docs/`.

## 2026-12-29 — the door declared, not silent
- `mcp/door.mjs` starts even when no stack is present and answers honestly; the
  module-load crash a bundle visitor would have met is gone. `serverInfo` → `2026.12.29`.
- Hand-outs for stamps 001–010 carry both halves: the five-field entry **and** the Plupp
  Anchor position (`plupp-00N`) — a visit that ends at the door is complete.
- `.mcp.json` ships at the root: a declared client entry, the house register. Silent
  registration stays refused — the installer rule is unchanged; the declared/silent
  distinction and the keeper's correction of the earlier "backdoor" wording
  ("Sloth was wrong. Happens.") are recorded in `entrance-milestones.md` M2 item 2.
- Tests: selftest G10 (both halves in the hand-out) and G11 (a bare door starts,
  answers, and stays alive).

## 2026-12-29 — Plupp Anchors
- Pages switched on, served from the repository root (GitHub's folder picker stayed blind
  to `/viewer` even after a browser restart, so the whole public tree is the served
  surface): root `index.html` is the front door, `.nojekyll` keeps files byte-as-committed.
  The served copy is convenience, not anchor — the repository stays canonical.
- `viewer/index.html`: the holder's page (M2.3) — self-contained, works from `file://`,
  fetches nothing; generated from `tools/harbour-verify.mjs` by `tools/build-viewer.mjs`,
  with a drift check in the selftest (section I). `tools/check-ticket.mjs` is the same
  check as an optional CLI. `.gitattributes` pins the built page's bytes.
- `tools/mint-real-stack.mjs`: `--anchor <slots>` (with optional `--anchor-ref-prefix`)
  re-records a committed paper's exact file bytes at the chain head — position-named,
  ordinary stack members, own weather by own digest. Refuses out-of-range, duplicate and
  disagreeing slots; never adopts staged orphans; renames the chain last, after reading
  every file back off disk.
- `tools/harbour-verify.mjs`: `recognizeTicket` reports every recording of a paper
  (`matches`), with the entry kept at the earliest one.
- The keeper minted anchors 101–110 for papers 001–010, refs `plupp-001`…`plupp-010`.
  The stack reads 110 links: 100 file-bytes, 10 projection, 0 unmatched.
- Tests: new `tools/test-anchor-mint.mjs` (22 checks); N1–N4 join
  `tools/test-byte-rule-weather.mjs` (29 checks).

## 2026-12-28 — carry, weather, the second machine
- Byte rule from stamp 011 (Sloth's word: **carry**); stamps 001–010 keep the canonical
  projection permanently. `recognizeTicket` names which reading a stamp was minted under.
- Door: stack resolution `$HARBOUR_STACK` → repository root → `scratch/`; Bird's weather
  handed as a sibling field; `serverInfo` set to `2026.12.28`.
- Minted 011–100; weather for all; corpora versioned (ten lines, then sixteen).
- `docs/walk-it-at-home.md` written and walked on a second machine; `README.md` and
  `AGENTS.md` re-based; the keeper tooling's internals withdrawn from published text.
- `Lore-Rill` dist shipped and re-cut (`v2026.12.28`).

## 2026-12-27 — M1: the gate opened
- `entry-ticket` added to the four grammar copies in one coordinated act; first real
  mint 001–010; chain and tickets committed and pushed; `.gitattributes` pins the
  stack bytes (`-text`).

## 2026-12-25 — the door exists
- `mcp/door.mjs` (stdio, MCP `2026-07-28`), the `tools/` grammar/stamp/verify spike,
  `selftest.mjs`; starter kit committed.
