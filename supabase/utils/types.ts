import type { LedgerExtraction } from "../functions/khata-agent/schemas.ts";
export interface ShopContext {
    userId: string;
    shopId: string;
}

export interface Customer {
    id: string;
    shop_id: string;
    name: string;
    phone: string | null;
    notes: string | null;
    created_at?: string;
}
export type LedgerEntry = {
    id: string;
    kind: "credit_given" | "payment_received";
    amount: number;
    description: string | null;
    entry_date: string;
    source: string;
    confidence: number | null;
    needs_review: boolean;
};

export type CustomerBalanceResult = {
    customer: Customer;
    balance: number;
    transactions: LedgerEntry[];
};
export type ProposedRecordEntry = {
    customer_name: string;
    kind: "credit_given" | "payment_received";
    amount: number;
    description?: string | null;
    entry_date?: string | null;
};

export type ValidationResult = {
    valid: boolean;
    entries: LedgerExtraction["entries"];
    errors: string[];
    requires_confirmation: true;
    clarification: string | null;
};

export interface CustomerInput {
    name: string;
    phone?: string | null;
    notes?: string | null;
}

export interface CustomerRecord {
    id: string;
    shop_id: string;
    name: string;
    phone: string | null;
    notes: string | null;
    created_at: string;
    archived_at: string | null;
}
