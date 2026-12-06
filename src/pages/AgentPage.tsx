import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  useApproveProposal,
  useCustomers,
  useLedgerProposals,
  useProcessLedgerMessage,
  useRejectProposal,
} from "@/hooks/useKhataData";
import type { AgentPrepareResponse, LedgerProposalRow } from "@/types/khata";
import { AgentComposerCard } from "@/components/agent/AgentComposerCard";
import {
  ProposalQueue,
  type ProposalFilter,
} from "@/components/agent/ProposalQueue";

export default function AgentPage() {
  const navigate = useNavigate();
  const [input, setInput] = useState("");
  const [filter, setFilter] = useState<ProposalFilter>("pending");
  const [lastResponse, setLastResponse] = useState<AgentPrepareResponse | null>(
    null,
  );
  const [activeProposalActionId, setActiveProposalActionId] = useState<
    string | null
  >(null);

  const customersQuery = useCustomers(true);
  const proposalsQuery = useLedgerProposals(40);
  const processMutation = useProcessLedgerMessage();
  const approveMutation = useApproveProposal();
  const rejectMutation = useRejectProposal();

  const customerNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const customer of customersQuery.data ?? []) {
      map.set(customer.id, customer.name);
    }
    return map;
  }, [customersQuery.data]);

  const proposals = useMemo(
    () => proposalsQuery.data ?? [],
    [proposalsQuery.data],
  );

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const proposal of proposals) {
      if (proposal.status === "pending") pending += 1;
      else if (proposal.status === "approved") approved += 1;
      else if (proposal.status === "rejected") rejected += 1;
    }
    return { pending, approved, rejected, all: proposals.length };
  }, [proposals]);

  const filteredProposals = useMemo(() => {
    if (filter === "all") return proposals;
    return proposals.filter((proposal) => proposal.status === filter);
  }, [filter, proposals]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    setLastResponse(null);
    try {
      const response = await processMutation.mutateAsync(trimmed);
      setLastResponse(response);

      if (response.success && response.proposalId) {
        setInput("");
        setFilter("pending");
        toast.success("Proposal prepared! Review and approve below.");
      } else if (response.success) {
        toast.success("Khata Agent responded.");
      } else if (response.message) {
        toast.error(response.message);
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to process request.";
      setLastResponse({ success: false, error: message });
      toast.error(message);
    }
  }

  async function handleApprove(proposal: LedgerProposalRow) {
    setActiveProposalActionId(proposal.id);
    try {
      await approveMutation.mutateAsync(proposal.id);
      toast.success("Transaction approved and recorded to ledger.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not approve proposal.",
      );
    } finally {
      setActiveProposalActionId(null);
    }
  }

  async function handleReject(proposal: LedgerProposalRow) {
    setActiveProposalActionId(proposal.id);
    try {
      await rejectMutation.mutateAsync(proposal.id);
      toast.success("Proposal rejected. No ledger entries were recorded.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not reject proposal.",
      );
    } finally {
      setActiveProposalActionId(null);
    }
  }

  return (
    <div className="space-y-6">
      <AgentComposerCard
        input={input}
        onInputChange={setInput}
        isProcessing={processMutation.isPending}
        response={lastResponse}
        onSubmit={handleSubmit}
        onAddMissingCustomer={() => navigate("/customers")}
      />

      <ProposalQueue
        filter={filter}
        onFilterChange={setFilter}
        counts={counts}
        proposals={filteredProposals}
        isLoading={proposalsQuery.isLoading}
        error={proposalsQuery.error}
        customerNameById={customerNameById}
        activeProposalActionId={activeProposalActionId}
        isApprovePending={approveMutation.isPending}
        isRejectPending={rejectMutation.isPending}
        onApprove={handleApprove}
        onReject={handleReject}
      />
    </div>
  );
}
