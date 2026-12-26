import type { BillFrequency } from "../types";

export interface BillFrequencyDefinition {
  value: BillFrequency;
  label: string;
  /** Names the `--frequency-*` color variables. */
  token: string;
}

export const BILL_FREQUENCIES: BillFrequencyDefinition[] = [
  { value: "once", label: "One-time", token: "one-time" },
  { value: "weekly", label: "Weekly", token: "weekly" },
  { value: "monthly", label: "Monthly", token: "monthly" },
  { value: "yearly", label: "Yearly", token: "yearly" },
];

export const DEFAULT_BILL_FREQUENCY: BillFrequency = "monthly";

export function isBillFrequency(value: unknown): value is BillFrequency {
  return BILL_FREQUENCIES.some((f) => f.value === value);
}

export function billFrequency(value: BillFrequency): BillFrequencyDefinition {
  return BILL_FREQUENCIES.find((f) => f.value === value) ?? BILL_FREQUENCIES[0];
}
