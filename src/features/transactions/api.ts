import { ApiError, unwrap } from "../../lib/apiError";
import { isCategoryFor } from "../../lib/categories";
import { getSupabase } from "../../lib/supabase";
import type {
  Category,
  PaymentMethod,
  Transaction,
  TransactionInput,
  TxnType,
} from "../../types";
import type { Database } from "../../types/database";

export const PAGE_SIZE = 50;

type Tables = Database["public"]["Tables"];
type DbTxnType = Database["public"]["Enums"]["txn_type"];

const DB_TYPES: Record<TxnType, DbTxnType> = {
  Income: "income",
  Expense: "expense",
};

const COLUMNS =
  "id, name, amount, type, occurred_on, payment_method, note, bill_id, categories(name)";

type TransactionRow = Pick<
  Tables["transactions"]["Row"],
  | "id"
  | "name"
  | "amount"
  | "type"
  | "occurred_on"
  | "payment_method"
  | "note"
  | "bill_id"
> & { categories: { name: string } | null };

export type CategoryRow = Pick<
  Tables["categories"]["Row"],
  "id" | "name" | "type"
>;

/** Every filter is optional; the ones given must all match. */
export interface TransactionFilters {
  /** Matches any part of the name, ignoring case. */
  search?: string;
  type?: TxnType;
  /** Category ids; "Other" has one for income and one for expense. */
  categoryIds?: string[];
  paymentMethod?: PaymentMethod;
  /** First and last date to include, as YYYY-MM-DD. */
  from?: string;
  to?: string;
}

function toTransaction(row: TransactionRow): Transaction {
  const type: TxnType = row.type === "income" ? "Income" : "Expense";
  const category = row.categories?.name;
  return {
    id: row.id,
    name: row.name,
    date: row.occurred_on,
    type,
    // A category this version of the app doesn't know shows as "Other".
    category: isCategoryFor(type, category) ? category : "Other",
    amount: Number(row.amount),
    paymentMethod: row.payment_method,
    note: row.note ?? "",
    fromBill: Boolean(row.bill_id),
  };
}

export function categoryIdFor(
  categories: CategoryRow[],
  type: TxnType,
  name: Category,
): string {
  const match = categories.find(
    (c) => c.type === DB_TYPES[type] && c.name === name,
  );
  if (!match) {
    throw new Error(`The database has no ${type} category called "${name}".`);
  }
  return match.id;
}

/** The row to save. The database fills in the id and the owner. */
function toRow(input: TransactionInput, categories: CategoryRow[]) {
  return {
    type: DB_TYPES[input.type],
    name: input.name.trim(),
    amount: input.amount,
    category_id: categoryIdFor(categories, input.type, input.category),
    payment_method: input.paymentMethod,
    occurred_on: input.date,
    note: input.note.trim() || null,
  };
}

/** Makes %, _ and \ in a search match themselves. */
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, "\\$&");
}

/** The categories the signed-in user can choose from. */
export async function listCategories(): Promise<CategoryRow[]> {
  return unwrap(
    await getSupabase()
      .from("categories")
      .select("id, name, type")
      .order("sort_order"),
  );
}

/** The filter calls a transaction query and its count share. */
interface Filterable<Query> {
  ilike(column: "name", pattern: string): Query;
  eq(column: "type" | "payment_method", value: string): Query;
  in(column: "category_id", values: string[]): Query;
  gte(column: "occurred_on", value: string): Query;
  lte(column: "occurred_on", value: string): Query;
}

function applyFilters<Query extends Filterable<Query>>(
  query: Query,
  filters: TransactionFilters,
): Query {
  let filtered = query;
  const search = filters.search?.trim();
  if (search) filtered = filtered.ilike("name", `%${escapeLike(search)}%`);
  if (filters.type) filtered = filtered.eq("type", DB_TYPES[filters.type]);
  if (filters.categoryIds) {
    filtered = filtered.in("category_id", filters.categoryIds);
  }
  if (filters.paymentMethod) {
    filtered = filtered.eq("payment_method", filters.paymentMethod);
  }
  if (filters.from) filtered = filtered.gte("occurred_on", filters.from);
  if (filters.to) filtered = filtered.lte("occurred_on", filters.to);
  return filtered;
}

/** How many transactions Home shows. */
export const RECENT_LIMIT = 5;

/** One page of transactions, newest first. Pages start at 0. */
export async function listTransactions(
  filters: TransactionFilters = {},
  page = 0,
  pageSize = PAGE_SIZE,
): Promise<Transaction[]> {
  const query = getSupabase().from("transactions").select(COLUMNS);
  const rows = unwrap(
    await applyFilters(query, filters)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false })
      // A last tie-breaker, so a row can't move between pages.
      .order("id")
      .range(page * pageSize, (page + 1) * pageSize - 1),
  );
  return rows.map(toTransaction);
}

/** How many transactions match, without downloading them. */
export async function countTransactions(
  filters: TransactionFilters = {},
): Promise<number> {
  const query = getSupabase()
    .from("transactions")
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

/** One transaction, or `null` if it is gone or isn't the user's. */
export async function getTransaction(id: string): Promise<Transaction | null> {
  const response = await getSupabase()
    .from("transactions")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  // 22P02: the id in the address isn't a valid UUID, so nothing has it.
  if (response.error?.code === "22P02") return null;
  if (response.error) unwrap(response);
  return response.data ? toTransaction(response.data) : null;
}

export async function createTransaction(
  input: TransactionInput,
  categories: CategoryRow[],
): Promise<Transaction> {
  const row = unwrap(
    await getSupabase()
      .from("transactions")
      .insert(toRow(input, categories))
      .select(COLUMNS)
      .single(),
  );
  return toTransaction(row);
}

export async function updateTransaction(
  id: string,
  input: TransactionInput,
  categories: CategoryRow[],
): Promise<Transaction> {
  const row = unwrap(
    await getSupabase()
      .from("transactions")
      .update(toRow(input, categories))
      .eq("id", id)
      .select(COLUMNS)
      .single(),
  );
  return toTransaction(row);
}

/** Fails if nothing was deleted: the row is gone or isn't the user's. */
export async function deleteTransaction(id: string): Promise<void> {
  unwrap(
    await getSupabase()
      .from("transactions")
      .delete()
      .eq("id", id)
      .select("id")
      .single(),
  );
}
