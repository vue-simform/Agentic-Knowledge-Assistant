// Entry point of the backend: run this file to start the server.
import app from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";

// Safety net: when a user presses Stop (or closes the tab) mid-answer we cancel the Gemini request.
// The Google SDK then rejects an internal promise that nobody is awaiting ("Error reading from the stream").
// Node's default is to crash the whole server on that, so log it and keep serving other users instead.
process.on("unhandledRejection", (reason) => {
  console.error("[unhandledRejection]", reason?.message ?? reason);
});

// Connect to the database first, so requests never arrive before it is ready.
await connectDB();
// Start listening for HTTP requests.
app.listen(env.port, () => console.log(`[server] http://localhost:${env.port}`));
