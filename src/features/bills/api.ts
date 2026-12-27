import { ApiError, unwrap } from "../../lib/apiError";
import { addDays, dueDayFor, DUE_SOON_DAYS } from "../../lib/billDates";
import { isCategoryFor } from "../../lib/categories";
import { getSupabase } from "../../lib/supabase";
import type { Bill, BillInput, PaymentMethod } from "../../types";
import type { Database } from "../../types/database";
import { categoryIdFor, type CategoryRow } from "../transactions/api";

export const BILLS_PAGE_SIZE = 20;
/** How many bills Home shows. */
export const UPCOMING_LIMIT = 5;

type BillRowData = Database["public"]["Tables"]["bills"]["Row"];

const COLUMNS =
  "id, name, amount, payment_method, frequency, due_day, next_due_date, is_active, note, categories(name)";

type BillRow = Pick<
  BillRowData,
  | "id"
  | "name"
  | "amount"
  | "payment_method"
  | "frequency"
  | "due_day"
  | "next_due_date"
  | "is_active"
  | "note"
> & { categories: { name: string } | null };

export type BillStatusFilter = "overdue" | "week" | "later";

/** Every filter is optional; the ones given must all match. */
export interface BillFilters {
  /** Matches any part of the name, ignoring case. */
  search?: string;
  status?: BillStatusFilter;
  paymentMethod?: PaymentMethod;
  /** Today as YYYY-MM-DD; a status filter needs it. */
  today?: string;
}

function toBill(row: BillRow): Bill {
  const category = row.categories?.name;
  return {
    id: row.id,
    name: row.name,
    amount: Number(row.amount),
    // A category this version of the app doesn't know shows as "Other".
    category: isCategoryFor("Expense", category) ? category : "Other",
    paymentMethod: row.payment_method,
    frequency: row.frequency,
    dueDay: row.due_day,
    nextDueDate: row.next_due_date,
    isActive: row.is_active,
    note: row.note ?? "",
  };
}

/** The parts of a saved bill that decide which day it returns to. */
type SavedDue = Pick<Bill, "nextDueDate" | "frequency" | "dueDay">;

/**
 * The day of the month a repeating bill returns to. A bill whose date and
 * frequency are unchanged keeps the day it has: after a short month it sits
 * on the 30th, but still means the 31st. A new date sets a new day.
 */
function dueDayToSave(input: BillInput, saved?: SavedDue): number | null {
  const unchanged =
    saved?.nextDueDate === input.nextDueDate &&
    saved.frequency === input.frequency;
  if (
    unchanged &&
    saved.dueDay !== null &&
    dueDayFor(input.nextDueDate, input.frequency) !== null
  ) {
    return saved.dueDay;
  }
  return dueDayFor(input.nextDueDate, input.frequency);
}

function toRow(input: BillInput, categories: CategoryRow[], saved?: SavedDue) {
  return {
    name: input.name.trim(),
    amount: input.amount,
    category_id: categoryIdFor(categories, "Expense", input.category),
    payment_method: input.paymentMethod,
    frequency: input.frequency,
    next_due_date: input.nextDueDate,
    due_day: dueDayToSave(input, saved),
    is_active: input.isActive,
    note: input.note.trim() || null,
  };
}

/** Makes %, _ and \ in a search match themselves. */
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, "\\$&");
}

/** The filter calls a bill query and its count share. */
interface Filterable<Query> {
  eq(column: "is_active" | "payment_method", value: string | boolean): Query;
  ilike(column: "name", pattern: string): Query;
  gte(column: "next_due_date", value: string): Query;
  lte(column: "next_due_date", value: string): Query;
  lt(column: "next_due_date", value: string): Query;
  gt(column: "next_due_date", value: string): Query;
}

/** Only bills still being tracked are listed. */
function applyFilters<Query extends Filterable<Query>>(
  query: Query,
  filters: BillFilters,
): Query {
  let filtered = query.eq("is_active", true);
  const search = filters.search?.trim();
  if (search) filtered = filtered.ilike("name", `%${escapeLike(search)}%`);
  if (filters.paymentMethod) {
    filtered = filtered.eq("payment_method", filters.paymentMethod);
  }
  if (filters.status && filters.today) {
    const weekEnd = addDays(filters.today, DUE_SOON_DAYS);
    if (filters.status === "overdue") {
      filtered = filtered.lt("next_due_date", filters.today);
    } else if (filters.status === "week") {
      filtered = filtered
        .gte("next_due_date", filters.today)
        .lte("next_due_date", weekEnd);
    } else {
      filtered = filtered.gt("next_due_date", weekEnd);
    }
  }
  return filtered;
}

/** One page of bills, soonest first. Pages start at 0. */
export async function listBills(
  filters: BillFilters = {},
  page = 0,
  pageSize = BILLS_PAGE_SIZE,
): Promise<Bill[]> {
  const query = getSupabase().from("bills").select(COLUMNS);
  const rows = unwrap(
    await applyFilters(query, filters)
      .order("next_due_date")
      .order("name")
      // A last tie-breaker, so a row can't move between pages.
      .order("id")
      .range(page * pageSize, (page + 1) * pageSize - 1),
  );
  return rows.map(toBill);
}

/** How many bills match, without downloading them. */
export async function countBills(filters: BillFilters = {}): Promise<number> {
  const query = getSupabase()
    .from("bills")
    .select("id", { count: "exact", head: true });
  const response = await applyFilters(query, filters);
  if (response.error) {
    throw new ApiError(
      response.error.message,
      response.status,
      response.error.code,
    );
  }
  return response.count ?? 0;
}

/** Overdue bills and those due in the next 7 days, soonest first. */
export async function listUpcomingBills(today: string): Promise<Bill[]> {
  const query = getSupabase()
    .from("bills")
    .select(COLUMNS)
    .eq("is_active", true)
    .lte("next_due_date", addDays(today, DUE_SOON_DAYS))
    .order("next_due_date")
    .order("name")
    .order("id")
    .limit(UPCOMING_LIMIT);
  return unwrap(await query).map(toBill);
}

/** One bill, or `null` if it is gone or isn't the user's. */
export async function getBill(id: string): Promise<Bill | null> {
  const response = await getSupabase()
    .from("bills")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  // 22P02: the id in the address isn't a valid UUID, so nothing has it.
  if (response.error?.code === "22P02") return null;
  if (response.error) unwrap(response);
  return response.data ? toBill(response.data) : null;
}

export async function createBill(
  input: BillInput,
  categories: CategoryRow[],
): Promise<Bill> {
  const row = unwrap(
    await getSupabase()
      .from("bills")
      .insert(toRow(input, categories))
      .select(COLUMNS)
      .single(),
  );
  return toBill(row);
}

/** `saved` is the bill as it was loaded, so an edit can keep its due day. */
export async function updateBill(
  id: string,
  input: BillInput,
  categories: CategoryRow[],
  saved?: SavedDue,
): Promise<Bill> {
  const row = unwrap(
    await getSupabase()
      .from("bills")
      .update(toRow(input, categories, saved))
      .eq("id", id)
      .select(COLUMNS)
      .single(),
  );
  return toBill(row);
}

/** Fails if nothing was deleted: the row is gone or isn't the user's. */
export async function deleteBill(id: string): Promise<void> {
  unwrap(
    await getSupabase()
      .from("bills")
      .delete()
      .eq("id", id)
      .select("id")
      .single(),
  );
}

/** What it takes to take a payment back. */
export interface Payment {
  transactionId: string;
  /** The bill as it was before it was paid. */
  billId: string;
  nextDueDate: string;
  dueDay: number | null;
  isActive: boolean;
}

/**
 * Records the payment as an expense and moves the bill on, in one database
 * call. Returns what is needed to undo it.
 */
export async function payBill(
  bill: Bill,
  amount: number,
  paidOn: string,
): Promise<Payment> {
  const transaction = unwrap(
    await getSupabase().rpc("pay_bill", {
      bill_id: bill.id,
      amount,
      paid_on: paidOn,
    }),
  );
  return {
    transactionId: transaction.id,
    billId: bill.id,
    nextDueDate: bill.nextDueDate,
    dueDay: bill.dueDay,
    isActive: bill.isActive,
  };
}

/** Thrown when the expense is gone but the bill could not be put back. */
export class UndoIncompleteError extends Error {
  constructor() {
    super("The payment was removed but the bill was not restored.");
    this.name = "UndoIncompleteError";
  }
}

/**
 * Deletes the expense, then puts the bill back as it was. These are two
 * calls, so the second can fail on its own; that is reported separately.
 */
export async function undoPayment(payment: Payment): Promise<void> {
  const supabase = getSupabase();
  unwrap(
    await supabase
      .from("transactions")
      .delete()
      .eq("id", payment.transactionId)
      .select("id")
      .single(),
  );
  const restored = await supabase
    .from("bills")
    .update({
      next_due_date: payment.nextDueDate,
      due_day: payment.dueDay,
      is_active: payment.isActive,
    })
    .eq("id", payment.billId)
    .select("id")
    .single();
  if (restored.error) throw new UndoIncompleteError();
}
