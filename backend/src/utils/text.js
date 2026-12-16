// LangChain content can be a string or blocks; always returns plain text.
export const textOf = (content) =>
  typeof content === "string"
    ? content // Already plain text.
    : (content ?? []) // A list of blocks: take the text of each block and join them together.
        .map((p) => (typeof p === "string" ? p : p.text ?? ""))
        .join("");
