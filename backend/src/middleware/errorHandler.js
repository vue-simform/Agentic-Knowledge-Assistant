import { friendlyError } from "../utils/friendlyError.js";

// Catches errors and sends clean JSON (4 parameters mark it as an error handler).
export function errorHandler(err, _req, res, _next) {
  console.error("[error]", err); // Log it so developers can debug.
  // Our own errors (400, 404...) keep their message; others get a safe one.
  if (err.status && err.status < 500 && err.status !== 429) return res.status(err.status).json({ error: err.message });
  const { status, message } = friendlyError(err);
  res.status(status).json({ error: message });
}
