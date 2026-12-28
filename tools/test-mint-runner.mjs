// Repeatable tests for tools/mint-real-stack.mjs. Uses ONLY ephemeral Ed25519
// keys and temporary directories outside every repository (cleaned up after
// the run). Never reads a keeper private key, never touches KINDS or push.
// Run: node tools/test-mint-runner.mjs

import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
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
const readTicketText = (dir, n) => readFileSync(path.join(dir, "tickets", `entry-ticket-${String(n).padStart(3, "0")}.json`), "utf8");

try {
  await test("1. Fresh mint with caller-pointed PEM outside repos produces chain and tickets that verify", async () => {
    const out = path.join(root, "t1");
    const r = await runMint({ outDir: out, count: 10, issuedBy: "L.O.R.E.-Harbour", keyPath });
    if (r.totalLinks !== 10 || r.previousLinks !== 0 || r.mintedFresh !== 10) throw new Error(JSON.stringify(r));
    const chain = readChain(out);
    const vc = await verifyStampChain(chain, [pubB64]);
    if (!vc.ok) throw new Error(vc.why);
    for (let i = 0; i < 10; i++) {
      const t = readTicket(out, i + 1);
      assertDraftV0Shape(t);
      if (t.prevSha256 !== chain[i].prevSha256) throw new Error(`prev mismatch at ${i}`);
      // The byte rule: what a holder hashes from the file is what the link holds.
      if ((await contentSha256(readTicketText(out, i + 1))) !== chain[i].contentSha256) throw new Error(`file bytes do not match digest at ${i}`);
      // Non-vacuity: the canonical projection is a different quantity, so the line
      // above could not pass under the pre-2026-12-28 rule.
      if ((await contentSha256(serializeTicket(t))) === chain[i].contentSha256) throw new Error(`projection unexpectedly equals the digest at ${i}`);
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
    const { mintStampFileBytes } = await import("./harbour-stamp.mjs");
    const { linkDigest } = await import("./harbour-verify.mjs");
    const out = path.join(root, "t6-append-orphans");
    await runMint({ outDir: out, count: 10, keyPath });
    // Simulate real crash of appending to THIS chain: 11 & 12 ticket files written, chain not yet renamed.
    const committedChain = readChain(out);
    const h10 = await linkDigest(committedChain[9]);
    const s11 = await mintStampFileBytes({ issuedBy: "L.O.R.E.-Harbour", prevSha256: h10 }, kp);
    const s12 = await mintStampFileBytes({ issuedBy: "L.O.R.E.-Harbour", prevSha256: s11.link.linkDigest }, kp);
    writeFileSync(path.join(out, "tickets", "entry-ticket-011.json"), s11.text);
    writeFileSync(path.join(out, "tickets", "entry-ticket-012.json"), s12.text);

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
    const { mintStampFileBytes } = await import("./harbour-stamp.mjs");
    const out = path.join(root, "t6b-crosschain");
    await runMint({ outDir: out, count: 10, keyPath });
    const wrong = await mintStampFileBytes({ issuedBy: "L.O.R.E.-Harbour", prevSha256: "f".repeat(64) }, kp);
    writeFileSync(path.join(out, "tickets", "entry-ticket-011.json"), wrong.text);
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

  await test("9. Greg's case: --resume on a finished chain leaves it unchanged (both plain --resume and --append --resume)", async () => {
    const out = path.join(root, "t9-noop-resume");
    await runMint({ outDir: out, count: 2, keyPath });
    const before = readFileSync(path.join(out, "harbour.chain.json"), "utf8");
    const r1 = await runMint({ outDir: out, count: 2, resume: true, keyPath });
    if (r1.noChange !== true || r1.totalLinks !== 2 || r1.committedNew !== 0) throw new Error(JSON.stringify(r1));
    if (readFileSync(path.join(out, "harbour.chain.json"), "utf8") !== before) throw new Error("chain modified by no-op --resume");
    const r2 = await runMint({ outDir: out, count: 10, append: true, resume: true, keyPath });
    if (r2.noChange !== true || r2.totalLinks !== 2) throw new Error(JSON.stringify(r2));
    if (readFileSync(path.join(out, "harbour.chain.json"), "utf8") !== before) throw new Error("chain modified by no-op --append --resume");
    if (existsSync(path.join(out, "tickets", "entry-ticket-003.json"))) throw new Error("ticket 3 created by no-op resume");
    // --append WITHOUT --resume still explicitly extends
    const r3 = await runMint({ outDir: out, count: 2, append: true, keyPath });
    if (r3.totalLinks !== 4 || r3.noChange) throw new Error("explicit --append failed to extend");
  });

  await test("10. Orphan count above --count is refused cleanly without partial adoption", async () => {
    const out = path.join(root, "t10-overflow");
    await runMint({ outDir: out, count: 2, keyPath });
    const chain = readChain(out);
    const { linkDigest } = await import("./harbour-verify.mjs");
    const { mintStampFileBytes } = await import("./harbour-stamp.mjs");
    let prev = await linkDigest(chain[1]);
    for (let n = 3; n <= 5; n++) {
      const s = await mintStampFileBytes({ issuedBy: "L.O.R.E.-Harbour", prevSha256: prev }, kp);
      writeFileSync(path.join(out, "tickets", `entry-ticket-00${n}.json`), s.text);
      prev = s.link.linkDigest;
    }
    await rejects(() => runMint({ outDir: out, count: 2, resume: true, keyPath }), /exceeds --count/);
    const r = await runMint({ outDir: out, count: 5, resume: true, keyPath });
    if (r.totalLinks !== 7 || r.adoptedOrphans !== 3 || r.mintedFresh !== 2) throw new Error(JSON.stringify(r));
  });

  await test("11. Rotation: append with key B after key A needs --trusted-keys list, preserves A links, new links signed by B", async () => {
    const out = path.join(root, "t11-rotation");
    await runMint({ outDir: out, count: 3, issuedBy: "L.O.R.E.-Harbour", keyPath });
    const oldChainText = readChain(out).map((l) => JSON.stringify(l));
    const kpB = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
    const pkcs8B = new Uint8Array(await crypto.subtle.exportKey("pkcs8", kpB.privateKey));
    const pubB = Buffer.from(new Uint8Array(await crypto.subtle.exportKey("spki", kpB.publicKey))).toString("base64");
    const keyBPath = path.join(keyDir, "test-key-B.pem");
    writeFileSync(keyBPath, pemOfPrivate(pkcs8B));
    // Without trust list for key A, append must refuse rather than skip A's old links
    await rejects(() => runMint({ outDir: out, count: 2, append: true, keyPath: keyBPath }), /existing chain does not verify/);
    // Supply M0-3 key list [pubA, pubB] — rotation append succeeds
    const keysFile = path.join(keyDir, "harbour-public-keys-test.json");
    writeFileSync(keysFile, JSON.stringify([pubB64, pubB]));
    const r = await runMint({ outDir: out, count: 2, append: true, keyPath: keyBPath, trustedKeysPath: keysFile });
    if (r.totalLinks !== 5 || r.previousLinks !== 3) throw new Error(JSON.stringify(r));
    const chain = readChain(out);
    chain.slice(0, 3).forEach((l, i) => {
      if (JSON.stringify(l) !== oldChainText[i]) throw new Error(`old key A link ${i} rewritten`);
    });
    if (chain[3].pubKey !== pubB || chain[4].pubKey !== pubB) throw new Error("new links not signed by key B");
    if (!(await verifyStampChain(chain, [pubB64, pubB])).ok) throw new Error("rotated chain fails full verification with [A, B]");
  });

  await test("12. Luna's junction check: junction from outside into repo refused; junction to clean outside dir allowed", async () => {
    const fakeRepo = path.join(root, "luna-fake-repo");
    const inRepoKeys = path.join(fakeRepo, "keys");
    mkdirSync(path.join(fakeRepo, ".git"), { recursive: true });
    mkdirSync(inRepoKeys);
    writeFileSync(path.join(inRepoKeys, "k.pem"), readFileSync(keyPath));

    const jBad = path.join(root, "luna-junction-into-repo");
    symlinkSync(inRepoKeys, jBad, "junction");
    const outBad = path.join(root, "luna-out-bad");
    await rejects(() => runMint({ outDir: outBad, count: 1, keyPath: path.join(jBad, "k.pem") }), /must not point inside a git repository/);
    if (existsSync(outBad)) throw new Error("outDir must not be created on refused junction key");

    // Positive control: a junction pointing to keys outside any repo works after realpath resolution
    const cleanDir = path.join(root, "clean-keys-dir");
    mkdirSync(cleanDir);
    writeFileSync(path.join(cleanDir, "k.pem"), readFileSync(keyPath));
    const jGood = path.join(root, "luna-junction-clean");
    symlinkSync(cleanDir, jGood, "junction");
    const r = await runMint({ outDir: path.join(root, "luna-out-good"), count: 1, keyPath: path.join(jGood, "k.pem") });
    if (r.totalLinks !== 1) throw new Error("clean junction key should be accepted");
  });

  await test("13. Luna's count boundary: --count 1000 refused before minting or creating tickets/", async () => {
    const out = path.join(root, "luna-count-1000");
    await rejects(() => runMint({ outDir: out, count: 1000, keyPath }), /3-digit ticket slot limit.*remaining capacity: 999/);
    if (existsSync(out)) throw new Error("outDir must not be created on refused --count 1000");
  });

  await test("14. Append overflow (existing + count > 999) refused before any partial ticket writes", async () => {
    const out = path.join(root, "luna-append-overflow");
    await runMint({ outDir: out, count: 2, keyPath });
    const beforeChain = readFileSync(path.join(out, "harbour.chain.json"), "utf8");
    const beforeFiles = readdirSync(path.join(out, "tickets")).sort();
    // existing 2 + count 998 = 1000 -> would have failed mid-rename at slot 1000 in old code
    await rejects(() => runMint({ outDir: out, count: 998, append: true, keyPath }), /remaining capacity: 997/);
    if (readFileSync(path.join(out, "harbour.chain.json"), "utf8") !== beforeChain) throw new Error("chain changed on refused overflow");
    if (JSON.stringify(readdirSync(path.join(out, "tickets")).sort()) !== JSON.stringify(beforeFiles)) {
      throw new Error("partial ticket files written on refused overflow");
    }
  });

  await test("15. Greg's boundary pair: fresh count 999 succeeds fully, count 1000 refused with remaining capacity reported", async () => {
    const out999 = path.join(root, "greg-max-999");
    const r = await runMint({ outDir: out999, count: 999, keyPath });
    if (r.totalLinks !== 999) throw new Error("expected 999 links");
    if (readdirSync(path.join(out999, "tickets")).filter((f) => /^entry-ticket-\d{3}\.json$/.test(f)).length !== 999) {
      throw new Error("expected 999 ticket files");
    }
    if (!(await verifyStampChain(readChain(out999), [pubB64])).ok) throw new Error("999-link chain failed verify");

    const out1000 = path.join(root, "greg-max-1000");
    await rejects(() => runMint({ outDir: out1000, count: 1000, keyPath }), /remaining capacity: 999/);
    if (existsSync(out1000)) throw new Error("nothing should be created on refused 1000");
  });

  await test("16. Greg's resume-after-rotation check: repeated --resume with B after A->B rotation is idempotent", async () => {
    const out = path.join(root, "greg-rot-resume");
    await runMint({ outDir: out, count: 2, keyPath });
    const kpB = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
    const pkcs8B = new Uint8Array(await crypto.subtle.exportKey("pkcs8", kpB.privateKey));
    const pubB = Buffer.from(new Uint8Array(await crypto.subtle.exportKey("spki", kpB.publicKey))).toString("base64");
    const keyBPath = path.join(keyDir, "rot-resume-B.pem");
    writeFileSync(keyBPath, pemOfPrivate(pkcs8B));
    await runMint({ outDir: out, count: 2, append: true, keyPath: keyBPath, trustedKeys: [pubB64, pubB] });
    const before = readFileSync(path.join(out, "harbour.chain.json"), "utf8");
    for (let pass = 1; pass <= 2; pass++) {
      const r = await runMint({ outDir: out, count: 10, append: true, resume: true, keyPath: keyBPath, trustedKeys: [pubB64, pubB] });
      if (!r.noChange || r.mintedFresh !== 0 || r.totalLinks !== 4) throw new Error(`pass ${pass}: ${JSON.stringify(r)}`);
      if (readFileSync(path.join(out, "harbour.chain.json"), "utf8") !== before) throw new Error(`pass ${pass} modified chain`);
    }
  });
} finally {
  rmSync(root, { recursive: true, force: true });
}

for (const [s, n] of results) console.log(s, n);
const failed = results.filter((r) => r[0] === "FAIL");
console.log(`${results.length - failed.length}/${results.length} passed; temp dirs cleaned`);
if (failed.length) process.exit(1);
