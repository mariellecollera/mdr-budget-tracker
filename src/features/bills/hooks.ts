import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { Bill, BillInput } from "../../types";
import { summaryKeys } from "../summary/hooks";
import { categoriesQuery, transactionKeys } from "../transactions/hooks";
import {
  BILLS_PAGE_SIZE,
  countBills,
  createBill,
  deleteBill,
  getBill,
  listBills,
  listUpcomingBills,
  payBill,
  undoPayment,
  updateBill,
  type BillFilters,
  type Payment,
} from "./api";

export const billKeys = {
  all: ["bills"] as const,
  list: (filters: BillFilters) => ["bills", filters] as const,
  count: (filters: BillFilters) => ["bills", "count", filters] as const,
  detail: (id: string) => ["bills", "detail", id] as const,
  upcoming: (today: string) => ["bills", "upcoming", today] as const,
};

/** The matching bills, soonest first, as one flat list. */
export function useBillsQuery(filters: BillFilters = {}) {
  return useInfiniteQuery({
    queryKey: billKeys.list(filters),
    queryFn: ({ pageParam }) => listBills(filters, pageParam),
    initialPageParam: 0,
    // A short page is the last one.
    getNextPageParam: (lastPage, _pages, lastPageParam) =>
      lastPage.length === BILLS_PAGE_SIZE ? lastPageParam + 1 : undefined,
    select: (data) => data.pages.flat(),
    // Keeps the old list on screen while a new filter loads.
    placeholderData: keepPreviousData,
  });
}

/** How many bills match the filters, loaded or not. */
export function useBillCountQuery(filters: BillFilters = {}) {
  return useQuery({
    queryKey: billKeys.count(filters),
    queryFn: () => countBills(filters),
    placeholderData: keepPreviousData,
  });
}

/** Overdue bills and those due within 7 days, for the Home page. */
export function useUpcomingBillsQuery(today: string) {
  return useQuery({
    queryKey: billKeys.upcoming(today),
    queryFn: () => listUpcomingBills(today),
  });
}

/** One bill; `data` is `null` when it no longer exists. */
export function useBillQuery(id: string) {
  return useQuery({
    queryKey: billKeys.detail(id),
    queryFn: () => getBill(id),
  });
}

/** Refetches bills once a change settles, saved or not. */
function useInvalidateBills() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: billKeys.all });
}

/** Paying or undoing also changes transactions and the totals. */
function useInvalidateBillsAndMoney() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: billKeys.all }),
      queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
      queryClient.invalidateQueries({ queryKey: summaryKeys.all }),
    ]);
}

export function useAddBill() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: BillInput) =>
      createBill(input, await queryClient.ensureQueryData(categoriesQuery)),
    onSettled: useInvalidateBills(),
  });
}

export function useUpdateBill() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      input,
      saved,
    }: {
      id: string;
      input: BillInput;
      /** The bill as it was loaded, so its due day survives an edit. */
      saved?: Bill;
    }) =>
      updateBill(
        id,
        input,
        await queryClient.ensureQueryData(categoriesQuery),
        saved,
      ),
    onSettled: useInvalidateBills(),
  });
}

export function useDeleteBill() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteBill,
    // Paid transactions stay, but lose the link to the bill. Not awaited, so
    // the page can leave before the deleted bill's page tries to reload.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: billKeys.all });
      void queryClient.invalidateQueries({ queryKey: transactionKeys.all });
    },
  });
}

export function usePayBill() {
  return useMutation({
    mutationFn: ({
      bill,
      amount,
      paidOn,
    }: {
      bill: Bill;
      amount: number;
      paidOn: string;
    }) => payBill(bill, amount, paidOn),
    onSettled: useInvalidateBillsAndMoney(),
  });
}

export function useUndoPayment() {
  return useMutation({
    mutationFn: (payment: Payment) => undoPayment(payment),
    onSettled: useInvalidateBillsAndMoney(),
  });
}
