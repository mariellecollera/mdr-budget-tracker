import { CalendarDays, Check } from "lucide-react";
import { memo } from "react";
import { Link, useLocation } from "react-router-dom";
import Badge from "./Badge";
import Button from "./Button";
import { billFrequency } from "../lib/billFrequencies";
import { billStatus, dueLabel } from "../lib/billDates";
import { formatCurrency } from "../lib/format";
import { paymentMethodLabel } from "../lib/paymentMethods";
import type { Bill } from "../types";

/**
 * One bill in a list: its name links to the edit form, and "Mark as paid" sits
 * beside it, or under it on a phone. Memoized so typing in a search box doesn't
 * redraw every card.
 */
function BillCard({
  bill,
  today,
  onPay,
}: {
  bill: Bill;
  today: string;
  onPay: (bill: Bill) => void;
}) {
  const { pathname, search } = useLocation();
  const isOverdue = billStatus(bill.nextDueDate, today) === "overdue";
  const frequency = billFrequency(bill.frequency);
  const method = bill.paymentMethod;

  return (
    <div
      className="flex flex-col gap-3 rounded-2xl px-4 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-5 sm:py-4"
      style={{
        border: `1.5px solid ${isOverdue ? "var(--color-expense-text)" : "var(--color-border)"}`,
        backgroundColor: "var(--color-transaction-card-bg)",
      }}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-xl sm:size-10"
          style={{
            backgroundColor: isOverdue
              ? "var(--color-expense-bg)"
              : "var(--color-bg-input)",
            color: "var(--color-text-primary)",
          }}
        >
          <CalendarDays size={16} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <Link
              to={`/bills/${bill.id}`}
              // So the form can come back to this list, filters and all.
              state={{ from: `${pathname}${search}` }}
              className="truncate font-display text-sm font-bold hover:opacity-70"
              style={{ color: "var(--color-text-primary)" }}
            >
              {bill.name}
            </Link>
            {/* On a phone the amount sits beside the name. */}
            <span
              className="shrink-0 font-display text-base sm:hidden"
              style={{ color: "var(--color-text-primary)" }}
            >
              {formatCurrency(bill.amount)}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span
              className="basis-full text-xs sm:basis-auto"
              style={{
                color: isOverdue
                  ? "var(--color-expense-text)"
                  : "var(--color-text-secondary)",
              }}
            >
              {dueLabel(bill.nextDueDate, today)}
            </span>
            <Badge
              color={`var(--frequency-${frequency.token})`}
              backgroundColor={`var(--frequency-${frequency.token}-bg)`}
            >
              {frequency.label}
            </Badge>
            <Badge
              color={`var(--payment-${method})`}
              backgroundColor={`var(--payment-${method}-bg)`}
            >
              {paymentMethodLabel(method)}
            </Badge>
          </div>
        </div>
      </div>

      <span
        className="hidden shrink-0 font-display text-sm sm:block"
        style={{ color: "var(--color-text-primary)" }}
      >
        {formatCurrency(bill.amount)}
      </span>
      <Button
        variant="primary"
        className="shrink-0"
        onClick={() => onPay(bill)}
        aria-label={`Mark ${bill.name} as paid`}
      >
        <Check size={16} aria-hidden="true" />
        Mark as paid
      </Button>
    </div>
  );
}

export default memo(BillCard);
