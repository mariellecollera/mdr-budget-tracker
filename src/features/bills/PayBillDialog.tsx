import { useState } from "react";
import { FieldLabel, TextInput } from "../../components/FormField";
import Modal from "../../components/Modal";
import { useToast } from "../../context/ToastContext";
import { advanceDueDate, shortDueDate } from "../../lib/billDates";
import { saveErrorMessage } from "../../lib/errorMessage";
import { formatCurrency, isPlausibleDate, todayISO } from "../../lib/format";
import type { Bill } from "../../types";
import { amountError } from "../transactions/form";
import { UndoIncompleteError } from "./api";
import { usePayBill, useUndoPayment } from "./hooks";

/** How long the Undo button stays on screen. */
const UNDO_MS = 5000;

function PayForm({ bill, onClose }: { bill: Bill; onClose: () => void }) {
  const { showToast } = useToast();
  const pay = usePayBill();
  const undo = useUndoPayment();
  const [amount, setAmount] = useState(String(bill.amount));
  const [date, setDate] = useState(todayISO);
  const [errors, setErrors] = useState<{ amount?: string; date?: string }>({});

  const next = advanceDueDate(bill.nextDueDate, bill.frequency, bill.dueDay);

  async function confirm() {
    if (pay.isPending) return;
    const found = {
      amount: amountError(amount),
      date: !date
        ? "Enter a date"
        : isPlausibleDate(date)
          ? undefined
          : "Enter a valid date",
    };
    setErrors(found);
    if (found.amount || found.date) return;

    try {
      const payment = await pay.mutateAsync({
        bill,
        amount: Number(amount),
        paidOn: date,
      });
      onClose();
      showToast(`${bill.name} marked as paid.`, {
        duration: UNDO_MS,
        action: {
          label: "Undo",
          // The page may be gone by then, so this reports for itself.
          onClick: () =>
            undo.mutateAsync(payment).then(
              () => showToast("Payment undone."),
              (error: unknown) =>
                showToast(
                  error instanceof UndoIncompleteError
                    ? `The payment was removed, but ${bill.name} could not be restored. Edit its due date.`
                    : saveErrorMessage(error),
                ),
            ),
        },
      });
    } catch (error) {
      showToast(saveErrorMessage(error));
    }
  }

  return (
    <Modal
      isOpen
      onClose={() => !pay.isPending && onClose()}
      onConfirm={confirm}
      title={`Mark ${bill.name} as paid?`}
      message={
        next
          ? `This records an expense and moves the due date to ${shortDueDate(next.nextDueDate, todayISO())}.`
          : "This records an expense. A one-time bill ends once it is paid."
      }
      confirmLabel={pay.isPending ? "Saving…" : "Mark as paid"}
      cancelLabel="Cancel"
      confirmDisabled={pay.isPending}
    >
      <div className="mt-5 flex flex-col gap-4">
        <div>
          <FieldLabel htmlFor="pay-amount">Amount</FieldLabel>
          <TextInput
            id="pay-amount"
            type="number"
            step="0.01"
            min="0"
            value={amount}
            onChange={setAmount}
            error={errors.amount}
          />
          {Number(amount) !== bill.amount && !errors.amount && (
            <p
              className="mt-1 text-xs"
              style={{ color: "var(--color-text-secondary)" }}
            >
              The bill says {formatCurrency(bill.amount)}.
            </p>
          )}
        </div>
        <div>
          <FieldLabel htmlFor="pay-date">Date paid</FieldLabel>
          <TextInput
            id="pay-date"
            type="date"
            value={date}
            onChange={setDate}
            error={errors.date}
          />
        </div>
      </div>
    </Modal>
  );
}

/** The confirm for "Mark as paid". Renders nothing without a bill. */
export default function PayBillDialog({
  bill,
  onClose,
}: {
  bill: Bill | null;
  onClose: () => void;
}) {
  // A new key resets the fields for each bill.
  return bill ? <PayForm key={bill.id} bill={bill} onClose={onClose} /> : null;
}
