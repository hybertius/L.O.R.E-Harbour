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

import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";

const PROTOCOL_VERSION = "2026-07-28";
const SERVER_INFO = { name: "lore-harbour-door", version: "0.0.1-spike" };

const chain = JSON.parse(readFileSync(new URL("../scratch/harbour.chain.json", import.meta.url), "utf8"));
const tickets = chain.map((_, i) =>
  JSON.parse(readFileSync(new URL(`../scratch/tickets/entry-ticket-${String(i + 1).padStart(3, "0")}.json`, import.meta.url), "utf8")),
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
        content: [{ type: "text", text: "This door's stack is empty today. Leaving with nothing is a complete visit." }],
        isError: true,
      }));
    }
    const ticket = tickets[handed];
    const link = chain[handed];
    handed += 1; // in-memory only — restarts re-hand copies, on purpose
    return result(id, withMeta({
      resultType: "complete",
      content: [
        {
          type: "text",
          text:
            `Here is a copy of a harbour entry-ticket. It says only that the port signed it before ` +
            `you arrived, at position ${handed} in its sequence. Nothing about you was taken or kept. ` +
            `To check it alone, later: match the ticket's bytes against the port's chain file on your ` +
            `own machine — one file, one digest, no server.`,
        },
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
      structuredContent: { entryTicket: ticket, link },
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
