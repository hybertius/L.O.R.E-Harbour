// Tests the byte rule (carry, 2026-12-28) and Bird's weather, on ephemeral keys
// in a temp folder. Nothing here touches a real chain, a real key, or this repo.
//
// Run: node tools/test-byte-rule-weather.mjs
//
// The point of T3 and T5 is that they are not decoration: T3 proves the file-bytes
// digest is a different quantity from the canonical projection (so T2 could not
// have passed under the old rule), and T5 proves the weather really is beside the
// stamp rather than part of it.

import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { mintStack } from "./harbour-stamp.mjs";
import { runMint } from "./mint-real-stack.mjs";
import { contentSha256, describeTicketDigests, serializeTicket, ticketFileText, verifyStampChain } from "./harbour-verify.mjs";
import { FORECASTS, slotFromDigest } from "./bird-weather.mjs";

const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: Boolean(ok), detail: ok ? "" : String(detail).slice(0, 260) });

const tmp = mkdtempSync(path.join(os.tmpdir(), "harbour-bytes-"));
const ticketPath = (dir, n) => path.join(dir, "tickets", `entry-ticket-${String(n).padStart(3, "0")}.json`);
const weatherPath = (dir, n) => path.join(dir, "weather", `entry-ticket-${String(n).padStart(3, "0")}.md`);
const readChain = (dir) => JSON.parse(readFileSync(path.join(dir, "harbour.chain.json"), "utf8"));

try {
  const kp = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
  const pubB64 = Buffer.from(new Uint8Array(await crypto.subtle.exportKey("spki", kp.publicKey))).toString("base64");

  // --- A. a fresh stack mints under the byte rule
  const out = path.join(tmp, "fresh");
  const r1 = await runMint({ outDir: out, count: 3, issuedBy: "Test Port", providedKeyPair: kp, trustedKeys: [pubB64] });
  const chain1 = readChain(out);
  check("A1 fresh mint verifies as a stamp chain", (await verifyStampChain(chain1, [pubB64])).ok === true);
  check("A2 digest rule reported", r1.digestRule === "ticketFileBytes" && r1.committedNew === 3);

  const fileBytes = [];
  const projection = [];
  for (let n = 1; n <= 3; n++) {
    const raw = readFileSync(ticketPath(out, n));
    fileBytes.push(await contentSha256(raw) === chain1[n - 1].contentSha256);
    projection.push(await contentSha256(serializeTicket(JSON.parse(raw.toString("utf8")))) === chain1[n - 1].contentSha256);
  }
  check("A3 sha256 of each ticket FILE equals its chain digest (3/3)", fileBytes.every(Boolean), fileBytes.join(","));
  check("A4 non-vacuous: the canonical projection is a different quantity (0/3 match)", projection.every((x) => !x), projection.join(","));

  // --- B. Bird's weather sits beside each stamp
  let weatherOk = true;
  for (let n = 1; n <= 3; n++) {
    const md = readFileSync(weatherPath(out, n), "utf8");
    const slot = slotFromDigest(chain1[n - 1].contentSha256);
    if (!md.includes(FORECASTS[slot])) weatherOk = false;
    if (!md.includes(`slot ${slot} of ${FORECASTS.length}`)) weatherOk = false;
  }
  check("B1 each stamp has weather beside it, the line its own digest picks", weatherOk);
  check("B2 weather carries no chain claim", readFileSync(weatherPath(out, 1), "utf8").includes("not a stamp"));
  const chainText = JSON.stringify(chain1);
  check("B3 no weather word or forecast line reached the chain", !/weather|forecast|Bird/i.test(chainText), chainText.slice(0, 120));

  // --- C. remove the weather: the stamps still stand
  rmSync(path.join(out, "weather"), { recursive: true, force: true });
  check("C1 chain verifies with weather/ gone", (await verifyStampChain(readChain(out), [pubB64])).ok === true);

  // --- D. carry: append onto a chain whose first links used the projection
  const legacy = path.join(tmp, "legacy");
  mkdirSync(path.join(legacy, "tickets"), { recursive: true });
  const old = await mintStack({ count: 2, issuedBy: "Test Port" }, kp);
  writeFileSync(path.join(legacy, "harbour.chain.json"), JSON.stringify(old.map((s) => s.link), null, 2) + "\n");
  old.forEach((s, i) => writeFileSync(ticketPath(legacy, i + 1), ticketFileText(s.ticket)));
  check("D1 legacy fixture really is projection-hashed", (await verifyStampChain(readChain(legacy), [pubB64])).ok === true);
  const r2 = await runMint({ outDir: legacy, count: 2, issuedBy: "Test Port", providedKeyPair: kp, trustedKeys: [pubB64], append: true });
  check("D2 append onto legacy chain accepted, 2 new links", r2.committedNew === 2 && r2.previousLinks === 2 && r2.totalLinks === 4);
  check("D3 legacy slots recorded by reading, not assumed", r2.committedReadings.join(",") === "canonicalProjection,canonicalProjection", r2.committedReadings.join(","));
  const chain2 = readChain(legacy);
  const texts = [1, 2, 3, 4].map((n) => readFileSync(ticketPath(legacy, n), "utf8"));
  const desc = await describeTicketDigests(chain2, texts);
  check("D4 two projection + two file-bytes, none unmatched", desc.projectionMatch === 2 && desc.fileBytesMatch === 2 && desc.neither === 0, JSON.stringify(desc.per.map((p) => p.reading)));
  check("D5 the two new stamps each got weather", readdirSync(path.join(legacy, "weather")).sort().join(",") === "entry-ticket-003.md,entry-ticket-004.md");

  // --- E. a rewritten byte breaks the promise, and the mint refuses
  const before = readFileSync(path.join(legacy, "harbour.chain.json"), "utf8");
  const crlf = texts[2].replace(/\n/g, "\r\n");
  writeFileSync(ticketPath(legacy, 3), crlf, { encoding: "utf8", flag: "w" });
  let refused = "";
  try {
    await runMint({ outDir: legacy, count: 1, issuedBy: "Test Port", providedKeyPair: kp, trustedKeys: [pubB64], append: true });
  } catch (error) {
    refused = error.message;
  }
  check("E1 a CRLF-converted stamp is refused by name", /matches neither its own bytes nor the canonical projection/.test(refused), refused);
  check("E2 the chain was left byte-identical", readFileSync(path.join(legacy, "harbour.chain.json"), "utf8") === before);
  writeFileSync(ticketPath(legacy, 3), texts[2], { encoding: "utf8", flag: "w" });
  check("E3 restored, the same append goes through", (await runMint({ outDir: legacy, count: 1, issuedBy: "Test Port", providedKeyPair: kp, trustedKeys: [pubB64], append: true })).committedNew === 1);
  check("E4 nothing else about the fixture changed", (await verifyStampChain(readChain(legacy), [pubB64])).ok === true);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

const failed = results.filter((r) => !r.ok);
for (const r of results) console.log(`${r.ok ? "pass" : "FAIL"}  ${r.name}${r.detail ? ` — ${r.detail}` : ""}`);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
