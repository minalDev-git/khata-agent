import { supabase } from "./supabase.ts";
import type { CustomerInput, CustomerRecord } from "../../supabase/utils/types";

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

export async function createCustomer(input: CustomerInput) {
  const { data, error } = await supabase.functions.invoke(
    "khata-agent",
    {
      body: {
        action: "create_customer",
        ...input,
      },
    },
  );

  if (error) {
    throw new Error(error.message);
  }

  if (!data?.success) {
    throw new Error(data?.error ?? "Could not create customer.");
  }

  return data;
}

export async function updateCustomer(
  customerId: string,
  input: CustomerInput,
) {
  const { data, error } = await supabase.functions.invoke(
    "khata-agent",
    {
      body: {
        action: "update_customer",
        customerId,
        ...input,
      },
    },
  );

  if (error) {
    throw new Error(error.message);
  }

  if (!data?.success) {
    throw new Error(data?.error ?? "Could not update customer.");
  }

  return data;
}

export async function archiveCustomer(customerId: string) {
  const { data, error } = await supabase.functions.invoke(
    "khata-agent",
    {
      body: {
        action: "archive_customer",
        customerId,
      },
    },
  );

  if (error) {
    throw new Error(error.message);
  }

  if (!data?.success) {
    throw new Error(data?.error ?? "Could not archive customer.");
  }

  return data;
}

export async function restoreCustomer(customerId: string) {
  const { data, error } = await supabase.functions.invoke(
    "khata-agent",
    {
      body: {
        action: "restore_customer",
        customerId,
      },
    },
  );

  if (error) {
    throw new Error(error.message);
  }

  if (!data?.success) {
    throw new Error(data?.error ?? "Could not restore customer.");
  }

  return data;
}
export async function listCustomers(
  includeArchived = false,
): Promise<CustomerRecord[]> {
  const { data, error } = await supabase.functions.invoke("khata-agent", {
    body: {
      action: "list_customers",
      includeArchived,
    },
  });

  if (error) {
    throw new Error(error.message);
  }

  if (!data?.success) {
    throw new Error(data?.error ?? "Could not retrieve customers.");
  }

  return data.data as CustomerRecord[];
}
