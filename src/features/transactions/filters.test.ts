import { describe, expect, it } from "vitest";
import { rangeLabel, readFilters, toQuery, writeFilters } from "./filters";

const CATEGORIES = [
  { id: "food", name: "Food", type: "expense" as const },
  { id: "other-e", name: "Other", type: "expense" as const },
  { id: "other-i", name: "Other", type: "income" as const },
];

const read = (query: string) => readFilters(new URLSearchParams(query));
const query = (address: string, today = "2026-03-31") =>
  toQuery(read(address), CATEGORIES, today);

describe("readFilters and writeFilters", () => {
  it("round-trips the filters in use", () => {
    const address =
      "q=lunch&type=Expense&category=Food&method=gcash&range=custom&from=2026-01-01&to=2026-01-31";

    expect(writeFilters(read(address)).toString()).toBe(address);
  });

  it("leaves the address empty when nothing is chosen", () => {
    expect(writeFilters(read("")).toString()).toBe("");
  });

  it("ignores a date that is only part of one", () => {
    expect(read("range=custom&from=0002-01-10&to=2026-01-31")).toMatchObject({
      from: "",
      to: "2026-01-31",
    });
  });

  it("ignores values that aren't choices", () => {
    expect(read("type=Gift&range=decade&from=yesterday")).toMatchObject({
      type: "",
      range: "all",
      from: "",
    });
  });
});

describe("toQuery", () => {
  it("filters nothing by default", () => {
    expect(Object.values(query("")).filter(Boolean)).toEqual([]);
  });

  it("finds both categories called Other", () => {
    expect(query("category=Other").categoryIds).toEqual(["other-e", "other-i"]);
  });

  it("ignores an unknown payment method", () => {
    expect(query("method=cheque").paymentMethod).toBeUndefined();
  });

  it.each([
    ["range=month", "2026-03-01", "2026-03-31"],
    ["range=last-month", "2026-02-01", "2026-02-28"],
    ["range=custom&from=2026-01-05", "2026-01-05", undefined],
  ])("turns %s into dates", (address, from, to) => {
    expect(query(address)).toMatchObject({ from, to });
  });
});

describe("rangeLabel", () => {
  it.each([
    ["", undefined],
    ["range=month", "This month"],
    ["range=last-month", "Last month"],
    ["range=custom", "Custom"],
    ["range=custom&from=2026-01-05", "From Jan 5"],
    ["range=custom&to=2026-01-31", "Until Jan 31"],
    ["range=custom&from=2026-01-05&to=2026-01-31", "Jan 5 \u2013 Jan 31"],
    // Another year is worth saying.
    ["range=custom&from=2025-12-01&to=2026-01-31", "Dec 1, 2025 \u2013 Jan 31"],
  ])("says %j", (address, label) => {
    expect(rangeLabel(read(address), "2026-03-31")).toBe(label);
  });
});
