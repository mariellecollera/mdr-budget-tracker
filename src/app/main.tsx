import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "../index.css";
import App from "./App";
import { QueryProvider } from "./QueryProvider";
import { ThemeProvider } from "../context/ThemeProvider";
import { ToastProvider } from "../context/ToastProvider";
import { AuthProvider } from "../features/auth/AuthProvider";
import { DemoPromptProvider } from "../features/auth/DemoPromptProvider";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryProvider>
      <BrowserRouter>
        <AuthProvider>
          <ThemeProvider>
            <ToastProvider>
              <DemoPromptProvider>
                <App />
              </DemoPromptProvider>
            </ToastProvider>
          </ThemeProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryProvider>
  </StrictMode>,
);
