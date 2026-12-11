import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createShopProfile,
  fetchCustomerBalances,
  fetchLedgerEntries,
  fetchLedgerProposals,
  fetchShopProfile,
  updateShopProfile,
} from "@/lib/dashboardApi";
import {
  approveProposal,
  archiveCustomer,
  createCustomer,
  listCustomers,
  processLedgerMessage,
  rejectProposal,
  restoreCustomer,
  updateCustomer,
} from "@/lib/khataAgent";
import type { CustomerInput } from "../../supabase/utils/types";

export const khataKeys = {
  all: ["khata"] as const,
  shop: () => [...khataKeys.all, "shop"] as const,
  customers: (includeArchived: boolean) =>
    [...khataKeys.all, "customers", { includeArchived }] as const,
  balances: () => [...khataKeys.all, "balances"] as const,
  ledger: () => [...khataKeys.all, "ledger"] as const,
  proposals: () => [...khataKeys.all, "proposals"] as const,
};

export function useShopProfile() {
  return useQuery({
    queryKey: khataKeys.shop(),
    queryFn: fetchShopProfile,
    staleTime: 60_000,
  });
}

export function useUpdateShopProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      shopId,
      updates,
    }: {
      shopId: string;
      updates: {
        name: string;
        owner_name: string | null;
        phone: string | null;
      };
    }) => updateShopProfile(shopId, updates),

    onSuccess: (updatedShop) => {
      queryClient.setQueryData(khataKeys.shop(), updatedShop);
      queryClient.invalidateQueries({
        queryKey: khataKeys.shop(),
      });
    },
  });
}

export function useCreateShopProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createShopProfile,
    onSuccess: (createdShop) => {
      queryClient.setQueryData(khataKeys.shop(), createdShop);
      queryClient.invalidateQueries({ queryKey: khataKeys.shop() });
    },
  });
}

export function useCustomers(includeArchived = true) {
  return useQuery({
    queryKey: khataKeys.customers(includeArchived),
    queryFn: () => listCustomers(includeArchived),
  });
}

export function useCustomerBalances() {
  return useQuery({
    queryKey: khataKeys.balances(),
    queryFn: fetchCustomerBalances,
  });
}

export function useLedgerEntries(limit = 100) {
  return useQuery({
    queryKey: khataKeys.ledger(),
    queryFn: () => fetchLedgerEntries(limit),
  });
}

export function useLedgerProposals(limit = 30) {
  return useQuery({
    queryKey: khataKeys.proposals(),
    queryFn: () => fetchLedgerProposals(limit),
  });
}

export function useProcessLedgerMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (message: string) => processLedgerMessage(message),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: khataKeys.proposals() });
    },
  });
}

export function useApproveProposal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (proposalId: string) => approveProposal(proposalId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: khataKeys.proposals() });
      queryClient.invalidateQueries({ queryKey: khataKeys.ledger() });
      queryClient.invalidateQueries({ queryKey: khataKeys.balances() });
    },
  });
}

export function useRejectProposal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (proposalId: string) => rejectProposal(proposalId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: khataKeys.proposals() });
    },
  });
}

export function useCreateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CustomerInput) => createCustomer(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: khataKeys.all });
    },
  });
}

export function useUpdateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      customerId,
      input,
    }: {
      customerId: string;
      input: CustomerInput;
    }) => updateCustomer(customerId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: khataKeys.all });
    },
  });
}

export function useArchiveCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (customerId: string) => archiveCustomer(customerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: khataKeys.all });
    },
  });
}

export function useRestoreCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (customerId: string) => restoreCustomer(customerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: khataKeys.all });
    },
  });
}
