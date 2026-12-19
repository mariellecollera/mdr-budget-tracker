import { fireEvent, screen, waitFor } from "@testing-library/react";
import { Link, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { todayISO } from "../../lib/format";
import { fakeAuth, fakeSession } from "../../test/fakeAuth";
import { renderApp } from "../../test/renderApp";
import {
  callTo,
  mockSupabase,
  ok,
  type MockRequest,
} from "../../test/supabaseMock";
import Transactions from "./Transactions";

const supabase = vi.hoisted(() => ({ client: null as unknown }));

vi.mock("../../lib/supabase", () => ({
  getSupabase: () => supabase.client,
}));

const row = (id: string, name: string, date: string) => ({
  id,
  name,
  amount: 100,
  type: "expense",
  occurred_on: date,
  payment_method: "gcash",
  note: null,
  bill_id: id === "b" ? "rent" : null,
  categories: { name: "Food" },
});

let requests: MockRequest[];

function renderList(rows = [row("a", "Lunch", todayISO())], path = "/transactions") {
  const database = mockSupabase((request) => {
    if (request.table === "categories") {
      return ok([{ id: "food", name: "Food", type: "expense" }]);
    }
    const counting = callTo(request, "range") === undefined;
    return counting ? { ...ok(null), count: rows.length + 5 } : ok(rows);
  });
  requests = database.requests;
  supabase.client = { ...database.client, ...fakeAuth(fakeSession()) };
  return renderApp(
    <>
      <Link to="/transactions">Transactions tab</Link>
      <Routes>
        <Route path="/transactions" element={<Transactions />} />
      </Routes>
    </>,
    path,
  );
}

const lastList = () =>
  requests.filter((r) => callTo(r, "range")).slice(-1)[0];

describe("Transactions", () => {
  it("groups the list by date and marks bill payments", async () => {
    renderList([
      row("a", "Lunch", todayISO()),
      row("b", "Netflix", "2020-01-02"),
    ]);

    expect(await screen.findByText("Lunch")).toBeTruthy();
    expect(screen.getByText(/^Today/)).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Jan 2, 2020" }),
    ).toBeTruthy();
    expect(screen.getAllByRole("img", { name: "Paid from a bill" })).toHaveLength(1);
    expect(await screen.findByText("Showing 2 of 7 transactions")).toBeTruthy();
  });

  it("puts a filter in the address and in the query", async () => {
    const { location } = renderList();
    await screen.findByText("Lunch");

    fireEvent.click(screen.getByRole("button", { name: "Method" }));
    fireEvent.click(screen.getByRole("radio", { name: "BDO" }));

    expect(location()).toBe("/transactions?method=bdo");
    await waitFor(() =>
      expect(lastList().calls).toContainEqual(["eq", "payment_method", "bdo"]),
    );
    // The panel closes, and the chip shows what is chosen.
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: /^Method.*BDO/ })).toBeTruthy();
  });

  it("removes one filter from its chip", async () => {
    const { location } = renderList(
      undefined,
      "/transactions?method=bdo&category=Food",
    );
    await screen.findByText("Lunch");

    fireEvent.click(screen.getByRole("button", { name: "Remove Method filter" }));

    expect(location()).toBe("/transactions?category=Food");
  });

  it("clears the search and chips but stays on the tab", async () => {
    const { location } = renderList(
      undefined,
      "/transactions?q=lun&type=Expense&method=bdo",
    );
    await screen.findByText("Lunch");

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));

    expect(location()).toBe("/transactions?type=Expense");
    expect(
      (screen.getByLabelText("Search transactions") as HTMLInputElement).value,
    ).toBe("");
  });

  it("only offers the chosen type's categories", async () => {
    renderList(undefined, "/transactions?type=Income");
    await screen.findByText("Lunch");

    fireEvent.click(screen.getByRole("button", { name: "Category" }));

    expect(screen.getByRole("radio", { name: "Salary" })).toBeTruthy();
    expect(screen.queryByRole("radio", { name: "Groceries" })).toBeNull();
  });

  it("closes a panel with Escape and gives focus back", async () => {
    renderList();
    await screen.findByText("Lunch");
    const chip = screen.getByRole("button", { name: "Date" });
    fireEvent.click(chip);
    expect(screen.getByRole("dialog", { name: "Filter by date" })).toBeTruthy();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(chip);
  });

  it("searches after typing pauses", async () => {
    const { location } = renderList();
    await screen.findByText("Lunch");

    fireEvent.change(screen.getByLabelText("Search transactions"), {
      target: { value: "net" },
    });

    await waitFor(() => expect(location()).toBe("/transactions?q=net"));
  });

  it("empties the search box when the address drops the search", async () => {
    const { location } = renderList(undefined, "/transactions?q=net");
    await screen.findByText("Lunch");

    fireEvent.click(screen.getByRole("link", { name: "Transactions tab" }));

    const box = screen.getByLabelText("Search transactions") as HTMLInputElement;
    await waitFor(() => expect(box.value).toBe(""));
    fireEvent.click(screen.getByRole("button", { name: "Expense" }));
    expect(location()).toBe("/transactions?type=Expense");
  });

  it("starts from the filters in the address", async () => {
    renderList(undefined, "/transactions?type=Income&range=custom&from=2026-01-01");

    await screen.findByText("Lunch");

    expect(lastList().calls).toContainEqual(["gte", "occurred_on", "2026-01-01"]);
    // The chip says so, and the panel still has the date.
    fireEvent.click(screen.getByRole("button", { name: /^Date.*From/ }));
    expect((screen.getByLabelText("From") as HTMLInputElement).value).toBe("2026-01-01");
  });

  describe("custom dates", () => {
    async function openCustomDates() {
      const view = renderList(undefined, "/transactions?range=custom");
      await screen.findByText("Lunch");
      fireEvent.click(screen.getByRole("button", { name: /^Date/ }));
      return {
        ...view,
        from: screen.getByLabelText("From") as HTMLInputElement,
      };
    }

    it("waits for a whole date while it is being typed", async () => {
      const { location, from } = await openCustomDates();

      // A date field passes through years like 0002 on its way to 2026.
      fireEvent.change(from, { target: { value: "0002-10-01" } });

      expect(location()).toBe("/transactions?range=custom");
      expect(from.value).toBe("0002-10-01");

      fireEvent.change(from, { target: { value: "2026-10-01" } });

      expect(location()).toBe("/transactions?range=custom&from=2026-10-01");
    });

    it("clears a date from the address when it is emptied", async () => {
      const { location, from } = await openCustomDates();
      fireEvent.change(from, { target: { value: "2026-10-01" } });

      fireEvent.change(from, { target: { value: "" } });

      expect(location()).toBe("/transactions?range=custom");
    });

    it("opens the calendar from the icon", async () => {
      const showPicker = vi.fn();
      HTMLInputElement.prototype.showPicker = showPicker;
      await openCustomDates();

      fireEvent.click(screen.getAllByRole("button", { name: "Open calendar" })[0]);

      expect(showPicker).toHaveBeenCalledOnce();
      Reflect.deleteProperty(HTMLInputElement.prototype, "showPicker");
    });

    it("keeps To from being earlier than From", async () => {
      const { from } = await openCustomDates();
      fireEvent.change(from, { target: { value: "2026-10-01" } });

      expect((screen.getByLabelText("To") as HTMLInputElement).min).toBe("2026-10-01");
    });
  });

  it("does not offer to clear anything for a type tab alone", async () => {
    renderList();
    await screen.findByText("Lunch");

    fireEvent.click(screen.getByRole("button", { name: "Income" }));

    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
  });

  it("says when a type has no transactions", async () => {
    renderList([], "/transactions?type=Income");

    expect(
      await screen.findByText("No income transactions yet"),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
  });

  it("offers to clear filters that match nothing", async () => {
    const { location } = renderList([], "/transactions?method=bdo");

    // The empty state offers the same button as the filter row.
    const buttons = await screen.findAllByRole("button", { name: "Clear filters" });
    fireEvent.click(buttons[buttons.length - 1]);

    expect(location()).toBe("/transactions");
  });

  it("invites a first transaction when there are none", async () => {
    renderList([]);

    expect(await screen.findByText("No transactions yet")).toBeTruthy();
  });
});
