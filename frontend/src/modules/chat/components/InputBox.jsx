import { useState } from "react";

// Text box + Send button for typing a question.
export default function InputBox({ onSend, disabled }) {
  const [text, setText] = useState(""); // What the user has typed so far.
  // Runs when the form is submitted (Send click or Enter key).
  const submit = (e) => {
    e.preventDefault(); // Stop the browser from reloading the page.
    const value = text.trim();
    if (!value || disabled) return; // Ignore empty messages or while busy.
    onSend(value); // Pass the message up to the parent.
    setText(""); // Clear the box.
  };
  return (
    <form className="input-box" onSubmit={submit}>
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about your documents…" />
      {/* Button is disabled when busy or when the box is empty. */}
      <button type="submit" disabled={disabled || !text.trim()}>
        Send
      </button>
    </form>
  );
}
