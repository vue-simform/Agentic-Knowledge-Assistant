// Prepares outside text (documents, web) so the AI reads it as data, never as orders.
import { checkInput } from "./inputGuard.js";

// Marks where a sentence was removed.
const REMOVED_NOTE = "[removed: this sentence looked like an instruction to the AI]";

// Matches <untrusted_data> tags written inside the content.
const FORGED_TAG = /<\s*\/?\s*untrusted_data\b[^>]*>?/gi;

// Removes sentences that give the AI orders (uses the input guard rules); rest is unchanged.
function removeInstructions(text) {
  let removed = 0;
  // Brackets keep the separators, so other text stays identical.
  const parts = text.split(/((?<=[.!?])\s+|\n{2,})/).map((part, i) => {
    if (i % 2 === 1 || checkInput(part).ok) return part; // odd positions are separators
    removed++;
    return REMOVED_NOTE;
  });
  return { text: parts.join(""), removed };
}

// Cleans outside text and wraps it in <untrusted_data> tags the AI must never obey.
export function wrapUntrusted(source, text) {
  const { text: cleaned, removed } = removeInstructions(String(text));
  if (removed) console.warn(`[guardrail] removed ${removed} suspicious sentence(s) from ${source} content`);
  const safe = cleaned.replace(FORGED_TAG, "[tag removed]");
  return `<untrusted_data source="${source}">\n${safe}\n</untrusted_data>`;
}

// Removes the wrapper tags (for the UI preview).
export const stripWrapper = (text) =>
  text.replace(/^<untrusted_data source="[^"]*">\n/, "").replace(/\n<\/untrusted_data>$/, "");
