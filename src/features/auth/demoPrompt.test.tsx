import { fireEvent, screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeAuth, fakeSession } from "../../test/fakeAuth";
import { renderApp } from "../../test/renderApp";
import RequireAuth from "./RequireAuth";
import { useDemoPrompt } from "./useDemoPrompt";

const supabase = vi.hoisted(() => ({ client: null as unknown }));

vi.mock("../../lib/supabase", () => ({
  getSupabase: () => supabase.client,
}));

let fake: ReturnType<typeof fakeAuth>;

function Page() {
  const { promptSignUp } = useDemoPrompt();
  return (
    <button type="button" onClick={promptSignUp}>
      Try to save
    </button>
  );
}

function renderPage() {
  fake = fakeAuth(fakeSession({ demo: true }));
  supabase.client = fake;
  return renderApp(
    <Routes>
      <Route path="/login" element={<p>Log in screen</p>} />
      <Route path="/signup" element={<p>Sign up screen</p>} />
      <Route element={<RequireAuth />}>
        <Route path="/" element={<Page />} />
      </Route>
    </Routes>,
  );
}

const DIALOG = "Log in or create an account";

async function open() {
  fireEvent.click(await screen.findByRole("button", { name: "Try to save" }));
}

beforeEach(() => vi.clearAllMocks());

describe("the demo dialog", () => {
  it("offers to log in or create an account", async () => {
    renderPage();

    await open();

    expect(screen.getByRole("dialog", { name: DIALOG })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Log in" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Create account" })).toBeTruthy();
  });

  it.each([
    ["Log in", "Log in screen"],
    ["Create account", "Sign up screen"],
  ])("leaves the demo when %s is chosen", async (button, destination) => {
    renderPage();
    await open();

    fireEvent.click(screen.getByRole("button", { name: button }));

    expect(await screen.findByText(destination)).toBeTruthy();
    expect(fake.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it.each([
    ["Close", () => fireEvent.click(screen.getByRole("button", { name: "Close" }))],
    ["Escape", () => fireEvent.keyDown(document, { key: "Escape" })],
  ])("closes with %s and stays in the demo", async (_name, close) => {
    renderPage();
    await open();

    close();

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(fake.auth.signOut).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Try to save" })).toBeTruthy();
  });

  it("gives focus back to the button that opened it", async () => {
    renderPage();
    const opener = await screen.findByRole("button", { name: "Try to save" });
    opener.focus();
    fireEvent.click(opener);

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    await waitFor(() => expect(document.activeElement).toBe(opener));
  });
});
