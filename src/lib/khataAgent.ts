import { supabase } from "./supabase";
import type { CustomerInput, CustomerRecord } from "../../supabase/utils/types";
import type {
  AgentPrepareResponse,
  ProposalActionResponse,
} from "@/types/khata";

/** Return today's calendar date in the shop's Pakistan time zone. */
export function getPakistanToday(): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const part = (type: "year" | "month" | "day") =>
    parts.find((item) => item.type === type)?.value;
  const year = part("year");
  const month = part("month");
  const day = part("day");

  if (!year || !month || !day) {
    throw new Error("Could not determine today's date in Pakistan time.");
  }

  return `${year}-${month}-${day}`;
}

/** Add an app-provided date default to transaction messages before extraction. */
export function addDefaultTransactionDate(message: string): string {
  const hasAmount =
    /\d|\b(?:rupees?|rs\.?|pkr|dollars?|one|two|three|four|five|six|seven|eight|nine|ten|hundred|thousand|lakh|ek|do|teen|chaar|char|paanch|panch|sau|hazaar|lakh)\b|روپے|رقم|ایک|دو|تین|چار|پانچ|سو|ہزار|لاکھ/i
      .test(message);
  const hasTransactionCue =
    /\b(?:credit|udhaar|cash|paid|payment|received|sold|sale|gave|give|bought|purchase|lent|jama|diya|diye|maal)\b|ادھار|جمع|دیا|دیے|دی|وصول|ادا/i
      .test(message);

  if (!hasAmount || !hasTransactionCue) {
    return message;
  }

  const today = getPakistanToday();
  return [
    `App date context (Asia/Karachi): ${today}.`,
    `For the transaction request below, use ${today} as the entry date only when the original request does not specify a date. Preserve any date the shopkeeper explicitly gave.`,
    `Original transaction request: ${message}`,
  ].join("\n");
}

async function invokeKhataAgent<T>(body: Record<string, unknown>): Promise<T> {
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.access_token) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  const { data, error } = await supabase.functions.invoke("khata-agent", {
    headers: {
      Authorization: `Bearer ${session.access_token}`,
    },
    body,
  });

  if (error) {
    if (error.context instanceof Response) {
      const response = error.context.clone();
      const responseText = await response.text();
      let parsedMessage = responseText;
      try {
        const parsed = JSON.parse(responseText) as {
          error?: string;
          message?: string;
        };
        parsedMessage = parsed.error ?? parsed.message ?? responseText;
      } catch {
        // Use raw response text when body is not JSON
      }
      throw new Error(
        parsedMessage || `Request failed (HTTP ${response.status}).`,
      );
    }
    throw new Error(error.message);
  }

  return data as T;
}

export async function processLedgerMessage(
  message: string,
): Promise<AgentPrepareResponse> {
  return invokeKhataAgent<AgentPrepareResponse>({
    action: "prepare",
    userInput: addDefaultTransactionDate(message),
  });
}

export async function approveProposal(
  proposalId: string,
): Promise<ProposalActionResponse> {
  const data = await invokeKhataAgent<ProposalActionResponse>({
    action: "approve_proposal",
    proposalId,
  });

  if (data && data.success === false) {
    throw new Error(
      data.error ?? data.message ?? "Could not approve proposal.",
    );
  }

  return data;
}

export async function rejectProposal(
  proposalId: string,
): Promise<ProposalActionResponse> {
  const data = await invokeKhataAgent<ProposalActionResponse>({
    action: "reject_proposal",
    proposalId,
  });

  if (data && data.success === false) {
    throw new Error(data.error ?? data.message ?? "Could not reject proposal.");
  }

  return data;
}

export async function createCustomer(input: CustomerInput) {
  const data = await invokeKhataAgent<
    { success?: boolean; error?: string; data?: CustomerRecord }
  >({
    action: "create_customer",
    ...input,
  });

  if (!data?.success) {
    throw new Error(data?.error ?? "Could not create customer.");
  }

  return data;
}

export async function updateCustomer(
  customerId: string,
  input: CustomerInput,
) {
  const data = await invokeKhataAgent<
    { success?: boolean; error?: string; data?: CustomerRecord }
  >({
    action: "update_customer",
    customerId,
    ...input,
  });

  if (!data?.success) {
    throw new Error(data?.error ?? "Could not update customer.");
  }

  return data;
}

export async function archiveCustomer(customerId: string) {
  const data = await invokeKhataAgent<{ success?: boolean; error?: string }>({
    action: "archive_customer",
    customerId,
  });

  if (!data?.success) {
    throw new Error(data?.error ?? "Could not archive customer.");
  }

  return data;
}

export async function restoreCustomer(customerId: string) {
  const data = await invokeKhataAgent<{ success?: boolean; error?: string }>({
    action: "restore_customer",
    customerId,
  });

  if (!data?.success) {
    throw new Error(data?.error ?? "Could not restore customer.");
  }

  return data;
}

export async function listCustomers(
  includeArchived = false,
): Promise<CustomerRecord[]> {
  const data = await invokeKhataAgent<{
    success?: boolean;
    error?: string;
    data?: CustomerRecord[];
  }>({
    action: "list_customers",
    includeArchived,
  });

  if (!data?.success) {
    throw new Error(data?.error ?? "Could not retrieve customers.");
  }

  return data.data ?? [];
}
