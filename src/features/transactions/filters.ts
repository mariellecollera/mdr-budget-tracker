import {
  endOfMonth,
  formatDisplayDate,
  shiftDate,
  startOfMonth,
} from "../../lib/format";
import { isPaymentMethod } from "../../lib/paymentMethods";
import type { TxnType } from "../../types";
import type { CategoryRow, TransactionFilters } from "./api";

export type DateRange = "all" | "month" | "last-month" | "custom";

/** What the filter controls hold. It is kept in the address. */
export interface ListFilters {
  search: string;
  type: TxnType | "";
  /** A category name; "Other" covers income and expense. */
  category: string;
  method: string;
  range: DateRange;
  from: string;
  to: string;
}

const RANGES: DateRange[] = ["month", "last-month", "custom"];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Reads the address, ignoring anything that isn't a valid choice. */
export function readFilters(params: URLSearchParams): ListFilters {
  const type = params.get("type");
  const range = params.get("range") as DateRange | null;
  const date = (name: string) => {
    const value = params.get(name) ?? "";
    return ISO_DATE.test(value) ? value : "";
  };
  return {
    search: params.get("q") ?? "",
    type: type === "Income" || type === "Expense" ? type : "",
    category: params.get("category") ?? "",
    method: params.get("method") ?? "",
    range: range && RANGES.includes(range) ? range : "all",
    from: date("from"),
    to: date("to"),
  };
}

/** The address for the filters, leaving out the ones not in use. */
export function writeFilters(filters: ListFilters): URLSearchParams {
  const custom = filters.range === "custom";
  const entries = {
    q: filters.search,
    type: filters.type,
    category: filters.category,
    method: filters.method,
    range: filters.range === "all" ? "" : filters.range,
    from: custom ? filters.from : "",
    to: custom ? filters.to : "",
  };
  return new URLSearchParams(
    Object.entries(entries).filter(([, value]) => value),
  );
}

function dates(filters: ListFilters, today: string) {
  if (filters.range === "month") {
    return { from: startOfMonth(today), to: endOfMonth(today) };
  }
  if (filters.range === "last-month") {
    // From the 1st, so a 31st can't skip a shorter month.
    const lastMonth = shiftDate(startOfMonth(today), "Monthly", -1);
    return { from: lastMonth, to: endOfMonth(lastMonth) };
  }
  if (filters.range === "custom") {
    return { from: filters.from || undefined, to: filters.to || undefined };
  }
  return {};
}

/** The database query for what the controls hold. */
export function toQuery(
  filters: ListFilters,
  categories: CategoryRow[],
  today: string,
): TransactionFilters {
  return {
    search: filters.search.trim() || undefined,
    type: filters.type || undefined,
    categoryIds: filters.category
      ? categories.filter((c) => c.name === filters.category).map((c) => c.id)
      : undefined,
    paymentMethod: isPaymentMethod(filters.method) ? filters.method : undefined,
    ...dates(filters, today),
  };
}

/** What the date chip says, or `undefined` while dates aren't filtered. */
export function rangeLabel(filters: ListFilters): string | undefined {
  if (filters.range === "month") return "This month";
  if (filters.range === "last-month") return "Last month";
  if (filters.range !== "custom") return undefined;
  const { from, to } = filters;
  if (from && to) return `${formatDisplayDate(from)} \u2013 ${formatDisplayDate(to)}`;
  if (from) return `From ${formatDisplayDate(from)}`;
  if (to) return `Until ${formatDisplayDate(to)}`;
  return "Custom range";
}
