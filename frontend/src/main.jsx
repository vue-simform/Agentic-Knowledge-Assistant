import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./styles/index.css";

// Starting point of the frontend: puts the React app inside <div id="root"> in index.html.
// StrictMode helps find bugs during development.
// BrowserRouter enables page navigation (URLs) without full reloads.
createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
