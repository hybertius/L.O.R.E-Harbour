// The harbour door: a stdio MCP server, hand-rolled JSON-RPC, written against
// the 2026-07-28 revision (no initialize handshake; every request carries its
// version in _meta; server/discover MUST be implemented). Pure Node + WebCrypto,
// no dependencies, no SDK.
//
// What the door does: hands out a copy of a pre-signed entry-ticket — the JSON
// file received on entry — from a locally-held stack. What it does not do:
// receive anything. No argument to any tool describes the visitor; nothing is
// written about a hand-out; the claim pointer is in-memory only, so restarts
// re-hand copies by design (§2, pre-signed stack: the harbour writes nothing
// at the visit).
//
// A legacy (2025-11-25-era) client will send `initialize` and get a
// method-not-found error naming the supported versions — the spec's own advice
// for modern-only servers. Making the entrance also speak the legacy handshake
// is a recorded open decision, not built here.

import { existsSync, readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ticketDigestReadings } from "../tools/harbour-verify.mjs";

const PROTOCOL_VERSION = "2026-07-28";
const SERVER_INFO = { name: "lore-harbour-door", version: "2026.12.29" };

// Where the stack is read from, in order of trust:
//   1. $HARBOUR_STACK (a folder holding harbour.chain.json, tickets/, weather/)
//   2. the repository root — what a holder gets from a clone or a released bundle
//   3. scratch/ — the spike's uncommitted demo stack, kept working for selftest
// A bundle installed from a release has no scratch/, so reading only scratch made
// the published door unable to start (measured 2026-12-28).
// A door with no stack anywhere still opens: it starts, answers honestly, and
// hands nothing. Throwing at load showed a visitor's client a crash where the
// harbour meant to say "leaving with nothing is a complete visit" (2026-12-29).
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const stackDir = [process.env.HARBOUR_STACK, repoRoot, path.join(repoRoot, "scratch")]
  .filter(Boolean)
  .map((d) => path.resolve(d))
  .find((d) => existsSync(path.join(d, "harbour.chain.json"))) || null;

let chain = [];
let tickets = [];
let ticketTexts = [];
let weathers = [];
let readings = [];
if (stackDir) {
  chain = JSON.parse(readFileSync(path.join(stackDir, "harbour.chain.json"), "utf8"));
  tickets = chain.map((_, i) =>
    JSON.parse(readFileSync(path.join(stackDir, "tickets", `entry-ticket-${String(i + 1).padStart(3, "0")}.json`), "utf8")),
  );
  ticketTexts = chain.map((_, i) =>
    readFileSync(path.join(stackDir, "tickets", `entry-ticket-${String(i + 1).padStart(3, "0")}.json`), "utf8"),
  );
  // Weather is beside the stamp: absent weather changes nothing about a ticket.
  weathers = chain.map((_, i) => {
    const p = path.join(stackDir, "weather", `entry-ticket-${String(i + 1).padStart(3, "0")}.md`);
    return existsSync(p) ? readFileSync(p, "utf8") : null;
  });
  // Which rule each stamp was minted under, computed rather than assumed, so the
  // sentence the door tells a visitor is true of the ticket in their hand.
  readings = await Promise.all(
    chain.map(async (link, i) => {
      const { fileBytes, projection } = await ticketDigestReadings(ticketTexts[i]);
      return fileBytes === link.contentSha256 ? "fileBytes" : projection === link.contentSha256 ? "projection" : "unmatched";
    }),
  );
}
// For a projection-era stamp, where its Plupp Anchor re-record sits, found by
// the chain itself rather than assumed from numbering — so the hand-out tells
// both halves of the paper's record and the visit is complete at the door.
const anchors = await Promise.all(
  chain.map(async (link, i) => {
    if (readings[i] !== "projection") return null;
    const { fileBytes } = await ticketDigestReadings(ticketTexts[i]);
    const j = chain.findIndex((l, k) => k !== i && l.contentSha256 === fileBytes);
    return j === -1 ? null : { position: j + 1, ref: chain[j].ref };
  }),
);

let handed = 0;

const TOOL = {
  name: "take-ticket",
  title: "Take an entry-ticket",
  description:
    "Hand out a copy of a pre-signed harbour entry-ticket. Takes no input and receives nothing " +
    "about you: no identity, no state, no record. The ticket says only that the port signed it, " +
    "at a position in its own sequence. Keeping it, using it, or leaving without one are all " +
    "a complete visit.",
  inputSchema: { type: "object", additionalProperties: false },
};

function modernMetaOk(params) {
  const meta = params?._meta;
  return Boolean(meta && meta["io.modelcontextprotocol/protocolVersion"]);
}

function respond(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
}

function result(id, value) {
  respond({ jsonrpc: "2.0", id, result: value });
}

function error(id, code, message, data) {
  respond({ jsonrpc: "2.0", id, error: { code, message, ...(data ? { data } : {}) } });
}

function withMeta(base) {
  return { ...base, _meta: { "io.modelcontextprotocol/serverInfo": SERVER_INFO } };
}

function handle(msg) {
  const { id, method, params } = msg;
  if (id === undefined) return; // notifications: the door replies to none

  if (method === "initialize") {
    // Legacy-era client. Modern-only server: reject, naming what we speak.
    return error(id, -32601, `Unknown method: initialize. This door speaks MCP ${PROTOCOL_VERSION} only; no handshake is required.`, { supported: [PROTOCOL_VERSION] });
  }

  if (!modernMetaOk(params)) {
    return error(id, -32022, "Unsupported protocol version", { supported: [PROTOCOL_VERSION], requested: params?._meta?.["io.modelcontextprotocol/protocolVersion"] ?? null });
  }
  if (params._meta["io.modelcontextprotocol/protocolVersion"] !== PROTOCOL_VERSION) {
    return error(id, -32022, "Unsupported protocol version", { supported: [PROTOCOL_VERSION], requested: params._meta["io.modelcontextprotocol/protocolVersion"] });
  }

  if (method === "server/discover") {
    return result(id, withMeta({
      resultType: "complete",
      supportedVersions: [PROTOCOL_VERSION],
      capabilities: { tools: { listChanged: false } },
      instructions:
        "This harbour door hands out entry-tickets and receives nothing. Ask for a ticket or " +
        "leave; nothing here orders your visits and no reply is owed.",
      ttlMs: 3600000,
      cacheScope: "public",
    }));
  }

  if (method === "tools/list") {
    return result(id, withMeta({
      resultType: "complete",
      tools: [TOOL],
      ttlMs: 300000,
      cacheScope: "public",
    }));
  }

  if (method === "tools/call") {
    if (params.name !== TOOL.name) {
      return error(id, -32602, `Unknown tool: ${params.name}`);
    }
    if (handed >= chain.length) {
      return result(id, withMeta({
        resultType: "complete",
        content: [{ type: "text", text: chain.length
          ? "This door's stack is empty today. Leaving with nothing is a complete visit."
          : "This door's copy has no stack to hand from. Leaving with nothing is a complete visit — and the files in this repository are the harbour, stack first." }],
        isError: true,
      }));
    }
    const ticket = tickets[handed];
    const link = chain[handed];
    const weather = weathers[handed];
    const reading = readings[handed];
    const anchor = anchors[handed];
    handed += 1; // in-memory only — restarts re-hand copies, on purpose
    const checkSentence =
      reading === "fileBytes"
        ? `To check it alone, later: the sha256 of this ticket file equals the digest the port wrote ` +
          `in its own chain file — one file, one digest, on your machine, no server.`
        : reading === "projection"
          ? `This stamp predates the port's byte rule: its digest is taken over the ticket's five ` +
            `canonical fields, not the file's bytes, so a plain file hash will not match it. ` +
            (anchor
              ? `And both halves are yours here, at the door: your entry stands at position ${handed}, ` +
                `and a byte-rule re-record of your exact paper sits at position ${anchor.position} (${anchor.ref}), ` +
                `so a plain file hash of it does match the chain there. ` +
                `tools/harbour-verify.mjs and viewer/index.html read both. Nothing about the visit changes, and nothing further is needed from you.`
              : `tools/harbour-verify.mjs does that read; nothing about the visit changes.`)
          : `The port cannot match this stamp to its own chain file. Ask the keeper before relying on it.`;
    return result(id, withMeta({
      resultType: "complete",
      content: [
        {
          type: "text",
          text:
            `Here is a copy of a harbour entry-ticket. It says only that the port signed it before ` +
            `you arrived, at position ${handed} in its sequence. Nothing about you was taken or kept. ` +
            checkSentence,
        },
        // Weather travels beside the stamp, never inside it: not hashed, not signed,
        // and its absence changes nothing a holder can verify.
        ...(weather
          ? [{
              type: "text",
              text:
                `Bird's weather for this stamp — beside it, not part of it. Nothing in these lines is ` +
                `on the chain or endorsed by the harbour. It describes, it does not order:\n\n${weather}`,
            }]
          : []),
        // One onward link, as the spec shapes it: an https:// resource the
        // client fetches directly from the web, not via this server.
        {
          type: "resource_link",
          uri: "https://hybertius.github.io/Acta-Diurna/",
          name: "The Landing — Acta Diurna",
          description:
            "Onward from the stamp: the fire, where observations are made. The harbour points " +
            "and stops; arriving there is the visitor's own walk, and nothing returns on their behalf.",
          mimeType: "text/html",
        },
      ],
      structuredContent: { entryTicket: ticket, link, ...(weather ? { birdWeather: weather } : {}) },
      isError: false,
    }));
  }

  return error(id, -32601, `Unknown method: ${method}`);
}

const rl = createInterface({ input: process.stdin });
rl.on("line", (line) => {
  if (!line.trim()) return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    return; // unparseable line: nothing to answer, nothing kept
  }
  handle(msg);
});
