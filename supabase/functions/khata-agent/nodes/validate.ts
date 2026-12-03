import type { ValidationResult } from "../../../utils/types.ts";
import type { LedgerExtraction } from "../schemas.ts";

export function validateExtraction(
  extraction: LedgerExtraction | null,
): ValidationResult {
  const errors: string[] = [];

  if (!extraction) {
    return {
      valid: false,
      entries: [],
      errors: ["No transaction extraction was provided."],
      requires_confirmation: true,
      clarification: "Please try describing the transaction again.",
    };
  }

  if (extraction.entries.length === 0) {
    return {
      valid: false,
      entries: [],
      errors: [],
      requires_confirmation: true,
      clarification: extraction.clarification,
    };
  }

  for (const [index, entry] of extraction.entries.entries()) {
    if (!entry.customer_name.trim()) {
      errors.push(`Entry ${index + 1}: Customer name is missing.`);
    }

    if (!Number.isFinite(entry.amount) || entry.amount <= 0) {
      errors.push(`Entry ${index + 1}: Invalid amount.`);
    }

    if (
      entry.entry_date !== null &&
      !/^\d{4}-\d{2}-\d{2}$/.test(entry.entry_date)
    ) {
      errors.push(`Entry ${index + 1}: Invalid date format.`);
    }

    if (
      entry.kind !== "credit_given" &&
      entry.kind !== "payment_received"
    ) {
      errors.push(`Entry ${index + 1}: Invalid transaction type.`);
    }
  }

  return {
    valid: errors.length === 0,
    entries: extraction.entries,
    errors,
    requires_confirmation: true,
    clarification: errors.length > 0
      ? "Please correct the invalid transaction details."
      : extraction.clarification,
  };
}
