import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/Button";
import Dropdown from "../../components/Dropdown";
import ErrorState from "../../components/ErrorState";
import Layout from "../../components/Layout";
import SearchBar from "../../components/SearchBar";
import Skeleton from "../../components/Skeleton";
import TextLink from "../../components/TextLink";
import TransactionCard from "../../components/TransactionCard";
import Widget from "../../components/Widget";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { CATEGORY_NAMES } from "../../lib/categories";
import { currencyColor, formatCurrency } from "../../lib/format";
import type { TxnType } from "../../types";
import { useSummaryQuery } from "../summary/hooks";
import type { TransactionFilters } from "../transactions/api";
import { categoriesQuery, useTransactionsQuery } from "../transactions/hooks";

const TYPE_OPTIONS = [
  { value: "All", label: "All Types" },
  { value: "Income", label: "Income" },
  { value: "Expense", label: "Expense" },
];

const CATEGORY_OPTIONS = [
  { value: "All", label: "All Categories" },
  ...CATEGORY_NAMES.map((c) => ({ value: c, label: c })),
];

function Balance() {
  const { data, isError, refetch } = useSummaryQuery();

  if (isError) {
    return (
      <ErrorState message="Couldn't load your balance." onRetry={refetch} />
    );
  }
  if (!data) return <Skeleton className="h-8" />;

  const balance = data.income - data.expenses;
  return (
    <div className="flex flex-wrap text-2xl items-center justify-between gap-2">
      <div
        className="flex flex-wrap items-center font-bold gap-3"
        style={{
          fontFamily: "var(--font-display)",
          color: currencyColor(balance),
        }}
      >
        {formatCurrency(balance)}
      </div>

      <TextLink to="/summary">
        View Summary
        <ArrowRight size={16} aria-hidden="true" />
      </TextLink>
    </div>
  );
}

function Message({ children }: { children: string }) {
  return (
    <p
      className="mt-10 text-center text-sm"
      style={{ color: "var(--color-text-secondary)" }}
    >
      {children}
    </p>
  );
}

export default function Dashboard() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const debouncedSearch = useDebouncedValue(search.trim());

  // The dropdown lists names; the database filters by id.
  const categories = useQuery(categoriesQuery);
  const filters: TransactionFilters = {
    search: debouncedSearch || undefined,
    type: typeFilter === "All" ? undefined : (typeFilter as TxnType),
    categoryIds:
      categoryFilter === "All"
        ? undefined
        : (categories.data ?? [])
            .filter((c) => c.name === categoryFilter)
            .map((c) => c.id),
  };
  const transactions = useTransactionsQuery(filters);
  const isFiltered = Boolean(
    filters.search || filters.type || filters.categoryIds,
  );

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
        <div className="mt-6 grid grid-cols-1 gap-4">
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      );
    }
    if (transactions.data.length === 0) {
      return (
        <Message>
          {isFiltered
            ? "No transactions match your filters yet."
            : "No data to refine yet. Add your first transaction."}
        </Message>
      );
    }
    return (
      <>
        <div className="mt-6 grid grid-cols-1 gap-4">
          {transactions.data.map((t) => (
            <TransactionCard key={t.id} transaction={t} />
          ))}
        </div>
        {transactions.hasNextPage && (
          <div className="mt-6 flex justify-center">
            <Button
              variant="secondary"
              disabled={transactions.isFetchingNextPage}
              onClick={() => transactions.fetchNextPage()}
            >
              {transactions.isFetchingNextPage ? "Loading…" : "Load more"}
            </Button>
          </div>
        )}
      </>
    );
  }

  return (
    <Layout variant="panel">
      <div className="grid grid-cols-1 gap-4">
        <Widget title="Current Balance">
          <Balance />
        </Widget>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="w-full sm:w-auto">
          <h2
            className="font-display text-lg font-bold"
            style={{ color: "var(--color-text-primary)" }}
          >
            Transactions
          </h2>
        </div>
        <Link to="/transactions/new" state={{ from: "/" }}>
          <Button variant="primary">+ Add Transaction</Button>
        </Link>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <div className="w-full sm:w-auto sm:flex-1">
          <SearchBar
            id="search-transactions"
            value={search}
            onChange={setSearch}
          />
        </div>
        <Dropdown
          id="filter-type"
          ariaLabel="Filter by type"
          value={typeFilter}
          onChange={setTypeFilter}
          options={TYPE_OPTIONS}
        />
        <Dropdown
          id="filter-category"
          ariaLabel="Filter by category"
          value={categoryFilter}
          onChange={setCategoryFilter}
          options={CATEGORY_OPTIONS}
        />
      </div>

      {renderList()}
    </Layout>
  );
}
