import { Link } from "react-router-dom";
import { ArrowDownLeft, ArrowRight, ArrowUpRight, ReceiptText } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, formatPKR } from "@/lib/formatters";
import type { LedgerEntryRow } from "@/types/khata";

interface RecentTransactionsCardProps {
  loading: boolean;
  entries: LedgerEntryRow[];
}

export function RecentTransactionsCard({
  loading,
  entries,
}: RecentTransactionsCardProps) {
  const recent = entries.slice(0, 8);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle>Recent Ledger Transactions</CardTitle>
          <CardDescription>
            Approved udhaar and payment entries recorded in your khata
          </CardDescription>
        </div>
        <Link
          to="/agent"
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          Add entry
          <ArrowRight className="size-3.5" />
        </Link>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </div>
        ) : recent.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-10 text-center">
            <ReceiptText className="size-8 text-muted-foreground/60" />
            <p className="mt-2 text-sm font-medium">No transactions recorded</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Use Khata Agent to record your first udhaar or payment.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="hidden sm:table-cell">Note</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recent.map((entry) => {
                const isCredit = entry.kind === "credit_given";
                return (
                  <TableRow key={entry.id}>
                    <TableCell className="font-medium">
                      {entry.customers?.name ?? "Unknown Customer"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={isCredit ? "warning" : "success"}>
                        {isCredit ? (
                          <ArrowUpRight className="size-3" />
                        ) : (
                          <ArrowDownLeft className="size-3" />
                        )}
                        {isCredit ? "Udhaar" : "Payment"}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden max-w-[200px] truncate text-xs text-muted-foreground sm:table-cell">
                      {entry.description || "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDate(entry.entry_date)}
                    </TableCell>
                    <TableCell
                      className={`text-right font-semibold tabular-nums whitespace-nowrap ${
                        isCredit ? "text-amber-700" : "text-emerald-700"
                      }`}
                    >
                      {isCredit ? "+" : "-"}
                      {formatPKR(entry.amount)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
