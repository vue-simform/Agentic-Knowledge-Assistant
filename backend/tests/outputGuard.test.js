// Tests private data (email, phone, card) is hidden. Run: pnpm --filter backend test
import { test } from "node:test";
import assert from "node:assert/strict";
import { redactPII, createRedactor } from "../src/guardrails/outputGuard.js";

// Emails are replaced by a label; the text around them stays.
test("hides emails", () => {
  assert.equal(redactPII("Write to john.doe@example.com now"), "Write to [email hidden] now");
});

test("hides phone numbers in common formats", () => {
  // International and local formats, with spaces, dashes, dots or brackets.
  for (const phone of ["+1 415 555 2671", "(415) 555-2671", "415-555-2671", "415.555.2671", "+91 98765 43210", "+919876543210", "+44 20 7946 0958"]) {
    assert.equal(redactPII(`Call ${phone} today`), "Call [phone hidden] today", phone);
  }
});

test("hides real card numbers but not random long numbers", () => {
  assert.equal(redactPII("Card 4111 1111 1111 1111 ok"), "Card [card hidden] ok");
  assert.equal(redactPII("Card 4111-1111-1111-1111 ok"), "Card [card hidden] ok");
  assert.equal(redactPII("Card 4111111111111111 ok"), "Card [card hidden] ok");
  // Fails the card checksum, so it is probably not a card.
  assert.equal(redactPII("Ref 1234 5678 9012 3456"), "Ref 1234 5678 9012 3456");
});

// Revenue, prices, dates and ids must never be mistaken for private data.
test("leaves normal numbers alone", () => {
  const text = "Total revenue is 1358976 from 7 customers. 21 x 21 = 441. Price $1,299.99 on 2024-12-14. Order 6512ab34cd56ef7890123456.";
  assert.equal(redactPII(text), text);
});

// Output arrives in pieces: feed one character at a time (worst case).
test("streaming: a number split across tiny pieces is never leaked", () => {
  const text = "Reach me at +1 415 555 2671 or a.b@example.com or card 4111 1111 1111 1111. Thanks!";
  const r = createRedactor();
  let out = "";
  for (const ch of text) {
    out += r.push(ch);
    assert.doesNotMatch(out, /555|4111|example/, "leaked while streaming");
  }
  out += r.flush(); // Send the text that was still held back.
  assert.equal(out, redactPII(text));
  assert.equal(out, "Reach me at [phone hidden] or [email hidden] or card [card hidden]. Thanks!");
});

// Text without private data must come out exactly as it went in.
test("streaming: plain text comes out unchanged", () => {
  const text = "The handbook says you get 24 days of leave per year, and you can carry over 5 days.";
  const r = createRedactor();
  let out = "";
  for (let i = 0; i < text.length; i += 7) out += r.push(text.slice(i, i + 7));
  out += r.flush();
  assert.equal(out, text);
});

// If it was only "thinking" before a tool call, held-back text is dropped.
test("streaming: reset drops text held back before a tool call", () => {
  const r = createRedactor();
  r.push("Let me check, call 415 55");
  r.reset();
  assert.equal(r.flush(), "");
});
