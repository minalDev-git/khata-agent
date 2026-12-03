import type { SupabaseClient } from "@supabase/supabase-js";
import { tool } from "@langchain/core/tools";
import {
  customerNameInputSchema,
  noArgumentsSchema,
  recordEntriesInputSchema,
} from "./schemas.ts";
import { getCustomerBalance, listCustomers } from "./database.ts";
import type { ProposedRecordEntry } from "../../utils/types.ts";

/**
 * Builds the tools available to the Gemini-backed agent for one authenticated
 * shop. `record_entries` only prepares a proposal; persistence still requires
 * a separate owner-approved call to `recordEntry`.
 */
export function createKhataTools(
  supabase: SupabaseClient,
  shopId: string,
) {
  return [
    tool(
      async () => {
        const customers = await listCustomers(supabase, shopId);
        return JSON.stringify(customers.map(({ id, name, phone }) => ({
          id,
          name,
          phone,
        })));
      },
      {
        name: "list_customers",
        description:
          "List this shop's customers. Use this to check the exact customer names before preparing ledger entries. Does not change data.",
        schema: noArgumentsSchema,
      },
    ),
    tool(
      async ({ customer_name }) => {
        const result = await getCustomerBalance(
          supabase,
          shopId,
          customer_name,
        );

        return result
          ? JSON.stringify(result)
          : JSON.stringify({ found: false, customer_name });
      },
      {
        name: "get_customer_balance",
        description:
          "Get a customer's current outstanding balance and recent ledger history by exact name. Does not change data.",
        schema: customerNameInputSchema,
      },
    ),
    tool(
      async ({ entries }) => {
        const parsed = recordEntriesInputSchema.parse({ entries });
        const customers = await listCustomers(supabase, shopId);
        const normalizeName = (name: string) => name.trim().toLocaleLowerCase();
        const customerByName = new Map(
          customers.map((customer) => [
            normalizeName(customer.name),
            customer,
          ]),
        );

        const unresolvedNames = [
          ...new Set(
            parsed.entries
              .filter((entry) =>
                !customerByName.has(normalizeName(entry.customer_name))
              )
              .map((entry) => entry.customer_name),
          ),
        ];

        if (unresolvedNames.length > 0) {
          return JSON.stringify({
            ready_for_approval: false,
            message:
              "Some customer names do not match this shop. Ask the owner to select or create the correct customer, then prepare the entries again.",
            unresolved_customers: unresolvedNames,
            entries: [],
          });
        }

        const proposals: ProposedRecordEntry[] = parsed.entries.map((entry) => {
          const customer = customerByName.get(
            normalizeName(entry.customer_name),
          )!;

          return {
            ...entry,
            customer_name: customer.name,
            description: entry.description ?? null,
            entry_date: entry.entry_date ?? null,
          };
        });

        return JSON.stringify({
          ready_for_approval: true,
          message:
            "Entries are prepared for the shopkeeper to review. They have not been saved.",
          entries: proposals,
        });
      },
      {
        name: "record_entries",
        description:
          "Prepare proposed ledger entries from transactions you read in text, voice, or a photographed khata page. Always pass the extracted details. This tool validates customer names and returns a proposal for owner approval; it never writes to the ledger. Never say entries are recorded until the owner approves and the app confirms the save.",
        schema: recordEntriesInputSchema,
      },
    ),
  ];
}
