import { isCategoryFor } from "../../lib/categories";
import { isPlausibleDate } from "../../lib/format";
import type {
  Category,
  PaymentMethod,
  TransactionInput,
  TxnType,
} from "../../types";

/** Form state for the add and edit transaction screens. */
export interface TransactionForm {
  name: string;
  date: string;
  type: TxnType;
  /** Empty until the user picks one. */
  category: Category | "";
  /** Kept as a string while typing; converted to a number on save. */
  amount: string;
  paymentMethod: PaymentMethod;
  note: string;
}

export type TransactionFormErrors = Partial<Record<keyof TransactionForm, string>>;

/** Switches the type, clearing a category the new type doesn't offer. */
export function withType(
  form: TransactionForm,
  type: TxnType,
): TransactionForm {
  return {
    ...form,
    type,
    category: isCategoryFor(type, form.category) ? form.category : "",
  };
}

export const MAX_NAME_LENGTH = 60;
export const MAX_NOTE_LENGTH = 200;
/** The database refuses this much or more. */
const MAX_AMOUNT = 10_000_000_000;

function nameError(name: string): string | undefined {
  const length = name.trim().length;
  if (length === 0) return "Give this transaction a name";
  if (length > MAX_NAME_LENGTH) {
    return `Use ${MAX_NAME_LENGTH} characters or fewer`;
  }
  return undefined;
}

export function amountError(amount: string): string | undefined {
  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) {
    return "Enter an amount greater than ₱0.00";
  }
  if (value >= MAX_AMOUNT) return "Enter an amount below ₱10,000,000,000";
  // The database would round away anything past centavos.
  if (Number(value.toFixed(2)) !== value) return "Use at most 2 decimal places";
  return undefined;
}

/**
 * Checks the form against the database's rules. Returns the transaction to
 * save, or the message for each field that failed.
 */
export function parseForm(
  form: TransactionForm,
):
  | { input: TransactionInput; errors?: never }
  | { input?: never; errors: TransactionFormErrors } {
  const errors: TransactionFormErrors = {};
  const name = nameError(form.name);
  const amount = amountError(form.amount);
  if (name) errors.name = name;
  if (amount) errors.amount = amount;
  if (!form.date) errors.date = "Enter a date";
  else if (!isPlausibleDate(form.date)) errors.date = "Enter a valid date";
  if (form.category === "") errors.category = "Pick a category";
  if (form.note.trim().length > MAX_NOTE_LENGTH) {
    errors.note = `Notes can be up to ${MAX_NOTE_LENGTH} characters`;
  }

  if (form.category === "" || Object.keys(errors).length > 0) {
    return { errors };
  }
  return {
    input: {
      name: form.name.trim(),
      date: form.date,
      type: form.type,
      category: form.category,
      amount: Number(form.amount),
      paymentMethod: form.paymentMethod,
      note: form.note.trim(),
    },
  };
}

/** Worth a second look, though it can still be saved. */
export function isFarFuture(date: string, today: string): boolean {
  const nextYear = `${Number(today.slice(0, 4)) + 1}${today.slice(4)}`;
  return date > nextYear;
}
