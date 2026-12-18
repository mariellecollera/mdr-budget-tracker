import { ArrowLeftRight, ChartLine, LayoutDashboard, Receipt } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { matchPath } from "react-router-dom";

export interface NavItem {
  to: string;
  /** Folder tab label, also used as the page title on phones. */
  label: string;
  /** Bottom nav label on phones. */
  shortLabel: string;
  /** Omitted for the Account item, which shows the user's avatar instead. */
  icon?: LucideIcon;
}

const DASHBOARD: NavItem = {
  to: "/",
  label: "Dashboard",
  shortLabel: "Home",
  icon: LayoutDashboard,
};
const TRANSACTIONS: NavItem = {
  to: "/transactions",
  label: "Transactions",
  shortLabel: "Activity",
  icon: ArrowLeftRight,
};
const BILLS: NavItem = {
  to: "/bills",
  label: "Bills",
  shortLabel: "Bills",
  icon: Receipt,
};
const SUMMARY: NavItem = {
  to: "/summary",
  label: "Summary",
  shortLabel: "Summary",
  icon: ChartLine,
};
const ACCOUNT: NavItem = {
  to: "/account",
  label: "Account",
  shortLabel: "Account",
};

export const NAV_ITEMS = [DASHBOARD, TRANSACTIONS, BILLS, SUMMARY, ACCOUNT];

/**
 * Overrides a link's visible label as its accessible name: the Account link
 * also says who is signed in.
 */
export function accessibleName(
  item: NavItem,
  userName: string,
): string | undefined {
  return item === ACCOUNT ? `Account, signed in as ${userName}` : undefined;
}

/** Up to two letters for the avatar: the first and last word's initials. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return `${words[0]?.[0] ?? ""}${last}`.toUpperCase();
}

/** Routes without their own tab, and the tab they belong under. */
const SUB_PAGES = [
  {
    path: "/transactions/new",
    title: "Add Transaction",
    section: TRANSACTIONS,
  },
  {
    path: "/transactions/:id",
    title: "View Transaction",
    section: TRANSACTIONS,
  },
];

export interface CurrentPage {
  title: string;
  section: NavItem;
  /**
   * The `aria-current` value for the section's link: "page" when the link
   * points at this page, "true" when this page only sits under it.
   */
  current: "page" | "true";
}

export function getCurrentPage(pathname: string): CurrentPage | null {
  const item = NAV_ITEMS.find(({ to }) => matchPath(to, pathname));
  if (item) return { title: item.label, section: item, current: "page" };

  const subPage = SUB_PAGES.find(({ path }) => matchPath(path, pathname));
  if (!subPage) return null;
  return { title: subPage.title, section: subPage.section, current: "true" };
}
