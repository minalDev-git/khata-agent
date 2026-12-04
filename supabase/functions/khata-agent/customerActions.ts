import type { SupabaseClient } from "@supabase/supabase-js";
import { corsHeaders } from "../_shared/cors.ts";

import {
  createCustomerInputSchema,
  customerIdInputSchema,
  updateCustomerInputSchema,
} from "./schemas.ts";

import {
  archiveCustomer,
  createCustomer,
  listCustomersForManagement,
  restoreCustomer,
  updateCustomer,
} from "./customers.ts";

import type { CustomerInput } from "../../utils/types.ts";

export type CustomerAction =
  | "list_customers"
  | "create_customer"
  | "update_customer"
  | "archive_customer"
  | "restore_customer";

/**
 * Handle authenticated customer-management actions.
 */
export async function handleCustomerAction(
  action: CustomerAction,
  body: unknown,
  supabase: SupabaseClient,
  shopId: string,
): Promise<Response> {
  try {
    let customer;

    switch (action) {
      case "list_customers": {
        const includeArchived = typeof body === "object" &&
          body !== null &&
          "includeArchived" in body &&
          body.includeArchived === true;

        const customers = await listCustomersForManagement(
          supabase,
          shopId,
          includeArchived,
        );

        return Response.json(
          {
            action,
            success: true,
            data: customers,
          },
          { status: 200, headers: corsHeaders },
        );
      }
      case "create_customer": {
        const parsed = createCustomerInputSchema.safeParse(body);

        if (!parsed.success) {
          return Response.json(
            {
              action,
              success: false,
              error: parsed.error.issues[0]?.message ??
                "Invalid customer details.",
            },
            { status: 400, headers: corsHeaders },
          );
        }

        const input: CustomerInput = parsed.data;

        customer = await createCustomer(supabase, shopId, input);
        break;
      }

      case "update_customer": {
        const parsed = updateCustomerInputSchema.safeParse(body);

        if (!parsed.success) {
          return Response.json(
            {
              action,
              success: false,
              error: parsed.error.issues[0]?.message ??
                "Invalid customer details.",
            },
            { status: 400, headers: corsHeaders },
          );
        }

        const { customerId, ...input } = parsed.data;

        customer = await updateCustomer(
          supabase,
          shopId,
          customerId,
          input,
        );
        break;
      }

      case "archive_customer":
      case "restore_customer": {
        const parsed = customerIdInputSchema.safeParse(body);

        if (!parsed.success) {
          return Response.json(
            {
              action,
              success: false,
              error: "A valid customer ID is required.",
            },
            { status: 400, headers: corsHeaders },
          );
        }

        customer = action === "archive_customer"
          ? await archiveCustomer(
            supabase,
            shopId,
            parsed.data.customerId,
          )
          : await restoreCustomer(
            supabase,
            shopId,
            parsed.data.customerId,
          );

        break;
      }
    }

    return Response.json(
      {
        action,
        success: true,
        message: action === "create_customer"
          ? "Customer created successfully."
          : action === "update_customer"
          ? "Customer updated successfully."
          : action === "archive_customer"
          ? "Customer archived successfully."
          : "Customer restored successfully.",
        data: customer,
      },
      { status: 200, headers: corsHeaders },
    );
  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : "An unexpected error occurred.";

    console.error("Customer action failed:", message);

    const status = message.includes("already exists")
      ? 409
      : message.includes("not found")
      ? 404
      : 500;

    return Response.json(
      {
        action,
        success: false,
        error: message,
      },
      { status, headers: corsHeaders },
    );
  }
}
