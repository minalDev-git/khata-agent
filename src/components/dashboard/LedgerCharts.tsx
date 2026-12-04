import { useMemo } from "react";
import { BarChart3, PieChart } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatPKR } from "@/lib/formatters";
import type { CustomerBalanceRow, LedgerEntryRow } from "@/types/khata";

interface LedgerChartsProps {
  loading: boolean;
  entries: LedgerEntryRow[];
  balances: CustomerBalanceRow[];
}

export function LedgerCharts({ loading, entries, balances }: LedgerChartsProps) {
  // Group ledger entries by entry_date (most recent 10 active days)
  const dailySeries = useMemo(() => {
    const map = new Map<
      string,
      { date: string; credit: number; paid: number }
    >();

    for (const entry of entries) {
      const key = entry.entry_date;
      const current = map.get(key) ?? { date: key, credit: 0, paid: 0 };
      if (entry.kind === "credit_given") {
        current.credit += entry.amount;
      } else {
        current.paid += entry.amount;
      }
      map.set(key, current);
    }

    return Array.from(map.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-10);
  }, [entries]);

  const maxDailyValue = useMemo(() => {
    let max = 0;
    for (const day of dailySeries) {
      max = Math.max(max, day.credit, day.paid);
    }
    return max || 1;
  }, [dailySeries]);

  const topDebtors = useMemo(
    () => balances.filter((b) => b.balance > 0).slice(0, 5),
    [balances],
  );

  const totalOutstanding = useMemo(
    () =>
      balances
        .filter((b) => b.balance > 0)
        .reduce((sum, b) => sum + b.balance, 0),
    [balances],
  );

  if (loading) {
    return (
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-52 w-full" />
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-4 w-52" />
          </CardHeader>
          <CardContent className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Daily Credit vs Payments Chart */}
      <Card className="lg:col-span-3">
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Credit vs. Payments Activity</CardTitle>
            <CardDescription>
              Daily udhaar given vs. recoveries across recent ledger dates
            </CardDescription>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-xs bg-amber-500" />
              Credit
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-xs bg-emerald-600" />
              Paid
            </span>
          </div>
        </CardHeader>
        <CardContent>
          {dailySeries.length === 0 ? (
            <div className="flex h-52 flex-col items-center justify-center rounded-lg border border-dashed text-center">
              <BarChart3 className="size-8 text-muted-foreground/50" />
              <p className="mt-2 text-sm font-medium text-muted-foreground">
                No ledger activity yet
              </p>
              <p className="text-xs text-muted-foreground">
                Approve a Khata Agent proposal to see daily cashflow trends.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex h-48 items-end gap-2 sm:gap-3 pt-4">
                {dailySeries.map((day) => {
                  const creditHeight = Math.max(
                    day.credit > 0 ? 6 : 0,
                    Math.round((day.credit / maxDailyValue) * 100),
                  );
                  const paidHeight = Math.max(
                    day.paid > 0 ? 6 : 0,
                    Math.round((day.paid / maxDailyValue) * 100),
                  );

                  return (
                    <div
                      key={day.date}
                      className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                    >
                      {/* Tooltip */}
                      <div className="pointer-events-none absolute -top-2 z-10 hidden -translate-y-full rounded-lg border bg-popover px-2.5 py-1.5 text-[11px] shadow-md group-hover:block whitespace-nowrap">
                        <p className="font-medium">{formatDate(day.date)}</p>
                        <p className="text-amber-700 tabular-nums">
                          Credit: {formatPKR(day.credit)}
                        </p>
                        <p className="text-emerald-700 tabular-nums">
                          Paid: {formatPKR(day.paid)}
                        </p>
                      </div>

                      <div className="flex h-full w-full items-end justify-center gap-1">
                        <div
                          className="w-2.5 sm:w-3.5 rounded-t-sm bg-amber-500/90 transition-all group-hover:bg-amber-500"
                          style={{ height: `${creditHeight}%` }}
                          title={`Credit: ${formatPKR(day.credit)}`}
                        />
                        <div
                          className="w-2.5 sm:w-3.5 rounded-t-sm bg-emerald-600/90 transition-all group-hover:bg-emerald-600"
                          style={{ height: `${paidHeight}%` }}
                          title={`Paid: ${formatPKR(day.paid)}`}
                        />
                      </div>

                      <span className="max-w-full truncate text-[10px] text-muted-foreground">
                        {formatDate(day.date).replace(/,\s*\d{4}$/, "")}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top Udhaar Concentration */}
      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-row items-start justify-between gap-2">
          <div>
            <CardTitle>Udhaar Concentration</CardTitle>
            <CardDescription>
              Top customers by outstanding balance
            </CardDescription>
          </div>
          <PieChart className="size-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          {topDebtors.length === 0 ? (
            <div className="flex h-52 flex-col items-center justify-center rounded-lg border border-dashed text-center">
              <p className="text-sm font-medium text-muted-foreground">
                No outstanding balances
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                All customer accounts currently have zero udhaar.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {topDebtors.map((customer) => {
                const pct =
                  totalOutstanding > 0
                    ? Math.round((customer.balance / totalOutstanding) * 100)
                    : 0;
                return (
                  <div key={customer.customer_id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="truncate font-medium">
                        {customer.name}
                      </span>
                      <span className="shrink-0 font-semibold text-amber-700 tabular-nums">
                        {formatPKR(customer.balance)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-amber-500 transition-all"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>{pct}% of total udhaar</span>
                      <span className="tabular-nums">
                        Paid {formatPKR(customer.total_paid)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
