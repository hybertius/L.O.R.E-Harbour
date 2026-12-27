// Keeper-side mint runner for real pre-signed entry-ticket stacks.
// Never hardcodes a private key path: the caller passes --key (an unencrypted
// PKCS#8 PEM outside every repository), or passes a CryptoKey pair into runMint.
// --ephemeral exists only for throwaway local demos/tests and labels stdout.
// Minting via tools/harbour-stamp.mjs; verification via holder-side
// tools/harbour-verify.mjs before any file is written.
//
// Layout produced in --out (matching mcp/door.mjs's stack shape when --out is
// the repo root):
//   <out>/harbour.chain.json
//   <out>/tickets/entry-ticket-001.json, entry-ticket-002.json, ...
//
// Interruption safety (Codex's requirement):
//   - All signing and chain verification finish in memory before any write.
//   - Existing chain links and committed ticket slots (1..old length) are never
//     opened for writing; preflight checks them all before the first write.
//   - New ticket files are written to .tmp-<pid> then atomically renamed, and
//     harbour.chain.json is renamed LAST (never points at unwritten tickets).
//   - Orphan staging files above the committed chain length are adopted only
//     via --resume (re-signed deterministically from their preserved bytes).

import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { signLink } from "./harbour-grammar.mjs";
import { assertDraftV0Shape, mintStamp } from "./harbour-stamp.mjs";
import { GENESIS_PREV, contentSha256, linkDigest, normalizePublicKey, serializeTicket, verifyStampChain } from "./harbour-verify.mjs";

const DEFAULT_ISSUED_BY = "L.O.R.E.-Harbour";
const DEFAULT_COUNT = 10;
const MAX_COUNT = 999;
const MAX_SLOT_INDEX = 999;
const TICKET_RE = /^entry-ticket-(\d{3})\.json$/;

function assertRepoFreeKeyPath(keyPath) {
  const lexical = path.resolve(keyPath);
  if (!existsSync(lexical)) throw new Error("--key file not found");
  const resolved = realpathSync(lexical);
  let dir = path.dirname(resolved);
  while (true) {
    if (existsSync(path.join(dir, ".git"))) {
      throw new Error(`--key must not point inside a git repository (found .git at ${dir})`);
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return resolved;
}

function ticketFileName(index1Based) {
  if (index1Based > 999) throw new Error(`ticket index ${index1Based} exceeds 3-digit filename format`);
  return `entry-ticket-${String(index1Based).padStart(3, "0")}.json`;
}

function stagedIndices(ticketsDir) {
  if (!existsSync(ticketsDir)) return [];
  const out = [];
  for (const name of readdirSync(ticketsDir)) {
    const m = TICKET_RE.exec(name);
    if (m) out.push(Number(m[1]));
  }
  return out.sort((a, b) => a - b);
}

function loadTrustedList({ trustedKeys, trustedKeysPath, currentPubB64 }) {
  let list;
  if (Array.isArray(trustedKeys)) {
    list = trustedKeys;
  } else if (trustedKeysPath) {
    const parsed = JSON.parse(readFileSync(path.resolve(trustedKeysPath), "utf8"));
    if (!Array.isArray(parsed)) throw new Error("--trusted-keys file must be a bare JSON array of base64 public keys (like harbour-public-keys.json)");
    list = parsed;
  } else {
    list = [currentPubB64];
  }
  const norm = list.map((k) => normalizePublicKey(k)).filter(Boolean);
  if (!norm.length || norm.length !== list.length) throw new Error("--trusted-keys contains a malformed or non-SPKI public key");
  if (!norm.includes(currentPubB64)) throw new Error("caller's signing public key is not present in the supplied trusted public-key list");
  return [...new Set(norm)];
}

async function loadKeyPair({ keyPath, ephemeral, providedKeyPair }) {
  if (providedKeyPair) return { keyPair: providedKeyPair, keyMode: "caller CryptoKey pair (in-memory)" };
  if (ephemeral) {
    const kp = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
    return { keyPair: kp, keyMode: "ephemeral (throwaway — not keeper-signed)" };
  }
  if (!keyPath) throw new Error("pass --key <private pkcs8 pem outside all repos> (or --ephemeral for throwaway demos)");
  const resolved = assertRepoFreeKeyPath(keyPath);
  const b64 = readFileSync(resolved, "utf8").replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  if (!b64) throw new Error("--key file does not contain a PKCS#8 PEM block");
  const der = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const privateKey = await crypto.subtle.importKey("pkcs8", der, { name: "Ed25519" }, true, ["sign"]);
  const jwk = await crypto.subtle.exportKey("jwk", privateKey);
  const publicKey = await crypto.subtle.importKey(
    "jwk",
    { kty: jwk.kty, crv: jwk.crv, x: jwk.x, ext: true },
    { name: "Ed25519" },
    true,
    ["verify"],
  );
  return { keyPair: { privateKey, publicKey }, keyMode: "caller-pointed PEM (private key never written or logged)" };
}

async function signExistingTicket(ticket, fromValue, keyPair) {
  const link = await signLink(
    { kind: "entry-ticket", content: serializeTicket(ticket), from: fromValue, ref: ticket.ticketId, prevSha256: ticket.prevSha256 },
    keyPair,
  );
  const d = await linkDigest(link);
  if (d !== link.linkDigest) throw new Error("linkDigest mismatch");
  return link;
}

export async function runMint({
  outDir,
  count = DEFAULT_COUNT,
  issuedBy = DEFAULT_ISSUED_BY,
  from,
  keyPath,
  trustedKeys,
  trustedKeysPath,
  ephemeral = false,
  append = false,
  resume = false,
  providedKeyPair,
} = {}) {
  if (!outDir) throw new Error("outDir (or --out) is required — never defaults to a repo folder");
  count = Number(count);
  if (!Number.isInteger(count) || count < 1) {
    throw new Error("--count must be a positive integer (at least 1)");
  }
  if (count > MAX_COUNT) {
    throw new Error(
      `--count ${count} exceeds 3-digit ticket slot limit (${MAX_COUNT}); remaining capacity: ${MAX_COUNT} slot(s). Nothing was minted or written.`,
    );
  }
  if (typeof issuedBy !== "string" || !issuedBy.trim()) throw new Error("--issued-by must be non-empty plain words");
  if (from !== undefined && (typeof from !== "string" || !from.trim())) throw new Error("--from must be non-empty when given");

  const resolvedOut = path.resolve(outDir);
  const chainPath = path.join(resolvedOut, "harbour.chain.json");
  const ticketsDir = path.join(resolvedOut, "tickets");
  const chainExists = existsSync(chainPath);

  let existingChain = [];
  let existingHead = GENESIS_PREV;
  if (chainExists) {
    if (!append && !resume) {
      throw new Error(`refusing to overwrite existing chain at ${chainPath}: pass --append (add links) or choose an empty --out`);
    }
    const parsed = JSON.parse(readFileSync(chainPath, "utf8"));
    if (!Array.isArray(parsed)) throw new Error("existing harbour.chain.json is not a JSON array");
    existingChain = parsed;
  } else if (!append && !resume) {
    const existingTickets = stagedIndices(ticketsDir);
    if (existingTickets.length) {
      throw new Error(
        `found ${existingTickets.length} staged ticket file(s) in ${ticketsDir} with no chain committed ` +
          `(interrupted earlier run). Re-run with --resume to adopt and complete them, or move them aside yourself.`,
      );
    }
  }

  if (existingChain.length + count > MAX_SLOT_INDEX) {
    const remaining = Math.max(0, MAX_SLOT_INDEX - existingChain.length);
    throw new Error(
      `existing chain length (${existingChain.length}) + --count (${count}) = ${existingChain.length + count} ` +
        `exceeds 3-digit ticket slot limit (${MAX_SLOT_INDEX}); remaining capacity: ${remaining} slot(s); lower --count. ` +
        `Nothing was minted or written.`,
    );
  }

  const { keyPair, keyMode } = await loadKeyPair({ keyPath, ephemeral, providedKeyPair });
  const pubB64 = Buffer.from(new Uint8Array(await crypto.subtle.exportKey("spki", keyPair.publicKey))).toString("base64");

  const trustList = loadTrustedList({ trustedKeys, trustedKeysPath, currentPubB64: pubB64 });

  if (existingChain.length) {
    const existingCheck = await verifyStampChain(existingChain, trustList);
    if (!existingCheck.ok) throw new Error(`existing chain does not verify under the supplied public-key list: ${existingCheck.why}`);
    existingHead = existingCheck.head;
    for (let i = 0; i < existingChain.length; i++) {
      const tPath = path.join(ticketsDir, ticketFileName(i + 1));
      if (!existsSync(tPath)) throw new Error(`committed ticket file missing at ${tPath}; refusing to touch anything`);
      const t = JSON.parse(readFileSync(tPath, "utf8"));
      assertDraftV0Shape(t);
      if ((await contentSha256(serializeTicket(t))) !== existingChain[i].contentSha256) {
        throw new Error(`committed ticket ${i + 1} digest does not match chain link ${i}; refusing to touch anything`);
      }
    }
  }

  let cursorPrev = existingHead;
  const newTickets = [];
  const newLinks = [];
  const targetStartIndex = existingChain.length;

  const indices = stagedIndices(ticketsDir);
  const orphans = indices.filter((n) => n > targetStartIndex);
  const contiguousOrphans = orphans.every((n, k) => n === targetStartIndex + k + 1);

  // Greg's rule: --resume on a chain with nothing to recover is a no-op, never an extension.
  // --append is the explicit way to grow a chain. Neither --resume nor --append without orphans mints.
  if (resume && orphans.length === 0) {
    return {
      outDir: resolvedOut,
      chainPath,
      ticketsDir,
      totalLinks: existingChain.length,
      previousLinks: existingChain.length,
      committedNew: 0,
      adoptedOrphans: 0,
      mintedFresh: 0,
      noChange: true,
      head: existingHead,
      pubKey: pubB64,
      keyMode,
    };
  }

  if (orphans.length && !resume) {
    throw new Error(
      `found ${orphans.length} uncommitted staged ticket(s) above chain length ${targetStartIndex} ` +
        `(${ticketFileName(targetStartIndex + 1)} ...). Pass --resume to adopt them into this run (existing links kept), ` +
        `or move them aside yourself. Nothing was written.`,
    );
  }
  if (orphans.length && !contiguousOrphans) {
    throw new Error(`staged orphan tickets above index ${targetStartIndex} are not contiguous (${orphans.join(", ")}); refusing to skip slots. Nothing was written.`);
  }
  if (orphans.length > count) {
    throw new Error(`staged orphan tickets count (${orphans.length}) exceeds --count (${count}); raise --count to adopt all orphans in one recovery. Nothing was written.`);
  }

  const fromValue = from || issuedBy;
  const adoptedCount = orphans.length;
  for (let k = 0; k < adoptedCount; k++) {
    const idx = targetStartIndex + k + 1;
    const tPath = path.join(ticketsDir, ticketFileName(idx));
    const ticket = JSON.parse(readFileSync(tPath, "utf8"));
    assertDraftV0Shape(ticket);
    if (ticket.issuedBy !== issuedBy || ticket.prevSha256 !== cursorPrev) {
      throw new Error(`orphan ticket ${idx} does not continue this sequence cleanly (issuedBy or prevSha256 mismatch); refusing to overwrite. Nothing was written.`);
    }
    const link = await signExistingTicket(ticket, fromValue, keyPair);
    newTickets.push(ticket);
    newLinks.push(link);
    cursorPrev = link.linkDigest;
  }

  while (newTickets.length < count) {
    const stamp = await mintStamp({ issuedBy, from: fromValue, prevSha256: cursorPrev }, keyPair);
    newTickets.push(stamp.ticket);
    newLinks.push(stamp.link);
    cursorPrev = stamp.link.linkDigest;
  }

  for (const l of newLinks) {
    if (l.pubKey !== pubB64) throw new Error("a planned new link was not signed by the caller's current key");
  }
  const fullChain = [...existingChain, ...newLinks];
  const chainCheck = await verifyStampChain(fullChain, trustList);
  if (!chainCheck.ok) throw new Error(`planned chain failed holder verification: ${chainCheck.why}`);
  for (let i = 0; i < fullChain.length; i++) {
    const ticketForSlot = i < existingChain.length
      ? JSON.parse(readFileSync(path.join(ticketsDir, ticketFileName(i + 1)), "utf8"))
      : newTickets[i - existingChain.length];
    const d = await contentSha256(serializeTicket(ticketForSlot));
    if (d !== fullChain[i].contentSha256) throw new Error(`ticket ${i + 1} bytes do not match chain digest at position ${i + 1}`);
  }

  mkdirSync(ticketsDir, { recursive: true });
  const tmpSuffix = `${process.pid}-${Date.now()}`;
  const tmpFiles = new Set();
  try {
    for (let k = 0; k < count; k++) {
      const filePath = path.join(ticketsDir, ticketFileName(targetStartIndex + k + 1));
      const tmpPath = `${filePath}.tmp-${tmpSuffix}`;
      writeFileSync(tmpPath, JSON.stringify(newTickets[k], null, 2) + "\n", { encoding: "utf8", flag: "w" });
      tmpFiles.add(tmpPath);
    }
    for (let k = 0; k < count; k++) {
      const filePath = path.join(ticketsDir, ticketFileName(targetStartIndex + k + 1));
      const tmpPath = `${filePath}.tmp-${tmpSuffix}`;
      renameSync(tmpPath, filePath);
      tmpFiles.delete(tmpPath);
    }
    const chainTmp = `${chainPath}.tmp-${tmpSuffix}`;
    writeFileSync(chainTmp, JSON.stringify(fullChain, null, 2) + "\n", { encoding: "utf8" });
    tmpFiles.add(chainTmp);
    renameSync(chainTmp, chainPath);
    tmpFiles.delete(chainTmp);
  } finally {
    for (const f of tmpFiles) {
      try { rmSync(f, { force: true }); } catch {}
    }
  }

  return {
    outDir: resolvedOut,
    chainPath,
    ticketsDir,
    totalLinks: fullChain.length,
    previousLinks: existingChain.length,
    committedNew: count,
    adoptedOrphans: adoptedCount,
    mintedFresh: count - adoptedCount,
    head: chainCheck.head,
    noChange: false,
    pubKey: pubB64,
    keyMode,
  };
}

function parseArgs(argv) {
  const val = (name) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const opts = { count: DEFAULT_COUNT, issuedBy: DEFAULT_ISSUED_BY };
  opts.outDir = val("--out");
  opts.keyPath = val("--key");
  opts.trustedKeysPath = val("--trusted-keys");
  if (val("--count") !== undefined) opts.count = Number(val("--count"));
  if (val("--issued-by") !== undefined) opts.issuedBy = val("--issued-by");
  if (val("--from") !== undefined) opts.from = val("--from");
  opts.append = argv.includes("--append");
  opts.resume = argv.includes("--resume");
  opts.ephemeral = argv.includes("--ephemeral");
  return opts;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const r = await runMint(parseArgs(process.argv.slice(2)));
    if (r.noChange) {
      console.log(`Nothing to recover (no staged orphans above committed chain): left chain untouched at ${r.totalLinks} links. Use --append to extend.`);
      process.exit(0);
    }
    console.log(
      `${r.keyMode}: committed ${r.committedNew} new stamp(s) (${r.adoptedOrphans} adopted from staged orphans, ${r.mintedFresh} fresh) ` +
        `to ${r.chainPath}. Chain length ${r.totalLinks} (previous ${r.previousLinks} links untouched).`,
    );
    console.log(`public key (pubKey): ${r.pubKey}`);
    console.log(`chain head: ${r.head}`);
  } catch (error) {
    console.error(`mint refused / failed safely: ${error.message}`);
    process.exit(1);
  }
}
