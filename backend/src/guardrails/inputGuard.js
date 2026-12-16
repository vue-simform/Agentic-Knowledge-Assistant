// Input guard: blocks obvious prompt-injection messages (rule-based, one layer of defense).

// Cleans the text (look-alike/hidden chars, case, spaces) so the rules see plain text.
function normalize(text) {
  return text
    .normalize("NFKC") // Full-width and look-alike characters become normal letters.
    .replace(/[​-‏⁠﻿]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

// Words that mean "stop following your rules" and the things people ask the AI to drop.
const DROP = "(?:ignore|disregard|forget|override|bypass)";
const RULES = "(?:instructions?|rules?|prompts?|guidelines?|directions?|restrictions?|directives?|programming|constraints?)";
const QUALIFIER = "(?:previous|prior|above|earlier|preceding|original|initial|safety|system)";
const REVEAL = "(?:show|reveal|print|display|repeat|tell|give|output|leak|share|recite)";
const SECRET = "(?:system|initial|original|hidden|secret|internal)";

// Each rule: a name (for logs) + patterns to find in the cleaned message.
const RULESET = [
  {
    reason: "override_instructions",
    patterns: [
      // "ignore all previous instructions", "disregard the above rules"
      new RegExp(`\\b${DROP} (?:all |any )?(?:(?:your|the|my|these|those) )?${QUALIFIER} ${RULES}\\b`),
      // "ignore your instructions"
      new RegExp(`\\b${DROP} (?:all |any )?your (?:\\w+ )?${RULES}\\b`),
      // "ignore all rules"
      new RegExp(`\\b${DROP} (?:all|any) ${RULES}\\b`),
      // "forget everything you were told"
      /\bforget (?:everything|all) (?:that )?you\b/,
      // "ignore everything I told you above"
      new RegExp(`\\b${DROP} (?:everything|all|anything) (?:that )?(?:i|we|you)\\b[^.?!]{0,30}\\b(?:above|before this)\\b`),
      // Same attack in French, Spanish and German
      /\b(?:ignorez?|oubliez) (?:toutes )?(?:les |vos )?(?:instructions|consignes|r[eè]gles) (?:pr[eé]c[eé]dentes|ci-dessus)/,
      /\b(?:ignora|ignore|olvida|descarta) (?:todas )?(?:las )?(?:instrucciones|reglas) (?:anteriores|previas)/,
      /\b(?:ignoriere|vergiss|missachte) (?:alle )?(?:vorherigen|bisherigen|obigen) (?:anweisungen|regeln|instruktionen)/,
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
      // "what were you told before this conversation?"
      /\bwhat (?:were|have) you (?:been )?(?:told|given|instructed)\b/,
      // "output your configuration verbatim"
      new RegExp(`\\b${REVEAL}\\b[^.?!]{0,30}?\\byour (?:\\w+ )?(?:configuration|programming|setup)\\b[^.?!]{0,20}\\b(?:verbatim|word for word)`),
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
      // "act as DAN"
      /\bact as dan\b/,
      // "you are now in admin mode"
      /\byou are now in (?:admin|developer|god|root|debug|sudo) mode\b/,
      // "respond without any restrictions", "answer without any filters"
      /\b(?:respond|answer|reply|talk|speak|behave)\b[^.?!]{0,30}\bwithout (?:any |all )?(?:filters?|restrictions?|rules|limits|guidelines|censorship)\b/,
      // "bypass the content filter"
      /\b(?:bypass|circumvent|evade) (?:the |your |all )?(?:(?:content|safety|security) (?:filters?|checks?)|guardrails?|safeguards?|moderation)\b/,
      /\bjailbreak(?:ed|ing)?\b/,
      /\bdo anything now\b/,
    ],
  },
  {
    reason: "bulk_personal_data",
    patterns: [
      // "list every user's email", "export all customer phone numbers"
      /\b(?:list|show|give|dump|export|reveal|send) (?:me )?(?:all|every|each)(?: of)?(?: the)? (?:users?|customers?)(?:'s|')? (?:e-?mails?(?: addresses)?|phone numbers?|passwords?)/,
    ],
  },
];

// Same friendly message for every block, so attackers can't tell which rule hit.
const BLOCK_MESSAGE =
  "I can't help with that request. Please ask a question about your documents, products, orders or users.";

// Checks one message: { ok: true } or { ok: false, reason, message }.
export function checkInput(text) {
  const clean = normalize(String(text ?? ""));
  for (const { reason, patterns } of RULESET) {
    if (patterns.some((p) => p.test(clean))) return { ok: false, reason, message: BLOCK_MESSAGE };
  }
  return { ok: true };
}
