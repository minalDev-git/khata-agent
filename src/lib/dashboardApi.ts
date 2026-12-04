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

export async function createShopProfile(input: {
  name: string;
  owner_name: string | null;
  phone: string | null;
}): Promise<ShopRecord> {
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError) throw new Error(authError.message);
  if (!authData.user) throw new Error("Please sign in to create a shop.");

  const { data, error } = await supabase
    .from("shops")
    .insert({
      owner_id: authData.user.id,
      name: input.name,
      owner_name: input.owner_name,
      phone: input.phone,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data as ShopRecord;
}

export async function updateShopProfile(
  shopId: string,
  updates: {
    name: string;
    owner_name: string | null;
    phone: string | null;
  },
): Promise<ShopRecord> {
  const { data, error } = await supabase
    .from("shops")
    .update({
      name: updates.name,
      owner_name: updates.owner_name,
      phone: updates.phone,
    })
    .eq("id", shopId)
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data as ShopRecord;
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
