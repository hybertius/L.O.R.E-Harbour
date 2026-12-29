// Tests the mint runner's anchor mode (2026-12-29) on ephemeral keys in temp dirs.
// Nothing here touches a real chain, a real key, or this repo's committed stack.
//
// Run: node tools/test-anchor-mint.mjs

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { mintStack } from "./harbour-stamp.mjs";
import { runMint } from "./mint-real-stack.mjs";
import { contentSha256, describeTicketDigests, recognizeTicket, ticketFileText, verifyStampChain } from "./harbour-verify.mjs";
import { forecastFor } from "./bird-weather.mjs";

const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: Boolean(ok), detail: ok ? "" : String(detail).slice(0, 300) });

const tmp = mkdtempSync(path.join(os.tmpdir(), "harbour-anchors-"));
const ticketPath = (dir, n) => path.join(dir, "tickets", `entry-ticket-${String(n).padStart(3, "0")}.json`);
const weatherPath = (dir, n) => path.join(dir, "weather", `entry-ticket-${String(n).padStart(3, "0")}.md`);
const readChain = (dir) => JSON.parse(readFileSync(path.join(dir, "harbour.chain.json"), "utf8"));
const readTexts = (dir, count) => Array.from({ length: count }, (_, i) => readFileSync(ticketPath(dir, i + 1), "utf8"));

async function refuses(fn, matchRe) {
  try {
    await fn();
    return "NO REFUSAL";
  } catch (e) {
    return matchRe.test(e.message) ? true : `WRONG ERROR: ${e.message}`;
  }
}

try {
  const kp = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
  const pubB64 = Buffer.from(new Uint8Array(await crypto.subtle.exportKey("spki", kp.publicKey))).toString("base64");
  const issuedBy = "L.O.R.E.-Harbour (test port)";

  // Fixture: 3 projection-hashed legacy papers, then 2 byte-rule stamps on top.
  const dir = path.join(tmp, "stack");
  mkdirSync(path.join(dir, "tickets"), { recursive: true });
  const legacy = await mintStack({ count: 3, issuedBy }, kp);
  writeFileSync(path.join(dir, "harbour.chain.json"), JSON.stringify(legacy.map((s) => s.link), null, 2) + "\n");
  legacy.forEach((s, i) => writeFileSync(ticketPath(dir, i + 1), ticketFileText(s.ticket)));
  await runMint({ outDir: dir, count: 2, issuedBy, providedKeyPair: kp, trustedKeys: [pubB64], append: true });
  const before = readChain(dir);
  const legacyBytes1 = readFileSync(ticketPath(dir, 1), "utf8");
  const legacyBytes3 = readFileSync(ticketPath(dir, 3), "utf8");

  // --- A. anchors land at 101-style next positions, position-named, byte-identical
  const ra = await runMint({ outDir: dir, anchors: [1, 3], providedKeyPair: kp, trustedKeys: [pubB64] });
  const after = readChain(dir);
  check("A1 anchor mode appends at chain positions and never touches earlier links",
    ra.mode === "anchor" && ra.committedNew === 2 && ra.mintedFresh === 0 && after.length === 7 &&
    JSON.stringify(after.slice(0, 5)) === JSON.stringify(before),
    JSON.stringify({ mode: ra.mode, len: after.length }));
  check("A2 the extended chain verifies under the holder verifier", (await verifyStampChain(after, [pubB64])).ok === true);
  const aFile6 = readFileSync(ticketPath(dir, 6), "utf8");
  const aFile7 = readFileSync(ticketPath(dir, 7), "utf8");
  check("A3 anchor files are position-named copies whose sha256 equals their own link",
    aFile6 === legacyBytes1 && aFile7 === legacyBytes3 &&
    (await contentSha256(aFile6)) === after[5].contentSha256 &&
    (await contentSha256(aFile7)) === after[6].contentSha256);
  check("A4 inner prev is the paper's, envelope prev is the new chain position",
    JSON.parse(aFile6).prevSha256 === legacy[0].ticket.prevSha256 && after[5].prevSha256 === before[4].linkDigest &&
    JSON.parse(aFile7).prevSha256 === legacy[2].ticket.prevSha256 && after[6].prevSha256 === after[5].linkDigest);

  // --- B. weather: each anchor gets its own weather, picked by its own digest
  const w6 = existsSync(weatherPath(dir, 6)) ? readFileSync(weatherPath(dir, 6), "utf8") : "";
  const w7 = existsSync(weatherPath(dir, 7)) ? readFileSync(weatherPath(dir, 7), "utf8") : "";
  check("B1 anchor weather is derived from the anchor's own stamped digest",
    w6.includes(forecastFor(after[5].contentSha256).line) && w7.includes(forecastFor(after[6].contentSha256).line) &&
    w6.includes(`Tied to ticket \`${JSON.parse(aFile6).ticketId}\`, position 006`));
  const anchorFileByOwnDigest = (await contentSha256(w6)) !== (await contentSha256(w7)) || after[5].contentSha256 !== after[6].contentSha256;
  check("B2 non-vacuous: anchors' own digests really are distinct numbers", anchorFileByOwnDigest);

  // --- C. recognition: original entry stays first; anchor visible beside it
  const rec1 = await recognizeTicket(legacyBytes1, after, [pubB64]);
  check("C1 original paper 001 keeps entry at position 1, projection reading, prev agree",
    rec1.ok === true && rec1.position === 1 && rec1.reading === "canonicalProjection" && rec1.prevFieldsAgree === true,
    JSON.stringify({ p: rec1.position, r: rec1.reading, w: rec1.why }));
  check("C2 its anchor appears in matches as a byte-rule match at position 6 with ref",
    rec1.matches.length === 2 && rec1.matches[1].position === 6 && rec1.matches[1].reading === "ticketFileBytes" && rec1.matches[1].ref === "mirror:001",
    JSON.stringify(rec1.matches));
  const recUnmirrored = await recognizeTicket(readFileSync(ticketPath(dir, 2), "utf8"), after, [pubB64]);
  check("C3 unanchored legacy paper 002 keeps its one recording untouched", recUnmirrored.matches.length === 1 && recUnmirrored.position === 2);

  // --- D. a chiral ref prefix is honoured, and the whole stack's readings stay exact
  await runMint({ outDir: dir, anchors: [2], anchorRefPrefix: "loer-", providedKeyPair: kp, trustedKeys: [pubB64] });
  const chainAfterLoer = readChain(dir);
  const desc = await describeTicketDigests(chainAfterLoer, readTexts(dir, chainAfterLoer.length));
  check("D1 anchor ref carries the given prefix and zero-padded source slot",
    chainAfterLoer[7].ref === "loer-002" && chainAfterLoer[7].kind === "entry-ticket", chainAfterLoer[7].ref);
  check("D2 per-position readings stay exact (5 file-bytes links + 3 projection links, 0 neither)",
    desc.fileBytesMatch === 5 && desc.projectionMatch === 3 && desc.neither === 0,
    JSON.stringify(desc.per.map((p) => p.reading)));

  // --- E. ordinary growth afterwards still works past anchor slots
  const rNext = await runMint({ outDir: dir, count: 1, issuedBy, append: true, providedKeyPair: kp, trustedKeys: [pubB64] });
  const chainGrown = readChain(dir);
  const rec1Again = await recognizeTicket(legacyBytes1, chainGrown, [pubB64]);
  check("E1 a normal --append after anchors preflights all slots and grows position 9",
    rNext.committedNew === 1 && rNext.totalLinks === 9 && existsSync(ticketPath(dir, 9)) && (await verifyStampChain(chainGrown, [pubB64])).ok === true);
  check("E2 paper 001 still reports its original entry at position 1", rec1Again.position === 1 && rec1Again.matches.length === 2);

  // --- F. refusals, all before touching the chain
  const chainBytesBeforeRefusals = readFileSync(path.join(dir, "harbour.chain.json"), "utf8");
  const dirNoChain = path.join(tmp, "no-chain");
  check("F1 anchors refuse a folder with no committed chain",
    (await refuses(() => runMint({ outDir: dirNoChain, anchors: [1], providedKeyPair: kp, trustedKeys: [pubB64] }), /no committed chain/)) === true);
  check("F2 an out-of-range source slot is refused",
    (await refuses(() => runMint({ outDir: dir, anchors: [99], providedKeyPair: kp, trustedKeys: [pubB64] }), /not a committed position/)) === true);
  check("F3 a duplicate source slot is refused",
    (await refuses(() => runMint({ outDir: dir, anchors: [1, 1], providedKeyPair: kp, trustedKeys: [pubB64] }), /duplicate anchor source slot/)) === true);
  check("F4 --anchor with a disagreeing --count is refused",
    (await refuses(() => runMint({ outDir: dir, anchors: [1], count: 3, providedKeyPair: kp, trustedKeys: [pubB64] }), /--count 3 disagrees/)) === true);
  check("F5 --anchor never mixes with --resume",
    (await refuses(() => runMint({ outDir: dir, anchors: [1], resume: true, providedKeyPair: kp, trustedKeys: [pubB64] }), /cannot be combined with --resume/)) === true);
  writeFileSync(ticketPath(dir, 10), legacyBytes1);
  const rOrphan = await refuses(() => runMint({ outDir: dir, anchors: [1], providedKeyPair: kp, trustedKeys: [pubB64] }), /does not adopt orphans/);
  check("F6 staged orphan files stop an anchor run and are left for the keeper to clear",
    rOrphan === true && existsSync(ticketPath(dir, 10)));
  rmSync(ticketPath(dir, 10));
  check("F7 every refused run left the chain byte-identical", readFileSync(path.join(dir, "harbour.chain.json"), "utf8") === chainBytesBeforeRefusals);

  // --- G. CLI shape via child process (parseArgs + --anchor-ref-prefix flag)
  const cliDir = path.join(tmp, "cli");
  mkdirSync(path.join(cliDir, "tickets"), { recursive: true });
  const cliLegacy = await mintStack({ count: 2, issuedBy }, kp);
  writeFileSync(path.join(cliDir, "harbour.chain.json"), JSON.stringify(cliLegacy.map((s) => s.link), null, 2) + "\n");
  cliLegacy.forEach((s, i) => writeFileSync(ticketPath(cliDir, i + 1), ticketFileText(s.ticket)));
  // Throwaway PEM written in this test's temp folder (outside every git repo), deleted in finally.
  const pkcs8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", kp.privateKey));
  const pem = `-----BEGIN PRIVATE KEY-----\n${Buffer.from(pkcs8).toString("base64").match(/.{1,64}/g).join("\n")}\n-----END PRIVATE KEY-----\n`;
  const keyPath = path.join(tmp, "throwaway-key.pem");
  writeFileSync(keyPath, pem);
  const scriptPath = fileURLToPath(new URL("./mint-real-stack.mjs", import.meta.url));
  const cli = spawnSync(process.execPath, [scriptPath, "--key", keyPath, "--out", cliDir, "--anchor", "1-2", "--anchor-ref-prefix", "loer-"], { encoding: "utf8" });
  const cliChain = readChain(cliDir);
  check("G1 CLI --anchor 1-2 --anchor-ref-prefix loer- mints positions 3 and 4 with loer refs",
    cli.status === 0 && cliChain.length === 4 && cliChain[2].ref === "loer-001" && cliChain[3].ref === "loer-002" && cli.stdout.includes("anchor stamp"),
    (cli.stderr || cli.stdout || "").slice(0, 200));
  const cliRec = await recognizeTicket(readFileSync(ticketPath(cliDir, 1), "utf8"), cliChain, [pubB64]);
  check("G2 CLI-minted anchor leaves original paper's entry at 1 with 2 matches", cliRec.ok === true && cliRec.position === 1 && cliRec.matches.length === 2);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

const failed = results.filter((r) => !r.ok);
for (const r of results) console.log(`${r.ok ? "pass" : "FAIL"}  ${r.name}${r.detail ? ` — ${r.detail}` : ""}`);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
