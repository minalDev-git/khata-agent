import type { SupabaseClient } from "@supabase/supabase-js";
import { tool } from "@langchain/core/tools";
import {
  customerNameInputSchema,
  noArgumentsSchema,
  recordEntriesInputSchema,
} from "./schemas.ts";
import {
  getCustomerBalance,
  listCustomers,
  listCustomersWithPayments,
  listOutstandingBalances,
} from "./database.ts";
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
        return JSON.stringify(customers.map(({ id, name, phone, notes }) => ({
          id,
          name,
          phone,
          notes,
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
          "Find a customer's current balance and transaction history. Match casual mentions such as 'Faisal bhai' to the saved customer name 'Faisal Store'. This result includes the customer's notes, which should guide any requested reminder tone. If multiple customers match, ask the owner to clarify. Does not change data.",
        schema: customerNameInputSchema,
      },
    ),
    tool(
      async () => JSON.stringify(await listOutstandingBalances(supabase, shopId)),
      {
        name: "list_outstanding_balances",
        description:
          "Retrieve ONLY customers with a positive, unsettled udhaar balance (balance greater than zero). Use for questions like 'Kin logo ka udhaar baqi hai?'. Never include settled or advance-balance customers.",
        schema: noArgumentsSchema,
      },
    ),
    tool(
      async () => JSON.stringify(await listCustomersWithPayments(supabase, shopId)),
      {
        name: "list_customers_with_payments",
        description:
          "Retrieve only customers who have at least one recorded payment, with their current balance and last payment date. Use for questions like 'Kin logon ne paise wapas diye?'. Explain whether each customer's balance is still outstanding or settled based on the returned balance.",
        schema: noArgumentsSchema,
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
