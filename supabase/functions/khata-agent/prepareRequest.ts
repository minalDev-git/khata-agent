import type { SupabaseClient } from "@supabase/supabase-js";
import { corsHeaders } from "../_shared/cors.ts";
import {
  listCustomers,
  listCustomersWithPayments,
  listOutstandingBalances,
  resolveShop,
} from "./database.ts";
import { handleLedgerEntryPreparation } from "./prepareLedgerEntry.ts";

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

export async function handlePrepareRequest(
  userInput: string,
  userId: string,
  supabase: SupabaseClient,
  supabaseAdmin: SupabaseClient,
): Promise<Response> {
  const { shopId } = await resolveShop(supabase, userId);

  // Simple customer-list requests don't need Gemini.
  if (isCustomerListRequest(userInput)) {
    const customers = await listCustomers(supabase, shopId);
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

  const { classifyUserIntent } = await import("./graph.ts");
  const intent = await classifyUserIntent(userInput);

  if (intent.intent === "customer_list") {
    const customers = await listCustomers(supabase, shopId);
    return Response.json(
      {
        action: "prepare",
        intent: intent.intent,
        success: true,
        data: customers,
      },
      { headers: corsHeaders },
    );
  }

  if (intent.intent === "customer_outstanding") {
    const customers = await listOutstandingBalances(supabase, shopId);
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

  if (intent.intent === "recent_payments") {
    const customers = await listCustomersWithPayments(supabase, shopId);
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

  if (intent.intent === "ledger_entry") {
    return await handleLedgerEntryPreparation(
      userInput,
      userId,
      shopId,
      supabase,
      supabaseAdmin,
    );
  }

  if (
    (intent.intent === "customer_balance" ||
      intent.intent === "reminder") &&
    !intent.customer_name?.trim()
  ) {
    return Response.json(
      {
        action: "prepare",
        intent: intent.intent,
        success: false,
        message: intent.intent === "reminder"
          ? "Aap kis customer ke liye payment reminder tayyar karwana chahte hain?"
          : "Aap kis customer ka baqaya ya len-den ki tafseel dekhna chahte hain?",
      },
      { headers: corsHeaders },
    );
  }

  const { runKhataAgent } = await import("./graph.ts");
  const result = await runKhataAgent(userInput, supabase, shopId);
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
