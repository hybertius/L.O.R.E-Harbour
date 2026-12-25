// Keeper-side spike tool: mints a pre-signed entry-ticket stack with an
// EPHEMERAL in-memory keypair. Nothing here is trusted material — the keys
// exist for the run's files only, and a chain signed with them can never pass
// push-guard verification, so scratch/ stays uncommitted by design.
// Run: node tools/pre-sign-stack.mjs --count 3

import { mkdirSync, writeFileSync } from "node:fs";

import { mintStack } from "./harbour-stamp.mjs";

const args = process.argv.slice(2);
const argValue = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const count = Number(argValue("--count")) || 3;
const issuedBy =
  argValue("--issued-by") ||
  "L.O.R.E-Harbour — spike port; whether this harbour publishes is open (AGENTS.md, item 1)";

const keyPair = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
const spki = new Uint8Array(await crypto.subtle.exportKey("spki", keyPair.publicKey));
const pubB64 = btoa(String.fromCharCode(...spki));

const stamps = await mintStack({ count, issuedBy }, keyPair);

mkdirSync(new URL("../scratch/tickets", import.meta.url), { recursive: true });
writeFileSync(new URL("../scratch/harbour.chain.json", import.meta.url), JSON.stringify(stamps.map((s) => s.link), null, 2) + "\n");
stamps.forEach((s, i) => {
  writeFileSync(new URL(`../scratch/tickets/entry-ticket-${String(i + 1).padStart(3, "0")}.json`, import.meta.url), JSON.stringify(s.ticket, null, 2) + "\n");
});
writeFileSync(new URL("../scratch/keeper-public.json", import.meta.url), JSON.stringify({ label: "spike-ephemeral (NOT trusted, NOT committable)", pubKey: pubB64 }, null, 2) + "\n");

console.log(`Minted ${count} entry-ticket stamps into scratch/ (ephemeral key — nothing trusted).`);
console.log(`Chain head: ${stamps[stamps.length - 1].link.linkDigest}`);
