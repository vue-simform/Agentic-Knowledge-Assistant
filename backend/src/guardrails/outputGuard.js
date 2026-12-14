// Output guard: hides emails, phone numbers and card numbers in what the user sees.
// Rules are strict on purpose, so normal numbers (revenue, prices, order counts) are left alone.
import { EMAIL } from "../langchain/tools/db/helpers.js";

// Card: 13-19 digits (spaces/dashes allowed). Only counted as a card if it passes the Luhn checksum.
const CARD = /(?<![\d-])(?:\d[ -]?){12,18}\d(?![\d-])/g;
// Phone: needs a "+country code" or clear phone formatting like 415-555-2671 / (415) 555-2671.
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
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1 && (d *= 2) > 9) d -= 9;
    sum += d;
  }
  return sum % 10 === 0;
}

// Finds every private value in the text: [{ start, end, label }], sorted, with no overlaps.
function findMatches(text) {
  const found = [];
  const add = (re, label, accept = () => true) => {
    for (const m of text.matchAll(re)) if (accept(m[0])) found.push({ start: m.index, end: m.index + m[0].length, label });
  };
  add(EMAIL, "[email hidden]");
  add(CARD, "[card hidden]", (s) => luhn(s.replace(/\D/g, "")));
  add(PHONE, "[phone hidden]");
  found.sort((a, b) => a.start - b.start || b.end - a.end);
  const result = [];
  for (const m of found) if (!result.length || m.start >= result.at(-1).end) result.push(m);
  return result;
}

// Replaces the given matches inside `text`.
const apply = (text, matches) => {
  let out = "";
  let pos = 0;
  for (const m of matches) {
    out += text.slice(pos, m.start) + m.label;
    pos = m.end;
  }
  return out + text.slice(pos);
};

/** Hides emails, phone numbers and card numbers in a finished text. */
export const redactPII = (text) => apply(text, findMatches(text));

// How many characters we hold back while streaming (longer than any phone/card number).
const HOLD = 60;

/**
 * For streaming: push() takes the next piece of text and returns the part that is safe to send.
 * The last few characters are held back, because a number may still be arriving.
 * flush() returns what is left at the end; reset() drops it (used when the text was only thinking).
 */
export function createRedactor() {
  let pending = "";
  return {
    push(text) {
      pending += text;
      const matches = findMatches(pending);
      let cut = Math.max(0, pending.length - HOLD);
      // Never cut through the middle of a number: move the cut back to where it starts.
      for (const m of matches) if (m.start < cut && cut < m.end) cut = m.start;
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
