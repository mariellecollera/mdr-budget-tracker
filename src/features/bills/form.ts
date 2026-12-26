import { isPlausibleDate } from "../../lib/format";
import { isCategoryFor } from "../../lib/categories";
import type {
  Bill,
  BillFrequency,
  BillInput,
  Category,
  PaymentMethod,
} from "../../types";
import {
  amountError,
  MAX_NAME_LENGTH,
  MAX_NOTE_LENGTH,
} from "../transactions/form";

/** Form state for the add and edit bill screens. */
export interface BillForm {
  name: string;
  /** Kept as a string while typing; converted to a number on save. */
  amount: string;
  /** Empty until the user picks one. */
  frequency: BillFrequency | "";
  nextDueDate: string;
  /** Empty until the user picks one. */
  category: Category | "";
  paymentMethod: PaymentMethod | "";
  note: string;
  isActive: boolean;
}

export type BillFormErrors = Partial<Record<keyof BillForm, string>>;

export function formFromBill(bill: Bill): BillForm {
  return {
    name: bill.name,
    amount: String(bill.amount),
    frequency: bill.frequency,
    nextDueDate: bill.nextDueDate,
    category: bill.category,
    paymentMethod: bill.paymentMethod,
    note: bill.note,
    isActive: bill.isActive,
  };
}

function nameError(name: string): string | undefined {
  const length = name.trim().length;
  if (length === 0) return "Give this bill a name";
  if (length > MAX_NAME_LENGTH) {
    return `Use ${MAX_NAME_LENGTH} characters or fewer`;
  }
  return undefined;
}

/**
 * Checks the form against the database's rules. Returns the bill to save, or
 * the message for each field that failed.
 */
export function parseBillForm(
  form: BillForm,
):
  | { input: BillInput; errors?: never }
  | { input?: never; errors: BillFormErrors } {
  const errors: BillFormErrors = {};
  const name = nameError(form.name);
  const amount = amountError(form.amount);
  if (name) errors.name = name;
  if (amount) errors.amount = amount;
  if (form.frequency === "") errors.frequency = "Pick how often it repeats";
  if (!form.nextDueDate) errors.nextDueDate = "Enter a due date";
  else if (!isPlausibleDate(form.nextDueDate)) {
    errors.nextDueDate = "Enter a valid date";
  }
  if (form.category === "" || !isCategoryFor("Expense", form.category)) {
    errors.category = "Pick a category";
  }
  if (form.paymentMethod === "") errors.paymentMethod = "Pick a payment method";
  if (form.note.trim().length > MAX_NOTE_LENGTH) {
    errors.note = `Notes can be up to ${MAX_NOTE_LENGTH} characters`;
  }

  if (
    Object.keys(errors).length > 0 ||
    form.frequency === "" ||
    form.category === "" ||
    form.paymentMethod === ""
  ) {
    return { errors };
  }
  return {
    input: {
      name: form.name.trim(),
      amount: Number(form.amount),
      category: form.category,
      paymentMethod: form.paymentMethod,
      frequency: form.frequency,
      nextDueDate: form.nextDueDate,
      isActive: form.isActive,
      note: form.note.trim(),
    },
  };
}
