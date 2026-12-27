import { FieldLabel, SelectInput, TextInput } from "../../components/FormField";
import { BILL_FREQUENCIES } from "../../lib/billFrequencies";
import { categoriesFor } from "../../lib/categories";
import { PAYMENT_METHODS } from "../../lib/paymentMethods";
import type {
  BillFrequency,
  Category,
  PaymentMethod,
} from "../../types";
import { MAX_NAME_LENGTH, MAX_NOTE_LENGTH } from "../transactions/form";
import type { BillForm, BillFormErrors } from "./form";

/** The usual bill categories go first, then the rest. */
const COMMON: Category[] = [
  "Bills and utilities",
  "Subscriptions",
  "Loans and debt",
];
const BILL_CATEGORIES: Category[] = [
  ...COMMON,
  ...categoriesFor("Expense").filter((c) => !COMMON.includes(c)),
];

/** The inputs that Add and Edit share, in the design's order. */
export default function BillFields({
  form,
  errors,
  onChange,
  showActive,
}: {
  form: BillForm;
  errors: BillFormErrors;
  onChange: (form: BillForm) => void;
  /** Only a saved bill can be switched off. */
  showActive: boolean;
}) {
  function set<K extends keyof BillForm>(field: K, value: BillForm[K]) {
    onChange({ ...form, [field]: value });
  }

  return (
    <div className="mt-6 flex flex-col gap-5">
      <div>
        <FieldLabel htmlFor="bill-name">Name</FieldLabel>
        <TextInput
          id="bill-name"
          value={form.name}
          onChange={(value) => set("name", value)}
          placeholder="e.g. Internet"
          maxLength={MAX_NAME_LENGTH}
          error={errors.name}
        />
      </div>
      <div>
        <FieldLabel htmlFor="bill-amount">Amount</FieldLabel>
        <TextInput
          id="bill-amount"
          type="number"
          step="0.01"
          min="0"
          value={form.amount}
          onChange={(value) => set("amount", value)}
          placeholder="0.00"
          error={errors.amount}
        />
      </div>
      <div>
        <FieldLabel htmlFor="bill-frequency">Frequency</FieldLabel>
        <SelectInput
          id="bill-frequency"
          value={form.frequency}
          onChange={(value) => set("frequency", value as BillFrequency)}
          options={BILL_FREQUENCIES}
          placeholder="Select a frequency"
          error={errors.frequency}
        />
      </div>
      <div>
        <FieldLabel htmlFor="bill-due-date">Due date</FieldLabel>
        <TextInput
          id="bill-due-date"
          type="date"
          value={form.nextDueDate}
          onChange={(value) => set("nextDueDate", value)}
          error={errors.nextDueDate}
        />
      </div>
      <div>
        <FieldLabel htmlFor="bill-category">Category</FieldLabel>
        <SelectInput
          id="bill-category"
          value={form.category}
          onChange={(value) => set("category", value as Category)}
          options={BILL_CATEGORIES}
          placeholder="Select a category"
          error={errors.category}
        />
      </div>
      <div>
        <FieldLabel htmlFor="bill-payment-method">Payment method</FieldLabel>
        <SelectInput
          id="bill-payment-method"
          value={form.paymentMethod}
          onChange={(value) => set("paymentMethod", value as PaymentMethod)}
          options={PAYMENT_METHODS}
          placeholder="Select a method"
          error={errors.paymentMethod}
        />
      </div>
      <div>
        <FieldLabel htmlFor="bill-note">Note</FieldLabel>
        <TextInput
          id="bill-note"
          value={form.note}
          onChange={(value) => set("note", value)}
          placeholder="Optional note"
          maxLength={MAX_NOTE_LENGTH}
          error={errors.note}
        />
        <p
          className="mt-1 text-right text-xs"
          style={{ color: "var(--color-text-secondary)" }}
        >
          {form.note.length}/{MAX_NOTE_LENGTH}
        </p>
      </div>
      {showActive && (
        <label
          className="flex cursor-pointer items-start gap-3 text-sm"
          style={{ color: "var(--color-text-primary)" }}
        >
          <input
            type="checkbox"
            role="switch"
            checked={form.isActive}
            onChange={(e) => set("isActive", e.target.checked)}
            className="mt-0.5 size-4"
            style={{ accentColor: "var(--color-btn-primary-bg)" }}
          />
          <span>
            <span className="font-display font-bold">Active</span>
            <span
              className="mt-1 block text-xs"
              style={{ color: "var(--color-text-secondary)" }}
            >
              Inactive bills are hidden from Home and Bills and never come due.
            </span>
          </span>
        </label>
      )}
    </div>
  );
}
