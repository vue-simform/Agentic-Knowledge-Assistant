import { defineConfig } from "vite";
import react from "@vitejs/plugin-react"; // Adds React support to Vite.

// Vite is the dev server / build tool. The dev site runs on port 5173.
export default defineConfig({ plugins: [react()], server: { port: 5173 } });
