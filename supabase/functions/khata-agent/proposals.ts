import type { SupabaseClient } from "@supabase/supabase-js";
import { corsHeaders } from "../_shared/cors.ts";
import { approveProposalInputSchema } from "./schemas.ts";

type ProposalAction = "approve_proposal" | "reject_proposal";

export async function handleProposalAction(
  action: ProposalAction,
  proposalId: unknown,
  supabase: SupabaseClient,
): Promise<Response> {
  // Validate the proposal ID.
  const parsed = approveProposalInputSchema.safeParse({
    proposalId,
  });

  if (!parsed.success) {
    return Response.json(
      {
        action,
        success: false,
        error: "A valid proposalId is required.",
        details: parsed.error.issues,
      },
      {
        status: 400,
        headers: corsHeaders,
      },
    );
  }

  // Select the appropriate database function.
  const rpcName = action === "approve_proposal"
    ? "approve_ledger_proposal"
    : "reject_ledger_proposal";

  const { data, error } = await supabase.rpc(
    rpcName,
    { p_proposal_id: parsed.data.proposalId },
  );

  if (error) {
    console.error(`${action} failed:`, error);

    const status = error.code === "P0002"
      ? 404
      : error.code === "42501"
      ? 403
      : 500;

    return Response.json(
      {
        action,
        success: false,
        error: error.code === "P0002"
          ? "Proposal not found, already processed, or not owned by this account."
          : error.code === "42501"
          ? "You are not authorized to perform this action."
          : action === "approve_proposal"
          ? "Could not approve the ledger proposal."
          : "Could not reject the ledger proposal.",
      },
      {
        status,
        headers: corsHeaders,
      },
    );
  }

  return Response.json(
    {
      action,
      success: true,
      message: action === "approve_proposal"
        ? "Approved transactions recorded successfully."
        : "Ledger proposal rejected successfully.",
      result: data,
    },
    {
      status: 200,
      headers: corsHeaders,
    },
  );
}
