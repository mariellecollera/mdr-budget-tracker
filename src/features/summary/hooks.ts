import { useQuery } from "@tanstack/react-query";
import { getPeriodSummary, type Period } from "./api";

export const summaryKeys = {
  all: ["summary"] as const,
  period: (period: Period) => ["summary", period] as const,
};

/** Income, expenses and category totals for a period, or for all time. */
export function useSummaryQuery(period: Period = {}) {
  return useQuery({
    queryKey: summaryKeys.period(period),
    queryFn: () => getPeriodSummary(period),
  });
}
