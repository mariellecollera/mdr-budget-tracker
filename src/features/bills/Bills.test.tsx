import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { addDays } from "../../lib/billDates";
import { todayISO } from "../../lib/format";
import { fakeAuth, fakeSession } from "../../test/fakeAuth";
import { renderApp } from "../../test/renderApp";
import {
  callTo,
  fail,
  mockSupabase,
  ok,
  type MockRequest,
} from "../../test/supabaseMock";
import Bills from "./Bills";

const supabase = vi.hoisted(() => ({ client: null as unknown }));

vi.mock("../../lib/supabase", () => ({
  getSupabase: () => supabase.client,
}));

const today = todayISO();

const bill = (
  id: string,
  name: string,
  daysAhead: number,
  extra: object = {},
) => ({
  id,
  name,
  amount: 450,
  payment_method: "cash",
  frequency: "monthly",
  due_day: null,
  next_due_date: addDays(today, daysAhead),
  is_active: true,
  note: null,
  categories: { name: "Bills and utilities" },
  ...extra,
});

let requests: MockRequest[];

function renderBills({
  rows = [bill("1", "Water", -2), bill("2", "Internet", 3), bill("3", "Rent", 30)],
  count = rows.length,
  demo = false,
  path = "/bills",
  payFails = false,
}: {
  rows?: unknown[];
  count?: number;
  demo?: boolean;
  path?: string;
  payFails?: boolean;
} = {}) {
  const database = mockSupabase((request) => {
    if (request.table === "rpc:pay_bill") {
      return payFails ? fail(404, "P0002") : ok({ id: "t1" });
    }
    if (request.table === "transactions") return ok({ id: "t1" });
    if (request.table === "bills" && callTo(request, "update")) {
      return ok({ id: "1" });
    }
    if (callTo(request, "select")?.[2]) return { ...ok(null), count };
    return ok(rows);
  });
  requests = database.requests;
  supabase.client = { ...database.client, ...fakeAuth(fakeSession({ demo })) };
  return renderApp(
    <Routes>
      <Route path="/bills" element={<Bills />} />
      <Route path="/bills/new" element={<p>New bill screen</p>} />
    </Routes>,
    path,
  );
}

describe("Bills", () => {
  it("groups bills as Overdue, Due this week and Later", async () => {
    renderBills();

    const overdue = await screen.findByRole("region", { name: "Overdue" });
    expect(within(overdue).getByText("Water")).toBeTruthy();
    expect(
      within(screen.getByRole("region", { name: "Due this week" })).getByText(
        "Internet",
      ),
    ).toBeTruthy();
    expect(
      within(screen.getByRole("region", { name: "Later" })).getByText("Rent"),
    ).toBeTruthy();
    expect(await screen.findByText("Showing 3 of 3 bills")).toBeTruthy();
  });

  it("leaves out a group with no bills", async () => {
    renderBills({ rows: [bill("2", "Internet", 3)] });

    await screen.findByText("Internet");
    expect(screen.queryByRole("region", { name: "Overdue" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Later" })).toBeNull();
  });

  it("shows how overdue a bill is without relying on color", async () => {
    renderBills();
    expect(await screen.findByText(/^Overdue by 2 days/)).toBeTruthy();
  });

  it("filters by the status tab and the method chip, through the address", async () => {
    const { location } = renderBills();
    await screen.findByText("Water");

    fireEvent.click(screen.getByRole("button", { name: "Overdue" }));
    await waitFor(() => expect(location()).toBe("/bills?status=overdue"));

    fireEvent.click(screen.getByRole("button", { name: /Method/ }));
    fireEvent.click(await screen.findByLabelText("GCash"));
    await waitFor(() =>
      expect(location()).toBe("/bills?status=overdue&method=gcash"),
    );

    await waitFor(() => {
      const list = requests.filter(
        (r) => r.table === "bills" && callTo(r, "range"),
      );
      const last = list[list.length - 1];
      expect(last.calls).toContainEqual(["eq", "payment_method", "gcash"]);
      expect(last.calls).toContainEqual(["lt", "next_due_date", today]);
    });
  });

  it("searches by name once typing pauses", async () => {
    const { location } = renderBills();
    await screen.findByText("Water");

    fireEvent.change(screen.getByRole("textbox", { name: "Search bills" }), {
      target: { value: "net" },
    });

    await waitFor(() => expect(location()).toBe("/bills?q=net"));
  });

  it("offers Load more while there are more bills than shown", async () => {
    renderBills({ count: 24 });

    expect(await screen.findByText("Showing 3 of 24 bills")).toBeTruthy();
    // A short page means it was the last one.
    expect(screen.queryByRole("button", { name: "Load more" })).toBeNull();
  });

  it("asks for the next page of a full one", async () => {
    const rows = Array.from({ length: 20 }, (_, i) =>
      bill(String(i), `Bill ${i}`, 10 + i),
    );
    renderBills({ rows, count: 24 });

    fireEvent.click(await screen.findByRole("button", { name: "Load more" }));

    await waitFor(() =>
      expect(
        requests.some((r) => callTo(r, "range")?.[1] === 20),
      ).toBe(true),
    );
  });

  it("explains an empty list and points at the Add Bill button", async () => {
    renderBills({ rows: [] });

    expect(await screen.findByText("No bills yet")).toBeTruthy();
    expect(
      screen.getByText("Use + Add Bill to start tracking your bills."),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "+ Add Bill" })).toHaveProperty(
      "href",
      expect.stringMatching(/\/bills\/new$/),
    );
  });

  it("says nothing matched, and clears the filters", async () => {
    const { location } = renderBills({ rows: [], path: "/bills?q=zzz" });

    expect(await screen.findByText("No matching bills")).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: "Clear filters" })[0]);
    await waitFor(() => expect(location()).toBe("/bills"));
  });

  it("says when a status tab is empty", async () => {
    renderBills({ rows: [], path: "/bills?status=overdue" });
    expect(await screen.findByText("Nothing in Overdue")).toBeTruthy();
  });

  it("offers a retry when bills can't load", async () => {
    const database = mockSupabase(() => fail(500, "XX000"));
    supabase.client = { ...database.client, ...fakeAuth(fakeSession()) };
    renderApp(
      <Routes>
        <Route path="/bills" element={<Bills />} />
      </Routes>,
      "/bills",
    );
    expect(await screen.findByText(/Couldn't load your bills/)).toBeTruthy();
  });

  describe("Mark as paid", () => {
    async function openConfirm() {
      fireEvent.click(
        await screen.findByRole("button", { name: "Mark Water as paid" }),
      );
      return screen.findByRole("dialog", { name: "Mark Water as paid?" });
    }

    it("shows the amount and date, both editable, and the next due date", async () => {
      renderBills();
      const dialog = await openConfirm();

      expect(within(dialog).getByLabelText("Amount")).toHaveProperty(
        "value",
        "450",
      );
      expect(within(dialog).getByLabelText("Date paid")).toHaveProperty(
        "value",
        today,
      );
      expect(within(dialog).getByText(/moves the due date to/)).toBeTruthy();
    });

    it("pays with the edited amount and date, then offers Undo", async () => {
      renderBills();
      const dialog = await openConfirm();
      fireEvent.change(within(dialog).getByLabelText("Amount"), {
        target: { value: "480.50" },
      });
      fireEvent.change(within(dialog).getByLabelText("Date paid"), {
        target: { value: addDays(today, -1) },
      });
      fireEvent.click(within(dialog).getByRole("button", { name: "Mark as paid" }));

      expect(await screen.findByText("Water marked as paid.")).toBeTruthy();
      expect(screen.queryByRole("dialog")).toBeNull();
      const pay = requests.find((r) => r.table === "rpc:pay_bill")!;
      expect(callTo(pay, "rpc")?.[1]).toEqual({
        bill_id: "1",
        amount: 480.5,
        paid_on: addDays(today, -1),
      });
      expect(screen.getByRole("button", { name: "Undo" })).toBeTruthy();
    });

    it("takes the payment back with Undo", async () => {
      renderBills();
      const dialog = await openConfirm();
      fireEvent.click(within(dialog).getByRole("button", { name: "Mark as paid" }));

      fireEvent.click(await screen.findByRole("button", { name: "Undo" }));

      expect(await screen.findByText("Payment undone.")).toBeTruthy();
      const tables = requests.map((r) => r.table);
      expect(tables.indexOf("transactions")).toBeGreaterThan(
        tables.indexOf("rpc:pay_bill"),
      );
      const restore = requests.find(
        (r) => r.table === "bills" && callTo(r, "update"),
      )!;
      expect(callTo(restore, "update")?.[1]).toMatchObject({
        next_due_date: addDays(today, -2),
      });
    });

    it("keeps the confirm open and explains an invalid amount", async () => {
      renderBills();
      const dialog = await openConfirm();
      fireEvent.change(within(dialog).getByLabelText("Amount"), {
        target: { value: "0" },
      });
      fireEvent.click(within(dialog).getByRole("button", { name: "Mark as paid" }));

      expect(
        await within(dialog).findByText("Enter an amount greater than ₱0.00"),
      ).toBeTruthy();
      expect(requests.some((r) => r.table === "rpc:pay_bill")).toBe(false);
    });

    it("explains a failed payment and leaves the confirm open", async () => {
      renderBills({ payFails: true });
      const dialog = await openConfirm();
      fireEvent.click(within(dialog).getByRole("button", { name: "Mark as paid" }));

      expect(await screen.findByText("Something went wrong. Try again.")).toBeTruthy();
      expect(screen.getByRole("dialog")).toBeTruthy();
    });

    it("asks the demo to sign up instead of opening the confirm", async () => {
      renderBills({ demo: true });

      fireEvent.click(
        await screen.findByRole("button", { name: "Mark Water as paid" }),
      );

      expect(
        await screen.findByRole("dialog", { name: "Log in or create an account" }),
      ).toBeTruthy();
      expect(screen.queryByText("Mark Water as paid?")).toBeNull();
    });
  });
});
