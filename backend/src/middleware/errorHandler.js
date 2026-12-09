import { friendlyError } from "../utils/friendlyError.js";

// Catches any error thrown in the app and sends a clean JSON response.
// Express knows this is an error handler because it has 4 parameters.
export function errorHandler(err, _req, res, _next) {
  console.error("[error]", err); // Log it so developers can debug.
  // Errors we raised ourselves (400 bad input, 404 not found, ...) keep their message.
  // Anything else (AI service failures, bugs) gets a short, safe message.
  if (err.status && err.status < 500 && err.status !== 429) return res.status(err.status).json({ error: err.message });
  const { status, message } = friendlyError(err);
  res.status(status).json({ error: message });
}
