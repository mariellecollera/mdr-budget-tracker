import { ArrowLeftRight, ArrowRight, Receipt } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/Button";
import EmptyState from "../../components/EmptyState";
import ErrorState from "../../components/ErrorState";
import Layout from "../../components/Layout";
import Skeleton from "../../components/Skeleton";
import TextLink from "../../components/TextLink";
import TransactionCard from "../../components/TransactionCard";
import Widget from "../../components/Widget";
import {
  currencyColor,
  endOfMonth,
  formatCurrency,
  startOfMonth,
  todayISO,
} from "../../lib/format";
import { scrollToTop } from "../../lib/scroll";
import { useCurrentUser } from "../profile/hooks";
import { useSummaryQuery } from "../summary/hooks";
import { useRecentTransactionsQuery } from "../transactions/hooks";

/** A section title with a link to the full page, as in the design. */
function SectionHeading({
  title,
  linkTo,
  linkLabel,
}: {
  title: string;
  linkTo: string;
  linkLabel: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2
        className="font-display text-base font-bold sm:text-lg"
        style={{ color: "var(--color-text-primary)" }}
      >
        {title}
      </h2>
      <TextLink
        to={linkTo}
        className="shrink-0 whitespace-nowrap"
        // The next page opens at its top, not where Home was scrolled to.
        onClick={scrollToTop}
      >
        {/* Phones show "View all"; the full label stays for screen readers. */}
        <span aria-hidden="true" className="sm:hidden">
          View all
        </span>
        <span className="sr-only sm:not-sr-only">{linkLabel}</span>
        <ArrowRight size={16} aria-hidden="true" />
      </TextLink>
    </div>
  );
}

/** Dashed box that holds an empty section's message. */
function EmptyBox({ children }: { children: ReactNode }) {
  return (
    <div
      className="mt-4 rounded-2xl"
      style={{ border: "1px dashed var(--color-border-soft)" }}
    >
      {children}
    </div>
  );
}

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
    <p
      className="font-display text-2xl font-bold"
      style={{ color: currencyColor(balance) }}
    >
      {formatCurrency(balance)}
    </p>
  );
}

function MonthTotals() {
  const today = todayISO();
  const { data, isError, refetch } = useSummaryQuery({
    start: startOfMonth(today),
    end: endOfMonth(today),
  });

  if (isError) {
    return (
      <ErrorState
        message="Couldn't load this month's totals."
        onRetry={refetch}
      />
    );
  }
  if (!data) return <Skeleton className="h-14" />;

  const totals = [
    { label: "Total Income", amount: data.income },
    { label: "Total Expenses", amount: data.expenses },
  ];
  return (
    <div>
      <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
        This month
      </p>
      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-3">
        {totals.map(({ label, amount }) => (
          <div key={label} className="min-w-[140px]">
            <p
              className="font-display text-sm"
              style={{ color: "var(--color-text-primary)" }}
            >
              {label}
            </p>
            <p
              className="mt-1 font-display text-base font-bold"
              style={{ color: "var(--color-text-primary)" }}
            >
              {formatCurrency(amount)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Bills arrive in step 8; until then the card says nothing is due. */
function UpcomingBills() {
  return (
    <section aria-label="Upcoming bills">
      <SectionHeading
        title="Upcoming Bills"
        linkTo="/bills"
        linkLabel="View all bills"
      />
      <EmptyBox>
        <EmptyState
          icon={Receipt}
          title="Nothing due"
          body="No bills fall due in the next 7 days."
        />
      </EmptyBox>
    </section>
  );
}

function RecentTransactions() {
  const { data, isError, refetch } = useRecentTransactionsQuery();

  function renderList() {
    if (isError) {
      return (
        <ErrorState
          message="Couldn't load your transactions."
          onRetry={refetch}
        />
      );
    }
    if (!data) {
      return (
        <div className="grid grid-cols-1 gap-3">
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      );
    }
    if (data.length === 0) {
      return (
        <EmptyBox>
          <EmptyState
            icon={ArrowLeftRight}
            title="No transactions yet"
            body="Add your first transaction to start refining your budget."
          >
            <Link to="/transactions/new" state={{ from: "/" }}>
              <Button variant="primary">+ Add Transaction</Button>
            </Link>
          </EmptyState>
        </EmptyBox>
      );
    }
    return (
      <div className="grid grid-cols-1 gap-3">
        {data.map((t) => (
          <TransactionCard key={t.id} transaction={t} />
        ))}
      </div>
    );
  }

  return (
    <section aria-label="Recent transactions">
      <SectionHeading
        title="Recent Transactions"
        linkTo="/transactions"
        linkLabel="View all transactions"
      />
      <div className="mt-4">{renderList()}</div>
    </section>
  );
}

export default function Dashboard() {
  const { name } = useCurrentUser();

  return (
    <Layout variant="panel">
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1
          className="font-display text-lg font-bold"
          style={{ color: "var(--color-text-primary)" }}
        >
          Welcome back, {name}
        </h1>
        <Link to="/transactions/new" state={{ from: "/" }}>
          <Button variant="primary">+ Add Transaction</Button>
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <Widget title="Current Balance">
          <Balance />
        </Widget>
        <Widget title="Quick Summary">
          <MonthTotals />
        </Widget>
      </div>

      <div className="mt-8">
        <UpcomingBills />
      </div>
      <div className="mt-8">
        <RecentTransactions />
      </div>
    </Layout>
  );
}
