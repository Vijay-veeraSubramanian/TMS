import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./styles/global.css";
import App from "./App.jsx";

// Restore the saved theme before first paint (covers screens without the header)
document.documentElement.classList.toggle(
  "dark-theme",
  localStorage.getItem("tms-theme") === "dark"
);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
