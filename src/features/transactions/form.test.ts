import { describe, expect, it } from "vitest";
import { parseForm, type TransactionForm } from "./form";

const FORM: TransactionForm = {
  name: "  Lunch  ",
  date: "2026-11-25",
  type: "Expense",
  category: "Food",
  amount: "120.50",
  paymentMethod: "cash",
};

describe("parseForm", () => {
  it("returns the transaction to save, with a trimmed name", () => {
    expect(parseForm(FORM).input).toEqual({
      ...FORM,
      name: "Lunch",
      amount: 120.5,
    });
  });

  it.each(["0.29", "1.15", "9999999999.99"])("accepts %s", (amount) => {
    expect(parseForm({ ...FORM, amount }).errors).toBeUndefined();
  });

  it.each([
    ["name", "   ", "Give this transaction a name"],
    ["name", "x".repeat(61), "Use 60 characters or fewer"],
    ["amount", "", "Enter an amount greater than ₱0.00"],
    ["amount", "0", "Enter an amount greater than ₱0.00"],
    ["amount", "-5", "Enter an amount greater than ₱0.00"],
    ["amount", "10000000000", "Enter an amount below ₱10,000,000,000"],
    ["amount", "1.005", "Use at most 2 decimal places"],
    ["date", "", "Enter a date"],
    ["category", "", "Pick a category"],
  ])("rejects the %s %j", (field, value, message) => {
    const result = parseForm({ ...FORM, [field]: value });

    expect(result.input).toBeUndefined();
    expect(result.errors).toEqual({ [field]: message });
  });
});
