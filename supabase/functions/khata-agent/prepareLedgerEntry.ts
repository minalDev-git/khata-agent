import type { SupabaseClient } from "@supabase/supabase-js";
import { corsHeaders } from "../_shared/cors.ts";
import { listCustomers } from "./database.ts";
import { matchCustomerMention } from "./customerMatch.ts";

export async function handleLedgerEntryPreparation(
  userInput: string,
  userId: string,
  shopId: string,
  supabase: SupabaseClient,
  supabaseAdmin: SupabaseClient,
): Promise<Response> {
  const { runKhataGraph } = await import("./graph.ts");
  const result = await runKhataGraph(userInput);

  if (!result.extraction || !result.validation) {
    return Response.json(
      {
        action: "prepare",
        intent: "ledger_entry",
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
        intent: "ledger_entry",
        success: false,
        message:
          "Len-den ki tafseel samajhne mein mushkil hui. Customer ka naam, raqam aur yeh ke maal udhaar diya ya paise wasool huay, wazeh kar dein.",
        extraction: result.extraction,
      },
      { headers: corsHeaders },
    );
  }

  const customers = await listCustomers(supabase, shopId);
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
  const confirmationMatches = matches.filter(
    ({ customer, matches: candidates }) => !customer && candidates.length > 0,
  );

  if (confirmationMatches.length > 0) {
    const options = [
      ...new Set(
        confirmationMatches.flatMap(({ matches: candidates }) =>
          candidates.map(({ name }) => name)
        ),
      ),
    ];
    return Response.json(
      {
        action: "prepare",
        intent: "ledger_entry",
        success: false,
        message: `Meherbani karke customer ka sahi record confirm karein: ${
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
        intent: "ledger_entry",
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

  const pendingEntries = matches.map(({ entry, customer }) => {
    if (!customer) {
      throw new Error("Customer match missing after validation.");
    }
    return {
      customer_id: customer.id,
      customer_name: customer.name,
      kind: entry.kind,
      amount: entry.amount,
      description: entry.description,
      entry_date: entry.entry_date,
    };
  });

  const { data: proposal, error: proposalError } = await supabaseAdmin
    .from("ledger_proposals")
    .insert({
      shop_id: shopId,
      created_by: userId,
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
        intent: "ledger_entry",
        success: false,
        message:
          "Len-den manzoori ke liye tayyar nahi ho saka. Dobara koshish karein.",
      },
      { status: 500, headers: corsHeaders },
    );
  }

  const proposalSummary = pendingEntries
    .map((entry) => {
      const amount = new Intl.NumberFormat("en-PK").format(entry.amount);
      const transactionType = entry.kind === "credit_given"
        ? "Udhaar"
        : "Payment";
      const description = entry.description ? ` (${entry.description})` : "";
      return `${entry.customer_name} — Rs. ${amount} (${transactionType})${description}`;
    })
    .join("; ");

  return Response.json(
    {
      action: "prepare",
      intent: "ledger_entry",
      success: true,
      message:
        `Yeh len-den ki tajweez tayyar hai: ${proposalSummary}. Ledger mein shamil karne se pehle dekh kar manzoor karein.`,
      proposalId: proposal.id,
      entries: pendingEntries,
      extraction: result.extraction,
    },
    { headers: corsHeaders },
  );
}
