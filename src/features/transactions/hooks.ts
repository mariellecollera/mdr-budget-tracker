import {
  keepPreviousData,
  queryOptions,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { TransactionInput } from "../../types";
import { summaryKeys } from "../summary/hooks";
import {
  countTransactions,
  createTransaction,
  deleteTransaction,
  getTransaction,
  listCategories,
  listTransactions,
  PAGE_SIZE,
  RECENT_LIMIT,
  updateTransaction,
  type TransactionFilters,
} from "./api";

export const transactionKeys = {
  all: ["transactions"] as const,
  list: (filters: TransactionFilters) => ["transactions", filters] as const,
  detail: (id: string) => ["transactions", "detail", id] as const,
  count: (filters: TransactionFilters) =>
    ["transactions", "count", filters] as const,
  recent: ["transactions", "recent"] as const,
};

/** Default categories rarely change, so they are fetched once. */
export const categoriesQuery = queryOptions({
  queryKey: ["categories"],
  queryFn: listCategories,
  staleTime: Infinity,
});

/**
 * The matching transactions, newest first. `data` is one flat list;
 * `fetchNextPage` loads more while `hasNextPage` is true.
 */
export function useTransactionsQuery(filters: TransactionFilters = {}) {
  return useInfiniteQuery({
    queryKey: transactionKeys.list(filters),
    queryFn: ({ pageParam }) => listTransactions(filters, pageParam),
    initialPageParam: 0,
    // A short page is the last one.
    getNextPageParam: (lastPage, _pages, lastPageParam) =>
      lastPage.length === PAGE_SIZE ? lastPageParam + 1 : undefined,
    select: (data) => data.pages.flat(),
    // Keeps the old list on screen while a new filter loads.
    placeholderData: keepPreviousData,
  });
}

/** The latest few transactions, newest first, for the Home page. */
export function useRecentTransactionsQuery() {
  return useQuery({
    queryKey: transactionKeys.recent,
    queryFn: () => listTransactions({}, 0, RECENT_LIMIT),
  });
}

/** How many transactions match the filters, loaded or not. */
export function useTransactionCountQuery(filters: TransactionFilters = {}) {
  return useQuery({
    queryKey: transactionKeys.count(filters),
    queryFn: () => countTransactions(filters),
    placeholderData: keepPreviousData,
  });
}

/** One transaction; `data` is `null` when it no longer exists. */
export function useTransactionQuery(id: string) {
  return useQuery({
    queryKey: transactionKeys.detail(id),
    queryFn: () => getTransaction(id),
  });
}

/** Refetches transactions and totals once a change settles, saved or not. */
function useInvalidateTransactions() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
      queryClient.invalidateQueries({ queryKey: summaryKeys.all }),
    ]);
}

export function useAddTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: TransactionInput) =>
      createTransaction(
        input,
        await queryClient.ensureQueryData(categoriesQuery),
      ),
    onSettled: useInvalidateTransactions(),
  });
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string;
      input: TransactionInput;
    }) =>
      updateTransaction(
        id,
        input,
        await queryClient.ensureQueryData(categoriesQuery),
      ),
    onSettled: useInvalidateTransactions(),
  });
}

export function useDeleteTransaction() {
  return useMutation({
    mutationFn: deleteTransaction,
    onSettled: useInvalidateTransactions(),
  });
}
