import type { CustomerRecord } from "../../supabase/utils/types";

export interface ShopRecord {
  id: string;
  owner_id: string;
  name: string;
  owner_name: string | null;
  phone: string | null;
  created_at: string;
}

export interface CustomerBalanceRow {
  customer_id: string;
  shop_id: string;
  name: string;
  phone: string | null;
  total_credit: number;
  total_paid: number;
  balance: number;
  last_payment_date: string | null;
}

export interface LedgerEntryRow {
  id: string;
  shop_id: string;
  customer_id: string;
  kind: "credit_given" | "payment_received";
  amount: number;
  description: string | null;
  entry_date: string;
  source: "text" | "voice" | "photo" | "manual";
  confidence: number | null;
  needs_review: boolean;
  created_at: string;
  customers?: {
    id: string;
    name: string;
    phone: string | null;
    archived_at: string | null;
  } | null;
}

export interface ProposalEntry {
  customer_id: string;
  customer_name?: string;
  kind: "credit_given" | "payment_received";
  amount: number;
  description: string | null;
  entry_date: string | null;
}

export interface LedgerProposalRow {
  id: string;
  shop_id: string;
  created_by: string;
  source_input: string;
  entries: ProposalEntry[];
  status: "pending" | "approved" | "rejected";
  created_at: string;
  approved_at: string | null;
  approved_by: string | null;
  rejected_at: string | null;
  rejected_by: string | null;
}

export interface OutstandingCustomer {
  customer_id: string;
  name: string;
  balance: number;
  total_credit: number;
  total_paid: number;
}

export interface CustomerWithPayments {
  customer_id: string;
  name: string;
  balance: number;
  total_paid: number;
  last_payment_date: string | null;
}

export interface AgentPrepareResponse {
  action?: string;
  intent?:
    | "customer_list"
    | "customer_balance"
    | "customer_outstanding"
    | "recent_payments"
    | "ledger_entry"
    | "general";
  success: boolean;
  message?: string;
  proposalId?: string;
  entries?: ProposalEntry[];
  data?:
    | CustomerRecord[]
    | OutstandingCustomer[]
    | CustomerWithPayments[];
  errors?: string[];
  unresolved_customers?: string[];
  error?: string;
}

export interface ProposalActionResponse {
  success?: boolean;
  proposalId?: string;
  proposal_id?: string;
  status?: "approved" | "rejected";
  message?: string;
  error?: string;
  entries?: LedgerEntryRow[];
}
