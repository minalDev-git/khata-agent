import { useState } from "react";
import { supabase } from "../lib/supabase";
import {
  addDefaultTransactionDate,
  getPakistanToday,
} from "../lib/khataAgent";

type ProposalEntry = {
  customer_id: string;
  customer_name: string;
  kind: "credit_given" | "payment_received";
  amount: number;
  description: string | null;
  entry_date: string | null;
};

type AgentResponse = {
  proposalId?: string;
  entries?: ProposalEntry[];
  approvalError?: string;
  rejectionError?: string;
  [key: string]: unknown;
};

export default function AgentTest() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);
  const [proposalIdToReject, setProposalIdToReject] = useState(
    "29d64855-931b-49aa-b391-620df4d9ead1",
  );
  const [proposalIdToApproveAgain, setProposalIdToApproveAgain] = useState(
    "ff6139e4-f555-4213-8588-4bccd7da5276",
  );

  async function approveProposal(proposalId: string) {
    setLoading(true);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        throw new Error("Please sign in again before approving.");
      }

      const { data, error } = await supabase.functions.invoke("khata-agent", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: {
          action: "approve_proposal",
          proposalId,
        },
      });

      if (error) {
        if (error.context instanceof Response) {
          const response = error.context.clone();
          const responseBody = await response.text();
          throw new Error(
            `Approval failed (HTTP ${response.status}): ${responseBody || error.message}`,
          );
        }
        throw new Error(error.message);
      }

      setResult(data);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setResult((current: unknown) => ({
        ...(current && typeof current === "object" ? current : {}),
        approvalError: message,
      }));
    } finally {
      setLoading(false);
    }
  }

  async function rejectProposal(proposalId: string) {
    setLoading(true);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        throw new Error("Please sign in again before rejecting.");
      }

      const { data, error } = await supabase.functions.invoke("khata-agent", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: {
          action: "reject_proposal",
          proposalId,
        },
      });

      if (error) {
        if (error.context instanceof Response) {
          const response = error.context.clone();
          const responseBody = await response.text();

          throw new Error(
            `Rejection failed (HTTP ${response.status}): ${
              responseBody || error.message
            }`,
          );
        }

        throw new Error(error.message);
      }

      setResult(data);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      setResult((current: unknown) => ({
        ...(current && typeof current === "object" ? current : {}),
        rejectionError: message,
      }));
    } finally {
      setLoading(false);
    }
  }

  async function testAgent() {
    setLoading(true);
    setResult(null);

    try {
      // 1. Verify active user session
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        throw new Error(
          "You are not logged in (no active session token). Please sign in first.",
        );
      }

      // 2. Invoke Edge Function with explicit Authorization header
      const { data, error } = await supabase.functions.invoke("khata-agent", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
        body: {
          action: "prepare",
          userInput: addDefaultTransactionDate(input),
        },
      });

      if (error) {
        if (error.context instanceof Response) {
          const response = error.context.clone();
          const responseBody = await response.text();
          throw new Error(
            `Edge Function returned HTTP ${response.status}: ${responseBody || error.message}`,
          );
        }

        throw new Error(`Edge Function request failed: ${error.message}`);
      }

      setResult(data);
    } catch (error) {
      console.error(error);
      setResult({
        error: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setLoading(false);
    }
  }

  const proposalResponse =
    result && typeof result === "object" ? (result as AgentResponse) : null;
  const pendingProposalId = proposalResponse?.proposalId;
  const pendingEntries = proposalResponse?.entries;

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-2xl font-bold">Khata Agent Test</h1>

      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Enter a ledger instruction..."
        className="w-full rounded-md border p-3"
        rows={4}
      />

      <button
        onClick={testAgent}
        disabled={loading || !input.trim()}
        className="rounded-md bg-black px-4 py-2 text-white disabled:opacity-50"
      >
        {loading ? "Processing..." : "Test Agent"}
      </button>

      {result !== null && (
        <pre className="overflow-auto rounded-md border p-4 text-sm">
          {JSON.stringify(result, null, 2)}
        </pre>
      )}

      {pendingProposalId && pendingEntries && (
        <section className="space-y-3 rounded-md border p-4">
          <h2 className="font-semibold">Review proposed entries</h2>
          <ul className="space-y-2">
            {pendingEntries.map((entry, index) => (
              <li key={`${entry.customer_id}-${index}`} className="text-sm">
                <strong>{entry.customer_name}</strong>:{" "}
                {entry.kind === "credit_given"
                  ? "Credit given"
                  : "Payment received"}{" "}
                — PKR {entry.amount.toLocaleString()}
                {entry.entry_date
                  ? ` · ${entry.entry_date}`
                  : ` · ${getPakistanToday()} (default)`}
                {entry.description ? ` · ${entry.description}` : ""}
              </li>
            ))}
          </ul>
          {proposalResponse?.approvalError && (
            <p className="text-sm text-red-600">
              {proposalResponse.approvalError}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => approveProposal(pendingProposalId)}
              disabled={loading}
              className="rounded-md bg-emerald-700 px-4 py-2 text-white disabled:opacity-50"
            >
              {loading ? "Processing..." : "Approve and record"}
            </button>

            <button
              onClick={() => rejectProposal(pendingProposalId)}
              disabled={loading}
              className="rounded-md bg-red-600 px-4 py-2 text-white disabled:opacity-50"
            >
              {loading ? "Processing..." : "Reject proposal"}
            </button>
          </div>

          {proposalResponse?.rejectionError && (
            <p className="text-sm text-red-600">
              {proposalResponse.rejectionError}
            </p>
          )}
          <p className="text-xs text-slate-500">
            Approval records the saved proposal; submitted entry values cannot
            be changed here.
          </p>
        </section>
      )}
      <section className="space-y-3 rounded-md border p-4">
        <h2 className="font-semibold">Test proposal rejection</h2>

        <input
          type="text"
          value={proposalIdToReject}
          onChange={(e) => setProposalIdToReject(e.target.value)}
          placeholder="Enter proposal UUID"
          className="w-full rounded-md border p-3 text-sm"
        />

        <button
          onClick={() => rejectProposal(proposalIdToReject.trim())}
          disabled={loading || !proposalIdToReject.trim()}
          className="rounded-md bg-red-600 px-4 py-2 text-white disabled:opacity-50"
        >
          {loading ? "Rejecting..." : "Reject this proposal"}
        </button>
      </section>
      <section className="space-y-3 rounded-md border p-4">
        <h2 className="font-semibold">Test duplicate approval</h2>

        <p className="text-sm text-slate-600">
          Submit an already-approved proposal to verify that it cannot be
          approved or recorded twice.
        </p>

        <input
          type="text"
          value={proposalIdToApproveAgain}
          onChange={(e) => setProposalIdToApproveAgain(e.target.value)}
          placeholder="Enter an approved proposal UUID"
          className="w-full rounded-md border p-3 text-sm"
        />

        <button
          onClick={() => approveProposal(proposalIdToApproveAgain.trim())}
          disabled={loading || !proposalIdToApproveAgain.trim()}
          className="rounded-md bg-amber-600 px-4 py-2 text-white disabled:opacity-50"
        >
          {loading ? "Testing..." : "Try approving again"}
        </button>
      </section>
    </div>
  );
}
