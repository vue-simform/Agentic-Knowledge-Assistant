// axios is the library we use to send HTTP requests to the backend.
import axios from "axios";

// One shared axios instance so every API call uses the same backend address.
// VITE_API_URL comes from the .env file; otherwise we fall back to localhost.
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5001/api",
});

// Turns any error into a readable message: prefers the server's message,
// then the general error message, then a default text.
export const errorMessage = (err) => err?.response?.data?.error || err.message || "Something went wrong";

/**
 * POST to a Server-Sent-Events endpoint and call `onEvent(event, data)` for every event.
 * (axios can't stream in the browser, so this uses fetch.) Resolves when the stream ends.
 */
// `signal` lets the caller cancel the request (used by the Stop button).
export async function postStream(path, body, onEvent, signal) {
  const res = await fetch(`${apiClient.defaults.baseURL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  // Errors found before streaming starts (bad input, unknown conversation) arrive as normal JSON.
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `Request failed (${res.status})`);
  }

  // Read the response body piece by piece as it arrives.
  const reader = res.body.getReader();
  const decoder = new TextDecoder(); // Converts raw bytes into text.
  let buffer = ""; // Text received so far that is not yet a complete event.
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break; // The server closed the stream.
    buffer += decoder.decode(value, { stream: true });
    // Events are separated by a blank line.
    let end;
    while ((end = buffer.indexOf("\n\n")) !== -1) {
      const raw = buffer.slice(0, end); // One complete event.
      buffer = buffer.slice(end + 2); // Keep the rest for the next round.
      // An event looks like: "event: token" on one line and "data: {...json...}" on the next.
      const event = /^event: (.+)$/m.exec(raw)?.[1];
      const data = /^data: (.+)$/m.exec(raw)?.[1];
      if (event && data) onEvent(event, JSON.parse(data));
    }
  }
}
