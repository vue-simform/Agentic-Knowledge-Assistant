// Turns raw errors (often long Google/LangChain messages) into short messages a user can act on.
// Returns { status, message }.
export function friendlyError(err) {
  const raw = `${err?.status ?? ""} ${err?.message ?? ""}`.toLowerCase();
  const has = (...words) => words.some((w) => raw.includes(w));

  if (has("429", "quota", "rate limit", "resource_exhausted", "too many requests"))
    return { status: 429, message: "The AI service is busy or its usage limit was reached. Please wait a minute and try again." };
  if (has("api key", "api_key", "permission_denied", "401", "403"))
    return { status: 502, message: "The AI service rejected our credentials. Please check the server's API key." };
  if (has("503", "unavailable", "overloaded"))
    return { status: 503, message: "The AI service is temporarily unavailable. Please try again in a moment." };
  if (has("timeout", "timed out", "etimedout", "fetch failed", "econnreset", "enotfound"))
    return { status: 504, message: "Could not reach the AI service (network problem or timeout). Please try again." };
  if (has("safety", "blocked"))
    return { status: 422, message: "The AI service declined to answer that request. Try rephrasing it." };

  return { status: 500, message: "Something went wrong while generating the answer. Please try again." };
}
