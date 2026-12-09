/** LangChain message content can be a string or an array of content blocks. */
// Always returns plain text, whichever of the two forms we receive.
export const textOf = (content) =>
  typeof content === "string"
    ? content // Already plain text.
    : (content ?? []) // A list of blocks: take the text of each block and join them together.
        .map((p) => (typeof p === "string" ? p : p.text ?? ""))
        .join("");
