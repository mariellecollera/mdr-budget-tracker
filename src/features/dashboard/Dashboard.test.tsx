import { fireEvent, screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { endOfMonth, startOfMonth, todayISO } from "../../lib/format";
import { fakeAuth, fakeSession } from "../../test/fakeAuth";
import { renderApp } from "../../test/renderApp";
import {
  callTo,
  fail,
  mockSupabase,
  ok,
  type MockRequest,
} from "../../test/supabaseMock";
import Dashboard from "./Dashboard";

const supabase = vi.hoisted(() => ({ client: null as unknown }));

vi.mock("../../lib/supabase", () => ({
  getSupabase: () => supabase.client,
}));

const row = (id: string, name: string) => ({
  id,
  name,
  amount: 100,
  type: "expense",
  occurred_on: "2026-11-14",
  payment_method: "gcash",
  note: null,
  bill_id: null,
  categories: { name: "Food" },
});

const summary = (income: number, expenses: number) => ({
  income,
  expenses,
  transaction_count: 3,
  by_category: [],
});

let requests: MockRequest[];

function renderHome({
  rows = [row("a", "Lunch")],
  month = summary(18000, 1565.75),
  allTime = summary(20000, 3565.75),
  summaryFails = false,
} = {}) {
  const database = mockSupabase((request) => {
    if (request.table === "profiles") return ok({ display_name: "Mark S." });
    if (request.table === "rpc:get_period_summary") {
      if (summaryFails) return fail(500, "XX000");
      const args = callTo(request, "rpc")?.[1] as { start?: string };
      return ok(args.start ? month : allTime);
    }
    return ok(rows);
  });
  requests = database.requests;
  supabase.client = { ...database.client, ...fakeAuth(fakeSession()) };
  return renderApp(
    <Routes>
      <Route path="/" element={<Dashboard />} />
    </Routes>,
  );
}

describe("Dashboard", () => {
  it("greets the user and shows the balance and this month's totals", async () => {
    renderHome();

    expect(await screen.findByText("Welcome back, Mark S.")).toBeTruthy();
    // Income minus expenses, over all time.
    expect(await screen.findByText("₱16,434.25")).toBeTruthy();
    expect(await screen.findByText("₱18,000.00")).toBeTruthy();
    expect(screen.getByText("₱1,565.75")).toBeTruthy();
    expect(screen.getByText("Total Income")).toBeTruthy();
    expect(screen.getByText("Total Expenses")).toBeTruthy();
  });

  it("asks for this calendar month and for all time", async () => {
    renderHome();
    await screen.findByText("₱18,000.00");

    const args = requests
      .filter((r) => r.table === "rpc:get_period_summary")
      .map((r) => callTo(r, "rpc")?.[1]);
    const today = todayISO();
    expect(args).toContainEqual({
      start: startOfMonth(today),
      end: endOfMonth(today),
    });
    expect(args).toContainEqual({});
  });

  it("shows only the five latest transactions", async () => {
    renderHome({
      rows: ["A", "B", "C", "D", "E"].map((n) => row(n, `Item ${n}`)),
    });

    expect(await screen.findByText("Item A")).toBeTruthy();
    expect(screen.getAllByRole("link", { name: /^Item/ })).toHaveLength(5);

    const list = requests.find((r) => callTo(r, "range"));
    expect(callTo(list!, "range")).toEqual(["range", 0, 4]);
    expect(
      screen.getByRole("link", { name: /View all transactions/ }),
    ).toHaveProperty("href", expect.stringMatching(/\/transactions$/));
  });

  it("explains an empty account and offers to add a transaction", async () => {
    renderHome({ rows: [], month: summary(0, 0), allTime: summary(0, 0) });

    expect(await screen.findByText("No transactions yet")).toBeTruthy();
    expect(
      screen.getAllByRole("link", { name: "+ Add Transaction" }),
    ).toHaveLength(1);
    expect((await screen.findAllByText("₱0.00")).length).toBe(3);
  });

  it("shows the empty bills card until bills exist", async () => {
    renderHome();

    expect(await screen.findByText("No bills yet")).toBeTruthy();
    expect(screen.getByRole("link", { name: "+ Add Bill" })).toBeTruthy();
    expect(screen.getByRole("link", { name: /View all bills/ })).toBeTruthy();
  });

  it("shows a retry when the totals can't load", async () => {
    renderHome({ summaryFails: true });

    expect(
      await screen.findByText(/Couldn't load your balance\./),
    ).toBeTruthy();
    expect(
      screen.getByText(/Couldn't load this month's totals\./),
    ).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Try again" })).toHaveLength(
      2,
    );
  });

  it.each([/View all bills/, /View all transactions/])(
    "scrolls to the top when %s is used",
    async (name) => {
      const scrollTo = vi.fn();
      vi.stubGlobal("scrollTo", scrollTo);
      renderHome();
      await screen.findByText("Lunch");

      fireEvent.click(screen.getByRole("link", { name }));

      expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
      vi.unstubAllGlobals();
    },
  );

  it("shows a negative balance with a minus sign", async () => {
    renderHome({ allTime: summary(100, 600) });

    expect(await screen.findByText("-₱500.00")).toBeTruthy();
  });
});
