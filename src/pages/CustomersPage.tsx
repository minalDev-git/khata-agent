import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  Archive,
  Loader2,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Users,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDate, formatPKR, formatPhone, getInitials } from "@/lib/formatters";
import {
  useArchiveCustomer,
  useCreateCustomer,
  useCustomerBalances,
  useCustomers,
  useRestoreCustomer,
  useUpdateCustomer,
} from "@/hooks/useKhataData";
import type { CustomerInput, CustomerRecord } from "../../supabase/utils/types";

export default function CustomersPage() {
  const [statusTab, setStatusTab] = useState<"active" | "archived">("active");
  const [search, setSearch] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerRecord | null>(
    null,
  );
  const [form, setForm] = useState<CustomerInput>({
    name: "",
    phone: "",
    notes: "",
  });

  const [archiveTarget, setArchiveTarget] = useState<CustomerRecord | null>(
    null,
  );

  const customersQuery = useCustomers(true);
  const balancesQuery = useCustomerBalances();
  const createMutation = useCreateCustomer();
  const updateMutation = useUpdateCustomer();
  const archiveMutation = useArchiveCustomer();
  const restoreMutation = useRestoreCustomer();

  const showArchived = statusTab === "archived";

  const balanceByCustomerId = useMemo(() => {
    const map = new Map<
      string,
      { balance: number; totalCredit: number; totalPaid: number }
    >();
    for (const row of balancesQuery.data ?? []) {
      map.set(row.customer_id, {
        balance: row.balance,
        totalCredit: row.total_credit,
        totalPaid: row.total_paid,
      });
    }
    return map;
  }, [balancesQuery.data]);

  const customers = useMemo(
    () => customersQuery.data ?? [],
    [customersQuery.data],
  );

  const activeCount = useMemo(
    () => customers.filter((c) => c.archived_at === null).length,
    [customers],
  );
  const archivedCount = customers.length - activeCount;

  const visibleCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((customer) => {
      const matchesStatus = showArchived
        ? customer.archived_at !== null
        : customer.archived_at === null;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        customer.name.toLowerCase().includes(q) ||
        (customer.phone ?? "").toLowerCase().includes(q) ||
        (customer.notes ?? "").toLowerCase().includes(q)
      );
    });
  }, [customers, showArchived, search]);

  function openCreateDialog() {
    setEditingCustomer(null);
    setForm({ name: "", phone: "", notes: "" });
    setFormOpen(true);
  }

  function openEditDialog(customer: CustomerRecord) {
    setEditingCustomer(customer);
    setForm({
      name: customer.name,
      phone: customer.phone ?? "",
      notes: customer.notes ?? "",
    });
    setFormOpen(true);
  }

  async function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input: CustomerInput = {
      name: form.name.trim(),
      phone: form.phone?.trim() || null,
      notes: form.notes?.trim() || null,
    };

    try {
      if (editingCustomer) {
        await updateMutation.mutateAsync({
          customerId: editingCustomer.id,
          input,
        });
        toast.success(`${input.name} updated.`);
      } else {
        await createMutation.mutateAsync(input);
        toast.success(`${input.name} added to your khata.`);
      }
      setFormOpen(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not save customer.",
      );
    }
  }

  async function confirmArchive() {
    if (!archiveTarget) return;
    try {
      await archiveMutation.mutateAsync(archiveTarget.id);
      toast.success(`${archiveTarget.name} archived. Ledger history preserved.`);
      setArchiveTarget(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not archive customer.",
      );
    }
  }

  async function handleRestore(customer: CustomerRecord) {
    try {
      await restoreMutation.mutateAsync(customer.id);
      toast.success(`${customer.name} restored to active customers.`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not restore customer.",
      );
    }
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Customer Directory</CardTitle>
            <CardDescription>
              Search customers, inspect udhaar balances, or manage shop accounts.
            </CardDescription>
          </div>

          <Button onClick={openCreateDialog}>
            <Plus className="size-4" />
            Add Customer
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, phone, or notes..."
                className="pl-9"
              />
            </div>

            <Tabs
              value={statusTab}
              onValueChange={(v) => setStatusTab(v as "active" | "archived")}
            >
              <TabsList>
                <TabsTrigger value="active">
                  Active
                  <span className="rounded-full bg-muted px-1.5 text-[11px] text-muted-foreground">
                    {activeCount}
                  </span>
                </TabsTrigger>
                <TabsTrigger value="archived">
                  Archived
                  <span className="rounded-full bg-muted px-1.5 text-[11px] text-muted-foreground">
                    {archivedCount}
                  </span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Table / States */}
          {customersQuery.isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          ) : customersQuery.error ? (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>
                {customersQuery.error instanceof Error
                  ? customersQuery.error.message
                  : "Could not load customers."}
              </AlertDescription>
            </Alert>
          ) : visibleCustomers.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-12 text-center">
              <Users className="size-8 text-muted-foreground/50" />
              <p className="mt-2 text-sm font-medium">
                {search
                  ? "No matching customers"
                  : showArchived
                    ? "No archived customers"
                    : "No customers yet"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {search
                  ? "Try a different name or phone number."
                  : showArchived
                    ? "Archived customers will appear here."
                    : "Add your first customer to start tracking their udhaar."}
              </p>
              {!search && !showArchived && (
                <Button
                  size="sm"
                  className="mt-4"
                  onClick={openCreateDialog}
                >
                  <Plus className="size-3.5" />
                  Add Customer
                </Button>
              )}
            </div>
          ) : (
            <div className="rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead className="hidden md:table-cell">Phone</TableHead>
                    <TableHead>Udhaar Balance</TableHead>
                    <TableHead className="hidden sm:table-cell">Added</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleCustomers.map((customer) => {
                    const stats = balanceByCustomerId.get(customer.id);
                    const balance = stats?.balance ?? 0;

                    return (
                      <TableRow key={customer.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar>
                              <AvatarFallback>
                                {getInitials(customer.name)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-foreground">
                                {customer.name}
                              </p>
                              {customer.notes ? (
                                <p className="max-w-[240px] truncate text-xs text-muted-foreground">
                                  {customer.notes}
                                </p>
                              ) : (
                                <p className="text-xs text-muted-foreground md:hidden">
                                  {formatPhone(customer.phone)}
                                </p>
                              )}
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="hidden text-xs text-muted-foreground md:table-cell">
                          <span className="inline-flex items-center gap-1.5">
                            <Phone className="size-3.5" />
                            {formatPhone(customer.phone)}
                          </span>
                        </TableCell>

                        <TableCell>
                          {balance > 0 ? (
                            <Badge variant="warning" className="tabular-nums">
                              {formatPKR(balance)}
                            </Badge>
                          ) : balance < 0 ? (
                            <Badge variant="success" className="tabular-nums">
                              Advance {formatPKR(Math.abs(balance))}
                            </Badge>
                          ) : (
                            <Badge variant="muted">Settled</Badge>
                          )}
                        </TableCell>

                        <TableCell className="hidden text-xs text-muted-foreground sm:table-cell whitespace-nowrap">
                          {formatDate(customer.created_at)}
                        </TableCell>

                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            {showArchived ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={restoreMutation.isPending}
                                onClick={() => handleRestore(customer)}
                              >
                                <RotateCcw className="size-3.5" />
                                Restore
                              </Button>
                            ) : (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openEditDialog(customer)}
                                >
                                  <Pencil className="size-3.5" />
                                  Edit
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="destructive-soft"
                                  onClick={() => setArchiveTarget(customer)}
                                >
                                  <Archive className="size-3.5" />
                                  Archive
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Customer Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent onClose={() => setFormOpen(false)}>
          <DialogHeader>
            <DialogTitle>
              {editingCustomer ? "Edit Customer" : "Add New Customer"}
            </DialogTitle>
            <DialogDescription>
              {editingCustomer
                ? "Update customer contact details or notes."
                : "Create a customer account to track udhaar and payments."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="customer-name">Customer Name *</Label>
              <Input
                id="customer-name"
                required
                maxLength={100}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Haji Muhammad Ali"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="customer-phone">Phone Number</Label>
              <Input
                id="customer-phone"
                maxLength={32}
                value={form.phone ?? ""}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="e.g. 923001234567"
              />
              <p className="text-[11px] text-muted-foreground">
                Use 92XXXXXXXXXX format for WhatsApp compatibility.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="customer-notes">Notes</Label>
              <Textarea
                id="customer-notes"
                maxLength={1000}
                rows={3}
                value={form.notes ?? ""}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Shop address, reference, or credit limit notes..."
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving || !form.name.trim()}>
                {isSaving && <Loader2 className="size-4 animate-spin" />}
                {editingCustomer ? "Save Changes" : "Add Customer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Archive Confirmation Dialog */}
      <Dialog
        open={archiveTarget !== null}
        onOpenChange={(open) => {
          if (!open) setArchiveTarget(null);
        }}
      >
        <DialogContent onClose={() => setArchiveTarget(null)}>
          <DialogHeader>
            <DialogTitle>Archive {archiveTarget?.name}?</DialogTitle>
            <DialogDescription>
              Archiving hides this customer from your active list while preserving all past ledger entries and balances. You can restore them anytime.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setArchiveTarget(null)}
              disabled={archiveMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={confirmArchive}
              disabled={archiveMutation.isPending}
            >
              {archiveMutation.isPending && (
                <Loader2 className="size-4 animate-spin" />
              )}
              Archive Customer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
