// express-rate-limit counts requests per IP address and blocks the ones over the limit.
import rateLimit from "express-rate-limit";

// Protects our Gemini quota: by default at most 20 questions per minute per IP.
export const createChatLimiter = (limit = 20) =>
  rateLimit({
    windowMs: 60_000, // The time window: 60 seconds.
    limit, // Max requests allowed inside that window.
    standardHeaders: true, // Send the standard RateLimit-* headers so clients know their limit.
    legacyHeaders: false, // Skip the old X-RateLimit-* headers.
    message: { error: "You're sending messages too quickly. Please wait a moment and try again." },
  });
