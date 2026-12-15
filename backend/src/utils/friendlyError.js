// Turns raw errors (often long Google/LangChain messages) into short messages a user can act on.
// Returns { status, message }.
export function friendlyError(err) {
  // Join the status code and message into one lowercase string, so we can search it for keywords.
  const raw = `${err?.status ?? ""} ${err?.message ?? ""}`.toLowerCase();
  // Small helper: true if the error text contains ANY of the given words.
  const has = (...words) => words.some((w) => raw.includes(w));

  // Guardrail: the AI used up its allowed number of steps for one question (see guardrails/limits.js).
  if (err?.name === "ModelCallLimitMiddlewareError" || err?.name === "ToolCallLimitExceededError")
    return { status: 422, message: "This question needed too many steps, so I stopped. Please try a simpler or more specific question." };
  // Guardrail: the question took longer than the time limit.
  if (err?.name === "TimeoutError")
    return { status: 504, message: "This is taking too long, so I stopped. Please try a simpler question or try again." };

  // Too many requests, or the usage quota is used up.
  if (has("429", "quota", "rate limit", "resource_exhausted", "too many requests"))
    return { status: 429, message: "The AI service is busy or its usage limit was reached. Please wait a minute and try again." };
  // The API key is missing, wrong or not allowed.
  if (has("api key", "api_key", "permission_denied", "401", "403"))
    return { status: 502, message: "The AI service rejected our credentials. Please check the server's API key." };
  // The AI service is down or overloaded.
  if (has("503", "unavailable", "overloaded"))
    return { status: 503, message: "The AI service is temporarily unavailable. Please try again in a moment." };
  // Network problems or the request took too long.
  if (has("timeout", "timed out", "etimedout", "fetch failed", "econnreset", "enotfound"))
    return { status: 504, message: "Could not reach the AI service (network problem or timeout). Please try again." };
  // The AI's safety filter refused to answer.
  if (has("safety", "blocked"))
    return { status: 422, message: "The AI service declined to answer that request. Try rephrasing it." };

  // Anything we don't recognise gets a generic message.
  return { status: 500, message: "Something went wrong while generating the answer. Please try again." };
}
