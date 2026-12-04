export const MAX_LIMIT = 20;

/** Case-insensitive "contains" regex with user input escaped (prevents regex injection). */
export const contains = (value) => ({
  $regex: String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  $options: "i",
});

export const clampLimit = (n) => Math.min(Math.max(n ?? 10, 1), MAX_LIMIT);

export const toJson = (data) => JSON.stringify(data, null, 2);
