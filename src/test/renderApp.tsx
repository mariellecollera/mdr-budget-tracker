import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { ThemeProvider } from "../context/ThemeProvider";
import { ToastProvider } from "../context/ToastProvider";
import { AuthProvider } from "../features/auth/AuthProvider";
import { DemoPromptProvider } from "../features/auth/DemoPromptProvider";

/**
 * Renders `ui` at a path inside every provider the app uses. The test mocks
 * `lib/supabase`. `location()` is the current path and query.
 */
export function renderApp(ui: ReactNode, path = "/") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  let current = path;

  function Location() {
    const { pathname, search } = useLocation();
    current = `${pathname}${search}`;
    return null;
  }

  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <ThemeProvider>
            <ToastProvider>
              <DemoPromptProvider>
                {ui}
                <Location />
              </DemoPromptProvider>
            </ToastProvider>
          </ThemeProvider>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );

  return { queryClient, location: () => current };
}
