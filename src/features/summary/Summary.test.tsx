import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderApp } from "../../test/renderApp";
import { fakeAuth, fakeSession } from "../../test/fakeAuth";
import { mockSupabase, ok } from "../../test/supabaseMock";
import Summary from "./Summary";

const supabase = vi.hoisted(() => ({ client: null as unknown }));

vi.mock("../../lib/supabase", () => ({
  getSupabase: () => supabase.client,
}));

const transactions = [
  { date: "2026-11-25", type: "expense", amount: 100 },
  { date: "2026-11-23", type: "expense", amount: 40 },
  { date: "2026-11-25", type: "income", amount: 500 },
  { date: "2026-10-31", type: "expense", amount: 999 },
];

/** Adds up the rows in a period, as get_period_summary does. */
function summarize({ start, end }: { start: string; end: string }) {
  const rows = transactions.filter((t) => t.date >= start && t.date <= end);
  const total = (type: string) =>
    rows
      .filter((t) => t.type === type)
      .reduce((sum, t) => sum + t.amount, 0);
  const expenses = total("expense");
  return {
    income: total("income"),
    expenses,
    transaction_count: rows.length,
    by_category: expenses
      ? [{ name: "Food", type: "expense", total: expenses }]
      : [],
  };
}

/** The text of the value box that follows a stat label. */
function stat(label: string) {
  return screen.getByText(label).nextElementSibling?.textContent;
}

/** Waits for a period's totals to load. */
async function loaded() {
  await screen.findByText("Total Expenses");
}

async function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
  await waitFor(() =>
    expect(screen.queryByRole("status", { name: "Loading" })).toBeNull(),
  );
}

describe("Summary", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 25, 12));
    const database = mockSupabase(({ calls }) =>
      ok(summarize(calls[0][1] as { start: string; end: string })),
    );
    supabase.client = { ...database.client, ...fakeAuth(fakeSession()) };
    renderApp(<Summary />, "/summary");
    await loaded();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("totals only today's transactions by default", () => {
    expect(stat("Total Expenses")).toBe("₱100.00");
    expect(stat("Total Income")).toBe("₱500.00");
    expect(stat("Total Transactions")).toBe("2");
    expect(stat("Net Flow")).toBe("₱400.00");
  });

  it("includes the rest of the week in the weekly view", async () => {
    await click("Weekly");

    expect(stat("Total Expenses")).toBe("₱140.00");
    expect(stat("Total Transactions")).toBe("3");
  });

  it("shows last month after stepping back in the monthly view", async () => {
    await click("Monthly");
    await click("Previous period");

    expect(stat("Total Expenses")).toBe("₱999.00");
    expect(stat("Total Transactions")).toBe("1");
  });

  it("shows an empty state for a period with no transactions", async () => {
    await click("Next period");

    expect(
      screen.getByText("No transactions logged in this period."),
    ).toBeTruthy();
  });
});
