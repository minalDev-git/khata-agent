import { supabase } from "./supabase";
import type {
  CustomerBalanceRow,
  LedgerEntryRow,
  LedgerProposalRow,
  ShopRecord,
} from "@/types/khata";

export async function fetchShopProfile(): Promise<ShopRecord | null> {
  const { data, error } = await supabase
    .from("shops")
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data as ShopRecord | null;
}

export async function fetchCustomerBalances(): Promise<CustomerBalanceRow[]> {
  const { data, error } = await supabase
    .from("customer_balances")
    .select("*")
    .order("balance", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return ((data ?? []) as CustomerBalanceRow[]).map((row) => ({
    ...row,
    total_credit: Number(row.total_credit ?? 0),
    total_paid: Number(row.total_paid ?? 0),
    balance: Number(row.balance ?? 0),
  }));
}

export async function fetchLedgerEntries(
  limit = 100,
): Promise<LedgerEntryRow[]> {
  const { data, error } = await supabase
    .from("ledger_entries")
    .select(
      "id, shop_id, customer_id, kind, amount, description, entry_date, source, confidence, needs_review, created_at, customers(id, name, phone, archived_at)",
    )
    .order("entry_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(error.message);
  }

  return ((data ?? []) as unknown as LedgerEntryRow[]).map((row) => ({
    ...row,
    amount: Number(row.amount ?? 0),
  }));
}

export async function fetchLedgerProposals(
  limit = 30,
): Promise<LedgerProposalRow[]> {
  const { data, error } = await supabase
    .from("ledger_proposals")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as LedgerProposalRow[];
}
