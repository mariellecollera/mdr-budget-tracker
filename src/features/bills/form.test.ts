import { describe, expect, it } from "vitest";
import { formFromBill, parseBillForm, type BillForm } from "./form";

const VALID: BillForm = {
  name: "  Internet ",
  amount: "1699",
  frequency: "monthly",
  nextDueDate: "2026-11-20",
  category: "Bills and utilities",
  paymentMethod: "bdo",
  note: " fiber ",
  isActive: true,
};

describe("parseBillForm", () => {
  it("trims text and turns the amount into a number", () => {
    expect(parseBillForm(VALID).input).toEqual({
      name: "Internet",
      amount: 1699,
      category: "Bills and utilities",
      paymentMethod: "bdo",
      frequency: "monthly",
      nextDueDate: "2026-11-20",
      isActive: true,
      note: "fiber",
    });
  });

  it("names every field that needs attention", () => {
    const { input, errors } = parseBillForm({
      ...VALID,
      name: " ",
      amount: "0",
      frequency: "",
      nextDueDate: "",
      category: "",
      paymentMethod: "",
    });
    expect(input).toBeUndefined();
    expect(Object.keys(errors ?? {}).sort()).toEqual([
      "amount",
      "category",
      "frequency",
      "name",
      "nextDueDate",
      "paymentMethod",
    ]);
  });

  it("refuses an impossible date and an income category", () => {
    const { errors } = parseBillForm({
      ...VALID,
      nextDueDate: "2026-02-31",
      category: "Salary",
    });
    expect(errors?.nextDueDate).toBe("Enter a valid date");
    expect(errors?.category).toBe("Pick a category");
  });

  it("allows a due date in the past", () => {
    expect(parseBillForm({ ...VALID, nextDueDate: "2020-01-01" }).input).toBeTruthy();
  });

  it("rounds trip a saved bill", () => {
    const form = formFromBill({
      id: "x",
      name: "Water",
      amount: 450.5,
      category: "Bills and utilities",
      paymentMethod: "cash",
      frequency: "weekly",
      dueDay: null,
      nextDueDate: "2026-11-12",
      isActive: false,
      note: "",
    });
    expect(form.amount).toBe("450.5");
    expect(parseBillForm(form).input?.isActive).toBe(false);
  });
});
