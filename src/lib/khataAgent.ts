import { supabase } from "./supabase.ts";

export async function processLedgerMessage(message: string) {
  const { data, error } = await supabase.functions.invoke(
    "khata-agent",
    {
      body: {
        action: "prepare",
        userInput: message,
      },
    },
  );

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function approveProposal(proposalId: string) {
  const { data, error } = await supabase.functions.invoke(
    "khata-agent",
    {
      body: {
        action: "approve_proposal",
        proposalId,
      },
    },
  );

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function rejectProposal(proposalId: string) {
  const { data, error } = await supabase.functions.invoke(
    "khata-agent",
    {
      body: {
        action: "reject_proposal",
        proposalId,
      },
    },
  );

  if (error) {
    throw new Error(error.message);
  }

  return data;
}
