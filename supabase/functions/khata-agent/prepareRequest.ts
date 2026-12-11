import type { SupabaseClient } from "@supabase/supabase-js";
import { corsHeaders } from "../_shared/cors.ts";
import {
  listCustomers,
  listCustomersWithPayments,
  listOutstandingBalances,
  resolveShop,
} from "./database.ts";
import { handleLedgerEntryPreparation } from "./prepareLedgerEntry.ts";
import {
  completeAgentRun,
  createAgentRun,
  failAgentRun,
  saveAgentSteps,
} from "./agentHistory.ts";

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

function jsonResponse(
  payload: Record<string, unknown>,
  status = 200,
): Response {
  return Response.json(payload, {
    status,
    headers: corsHeaders,
  });
}

async function persistResponse(
  response: Response,
  runId: string,
  supabase: SupabaseClient,
): Promise<Response> {
  const payload = await response.json();

  const reply = typeof payload.message === "string"
    ? payload.message
    : typeof payload.data !== "undefined"
    ? JSON.stringify(payload.data)
    : "";

  await completeAgentRun(supabase, runId, reply);

  return jsonResponse(payload, response.status);
}

export async function handlePrepareRequest(
  userInput: string,
  userId: string,
  supabase: SupabaseClient,
  supabaseAdmin: SupabaseClient,
): Promise<Response> {
  let runId: string | null = null;

  try {
    const { shopId } = await resolveShop(supabase, userId);

    runId = await createAgentRun(
      supabase,
      shopId,
      userInput,
    );

    let response: Response;

    // Simple customer-list requests don't need Gemini.
    if (isCustomerListRequest(userInput)) {
      const customers = await listCustomers(supabase, shopId);

      response = jsonResponse({
        action: "prepare",
        intent: "customer_list",
        success: true,
        data: customers,
      });
    } else {
      const { classifyUserIntent } = await import("./graph.ts");
      const intent = await classifyUserIntent(userInput);

      if (intent.intent === "customer_list") {
        const customers = await listCustomers(supabase, shopId);

        response = jsonResponse({
          action: "prepare",
          intent: intent.intent,
          success: true,
          data: customers,
        });
      } else if (intent.intent === "customer_outstanding") {
        const customers = await listOutstandingBalances(
          supabase,
          shopId,
        );

        response = jsonResponse({
          action: "prepare",
          intent: intent.intent,
          success: true,
          message: customers.length > 0
            ? "Yeh customers abhi udhaar dete hain:"
            : "Filhal kisi customer ka udhaar baqi nahi hai.",
          data: customers,
        });
      } else if (intent.intent === "recent_payments") {
        const customers = await listCustomersWithPayments(
          supabase,
          shopId,
        );

        response = jsonResponse({
          action: "prepare",
          intent: intent.intent,
          success: true,
          message: customers.length > 0
            ? "Yeh customers ab tak adaigi kar chuke hain:"
            : "Abhi kisi customer ki adaigi record nahi hui.",
          data: customers,
        });
      } else if (intent.intent === "ledger_entry") {
        response = await handleLedgerEntryPreparation(
          userInput,
          userId,
          shopId,
          supabase,
          supabaseAdmin,
        );
      } else if (
        (intent.intent === "customer_balance" ||
          intent.intent === "reminder") &&
        !intent.customer_name?.trim()
      ) {
        response = jsonResponse({
          action: "prepare",
          intent: intent.intent,
          success: false,
          message: intent.intent === "reminder"
            ? "Aap kis customer ke liye payment reminder tayyar karwana chahte hain?"
            : "Aap kis customer ka baqaya ya len-den ki tafseel dekhna chahte hain?",
        });
      } else {
        const { runKhataAgent } = await import("./graph.ts");

        const result = await runKhataAgent(
          userInput,
          supabase,
          shopId,
        );

        // Save conversational tool calls and their results.
        if (result.toolSteps.length > 0) {
          await saveAgentSteps(
            supabase,
            runId,
            result.toolSteps,
          );
        }

        response = jsonResponse(
          {
            action: "prepare",
            intent: intent.intent,
            success: result.success,
            message: result.response,
          },
          result.success ? 200 : 500,
        );
      }
    }

    return await persistResponse(
      response,
      runId,
      supabase,
    );
  } catch (error) {
    const errorMessage = error instanceof Error
      ? error.message
      : "Unknown error";

    if (runId) {
      try {
        await failAgentRun(supabase, runId, errorMessage);
      } catch (saveError) {
        console.error("Could not mark agent run as failed:", saveError);
      }
    }

    console.error("Prepare request failed:", error);

    return jsonResponse(
      {
        action: "prepare",
        success: false,
        message: "Maazrat, abhi aapki request process nahi ho saki.",
        error: errorMessage,
      },
      500,
    );
  }
}
