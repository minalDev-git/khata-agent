import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, Clock, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { KpiCards } from "@/components/dashboard/KpiCards";
import { LedgerCharts } from "@/components/dashboard/LedgerCharts";
import { OutstandingBalancesCard } from "@/components/dashboard/OutstandingBalancesCard";
import { RecentTransactionsCard } from "@/components/dashboard/RecentTransactionsCard";
import {
  useCustomerBalances,
  useCustomers,
  useLedgerEntries,
  useLedgerProposals,
} from "@/hooks/useKhataData";

export default function DashboardPage() {
  const navigate = useNavigate();

  const customersQuery = useCustomers(true);
  const balancesQuery = useCustomerBalances();
  const ledgerQuery = useLedgerEntries(100);
  const proposalsQuery = useLedgerProposals(30);

  const loading =
    customersQuery.isLoading ||
    balancesQuery.isLoading ||
    ledgerQuery.isLoading;

  const firstError =
    customersQuery.error || balancesQuery.error || ledgerQuery.error;

  const customers = useMemo(
    () => customersQuery.data ?? [],
    [customersQuery.data],
  );
  const balances = useMemo(
    () => balancesQuery.data ?? [],
    [balancesQuery.data],
  );
  const entries = useMemo(() => ledgerQuery.data ?? [], [ledgerQuery.data]);
  const proposals = useMemo(
    () => proposalsQuery.data ?? [],
    [proposalsQuery.data],
  );

  const metrics = useMemo(() => {
    const activeCustomers = customers.filter((c) => c.archived_at === null);
    const archivedCustomers = customers.filter((c) => c.archived_at !== null);

    let outstandingUdhaar = 0;
    let customersWithBalanceCount = 0;
    let totalPaymentsReceived = 0;
    let totalCreditGiven = 0;

    for (const row of balances) {
      totalPaymentsReceived += row.total_paid;
      totalCreditGiven += row.total_credit;
      if (row.balance > 0) {
        outstandingUdhaar += row.balance;
        customersWithBalanceCount += 1;
      }
    }

    return {
      activeCustomersCount: activeCustomers.length,
      archivedCustomersCount: archivedCustomers.length,
      outstandingUdhaar,
      customersWithBalanceCount,
      totalPaymentsReceived,
      totalCreditGiven,
    };
  }, [customers, balances]);

  const pendingProposals = useMemo(
    () => proposals.filter((p) => p.status === "pending"),
    [proposals],
  );

  function handleRefreshAll() {
    customersQuery.refetch();
    balancesQuery.refetch();
    ledgerQuery.refetch();
    proposalsQuery.refetch();
  }

  return (
    <div className="space-y-6">
      {firstError && (
        <Alert variant="destructive" className="items-center justify-between">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <div>
              <AlertTitle>Could not load some dashboard data</AlertTitle>
              <AlertDescription>
                {firstError instanceof Error
                  ? firstError.message
                  : "Please check your connection and try again."}
              </AlertDescription>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={handleRefreshAll}>
            <RefreshCw className="size-3.5" />
            Retry
          </Button>
        </Alert>
      )}

      {pendingProposals.length > 0 && (
        <Alert variant="warning" className="items-center justify-between">
          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 size-4 shrink-0 text-amber-700" />
            <div>
              <AlertTitle>
                {pendingProposals.length} pending proposal
                {pendingProposals.length === 1 ? "" : "s"} awaiting your approval
              </AlertTitle>
              <AlertDescription>
                Review AI-extracted transactions in Khata Agent before they are recorded to your ledger.
              </AlertDescription>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => navigate("/agent")}
          >
            Review Now
          </Button>
        </Alert>
      )}

      <KpiCards loading={loading} {...metrics} />

      <LedgerCharts
        loading={loading}
        entries={entries}
        balances={balances}
      />

      <div className="grid gap-6 xl:grid-cols-5">
        <div className="xl:col-span-2">
          <OutstandingBalancesCard loading={loading} balances={balances} />
        </div>
        <div className="xl:col-span-3">
          <RecentTransactionsCard loading={loading} entries={entries} />
        </div>
      </div>
    </div>
  );
}
