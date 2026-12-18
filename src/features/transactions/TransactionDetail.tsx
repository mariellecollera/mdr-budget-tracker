import { useRef, useState, type SyntheticEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Layout from "../../components/Layout";
import TextLink from "../../components/TextLink";
import Button from "../../components/Button";
import Modal from "../../components/Modal";
import Badge from "../../components/Badge";
import ErrorState from "../../components/ErrorState";
import Skeleton from "../../components/Skeleton";
import {
  CATEGORY_BADGE_BACKGROUNDS,
  CATEGORY_COLORS,
} from "../../lib/categories";
import { FieldLabel } from "../../components/FormField";
import { useClickOutside } from "../../hooks/useClickOutside";
import { saveErrorMessage } from "../../lib/errorMessage";
import { formatCurrency, formatDisplayDate } from "../../lib/format";
import { paymentMethodLabel } from "../../lib/paymentMethods";
import { useToast } from "../../context/ToastContext";
import { useDemoPrompt } from "../auth/useDemoPrompt";
import { useSession } from "../auth/useSession";
import {
  parseForm,
  type TransactionForm,
  type TransactionFormErrors,
} from "./form";
import {
  useDeleteTransaction,
  useTransactionQuery,
  useUpdateTransaction,
} from "./hooks";
import { useReturnTo } from "./returnTo";
import TransactionFields from "./TransactionFields";

export default function TransactionDetail() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const back = useReturnTo();
  const { showToast } = useToast();
  const { isDemo } = useSession();
  const { promptSignUp } = useDemoPrompt();
  const { data: transaction, isError, refetch } = useTransactionQuery(id);
  const { mutate: updateTransaction, isPending: isSaving } =
    useUpdateTransaction();
  const { mutate: deleteTransaction, isPending: isDeleting } =
    useDeleteTransaction();

  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<TransactionForm | null>(null);
  const [errors, setErrors] = useState<TransactionFormErrors>({});
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  // Set on delete so we render nothing (instead of the "not found" message)
  // during the moment between the transaction vanishing and the redirect.
  const [isDeleted, setIsDeleted] = useState(false);
  const editFormRef = useRef(null);

  // While editing, show the discard-edits modal when the user clicks
  // outside the card. Paused while any modal is already open.
  useClickOutside(
    editFormRef,
    () => setIsEditOpen(true),
    isEditing && !isEditOpen && !isDeleteOpen,
  );

  if (!transaction) {
    if (isDeleted) return null;
    if (isError) {
      return (
        <Layout variant="modal">
          <ErrorState
            message="Couldn't load this transaction."
            onRetry={refetch}
          />
        </Layout>
      );
    }
    if (transaction === undefined) {
      return (
        <Layout variant="modal">
          <Skeleton className="h-64" />
        </Layout>
      );
    }
    return (
      <Layout variant="modal">
        <p style={{ color: "var(--color-text-primary)" }}>
          This transaction doesn't exist or was already deleted.
        </p>
        <Button className="mt-6" onClick={() => navigate(back.path)}>
          <ArrowLeft size={16} aria-hidden="true" />
          {back.label}
        </Button>
      </Layout>
    );
  }

  function startEditing() {
    if (!transaction) return;
    // The demo can't save, so say so now instead of after filling in a form.
    if (isDemo) return promptSignUp();
    setForm({
      name: transaction.name,
      date: transaction.date,
      type: transaction.type,
      category: transaction.category,
      amount: String(transaction.amount),
      paymentMethod: transaction.paymentMethod,
      note: transaction.note,
    });
    setErrors({});
    setIsEditing(true);
  }

  function handleSave(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!transaction || !form || isSaving) return;
    const { input, errors: found } = parseForm(form);
    setErrors(found ?? {});
    if (!input) return;

    updateTransaction(
      { id: transaction.id, input },
      {
        onSuccess: () => {
          setIsEditing(false);
          showToast("Transaction updated successfully!");
        },
        onError: (error) => showToast(saveErrorMessage(error)),
      },
    );
  }

  function handleDelete() {
    // Likewise, no confirmation dialog for something that can't happen.
    if (isDemo) return promptSignUp();
    setIsDeleteOpen(true);
  }

  function confirmDelete() {
    if (!transaction) return;
    setIsDeleteOpen(false);
    setIsDeleted(true);
    deleteTransaction(transaction.id, {
      onSuccess: () => {
        showToast("Transaction deleted successfully!");
        navigate(back.path);
      },
      onError: (error) => {
        setIsDeleted(false);
        showToast(saveErrorMessage(error));
      },
    });
  }

  function discardChanges() {
    setIsEditing(false);
    setIsEditOpen(false);
    showToast("Changes discarded.");
  }

  const isExpense = transaction.type === "Expense";

  return (
    <Layout variant="modal" clickOutsideRef={editFormRef}>
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={confirmDelete}
        title="Delete this transaction?"
        message="This action can’t be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
      />
      {isEditing && form ? (
        <form onSubmit={handleSave} noValidate>
          <div className="flex items-center justify-between">
            <h1
              className="font-display text-xl font-bold"
              style={{ color: "var(--color-text-primary)" }}
            >
              <span
                className="mr-3 inline-block w-1 align-middle"
                style={{
                  height: "1.1em",
                  backgroundColor: "var(--color-bg-accent)",
                }}
              />
              Edit Transaction
            </h1>
          </div>

          <TransactionFields form={form} errors={errors} onChange={setForm} />

          <Modal
            isOpen={isEditOpen}
            onClose={() => setIsEditOpen(false)}
            onConfirm={discardChanges}
            title="Discard edits?"
            message="Your edits haven't been saved. Leaving now will discard them."
            confirmLabel="Discard"
            cancelLabel="Keep editing"
          />

          <div className="mt-8 flex justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsEditOpen(true)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isSaving}>
              {isSaving ? "Saving…" : "Save"}
            </Button>
          </div>
        </form>
      ) : (
        <>
          <TextLink to={back.path} className="mb-4">
            <ArrowLeft size={16} aria-hidden="true" />
            {back.label}
          </TextLink>
          <div className="flex items-center justify-between">
            <h1
              className="font-display text-xl font-bold"
              style={{ color: "var(--color-text-primary)" }}
            >
              <span
                className="mr-3 inline-block w-1 align-middle"
                style={{
                  height: "1.1em",
                  backgroundColor: "var(--color-bg-accent)",
                }}
              />
              {transaction.name}
            </h1>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <FieldLabel>Date</FieldLabel>
              {formatDisplayDate(transaction.date)}
            </div>
            <div>
              <FieldLabel>Type</FieldLabel>

              <div
                className="w-fit rounded-lg px-4 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: isExpense
                    ? "var(--color-expense-bg)"
                    : "var(--color-income-bg)",
                  color: isExpense
                    ? "var(--color-expense-text)"
                    : "var(--color-income-text)",
                }}
              >
                {transaction.type}
              </div>
            </div>

            <div>
              <FieldLabel>Category</FieldLabel>
              <Badge
                color={CATEGORY_COLORS[transaction.category]}
                backgroundColor={
                  CATEGORY_BADGE_BACKGROUNDS[transaction.category]
                }
              >
                {transaction.category}
              </Badge>
            </div>
            <div>
              <FieldLabel>Amount</FieldLabel>
              {formatCurrency(transaction.amount)}
            </div>
            <div>
              <FieldLabel>Payment method</FieldLabel>
              {paymentMethodLabel(transaction.paymentMethod)}
            </div>
            {transaction.fromBill && (
              <div>
                <FieldLabel>Source</FieldLabel>
                Paid from a bill
              </div>
            )}
            {transaction.note && (
              <div className="break-words sm:col-span-2">
                <FieldLabel>Note</FieldLabel>
                {transaction.note}
              </div>
            )}
          </div>

          <div className="mt-10 flex items-center justify-end">
            <div className="flex gap-3">
              <Button
                variant="primary"
                onClick={startEditing}
                disabled={isDeleting}
              >
                Edit
              </Button>
              <Button
                variant="delete"
                onClick={handleDelete}
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting…" : "Delete"}
              </Button>
            </div>
          </div>
        </>
      )}
    </Layout>
  );
}
