// axios is the library we use to send HTTP requests to the backend.
import axios from "axios";

// Shared axios instance; VITE_API_URL or localhost.
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5001/api",
});

// Readable error: server message, then general message, then default.
export const errorMessage = (err) => err?.response?.data?.error || err.message || "Something went wrong";

// POST to an SSE endpoint, calls onEvent(event, data) (fetch, as axios can't stream). `signal` cancels.
export async function postStream(path, body, onEvent, signal) {
  const res = await fetch(`${apiClient.defaults.baseURL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  // Early errors (bad input, unknown conversation) arrive as normal JSON.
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
      // Event format: "event: name" then "data: {json}".
      const event = /^event: (.+)$/m.exec(raw)?.[1];
      const data = /^data: (.+)$/m.exec(raw)?.[1];
      if (event && data) onEvent(event, JSON.parse(data));
    }
  }
}
