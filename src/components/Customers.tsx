import { useEffect, useState } from "react";

import {
  listCustomers,
  createCustomer,
  updateCustomer,
  archiveCustomer,
  restoreCustomer,
} from "../lib/khataAgent";

import type { CustomerInput, CustomerRecord } from "../../supabase/utils/types";

export default function Customers() {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingCustomer, setEditingCustomer] = useState<CustomerRecord | null>(
    null,
  );

  const [form, setForm] = useState<CustomerInput>({
    name: "",
    phone: "",
    notes: "",
  });

  async function loadCustomers() {
    try {
      setLoading(true);
      setError("");

      const data = await listCustomers(true);
      setCustomers(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load customers.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    async function fetchCustomers() {
      try {
        setLoading(true);
        setError("");
        const data = await listCustomers(true);
        setCustomers(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not load customers.",
        );
      } finally {
        setLoading(false);
      }
    }
    fetchCustomers();
  }, []);

  function resetForm() {
    setEditingCustomer(null);
    setForm({ name: "", phone: "", notes: "" });
  }

  function startEditing(customer: CustomerRecord) {
    setEditingCustomer(customer);

    setForm({
      name: customer.name,
      phone: customer.phone ?? "",
      notes: customer.notes ?? "",
    });

    setSuccess("");
    setError("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const input: CustomerInput = {
        name: form.name.trim(),
        phone: form.phone?.trim() || null,
        notes: form.notes?.trim() || null,
      };

      if (editingCustomer) {
        await updateCustomer(editingCustomer.id, input);
        setSuccess("Customer updated successfully.");
      } else {
        await createCustomer(input);
        setSuccess("Customer created successfully.");
      }

      resetForm();
      await loadCustomers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save customer.");
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(customer: CustomerRecord) {
    if (
      !window.confirm(
        `Archive ${customer.name}? Their ledger history will be preserved.`,
      )
    ) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      await archiveCustomer(customer.id);

      setSuccess("Customer archived successfully.");
      await loadCustomers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not archive customer.",
      );
    }
  }

  async function handleRestore(customer: CustomerRecord) {
    try {
      setError("");
      setSuccess("");

      await restoreCustomer(customer.id);

      setSuccess("Customer restored successfully.");
      await loadCustomers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not restore customer.",
      );
    }
  }

  const visibleCustomers = customers.filter((customer) => {
    const matchesStatus = showArchived
      ? customer.archived_at !== null
      : customer.archived_at === null;

    const matchesSearch = customer.name
      .toLowerCase()
      .includes(search.toLowerCase());

    return matchesStatus && matchesSearch;
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Customer Management
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Manage your shop's customers and their contact information.
        </p>
      </div>

      {/* Customer form */}
      <div className="rounded-xl border bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">
          {editingCustomer ? "Edit Customer" : "Add New Customer"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">
              Customer Name *
            </label>

            <input
              type="text"
              required
              maxLength={100}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Enter customer name"
              className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Phone Number
            </label>

            <input
              type="text"
              maxLength={32}
              value={form.phone ?? ""}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="e.g. 923001234567"
              className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Notes</label>

            <textarea
              maxLength={1000}
              value={form.notes ?? ""}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Additional customer information"
              rows={3}
              className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : editingCustomer
                  ? "Update Customer"
                  : "Add Customer"}
            </button>

            {editingCustomer && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border px-5 py-2 hover:bg-gray-50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Feedback */}
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Customer list */}
      <div className="rounded-xl border bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Customers</h2>

          <div className="flex gap-2">
            <button
              onClick={() => setShowArchived(false)}
              className={`rounded-lg px-4 py-2 text-sm ${
                !showArchived
                  ? "bg-blue-600 text-white"
                  : "border hover:bg-gray-50"
              }`}
            >
              Active
            </button>

            <button
              onClick={() => setShowArchived(true)}
              className={`rounded-lg px-4 py-2 text-sm ${
                showArchived
                  ? "bg-blue-600 text-white"
                  : "border hover:bg-gray-50"
              }`}
            >
              Archived
            </button>
          </div>
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customers..."
          className="mb-4 w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
        />

        {loading ? (
          <p className="py-6 text-center text-gray-500">Loading customers...</p>
        ) : visibleCustomers.length === 0 ? (
          <p className="py-6 text-center text-gray-500">No customers found.</p>
        ) : (
          <div className="divide-y">
            {visibleCustomers.map((customer) => (
              <div
                key={customer.id}
                className="flex flex-wrap items-center justify-between gap-4 py-4"
              >
                <div>
                  <h3 className="font-medium text-gray-900">{customer.name}</h3>

                  <p className="text-sm text-gray-500">
                    {customer.phone || "No phone number"}
                  </p>

                  {customer.notes && (
                    <p className="mt-1 text-sm text-gray-400">
                      {customer.notes}
                    </p>
                  )}
                </div>

                <div className="flex gap-2">
                  {showArchived ? (
                    <button
                      onClick={() => handleRestore(customer)}
                      className="rounded-lg border border-green-600 px-3 py-1.5 text-sm text-green-700 hover:bg-green-50"
                    >
                      Restore
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={() => startEditing(customer)}
                        className="rounded-lg border px-3 py-1.5 text-sm hover:bg-gray-50"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleArchive(customer)}
                        className="rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50"
                      >
                        Archive
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
