import { isPaymentMethod } from "../../lib/paymentMethods";
import type { BillFilters, BillStatusFilter } from "./api";

/** What the filter controls hold. It is kept in the address. */
export interface BillListFilters {
  search: string;
  status: BillStatusFilter | "";
  method: string;
}

const STATUSES: BillStatusFilter[] = ["overdue", "week", "later"];

/** Reads the address, ignoring anything that isn't a valid choice. */
export function readBillFilters(params: URLSearchParams): BillListFilters {
  const status = params.get("status") as BillStatusFilter | null;
  return {
    search: params.get("q") ?? "",
    status: status && STATUSES.includes(status) ? status : "",
    method: params.get("method") ?? "",
  };
}

/** The address for the filters, leaving out the ones not in use. */
export function writeBillFilters(filters: BillListFilters): URLSearchParams {
  const entries = {
    q: filters.search,
    status: filters.status,
    method: filters.method,
  };
  return new URLSearchParams(
    Object.entries(entries).filter(([, value]) => value),
  );
}

/** The database query for what the controls hold. */
export function toBillQuery(
  filters: BillListFilters,
  today: string,
): BillFilters {
  return {
    search: filters.search.trim() || undefined,
    status: filters.status || undefined,
    paymentMethod: isPaymentMethod(filters.method) ? filters.method : undefined,
    today,
  };
}
