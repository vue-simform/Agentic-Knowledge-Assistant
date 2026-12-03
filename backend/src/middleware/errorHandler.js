// Catches any error thrown in the app and sends a clean JSON response.
// Express knows this is an error handler because it has 4 parameters.
export function errorHandler(err, _req, res, _next) {
  console.error("[error]", err); // Log it so developers can debug.
  // Use the error's own status code if it has one, otherwise 500 (server error).
  res.status(err.status || 500).json({ error: err.message || "Internal server error" });
}
