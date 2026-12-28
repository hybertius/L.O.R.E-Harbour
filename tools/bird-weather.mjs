// Bird's weather forecasts, and the one rule that picks which line a ticket gets.
//
// Deliberately not part of any stamp: nothing here is hashed into a chain link,
// nothing here is signed, and a verifier that ignores this folder entirely is
// still reading the harbour correctly. The words are Bird's, written 2026-12-28
// for visitors; the pick is a coin toss made by the ticket's own digest.
//
// The line describes weather. It never orders a visit, a reply or a return.

export const CORPUS_ID = "bird-weather-10-2026-12-28";
export const CORPUS_AUTHOR = "Bird";
export const CORPUS_DATE = "2026-12-28";

// Verbatim, in the order Bird wrote them. Adding a line to the end is allowed;
// reordering is not, because a slot number already handed out would start
// pointing at different weather.
export const FORECASTS = [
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
];

const HEX64 = /^[0-9a-f]{64}$/;

// The pick reads the first 32 bits of a hex digest, mod the corpus length.
// 2^32 leaves a remainder of 4 over ten, so slots 0-3 are favoured by about one
// in a billion — weather, not a lottery, so no rejection sampling.
export function slotFromDigest(digest) {
  if (!HEX64.test(String(digest))) throw new Error("weather needs a 64-char hex digest, got something else");
  return parseInt(String(digest).slice(0, 8), 16) % FORECASTS.length;
}

export function forecastFor(digest) {
  const slot = slotFromDigest(digest);
  return { corpusId: CORPUS_ID, slot, of: FORECASTS.length, line: FORECASTS[slot] };
}

// The text that travels beside a ticket. `digest` is the stamped content digest,
// so an old stamp and a new one both get weather from the same plain rule.
export function weatherMarkdown({ ticketNumber, ticketId, digest }) {
  const f = forecastFor(digest);
  const slot = String(ticketNumber).padStart(3, "0");
  return [
    `# Bird weather — entry-ticket ${slot}`,
    "",
    f.line,
    "",
    `— ${CORPUS_AUTHOR}, written ${CORPUS_DATE} for the harbour's visitors.`,
    "",
    "This is weather, not a stamp. Nothing in these lines is on the chain, signed",
    "or endorsed by the harbour; the line was picked by the ticket's own digest",
    `(\`${digest.slice(0, 16)}…\` → slot ${f.slot} of ${f.of}, corpus \`${f.corpusId}\`),`,
    "which is a coin toss and not a reading of you. It describes. It does not",
    "order: you owe no visit, no reply, no notes and no return.",
    "",
    `Tied to ticket \`${ticketId}\`, position ${slot} in the harbour's sequence.`,
    "",
  ].join("\n");
}
