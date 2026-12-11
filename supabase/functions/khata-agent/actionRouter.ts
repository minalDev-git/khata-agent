import type { SupabaseClient } from "@supabase/supabase-js";
import { corsHeaders } from "../_shared/cors.ts";
import {
  type CustomerAction,
  handleCustomerAction,
} from "./customerActions.ts";
import { handleProposalAction } from "./proposals.ts";
import { resolveShop } from "./database.ts";
import { handlePrepareRequest } from "./prepareRequest.ts";

export type AgentActionRequest = Record<string, unknown> & {
  action: string;
};

const CUSTOMER_ACTIONS = new Set<CustomerAction>([
  "list_customers",
  "create_customer",
  "update_customer",
  "archive_customer",
  "restore_customer",
]);

export async function routeAgentAction(
  body: AgentActionRequest,
  userId: string,
  supabase: SupabaseClient,
  supabaseAdmin: SupabaseClient,
): Promise<Response> {
  if (CUSTOMER_ACTIONS.has(body.action as CustomerAction)) {
    const action = body.action as CustomerAction;
    const { shopId } = await resolveShop(supabase, userId);
    return await handleCustomerAction(action, body, supabase, shopId);
  }

  if (body.action === "prepare") {
    if (typeof body.userInput !== "string" || !body.userInput.trim()) {
      return Response.json(
        { error: "userInput must be a non-empty string." },
        { status: 400, headers: corsHeaders },
      );
    }

    return await handlePrepareRequest(
      body.userInput.trim(),
      userId,
      supabase,
      supabaseAdmin,
    );
  }

  if (
    body.action === "approve_proposal" ||
    body.action === "reject_proposal"
  ) {
    return await handleProposalAction(
      body.action,
      body.proposalId,
      supabase,
    );
  }

  return Response.json(
    { error: "Unsupported action." },
    { status: 400, headers: corsHeaders },
  );
}
