"use client";

import { use, useState, useEffect } from "react";
import Link from "next/link";

interface InvoiceLine {
  id: string;
  description: string;
  quantity: number;
  unit_amount: number;
  amount: number;
}

interface Invoice {
  id: string;
  number: string;
  created: number;
  due_date: number | null;
  demo_due_date: number | null;
  amount_due: number;
  amount_remaining: number;
  hosted_invoice_url: string;
  po_number: string | null;
  lines: InvoiceLine[];
}

interface Customer {
  id: string;
  name: string;
  email: string;
  tirerack_customer_id: string | null;
}

function formatCurrency(cents: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

function formatDate(unix: number) {
  return new Date(unix * 1000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getStatus(invoice: Invoice): "Overdue" | "Due Soon" | "Current" {
  const now = Date.now() / 1000;
  const dueDate = invoice.demo_due_date ?? invoice.due_date;
  if (!dueDate) return "Current";
  if (dueDate < now) return "Overdue";
  if (dueDate < now + 7 * 86400) return "Due Soon";
  return "Current";
}

export default function CustomPortal({
  params,
}: {
  params: Promise<{ customerId: string }>;
}) {
  const { customerId } = use(params);

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/invoices?customerId=${customerId}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setCustomer(data.customer);
        setInvoices(data.invoices ?? []);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [customerId]);

  const totalDue = invoices.reduce((sum, inv) => sum + inv.amount_remaining, 0);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 px-4 py-10">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <p className="text-xs font-semibold tracking-widest text-zinc-400 uppercase mb-1">
            Tire Rack
          </p>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
            Dealer Payment Portal
          </h1>
        </div>

        {loading ? (
          <p className="text-sm text-zinc-500">Loading…</p>
        ) : error ? (
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        ) : !customer ? (
          <p className="text-sm text-zinc-500">No customer found for ID: {customerId}</p>
        ) : (
          <>
            {/* Customer summary */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 mb-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                    {customer.name}
                  </p>
                  {customer.tirerack_customer_id && (
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">
                      Customer ID: {customer.tirerack_customer_id}
                    </p>
                  )}
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">{customer.email}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-zinc-400 uppercase tracking-wide">Total Outstanding</p>
                  <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mt-0.5">
                    {formatCurrency(totalDue)}
                  </p>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    {invoices.length} open invoice{invoices.length !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>
            </div>

            {/* Invoice table */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden mb-6">
              <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800">
                <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                  Open Invoices
                </h2>
              </div>
              {invoices.length === 0 ? (
                <p className="px-6 py-8 text-center text-sm text-zinc-400">No open invoices.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-zinc-400 border-b border-zinc-100 dark:border-zinc-800">
                      <th className="px-6 py-3 font-medium">Invoice</th>
                      <th className="px-4 py-3 font-medium">Due Date</th>
                      <th className="px-4 py-3 font-medium">Items</th>
                      <th className="px-4 py-3 font-medium text-right">Invoice Amount</th>
                      <th className="px-4 py-3 font-medium text-right">Balance Due</th>
                      <th className="px-4 py-3 font-medium text-center">Status</th>
                      <th className="px-6 py-3 font-medium"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((inv, i) => {
                      const status = getStatus(inv);
                      const dueDate = inv.demo_due_date ?? inv.due_date;
                      return (
                        <tr
                          key={inv.id}
                          className={`border-b border-zinc-100 dark:border-zinc-800 last:border-0 ${
                            i % 2 === 1 ? "bg-zinc-50/50 dark:bg-zinc-800/20" : ""
                          }`}
                        >
                          <td className="px-6 py-4">
                            <div className="font-mono font-medium text-zinc-900 dark:text-zinc-50">
                              {inv.number}
                            </div>
                            {inv.po_number && (
                              <div className="text-xs text-zinc-400">PO: {inv.po_number}</div>
                            )}
                          </td>
                          <td className="px-4 py-4 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                            {dueDate ? formatDate(dueDate) : "—"}
                          </td>
                          <td className="px-4 py-4 text-zinc-600 dark:text-zinc-400">
                            {inv.lines.map((l) => (
                              <div key={l.id} className="text-xs">
                                {l.description}
                                {l.quantity > 1 ? ` × ${l.quantity}` : ""}
                              </div>
                            ))}
                          </td>
                          <td className="px-4 py-4 text-right text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                            {formatCurrency(inv.amount_due)}
                          </td>
                          <td className="px-4 py-4 text-right font-medium whitespace-nowrap">
                            <span className={inv.amount_remaining < inv.amount_due ? "text-amber-600 dark:text-amber-400" : "text-zinc-900 dark:text-zinc-50"}>
                              {formatCurrency(inv.amount_remaining)}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-center">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                                status === "Overdue"
                                  ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                                  : status === "Due Soon"
                                  ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                                  : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                              }`}
                            >
                              {status}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <Link
                              href={`/portal/${customerId}/pay/${inv.id}`}
                              className="rounded-lg bg-zinc-900 dark:bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-200 transition-colors whitespace-nowrap"
                            >
                              Pay
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            <div className="text-center">
              <Link
                href="/create"
                className="text-sm text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
              >
                Create a new invoice →
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
