import { fireEvent, screen, waitFor } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { fakeAuth, fakeSession } from "../../test/fakeAuth";
import { renderApp } from "../../test/renderApp";
import {
  callTo,
  fail,
  mockSupabase,
  ok,
  type MockRequest,
} from "../../test/supabaseMock";
import AddTransaction from "./AddTransaction";

const supabase = vi.hoisted(() => ({ client: null as unknown }));

vi.mock("../../lib/supabase", () => ({
  getSupabase: () => supabase.client,
}));

let requests: MockRequest[];

/** A database that refuses saves, as it does for the demo account. */
function renderAdd({ demo }: { demo: boolean }) {
  const database = mockSupabase((request) => {
    if (request.table === "categories") {
      return ok([{ id: "food", name: "Food", type: "expense" }]);
    }
    return callTo(request, "insert") ? fail(403, "42501") : ok([]);
  });
  requests = database.requests;
  supabase.client = { ...database.client, ...fakeAuth(fakeSession({ demo })) };

  renderApp(
    <Routes>
      <Route path="/" element={<p>Dashboard screen</p>} />
      <Route path="/transactions/new" element={<AddTransaction />} />
    </Routes>,
    "/transactions/new",
  );
}

async function fillAndSave() {
  fireEvent.change(await screen.findByLabelText("Name"), {
    target: { value: "Lunch" },
  });
  fireEvent.change(screen.getByLabelText("Category"), {
    target: { value: "Food" },
  });
  fireEvent.change(screen.getByLabelText("Amount"), {
    target: { value: "120" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
}

describe("AddTransaction", () => {
  it("asks the demo to log in or sign up when the save is refused", async () => {
    renderAdd({ demo: true });

    await fillAndSave();

    expect(
      await screen.findByRole("dialog", { name: "Log in or create an account" }),
    ).toBeTruthy();
    // The dialog is outside the form, but must not open "Discard".
    fireEvent.mouseDown(screen.getByRole("button", { name: "Create account" }));
    expect(screen.queryByText("Discard this transaction?")).toBeNull();
  });

  it("explains a refused save to a normal account with a message", async () => {
    renderAdd({ demo: false });

    await fillAndSave();

    expect(await screen.findByText("You can't change this item.")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() =>
      expect(requests.some((r) => callTo(r, "insert"))).toBe(true),
    );
  });
});
