import { fireEvent, screen, waitFor, within } from "@testing-library/react";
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
import AddBill from "./AddBill";
import EditBill from "./EditBill";

const supabase = vi.hoisted(() => ({ client: null as unknown }));

vi.mock("../../lib/supabase", () => ({
  getSupabase: () => supabase.client,
}));

const ROW = {
  id: "b1",
  name: "Internet",
  amount: 1699,
  payment_method: "bdo",
  frequency: "monthly",
  due_day: 20,
  next_due_date: "2026-11-20",
  is_active: true,
  note: null,
  categories: { name: "Bills and utilities" },
};

let requests: MockRequest[];

function render(path: string, { demo = false, found = true } = {}) {
  const database = mockSupabase((request) => {
    if (request.table === "categories") {
      return ok([{ id: "utilities", name: "Bills and utilities", type: "expense" }]);
    }
    if (callTo(request, "insert") && demo) return fail(403, "42501");
    if (callTo(request, "maybeSingle")) return ok(found ? ROW : null);
    return ok(ROW);
  });
  requests = database.requests;
  supabase.client = { ...database.client, ...fakeAuth(fakeSession({ demo })) };
  return renderApp(
    <Routes>
      <Route path="/bills" element={<p>Bills screen</p>} />
      <Route path="/bills/new" element={<AddBill />} />
      <Route path="/bills/:id" element={<EditBill />} />
    </Routes>,
    path,
  );
}

async function fillNewBill() {
  fireEvent.change(await screen.findByLabelText("Name"), {
    target: { value: "Internet" },
  });
  fireEvent.change(screen.getByLabelText("Amount"), { target: { value: "1699" } });
  fireEvent.change(screen.getByLabelText("Frequency"), {
    target: { value: "monthly" },
  });
  fireEvent.change(screen.getByLabelText("Category"), {
    target: { value: "Bills and utilities" },
  });
  fireEvent.change(screen.getByLabelText("Payment method"), {
    target: { value: "bdo" },
  });
}

describe("Add bill", () => {
  it("lists the four frequencies and the common categories first", async () => {
    render("/bills/new");

    const frequency = await screen.findByLabelText("Frequency");
    expect(
      Array.from((frequency as HTMLSelectElement).options).map((o) => o.text),
    ).toEqual(["Select a frequency", "One-time", "Weekly", "Monthly", "Yearly"]);
    const category = screen.getByLabelText("Category") as HTMLSelectElement;
    expect(Array.from(category.options).map((o) => o.text).slice(1, 5)).toEqual([
      "Bills and utilities",
      "Subscriptions",
      "Loans and debt",
      "Food",
    ]);
    expect(screen.queryByRole("switch")).toBeNull();
  });

  it("names the fields that are missing and saves nothing", async () => {
    render("/bills/new");
    fireEvent.click(await screen.findByRole("button", { name: "Save" }));

    expect(await screen.findByText("Give this bill a name")).toBeTruthy();
    expect(screen.getByText("Pick how often it repeats")).toBeTruthy();
    expect(screen.getByText("Pick a payment method")).toBeTruthy();
    expect(requests.some((r) => callTo(r, "insert"))).toBe(false);
  });

  it("saves and returns to Bills", async () => {
    const { location } = render("/bills/new");
    await fillNewBill();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Bill added successfully!")).toBeTruthy();
    await waitFor(() => expect(location()).toBe("/bills"));
    const insert = requests.find((r) => callTo(r, "insert"))!;
    expect(callTo(insert, "insert")?.[1]).toMatchObject({
      name: "Internet",
      category_id: "utilities",
      frequency: "monthly",
    });
  });

  it("asks the demo to sign up when the save is refused", async () => {
    render("/bills/new", { demo: true });
    await fillNewBill();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(
      await screen.findByRole("dialog", { name: "Log in or create an account" }),
    ).toBeTruthy();
  });

  it("asks before discarding", async () => {
    const { location } = render("/bills/new");
    fireEvent.click(await screen.findByRole("button", { name: "Discard" }));
    expect(screen.getByText("Discard this bill?")).toBeTruthy();
    fireEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Discard" }),
    );
    await waitFor(() => expect(location()).toBe("/bills"));
  });
});

describe("Edit bill", () => {
  it("fills the form, with the active switch on", async () => {
    render("/bills/b1");

    expect(await screen.findByDisplayValue("Internet")).toBeTruthy();
    expect(screen.getByLabelText("Amount")).toHaveProperty("value", "1699");
    expect(screen.getByLabelText("Frequency")).toHaveProperty("value", "monthly");
    expect(screen.getByRole("switch")).toHaveProperty("checked", true);
  });

  it("saves a change and can switch the bill off", async () => {
    render("/bills/b1");
    fireEvent.click(await screen.findByRole("switch"));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Bill updated successfully!")).toBeTruthy();
    const update = requests.find((r) => callTo(r, "update"))!;
    expect(callTo(update, "update")?.[1]).toMatchObject({ is_active: false });
  });

  it("confirms before deleting", async () => {
    render("/bills/b1");
    fireEvent.click(await screen.findByRole("button", { name: "Delete bill" }));
    expect(requests.some((r) => callTo(r, "delete"))).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(await screen.findByText("Bill deleted successfully!")).toBeTruthy();
    expect(requests.some((r) => callTo(r, "delete"))).toBe(true);
  });

  it("says when the bill is gone", async () => {
    render("/bills/b1", { found: false });
    expect(await screen.findByText(/doesn't exist/)).toBeTruthy();
  });
});
