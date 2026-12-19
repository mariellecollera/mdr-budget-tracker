import { FieldLabel, SelectInput, TextInput } from "../../components/FormField";
import TypeToggle from "../../components/TypeToggle";
import { categoriesFor } from "../../lib/categories";
import { todayISO } from "../../lib/format";
import { PAYMENT_METHODS } from "../../lib/paymentMethods";
import { TYPES } from "../../lib/typetoggle";
import type { Category, PaymentMethod } from "../../types";
import {
  isFarFuture,
  MAX_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  withType,
  type TransactionForm,
  type TransactionFormErrors,
} from "./form";

/** The inputs that Add and Edit share, in the design's order. */
export default function TransactionFields({
  form,
  errors,
  onChange,
}: {
  form: TransactionForm;
  errors: TransactionFormErrors;
  onChange: (form: TransactionForm) => void;
}) {
  function set<K extends keyof TransactionForm>(
    field: K,
    value: TransactionForm[K],
  ) {
    onChange({ ...form, [field]: value });
  }

  return (
    <div className="mt-6 flex flex-col gap-5">
      <TypeToggle
        label="Type"
        choices={TYPES}
        value={form.type}
        onChange={(type) => onChange(withType(form, type))}
      />
      <div>
        <FieldLabel htmlFor="transaction-name">Name</FieldLabel>
        <TextInput
          id="transaction-name"
          value={form.name}
          onChange={(value) => set("name", value)}
          placeholder="e.g. Grocery Run"
          maxLength={MAX_NAME_LENGTH}
          error={errors.name}
        />
      </div>
      <div>
        <FieldLabel htmlFor="amount">Amount</FieldLabel>
        <TextInput
          id="amount"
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
        <FieldLabel htmlFor="date">Date</FieldLabel>
        <TextInput
          id="date"
          type="date"
          value={form.date}
          onChange={(value) => set("date", value)}
          error={errors.date}
        />
        {isFarFuture(form.date, todayISO()) && (
          <p
            role="status"
            className="mt-1 text-xs"
            style={{ color: "var(--color-text-secondary)" }}
          >
            That date is over a year from today.
          </p>
        )}
      </div>
      <div>
        <FieldLabel htmlFor="category">Category</FieldLabel>
        <SelectInput
          id="category"
          value={form.category}
          onChange={(value) => set("category", value as Category)}
          options={categoriesFor(form.type)}
          placeholder="Select a category"
          error={errors.category}
        />
      </div>
      <div>
        <FieldLabel htmlFor="payment-method">Payment method</FieldLabel>
        <SelectInput
          id="payment-method"
          value={form.paymentMethod}
          onChange={(value) => set("paymentMethod", value as PaymentMethod)}
          options={PAYMENT_METHODS}
        />
      </div>
      <div>
        <FieldLabel htmlFor="note">Note</FieldLabel>
        <TextInput
          id="note"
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
    </div>
  );
}
