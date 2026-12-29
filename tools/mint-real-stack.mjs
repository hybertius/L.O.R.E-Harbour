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
//   <out>/weather/entry-ticket-NNN.md  (Bird's lines, one per stamp minted from
//        2026-12-28 on; beside the stamp, never hashed, never signed, never on
//        the chain)
//
// Digest rule (carry, Sloth's word 2026-12-28): every stamp this runner mints
// hashes the exact text it writes to disk, so sha256 of the ticket file equals
// the chain's contentSha256. Stamps already on a chain keep whatever rule minted
// them — a committed link is never rewritten — so preflight accepts either
// reading for old slots and demands the file-bytes reading for new ones.
//
// Anchor mode (`--anchor 1-10`, optional `--anchor-ref-prefix loer-`): appends
// re-recordings of already-committed papers — exact file bytes signed at the
// head — at the next chain positions (position-named, ordinary stack members,
// own weather by own digest). Original links and papers are never touched.
// Inner prevSha256 stays the paper's; envelope prevSha256 is the new position.
// Never adopts staged orphans and never mixes with --resume.
//
// Interruption safety (Codex's requirement):
//   - All signing and chain verification finish in memory before any write.
//   - Existing chain links and committed ticket slots (1..old length) are never
//     opened for writing; preflight checks them all before the first write.
//   - New ticket and weather files are written to .tmp-<pid> then atomically
//     renamed, and harbour.chain.json is renamed LAST (never points at unwritten
//     tickets).
//   - Orphan staging files above the committed chain length are adopted only
//     via --resume (re-signed from their preserved bytes, verbatim).

import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { signLink } from "./harbour-grammar.mjs";
import { assertDraftV0Shape, mintStampFileBytes } from "./harbour-stamp.mjs";
import { GENESIS_PREV, contentSha256, linkDigest, normalizePublicKey, ticketDigestReadings, verifyStampChain } from "./harbour-verify.mjs";
import { weatherMarkdown } from "./bird-weather.mjs";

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

// Signing a ticket that is already on disk: the preserved file text is the
// stamped content, byte for byte, so a resumed stamp reads the same as a fresh one.
async function signExistingTicket(ticket, text, fromValue, keyPair) {
  const link = await signLink(
    { kind: "entry-ticket", content: text, from: fromValue, ref: ticket.ticketId, prevSha256: ticket.prevSha256 },
    keyPair,
  );
  const d = await linkDigest(link);
  if (d !== link.linkDigest) throw new Error("linkDigest mismatch");
  return link;
}

// An anchor (2026-12-29): a committed paper's exact file bytes signed again at
// the chain head. The envelope's prevSha256 is the ACT's position in the chain
// (cursor); the paper's inner prevSha256 stays what the paper said — so "inner
// is where the paper sits; envelope is where the act sits" holds by construction,
// and an anchor's inner/outer prevSha256 deliberately differ. Not routed through
// harbour-stamp.mintStampFileBytes, which asserts the two equal.
function anchorRefFor(sourceSlot, anchorRefPrefix) {
  const nnn = String(sourceSlot).padStart(3, "0");
  return anchorRefPrefix ? `${anchorRefPrefix}${nnn}` : `mirror:${nnn}`;
}

async function signAnchorTicket(text, envelopePrev, fromValue, ref, keyPair) {
  const link = await signLink(
    { kind: "entry-ticket", content: text, from: fromValue, ref, prevSha256: envelopePrev },
    keyPair,
  );
  if ((await linkDigest(link)) !== link.linkDigest) throw new Error("linkDigest mismatch");
  return link;
}

// Does a committed slot still match its link? Either reading is accepted here,
// because the links before the carry were minted on the canonical projection and
// cannot be re-signed. `neither` is the only refusal.
async function committedReadingMatch(text, expectedDigest) {
  const { fileBytes, projection } = await ticketDigestReadings(text);
  if (fileBytes === expectedDigest) return "ticketFileBytes";
  if (projection === expectedDigest) return "canonicalProjection";
  return null;
}

export async function runMint({
  outDir,
  count,
  issuedBy = DEFAULT_ISSUED_BY,
  from,
  keyPath,
  trustedKeys,
  trustedKeysPath,
  ephemeral = false,
  append = false,
  resume = false,
  providedKeyPair,
  anchors = null,
  anchorRefPrefix = null,
} = {}) {
  if (!outDir) throw new Error("outDir (or --out) is required — never defaults to a repo folder");
  const anchorMode = Array.isArray(anchors);
  if (anchorMode) {
    if (resume) throw new Error("--anchor cannot be combined with --resume (anchors are reproducible re-recordings; staged orphans are never adopted by an anchor run)");
    if (!anchors.length) throw new Error("--anchor needs at least one committed slot number (e.g. 1-10)");
    if (count !== undefined && Number(count) !== anchors.length) {
      throw new Error(`--anchor names ${anchors.length} source slot(s); --count ${count} disagrees — omit --count with --anchor`);
    }
    if (anchorRefPrefix !== null && (typeof anchorRefPrefix !== "string" || !anchorRefPrefix.trim())) {
      throw new Error("--anchor-ref-prefix must be non-empty text when given");
    }
    count = anchors.length;
  } else {
    count = Number(count ?? DEFAULT_COUNT);
  }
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
    if (!append && !resume && !anchorMode) {
      throw new Error(`refusing to overwrite existing chain at ${chainPath}: pass --append (add links) or choose an empty --out`);
    }
    const parsed = JSON.parse(readFileSync(chainPath, "utf8"));
    if (!Array.isArray(parsed)) throw new Error("existing harbour.chain.json is not a JSON array");
    existingChain = parsed;
  } else if (anchorMode) {
    throw new Error(`refusing to place anchors: no committed chain at ${chainPath}`);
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

  if (anchorMode) {
    const seen = new Set();
    for (const s of anchors) {
      if (!Number.isInteger(s) || s < 1 || s > existingChain.length) {
        throw new Error(`anchor source slot ${s} is not a committed position (1..${existingChain.length}). Nothing was minted or written.`);
      }
      if (seen.has(s)) throw new Error(`duplicate anchor source slot ${s} — pass each source once. Nothing was minted or written.`);
      seen.add(s);
    }
  }

  const { keyPair, keyMode } = await loadKeyPair({ keyPath, ephemeral, providedKeyPair });
  const pubB64 = Buffer.from(new Uint8Array(await crypto.subtle.exportKey("spki", keyPair.publicKey))).toString("base64");

  const trustList = loadTrustedList({ trustedKeys, trustedKeysPath, currentPubB64: pubB64 });

  const committedReadings = [];
  const committedRaw = [];
  if (existingChain.length) {
    const existingCheck = await verifyStampChain(existingChain, trustList);
    if (!existingCheck.ok) throw new Error(`existing chain does not verify under the supplied public-key list: ${existingCheck.why}`);
    existingHead = existingCheck.head;
    for (let i = 0; i < existingChain.length; i++) {
      const tPath = path.join(ticketsDir, ticketFileName(i + 1));
      if (!existsSync(tPath)) throw new Error(`committed ticket file missing at ${tPath}; refusing to touch anything`);
      const raw = readFileSync(tPath, "utf8");
      assertDraftV0Shape(JSON.parse(raw));
      const reading = await committedReadingMatch(raw, existingChain[i].contentSha256);
      if (!reading) {
        throw new Error(`committed ticket ${i + 1} digest matches neither its own bytes nor the canonical projection of chain link ${i}; refusing to touch anything`);
      }
      committedReadings.push(reading);
      committedRaw.push(raw);
    }
  }

  let cursorPrev = existingHead;
  const newTickets = [];
  const newLinks = [];
  const newTexts = [];
  const targetStartIndex = existingChain.length;

  const indices = stagedIndices(ticketsDir);
  const orphans = indices.filter((n) => n > targetStartIndex);

  // An anchor run never adopts staged orphans. Their bytes are copies of already
  // committed papers, so nothing unique is staged: the message names them and the
  // chain and files stay untouched for the keeper to clear or move.
  let adoptedCount = 0;
  if (anchorMode) {
    if (orphans.length) {
      throw new Error(
        `found ${orphans.length} uncommitted staged ticket file(s) above chain length ${targetStartIndex} in ${ticketsDir}. ` +
          `--anchor does not adopt orphans; move them aside (anchor files are reproducible from committed papers) and re-run. Nothing was written.`,
      );
    }
    const fromValue = from || issuedBy;
    for (const src of anchors) {
      const raw = committedRaw[src - 1];
      const ref = anchorRefFor(src, anchorRefPrefix);
      const link = await signAnchorTicket(raw, cursorPrev, fromValue, ref, keyPair);
      newTickets.push(JSON.parse(raw));
      newTexts.push(raw);
      newLinks.push(link);
      cursorPrev = link.linkDigest;
    }
  } else {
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
    adoptedCount = orphans.length;
    for (let k = 0; k < adoptedCount; k++) {
      const idx = targetStartIndex + k + 1;
      const tPath = path.join(ticketsDir, ticketFileName(idx));
      const raw = readFileSync(tPath, "utf8");
      const ticket = JSON.parse(raw);
      assertDraftV0Shape(ticket);
      if (ticket.issuedBy !== issuedBy || ticket.prevSha256 !== cursorPrev) {
        throw new Error(`orphan ticket ${idx} does not continue this sequence cleanly (issuedBy or prevSha256 mismatch); refusing to overwrite. Nothing was written.`);
      }
      const link = await signExistingTicket(ticket, raw, fromValue, keyPair);
      newTickets.push(ticket);
      newTexts.push(raw);
      newLinks.push(link);
      cursorPrev = link.linkDigest;
    }

    while (newTickets.length < count) {
      const stamp = await mintStampFileBytes({ issuedBy, from: fromValue, prevSha256: cursorPrev }, keyPair);
      newTickets.push(stamp.ticket);
      newTexts.push(stamp.text);
      newLinks.push(stamp.link);
      cursorPrev = stamp.link.linkDigest;
    }
  }

  for (const l of newLinks) {
    if (l.pubKey !== pubB64) throw new Error("a planned new link was not signed by the caller's current key");
  }
  const fullChain = [...existingChain, ...newLinks];
  const chainCheck = await verifyStampChain(fullChain, trustList);
  if (!chainCheck.ok) throw new Error(`planned chain failed holder verification: ${chainCheck.why}`);
  for (let k = 0; k < newTexts.length; k++) {
    const i = existingChain.length + k;
    if ((await contentSha256(newTexts[k])) !== fullChain[i].contentSha256) {
      throw new Error(`stamp ${i + 1}: the text about to be written is not the bytes this link hashes`);
    }
  }

  const weatherDir = path.join(resolvedOut, "weather");
  mkdirSync(ticketsDir, { recursive: true });
  mkdirSync(weatherDir, { recursive: true });
  const tmpSuffix = `${process.pid}-${Date.now()}`;
  const tmpFiles = new Set();
  const written = [];
  try {
    for (let k = 0; k < count; k++) {
      const idx = targetStartIndex + k + 1;
      const filePath = path.join(ticketsDir, ticketFileName(idx));
      const tmpPath = `${filePath}.tmp-${tmpSuffix}`;
      writeFileSync(tmpPath, newTexts[k], { encoding: "utf8", flag: "w" });
      tmpFiles.add(tmpPath);
      const weatherPath = path.join(weatherDir, `entry-ticket-${String(idx).padStart(3, "0")}.md`);
      const weatherTmp = `${weatherPath}.tmp-${tmpSuffix}`;
      writeFileSync(weatherTmp, weatherMarkdown({ ticketNumber: idx, ticketId: newTickets[k].ticketId, digest: fullChain[existingChain.length + k].contentSha256 }), { encoding: "utf8", flag: "w" });
      tmpFiles.add(weatherTmp);
      written.push({ idx, filePath, tmpPath, weatherPath, weatherTmp });
    }
    for (const w of written) {
      renameSync(w.tmpPath, w.filePath);
      tmpFiles.delete(w.tmpPath);
      renameSync(w.weatherTmp, w.weatherPath);
      tmpFiles.delete(w.weatherTmp);
    }
    // Read back what is actually on disk before the chain promises it. A checkout
    // that converted line endings, or a filesystem that rewrote anything, fails
    // here — leaving ticket and weather files staged and the chain untouched, so
    // the next --resume adopts them verbatim.
    for (const w of written) {
      const onDisk = readFileSync(w.filePath, "utf8");
      const i = w.idx - 1;
      if ((await contentSha256(onDisk)) !== fullChain[i].contentSha256) {
        throw new Error(`stamp ${w.idx} on disk does not hash to its signed digest — something rewrote the file between write and read-back; chain left untouched, re-run with --resume if these bytes are right`);
      }
      if (JSON.stringify(JSON.parse(onDisk), null, 2) + "\n" !== onDisk) {
        throw new Error(`stamp ${w.idx} is not the canonical draft v0 text on disk; chain left untouched`);
      }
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
    weatherDir,
    totalLinks: fullChain.length,
    previousLinks: existingChain.length,
    committedReadings,
    mode: anchorMode ? "anchor" : "mint",
    anchorSources: anchorMode ? [...anchors] : [],
    digestRule: "ticketFileBytes",
    committedNew: count,
    adoptedOrphans: adoptedCount,
    mintedFresh: anchorMode ? 0 : count - adoptedCount,
    head: chainCheck.head,
    noChange: false,
    pubKey: pubB64,
    keyMode,
  };
}

// Accepts "1-10", "1,3,7", or "1,3-6,10" (positive 1-based positions only).
function parseAnchorSlots(spec) {
  const out = [];
  for (const part of String(spec).split(",").map((s) => s.trim()).filter(Boolean)) {
    const m = /^(\d+)(?:-(\d+))?$/.exec(part);
    if (!m) throw new Error(`invalid --anchor slot spec "${part}" (use 1-10 or 1,3,7)`);
    const lo = Number(m[1]);
    const hi = m[2] !== undefined ? Number(m[2]) : lo;
    if (hi < lo) throw new Error(`--anchor range ${part} runs backwards`);
    for (let n = lo; n <= hi; n++) out.push(n);
  }
  if (!out.length) throw new Error("--anchor needs at least one slot number (e.g. 1-10)");
  return out;
}

function parseArgs(argv) {
  const val = (name) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const opts = { issuedBy: DEFAULT_ISSUED_BY };
  opts.outDir = val("--out");
  opts.keyPath = val("--key");
  opts.trustedKeysPath = val("--trusted-keys");
  if (val("--count") !== undefined) opts.count = Number(val("--count"));
  if (val("--issued-by") !== undefined) opts.issuedBy = val("--issued-by");
  if (val("--from") !== undefined) opts.from = val("--from");
  if (val("--anchor") !== undefined) opts.anchors = parseAnchorSlots(val("--anchor"));
  if (val("--anchor-ref-prefix") !== undefined) opts.anchorRefPrefix = val("--anchor-ref-prefix");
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
    if (r.mode === "anchor") {
      console.log(
        `${r.keyMode}: committed ${r.committedNew} anchor stamp(s) re-recording slot(s) ${r.anchorSources.join(", ")} ` +
          `into chain positions ${r.previousLinks + 1}..${r.totalLinks} at ${r.chainPath} (previous ${r.previousLinks} links untouched).`,
      );
      console.log("each anchor hashes its exact file bytes and carries its own weather (its own digest picks);");
      console.log("the original papers' entries stay their first recordings, and their plain file hashes now also match the chain.");
    } else {
      console.log(
        `${r.keyMode}: committed ${r.committedNew} new stamp(s) (${r.adoptedOrphans} adopted from staged orphans, ${r.mintedFresh} fresh) ` +
          `to ${r.chainPath}. Chain length ${r.totalLinks} (previous ${r.previousLinks} links untouched).`,
      );
      console.log(`digest rule for these stamps: ${r.digestRule} — sha256 of each ticket file equals its chain link.`);
      console.log(`Bird weather written beside them in ${r.weatherDir} (not hashed, not signed, not on the chain).`);
      const legacy = (r.committedReadings || []).filter((x) => x === "canonicalProjection").length;
      if (legacy) {
        console.log(`earlier links left as they are: ${legacy} of ${r.previousLinks} still hash the canonical projection, not their file bytes.`);
      }
    }
    console.log(`public key (pubKey): ${r.pubKey}`);
    console.log(`chain head: ${r.head}`);
  } catch (error) {
    console.error(`mint refused / failed safely: ${error.message}`);
    process.exit(1);
  }
}
