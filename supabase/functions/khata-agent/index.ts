import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import { corsHeaders } from "../_shared/cors.ts";
import { handleProposalAction } from "./proposals.ts";
import {
  listCustomers,
  listCustomersWithPayments,
  listOutstandingBalances,
  resolveShop,
} from "./database.ts";
import { matchCustomerMention } from "./customerMatch.ts";
import { handleCustomerAction } from "./customerActions.ts";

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
      // ACTION 1: CUSTOMER MANAGEMENT
      // ----------------------------------
      if (
        body.action === "list_customers" ||
        body.action === "create_customer" ||
        body.action === "update_customer" ||
        body.action === "archive_customer" ||
        body.action === "restore_customer"
      ) {
        // Resolve the authenticated user's shop.
        const { shopId } = await resolveShop(
          ctx.supabase,
          user.id,
        );

        return await handleCustomerAction(
          body.action,
          body,
          ctx.supabase,
          shopId,
        );
      }

      // ----------------------------------
      // ACTION 2: ROUTE USER REQUEST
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
        // ROUTE 2: CUSTOMERS WITH OUTSTANDING BALANCES
        // ----------------------------------
        if (intent.intent === "customer_outstanding") {
          const customers = await listOutstandingBalances(
            ctx.supabase,
            shopId,
          );

          return Response.json(
            {
              action: "prepare",
              intent: intent.intent,
              success: true,
              message: customers.length > 0
                ? "Yeh customers abhi udhaar dete hain:"
                : "Filhal kisi customer ka udhaar baqi nahi hai.",
              data: customers,
            },
            { headers: corsHeaders },
          );
        }

        // ----------------------------------
        // ROUTE 3: CUSTOMERS WHO HAVE MADE PAYMENTS
        // ----------------------------------
        if (intent.intent === "recent_payments") {
          const customers = await listCustomersWithPayments(
            ctx.supabase,
            shopId,
          );

          return Response.json(
            {
              action: "prepare",
              intent: intent.intent,
              success: true,
              message: customers.length > 0
                ? "Yeh customers ab tak adaigi kar chuke hain:"
                : "Abhi kisi customer ki adaigi record nahi hui.",
              data: customers,
            },
            { headers: corsHeaders },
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
                message:
                  "Len-den ki tafseel samajh nahi aayi. Meherbani karke dobara wazeh alfaaz mein likhein.",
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
                message:
                  "Len-den ki tafseel samajhne mein mushkil hui. Customer ka naam, raqam aur yeh ke maal udhaar diya ya paise wasool huay, wazeh kar dein.",
                extraction: result.extraction,
              },
              { headers: corsHeaders },
            );
          }

          // Match extracted customer names against this shop's customers.
          const customers = await listCustomers(ctx.supabase, shopId);

          const matches = result.validation.entries.map((entry) => ({
            entry,
            ...matchCustomerMention(entry.customer_name, customers),
          }));
          const unresolvedNames = [
            ...new Set(
              matches
                .filter(({ customer, matches: candidates }) =>
                  !customer && !candidates.length
                )
                .map(({ entry }) => entry.customer_name),
            ),
          ];
          const ambiguousMatches = matches.filter(
            ({ customer, matches: candidates }) =>
              !customer && candidates.length > 1,
          );

          if (ambiguousMatches.length > 0) {
            const options = [
              ...new Set(
                ambiguousMatches.flatMap(({ matches: candidates }) =>
                  candidates.map(({ name }) => name)
                ),
              ),
            ];
            return Response.json(
              {
                action: "prepare",
                intent: intent.intent,
                success: false,
                message: `In naamon mein se sahi customer kaun hai: ${
                  options.join(", ")
                }?`,
                unresolved_customers: options,
              },
              { headers: corsHeaders },
            );
          }

          if (unresolvedNames.length > 0) {
            return Response.json(
              {
                action: "prepare",
                intent: intent.intent,
                success: false,
                message: `Yeh customer record mein nahi mila: ${
                  unresolvedNames.join(", ")
                }. Naam jaanch lein ya pehle customer ka record banayein.`,
                unresolved_customers: unresolvedNames,
                extraction: result.extraction,
              },
              { headers: corsHeaders },
            );
          }

          // Convert extracted entries into database-ready proposal entries.
          const pendingEntries = matches.map(({ entry, customer }) => {
            if (!customer) {
              throw new Error("Customer match missing after validation.");
            }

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
                message:
                  "Len-den manzoori ke liye tayyar nahi ho saka. Dobara koshish karein.",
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
                "Len-den ki tajweez tayyar hai. Ledger mein shamil karne se pehle dekh kar manzoor karein.",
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
                "Aap kis customer ka baqaya ya len-den ki tafseel dekhna chahte hain?",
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
      // ACTION 2: APPROVE OR REJECT A PROPOSAL
      // ----------------------------------
      if (
        body.action === "approve_proposal" ||
        body.action === "reject_proposal"
      ) {
        return await handleProposalAction(
          body.action,
          "proposalId" in body ? body.proposalId : undefined,
          ctx.supabase,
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
