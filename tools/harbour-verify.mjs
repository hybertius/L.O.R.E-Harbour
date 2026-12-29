// Holder-side verifier for harbour stamps. Signing-free by construction: no key
// generation, no sign usage, nothing that could take a private key — the precedent
// set by the keeper's verifier-only local guard. Pure WebCrypto,
// no dependencies, no node:* imports.
//
// Two halves beyond the shared grammar, both from harbour-ticket.md §6:
// - verifyStampChain enforces kind on the reader side, because verifyLink tests
//   trusted and not kind.
// - recognizeTicket answers "is this ticket's digest in the sequence" as a scan
//   of the pocketed file — recognition, not search (§2).

export const ENTRY_TICKET_KIND = "entry-ticket";

// Draft v0's content fields, in the fixed order that defines the ticket's bytes.
// The chain hashes these bytes; presentation formatting (pretty-printing) is free.
export const TICKET_FIELDS = ["version", "issuedBy", "ticketId", "meaning", "prevSha256"];

export function serializeTicket(ticket) {
  const out = {};
  for (const field of TICKET_FIELDS) out[field] = ticket[field];
  return JSON.stringify(out);
}

// The text a ticket file is written as. From the first stamp minted after
// 2026-12-28 this is what the chain hashes, so "one file, one digest" holds on
// its own terms. The ten stamps before it hash serializeTicket() instead and
// always will — a committed link is never rewritten (carry, Sloth's word).
export function ticketFileText(ticket) {
  return JSON.stringify(ticket, null, 2) + "\n";
}

// Both readings of one ticket, by name. A holder asks this rather than guessing
// which rule a given stamp was minted under; pass the raw file text to keep the
// reading honest about the bytes actually on disk (CRLF included).
export async function ticketDigestReadings(ticketOrText) {
  const text = typeof ticketOrText === "string" ? ticketOrText : ticketFileText(ticketOrText);
  let parsed = typeof ticketOrText === "string" ? null : ticketOrText;
  if (!parsed && typeof ticketOrText === "string") {
    try { parsed = JSON.parse(ticketOrText); } catch { /* not JSON: file bytes only */ }
  }
  const fileBytes = await contentSha256(text);
  const projection = parsed ? await contentSha256(serializeTicket(parsed)) : null;
  return { fileBytes, projection };
}

// Which reading each link in a stack was minted under, as counts and per index.
export async function describeTicketDigests(chain, ticketTexts, trustedPublicKeys) {
  const per = [];
  for (let i = 0; i < chain.length; i++) {
    const { fileBytes, projection } = await ticketDigestReadings(ticketTexts[i]);
    const byBytes = fileBytes === chain[i].contentSha256;
    const byProjection = projection !== null && projection === chain[i].contentSha256;
    per.push({ index: i + 1, fileBytes: byBytes, projection: byProjection, reading: byBytes ? (byProjection ? "both" : "ticketFileBytes") : byProjection ? "canonicalProjection" : "neither" });
  }
  return {
    links: chain.length,
    fileBytesMatch: per.filter((p) => p.fileBytes).length,
    projectionMatch: per.filter((p) => p.projection).length,
    neither: per.filter((p) => p.reading === "neither").length,
    per,
  };
}

function toBytes(data) {
  return typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
}
function toHex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function bytesToB64(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
function b64ToBytes(b64) {
  const bin = atob(String(b64).replace(/-----[^-]+-----/g, "").replace(/\s+/g, ""));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function normalizePublicKey(pemOrB64) {
  if (typeof pemOrB64 !== "string" || !pemOrB64.trim()) return null;
  try {
    const der = b64ToBytes(pemOrB64);
    if (der.length !== 44) return null;
    const header = [0x30, 0x2a, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x03, 0x21, 0x00];
    for (let i = 0; i < header.length; i++) if (der[i] !== header[i]) return null;
    return bytesToB64(der);
  } catch {
    return null;
  }
}

export async function contentSha256(data) {
  return toHex(await crypto.subtle.digest("SHA-256", toBytes(data)));
}

const HEX64 = /^[0-9a-f]{64}$/;
const SCHEMA = "acta-chain-link/1";
export const GENESIS_PREV = "0".repeat(64);

function canonicalCore(link) {
  return JSON.stringify({
    schema: link.schema,
    kind: link.kind,
    contentSha256: link.contentSha256,
    prevSha256: link.prevSha256,
    from: link.from,
    ref: link.ref,
    pubKey: link.pubKey,
  });
}

export async function linkDigest(link) {
  return contentSha256(JSON.stringify({
    schema: link.schema,
    kind: link.kind,
    contentSha256: link.contentSha256,
    prevSha256: link.prevSha256,
    from: link.from,
    ref: link.ref,
    pubKey: link.pubKey,
    signature: link.signature,
  }));
}

function trustedMap(trustedPublicKeys) {
  const list = Array.isArray(trustedPublicKeys) ? trustedPublicKeys.map((k) => [null, k]) : Object.entries(trustedPublicKeys || {});
  const map = new Map();
  for (const [label, key] of list) {
    const norm = normalizePublicKey(key);
    if (norm) map.set(norm, label || "trusted");
  }
  return map;
}

export async function verifyLink(link, trustedPublicKeys) {
  try {
    if (!link || typeof link !== "object" || Array.isArray(link)) return { ok: false, why: "link is not an object" };
    if (link.schema !== SCHEMA) return { ok: false, why: "unknown schema" };
    if (link.kind !== ENTRY_TICKET_KIND) return { ok: false, why: "not an entry-ticket stamp" };
    if (!HEX64.test(link.contentSha256 || "") || !HEX64.test(link.prevSha256 || "")) return { ok: false, why: "malformed hex digests" };
    if (typeof link.from !== "string" || !link.from || typeof link.ref !== "string" || !link.ref) return { ok: false, why: "missing from/ref" };
    const normKey = normalizePublicKey(link.pubKey || "");
    if (!normKey) return { ok: false, why: "pubKey is not an Ed25519 SPKI key" };
    const trusted = trustedMap(trustedPublicKeys);
    if (!trusted.has(normKey)) return { ok: false, why: "signer public key is not in the trusted public keys list" };
    const key = await crypto.subtle.importKey("spki", b64ToBytes(normKey), { name: "Ed25519" }, false, ["verify"]);
    const ok = await crypto.subtle.verify({ name: "Ed25519" }, key, b64ToBytes(link.signature || ""), toBytes(canonicalCore({ ...link, pubKey: normKey })));
    if (!ok) return { ok: false, why: "signature does not verify for this content" };
    return { ok: true, digest: await linkDigest({ ...link, pubKey: normKey }), signer: trusted.get(normKey) };
  } catch (error) {
    return { ok: false, why: `verification error: ${error.message}` };
  }
}

// A stamp chain holds stamps and nothing else: every link must be
// entry-ticket (the reader-side half of §6).
export async function verifyStampChain(links, trustedPublicKeys) {
  if (!Array.isArray(links)) return { ok: false, why: "chain is not an array" };
  let prev = GENESIS_PREV;
  for (let i = 0; i < links.length; i++) {
    if (links[i].kind !== ENTRY_TICKET_KIND) return { ok: false, why: `link ${i} is kind "${links[i].kind}", not an entry-ticket stamp` };
    if (links[i].prevSha256 !== prev) return { ok: false, why: `chain broken at index ${i} (prevSha256 mismatch)` };
    const v = await verifyLink(links[i], trustedPublicKeys);
    if (!v.ok) return { ok: false, why: `link ${i}: ${v.why}` };
    prev = v.digest;
  }
  return { ok: true, head: prev, count: links.length };
}

// Recognition, not search: recompute the ticket's bytes, scan the chain for
// links whose contentSha256 equals them, verify the chain. No query API, no
// index — a holder with several stamps reads their own paper.
//
// A paper can be on the chain more than once. The negative-mirror reading of
// the byte rule (2026-12-29): a legacy stamp's exact file bytes re-signed at
// the head, so the paper is sha256-verifiable at home while its entry stands
// where it always stood. The entry is the EARLIEST recording; every recording
// is listed in `matches` with its own reading and the link's `ref`, so a
// reader never has to guess what a later position claims. Which recording is
// your visit stays the holder's reading — a door handing a copy out already
// knows its own link, and no tool chooses what a paper means.
// With one recording (every paper to date) this answers exactly as before.
export async function recognizeTicket(ticket, chain, trustedPublicKeys) {
  const chainCheck = await verifyStampChain(chain, trustedPublicKeys);
  if (!chainCheck.ok) return { ok: false, why: `chain: ${chainCheck.why}` };
  const { fileBytes, projection } = await ticketDigestReadings(ticket);
  const matches = [];
  for (let index = 0; index < chain.length; index++) {
    const link = chain[index];
    const byBytes = link.contentSha256 === fileBytes;
    const byProjection = projection !== null && link.contentSha256 === projection;
    if (byBytes && byProjection) matches.push({ index, position: index + 1, reading: "both", digest: fileBytes, ref: link.ref });
    else if (byBytes) matches.push({ index, position: index + 1, reading: "ticketFileBytes", digest: fileBytes, ref: link.ref });
    else if (byProjection) matches.push({ index, position: index + 1, reading: "canonicalProjection", digest: projection, ref: link.ref });
  }
  if (!matches.length) return { ok: false, why: "ticket digest not in the sequence (neither its own file bytes nor the canonical projection match)", digest: fileBytes, reading: "ticketFileBytes", matches };
  const entry = matches[0];
  const link = chain[entry.index];
  let fields = ticket;
  if (typeof ticket === "string") { try { fields = JSON.parse(ticket); } catch { fields = null; } }
  return {
    ok: true,
    ...entry,
    entryDigest: await linkDigest(link),
    ofCount: chain.length,
    matches,
    prevFieldsAgree: fields ? fields.prevSha256 === link.prevSha256 : null,
  };
}
