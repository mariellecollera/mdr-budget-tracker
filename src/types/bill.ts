import type { Category } from "./category";
import type { PaymentMethod } from "./transaction";

export type BillFrequency = "once" | "weekly" | "monthly" | "yearly";

export interface Bill {
  id: string;
  name: string;
  amount: number;
  category: Category;
  paymentMethod: PaymentMethod;
  frequency: BillFrequency;
  /** Day of the month a monthly or yearly bill returns to; `null` until set. */
  dueDay: number | null;
  /** Local calendar date as YYYY-MM-DD. */
  nextDueDate: string;
  isActive: boolean;
  /** Empty when there is none. */
  note: string;
}

/** What the form submits; the database assigns the rest. */
export type BillInput = Omit<Bill, "id" | "dueDay">;
