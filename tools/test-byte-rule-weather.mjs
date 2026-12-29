// Tests the byte rule (carry, 2026-12-28) and Bird's weather, on ephemeral keys
// in a temp folder. Nothing here touches a real chain, a real key, or this repo.
//
// Run: node tools/test-byte-rule-weather.mjs
//
// The point of T3 and T5 is that they are not decoration: T3 proves the file-bytes
// digest is a different quantity from the canonical projection (so T2 could not
// have passed under the old rule), and T5 proves the weather really is beside the
// stamp rather than part of it.

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { mintStack } from "./harbour-stamp.mjs";
import { signLink } from "./harbour-grammar.mjs";
import { runMint } from "./mint-real-stack.mjs";
import { contentSha256, describeTicketDigests, recognizeTicket, serializeTicket, ticketFileText, verifyStampChain } from "./harbour-verify.mjs";
import { CORPORA, CURRENT_CORPUS, corpusNamedIn, forecastFor, weatherMarkdown } from "./bird-weather.mjs";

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
    const f = forecastFor(chain1[n - 1].contentSha256);
    if (!md.includes(f.line)) weatherOk = false;
    if (!md.includes(`slot ${f.slot} of ${f.of}, corpus \`${f.corpusId}\``)) weatherOk = false;
  }
  check("B1 each stamp has weather beside it, the line its own digest picks", weatherOk);
  check("B2 weather carries no chain claim", readFileSync(weatherPath(out, 1), "utf8").includes("not a stamp"));
  check("B3 the file names the corpus it drew from", corpusNamedIn(readFileSync(weatherPath(out, 1), "utf8")) === CURRENT_CORPUS);
  check("B4 the belonging line is in the wrapper, in the file's own voice", readFileSync(weatherPath(out, 1), "utf8").includes("you belong here. If you want to."));
  check("B5 no weather word or forecast line reached the chain", !/weather|forecast|Bird/i.test(JSON.stringify(chain1)), JSON.stringify(chain1).slice(0, 120));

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

  // --- V. corpora are versioned, so growth cannot rewrite what was handed out
  const FROZEN = "bird-weather-10-2026-12-28";
  check("V1 the current corpus keeps the frozen ten in order and only appends",
    CORPORA[CURRENT_CORPUS].length > CORPORA[FROZEN].length &&
    CORPORA[CURRENT_CORPUS].slice(0, CORPORA[FROZEN].length).every((line, i) => line === CORPORA[FROZEN][i]),
    `${CORPORA[FROZEN].length} → ${CORPORA[CURRENT_CORPUS].length}`);

  const repoChainPath = fileURLToPath(new URL("../harbour.chain.json", import.meta.url));
  const repoWeatherDir = fileURLToPath(new URL("../weather", import.meta.url));
  if (existsSync(repoChainPath) && existsSync(repoWeatherDir)) {
    const real = JSON.parse(readFileSync(repoChainPath, "utf8"));
    let reproduces = 0, named = 0, wouldMove = 0;
    for (let i = 0; i < real.length; i++) {
      const p = path.join(repoWeatherDir, `entry-ticket-${String(i + 1).padStart(3, "0")}.md`);
      if (!existsSync(p)) continue;
      const md = readFileSync(p, "utf8").replace(/\r\n/g, "\n");
      const drawn = corpusNamedIn(md);
      if (drawn) named += 1;
      if (md.includes(forecastFor(real[i].contentSha256, drawn || FROZEN).line)) reproduces += 1;
      if (forecastFor(real[i].contentSha256, CURRENT_CORPUS).line !== forecastFor(real[i].contentSha256, drawn || FROZEN).line) wouldMove += 1;
    }
    check(`V2 every shipped weather file still reproduces under the corpus it names (${reproduces}/${real.length})`,
      reproduces === real.length && named === real.length, `reproduced ${reproduces}, named ${named}, of ${real.length}`);
    check(`V3 non-vacuous: re-deriving them under the current corpus would move ${wouldMove}`, wouldMove > 0, String(wouldMove));
  } else {
    console.log("SKIP  V2 and V3 — no committed stack beside this test to check against");
  }

  // --- W. --force refreshes wording, never the forecast. This is a regression test:
  // an earlier version of write-weather re-derived everything under the current
  // corpus, which silently moved 45 of sixty papers onto a different sentence.
  const stackW = path.join(tmp, "corpus-refresh");
  await runMint({ outDir: stackW, count: 3, issuedBy: "Test Port", providedKeyPair: kp, trustedKeys: [pubB64] });
  const chainW = JSON.parse(readFileSync(path.join(stackW, "harbour.chain.json"), "utf8"));
  const t1 = JSON.parse(readFileSync(ticketPath(stackW, 1), "utf8"));
  const FROZEN2 = "bird-weather-10-2026-12-28";
  writeFileSync(weatherPath(stackW, 1), weatherMarkdown({ ticketNumber: 1, ticketId: t1.ticketId, digest: chainW[0].contentSha256, corpusId: FROZEN2 }));
  writeFileSync(weatherPath(stackW, 2), readFileSync(weatherPath(stackW, 2), "utf8").replace(/And one thing[\s\S]*?If you want to\./, "OLD WRAPPER, NO BELONGING LINE"));
  const runW = spawnSync(process.execPath, [fileURLToPath(new URL("./write-weather.mjs", import.meta.url)), "--out", stackW, "--force"], { encoding: "utf8" });
  check("W1 write-weather --force runs clean", runW.status === 0, (runW.stderr || runW.stdout || "").slice(0, 120));
  const after1 = readFileSync(weatherPath(stackW, 1), "utf8");
  const after2 = readFileSync(weatherPath(stackW, 2), "utf8");
  check("W2 a paper pinned to an older corpus keeps that corpus and its sentence",
    after1.includes(FROZEN2) && !after1.includes(CURRENT_CORPUS) && after1.includes(forecastFor(chainW[0].contentSha256, FROZEN2).line),
    after1.split("\n").slice(0, 3).join(" / ").slice(0, 120));
  check("W3 --force restores the wrapper around it", after2.includes("you belong here. If you want to."), after2.slice(0, 90));

  // --- N. the negative-anchor thought (2026-12-29): a legacy paper's exact file
  // bytes re-signed at the head, so the original paper is verifiable at home with
  // a plain sha256sum while its entry stays where it was minted. No rewrite.
  const neg = path.join(tmp, "negatives");
  mkdirSync(path.join(neg, "tickets"), { recursive: true });
  const old2 = await mintStack({ count: 2, issuedBy: "Test Port" }, kp);
  const negTexts = old2.map((s) => ticketFileText(s.ticket));
  writeFileSync(path.join(neg, "harbour.chain.json"), JSON.stringify(old2.map((s) => s.link), null, 2) + "\n");
  old2.forEach((s, i) => writeFileSync(ticketPath(neg, i + 1), negTexts[i]));
  const anchor = await signLink(
    { kind: "entry-ticket", content: negTexts[0], from: "Test Port", ref: "mirror:001", prevSha256: old2[1].link.linkDigest },
    kp,
  );
  const negChain = [...old2.map((s) => s.link), anchor];
  check("N1 the existing chain verifier accepts a mirrored head without change", (await verifyStampChain(negChain, [pubB64])).ok === true);
  const recNeg = await recognizeTicket(readFileSync(ticketPath(neg, 1), "utf8"), negChain, [pubB64]);
  check("N2 the mirrored paper's entry stays its first recording, under the old reading",
    recNeg.ok === true && recNeg.position === 1 && recNeg.reading === "canonicalProjection" && recNeg.prevFieldsAgree === true,
    JSON.stringify({ p: recNeg.position, r: recNeg.reading, w: recNeg.why }));
  check("N3 the mirror is listed beside it as a byte-rule match, ref and all",
    recNeg.matches.length === 2 && recNeg.matches[1].position === 3 && recNeg.matches[1].reading === "ticketFileBytes" && recNeg.matches[1].ref === "mirror:001" && negChain[2].contentSha256 === (await contentSha256(negTexts[0])),
    JSON.stringify(recNeg.matches));
  const recCtl = await recognizeTicket(readFileSync(ticketPath(neg, 2), "utf8"), negChain, [pubB64]);
  check("N4 control: an unmirrored legacy paper is untouched — one match, projection reading",
    recCtl.ok === true && recCtl.matches.length === 1 && recCtl.position === 2 && recCtl.reading === "canonicalProjection",
    JSON.stringify({ m: recCtl.matches.length, p: recCtl.position, r: recCtl.reading }));
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

const failed = results.filter((r) => !r.ok);
for (const r of results) console.log(`${r.ok ? "pass" : "FAIL"}  ${r.name}${r.detail ? ` — ${r.detail}` : ""}`);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
