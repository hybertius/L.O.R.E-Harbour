// Repeatable tests for tools/mint-real-stack.mjs. Uses ONLY ephemeral Ed25519
// keys and temporary directories outside every repository (cleaned up after
// the run). Never reads a keeper private key, never touches KINDS or push.
// Run: node tools/test-mint-runner.mjs

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { assertDraftV0Shape } from "./harbour-stamp.mjs";
import { runMint } from "./mint-real-stack.mjs";
import { contentSha256, serializeTicket, verifyStampChain } from "./harbour-verify.mjs";

const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push(["PASS", name]);
  } catch (e) {
    results.push(["FAIL", `${name} :: ${e.message}`]);
  }
}

async function rejects(fn, pattern) {
  let threw = null;
  try { await fn(); } catch (e) { threw = e; }
  if (!threw) throw new Error("expected refusal, but run succeeded");
  if (pattern && !pattern.test(threw.message)) throw new Error(`wrong error: ${threw.message} (expected ${pattern})`);
}

function pemOfPrivate(rawBytes) {
  const b64 = Buffer.from(rawBytes).toString("base64").match(/.{1,64}/g).join("\n");
  return `-----BEGIN PRIVATE KEY-----\n${b64}\n-----END PRIVATE KEY-----\n`;
}

const root = mkdtempSync(path.join(tmpdir(), "harbour-mint-tests-"));
const keyDir = path.join(root, "keys-outside-repo");
mkdirSync(keyDir);
const kp = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
const pkcs8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", kp.privateKey));
const pubB64 = Buffer.from(new Uint8Array(await crypto.subtle.exportKey("spki", kp.publicKey))).toString("base64");
const keyPath = path.join(keyDir, "test-key.pem");
writeFileSync(keyPath, pemOfPrivate(pkcs8));

const readChain = (dir) => JSON.parse(readFileSync(path.join(dir, "harbour.chain.json"), "utf8"));
const readTicket = (dir, n) => JSON.parse(readFileSync(path.join(dir, "tickets", `entry-ticket-${String(n).padStart(3, "0")}.json`), "utf8"));

try {
  await test("1. Fresh mint with caller-pointed PEM outside repos produces chain and tickets that verify", async () => {
    const out = path.join(root, "t1");
    const r = await runMint({ outDir: out, count: 10, issuedBy: "L.O.R.E-Harbour", keyPath });
    if (r.totalLinks !== 10 || r.previousLinks !== 0 || r.mintedFresh !== 10) throw new Error(JSON.stringify(r));
    const chain = readChain(out);
    const vc = await verifyStampChain(chain, [pubB64]);
    if (!vc.ok) throw new Error(vc.why);
    for (let i = 0; i < 10; i++) {
      const t = readTicket(out, i + 1);
      assertDraftV0Shape(t);
      if (t.prevSha256 !== chain[i].prevSha256) throw new Error(`prev mismatch at ${i}`);
      if ((await contentSha256(serializeTicket(t))) !== chain[i].contentSha256) throw new Error(`digest mismatch at ${i}`);
      if (chain[i].kind !== "entry-ticket") throw new Error("wrong kind");
      if (chain[i].ref !== t.ticketId) throw new Error("ref must be ticketId by default");
    }
    // Private PEM bytes must appear in NO output file
    for (const n of [1, 2, 10]) {
      const rawText = readFileSync(path.join(out, "tickets", `entry-ticket-${String(n).padStart(3, "0")}.json`), "utf8");
      if (rawText.includes("BEGIN PRIVATE KEY")) throw new Error("private marker in output");
    }
  });

  await test("2. Refuses overwrite without --append and writes nothing on refusal", async () => {
    const out = path.join(root, "t1");
    const before = readFileSync(path.join(out, "harbour.chain.json"), "utf8");
    await rejects(() => runMint({ outDir: out, count: 3, keyPath }), /refusing to overwrite existing chain/);
    if (readFileSync(path.join(out, "harbour.chain.json"), "utf8") !== before) throw new Error("chain changed on refused run");
  });

  await test("3. --append preserves every earlier link and ticket byte for byte", async () => {
    const out = path.join(root, "t1");
    const oldChainText = readChain(out).map((l) => JSON.stringify(l));
    const oldTicket1 = readFileSync(path.join(out, "tickets", "entry-ticket-001.json"), "utf8");
    const r = await runMint({ outDir: out, count: 5, append: true, keyPath });
    if (r.totalLinks !== 15 || r.previousLinks !== 10) throw new Error(JSON.stringify(r));
    const chain = readChain(out);
    chain.slice(0, 10).forEach((l, i) => {
      if (JSON.stringify(l) !== oldChainText[i]) throw new Error(`link ${i} changed during append`);
    });
    if (readFileSync(path.join(out, "tickets", "entry-ticket-001.json"), "utf8") !== oldTicket1) throw new Error("ticket 1 modified");
    if (!(await verifyStampChain(chain, [pubB64])).ok) throw new Error("appended chain failed verification");
  });

  await test("4. Rejects --key inside a git repository path", async () => {
    const fakeRepo = path.join(root, "fake-repo");
    mkdirSync(path.join(fakeRepo, ".git"), { recursive: true });
    const insideKey = path.join(fakeRepo, "key.pem");
    writeFileSync(insideKey, pemOfPrivate(pkcs8));
    await rejects(
      () => runMint({ outDir: path.join(root, "t4"), count: 1, keyPath: insideKey }),
      /must not point inside a git repository/,
    );
  });

  await test("5. Interrupted first run (orphan staged tickets, no chain) refuses unless --resume, then recovers losslessly", async () => {
    const out = path.join(root, "t5-interrupted");
    // Simulate interruption after 4 new tickets landed but BEFORE chain rename:
    // mint the full intended 10 into a staging area via a dry planned sequence? Simpler: mint 10 to a sibling dir,
    // then copy tickets 1..4 only to simulate crash before chain commit.
    const donor = path.join(root, "t5-donor");
    await runMint({ outDir: donor, count: 10, keyPath });
    mkdirSync(path.join(out, "tickets"), { recursive: true });
    for (let i = 1; i <= 4; i++) {
      writeFileSync(
        path.join(out, "tickets", `entry-ticket-00${i}.json`),
        readFileSync(path.join(donor, "tickets", `entry-ticket-00${i}.json`)),
      );
    }
    // also leave a crashed .tmp file to prove tmp litter does not break recovery
    writeFileSync(path.join(out, "tickets", "entry-ticket-005.json.tmp-crash"), "{partial");

    await rejects(() => runMint({ outDir: out, count: 10, keyPath }), /interrupted earlier run/);
    if (existsSync(path.join(out, "harbour.chain.json"))) throw new Error("chain must not be written on refusal");

    // Resume adopting the 4 preserved tickets — since donor tickets 1..4 chain from genesis and Ed25519 is
    // deterministic, links 1..4 after resume must equal donor links 1..4 byte-for-byte!
    const r = await runMint({ outDir: out, count: 10, resume: true, keyPath });
    if (r.adoptedOrphans !== 4 || r.mintedFresh !== 6 || r.totalLinks !== 10) throw new Error(JSON.stringify(r));
    const resumedChain = readChain(out);
    const donorChain = readChain(donor);
    for (let i = 0; i < 4; i++) {
      if (JSON.stringify(resumedChain[i]) !== JSON.stringify(donorChain[i])) {
        throw new Error(`adopted link ${i + 1} differs from deterministic re-sign of donor link`);
      }
      if (JSON.stringify(readTicket(out, i + 1)) !== JSON.stringify(readTicket(donor, i + 1))) {
        throw new Error(`adopted ticket ${i + 1} changed`);
      }
    }
    if (!(await verifyStampChain(resumedChain, [pubB64])).ok) throw new Error("resumed chain fails verify");
    // Clean up our simulated crash tmp litter manually (simulated by external crash, not our process)
    rmSync(path.join(out, "tickets", "entry-ticket-005.json.tmp-crash"), { force: true });
  });

  await test("6. Interrupted --append (orphan tickets 11..12 above committed 10) resumes without touching 1..10", async () => {
    const { mintStamp } = await import("./harbour-stamp.mjs");
    const { linkDigest } = await import("./harbour-verify.mjs");
    const out = path.join(root, "t6-append-orphans");
    await runMint({ outDir: out, count: 10, keyPath });
    // Simulate real crash of appending to THIS chain: 11 & 12 ticket files written, chain not yet renamed.
    const committedChain = readChain(out);
    const h10 = await linkDigest(committedChain[9]);
    const s11 = await mintStamp({ issuedBy: "L.O.R.E-Harbour", prevSha256: h10 }, kp);
    const s12 = await mintStamp({ issuedBy: "L.O.R.E-Harbour", prevSha256: s11.link.linkDigest }, kp);
    writeFileSync(path.join(out, "tickets", "entry-ticket-011.json"), JSON.stringify(s11.ticket, null, 2) + "\n");
    writeFileSync(path.join(out, "tickets", "entry-ticket-012.json"), JSON.stringify(s12.ticket, null, 2) + "\n");

    const committedBefore = readFileSync(path.join(out, "harbour.chain.json"), "utf8");
    await rejects(() => runMint({ outDir: out, count: 10, append: true, keyPath }), /--resume/);
    if (readFileSync(path.join(out, "harbour.chain.json"), "utf8") !== committedBefore) throw new Error("chain changed on refusal");

    const r = await runMint({ outDir: out, count: 10, append: true, resume: true, keyPath });
    if (r.totalLinks !== 20 || r.previousLinks !== 10 || r.adoptedOrphans !== 2 || r.mintedFresh !== 8) throw new Error(JSON.stringify(r));
    const chain = readChain(out);
    if (JSON.stringify(chain.slice(10, 12)) !== JSON.stringify([s11.link, s12.link])) {
      throw new Error("adopted continuation links do not match deterministic re-sign of staged orphans");
    }
    if (!(await verifyStampChain(chain, [pubB64])).ok) throw new Error("resumed append chain fails verify");
  });

  await test("6b. Cross-chain orphans with wrong prevSha256 are refused and never overwritten", async () => {
    const { mintStamp } = await import("./harbour-stamp.mjs");
    const out = path.join(root, "t6b-crosschain");
    await runMint({ outDir: out, count: 10, keyPath });
    const wrong = await mintStamp({ issuedBy: "L.O.R.E-Harbour", prevSha256: "f".repeat(64) }, kp);
    writeFileSync(path.join(out, "tickets", "entry-ticket-011.json"), JSON.stringify(wrong.ticket, null, 2) + "\n");
    await rejects(() => runMint({ outDir: out, count: 10, append: true, resume: true, keyPath }), /prevSha256 mismatch/);
    if (readFileSync(path.join(out, "tickets", "entry-ticket-011.json"), "utf8").indexOf(wrong.ticket.ticketId) === -1) {
      throw new Error("refused runner overwrote orphan file");
    }
  });

  await test("7. --ephemeral demo run works without any key file and marks itself ephemeral", async () => {
    const out = path.join(root, "t7-ephemeral");
    const r = await runMint({ outDir: out, count: 2, ephemeral: true });
    if (!r.keyMode.includes("ephemeral") || r.totalLinks !== 2) throw new Error("ephemeral mode misbehaved");
  });

  await test("8. Non-contiguous orphans are refused rather than skipped", async () => {
    const out = path.join(root, "t8-noncontig");
    mkdirSync(path.join(out, "tickets"), { recursive: true });
    writeFileSync(path.join(out, "tickets", "entry-ticket-002.json"), "{}");
    await rejects(() => runMint({ outDir: out, count: 3, resume: true, keyPath }), /not contiguous|digest/);
  });
} finally {
  rmSync(root, { recursive: true, force: true });
}

for (const [s, n] of results) console.log(s, n);
const failed = results.filter((r) => r[0] === "FAIL");
console.log(`${results.length - failed.length}/${results.length} passed; temp dirs cleaned`);
if (failed.length) process.exit(1);
