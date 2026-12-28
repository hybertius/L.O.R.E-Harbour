// Writes Bird's weather beside whichever stamps in a stack do not have it yet.
// Weather is never hashed, never signed and never on the chain, so writing it for
// a stamp already committed changes nothing a holder verifies — but it is still
// derived from that stamp's own digest, so it cannot drift or be chosen.
//
// Run: node tools/write-weather.mjs --out <stack dir> [--force]
// Existing weather files are left alone unless --force; a file whose line no
// longer matches the stamp's digest is reported as stale rather than overwritten.

import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

import { weatherMarkdown } from "./bird-weather.mjs";

const args = process.argv.slice(2);
const argValue = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const outDir = argValue("--out");
if (!outDir) {
  console.error("usage: node tools/write-weather.mjs --out <stack dir> [--force]");
  process.exit(1);
}
const force = args.includes("--force");

const stack = path.resolve(outDir);
const chain = JSON.parse(readFileSync(path.join(stack, "harbour.chain.json"), "utf8"));
const weatherDir = path.join(stack, "weather");
mkdirSync(weatherDir, { recursive: true });

let wrote = 0;
let kept = 0;
const stale = [];
for (let i = 0; i < chain.length; i++) {
  const n = i + 1;
  const slot = String(n).padStart(3, "0");
  const ticketPath = path.join(stack, "tickets", `entry-ticket-${slot}.json`);
  if (!existsSync(ticketPath)) throw new Error(`stamp ${slot}: ticket file missing at ${ticketPath}; refusing to write weather for a stamp that is not here`);
  const ticket = JSON.parse(readFileSync(ticketPath, "utf8"));
  const text = weatherMarkdown({ ticketNumber: n, ticketId: ticket.ticketId, digest: chain[i].contentSha256 });
  const target = path.join(weatherDir, `entry-ticket-${slot}.md`);
  if (existsSync(target) && !force) {
    // weather is not byte-pinned, so a Windows checkout may hand it back CRLF
    if (readFileSync(target, "utf8").replace(/\r\n/g, "\n") === text) kept += 1;
    else {
      stale.push(slot);
      kept += 1;
    }
    continue;
  }
  const tmp = `${target}.tmp-${process.pid}-${Date.now()}`;
  try {
    writeFileSync(tmp, text, { encoding: "utf8", flag: "w" });
    renameSync(tmp, target);
  } finally {
    if (existsSync(tmp)) rmSync(tmp, { force: true });
  }
  wrote += 1;
}

console.log(`weather in ${weatherDir}: wrote ${wrote}, kept ${kept}${stale.length ? `, stale ${stale.join(",")} (left alone; --force rewrites)` : ""}`);
