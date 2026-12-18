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
import TransactionDetail from "./TransactionDetail";

const supabase = vi.hoisted(() => ({ client: null as unknown }));

vi.mock("../../lib/supabase", () => ({
  getSupabase: () => supabase.client,
}));

const NOT_FOUND = /doesn't exist or was already deleted/;

const LUNCH = {
  id: "a",
  name: "Lunch",
  amount: 120,
  type: "expense",
  occurred_on: "2026-11-25",
  payment_method: "maribank",
  note: "With the team",
  bill_id: null,
  categories: { name: "Food" },
};

let requests: MockRequest[];

/** A database holding one transaction. A demo user's writes change nothing. */
function renderDetail(id: string, { demo = false } = {}) {
  let row: typeof LUNCH | null = { ...LUNCH };
  const database = mockSupabase((request) => {
    if (request.table === "categories") {
      return ok([{ id: "food", name: "Food", type: "expense" }]);
    }
    const update = callTo(request, "update")?.[1];
    const isDelete = Boolean(callTo(request, "delete"));
    if ((update || isDelete) && demo) return fail(406, "PGRST116");
    if (isDelete) {
      row = null;
      return ok({ id: "a" });
    }
    if (update && row) row = { ...row, ...(update as object) };
    return ok(callTo(request, "eq")?.[2] === "a" ? row : null);
  });
  requests = database.requests;
  supabase.client = {
    ...database.client,
    ...fakeAuth(fakeSession({ demo })),
  };

  renderApp(
    <Routes>
      <Route path="/" element={<p>Dashboard screen</p>} />
      <Route path="/transactions" element={<p>Transactions screen</p>} />
      <Route path="/transactions/:id" element={<TransactionDetail />} />
    </Routes>,
    `/transactions/${id}`,
  );
}

const button = (name: string) => screen.getByRole("button", { name });
const findButton = (name: string) => screen.findByRole("button", { name });

function select(label: string) {
  return screen.getByLabelText(label) as HTMLSelectElement;
}

/** The selectable options, without the disabled placeholder. */
function optionsOf(label: string) {
  return Array.from(select(label).options)
    .filter((option) => !option.disabled)
    .map((option) => option.text);
}

function confirmDelete() {
  fireEvent.click(button("Delete"));
  // The confirm button inside the dialog comes first in the document.
  fireEvent.click(screen.getAllByRole("button", { name: "Delete" })[0]);
}

const writes = () =>
  requests.filter((r) => callTo(r, "update") || callTo(r, "delete"));

describe("TransactionDetail", () => {
  it("says so when the transaction does not exist", async () => {
    renderDetail("missing");

    expect(await screen.findByText(NOT_FOUND)).toBeTruthy();
  });

  it("offers only the chosen type's categories when editing", async () => {
    renderDetail("a");
    fireEvent.click(await findButton("Edit"));
    expect(optionsOf("Category")).toContain("Groceries");
    expect(optionsOf("Category")).not.toContain("Salary");

    fireEvent.click(button("Income"));

    expect(optionsOf("Category")).toContain("Salary");
    expect(optionsOf("Category")).not.toContain("Groceries");
    expect(select("Category").value).toBe("");
  });

  it("saves a new payment method", async () => {
    renderDetail("a");
    fireEvent.click(await findButton("Edit"));
    expect(select("Payment method").value).toBe("maribank");

    fireEvent.change(select("Payment method"), { target: { value: "gcash" } });
    fireEvent.click(button("Save"));

    expect(await screen.findByText("GCash")).toBeTruthy();
  });

  it("does not send a blank name", async () => {
    renderDetail("a");
    fireEvent.click(await findButton("Edit"));

    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "  " },
    });
    fireEvent.click(button("Save"));

    expect(screen.getByText("Give this transaction a name")).toBeTruthy();
    expect(writes()).toEqual([]);
  });

  const DEMO_DIALOG = "Log in or create an account";

  it("asks the demo to log in or sign up as soon as Edit is clicked", async () => {
    renderDetail("a", { demo: true });

    fireEvent.click(await findButton("Edit"));

    expect(screen.getByRole("dialog", { name: DEMO_DIALOG })).toBeTruthy();
    // No edit form to fill in first.
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
    expect(writes()).toEqual([]);
  });

  it("asks the demo to log in or sign up as soon as Delete is clicked", async () => {
    renderDetail("a", { demo: true });

    fireEvent.click(await findButton("Delete"));

    expect(screen.getByRole("dialog", { name: DEMO_DIALOG })).toBeTruthy();
    // No confirmation dialog first.
    expect(screen.queryByText("Delete this transaction?")).toBeNull();
    expect(writes()).toEqual([]);
  });

  it("shows the note", async () => {
    renderDetail("a");

    expect(await screen.findByText("With the team")).toBeTruthy();
  });

  it("never shows the not found message while deleting", async () => {
    renderDetail("a");
    await findButton("Delete");
    // The message would be gone again by the time the test could look, so
    // record every node that gets added to the page along the way.
    const added: string[] = [];
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          added.push(node.textContent ?? "");
        }
      }
    });
    observer.observe(document.body, { subtree: true, childList: true });

    confirmDelete();

    expect(await screen.findByText("Transactions screen")).toBeTruthy();
    observer.disconnect();
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(added.filter((text) => NOT_FOUND.test(text))).toEqual([]);
  });
});
