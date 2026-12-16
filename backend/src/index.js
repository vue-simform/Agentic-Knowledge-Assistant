// Entry point of the backend: run this file to start the server.
import app from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";

// Cancelling a Gemini stream causes an unhandled rejection; log it instead of crashing.
process.on("unhandledRejection", (reason) => {
  console.error("[unhandledRejection]", reason?.message ?? reason);
});

// Connect to the database first, so requests never arrive before it is ready.
await connectDB();
// Start listening for HTTP requests.
app.listen(env.port, () => console.log(`[server] http://localhost:${env.port}`));
