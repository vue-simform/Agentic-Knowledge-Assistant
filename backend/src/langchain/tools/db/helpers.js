// Small helpers shared by the database tools (users, products, orders).

// The most rows a tool may return, so one answer never pulls in the whole collection.
export const MAX_LIMIT = 20;

// Case-insensitive "contains" regex, input escaped (prevents regex injection).
export const contains = (value) => ({
  // Escape regex special characters so they match as plain text.
  $regex: String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  $options: "i", // "i" = ignore upper/lower case.
});

// Keeps the requested number of rows between 1 and MAX_LIMIT (default is 10).
export const clampLimit = (n) => Math.min(Math.max(n ?? 10, 1), MAX_LIMIT);

// Privacy: matches anything that looks like an email address (e.g. name@example.com).
export const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

/** Replaces every email address in the text with "[email hidden]". */
export const hideEmails = (text) => text.replace(EMAIL, "[email hidden]");

// Readable JSON for the AI. Emails are always removed here, so no tool can leak one.
export const toJson = (data) => hideEmails(JSON.stringify(data, null, 2));
