import type { Category, ColorFamily } from "./category";

export type TxnType = "Income" | "Expense";

export type PaymentMethod = "cash" | "gcash" | "bdo" | "maribank";

export interface PaymentMethodDefinition {
  value: PaymentMethod;
  label: string;
  color: ColorFamily;
}

export interface Transaction {
  id: string;
  name: string;
  /** Local calendar date as YYYY-MM-DD. */
  date: string;
  type: TxnType;
  category: Category;
  amount: number;
  paymentMethod: PaymentMethod;
  /** Empty when there is none. */
  note: string;
  /** Recorded by paying a bill. */
  fromBill: boolean;
}

/** What the form submits; the database assigns the rest. */
export type TransactionInput = Omit<Transaction, "id" | "fromBill">;
