import {
  ArrowDownLeft,
  ArrowUpRight,
  Users,
  Wallet,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPKR } from "@/lib/formatters";

interface KpiCardsProps {
  loading: boolean;
  activeCustomersCount: number;
  archivedCustomersCount: number;
  outstandingUdhaar: number;
  customersWithBalanceCount: number;
  totalPaymentsReceived: number;
  totalCreditGiven: number;
}

export function KpiCards({
  loading,
  activeCustomersCount,
  archivedCustomersCount,
  outstandingUdhaar,
  customersWithBalanceCount,
  totalPaymentsReceived,
  totalCreditGiven,
}: KpiCardsProps) {
  const recoveryRate =
    totalCreditGiven > 0
      ? Math.min(100, Math.round((totalPaymentsReceived / totalCreditGiven) * 100))
      : 0;

  const cards = [
    {
      label: "Total Customers",
      value: activeCustomersCount.toLocaleString(),
      subtext:
        archivedCustomersCount > 0
          ? `${archivedCustomersCount} archived`
          : "Active shop accounts",
      icon: Users,
      iconBox: "bg-surface-container-low border-border text-primary",
      valueClass: "text-on-surface",
      subtextClass: "text-payment-settled",
    },
    {
      label: "Total Outstanding Udhaar",
      value: formatPKR(outstandingUdhaar),
      subtext:
        customersWithBalanceCount > 0
          ? `Across ${customersWithBalanceCount} customer${customersWithBalanceCount === 1 ? "" : "s"}`
          : "All accounts settled",
      icon: Wallet,
      iconBox: "bg-udhaar-surface border-udhaar-border text-udhaar-receivable",
      valueClass: outstandingUdhaar > 0 ? "text-udhaar-receivable" : "text-on-surface",
      subtextClass: "text-muted-foreground",
    },
    {
      label: "Payments Received",
      value: formatPKR(totalPaymentsReceived),
      subtext:
        totalCreditGiven > 0
          ? `${recoveryRate}% of total credit recovered`
          : "No credit recorded yet",
      icon: ArrowDownLeft,
      iconBox: "bg-payment-surface border-payment-border text-payment-settled",
      valueClass: "text-payment-settled",
      subtextClass: "text-payment-settled",
    },
    {
      label: "Total Credit Given",
      value: formatPKR(totalCreditGiven),
      subtext: "Cumulative udhaar extended",
      icon: ArrowUpRight,
      iconBox: "bg-surface-container border-border text-on-surface-variant",
      valueClass: "text-on-surface",
      subtextClass: "text-muted-foreground",
    },
  ];

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="mt-3 h-7 w-36" />
              <Skeleton className="mt-2 h-3 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.label} className="transition-shadow hover:shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                  {card.label}
                </p>
                <div
                  className={`flex size-9 shrink-0 items-center justify-center rounded-lg border ${card.iconBox}`}
                >
                  <Icon className="size-4" />
                </div>
              </div>
              <p
                className={`mt-3 text-2xl font-semibold tracking-tight tabular-nums ${card.valueClass}`}
              >
                {card.value}
              </p>
              <p className={`mt-1 text-xs ${card.subtextClass}`}>
                {card.subtext}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
