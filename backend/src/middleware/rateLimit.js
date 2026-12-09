import rateLimit from "express-rate-limit";

// Protects our Gemini quota: by default at most 20 questions per minute per IP.
export const createChatLimiter = (limit = 20) =>
  rateLimit({
    windowMs: 60_000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "You're sending messages too quickly. Please wait a moment and try again." },
  });
