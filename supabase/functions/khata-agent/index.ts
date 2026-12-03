import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import { corsHeaders } from "../_shared/cors.ts";

import {
  approveProposalInputSchema,
  recordEntriesInputSchema,
} from "./schemas.ts";
import { listCustomers, resolveShop } from "./database.ts";

function isCustomerListRequest(input: string): boolean {
  const normalized = input
    .toLocaleLowerCase()
    .replace(/[?!.,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return /\b(all|every)\b.*\bcustomers?\b/.test(normalized) ||
    /\b(show|list|display|view)\b.*\bcustomers?\b/.test(normalized) ||
    /\bcustomer list\b/.test(normalized);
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
        // ROUTE 2: CUSTOMER BALANCE / HISTORY
        // ----------------------------------
        if (intent.intent === "customer_balance") {
          if (!intent.customer_name?.trim()) {
            return Response.json(
              {
                action: "prepare",
                intent: intent.intent,
                success: false,
                message:
                  "Which customer's balance or history would you like to see?",
              },
              {
                headers: corsHeaders,
              },
            );
          }

          const { getCustomerBalance } = await import("./tools.ts");
          const result = await getCustomerBalance(
            ctx.supabase,
            shopId,
            intent.customer_name.trim(),
          );

          return Response.json(
            {
              action: "prepare",
              intent: intent.intent,
              success: true,
              data: result,
            },
            {
              headers: corsHeaders,
            },
          );
        }

        // ----------------------------------
        // ROUTE 3: NEW LEDGER TRANSACTION
        // ----------------------------------
        if (intent.intent === "ledger_entry") {
          const { runKhataGraph } = await import("./graph.ts");
          const result = await runKhataGraph(userInput);

          if (!result.validation?.valid || !result.validation.entries.length) {
            return Response.json(
              {
                action: "prepare",
                intent: intent.intent,
                success: false,
                extraction: result.extraction,
                validation: result.validation,
                error: result.error,
              },
              { status: 422, headers: corsHeaders },
            );
          }

          const parsedEntries = recordEntriesInputSchema.safeParse({
            entries: result.validation.entries,
          });

          if (!parsedEntries.success) {
            return Response.json(
              {
                action: "prepare",
                intent: intent.intent,
                success: false,
                message: "The extracted entries contain invalid details.",
                details: parsedEntries.error.issues,
              },
              { status: 422, headers: corsHeaders },
            );
          }

          // Resolve every extracted name to a customer in this shop before
          // saving a proposal. The proposal will hold immutable customer IDs.
          const customers = await listCustomers(ctx.supabase, shopId);
          const pendingEntries = [];
          const unresolvedCustomers = new Set<string>();

          for (const entry of parsedEntries.data.entries) {
            const matches = customers.filter((customer) =>
              customer.name.trim().toLocaleLowerCase() ===
                entry.customer_name.toLocaleLowerCase()
            );

            if (matches.length !== 1) {
              unresolvedCustomers.add(entry.customer_name);
              continue;
            }

            pendingEntries.push({
              customer_id: matches[0].id,
              customer_name: matches[0].name,
              kind: entry.kind,
              amount: entry.amount,
              description: entry.description ?? null,
              entry_date: entry.entry_date ?? null,
            });
          }

          if (unresolvedCustomers.size > 0) {
            return Response.json(
              {
                action: "prepare",
                intent: intent.intent,
                success: false,
                message:
                  "Some extracted names do not match a customer in this shop. Review or add those customers, then try again.",
                unresolvedCustomers: [...unresolvedCustomers],
                extraction: result.extraction,
                validation: result.validation,
              },
              { status: 422, headers: corsHeaders },
            );
          }

          // Only the Edge Function's service-role client may create proposals;
          // browser clients can read their proposals but cannot forge one.
          const { data: proposal, error: proposalError } = await ctx.supabaseAdmin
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
            throw new Error("Could not save the ledger proposal.");
          }

          return Response.json(
            {
              action: "prepare",
              intent: intent.intent,
              success: true,
              userId: user.id,
              proposalId: proposal.id,
              entries: pendingEntries,
              extraction: result.extraction,
              validation: result.validation,
              error: result.error,
            },
            {
              headers: corsHeaders,
            },
          );
        }

        // ----------------------------------
        // ROUTE 4: GENERAL / UNKNOWN REQUEST
        // ----------------------------------
        return Response.json(
          {
            action: "prepare",
            intent: "general",
            success: true,
            message:
              "I can help you manage customers, check outstanding balances, view transaction history, and prepare ledger entries.",
          },
          {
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
