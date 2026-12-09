import { useRef, useState } from "react";

// Message box + Send button. Enter sends, Shift+Enter adds a new line.
const MAX_LENGTH = 4000; // same limit as the backend

export default function InputBox({ onSend, onStop, loading }) {
  const [text, setText] = useState(""); // What the user has typed so far.
  const ref = useRef(null); // Direct access to the <textarea> element (needed to resize it).

  // Grow the textarea with its content (up to a max height).
  const resize = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto"; // Reset first, so the box can also shrink.
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`; // Fit the content, but never taller than 160px.
  };

  // Sends the message (runs on button click or when Enter is pressed).
  const submit = (e) => {
    e?.preventDefault(); // Stop the browser from reloading the page.
    const value = text.trim();
    if (!value || loading) return; // Ignore empty messages or while busy.
    onSend(value); // Pass the message up to the parent.
    setText(""); // Clear the box.
    requestAnimationFrame(resize); // Shrink the box back once the text is cleared.
  };

  // Enter sends the message; Shift+Enter keeps its normal behaviour (a new line).
  // isComposing is true while typing with an IME (e.g. Japanese), where Enter confirms a character instead.
  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
  };

  return (
    <form onSubmit={submit} className="border-t border-slate-200 bg-white p-3 sm:p-4">
      <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-slate-300 bg-white p-2 shadow-sm transition focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-100">
        <textarea
          ref={ref}
          rows={1}
          maxLength={MAX_LENGTH}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            resize();
          }}
          onKeyDown={onKeyDown}
          placeholder="Ask about your documents, data, or the web…"
          className="max-h-40 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-slate-400"
        />
        {/* While the agent is answering this becomes a Stop button. */}
        {loading ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop generating"
            title="Stop generating"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-white transition hover:bg-slate-900"
          >
            <span className="h-3 w-3 rounded-sm bg-white" />
          </button>
        ) : (
          // The Send button is disabled while the box is empty.
          <button
            type="submit"
            disabled={!text.trim()}
            aria-label="Send message"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </button>
        )}
      </div>
      <p className="mt-2 text-center text-[11px] text-slate-400">
        Enter to send · Shift+Enter for a new line
        {/* Show a character counter only when the user is close to the limit (80%). */}
        {text.length > MAX_LENGTH * 0.8 && ` · ${text.length}/${MAX_LENGTH}`}
      </p>
    </form>
  );
}
