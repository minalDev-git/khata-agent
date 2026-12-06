import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Customer,
  CustomerBalanceResult,
  ShopContext,
} from "../../utils/types.ts";
import { matchCustomerMention } from "./customerMatch.ts";

/**
 * Resolve or provision the authenticated owner's single shop.
 */
export async function resolveShop(
  supabase: SupabaseClient,
  userId: string,
): Promise<ShopContext> {
  if (!userId) {
    throw new Error("Authenticated user ID is required.");
  }

  const { data: shop, error } = await supabase
    .from("shops")
    .select("id, owner_id")
    .eq("owner_id", userId)
    .maybeSingle();

  if (error) {
    console.error("Shop lookup failed:", error.message);
    throw new Error("Could not resolve the user's shop.");
  }

  if (shop) {
    return { userId, shopId: shop.id };
  }

  const { data: createdShop, error: createError } = await supabase
    .from("shops")
    .insert({ owner_id: userId, name: "My Shop" })
    .select("id, owner_id")
    .single();

  if (createError || !createdShop) {
    console.error("Shop creation failed:", createError?.message);
    throw new Error(
      "Could not create a shop for this account. Check the shops table permissions and try again.",
    );
  }

  return { userId, shopId: createdShop.id };
}

/** List customers belonging to the authenticated owner's shop. */
export async function listCustomers(
  supabase: SupabaseClient,
  shopId: string,
): Promise<Customer[]> {
  if (!shopId) {
    throw new Error("Shop ID is required.");
  }

  const { data, error } = await supabase
    .from("customers")
    .select("id, shop_id, name, phone, notes, created_at")
    .eq("shop_id", shopId)
    .is("archived_at", null)
    .order("name", { ascending: true });

  if (error) {
    console.error("Customer retrieval failed:", error.message);
    throw new Error("Could not retrieve customers.");
  }

  return data ?? [];
}
export async function getCustomerBalance(
  supabase: SupabaseClient,
  shopId: string,
  customerName: string,
): Promise<
  CustomerBalanceResult | { ambiguous: true; matches: string[] } | null
> {
  // Match casual mentions (for example "Faisal bhai") to the saved shop name.
  const customers = await listCustomers(supabase, shopId);
  const match = matchCustomerMention(customerName, customers);
  if (!match.customer) {
    return match.matches.length
      ? { ambiguous: true, matches: match.matches.map(({ name }) => name) }
      : null;
  }
  const customer = match.customer;

  // 2. Retrieve the calculated balance.
  const { data: balanceRecord, error: balanceError } = await supabase
    .from("customer_balances")
    .select("*")
    .eq("shop_id", shopId)
    .eq("customer_id", customer.id)
    .maybeSingle();

  if (balanceError) {
    throw new Error(
      `Failed to retrieve customer balance: ${balanceError.message}`,
    );
  }

  // 3. Retrieve the customer's ledger history.
  const { data: transactions, error: transactionError } = await supabase
    .from("ledger_entries")
    .select(
      "id, kind, amount, description, entry_date, source, confidence, needs_review",
    )
    .eq("shop_id", shopId)
    .eq("customer_id", customer.id)
    .order("entry_date", { ascending: false });

  if (transactionError) {
    throw new Error(
      `Failed to retrieve transaction history: ${transactionError.message}`,
    );
  }

  return {
    customer,
    balance: Number(balanceRecord?.balance ?? 0),
    transactions: transactions ?? [],
  };
}

/** Return only customers who still owe money (positive balance). */
export async function listOutstandingBalances(
  supabase: SupabaseClient,
  shopId: string,
) {
  const { data, error } = await supabase
    .from("customer_balances")
    .select("customer_id, name, balance, total_credit, total_paid")
    .eq("shop_id", shopId)
    .gt("balance", 0)
    .order("balance", { ascending: false });

  if (error) throw new Error(`Could not retrieve outstanding balances: ${error.message}`);
  return (data ?? []).map((row) => ({ ...row, balance: Number(row.balance) }));
}

/** Return only customers with a recorded payment and their current balance. */
export async function listCustomersWithPayments(
  supabase: SupabaseClient,
  shopId: string,
) {
  const { data, error } = await supabase
    .from("customer_balances")
    .select("customer_id, name, balance, total_paid, last_payment_date")
    .eq("shop_id", shopId)
    .gt("total_paid", 0)
    .order("last_payment_date", { ascending: false });

  if (error) throw new Error(`Could not retrieve payment history: ${error.message}`);
  return (data ?? []).map((row) => ({
    ...row,
    balance: Number(row.balance),
    total_paid: Number(row.total_paid),
  }));
}
