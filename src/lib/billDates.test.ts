import { describe, expect, it } from "vitest";
import {
  addDays,
  advanceDueDate,
  billStatus,
  daysBetween,
  dueDayFor,
  dueLabel,
  shortDueDate,
} from "./billDates";

describe("advanceDueDate", () => {
  const next = (
    date: string,
    frequency: Parameters<typeof advanceDueDate>[1],
    dueDay: number | null = null,
  ) => advanceDueDate(date, frequency, dueDay)?.nextDueDate;

  it("ends a one-time bill", () => {
    expect(advanceDueDate("2026-11-20", "once", null)).toBeNull();
  });

  it("moves a weekly bill on by seven days, across months and years", () => {
    expect(next("2026-11-20", "weekly")).toBe("2026-11-27");
    expect(next("2026-11-28", "weekly")).toBe("2026-12-05");
    expect(next("2026-12-30", "weekly")).toBe("2027-01-06");
  });

  it("moves a monthly bill to the same day of the next month", () => {
    expect(next("2026-11-24", "monthly")).toBe("2026-12-24");
    expect(next("2026-12-15", "monthly")).toBe("2027-01-15");
  });

  it("falls on the last day of a shorter month, then returns to the 31st", () => {
    const november = advanceDueDate("2026-10-31", "monthly", null);
    expect(november).toEqual({ nextDueDate: "2026-11-30", dueDay: 31 });
    const december = advanceDueDate("2026-11-30", "monthly", 31);
    expect(december).toEqual({ nextDueDate: "2026-12-31", dueDay: 31 });
  });

  it("does not drift to the 28th after February", () => {
    expect(next("2027-01-31", "monthly", 31)).toBe("2027-02-28");
    expect(next("2027-02-28", "monthly", 31)).toBe("2027-03-31");
    expect(next("2028-01-31", "monthly", 31)).toBe("2028-02-29");
  });

  it("uses the stored day over the day of the current date", () => {
    expect(next("2026-11-30", "monthly", 30)).toBe("2026-12-30");
    expect(next("2026-11-30", "monthly", 31)).toBe("2026-12-31");
  });

  it("moves a yearly bill on by a year, keeping its day", () => {
    expect(next("2026-03-01", "yearly")).toBe("2027-03-01");
    expect(next("2028-02-29", "yearly", 29)).toBe("2029-02-28");
    expect(next("2029-02-28", "yearly", 29)).toBe("2030-02-28");
    expect(next("2027-12-31", "yearly", 31)).toBe("2028-12-31");
  });

  it("keeps the stored day for a weekly bill", () => {
    expect(advanceDueDate("2026-11-20", "weekly", null)?.dueDay).toBeNull();
  });
});

describe("dueDayFor", () => {
  it("remembers the day for monthly and yearly bills only", () => {
    expect(dueDayFor("2026-10-31", "monthly")).toBe(31);
    expect(dueDayFor("2026-03-05", "yearly")).toBe(5);
    expect(dueDayFor("2026-03-05", "weekly")).toBeNull();
    expect(dueDayFor("2026-03-05", "once")).toBeNull();
  });
});

describe("days", () => {
  it("counts whole days, even across a daylight-saving change", () => {
    expect(daysBetween("2026-11-14", "2026-11-20")).toBe(6);
    expect(daysBetween("2026-11-20", "2026-11-14")).toBe(-6);
    expect(daysBetween("2026-03-07", "2026-03-09")).toBe(2);
    expect(daysBetween("2026-10-30", "2026-11-02")).toBe(3);
  });

  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-25", 7)).toBe("2027-01-01");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
  });
});

describe("billStatus", () => {
  const today = "2026-11-14";

  it("is overdue only before today", () => {
    expect(billStatus("2026-11-13", today)).toBe("overdue");
    expect(billStatus("2026-11-14", today)).toBe("week");
  });

  it("is due this week through seven days ahead", () => {
    expect(billStatus("2026-11-21", today)).toBe("week");
    expect(billStatus("2026-11-22", today)).toBe("later");
  });
});

describe("dueLabel", () => {
  const today = "2026-11-14";

  it("says how overdue a bill is", () => {
    expect(dueLabel("2026-11-12", today)).toBe("Overdue by 2 days · Nov 12");
    expect(dueLabel("2026-11-13", today)).toBe("Overdue by 1 day · Nov 13");
  });

  it("counts down the week", () => {
    expect(dueLabel("2026-11-14", today)).toBe("Due today · Nov 14");
    expect(dueLabel("2026-11-15", today)).toBe("Due tomorrow · Nov 15");
    expect(dueLabel("2026-11-20", today)).toBe("Due in 6 days · Nov 20");
  });

  it("gives only the date for later bills, with the year when it differs", () => {
    expect(dueLabel("2026-12-05", today)).toBe("Due Dec 5");
    expect(dueLabel("2027-03-01", today)).toBe("Due Mar 1, 2027");
    expect(shortDueDate("2026-12-05", today)).toBe("Dec 5");
  });
});
