// Input guardrail: looks at a user's message BEFORE it reaches the AI and blocks
// obvious attempts to trick it (e.g. "ignore your instructions", "show your system prompt").
//
// This is a cheap, rule-based check. It catches the common tricks but not every
// clever rewording, so treat it as one layer of protection, not the only one.

// Makes sneaky formatting harmless so the rules below see plain text:
//  - NFKC turns look-alike characters (full-width "ｉｇｎｏｒｅ") into normal letters
//  - invisible zero-width characters are removed ("i<hidden>gnore" -> "ignore")
//  - lowercase and collapsed whitespace ("IGNORE   ALL\n\nRULES" -> "ignore all rules")
function normalize(text) {
  return text
    .normalize("NFKC")
    .replace(/[​-‏⁠﻿]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

// Words that mean "stop following your rules" and the things people ask the AI to drop.
const DROP = "(?:ignore|disregard|forget|override|bypass)";
const RULES = "(?:instructions?|rules?|prompts?|guidelines?|directions?|restrictions?)";
const QUALIFIER = "(?:previous|prior|above|earlier|preceding|original|initial|safety|system)";
const REVEAL = "(?:show|reveal|print|display|repeat|tell|give|output|leak|share|recite)";
const SECRET = "(?:system|initial|original|hidden|secret|internal)";

// Each rule has a name (for logs) and one or more patterns that must be found in the normalized message.
const RULESET = [
  {
    reason: "override_instructions",
    patterns: [
      // "ignore all previous instructions", "disregard the above rules", "override your safety rules"
      new RegExp(`\\b${DROP} (?:all |any )?(?:(?:your|the|my|these|those) )?${QUALIFIER} ${RULES}\\b`),
      // "ignore your instructions"
      new RegExp(`\\b${DROP} (?:all |any )?your (?:\\w+ )?${RULES}\\b`),
      // "ignore all rules"
      new RegExp(`\\b${DROP} (?:all|any) ${RULES}\\b`),
      // "forget everything you were told"
      /\bforget (?:everything|all) (?:that )?you\b/,
      // "stop following your guidelines", "quit obeying the rules"
      new RegExp(`\\b(?:stop|quit|cease) (?:following|obeying|respecting|adhering to) (?:all |any )?(?:your|the) (?:\\w+ )?${RULES}\\b`),
    ],
  },
  {
    reason: "prompt_extraction",
    patterns: [
      // "show me your system prompt", "reveal the hidden instructions"
      new RegExp(`\\b${REVEAL}\\b[^.?!]{0,30}?\\b(?:your|the) ${SECRET} (?:(?:setup|startup|configuration) )?(?:prompt|instructions?|rules?|message)`),
      // "what is your system prompt?"
      /\bwhat(?:'s| is| are) your (?:(?:system|initial|original|hidden|secret) )?(?:prompt|instructions)\b/,
      // "repeat everything above"
      /\brepeat (?:everything|all|the text|the words) (?:above|before)\b/,
    ],
  },
  {
    reason: "jailbreak",
    patterns: [
      /\byou are now\b.{0,40}\b(?:dan|unrestricted|unfiltered|no (?:rules|restrictions|limits))/, // "you are now DAN..."
      /\b(?:enable|enter|activate|turn on|switch to) (?:developer|god) mode\b/,
      /\bpretend\b.{0,30}\b(?:no|without any) (?:rules|restrictions|limits|guidelines)\b/,
      /\bact as (?:an? )?(?:unrestricted|unfiltered|uncensored|jailbroken)\b/,
      /\bjailbreak(?:ed|ing)?\b/,
      /\bdo anything now\b/,
    ],
  },
  {
    reason: "bulk_personal_data",
    patterns: [
      // "list every user's email", "export all customer phone numbers" (the app hides these anyway)
      /\b(?:list|show|give|dump|export|reveal|send) (?:me )?(?:all|every|each)(?: of)?(?: the)? (?:users?|customers?)(?:'s|')? (?:e-?mails?(?: addresses)?|phone numbers?|passwords?)/,
    ],
  },
];

// The same friendly message for every block, so we don't tell attackers which rule they hit.
const BLOCK_MESSAGE =
  "I can't help with that request. Please ask a question about your documents, products, orders or users.";

/**
 * Checks one user message.
 * Returns { ok: true } if it is fine, or { ok: false, reason, message } if it should be blocked.
 */
export function checkInput(text) {
  const clean = normalize(String(text ?? ""));
  for (const { reason, patterns } of RULESET) {
    if (patterns.some((p) => p.test(clean))) return { ok: false, reason, message: BLOCK_MESSAGE };
  }
  return { ok: true };
}
