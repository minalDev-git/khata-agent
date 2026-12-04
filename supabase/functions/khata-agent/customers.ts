// contains database CRUD operations for Customers
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CustomerInput, CustomerRecord } from "../../utils/types.ts";

// export type DeleteCustomerResult =
//   | {
//     deleted: true;
//     archived: false;
//     customerId: string;
//   }
//   | {
//     deleted: false;
//     archived: true;
//     customer: CustomerRecord;
//     linkedRecords: {
//       ledgerEntries: number;
//       messages: number;
//       promises: number;
//       pendingProposals: number;
//     };
//   };

/**
 * Create a new active customer.
 */
export async function createCustomer(
  supabase: SupabaseClient,
  shopId: string,
  input: CustomerInput,
): Promise<CustomerRecord> {
  const name = input.name.trim();

  if (!shopId || !name) {
    throw new Error("Shop ID and customer name are required.");
  }

  const { data, error } = await supabase
    .from("customers")
    .insert({
      shop_id: shopId,
      name,
      phone: input.phone?.trim() || null,
      notes: input.notes?.trim() || null,
    })
    .select(
      "id, shop_id, name, phone, notes, created_at, archived_at",
    )
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error(
        "An active customer with this name already exists.",
      );
    }

    console.error("Customer creation failed:", error.message);
    throw new Error("Could not create customer.");
  }

  return data;
}

/**
 * Update an existing active customer.
 */
export async function updateCustomer(
  supabase: SupabaseClient,
  shopId: string,
  customerId: string,
  input: CustomerInput,
): Promise<CustomerRecord> {
  if (!shopId || !customerId || !input.name.trim()) {
    throw new Error(
      "Shop ID, customer ID, and customer name are required.",
    );
  }

  const { data, error } = await supabase
    .from("customers")
    .update({
      name: input.name.trim(),
      phone: input.phone?.trim() || null,
      notes: input.notes?.trim() || null,
    })
    .eq("id", customerId)
    .eq("shop_id", shopId)
    .is("archived_at", null)
    .select(
      "id, shop_id, name, phone, notes, created_at, archived_at",
    )
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      throw new Error(
        "An active customer with this name already exists.",
      );
    }

    console.error("Customer update failed:", error.message);
    throw new Error("Could not update customer.");
  }

  if (!data) {
    throw new Error("Customer not found or already archived.");
  }

  return data;
}

/**
 * Archive a customer without deleting their financial history.
 */
export async function archiveCustomer(
  supabase: SupabaseClient,
  shopId: string,
  customerId: string,
): Promise<CustomerRecord> {
  if (!shopId || !customerId) {
    throw new Error("Shop ID and customer ID are required.");
  }

  const { data, error } = await supabase
    .from("customers")
    .update({
      archived_at: new Date().toISOString(),
    })
    .eq("id", customerId)
    .eq("shop_id", shopId)
    .is("archived_at", null)
    .select(
      "id, shop_id, name, phone, notes, created_at, archived_at",
    )
    .maybeSingle();

  if (error) {
    console.error("Customer archiving failed:", error.message);
    throw new Error("Could not archive customer.");
  }

  if (!data) {
    throw new Error("Customer not found or already archived.");
  }

  return data;
}

/**
 * Restore an archived customer.
 */
export async function restoreCustomer(
  supabase: SupabaseClient,
  shopId: string,
  customerId: string,
): Promise<CustomerRecord> {
  if (!shopId || !customerId) {
    throw new Error("Shop ID and customer ID are required.");
  }

  const { data, error } = await supabase
    .from("customers")
    .update({ archived_at: null })
    .eq("id", customerId)
    .eq("shop_id", shopId)
    .not("archived_at", "is", null)
    .select(
      "id, shop_id, name, phone, notes, created_at, archived_at",
    )
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      throw new Error(
        "Cannot restore this customer because another active customer has the same name.",
      );
    }

    console.error("Customer restoration failed:", error.message);
    throw new Error("Could not restore customer.");
  }

  if (!data) {
    throw new Error("Archived customer not found.");
  }

  return data;
}

/**
 * List customers for the management interface.
 * Archived customers are included only when requested.
 */
export async function listCustomersForManagement(
  supabase: SupabaseClient,
  shopId: string,
  includeArchived = false,
): Promise<CustomerRecord[]> {
  if (!shopId) {
    throw new Error("Shop ID is required.");
  }

  let query = supabase
    .from("customers")
    .select(
      "id, shop_id, name, phone, notes, created_at, archived_at",
    )
    .eq("shop_id", shopId);

  if (!includeArchived) {
    query = query.is("archived_at", null);
  }

  const { data, error } = await query.order("name", {
    ascending: true,
  });

  if (error) {
    console.error("Customer listing failed:", error.message);
    throw new Error("Could not retrieve customers.");
  }

  return data ?? [];
}

/**
 * Permanently delete a customer only when it has no linked history.
 * Customers with ledger entries, messages, promises, or pending proposals are
 * archived instead, preserving those records and keeping them out of active
 * customer lists.
 *
 * The database RPC locks the customer and performs the checks and mutation in
 * one transaction, so a concurrent insert cannot slip between the check and
 * delete. Its foreign keys also use ON DELETE RESTRICT as a final safeguard.
 */
// export async function deleteCustomer(
//   supabase: SupabaseClient,
//   shopId: string,
//   customerId: string,
// ): Promise<DeleteCustomerResult> {
//   if (!shopId || !customerId) {
//     throw new Error("Shop ID and customer ID are required.");
//   }

//   const { data, error } = await supabase.rpc("delete_customer_safely", {
//     p_shop_id: shopId,
//     p_customer_id: customerId,
//   });

//   if (error) {
//     if (error.code === "P0002") {
//       throw new Error("Customer not found in this shop.");
//     }

//     if (error.code === "23503") {
//       throw new Error(
//         "The customer has linked records and could not be permanently deleted. Archive the customer instead.",
//       );
//     }

//     console.error("Customer deletion failed:", error.message);
//     throw new Error("Could not delete or archive customer.");
//   }

//   return data as DeleteCustomerResult;
// }

// /**
//  * Restore an archived customer.
//  */
// export async function restoreCustomer(
//   supabase: SupabaseClient,
//   shopId: string,
//   customerId: string,
// ): Promise<CustomerRecord> {
//   if (!shopId || !customerId) {
//     throw new Error("Shop ID and customer ID are required.");
//   }

//   const { data, error } = await supabase
//     .from("customers")
//     .update({ archived_at: null })
//     .eq("id", customerId)
//     .eq("shop_id", shopId)
//     .not("archived_at", "is", null)
//     .select(
//       "id, shop_id, name, phone, notes, created_at, archived_at",
//     )
//     .maybeSingle();

//   if (error) {
//     if (error.code === "23505") {
//       throw new Error(
//         "Cannot restore this customer because another active customer has the same name.",
//       );
//     }

//     console.error("Customer restoration failed:", error.message);
//     throw new Error("Could not restore customer.");
//   }

//   if (!data) {
//     throw new Error("Archived customer not found.");
//   }

//   return data;
// }
