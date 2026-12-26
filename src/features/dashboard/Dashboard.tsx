import { ArrowLeftRight, ArrowRight, Receipt } from "lucide-react";
import { Link } from "react-router-dom";
import BillCard from "../../components/BillCard";
import Button from "../../components/Button";
import ButtonLink from "../../components/ButtonLink";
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
import { scrollToTopOnClick } from "../../lib/scroll";
import { useUpcomingBillsQuery } from "../bills/hooks";
import PayBillDialog from "../bills/PayBillDialog";
import { usePayDialog } from "../bills/usePayDialog";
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
        className="font-display text-base sm:text-lg"
        style={{ color: "var(--color-text-primary)" }}
      >
        {title}
      </h2>
      <TextLink
        to={linkTo}
        className="shrink-0 whitespace-nowrap"
        // The next page opens at its top, not where Home was scrolled to.
        onClick={scrollToTopOnClick}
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

function Balance() {
  const { data, isError, refetch } = useSummaryQuery();

  // A failed refresh keeps the data already on screen.
  if (isError && !data) {
    return (
      <ErrorState message="Couldn't load your balance." onRetry={refetch} />
    );
  }
  if (!data) return <Skeleton className="h-8" />;

  const balance = data.income - data.expenses;
  return (
    <p
      className="font-display text-2xl"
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

  if (isError && !data) {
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
    <div className="flex flex-wrap gap-x-6 gap-y-3">
      {totals.map(({ label, amount }) => (
        <div key={label} className="min-w-[140px]">
          <p
            className="font-display text-sm"
            style={{ color: "var(--color-text-primary)" }}
          >
            {label}
          </p>
          <p
            className="mt-1 font-display text-base"
            style={{ color: "var(--color-text-primary)" }}
          >
            {formatCurrency(amount)}
          </p>
        </div>
      ))}
    </div>
  );
}

function UpcomingBills() {
  const today = todayISO();
  const { data, isError, refetch } = useUpcomingBillsQuery(today);
  const { paying, requestPay, close } = usePayDialog();

  function renderList() {
    if (isError && !data) {
      return (
        <ErrorState message="Couldn't load your bills." onRetry={refetch} />
      );
    }
    if (!data) {
      return (
        <div className="grid grid-cols-1 gap-3">
          <Skeleton />
          <Skeleton />
        </div>
      );
    }
    if (data.length === 0) {
      return (
        <EmptyState
          boxed
          icon={Receipt}
          title="No bills yet"
          body="No bills fall due in the next 7 days."
        >
          <ButtonLink
            to="/bills/new"
            state={{ from: "/" }}
            onClick={scrollToTopOnClick}
          >
            + Add Bill
          </ButtonLink>
        </EmptyState>
      );
    }
    return (
      <div className="grid grid-cols-1 gap-3">
        {data.map((bill) => (
          <BillCard
            key={bill.id}
            bill={bill}
            today={today}
            onPay={requestPay}
          />
        ))}
      </div>
    );
  }

  return (
    <section aria-label="Upcoming bills">
      <PayBillDialog bill={paying} onClose={close} />
      <SectionHeading
        title="Upcoming Bills"
        linkTo="/bills"
        linkLabel="View all bills"
      />
      <div className="mt-4">{renderList()}</div>
    </section>
  );
}

function RecentTransactions() {
  const { data, isError, refetch } = useRecentTransactionsQuery();

  function renderList() {
    if (isError && !data) {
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
        <EmptyState
          boxed
          icon={ArrowLeftRight}
          title="No transactions yet"
          body="Add your first transaction."
        >
          <Link to="/transactions/new" state={{ from: "/" }}>
            <Button variant="primary">+ Add Transaction</Button>
          </Link>
        </EmptyState>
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
  const { name, isNameKnown } = useCurrentUser();

  return (
    <Layout variant="panel">
      <h1
        className="font-display text-lg font-bold"
        style={{ color: "var(--color-text-primary)" }}
      >
        {/* The name waits for the profile, so an email prefix never flashes. */}
        {isNameKnown ? `Welcome back, ${name}` : "Welcome back"}
      </h1>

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
