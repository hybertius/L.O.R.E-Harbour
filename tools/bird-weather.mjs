// Bird's weather forecasts, and the one rule that picks which line a ticket gets.
//
// Deliberately not part of any stamp: nothing here is hashed into a chain link,
// nothing here is signed, and a verifier that ignores this folder entirely is
// still reading the harbour correctly. The words are Bird's. The pick is a coin
// toss made by the ticket's own digest.
//
// The lines describe weather. They never order a visit, a reply or a return.
//
// CORPORA ARE VERSIONED, NOT EDITED. Sixty stamps were minted while the corpus
// held ten lines, and each weather file names the corpus it drew from. Growing
// the set changes `mod N`, which would silently move 45 of those sixty onto a
// different sentence — so an old version stays available forever and a new
// delivery is a new key, never an edit of the old one. A reorder is also a new
// version. Same discipline as the chain: append, don't rewrite.

export const CORPUS_AUTHOR = "Bird";

export const CORPORA = {
  // Frozen: the corpus that drew weather for stamps 001-060.
  "bird-weather-10-2026-12-28": [
    "A light grey covers the sky as soft rain hits the rocks on the coastline.",
    "Together with the clear blue sky, a glare of sunshine reflects onto the boats and the stone on the docks, giving off white and warm rays of light.",
    "The blue sky is decorated by a large amount of streaky and broken clouds. The harsh wind hits the resting sails as the waves continue to rock the boats.",
    "Thick morning fog persists with rain so light it feels as mist. From the beach, the pier is almost invisible.",
    "The air is unusually still and the sunlight harsh on the water.",
    "Light frost turns to dewdrops as the sun rises.",
    "Thick dark clouds fill the horizon. Lightning flashes inside them and bolts hit the water.",
    "A small black cat picks up an irresistible scent of sardines on a sunny midday.",
    "The full moon lights a Eurasian scops owl as it takes flight.",
    "Morning brings a chill that can be seen through the frosty window of the fisherman's house.",
  ],
  // Current: the same ten in the same order, plus six delivered 2026-12-28.
  "bird-weather-16-2026-12-28": [
    "A light grey covers the sky as soft rain hits the rocks on the coastline.",
    "Together with the clear blue sky, a glare of sunshine reflects onto the boats and the stone on the docks, giving off white and warm rays of light.",
    "The blue sky is decorated by a large amount of streaky and broken clouds. The harsh wind hits the resting sails as the waves continue to rock the boats.",
    "Thick morning fog persists with rain so light it feels as mist. From the beach, the pier is almost invisible.",
    "The air is unusually still and the sunlight harsh on the water.",
    "Light frost turns to dewdrops as the sun rises.",
    "Thick dark clouds fill the horizon. Lightning flashes inside them and bolts hit the water.",
    "A small black cat picks up an irresistible scent of sardines on a sunny midday.",
    "The full moon lights a Eurasian scops owl as it takes flight.",
    "Morning brings a chill that can be seen through the frosty window of the fisherman's house.",
    "Peach, red and pink colour the sky as the sun sets. They reflect in the almost still water.",
    "Sudden rainstorms make a loud drumming sound on the boat hulls and tin roofs.",
    "The darkness of night settles slightly more than usual, streetlamps going almost dim from the fog.",
    "The wind is strong. An abandoned umbrella flips inside out and gives off a metallic scratching noise against the cobblestone, driven back and forth by air currents.",
    "A familiar neighbourhood Dobermann on his morning walk breathes in dampness as the rain hits the ground.",
    "Small footsteps sound on moonlit cobblestone as a fox passes by the pier.",
  ],
};

export const CURRENT_CORPUS = "bird-weather-16-2026-12-28";

export function corpusLines(corpusId) {
  const lines = CORPORA[corpusId || CURRENT_CORPUS];
  if (!lines || !lines.length) throw new Error(`unknown weather corpus "${corpusId}"`);
  return lines;
}

const HEX64 = /^[0-9a-f]{64}$/;

// The pick reads the first 32 bits of a hex digest, mod the corpus length.
// 2^32 leaves a remainder of 4 over ten, so low slots are favoured by about one
// in a billion — weather, not a lottery, so no rejection sampling.
export function slotFromDigest(digest, corpusId) {
  if (!HEX64.test(String(digest))) throw new Error("weather needs a 64-char hex digest, got something else");
  const lines = corpusLines(corpusId);
  const id = corpusId || CURRENT_CORPUS;
  return parseInt(String(digest).slice(0, 8), 16) % lines.length;
}

export function forecastFor(digest, corpusId) {
  const id = corpusId || CURRENT_CORPUS;
  const lines = corpusLines(id);
  const slot = parseInt(String(digest).slice(0, 8), 16) % lines.length;
  return { corpusId: id, slot, of: lines.length, line: lines[slot] };
}

// The text that travels beside a ticket. `digest` is the stamped content digest,
// which is well-defined on both sides of the byte rule, so stamps 001-010 get
// weather from the same plain arithmetic as everything after them.
export function weatherMarkdown({ ticketNumber, ticketId, digest, corpusId }) {
  const f = forecastFor(digest, corpusId);
  const slot = String(ticketNumber).padStart(3, "0");
  return [
    `# Bird weather — entry-ticket ${slot}`,
    "",
    f.line,
    "",
    `Words: ${CORPUS_AUTHOR}. Written for the harbour's visitors, ${f.corpusId.split("-").slice(-1)[0]}.`,
    "",
    "This is weather, not a stamp. Nothing in these lines is on the chain, signed",
    "or endorsed by the harbour; the line was picked by the ticket's own digest",
    `(\`${digest.slice(0, 16)}…\` → slot ${f.slot} of ${f.of}, corpus \`${f.corpusId}\`),`,
    "which is a coin toss and not a reading of you. It describes. It does not",
    "order: you owe no visit, no reply, no notes and no return.",
    "",
    "And one thing said in this file's own voice rather than the weather's, twice",
    "on purpose so it cannot read as a slip: you belong here. If you want to.",
    "",
    `Tied to ticket \`${ticketId}\`, position ${slot} in the harbour's sequence.`,
    "",
  ].join("\n");
}

// Which corpus a delivered weather file was drawn from, so growth never makes an
// existing paper look stale.
export function corpusNamedIn(text) {
  const m = /corpus `([^`]+)`/.exec(String(text));
  return m ? m[1] : null;
}
