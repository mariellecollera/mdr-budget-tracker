import { useQuery } from "@tanstack/react-query";
import { ArrowLeftRight, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import Button from "../../components/Button";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import FilterChip from "../../components/FilterChip";
import Layout from "../../components/Layout";
import ScrollRow from "../../components/ScrollRow";
import SearchBar from "../../components/SearchBar";
import Skeleton from "../../components/Skeleton";
import TransactionCard from "../../components/TransactionCard";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { TextInput } from "../../components/FormField";
import { CATEGORY_NAMES, categoriesFor } from "../../lib/categories";
import { formatDateGroup, isPlausibleDate, todayISO } from "../../lib/format";
import {
  isPaymentMethod,
  PAYMENT_METHODS,
  paymentMethodLabel,
} from "../../lib/paymentMethods";
import type { Transaction, TxnType } from "../../types";
import FilterOptions from "./FilterOptions";
import {
  rangeLabel,
  readFilters,
  toQuery,
  writeFilters,
  type DateRange,
  type ListFilters,
} from "./filters";
import {
  categoriesQuery,
  useTransactionCountQuery,
  useTransactionsQuery,
} from "./hooks";

const TYPE_TABS = [
  { value: "", label: "All" },
  { value: "Income", label: "Income" },
  { value: "Expense", label: "Expense" },
];

const METHOD_OPTIONS = [
  { value: "", label: "All methods" },
  ...PAYMENT_METHODS.map(({ value, label }) => ({ value, label })),
];

const RANGE_OPTIONS = [
  { value: "all", label: "All dates" },
  { value: "month", label: "This month" },
  { value: "last-month", label: "Last month" },
  { value: "custom", label: "Custom range" },
];

/** Splits a newest-first list wherever the date changes. */
function groupByDate(transactions: Transaction[]) {
  const groups: { date: string; items: Transaction[] }[] = [];
  for (const transaction of transactions) {
    const last = groups[groups.length - 1];
    if (last?.date === transaction.date) last.items.push(transaction);
    else groups.push({ date: transaction.date, items: [transaction] });
  }
  return groups;
}

/**
 * A date that is only passed on once it is a whole date. The field reports
 * every year it passes while someone types one (0002, 0020, ...), and keeping
 * each of those would redraw the list under their fingers.
 */
function DateField({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  min?: string;
  max?: string;
  onChange: (value: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  // Follow the address when something else changes it.
  const [kept, setKept] = useState(value);
  if (value !== kept) {
    setKept(value);
    setDraft(value);
  }

  function handleChange(next: string) {
    setDraft(next);
    if (next === "" || isPlausibleDate(next)) onChange(next);
  }

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1 block text-sm"
        style={{ color: "var(--color-text-primary)" }}
      >
        {label}
      </label>
      <TextInput
        id={id}
        type="date"
        value={draft}
        min={min}
        max={max}
        onChange={handleChange}
      />
    </div>
  );
}

export default function Transactions() {
  const { pathname, search } = useLocation();
  const [params, setParams] = useSearchParams();
  const filters = readFilters(params);
  const today = todayISO();

  // Typing stays in the box and reaches the address once it pauses.
  const [text, setText] = useState(filters.search);
  const typed = useDebouncedValue(text);

  // Follow the address when something else changes it, such as the
  // Transactions tab, so an old search can't come back.
  const [addressSearch, setAddressSearch] = useState(filters.search);
  if (filters.search !== addressSearch) {
    setAddressSearch(filters.search);
    if (filters.search !== typed) setText(filters.search);
  }

  function update(changes: Partial<ListFilters>) {
    setParams(writeFilters({ ...filters, search: text, ...changes }), {
      replace: true,
    });
  }

  useEffect(() => {
    if (typed === filters.search) return;
    setParams(writeFilters({ ...filters, search: typed }), { replace: true });
    // Only a finished edit of the search box should write the address.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed]);

  const categories = useQuery(categoriesQuery);
  const query = toQuery(filters, categories.data ?? [], today);
  const transactions = useTransactionsQuery(query);
  const total = useTransactionCountQuery(query);
  // The type tabs are a view, not a filter to clear: only the search and the
  // chips count.
  const hasFilters = Boolean(
    text ||
      filters.category ||
      isPaymentMethod(filters.method) ||
      filters.range !== "all",
  );

  const categoryNames = filters.type
    ? categoriesFor(filters.type)
    : CATEGORY_NAMES;

  /** Empties the search and the chips, staying on the current type tab. */
  function clear() {
    setText("");
    setParams(filters.type ? { type: filters.type } : {}, { replace: true });
  }

  function renderList() {
    if (transactions.isError && !transactions.data) {
      return (
        <ErrorState
          message="Couldn't load your transactions."
          onRetry={transactions.refetch}
        />
      );
    }
    if (!transactions.data) {
      return (
        <div className="mt-6 grid grid-cols-1 gap-3">
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      );
    }
    if (transactions.data.length === 0) {
      const kind = filters.type.toLowerCase();
      return hasFilters ? (
        <EmptyState
          icon={Search}
          title="No matching transactions"
          body="Try a different search or filter."
        >
          <Button variant="secondary" onClick={clear}>
            Clear filters
          </Button>
        </EmptyState>
      ) : (
        <EmptyState
          icon={ArrowLeftRight}
          title={kind ? `No ${kind} transactions yet` : "No transactions yet"}
          body={`Use + Add Transaction to log your first ${kind || "income or expense"}.`}
        />
      );
    }
    return (
      <>
        {groupByDate(transactions.data).map((group) => (
          <section key={group.date} className="mt-6">
            <h2
              className="text-sm font-bold"
              style={{ color: "var(--color-text-secondary)" }}
            >
              {formatDateGroup(group.date, today)}
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3">
              {group.items.map((t) => (
                <TransactionCard key={t.id} transaction={t} />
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
              `Showing ${transactions.data.length} of ${total.data} transaction${total.data === 1 ? "" : "s"}`}
          </p>
          {transactions.hasNextPage && (
            <Button
              variant="secondary"
              disabled={transactions.isFetchingNextPage}
              onClick={() => transactions.fetchNextPage()}
            >
              {transactions.isFetchingNextPage ? "Loading…" : "Load more"}
            </Button>
          )}
        </div>
      </>
    );
  }

  return (
    <Layout variant="panel">
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1
          className="font-display text-lg font-bold"
          style={{ color: "var(--color-text-primary)" }}
        >
          All Transactions
        </h1>
        <Link to="/transactions/new" state={{ from: `${pathname}${search}` }}>
          <Button variant="primary">+ Add Transaction</Button>
        </Link>
      </div>

      <div
        role="group"
        aria-label="Type"
        className="mt-5 flex gap-6 border-b"
        style={{ borderColor: "var(--color-border-soft)" }}
      >
        {TYPE_TABS.map((tab) => {
          const isOn = filters.type === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              aria-pressed={isOn}
              onClick={() => {
                const type = tab.value as TxnType | "";
                // Drop a category the new type doesn't have.
                const keeps =
                  !type ||
                  categoriesFor(type).some((c) => c === filters.category);
                update({ type, category: keeps ? filters.category : "" });
              }}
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
        <SearchBar id="search-transactions" value={text} onChange={setText} />
      </div>

      <div className="mt-3 flex flex-col gap-2 md:flex-row md:items-center">
        <ScrollRow>
          <FilterChip
            label="Category"
            value={filters.category || undefined}
            onClear={() => update({ category: "" })}
          >
            {(close) => (
              <FilterOptions
                legend="Category"
                value={filters.category}
                options={[
                  { value: "", label: "All categories" },
                  ...categoryNames.map((name) => ({ value: name, label: name })),
                ]}
                onPick={(category) => {
                  update({ category });
                  close();
                }}
              />
            )}
          </FilterChip>
          <FilterChip
            label="Method"
            value={
              isPaymentMethod(filters.method)
                ? paymentMethodLabel(filters.method)
                : undefined
            }
            onClear={() => update({ method: "" })}
          >
            {(close) => (
              <FilterOptions
                legend="Payment method"
                value={filters.method}
                options={METHOD_OPTIONS}
                onPick={(method) => {
                  update({ method });
                  close();
                }}
              />
            )}
          </FilterChip>
          <FilterChip
            label="Date"
            value={rangeLabel(filters, today)}
            onClear={() => update({ range: "all" })}
            wide={filters.range === "custom"}
          >
            {(close) => (
              // A custom range sits beside the choices on desktop.
              <div className="flex flex-col gap-3 md:flex-row">
                <div className="md:flex-1">
                  <FilterOptions
                    legend="Date"
                    value={filters.range}
                    options={RANGE_OPTIONS}
                    onPick={(range) => {
                      update({ range: range as DateRange });
                      // Custom still needs its dates.
                      if (range !== "custom") close();
                    }}
                  />
                </div>
                {filters.range === "custom" && (
                  <div
                    className="flex flex-col gap-3 px-2 md:flex-1 md:border-l md:pl-4"
                    style={{ borderColor: "var(--color-border-soft)" }}
                  >
                    <DateField
                      id="filter-from"
                      label="From"
                      value={filters.from}
                      max={filters.to || undefined}
                      onChange={(from) => update({ from })}
                    />
                    <DateField
                      id="filter-to"
                      label="To"
                      value={filters.to}
                      min={filters.from || undefined}
                      onChange={(to) => update({ to })}
                    />
                  </div>
                )}
              </div>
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
