// Output guard: hides emails, phone and card numbers (strict, so normal numbers stay).
import { EMAIL } from "../langchain/tools/db/helpers.js";

// Card: 13-19 digits that pass the Luhn checksum.
const CARD = /(?<![\d-])(?:\d[ -]?){12,18}\d(?![\d-])/g;
// Phone: needs a +country code or clear format, e.g. 415-555-2671.
const PHONE = new RegExp(
  [
    String.raw`\+\d{1,3}(?:[ .-]?\d{2,5}){2,5}`,
    String.raw`(?:\+\d{1,3}[ .-]?)?(?:\(\d{3}\)|\d{3})[ .-]\d{3}[ .-]\d{4}`,
  ].join("|"),
  "g"
);

// Luhn checksum: real card numbers always pass it, random long numbers usually fail.
function luhn(digits) {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]); // Walk the digits from right to left.
    if (i % 2 === 1 && (d *= 2) > 9) d -= 9; // Double every second digit; if the result is 10+, subtract 9.
    sum += d;
  }
  return sum % 10 === 0; // Valid when the total ends in 0.
}

// Finds private values: [{ start, end, label }], sorted, no overlaps.
function findMatches(text) {
  const found = [];
  // Collects matches of `re`; `accept` can reject one (card checksum).
  const add = (re, label, accept = () => true) => {
    for (const m of text.matchAll(re)) if (accept(m[0])) found.push({ start: m.index, end: m.index + m[0].length, label });
  };
  add(EMAIL, "[email hidden]");
  add(CARD, "[card hidden]", (s) => luhn(s.replace(/\D/g, "")));
  add(PHONE, "[phone hidden]");
  // Sort by position (longest first), drop overlaps.
  found.sort((a, b) => a.start - b.start || b.end - a.end);
  const result = [];
  for (const m of found) if (!result.length || m.start >= result.at(-1).end) result.push(m);
  return result;
}

// Replaces the given matches inside `text`.
const apply = (text, matches) => {
  let out = "";
  let pos = 0; // Everything before this position is already copied to `out`.
  for (const m of matches) {
    out += text.slice(pos, m.start) + m.label; // Keep the text before the match, then add its label.
    pos = m.end;
  }
  return out + text.slice(pos);
};

/** Hides emails, phone numbers and card numbers in a finished text. */
export const redactPII = (text) => apply(text, findMatches(text));

// How many characters we hold back while streaming (longer than any phone/card number).
const HOLD = 60;

// Streaming: push() returns the safe part (last chars held back), flush() ends, reset() drops.
export function createRedactor() {
  let pending = ""; // Text received but not yet sent to the user.
  return {
    push(text) {
      pending += text;
      const matches = findMatches(pending);
      let cut = Math.max(0, pending.length - HOLD);
      // Never cut through the middle of a number: move the cut back to where it starts.
      for (const m of matches) if (m.start < cut && cut < m.end) cut = m.start;
      // Redact and send everything before the cut; keep the rest for the next piece.
      const safe = apply(pending.slice(0, cut), matches.filter((m) => m.end <= cut));
      pending = pending.slice(cut);
      return safe;
    },
    flush() {
      const rest = redactPII(pending);
      pending = "";
      return rest;
    },
    reset() {
      pending = "";
    },
  };
}
