import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, Phone } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatPKR, formatPhone, getInitials } from "@/lib/formatters";
import type { CustomerBalanceRow } from "@/types/khata";

interface OutstandingBalancesCardProps {
  loading: boolean;
  balances: CustomerBalanceRow[];
}

export function OutstandingBalancesCard({
  loading,
  balances,
}: OutstandingBalancesCardProps) {
  const navigate = useNavigate();
  const outstanding = balances.filter((b) => b.balance > 0);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle>Customers with Outstanding Balances</CardTitle>
          <CardDescription>
            Sorted by highest receivable udhaar
          </CardDescription>
        </div>
        <Link
          to="/customers"
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          View all
          <ArrowRight className="size-3.5" />
        </Link>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : outstanding.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-10 text-center">
            <CheckCircle2 className="size-8 text-emerald-600/70" />
            <p className="mt-2 text-sm font-medium">All udhaar is settled</p>
            <p className="mt-1 text-xs text-muted-foreground">
              No customers currently owe an outstanding balance.
            </p>
          </div>
        ) : (
          <div className="divide-y">
            {outstanding.slice(0, 6).map((customer) => (
              <div
                key={customer.customer_id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar>
                    <AvatarFallback className="bg-amber-100/80 text-amber-800">
                      {getInitials(customer.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {customer.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Phone className="size-3" />
                        {formatPhone(customer.phone)}
                      </span>
                      {customer.last_payment_date && (
                        <span>
                          · Paid {formatDate(customer.last_payment_date)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <div className="text-right">
                    <Badge variant="warning" className="font-semibold tabular-nums">
                      {formatPKR(customer.balance)}
                    </Badge>
                    <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                      of {formatPKR(customer.total_credit)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => navigate("/agent")}
                    title="Record payment via Khata Agent"
                  >
                    Record
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
