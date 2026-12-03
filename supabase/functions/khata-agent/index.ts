import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import { corsHeaders } from "../_shared/cors.ts";

import { approveProposalInputSchema } from "./schemas.ts";
import { listCustomers, resolveShop } from "./database.ts";

function isCustomerListRequest(input: string): boolean {
  const normalized = input
    .toLocaleLowerCase()
    .replace(/[?!.,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return (
    /\b(all|every)\b.*\bcustomers\b(?!['’])/.test(normalized) ||
    /\b(show|list|display|view)\b.*\bcustomers\b(?!['’])/.test(normalized) ||
    /\bcustomer list\b/.test(normalized)
  );
}

const handler = withSupabase(
  { auth: "user" },
  async (req, ctx) => {
    // POST only
    if (req.method !== "POST") {
      return Response.json(
        { error: "Method not allowed" },
        {
          status: 405,
          headers: corsHeaders,
        },
      );
    }

    try {
      // Authenticate user
      const {
        data: { user },
        error: authError,
      } = await ctx.supabase.auth.getUser();

      if (authError || !user) {
        return Response.json(
          { error: "Unauthorized" },
          {
            status: 401,
            headers: corsHeaders,
          },
        );
      }

      // Parse request
      const body: unknown = await req.json();

      if (
        typeof body !== "object" ||
        body === null ||
        !("action" in body) ||
        typeof body.action !== "string"
      ) {
        return Response.json(
          { error: "A valid action is required." },
          {
            status: 400,
            headers: corsHeaders,
          },
        );
      }

      // ----------------------------------
      // ACTION 1: ROUTE USER REQUEST
      // ----------------------------------
      if (body.action === "prepare") {
        if (
          !("userInput" in body) ||
          typeof body.userInput !== "string" ||
          !body.userInput.trim()
        ) {
          return Response.json(
            { error: "userInput must be a non-empty string." },
            {
              status: 400,
              headers: corsHeaders,
            },
          );
        }

        const userInput = body.userInput.trim();

        // Resolve the authenticated user's shop
        const { shopId } = await resolveShop(
          ctx.supabase,
          user.id,
        );

        // Serve straightforward customer-list requests without loading the
        // LangChain/Gemini dependency graph.
        if (isCustomerListRequest(userInput)) {
          const customers = await listCustomers(ctx.supabase, shopId);

          return Response.json(
            {
              action: "prepare",
              intent: "customer_list",
              success: true,
              data: customers,
            },
            { headers: corsHeaders },
          );
        }

        // Load Gemini/LangChain only for requests that need AI classification.
        const { classifyUserIntent } = await import("./graph.ts");
        const intent = await classifyUserIntent(userInput);

        // ----------------------------------
        // ROUTE 1: CUSTOMER LIST
        // ----------------------------------
        if (intent.intent === "customer_list") {
          const customers = await listCustomers(ctx.supabase, shopId);

          return Response.json(
            {
              action: "prepare",
              intent: intent.intent,
              success: true,
              data: customers,
            },
            {
              headers: corsHeaders,
            },
          );
        }

        // ----------------------------------
        // ROUTE 2: LEDGER ENTRY PREPARATION
        // ----------------------------------
        if (intent.intent === "ledger_entry") {
          const { runKhataGraph } = await import("./graph.ts");

          // Extract and validate transactions.
          const result = await runKhataGraph(userInput);

          if (!result.extraction || !result.validation) {
            return Response.json(
              {
                action: "prepare",
                intent: intent.intent,
                success: false,
                message: result.error ??
                  "Could not extract the transaction details. Please try again.",
              },
              { headers: corsHeaders },
            );
          }

          if (!result.validation.valid) {
            return Response.json(
              {
                action: "prepare",
                intent: intent.intent,
                success: false,
                message: result.validation.clarification ??
                  "Please correct the transaction details.",
                errors: result.validation.errors,
                extraction: result.extraction,
              },
              { headers: corsHeaders },
            );
          }

          // Match extracted customer names against this shop's customers.
          const customers = await listCustomers(ctx.supabase, shopId);

          const normalizeName = (name: string) =>
            name.trim().toLocaleLowerCase();

          const customerByName = new Map(
            customers.map((customer) => [
              normalizeName(customer.name),
              customer,
            ]),
          );

          const unresolvedNames = [
            ...new Set(
              result.validation.entries
                .filter(
                  (entry) =>
                    !customerByName.has(
                      normalizeName(entry.customer_name),
                    ),
                )
                .map((entry) => entry.customer_name),
            ),
          ];

          if (unresolvedNames.length > 0) {
            return Response.json(
              {
                action: "prepare",
                intent: intent.intent,
                success: false,
                message: `These customers were not found: ${
                  unresolvedNames.join(", ")
                }. Please check the customer names or add the customers first.`,
                unresolved_customers: unresolvedNames,
                extraction: result.extraction,
              },
              { headers: corsHeaders },
            );
          }

          // Convert extracted entries into database-ready proposal entries.
          const pendingEntries = result.validation.entries.map((entry) => {
            const customer = customerByName.get(
              normalizeName(entry.customer_name),
            )!;

            return {
              customer_id: customer.id,
              kind: entry.kind,
              amount: entry.amount,
              description: entry.description,
              entry_date: entry.entry_date,
            };
          });

          // Store the proposal using the server-side service-role client.
          // This does NOT insert anything into ledger_entries.
          const { data: proposal, error: proposalError } = await ctx
            .supabaseAdmin
            .from("ledger_proposals")
            .insert({
              shop_id: shopId,
              created_by: user.id,
              source_input: userInput,
              entries: pendingEntries,
            })
            .select("id")
            .single();

          if (proposalError || !proposal) {
            console.error("Proposal creation failed:", proposalError);

            return Response.json(
              {
                action: "prepare",
                intent: intent.intent,
                success: false,
                message: "Could not prepare the transaction for approval.",
              },
              { status: 500, headers: corsHeaders },
            );
          }

          return Response.json(
            {
              action: "prepare",
              intent: intent.intent,
              success: true,
              message:
                "Your transactions have been prepared. Please review and approve them before they are added to your ledger.",
              proposalId: proposal.id,
              entries: pendingEntries,
              extraction: result.extraction,
            },
            { headers: corsHeaders },
          );
        }

        // ----------------------------------
        // ROUTE 2: CONVERSATIONAL AGENT
        // ----------------------------------

        // If the request is about a customer's balance but no name
        // was identified, ask the user for clarification.
        if (
          intent.intent === "customer_balance" &&
          !intent.customer_name?.trim()
        ) {
          return Response.json(
            {
              action: "prepare",
              intent: intent.intent,
              success: false,
              message:
                "Which customer's balance or transaction history would you like to see?",
            },
            {
              headers: corsHeaders,
            },
          );
        }

        // Use the LangGraph agent for customer-balance questions
        // and general conversational requests.
        const { runKhataAgent } = await import("./graph.ts");

        const result = await runKhataAgent(
          userInput,
          ctx.supabase,
          shopId,
        );

        return Response.json(
          {
            action: "prepare",
            intent: intent.intent,
            success: result.success,
            message: result.response,
          },
          {
            status: result.success ? 200 : 500,
            headers: corsHeaders,
          },
        );
      }

      // ----------------------------------
      // ACTION 2: APPROVE A SERVER-STORED PROPOSAL
      // ----------------------------------
      if (body.action === "approve_proposal") {
        const parsed = approveProposalInputSchema.safeParse({
          proposalId: "proposalId" in body ? body.proposalId : undefined,
        });

        if (!parsed.success) {
          return Response.json(
            {
              error: "A valid proposalId is required.",
              details: parsed.error.issues,
            },
            {
              status: 400,
              headers: corsHeaders,
            },
          );
        }

        // The RPC reads the stored proposal itself. No entry values from the
        // request body are trusted or accepted.
        const { data: approval, error: approvalError } = await ctx.supabase.rpc(
          "approve_ledger_proposal",
          { p_proposal_id: parsed.data.proposalId },
        );

        if (approvalError) {
          console.error("Proposal approval failed:", approvalError);
          const status = approvalError.code === "P0002" ? 404 : 500;
          return Response.json(
            {
              error: approvalError.code === "P0002"
                ? "Proposal not found, already processed, or not owned by this account."
                : "Could not approve the ledger proposal.",
            },
            { status, headers: corsHeaders },
          );
        }

        return Response.json(
          {
            action: "approve_proposal",
            success: true,
            message: "Approved transactions recorded successfully.",
            approval,
          },
          {
            headers: corsHeaders,
          },
        );
      }

      // Unknown action
      return Response.json(
        { error: "Unsupported action." },
        {
          status: 400,
          headers: corsHeaders,
        },
      );
    } catch (error) {
      console.error("Edge Function Error:", error);
      return Response.json(
        {
          error: error instanceof Error
            ? error.message
            : "An unexpected error occurred.",
        },
        {
          status: 500,
          headers: corsHeaders,
        },
      );
    }
  },
);

export default {
  fetch: async (req: Request) => {
    // Handle CORS preflight BEFORE withSupabase runs auth checks
    if (req.method === "OPTIONS") {
      return new Response("ok", {
        headers: corsHeaders,
      });
    }

    return handler(req);
  },
};
