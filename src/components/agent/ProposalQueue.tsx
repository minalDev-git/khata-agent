import {
  ArrowDownLeft,
  ArrowUpRight,
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  X,
  XCircle,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate, formatDateTime, formatPKR } from "@/lib/formatters";
import type { LedgerProposalRow } from "@/types/khata";

export type ProposalFilter = "pending" | "approved" | "rejected" | "all";

interface ProposalCounts {
  pending: number;
  approved: number;
  rejected: number;
  all: number;
}

interface ProposalQueueProps {
  filter: ProposalFilter;
  onFilterChange: (filter: ProposalFilter) => void;
  counts: ProposalCounts;
  proposals: LedgerProposalRow[];
  isLoading: boolean;
  error: unknown;
  customerNameById: Map<string, string>;
  activeProposalActionId: string | null;
  isApprovePending: boolean;
  isRejectPending: boolean;
  onApprove: (proposal: LedgerProposalRow) => void;
  onReject: (proposal: LedgerProposalRow) => void;
}

export function ProposalQueue({
  filter,
  onFilterChange,
  counts,
  proposals,
  isLoading,
  error,
  customerNameById,
  activeProposalActionId,
  isApprovePending,
  isRejectPending,
  onApprove,
  onReject,
}: ProposalQueueProps) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>AI Transaction Proposal Review</CardTitle>
          <CardDescription>
            Review AI-prepared entries. Nothing enters your ledger until you
            approve.
          </CardDescription>
        </div>

        <Tabs
          value={filter}
          onValueChange={(value) => onFilterChange(value as ProposalFilter)}
        >
          <TabsList>
            <TabsTrigger value="pending">
              Pending
              <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
                {counts.pending}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="approved">
              Approved
              <span className="text-[11px] text-muted-foreground">
                {counts.approved}
              </span>
            </TabsTrigger>
            <TabsTrigger value="rejected">
              Rejected
              <span className="text-[11px] text-muted-foreground">
                {counts.rejected}
              </span>
            </TabsTrigger>
            <TabsTrigger value="all">
              All
              <span className="text-[11px] text-muted-foreground">
                {counts.all}
              </span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-32 w-full rounded-xl" />
            ))}
          </div>
        ) : error ? (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertDescription>
              {error instanceof Error ? error.message : "Could not load proposals."}
            </AlertDescription>
          </Alert>
        ) : proposals.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-12 text-center">
            <Clock className="size-8 text-muted-foreground/50" />
            <p className="mt-2 text-sm font-medium">
              No {filter === "all" ? "" : filter} proposals
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {filter === "pending"
                ? "Enter a transaction above to generate a new proposal."
                : "Proposals matching this status will appear here."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {proposals.map((proposal) => {
              const isPending = proposal.status === "pending";
              const isBusy = activeProposalActionId === proposal.id;

              return (
                <Card
                  key={proposal.id}
                  className={
                    isPending ? "border-amber-200 bg-amber-50/35" : "bg-card"
                  }
                >
                  <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 pb-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            proposal.status === "pending"
                              ? "warning"
                              : proposal.status === "approved"
                                ? "success"
                                : "destructive"
                          }
                        >
                          {proposal.status === "pending" && <Clock className="size-3" />}
                          {proposal.status === "approved" && <CheckCircle2 className="size-3" />}
                          {proposal.status === "rejected" && <XCircle className="size-3" />}
                          {proposal.status.charAt(0).toUpperCase() + proposal.status.slice(1)}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {formatDateTime(proposal.created_at)}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-foreground">
                        &ldquo;{proposal.source_input}&rdquo;
                      </p>
                    </div>

                    {isPending && (
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => onApprove(proposal)}
                        >
                          {isBusy && isApprovePending ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Check className="size-3.5" />
                          )}
                          Approve &amp; Record
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive-soft"
                          disabled={isBusy}
                          onClick={() => onReject(proposal)}
                        >
                          {isBusy && isRejectPending ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <X className="size-3.5" />
                          )}
                          Reject
                        </Button>
                      </div>
                    )}
                  </CardHeader>

                  <CardContent className="pb-3">
                    <div className="divide-y rounded-lg border bg-card">
                      {proposal.entries.map((entry, index) => {
                        const isCredit = entry.kind === "credit_given";
                        const resolvedName =
                          entry.customer_name ||
                          customerNameById.get(entry.customer_id) ||
                          "Customer";

                        return (
                          <div
                            key={`${proposal.id}-${entry.customer_id}-${index}`}
                            className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                          >
                            <div className="flex items-center gap-2.5">
                              <div
                                className={`flex size-7 items-center justify-center rounded-md ${
                                  isCredit
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-emerald-100 text-emerald-700"
                                }`}
                              >
                                {isCredit ? (
                                  <ArrowUpRight className="size-4" />
                                ) : (
                                  <ArrowDownLeft className="size-4" />
                                )}
                              </div>
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-medium">{resolvedName}</span>
                                  <Badge
                                    variant={isCredit ? "warning" : "success"}
                                    className="px-2 py-0 text-[11px]"
                                  >
                                    {isCredit ? "Udhaar Given" : "Payment Received"}
                                  </Badge>
                                </div>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                  {entry.description || "No description"}
                                  {entry.entry_date
                                    ? ` · ${formatDate(entry.entry_date)}`
                                    : " · Today"}
                                </p>
                              </div>
                            </div>

                            <span
                              className={`font-semibold tabular-nums ${
                                isCredit ? "text-amber-700" : "text-emerald-700"
                              }`}
                            >
                              {formatPKR(entry.amount)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>

                  {isPending && (
                    <>
                      <Separator />
                      <CardFooter className="pt-2.5 pb-3">
                        <p className="text-[11px] text-muted-foreground">
                          Approval records the saved proposal; submitted entry
                          values cannot be modified here.
                        </p>
                      </CardFooter>
                    </>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
