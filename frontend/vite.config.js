import { defineConfig } from "vite";
import react from "@vitejs/plugin-react"; // Adds React support to Vite.
import tailwindcss from "@tailwindcss/vite"; // Tailwind CSS v4 plugin (no config file needed).

// Vite is the dev server / build tool. The dev site runs on port 5173.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
});
