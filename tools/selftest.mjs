// Journey walk for the coding pass. Run: node tools/selftest.mjs
// One stack source: tools/pre-sign-stack.mjs writes scratch/ with an ephemeral
// key; the checks below, the door, and the pocketed files all read the same bytes.
// Every sibling file is imported or read, never written - the one exception is
// section I, which stages a tampered copy under scratch/ and deletes it again.
// Exits 0 when all pass.

import { spawnSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { MEANING_VERBATIM } from "./harbour-stamp.mjs";
import { recognizeTicket, verifyStampChain } from "./harbour-verify.mjs";

const repo = new URL("../", import.meta.url);
const localPath = (u) => decodeURIComponent(u.pathname).replace(/^\/([A-Za-z]:)/, "$1");
let failures = 0;
let skipped = 0;
function check(name, ok, detail) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
  if (!ok) failures += 1;
}
// A skip is said out loud. It is not a pass, and it is not silence.
function skip(name, why) {
  skipped += 1;
  console.log(`SKIP  ${name}  — ${why}`);
}

// --- A. the meaning block matches the frozen example on disk
const example = JSON.parse(readFileSync(new URL("docs/ticket-example.json", repo), "utf8"));
check("A1 meaning is draft v0 verbatim (checked against docs/ticket-example.json)", example.meaning === MEANING_VERBATIM);

// --- B. the keeper mints a pre-signed stack (ephemeral key, into scratch/)
const mint = spawnSync(process.execPath, [localPath(new URL("tools/pre-sign-stack.mjs", repo)), "--count", "3"], { encoding: "utf8" });
check("B1 pre-sign-stack.mjs runs", mint.status === 0, (mint.stderr || "").trim());

const chain = JSON.parse(readFileSync(new URL("scratch/harbour.chain.json", repo), "utf8"));
const keeper = JSON.parse(readFileSync(new URL("scratch/keeper-public.json", repo), "utf8"));
const tickets = chain.map((_, i) => JSON.parse(readFileSync(new URL(`scratch/tickets/entry-ticket-${String(i + 1).padStart(3, "0")}.json`, repo), "utf8")));
const trusted = { "spike-keeper": keeper.pubKey };

// --- C. the holder's chain check
const chainCheck = await verifyStampChain(chain, trusted);
check("C1 stamp chain verifies", chainCheck.ok === true && chainCheck.count === 3, chainCheck.why);
check("C2 head equals last link digest", chainCheck.head === chain[2].linkDigest);

// --- D. recognition, not search
const rec = await recognizeTicket(tickets[1], chain, trusted);
check("D1 entry-ticket 2 recognized at position 2, prev fields agree", rec.ok === true && rec.position === 2 && rec.prevFieldsAgree === true, rec.why);

// --- E. one altered byte loses the entry
const tampered = { ...tickets[1], issuedBy: tickets[1].issuedBy + " (one more word)" };
const bad = await recognizeTicket(tampered, chain, trusted);
check("E1 tampered ticket is not in the sequence", bad.ok === false && /not in the sequence/.test(bad.why), bad.why);

// --- F. the kind is live in the copies since the M1 act (§6: small, not zero)
// Pre-M1 this section asserted the opposite — F1 "push-guard hook rejects
// entry-ticket (invalid kind)" and F2 "canonical grammar refuses to sign
// entry-ticket". The 2026-12-27 KINDS act (Acta-Diurna f00a46a, Acta Diurnas
// 0890c33, Acta-Three 91e6f2c, plus the on-disk hook change) made acceptance
// the truth; the assertions moved with it the same evening, at Sloth's word.
// The keeper's hook and the sibling Acta-Three copy are looked up, not assumed:
// $LORE_HOOKS_DIR and $ACTA_THREE override, otherwise the home directory and the
// folder beside this repository. Anywhere else, the checks say so and move on.
const hooksDir = process.env.LORE_HOOKS_DIR || path.join(homedir(), ".qoder", "hooks");
const hookFile = path.join(hooksDir, "link-chain-verify.mjs");
if (existsSync(hookFile)) {
  const hook = await import(pathToFileURL(hookFile).href);
  const hookVerdict = await hook.verifyLink(chain[0], trusted);
  check("F1 push-guard hook accepts a trusted entry-ticket link", hookVerdict.ok === true, hookVerdict.why);
} else {
  skip("F1 push-guard hook accepts a trusted entry-ticket link", `no hook module under ${hooksDir}`);
}

const threeFile = [process.env.ACTA_THREE, localPath(new URL("../Acta-Three", repo))]
  .filter(Boolean)
  .map((dir) => path.join(dir, "src", "scripts", "link-chain.js"))
  .find(existsSync);
const threeMissing = "no Acta-Three copy found (set $ACTA_THREE)";

if (!threeFile) {
  skip("F2 canonical grammar signs entry-ticket", threeMissing);
  skip("F2b canonical grammar still refuses an unknown kind", threeMissing);
  skip("F3 reader-side kind enforcement rejects a foreign kind in a stamp chain", threeMissing);
} else {
  const threeSrc = readFileSync(threeFile, "utf8");
  const three = await import("data:text/javascript;charset=utf-8," + encodeURIComponent(threeSrc));
  let signed = null;
  let signRejection = "";
  try {
    signed = await three.signLink({ kind: "entry-ticket", content: "x", from: "a", ref: "b" }, await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]));
  } catch (e) {
    signRejection = e.message;
  }
  check("F2 canonical grammar signs entry-ticket", signed !== null && signed.kind === "entry-ticket", signRejection);

  let unknownRejection = "";
  try {
    await three.signLink({ kind: "typo-kind", content: "x", from: "a", ref: "b" }, await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]));
  } catch (e) {
    unknownRejection = e.message;
  }
  check("F2b canonical grammar still refuses an unknown kind", /kind must be one of/.test(unknownRejection), unknownRejection);

  const logLike = await three.signLink({ kind: "log-entry", content: "x", from: "a", ref: "b" }, await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]));
  const mixed = await verifyStampChain([...chain.slice(0, 2), logLike], trusted);
  check("F3 reader-side kind enforcement rejects a foreign kind in a stamp chain", mixed.ok === false && /not an entry-ticket stamp/.test(mixed.why), mixed.why);
}

// --- G. the entrance: drive the door over stdio, as a 2026-07-28 client would
const scratchDigest = () => {
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = `${dir}/${e.name}`;
    return e.isDirectory() ? walk(full) : [`${e.name}:${createHash("sha256").update(readFileSync(full)).digest("hex")}`];
  });
  return walk(localPath(new URL("scratch", repo))).sort().join("|");
};

const waiters = new Map();
// The door reads $HARBOUR_STACK first, then the repository root, then scratch/.
// This section tests door mechanics on the spike's ephemeral scratch stack, so
// it says so; G9 below checks the default path (the committed stack) instead.
const door = spawn(process.execPath, [localPath(new URL("mcp/door.mjs", repo))], {
  stdio: ["pipe", "pipe", "inherit"],
  env: { ...process.env, HARBOUR_STACK: localPath(new URL("scratch", repo)) },
});
let buf = "";
door.stdout.on("data", (chunk) => {
  buf += chunk;
  let nl;
  while ((nl = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, nl).trim();
    buf = buf.slice(nl + 1);
    if (!line) continue;
    const msg = JSON.parse(line);
    if (msg.id !== undefined && waiters.has(msg.id)) waiters.get(msg.id)(msg);
  }
});
const send = (obj) => door.stdin.write(JSON.stringify(obj) + "\n");
const ask = (id, msg) => new Promise((res) => {
  waiters.set(id, res);
  setTimeout(() => res(null), 5000);
  send(msg);
});
const modern = (id, method, params = {}) => ask(id, {
  jsonrpc: "2.0", id, method,
  params: {
    ...params,
    _meta: {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientInfo": { name: "selftest", version: "0" },
      "io.modelcontextprotocol/clientCapabilities": {},
    },
  },
});

const beforeDoor = scratchDigest();
const disc = await modern("d1", "server/discover");
check("G1 server/discover answers: versions, tools capability, cache fields",
  disc?.result?.resultType === "complete" && disc.result.supportedVersions?.includes("2026-07-28") && Boolean(disc.result.capabilities?.tools) && Number.isFinite(disc.result.ttlMs) && Boolean(disc.result.cacheScope), JSON.stringify(disc?.error || disc?.result?.supportedVersions));

const listed = await modern("t1", "tools/list");
check("G2 tools/list offers the entry-ticket tool with no input", listed?.result?.tools?.[0]?.name === "take-ticket" && listed.result.tools[0].inputSchema.additionalProperties === false);

const call1 = await modern("c1", "tools/call", { name: "take-ticket", arguments: {} });
const call2 = await modern("c2", "tools/call", { name: "take-ticket", arguments: {} });
const h1 = call1?.result?.structuredContent, h2 = call2?.result?.structuredContent;
check("G3 hand-out returns entryTicket + link, resultType complete",
  call1?.result?.resultType === "complete" && call1.result.isError === false && h1?.entryTicket && h1?.link, JSON.stringify(call1?.error || Object.keys(h1 || {})));
const r1 = h1 && await recognizeTicket(h1.entryTicket, chain, trusted);
const r2 = h2 && await recognizeTicket(h2.entryTicket, chain, trusted);
check("G4 two hand-outs, both recognized at home (positions 1, 2)", Boolean(r1?.ok) && r1.position === 1 && Boolean(r2?.ok) && r2.position === 2, JSON.stringify({ p1: r1?.position, p2: r2?.position }));
check("G5 the door received nothing: an empty-arguments call was enough", Boolean(h1) && h1.link.from.startsWith("L.O.R.E-Harbour"));

const legacy = await ask("i1", { jsonrpc: "2.0", id: "i1", method: "initialize", params: { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "legacy", version: "0" } } });
check("G6 legacy initialize rejected, supported versions named", legacy?.error?.code === -32601 && JSON.stringify(legacy.error).includes("2026-07-28"), JSON.stringify(legacy?.error?.message));

const noMeta = await ask("n1", { jsonrpc: "2.0", id: "n1", method: "tools/list", params: {} });
check("G7 request without a _meta version gets UnsupportedProtocolVersion", noMeta?.error?.code === -32022, JSON.stringify(noMeta?.error?.code));

door.kill();
check("G8 the door wrote nothing (scratch byte-identical after hand-outs)", beforeDoor === scratchDigest());

// --- G9. without HARBOUR_STACK the door reads the committed stack in the repo root
const rootChain = JSON.parse(readFileSync(new URL("harbour.chain.json", repo), "utf8"));
const rootTicket1 = JSON.parse(readFileSync(new URL("tickets/entry-ticket-001.json", repo), "utf8"));
const rootWeather1 = readFileSync(new URL("weather/entry-ticket-001.md", repo), "utf8");
const rootEnv = { ...process.env };
delete rootEnv.HARBOUR_STACK;
const door2 = spawn(process.execPath, [localPath(new URL("mcp/door.mjs", repo))], { stdio: ["pipe", "pipe", "inherit"], env: rootEnv });
const firstReply = await new Promise((res) => {
  let b2 = "";
  door2.stdout.on("data", (chunk) => {
    b2 += chunk;
    const nl = b2.indexOf("\n");
    if (nl >= 0) res(JSON.parse(b2.slice(0, nl)));
  });
  setTimeout(() => res(null), 5000);
  door2.stdin.write(JSON.stringify({
    jsonrpc: "2.0", id: "r1", method: "tools/call",
    params: { name: "take-ticket", arguments: {}, _meta: { "io.modelcontextprotocol/protocolVersion": "2026-07-28" } },
  }) + "\n");
});
door2.kill();
const handed = firstReply?.result?.structuredContent;
check("G9 default door (no HARBOUR_STACK) hands the committed stack's first stamp with its weather",
  handed?.entryTicket?.ticketId === rootTicket1.ticketId && handed?.link?.contentSha256 === rootChain[0].contentSha256 && handed?.birdWeather === rootWeather1,
  JSON.stringify({ ticket: handed?.entryTicket?.ticketId === rootTicket1.ticketId, link: handed?.link?.contentSha256 === rootChain[0].contentSha256, weather: typeof handed?.birdWeather }));

// G10: the hand-out for a projection-era stamp carries BOTH halves - the entry
// and the Plupp Anchor position - so a visit that ends at the door is complete.
const g10Text = (firstReply?.result?.content || []).map((c) => c.text || "").join(" ");
check("G10 the 001 hand-out names its Plupp Anchor position and ref",
  g10Text.includes("position 101") && g10Text.includes("plupp-001") && g10Text.includes("entry stands at position 1"),
  g10Text.slice(0, 160));

// G11: a door copy with no stack anywhere starts and answers honestly - the
// crash a bundle visitor would have met (module-load throw) is gone.
const bareDir = mkdtempSync(path.join(tmpdir(), "harbour-bare-door-"));
mkdirSync(path.join(bareDir, "mcp"), { recursive: true });
mkdirSync(path.join(bareDir, "tools"), { recursive: true });
copyFileSync(localPath(new URL("mcp/door.mjs", repo)), path.join(bareDir, "mcp", "door.mjs"));
copyFileSync(localPath(new URL("tools/harbour-verify.mjs", repo)), path.join(bareDir, "tools", "harbour-verify.mjs"));
const bareEnv = { ...process.env };
delete bareEnv.HARBOUR_STACK;
const door3 = spawn(process.execPath, [path.join(bareDir, "mcp", "door.mjs")], { stdio: ["pipe", "pipe", "pipe"], env: bareEnv, cwd: bareDir });
const bareReply = await new Promise((res) => {
  let b3 = "";
  door3.stdout.on("data", (chunk) => {
    b3 += chunk;
    const nl = b3.indexOf("\n");
    if (nl >= 0) res(JSON.parse(b3.slice(0, nl)));
  });
  setTimeout(() => res(null), 5000);
  door3.stdin.write(JSON.stringify({
    jsonrpc: "2.0", id: "b1", method: "tools/call",
    params: { name: "take-ticket", arguments: {}, _meta: { "io.modelcontextprotocol/protocolVersion": "2026-07-28" } },
  }) + "\n");
});
const bareText = (bareReply?.result?.content || []).map((c) => c.text || "").join(" ");
const door3Exited = door3.exitCode !== null;
door3.kill();
await new Promise((res) => { door3.on("exit", res); setTimeout(res, 3000); });
try { rmSync(bareDir, { recursive: true, force: true }); } catch { /* a temp folder the OS will reclaim; not a check */ }
check("G11 a door copy with no stack starts, answers honestly, and stays alive",
  !door3Exited && bareReply !== null && bareText.includes("no stack to hand from") && bareText.includes("complete visit"),
  door3Exited ? `exited code ${door3.exitCode}` : JSON.stringify(bareText.slice(0, 120)));

// --- H. the ticket is not an Acta backup, by shape (parseBackup gate at app.js:459)
const ticketText = JSON.stringify(tickets[0]);
check("H1 entry-ticket carries no backup envelope (no format field)", tickets[0].format === undefined && !ticketText.includes("acta-diurna-backup") && !ticketText.includes("acta-diurna-writing"));

// --- I. the holder's page and CLI are the module, not copies that can drift
const builtViewer = spawnSync(process.execPath, [localPath(new URL("tools/build-viewer.mjs", repo)), "--stdout"], { encoding: "utf8" });
const committedViewer = readFileSync(new URL("viewer/index.html", repo), "utf8").replace(/\r\n/g, "\n");
check("I1 viewer/index.html is exactly what the generator builds from the module",
  builtViewer.status === 0 && builtViewer.stdout.replace(/\r\n/g, "\n") === committedViewer,
  builtViewer.status === 0 ? `built ${builtViewer.stdout.length} bytes vs committed ${committedViewer.length}` : (builtViewer.stderr || "").slice(0, 160));

const cli2 = spawnSync(process.execPath, [localPath(new URL("tools/check-ticket.mjs", repo)),
  localPath(new URL("scratch/tickets/entry-ticket-002.json", repo)),
  "--chain", localPath(new URL("scratch/harbour.chain.json", repo)),
  "--keys", localPath(new URL("scratch/keys-file-absent-for-this-check.json", repo))], { encoding: "utf8", cwd: localPath(repo) });
check("I2 check-ticket recognizes a scratch paper (self-consistent mode, position 2)",
  cli2.status === 0 && cli2.stdout.includes("entry: position 2"), (cli2.stdout || cli2.stderr || "").slice(0, 160));

const tamperedPath = localPath(new URL("scratch/tickets/tampered-check.json", repo));
writeFileSync(tamperedPath, readFileSync(new URL("scratch/tickets/entry-ticket-002.json", repo), "utf8").replace("L.O.R.E-Harbour", "L.O.R.E-Harbour."));
const cliBad = spawnSync(process.execPath, [localPath(new URL("tools/check-ticket.mjs", repo)),
  tamperedPath, "--chain", localPath(new URL("scratch/harbour.chain.json", repo)),
  "--keys", localPath(new URL("scratch/keys-file-absent-for-this-check.json", repo))], { encoding: "utf8", cwd: localPath(repo) });
rmSync(tamperedPath, { force: true });
check("I3 check-ticket exits 1 on an altered paper", cliBad.status === 1 && cliBad.stdout.includes("not recognised"), `exit ${cliBad.status}`);

console.log(failures === 0 ? `\nAll checks passed.${skipped ? ` (${skipped} skipped, stated above)` : ""}` : `\n${failures} check(s) failed.${skipped ? ` ${skipped} skipped.` : ""}`);
process.exit(failures === 0 ? 0 : 1);
