import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../../lib/apiError";
import {
  callTo,
  fail,
  mockSupabase,
  ok,
  type MockRequest,
  type MockResponse,
} from "../../test/supabaseMock";
import type { Bill, BillInput } from "../../types";
import type { CategoryRow } from "../transactions/api";
import {
  countBills,
  createBill,
  getBill,
  listBills,
  listUpcomingBills,
  payBill,
  undoPayment,
  UndoIncompleteError,
  updateBill,
} from "./api";

const supabase = vi.hoisted(() => ({ client: null as unknown }));

vi.mock("../../lib/supabase", () => ({
  getSupabase: () => supabase.client,
}));

const CATEGORIES: CategoryRow[] = [
  { id: "utilities", name: "Bills and utilities", type: "expense" },
  { id: "other-income", name: "Other", type: "income" },
];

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

const INPUT: BillInput = {
  name: " Internet ",
  amount: 1699,
  category: "Bills and utilities",
  paymentMethod: "bdo",
  frequency: "monthly",
  nextDueDate: "2026-11-20",
  isActive: true,
  note: " ",
};

function serve(respond: (request: MockRequest) => MockResponse) {
  const database = mockSupabase(respond);
  supabase.client = database.client;
  return database.requests;
}

describe("listBills", () => {
  it("maps rows, listing only active bills soonest first", async () => {
    const requests = serve(() => ok([ROW]));

    const bills = await listBills({}, 0, 20);

    expect(bills).toEqual([
      {
        id: "b1",
        name: "Internet",
        amount: 1699,
        category: "Bills and utilities",
        paymentMethod: "bdo",
        frequency: "monthly",
        dueDay: 20,
        nextDueDate: "2026-11-20",
        isActive: true,
        note: "",
      },
    ]);
    const [request] = requests;
    expect(request.table).toBe("bills");
    expect(callTo(request, "eq")).toEqual(["eq", "is_active", true]);
    expect(
      request.calls.filter(([m]) => m === "order").map((c) => c[1]),
    ).toEqual(["next_due_date", "name", "id"]);
    expect(callTo(request, "range")).toEqual(["range", 0, 19]);
  });

  it("turns the filters into database filters", async () => {
    const requests = serve(() => ok([]));

    await listBills({
      search: "50%",
      paymentMethod: "gcash",
      status: "week",
      today: "2026-11-14",
    });

    const calls = requests[0].calls;
    expect(calls).toContainEqual(["ilike", "name", "%50\\%%"]);
    expect(calls).toContainEqual(["eq", "payment_method", "gcash"]);
    expect(calls).toContainEqual(["gte", "next_due_date", "2026-11-14"]);
    expect(calls).toContainEqual(["lte", "next_due_date", "2026-11-21"]);
  });

  it.each([
    ["overdue", ["lt", "next_due_date", "2026-11-14"]],
    ["later", ["gt", "next_due_date", "2026-11-21"]],
  ] as const)("filters %s bills by date", async (status, expected) => {
    const requests = serve(() => ok([]));
    await listBills({ status, today: "2026-11-14" });
    expect(requests[0].calls).toContainEqual(expected);
  });

  it("shows an unknown category as Other", async () => {
    serve(() => ok([{ ...ROW, categories: { name: "Salary" } }]));
    expect((await listBills())[0].category).toBe("Other");
  });

  it("throws the database's error", async () => {
    serve(() => fail(500, "XX000"));
    await expect(listBills()).rejects.toBeInstanceOf(ApiError);
  });
});

describe("countBills", () => {
  it("reads the count without downloading rows", async () => {
    const requests = serve(() => ({ ...ok(null), count: 24 }));
    expect(await countBills({ search: "net" })).toBe(24);
    expect(callTo(requests[0], "select")?.[2]).toEqual({
      count: "exact",
      head: true,
    });
  });
});

describe("listUpcomingBills", () => {
  it("asks for overdue bills and the next seven days", async () => {
    const requests = serve(() => ok([ROW]));

    await listUpcomingBills("2026-11-14");

    expect(requests[0].calls).toContainEqual([
      "lte",
      "next_due_date",
      "2026-11-21",
    ]);
    expect(callTo(requests[0], "limit")).toEqual(["limit", 5]);
  });
});

describe("getBill", () => {
  it("is null for an id that is not a UUID", async () => {
    serve(() => fail(400, "22P02"));
    expect(await getBill("nope")).toBeNull();
  });

  it("is null when there is no such bill", async () => {
    serve(() => ok(null));
    expect(await getBill("x")).toBeNull();
  });
});

describe("saving", () => {
  it("creates an expense bill and remembers the day of a monthly one", async () => {
    const requests = serve(() => ok(ROW));

    await createBill(INPUT, CATEGORIES);

    expect(callTo(requests[0], "insert")?.[1]).toEqual({
      name: "Internet",
      amount: 1699,
      category_id: "utilities",
      payment_method: "bdo",
      frequency: "monthly",
      next_due_date: "2026-11-20",
      due_day: 20,
      is_active: true,
      note: null,
    });
  });

  it("clears the stored day when a bill stops repeating monthly", async () => {
    const requests = serve(() => ok(ROW));

    await updateBill("b1", { ...INPUT, frequency: "weekly" }, CATEGORIES);

    expect(callTo(requests[0], "update")?.[1]).toMatchObject({ due_day: null });
    expect(callTo(requests[0], "eq")).toEqual(["eq", "id", "b1"]);
  });

  describe("the day a repeating bill returns to", () => {
    const SAVED = {
      nextDueDate: "2026-11-30",
      frequency: "monthly",
      dueDay: 31,
    } as const;
    const dueDayOf = async (
      input: Partial<BillInput>,
      saved?: typeof SAVED,
    ) => {
      const requests = serve(() => ok(ROW));
      await updateBill(
        "b1",
        { ...INPUT, nextDueDate: "2026-11-30", ...input },
        CATEGORIES,
        saved,
      );
      return (callTo(requests[0], "update")?.[1] as { due_day: number | null })
        .due_day;
    };

    it("keeps the 31st when only other fields change", async () => {
      expect(await dueDayOf({ name: "Renamed" }, SAVED)).toBe(31);
    });

    it("takes the new day when the date changes", async () => {
      expect(await dueDayOf({ nextDueDate: "2026-12-15" }, SAVED)).toBe(15);
    });

    it("takes the new day when the frequency changes", async () => {
      expect(await dueDayOf({ frequency: "yearly" }, SAVED)).toBe(30);
      expect(await dueDayOf({ frequency: "weekly" }, SAVED)).toBeNull();
    });

    it("sets the day for a bill that had none", async () => {
      expect(await dueDayOf({}, { ...SAVED, dueDay: null } as never)).toBe(30);
      expect(await dueDayOf({})).toBe(30);
    });
  });

  it("refuses a category the database does not have", async () => {
    serve(() => ok(ROW));
    await expect(
      createBill({ ...INPUT, category: "Food" }, CATEGORIES),
    ).rejects.toThrow(/no Expense category/);
  });
});

const BILL: Bill = {
  id: "b1",
  name: "Internet",
  amount: 1699,
  category: "Bills and utilities",
  paymentMethod: "bdo",
  frequency: "monthly",
  dueDay: null,
  nextDueDate: "2026-10-31",
  isActive: true,
  note: "",
};

describe("payBill", () => {
  it("makes one database call and keeps what is needed to undo it", async () => {
    const requests = serve(() => ok({ id: "t9" }));

    const payment = await payBill(BILL, 1500, "2026-11-14");

    expect(requests).toHaveLength(1);
    expect(requests[0].table).toBe("rpc:pay_bill");
    expect(callTo(requests[0], "rpc")?.[1]).toEqual({
      bill_id: "b1",
      amount: 1500,
      paid_on: "2026-11-14",
    });
    expect(payment).toEqual({
      transactionId: "t9",
      billId: "b1",
      nextDueDate: "2026-10-31",
      dueDay: null,
      isActive: true,
    });
  });

  it("throws when the bill is already paid", async () => {
    serve(() => fail(404, "P0002"));
    await expect(payBill(BILL, 1, "2026-11-14")).rejects.toMatchObject({
      code: "P0002",
    });
  });
});

describe("undoPayment", () => {
  const PAYMENT = {
    transactionId: "t9",
    billId: "b1",
    nextDueDate: "2026-10-31",
    dueDay: null,
    isActive: true,
  };

  it("deletes the expense, then puts the bill back as it was", async () => {
    const requests = serve(() => ok({ id: "x" }));

    await undoPayment(PAYMENT);

    expect(requests.map((r) => r.table)).toEqual(["transactions", "bills"]);
    expect(callTo(requests[0], "delete")).toBeTruthy();
    expect(callTo(requests[0], "eq")).toEqual(["eq", "id", "t9"]);
    expect(callTo(requests[1], "update")?.[1]).toEqual({
      next_due_date: "2026-10-31",
      due_day: null,
      is_active: true,
    });
  });

  it("leaves the bill alone when the expense can't be deleted", async () => {
    const requests = serve(() => fail(406, "PGRST116"));
    await expect(undoPayment(PAYMENT)).rejects.toBeInstanceOf(ApiError);
    expect(requests).toHaveLength(1);
  });

  it("reports when only the second step failed", async () => {
    serve((request) =>
      request.table === "bills" ? fail(500, "XX000") : ok({ id: "t9" }),
    );
    await expect(undoPayment(PAYMENT)).rejects.toBeInstanceOf(
      UndoIncompleteError,
    );
  });
});
