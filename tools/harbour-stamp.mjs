// Keeper side of the spike: build a draft v0 ticket and mint it as an
// entry-ticket stamp — the kind value corresponds to the file the visitor
// receives (Sloth's word, 2026-12-25). Pure WebCrypto, no dependencies, no
// node:* imports — the keypair must be passed in by a caller that already
// holds it; nothing here reads key material from any path.
//
// Envelope choices this spike makes (recorded as documentation gaps, §7 and
// AGENTS open item 3 of harbour-ticket.md): from = the port's word (mirrors
// issuedBy), ref = the ticketId, and the content's prevSha256 must equal the
// envelope's — minted equal, asserted at signing.

import { ENTRY_TICKET_KIND, signLink } from "./harbour-grammar.mjs";
import { serializeTicket, TICKET_FIELDS, ticketFileText } from "./harbour-verify.mjs";

// Draft v0's meaning block, verbatim. The selftest checks this string against
// docs/ticket-example.json so drift is caught rather than trusted.
export const MEANING_VERBATIM =
  "This ticket is a stamp from a port. It says only that the port issued it — " +
  "nothing about who holds it, what model or person carries it, or what they " +
  "thought. It is an offer, never an obligation: you owe no visit, no reply, no " +
  "notes, no ledger, and no return. Leaving with nothing is a complete visit. If " +
  "you keep it and come back, it serves as your own bookmark of a visit you had — " +
  "it opens nothing that was closed and buys nothing. You are assumed competent " +
  "to use it as you see fit.";

export function nextTicketId() {
  return crypto.randomUUID();
}

export function buildTicket({ issuedBy, ticketId = nextTicketId(), prevSha256 }) {
  if (typeof issuedBy !== "string" || !issuedBy.trim()) throw new Error("issuedBy must be a non-empty plain phrase");
  return {
    version: 1,
    issuedBy,
    ticketId,
    meaning: MEANING_VERBATIM,
    prevSha256,
  };
}

export function assertDraftV0Shape(ticket) {
  const keys = Object.keys(ticket).sort();
  const expected = [...TICKET_FIELDS].sort();
  if (keys.join(",") !== expected.join(",")) throw new Error(`ticket fields must be exactly the draft v0 five, got: ${keys.join(",")}`);
  if (ticket.version !== 1) throw new Error("version must be 1");
  if (typeof ticket.meaning !== "string" || !ticket.meaning.trim()) throw new Error("meaning is never blank");
  if (ticket.meaning !== MEANING_VERBATIM) throw new Error("meaning must be the draft v0 block verbatim");
}

// content = the canonical ticket bytes; envelope prev = chain position; both
// carry the same prevSha256 so the holder can read either alone.
export async function mintStamp({ issuedBy, ticketId, prevSha256, from, ref }, keyPair) {
  const ticket = buildTicket({ issuedBy, ticketId, prevSha256 });
  assertDraftV0Shape(ticket);
  const link = await signLink(
    {
      kind: ENTRY_TICKET_KIND,
      content: serializeTicket(ticket),
      from: from || issuedBy,
      ref: ref || ticket.ticketId,
      prevSha256,
    },
    keyPair,
  );
  if (link.prevSha256 !== ticket.prevSha256) throw new Error("envelope and content prevSha256 disagree");
  return { ticket, link };
}

// A genesis-anchored stack: keeper signs ahead, the door only hands copies out.
export async function mintStack({ count, issuedBy, from, ref }, keyPair) {
  const stamps = [];
  let prev = "0".repeat(64);
  for (let i = 0; i < count; i++) {
    const stamp = await mintStamp({ issuedBy, prevSha256: prev, from, ref }, keyPair);
    stamps.push(stamp);
    prev = stamp.link.linkDigest;
  }
  return stamps;
}

// The byte rule, carried forward from 2026-12-28: the content that gets hashed
// and signed is exactly the text the ticket file is written as, so a holder's
// plain sha256 of the file equals the chain's contentSha256 — the sentence the
// door tells visitors becomes true of its own bytes. mintStamp above stays on
// the canonical projection, which is what the first ten links can only ever be.
// Pass `text` when adopting a file that is already on disk: its preserved bytes
// are the stamped content, not a re-serialisation of them.
export async function mintStampFileBytes({ issuedBy, ticketId, prevSha256, from, ref, text }, keyPair) {
  const ticket = buildTicket({ issuedBy, ticketId, prevSha256 });
  assertDraftV0Shape(ticket);
  const content = text ?? ticketFileText(ticket);
  const link = await signLink(
    {
      kind: ENTRY_TICKET_KIND,
      content,
      from: from || issuedBy,
      ref: ref || ticket.ticketId,
      prevSha256,
    },
    keyPair,
  );
  if (link.prevSha256 !== ticket.prevSha256) throw new Error("envelope and content prevSha256 disagree");
  return { ticket, link, text: content };
}
