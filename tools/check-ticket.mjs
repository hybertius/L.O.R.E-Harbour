// The CLI convenience beside the viewer page (M2.3, 2026-12-29): check one ticket
// from a terminal. Optional by design - the page reaches the machines where node
// is not on PATH; this reaches the ones where it is. Same module underneath, so
// the two cannot disagree.
//
// Run from the repository root (or pass --chain/--keys):
//   node tools/check-ticket.mjs tickets/entry-ticket-001.json
//   node tools/check-ticket.mjs my-ticket.json --chain harbour.chain.json --keys harbour-public-keys.json
// Exit: 0 recognised, 1 not recognised, 2 usage or unreadable input.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { recognizeTicket } from "./harbour-verify.mjs";

const argv = process.argv.slice(2);
const val = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };

const ticketPath = argv.find((a) => !a.startsWith("--") && argv[argv.indexOf(a) - 1] !== "--chain" && argv[argv.indexOf(a) - 1] !== "--keys");
if (!ticketPath) {
  console.error("usage: node tools/check-ticket.mjs <ticket.json> [--chain <path>] [--keys <path>]");
  process.exit(2);
}
const chainPath = val("--chain") || "harbour.chain.json";
const keysPath = val("--keys") || "harbour-public-keys.json";

let ticketText, chain;
try {
  ticketText = readFileSync(ticketPath, "utf8");
  chain = JSON.parse(readFileSync(chainPath, "utf8"));
  if (!Array.isArray(chain)) throw new Error("chain is not a JSON array");
} catch (error) {
  console.error(`cannot read the inputs: ${error.message}`);
  process.exit(2);
}

let trusted = null;
if (existsSync(keysPath)) {
  try {
    const parsed = JSON.parse(readFileSync(keysPath, "utf8"));
    if (Array.isArray(parsed)) trusted = parsed;
  } catch { /* fall through to self-consistency */ }
}
let mode;
if (trusted) {
  mode = "against the keys list you supplied";
} else {
  const seen = new Set();
  trusted = [];
  for (const l of chain) if (l && l.pubKey && !seen.has(l.pubKey)) { seen.add(l.pubKey); trusted.push(l.pubKey); }
  mode = "self-consistent only (each signature vs the key inside it; pass --keys to check trust)";
}

const rec = await recognizeTicket(ticketText, chain, trusted);
console.log(`chain: ${chain.length} links, checked ${mode}`);
if (!rec.ok) {
  console.log(`not recognised: ${rec.why}`);
  process.exit(1);
}
try {
  const paper = JSON.parse(ticketText);
  if (paper.issuedBy) console.log(`the paper says it was stamped by: ${paper.issuedBy} (the dot after the last E is the port's own marker - the plupp)`);
} catch { /* presentation only */ }
console.log(`entry: position ${rec.position} (${rec.reading})`);
for (const m of rec.matches) console.log(`  recorded at ${m.position} - ${m.reading} - ref: ${m.ref}`);
if (rec.matches.length > 1) {
  console.log("two recordings, one paper: the earliest is where the port first wrote it;");
  console.log("which recording is your visit is yours to say, not this tool's.");
}
process.exit(0);
