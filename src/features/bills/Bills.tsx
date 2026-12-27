import { Receipt, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import Button from "../../components/Button";
import ButtonLink from "../../components/ButtonLink";
import BillCard from "../../components/BillCard";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import FilterChip from "../../components/FilterChip";
import Layout from "../../components/Layout";
import ScrollRow from "../../components/ScrollRow";
import SearchBar from "../../components/SearchBar";
import Skeleton from "../../components/Skeleton";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { billStatus, type BillStatus } from "../../lib/billDates";
import { todayISO } from "../../lib/format";
import {
  isPaymentMethod,
  PAYMENT_METHODS,
  paymentMethodLabel,
} from "../../lib/paymentMethods";
import type { Bill } from "../../types";
import FilterOptions from "../transactions/FilterOptions";
import {
  readBillFilters,
  toBillQuery,
  writeBillFilters,
  type BillListFilters,
} from "./filters";
import { useBillCountQuery, useBillsQuery } from "./hooks";
import PayBillDialog from "./PayBillDialog";
import { usePayDialog } from "./usePayDialog";

const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "overdue", label: "Overdue" },
  { value: "week", label: "Due this week" },
  { value: "later", label: "Later" },
];

const GROUP_TITLES: Record<BillStatus, string> = {
  overdue: "Overdue",
  week: "Due this week",
  later: "Later",
};

const METHOD_OPTIONS = [
  { value: "", label: "All methods" },
  ...PAYMENT_METHODS.map(({ value, label }) => ({ value, label })),
];

/** Splits a soonest-first list wherever the status changes. */
function groupByStatus(bills: Bill[], today: string) {
  const groups: { status: BillStatus; items: Bill[] }[] = [];
  for (const bill of bills) {
    const status = billStatus(bill.nextDueDate, today);
    const last = groups[groups.length - 1];
    if (last?.status === status) last.items.push(bill);
    else groups.push({ status, items: [bill] });
  }
  return groups;
}

export default function Bills() {
  const { pathname, search } = useLocation();
  const [params, setParams] = useSearchParams();
  const filters = readBillFilters(params);
  const today = todayISO();
  const { paying, requestPay, close } = usePayDialog();

  // Typing stays in the box and reaches the address once it pauses.
  const [text, setText] = useState(filters.search);
  const typed = useDebouncedValue(text);

  // Follow the address when something else changes it, such as the Bills
  // tab, so an old search can't come back.
  const [addressSearch, setAddressSearch] = useState(filters.search);
  if (filters.search !== addressSearch) {
    setAddressSearch(filters.search);
    if (filters.search !== typed) setText(filters.search);
  }

  function update(changes: Partial<BillListFilters>) {
    setParams(writeBillFilters({ ...filters, search: text, ...changes }), {
      replace: true,
    });
  }

  useEffect(() => {
    if (typed === filters.search) return;
    setParams(writeBillFilters({ ...filters, search: typed }), {
      replace: true,
    });
    // Only a finished edit of the search box should write the address.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed]);

  const query = toBillQuery(filters, today);
  const bills = useBillsQuery(query);
  const total = useBillCountQuery(query);
  // The status tabs are a view, not a filter to clear: only the search and the
  // chip count.
  const hasFilters = Boolean(text || isPaymentMethod(filters.method));

  /** Empties the search and the chip, staying on the current tab. */
  function clear() {
    setText("");
    setParams(filters.status ? { status: filters.status } : {}, {
      replace: true,
    });
  }

  function renderList() {
    if (bills.isError && !bills.data) {
      return (
        <ErrorState
          message="Couldn't load your bills."
          onRetry={bills.refetch}
        />
      );
    }
    if (!bills.data) {
      return (
        <div className="mt-6 grid grid-cols-1 gap-3">
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      );
    }
    if (bills.data.length === 0) {
      const tab = STATUS_TABS.find((t) => t.value === filters.status);
      if (hasFilters) {
        return (
          <EmptyState
            icon={Search}
            title="No matching bills"
            body="Try a different search or filter."
          >
            <Button variant="secondary" onClick={clear}>
              Clear filters
            </Button>
          </EmptyState>
        );
      }
      return tab?.value ? (
        <EmptyState
          icon={Receipt}
          title={`Nothing in ${tab.label}`}
          body="No bills fall into this group right now."
        />
      ) : (
        <EmptyState
          icon={Receipt}
          title="No bills yet"
          body="Use + Add Bill to start tracking your bills."
        ></EmptyState>
      );
    }
    return (
      <>
        {groupByStatus(bills.data, today).map((group) => (
          <section
            key={group.status}
            aria-label={GROUP_TITLES[group.status]}
            className="mt-6"
          >
            <h2
              className="text-sm font-bold"
              style={{ color: "var(--color-text-secondary)" }}
            >
              {GROUP_TITLES[group.status]}
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3">
              {group.items.map((bill) => (
                <BillCard
                  key={bill.id}
                  bill={bill}
                  today={today}
                  onPay={requestPay}
                />
              ))}
            </div>
          </section>
        ))}
        <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
          <p
            role="status"
            className="text-xs"
            style={{ color: "var(--color-text-secondary)" }}
          >
            {total.data !== undefined &&
              `Showing ${bills.data.length} of ${total.data} bill${total.data === 1 ? "" : "s"}`}
          </p>
          {bills.hasNextPage && (
            <Button
              variant="secondary"
              disabled={bills.isFetchingNextPage}
              onClick={() => bills.fetchNextPage()}
            >
              {bills.isFetchingNextPage ? "Loading…" : "Load more"}
            </Button>
          )}
        </div>
      </>
    );
  }

  return (
    <Layout variant="panel">
      <PayBillDialog bill={paying} onClose={close} />
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1
          className="font-display text-lg font-bold"
          style={{ color: "var(--color-text-primary)" }}
        >
          Upcoming Bills
        </h1>
        <ButtonLink to="/bills/new" state={{ from: `${pathname}${search}` }}>
          + Add Bill
        </ButtonLink>
      </div>

      <div
        role="group"
        aria-label="Status"
        className="mt-5 flex gap-4 border-b sm:gap-6"
        style={{ borderColor: "var(--color-border-soft)" }}
      >
        {STATUS_TABS.map((tab) => {
          const isOn = filters.status === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              aria-pressed={isOn}
              onClick={() =>
                update({ status: tab.value as BillListFilters["status"] })
              }
              className="-mb-px border-b-2 pb-2 text-sm hover:opacity-70"
              style={{
                borderColor: isOn
                  ? "var(--color-btn-primary-bg)"
                  : "transparent",
                color: "var(--color-text-primary)",
                fontWeight: isOn ? 700 : 400,
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4">
        <SearchBar
          id="search-bills"
          label="Search bills"
          value={text}
          onChange={setText}
        />
      </div>

      <div className="mt-3 flex flex-col gap-2 md:flex-row md:items-center">
        <ScrollRow>
          <FilterChip
            label="Method"
            value={
              isPaymentMethod(filters.method)
                ? paymentMethodLabel(filters.method)
                : undefined
            }
            onClear={() => update({ method: "" })}
          >
            {(closeChip) => (
              <FilterOptions
                legend="Payment method"
                value={filters.method}
                options={METHOD_OPTIONS}
                onPick={(method) => {
                  update({ method });
                  closeChip();
                }}
              />
            )}
          </FilterChip>
        </ScrollRow>

        {hasFilters && (
          <button
            type="button"
            onClick={clear}
            className="ml-auto flex shrink-0 items-center gap-1 text-sm hover:opacity-70"
            style={{ color: "var(--color-text-secondary)" }}
          >
            <X size={14} aria-hidden="true" />
            Clear filters
          </button>
        )}
      </div>

      {renderList()}
    </Layout>
  );
}
