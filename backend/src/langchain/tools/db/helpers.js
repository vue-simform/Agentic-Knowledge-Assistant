// Small helpers shared by the database tools (users, products, orders).

// The most rows a tool may return, so one answer never pulls in the whole collection.
export const MAX_LIMIT = 20;

/** Case-insensitive "contains" regex with user input escaped (prevents regex injection). */
export const contains = (value) => ({
  // Put a backslash before special regex characters (. * + ? etc.) so they are matched as plain text.
  $regex: String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  $options: "i", // "i" = ignore upper/lower case.
});

// Keeps the requested number of rows between 1 and MAX_LIMIT (default is 10).
export const clampLimit = (n) => Math.min(Math.max(n ?? 10, 1), MAX_LIMIT);

// Privacy: matches anything that looks like an email address (e.g. name@example.com).
export const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

/** Replaces every email address in the text with "[email hidden]". */
export const hideEmails = (text) => text.replace(EMAIL, "[email hidden]");

// Converts data to readable JSON text (2-space indent) for the AI to read.
// Emails are always removed here, so a tool can never hand one to the AI by accident,
// even if someone adds a new tool later and forgets to leave the field out.
export const toJson = (data) => hideEmails(JSON.stringify(data, null, 2));
