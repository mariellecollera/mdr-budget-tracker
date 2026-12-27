import { fireEvent, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeAuth, fakeSession } from "../test/fakeAuth";
import { renderApp } from "../test/renderApp";
import { mockSupabase, ok } from "../test/supabaseMock";
import App from "./App";

const supabase = vi.hoisted(() => ({ client: null as unknown }));

vi.mock("../lib/supabase", () => ({
  getSupabase: () => supabase.client,
}));

const ACCOUNT_NAME = "Account, signed in as Mark S.";

const SUMMARY = {
  income: 0,
  expenses: 0,
  transaction_count: 0,
  by_category: [],
};

beforeEach(() => {
  const database = mockSupabase(({ table, calls }) => {
    if (table === "profiles") return ok({ display_name: "Mark S." });
    if (table === "rpc:get_period_summary") return ok(SUMMARY);
    // A single transaction request asks for one row; lists ask for many.
    return ok(calls.some(([method]) => method === "maybeSingle") ? null : []);
  });
  supabase.client = { ...database.client, ...fakeAuth(fakeSession()) };
});

/** Renders a signed-in page and waits for the profile name. */
async function renderAt(path: string) {
  renderApp(<App />, path);
  await screen.findAllByRole("link", { name: ACCOUNT_NAME });
}

/**
 * The folder tabs and the bottom nav. The stylesheet shows one at a time,
 * but both are in the document here.
 */
function navs() {
  const [tabs, bottom] = screen.getAllByRole("navigation", {
    name: "Primary",
  });
  return { tabs, bottom };
}

/** Each link marked as current, with its `aria-current` value. */
function currentLinks(nav: HTMLElement) {
  return within(nav)
    .getAllByRole("link")
    .filter((link) => link.hasAttribute("aria-current"))
    .map((link) => [
      link.getAttribute("href"),
      link.getAttribute("aria-current"),
    ]);
}

describe("App navigation", () => {
  it.each(["/", "/transactions", "/bills", "/summary", "/account"])(
    "marks only the %s link as the current page",
    async (path) => {
      await renderAt(path);
      const { tabs, bottom } = navs();

      expect(currentLinks(tabs)).toEqual([[path, "page"]]);
      expect(currentLinks(bottom)).toEqual([[path, "page"]]);
    },
  );

  it.each(["/transactions/new", "/transactions/missing"])(
    "marks Transactions as the current section on %s",
    async (path) => {
      await renderAt(path);
      const { tabs, bottom } = navs();

      expect(currentLinks(tabs)).toEqual([["/transactions", "true"]]);
      expect(currentLinks(bottom)).toEqual([["/transactions", "true"]]);
    },
  );

  it("marks nothing as current on an unknown path", async () => {
    await renderAt("/nowhere");
    const { tabs, bottom } = navs();

    expect(currentLinks(tabs)).toEqual([]);
    expect(currentLinks(bottom)).toEqual([]);
  });

  it("names the five links for the tabs and the bottom nav", async () => {
    await renderAt("/");
    const { tabs, bottom } = navs();

    const names = ["Home", "Transactions", "Bills", "Summary"];
    for (const nav of [tabs, bottom]) {
      expect(within(nav).getAllByRole("link")).toHaveLength(5);
      for (const name of [...names, ACCOUNT_NAME]) {
        expect(within(nav).getByRole("link", { name })).toBeTruthy();
      }
      expect(within(nav).getByText("MS")).toBeTruthy();
    }
  });

  it("renders the Bills page and the bill form", async () => {
    await renderAt("/bills");
    expect(
      screen.getByRole("heading", { level: 1, name: "Upcoming Bills" }),
    ).toBeTruthy();
  });

  it("opens the bill form at /bills/new", async () => {
    await renderAt("/bills/new");
    expect(
      screen.getByRole("heading", { level: 1, name: "New Bill" }),
    ).toBeTruthy();
  });

  it("shows who is signed in on the Account page", async () => {
    await renderAt("/account");

    expect(screen.getByText("mark@example.com")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Log out" })).toBeTruthy();
  });

  it("moves to another page from a tab", async () => {
    await renderAt("/");

    fireEvent.click(within(navs().tabs).getByRole("link", { name: "Bills" }));

    expect(
      screen.getByRole("heading", { level: 1, name: "Upcoming Bills" }),
    ).toBeTruthy();
    expect(currentLinks(navs().bottom)).toEqual([["/bills", "page"]]);
  });

  it.each([
    ["/add", "Add Transaction"],
    ["/transaction/missing", "View Transaction"],
  ])("sends the old address %s to its new one", async (path, title) => {
    await renderAt(path);

    expect(screen.getByText(title)).toBeTruthy();
  });

  it.each([
    ["/transactions/new", "Add Transaction"],
    ["/transactions/missing", "View Transaction"],
  ])("titles the phone folder tab on %s", async (path, title) => {
    await renderAt(path);

    expect(screen.getByText(title)).toBeTruthy();
  });
});
