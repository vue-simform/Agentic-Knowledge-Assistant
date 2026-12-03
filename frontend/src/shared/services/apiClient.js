import axios from "axios";

// One shared axios instance so every API call uses the same backend address.
// VITE_API_URL comes from the .env file; otherwise we fall back to localhost.
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5001/api",
});

// Turns any error into a readable message: prefers the server's message,
// then the general error message, then a default text.
export const errorMessage = (err) => err?.response?.data?.error || err.message || "Something went wrong";
