import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus,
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
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { formatDate, formatDateTime, formatPKR } from "@/lib/formatters";
import {
  useApproveProposal,
  useCustomers,
  useLedgerProposals,
  useProcessLedgerMessage,
  useRejectProposal,
} from "@/hooks/useKhataData";
import type {
  AgentPrepareResponse,
  LedgerProposalRow,
  OutstandingCustomer,
  CustomerWithPayments,
} from "@/types/khata";

const SAMPLE_PROMPTS = [
  "Ahmed bhai took 2 bags of flour on udhaar for Rs. 4,500",
  "Bilal ne 2,000 cash diye",
  "Usman ko 1,200 ki cheeni udhaar di",
  "What is Ali's balance?",
];

type ProposalFilter = "pending" | "approved" | "rejected" | "all";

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
    for (const c of customersQuery.data ?? []) {
      map.set(c.id, c.name);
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
    for (const p of proposals) {
      if (p.status === "pending") pending += 1;
      else if (p.status === "approved") approved += 1;
      else if (p.status === "rejected") rejected += 1;
    }
    return { pending, approved, rejected, all: proposals.length };
  }, [proposals]);

  const filteredProposals = useMemo(() => {
    if (filter === "all") return proposals;
    return proposals.filter((p) => p.status === filter);
  }, [proposals, filter]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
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
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to process request.";
      setLastResponse({ success: false, error: message });
      toast.error(message);
    }
  }

  async function handleApprove(proposal: LedgerProposalRow) {
    setActiveProposalActionId(proposal.id);
    try {
      await approveMutation.mutateAsync(proposal.id);
      toast.success("Transaction approved and recorded to ledger.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not approve proposal.",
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
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not reject proposal.",
      );
    } finally {
      setActiveProposalActionId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Input Card */}
      <Card className="border-primary/20 shadow-sm">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Sparkles className="size-4" />
              </div>
              <div>
                <CardTitle>Natural-Language Khata Entry</CardTitle>
                <CardDescription>
                  Write naturally in English or Roman Urdu. Proposals require
                  your approval before saving.
                </CardDescription>
              </div>
            </div>
            <Badge variant="default" className="gap-1">
              <ShieldCheck className="size-3" />
              Approval-First Workflow
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit} className="space-y-3">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. Ahmed bhai took 2 bags of flour on udhaar for Rs. 4,500..."
              rows={3}
              disabled={processMutation.isPending}
              className="resize-none text-sm"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground">Try:</span>
                {SAMPLE_PROMPTS.map((sample) => (
                  <Button
                    key={sample}
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => setInput(sample)}
                    className="rounded-full text-muted-foreground hover:text-foreground"
                  >
                    {sample}
                  </Button>
                ))}
              </div>

              <Button
                type="submit"
                disabled={processMutation.isPending || !input.trim()}
              >
                {processMutation.isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Send className="size-4" />
                    Send to Agent
                  </>
                )}
              </Button>
            </div>
          </form>

          {lastResponse && !lastResponse.proposalId && (
            <Alert
              variant={lastResponse.success ? "info" : "destructive"}
              className="mt-2"
            >
              {lastResponse.success ? (
                <Bot className="mt-0.5 size-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
              )}
              <div className="flex-1 space-y-2">
                <AlertTitle>
                  {lastResponse.success
                    ? "Khata Agent Response"
                    : "Action Needed"}
                </AlertTitle>
                <AlertDescription className="text-sm opacity-100 whitespace-pre-line">
                  {lastResponse.message ||
                    lastResponse.error ||
                    "Request processed."}
                </AlertDescription>

                {lastResponse.errors && lastResponse.errors.length > 0 && (
                  <ul className="list-disc pl-4 text-xs">
                    {lastResponse.errors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                )}

                {lastResponse.unresolved_customers &&
                  lastResponse.unresolved_customers.length > 0 && (
                    <div className="pt-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => navigate("/customers")}
                      >
                        <UserPlus className="size-3.5" />
                        Add Missing Customer
                      </Button>
                    </div>
                  )}

                {/* Customer directory */}
                {lastResponse.intent === "customer_list" &&
                  Array.isArray(lastResponse.data) && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {lastResponse.data.map((c) => (
                        <Badge
                          key={"id" in c ? c.id : c.customer_id}
                          variant="secondary"
                        >
                          {c.name}
                        </Badge>
                      ))}
                    </div>
                  )}

                {/* Customers with outstanding balances */}
                {lastResponse.intent === "customer_outstanding" &&
                  Array.isArray(lastResponse.data) && (
                    <div className="space-y-2 pt-2">
                      {lastResponse.data.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          Filhal kisi customer ka udhaar baqi nahi hai.
                        </p>
                      ) : (
                        (lastResponse.data as OutstandingCustomer[]).map(
                          (customer) => (
                            <div
                              key={customer.customer_id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2.5"
                            >
                              <span className="font-medium">
                                {customer.name}
                              </span>
                              <span className="font-semibold tabular-nums text-amber-700">
                                {formatPKR(customer.balance)}
                              </span>
                            </div>
                          ),
                        )
                      )}
                    </div>
                  )}

                {/* Customers who have made payments */}
                {lastResponse.intent === "recent_payments" &&
                  Array.isArray(lastResponse.data) && (
                    <div className="space-y-2 pt-2">
                      {lastResponse.data.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          Abhi kisi customer ki adaigi record nahi hui.
                        </p>
                      ) : (
                        (lastResponse.data as CustomerWithPayments[]).map(
                          (customer) => (
                            <div
                              key={customer.customer_id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2.5"
                            >
                              <div>
                                <p className="font-medium">{customer.name}</p>
                                <p className="text-xs text-muted-foreground">
                                  Kul adaigi: {formatPKR(customer.total_paid)}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {customer.balance > 0
                                    ? `Abhi ${formatPKR(customer.balance)} baqi hain`
                                    : customer.balance === 0
                                      ? "Poora hisaab clear hai"
                                      : "Advance jama hai"}
                                </p>
                              </div>
                              <Badge variant="success">Adaigi hui</Badge>
                            </div>
                          ),
                        )
                      )}
                    </div>
                  )}
              </div>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Proposals Queue */}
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
            onValueChange={(v) => setFilter(v as ProposalFilter)}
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
          {proposalsQuery.isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-32 w-full rounded-xl" />
              ))}
            </div>
          ) : proposalsQuery.error ? (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>
                {proposalsQuery.error instanceof Error
                  ? proposalsQuery.error.message
                  : "Could not load proposals."}
              </AlertDescription>
            </Alert>
          ) : filteredProposals.length === 0 ? (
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
              {filteredProposals.map((proposal) => {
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
                            {proposal.status === "pending" && (
                              <Clock className="size-3" />
                            )}
                            {proposal.status === "approved" && (
                              <CheckCircle2 className="size-3" />
                            )}
                            {proposal.status === "rejected" && (
                              <XCircle className="size-3" />
                            )}
                            {proposal.status.charAt(0).toUpperCase() +
                              proposal.status.slice(1)}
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
                            onClick={() => handleApprove(proposal)}
                          >
                            {isBusy && approveMutation.isPending ? (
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
                            onClick={() => handleReject(proposal)}
                          >
                            {isBusy && rejectMutation.isPending ? (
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
                        {proposal.entries.map((entry, idx) => {
                          const isCredit = entry.kind === "credit_given";
                          const resolvedName =
                            entry.customer_name ||
                            customerNameById.get(entry.customer_id) ||
                            "Customer";

                          return (
                            <div
                              key={`${proposal.id}-${entry.customer_id}-${idx}`}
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
                                    <span className="font-medium">
                                      {resolvedName}
                                    </span>
                                    <Badge
                                      variant={isCredit ? "warning" : "success"}
                                      className="px-2 py-0 text-[11px]"
                                    >
                                      {isCredit
                                        ? "Udhaar Given"
                                        : "Payment Received"}
                                    </Badge>
                                  </div>
                                  <p className="mt-0.5 text-xs text-muted-foreground">
                                    {entry.description
                                      ? entry.description
                                      : "No description"}
                                    {entry.entry_date
                                      ? ` · ${formatDate(entry.entry_date)}`
                                      : " · Today"}
                                  </p>
                                </div>
                              </div>

                              <span
                                className={`font-semibold tabular-nums ${
                                  isCredit
                                    ? "text-amber-700"
                                    : "text-emerald-700"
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
    </div>
  );
}
