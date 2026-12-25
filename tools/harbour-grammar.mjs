// Spike-local fifth copy of the acta-chain-link/1 grammar, with "entry-ticket"
// added to the closed KINDS set — Sloth's word of 2026-12-25: the kind value
// corresponds to the file a visitor receives on entry, one word for both. The
// committed change is one line in each of the four canonical copies (three Acta
// repos' src/scripts/link-chain.js:11 plus the push-guard hook's
// link-chain-verify.mjs:7) — see harbour-ticket.md §6.
// Pure WebCrypto, no dependencies, no node:* imports: browser and Node 24+.
// verifyCodeTransfer is deliberately not carried here — the Harbour rule is that
// the chain hashes the ticket, never the visitor's document (§2).

export const LINK_SCHEMA = "acta-chain-link/1";
export const GENESIS_PREV = "0".repeat(64);
export const ENTRY_TICKET_KIND = "entry-ticket";

const HEX64 = /^[0-9a-f]{64}$/;
const KINDS = new Set(["code-transfer", "log-entry", ENTRY_TICKET_KIND]);

function toBytes(data) {
  if (typeof data === "string") return new TextEncoder().encode(data);
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (ArrayBuffer.isView(data)) return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  throw new Error("Expected string or bytes");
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
  const bin = atob(b64.replace(/-----[^-]+-----/g, "").replace(/\s+/g, ""));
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
  const digest = await crypto.subtle.digest("SHA-256", toBytes(data));
  return toHex(digest);
}

export function canonicalCore(link) {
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

function trustedSet(trustedPublicKeys) {
  const list = Array.isArray(trustedPublicKeys)
    ? trustedPublicKeys.map((k) => [null, k])
    : Object.entries(trustedPublicKeys || {});
  const map = new Map();
  for (const [label, key] of list) {
    const norm = normalizePublicKey(key);
    if (norm) map.set(norm, label || `sha256:${norm.slice(0, 16)}`);
  }
  return map;
}

// keyPair is a WebCrypto keypair passed in by a caller that already holds it.
export async function signLink({ kind, content, from, ref, prevSha256 = GENESIS_PREV }, keyPair) {
  if (!keyPair || !keyPair.privateKey || !keyPair.publicKey) throw new Error("keyPair with publicKey and privateKey required");
  if (!KINDS.has(kind)) throw new Error(`kind must be one of: ${[...KINDS].join(", ")}`);
  if (typeof from !== "string" || !from) throw new Error("from must be a non-empty string");
  if (typeof ref !== "string" || !ref) throw new Error("ref must be a non-empty string");
  if (!HEX64.test(prevSha256)) throw new Error("prevSha256 must be 64 lowercase hex characters");

  const spki = new Uint8Array(await crypto.subtle.exportKey("spki", keyPair.publicKey));
  const pubKey = bytesToB64(spki);
  const base = {
    schema: LINK_SCHEMA,
    kind,
    contentSha256: await contentSha256(content),
    prevSha256,
    from,
    ref,
    pubKey,
  };
  const signature = bytesToB64(new Uint8Array(await crypto.subtle.sign({ name: "Ed25519" }, keyPair.privateKey, toBytes(canonicalCore(base)))));
  const link = { ...base, signature };
  return { ...link, linkDigest: await linkDigest(link) };
}

export async function verifyLink(link, trustedPublicKeys) {
  try {
    if (!link || typeof link !== "object") return { ok: false, why: "link is not an object" };
    if (link.schema !== LINK_SCHEMA) return { ok: false, why: "unknown schema" };
    if (!KINDS.has(link.kind)) return { ok: false, why: "invalid kind" };
    if (!HEX64.test(link.contentSha256 || "") || !HEX64.test(link.prevSha256 || "")) return { ok: false, why: "malformed hex digests" };
    if (typeof link.from !== "string" || !link.from || typeof link.ref !== "string" || !link.ref) return { ok: false, why: "missing from/ref" };
    const normKey = normalizePublicKey(link.pubKey || "");
    if (!normKey) return { ok: false, why: "pubKey is not an Ed25519 SPKI key" };

    const trusted = trustedSet(trustedPublicKeys);
    if (!trusted.has(normKey)) return { ok: false, why: "signer public key is not in the trusted public keys list" };

    const core = canonicalCore({ ...link, pubKey: normKey });
    const key = await crypto.subtle.importKey("spki", b64ToBytes(normKey), { name: "Ed25519" }, false, ["verify"]);
    const sigOk = await crypto.subtle.verify({ name: "Ed25519" }, key, b64ToBytes(link.signature || ""), toBytes(core));
    if (!sigOk) return { ok: false, why: "signature does not verify for this content" };
    return { ok: true, digest: await linkDigest({ ...link, pubKey: normKey }), signer: trusted.get(normKey) };
  } catch (error) {
    return { ok: false, why: `verification error: ${error.message}` };
  }
}

export async function verifyChain(links, trustedPublicKeys, { expectedPrev = GENESIS_PREV } = {}) {
  if (!Array.isArray(links)) return { ok: false, why: "chain must be an array", count: 0, head: expectedPrev };
  let prev = expectedPrev;
  let head = prev;
  const signers = [];
  for (let i = 0; i < links.length; i++) {
    const link = links[i];
    if (link.prevSha256 !== prev) {
      return { ok: false, why: `link ${i} prevSha256 does not match the previous link's digest (chain broken at index ${i})`, count: i, head, signers };
    }
    const v = await verifyLink(link, trustedPublicKeys);
    if (!v.ok) return { ok: false, why: `link ${i} failed verification: ${v.why}`, count: i, head, signers };
    prev = v.digest;
    head = v.digest;
    signers.push(v.signer);
  }
  return { ok: true, count: links.length, head, signers };
}
