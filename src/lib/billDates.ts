import type { BillFrequency } from "../types";

// Dates are YYYY-MM-DD strings. The math runs in UTC so a daylight-saving
// change can never move a day.
const DAY_MS = 864e5;

/** A bill due within this many days counts as "Due this week". */
export const DUE_SOON_DAYS = 7;

function toMs(iso: string): number {
  const [year, month, day] = iso.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

function toISO(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Whole days from `from` to `to`; negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((toMs(to) - toMs(from)) / DAY_MS);
}

export function addDays(iso: string, days: number): string {
  return toISO(toMs(iso) + days * DAY_MS);
}

export type BillStatus = "overdue" | "week" | "later";

/** Overdue before today, "week" from today through 7 days ahead. */
export function billStatus(dueDate: string, today: string): BillStatus {
  const days = daysBetween(today, dueDate);
  if (days < 0) return "overdue";
  return days <= DUE_SOON_DAYS ? "week" : "later";
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * Where a bill goes after it is paid, as the `pay_bill` database function
 * does it. Monthly and yearly bills keep their day of the month, so a bill due
 * on the 31st falls on Nov 30, then returns to Dec 31. Returns `null` for a
 * one-time bill, which ends instead.
 */
export function advanceDueDate(
  dueDate: string,
  frequency: BillFrequency,
  dueDay: number | null,
): { nextDueDate: string; dueDay: number | null } | null {
  if (frequency === "once") return null;
  if (frequency === "weekly") {
    return { nextDueDate: addDays(dueDate, 7), dueDay };
  }

  const [year, month, day] = dueDate.split("-").map(Number);
  const wanted = dueDay ?? day;
  const monthsToAdd = frequency === "monthly" ? 1 : 12;
  const first = new Date(Date.UTC(year, month - 1 + monthsToAdd, 1));
  const nextYear = first.getUTCFullYear();
  const nextMonth = first.getUTCMonth() + 1;
  const nextDay = Math.min(wanted, daysInMonth(nextYear, nextMonth));
  return {
    nextDueDate: toISO(Date.UTC(nextYear, nextMonth - 1, nextDay)),
    dueDay: wanted,
  };
}

/** The day to remember for a bill: its date's day, for repeating monthly bills. */
export function dueDayFor(
  dueDate: string,
  frequency: BillFrequency,
): number | null {
  return frequency === "monthly" || frequency === "yearly"
    ? Number(dueDate.slice(8, 10))
    : null;
}

/** "Nov 20", with the year when it is not the current one. */
export function shortDueDate(iso: string, today: string): string {
  return new Date(toMs(iso)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(iso.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }),
    timeZone: "UTC",
  });
}

const plural = (days: number) => (days === 1 ? "day" : "days");

/** The line under a bill's name, such as "Due in 6 days · Nov 20". */
export function dueLabel(dueDate: string, today: string): string {
  const days = daysBetween(today, dueDate);
  const date = shortDueDate(dueDate, today);
  if (days < 0) return `Overdue by ${-days} ${plural(-days)} · ${date}`;
  if (days === 0) return `Due today · ${date}`;
  if (days === 1) return `Due tomorrow · ${date}`;
  if (days <= DUE_SOON_DAYS) return `Due in ${days} days · ${date}`;
  return `Due ${date}`;
}
