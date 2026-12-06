import { AlertCircle, Bot, UserPlus } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatPKR } from "@/lib/formatters";
import type {
  AgentPrepareResponse,
  CustomerWithPayments,
  OutstandingCustomer,
} from "@/types/khata";

interface AgentResponsePanelProps {
  response: AgentPrepareResponse;
  onAddMissingCustomer: () => void;
}

export function AgentResponsePanel({
  response,
  onAddMissingCustomer,
}: AgentResponsePanelProps) {
  return (
    <Alert
      variant={response.success ? "info" : "destructive"}
      className="mt-2"
    >
      {response.success ? (
        <Bot className="mt-0.5 size-4 shrink-0" />
      ) : (
        <AlertCircle className="mt-0.5 size-4 shrink-0" />
      )}
      <div className="flex-1 space-y-2">
        <AlertTitle>
          {response.success ? "Khata Agent Response" : "Action Needed"}
        </AlertTitle>
        <AlertDescription className="text-sm opacity-100 whitespace-pre-line">
          {response.message || response.error || "Request processed."}
        </AlertDescription>

        {response.errors && response.errors.length > 0 && (
          <ul className="list-disc pl-4 text-xs">
            {response.errors.map((err, i) => <li key={i}>{err}</li>)}
          </ul>
        )}

        {response.unresolved_customers &&
          response.unresolved_customers.length > 0 && (
            <div className="pt-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onAddMissingCustomer}
              >
                <UserPlus className="size-3.5" />
                Add Missing Customer
              </Button>
            </div>
          )}

        {response.intent === "customer_list" &&
          Array.isArray(response.data) && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {response.data.map((customer) => (
                <Badge
                  key={"id" in customer ? customer.id : customer.customer_id}
                  variant="secondary"
                >
                  {customer.name}
                </Badge>
              ))}
            </div>
          )}

        {response.intent === "customer_outstanding" &&
          Array.isArray(response.data) && (
            <div className="space-y-2 pt-2">
              {response.data.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Filhal kisi customer ka udhaar baqi nahi hai.
                </p>
              ) : (
                (response.data as OutstandingCustomer[]).map((customer) => (
                  <div
                    key={customer.customer_id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2.5"
                  >
                    <span className="font-medium">{customer.name}</span>
                    <span className="font-semibold tabular-nums text-amber-700">
                      {formatPKR(customer.balance)}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

        {response.intent === "recent_payments" &&
          Array.isArray(response.data) && (
            <div className="space-y-2 pt-2">
              {response.data.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Abhi kisi customer ki adaigi record nahi hui.
                </p>
              ) : (
                (response.data as CustomerWithPayments[]).map((customer) => (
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
                ))
              )}
            </div>
          )}
      </div>
    </Alert>
  );
}
