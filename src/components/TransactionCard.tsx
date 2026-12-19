import { Receipt } from "lucide-react";
import { memo } from "react";
import { Link, useLocation } from "react-router-dom";
import Badge from "./Badge";
import type { Transaction } from "../types";
import { formatCurrency, formatDisplayDate } from "../lib/format";
import {
  CATEGORY_BADGE_BACKGROUNDS,
  CATEGORY_COLORS,
} from "../lib/categories";
import { paymentMethodLabel } from "../lib/paymentMethods";

/**
 * One transaction in a list, linking to its page. Memoized so typing in a
 * search box doesn't redraw every card.
 */
function TransactionCard({ transaction }: { transaction: Transaction }) {
  const { pathname, search } = useLocation();
  const isExpense = transaction.type === "Expense";
  const method = transaction.paymentMethod;

  return (
    <Link
      to={`/transactions/${transaction.id}`}
      // So the next page can come back to this list, filters and all.
      state={{ from: `${pathname}${search}` }}
      className="flex items-center justify-between gap-3 rounded-2xl px-5 py-4 transition-transform hover:-translate-y-0.5"
      style={{
        border: "1.5px solid var(--color-border)",
        backgroundColor: "var(--color-transaction-card-bg)",
      }}
    >
      <div className="min-w-0">
        <p
          className="flex items-center gap-1 font-display text-sm font-bold"
          style={{ color: "var(--color-text-primary)" }}
        >
          <span className="truncate">{transaction.name}</span>
          {transaction.fromBill && (
            <Receipt
              size={16}
              className="shrink-0"
              role="img"
              aria-label="Paid from a bill"
            />
          )}
        </p>
        {/* Phones put the date on its own line, above the badges. */}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span
            className="basis-full text-xs sm:basis-auto"
            style={{ color: "var(--color-text-secondary)" }}
          >
            {formatDisplayDate(transaction.date)}
          </span>
          <Badge
            color={CATEGORY_COLORS[transaction.category]}
            backgroundColor={CATEGORY_BADGE_BACKGROUNDS[transaction.category]}
          >
            {transaction.category}
          </Badge>
          <Badge
            color={`var(--payment-${method})`}
            backgroundColor={`var(--payment-${method}-bg)`}
          >
            {paymentMethodLabel(method)}
          </Badge>
        </div>
      </div>

      <div
        className="shrink-0 rounded-lg px-3 py-1.5 text-right text-sm font-bold sm:text-base"
        style={{
          backgroundColor: isExpense
            ? "var(--color-expense-bg)"
            : "var(--color-income-bg)",
          color: isExpense
            ? "var(--color-expense-text)"
            : "var(--color-income-text)",
        }}
      >
        {isExpense ? "-" : "+"}
        {formatCurrency(transaction.amount)}
      </div>
    </Link>
  );
}

export default memo(TransactionCard);
