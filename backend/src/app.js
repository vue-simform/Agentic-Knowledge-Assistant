// Express is the web framework that handles HTTP requests.
import express from "express";
// CORS lets the frontend (running on a different port) call this backend.
import cors from "cors";
import routes from "./routes/index.js";
import { errorHandler } from "./middleware/errorHandler.js";

// Create the Express application.
const app = express();

app.use(cors()); // Allow requests from other origins (e.g. the React app).
app.use(express.json({ limit: "100kb" })); // Read JSON request bodies into req.body (small limit: chat messages are short).
app.use("/api", routes); // All our API endpoints start with /api.
app.use(errorHandler); // Must be last: catches any error thrown by the routes above.

export default app;
