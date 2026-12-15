import { unwrap } from "../../lib/apiError";
import { getSupabase } from "../../lib/supabase";
import type { TxnType } from "../../types";

/** First and last date to include, as YYYY-MM-DD. Leave one out to open it. */
export interface Period {
  start?: string;
  end?: string;
}

export interface CategoryTotal {
  /** The category's name in the database. */
  name: string;
  type: TxnType;
  total: number;
}

export interface PeriodSummary {
  income: number;
  expenses: number;
  transactionCount: number;
  /** Largest first. */
  byCategory: CategoryTotal[];
}

/** The shape `get_period_summary` returns (migration 0008). */
interface SummaryJson {
  income: number;
  expenses: number;
  transaction_count: number;
  by_category: { name: string; type: "income" | "expense"; total: number }[];
}

/** Totals the database adds up. With no dates, they cover all time. */
export async function getPeriodSummary(
  period: Period = {},
): Promise<PeriodSummary> {
  const summary = unwrap(
    await getSupabase().rpc("get_period_summary", period),
  ) as unknown as SummaryJson;

  return {
    income: Number(summary.income),
    expenses: Number(summary.expenses),
    transactionCount: Number(summary.transaction_count),
    byCategory: summary.by_category.map((row) => ({
      name: row.name,
      type: row.type === "income" ? "Income" : "Expense",
      total: Number(row.total),
    })),
  };
}
