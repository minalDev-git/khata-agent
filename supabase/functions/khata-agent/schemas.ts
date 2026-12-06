import { z } from "zod";

// Schema for a single extracted ledger transaction
export const LedgerActionSchema = z.object({
  kind: z.enum(["credit_given", "payment_received"]),
  customer_name: z.string().trim().min(1),
  amount: z.number().finite().positive(),
  description: z.string().nullable(),
  entry_date: z.string().nullable(),
});

// Schema for the complete extraction response
export const LedgerExtractionSchema = z.object({
  entries: z.array(LedgerActionSchema),
  requires_confirmation: z.boolean(),
  clarification: z.string().nullable(),
});

// Gemini-compatible schema for structured extraction.
// Avoid nullable fields because they can produce an
// incompatible JSON schema for Gemini's API.
export const GeminiLedgerExtractionSchema = z.object({
  entries: z.array(
    z.object({
      kind: z.enum(["credit_given", "payment_received"]),
      customer_name: z.string(),
      amount: z.number(),
      description: z.string().optional(),
      entry_date: z.string().optional(),
    }),
  ),
  requires_confirmation: z.boolean(),
  clarification: z.string().optional(),
});

// Valid ISO date
const isoDateSchema = z.string().refine((value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}, "Date must be a valid date in YYYY-MM-DD format.");

// Schema used by the record_entries LangGraph tool
export const recordEntriesInputSchema = z.object({
  entries: z.array(
    z.object({
      customer_name: z.string().trim().min(1),
      kind: z.enum(["credit_given", "payment_received"]),
      amount: z.number().finite().positive(),
      description: z.string().nullable().optional(),
      entry_date: isoDateSchema.nullable().optional(),
    }),
  ).min(1),
});

// Schema for customer lookup
export const customerNameInputSchema = z.object({
  customer_name: z.string().trim().min(1),
});

// Schema for tools that require no arguments
export const noArgumentsSchema = z.object({});

// Approval accepts only the opaque ID returned by the prepare action.
export const approveProposalInputSchema = z.object({
  proposalId: z.string().uuid(),
});

// TypeScript types inferred from schemas
export type LedgerAction = z.infer<typeof LedgerActionSchema>;

export type LedgerExtraction = z.infer<
  typeof LedgerExtractionSchema
>;

// Schema for classifying the shopkeeper's request
export const RequestIntentSchema = z.object({
  intent: z.enum([
    "customer_list",
    "customer_balance",
    "customer_outstanding",
    "recent_payments",
    "ledger_entry",
    "reminder",
    "general",
  ]),
  customer_name: z.string().optional(),
});

export type RequestIntent = z.infer<
  typeof RequestIntentSchema
>;

// Customer names cannot be empty.
// Names, phone numbers, and notes have reasonable length limits.
// Update, archive, and restore operations require valid customer UUIDs.
// Invalid requests are rejected before reaching the database.
const customerFields = {
  name: z.string().trim().min(1, "Customer name is required.").max(100),
  phone: z.string().trim().max(32).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
};

export const createCustomerInputSchema = z.object({
  ...customerFields,
});

export const updateCustomerInputSchema = z.object({
  customerId: z.string().uuid(),
  ...customerFields,
});

export const customerIdInputSchema = z.object({
  customerId: z.string().uuid(),
});
