import { useMemo, useState } from "react";
import { Mic } from "lucide-react";
import {
  useApproveProposal,
  useCustomers,
  useLedgerProposals,
  useRejectProposal,
} from "@/hooks/useKhataData";
import type { LedgerProposalRow } from "@/types/khata";
import {
  ProposalQueue,
  type ProposalFilter,
} from "@/components/agent/ProposalQueue";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "sonner";

export default function AgentPage() {
  const [filter, setFilter] = useState<ProposalFilter>("pending");
  const [activeProposalActionId, setActiveProposalActionId] = useState<
    string | null
  >(null);

  const customersQuery = useCustomers(true);
  const proposalsQuery = useLedgerProposals(40);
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

  async function handleApprove(proposal: LedgerProposalRow) {
    setActiveProposalActionId(proposal.id);

    try {
      await approveMutation.mutateAsync(proposal.id);
      toast.success("Transaction approved and recorded to ledger.");
    } catch (error) {
      // Keep the existing error handling through toast notifications.
      console.error(error);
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
      console.error(error);
      toast.error(
        error instanceof Error ? error.message : "Could not reject proposal.",
      );
    } finally {
      setActiveProposalActionId(null);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="border-primary/20 shadow-sm">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Mic className="size-5" />
            </div>

            <div>
              <CardTitle>Khata Agent</CardTitle>
              <CardDescription>
                Speak naturally to record transactions or retrieve customer
                information.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-muted/30 p-6 text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Mic className="size-7" />
            </div>

            <p className="font-medium">Voice input coming soon</p>

            <p className="max-w-md text-sm text-muted-foreground">
              You will be able to speak your instructions, and Khata Agent will
              respond with text. Transactions will require your approval before
              being saved.
            </p>
          </div>
        </CardContent>
      </Card>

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
