import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import { applyTheme, loadThemeChoice, resolveTheme } from "./core/preferences/theme";
import "./styles/global.css";

// Before the first render, so the page never flashes in the wrong colors.
applyTheme(resolveTheme(loadThemeChoice()));

const root = document.getElementById("root");
if (!root) throw new Error("Root element not found");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
