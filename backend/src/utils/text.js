/** LangChain message content can be a string or an array of content blocks. */
export const textOf = (content) =>
  typeof content === "string"
    ? content
    : (content ?? []).map((p) => (typeof p === "string" ? p : p.text ?? "")).join("");
