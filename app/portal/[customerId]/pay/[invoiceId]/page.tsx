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
  hosted_invoice_url: string;
  po_number: string | null;
  customer_name: string | null;
  lines: InvoiceLine[];
}

interface ShortPayResult {
  paymentIntentId: string;
  invoiceStatus: string;
  invoiceNumber: string;
  originalAmount: number;
  paidAmount: number;
  remainingBalance: number;
  reason: string;
}

const SHORT_PAY_REASONS = [
  "Return — defective product",
  "Credit applied",
  "Pricing dispute",
  "Other",
];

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

function ResultRow({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className="flex justify-between items-baseline">
      <span className="text-xs text-zinc-400">{label}</span>
      <span className={`text-sm ${className ?? "text-zinc-700 dark:text-zinc-300"}`}>{value}</span>
    </div>
  );
}

export default function CustomPayPage({
  params,
}: {
  params: Promise<{ customerId: string; invoiceId: string }>;
}) {
  const { customerId, invoiceId } = use(params);
  const backHref = `/portal/${customerId}`;

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const [shortPayMode, setShortPayMode] = useState(false);
  const [payAmount, setPayAmount] = useState("");
  const [reason, setReason] = useState(SHORT_PAY_REASONS[0]);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [result, setResult] = useState<ShortPayResult | null>(null);

  useEffect(() => {
    fetch(`/api/invoices/${invoiceId}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setInvoice(data);
        setPayAmount(String(data.amount_due / 100));
      })
      .catch((err) => setFetchError(err instanceof Error ? err.message : "Failed to load invoice"))
      .finally(() => setLoading(false));
  }, [invoiceId]);

  async function handleShortPay(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError("");
    try {
      const amountCents = Math.round(parseFloat(payAmount) * 100);
      const res = await fetch("/api/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId,
          amount: amountCents,
          reason,
          notes: reason === "Other" ? notes : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setSubmitting(false);
    }
  }

  const dueDate = invoice?.demo_due_date ?? invoice?.due_date;

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <p className="text-sm text-zinc-500">Loading invoice…</p>
      </div>
    );
  }

  if (fetchError || !invoice) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-sm text-red-600 dark:text-red-400 mb-4">
            {fetchError || "Invoice not found"}
          </p>
          <Link href={backHref} className="text-sm text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300">
            ← Back to portal
          </Link>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-6 h-6 text-amber-600 dark:text-amber-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-1">
              Partial Payment Recorded
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
              Invoice {result.invoiceNumber}
            </p>

            <div className="bg-zinc-50 dark:bg-zinc-800 rounded-xl p-4 text-left space-y-2 mb-6">
              <ResultRow label="Original Amount" value={formatCurrency(result.originalAmount)} />
              <ResultRow
                label="Amount Paid"
                value={formatCurrency(result.paidAmount)}
                className="text-green-600 dark:text-green-400 font-semibold"
              />
              <ResultRow
                label="Remaining Balance"
                value={formatCurrency(result.remainingBalance)}
                className="text-red-600 dark:text-red-400"
              />
              <div className="pt-2 border-t border-zinc-200 dark:border-zinc-700 space-y-1">
                <ResultRow label="Reason" value={result.reason} />
              </div>
              <div>
                <p className="text-xs text-zinc-400">Payment Intent</p>
                <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400 break-all mt-0.5">
                  {result.paymentIntentId}
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-400">Invoice Status</p>
                <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400 break-all mt-0.5 capitalize">
                  {result.invoiceStatus?.replace(/_/g, " ")}
                </p>
              </div>
            </div>

            <Link
              href={backHref}
              className="block w-full rounded-lg bg-zinc-900 dark:bg-zinc-50 px-4 py-2.5 text-sm font-semibold text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-200 transition-colors text-center"
            >
              Back to Portal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 px-4 py-10">
      <div className="max-w-lg mx-auto">
        <Link
          href={backHref}
          className="text-sm text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors mb-6 inline-block"
        >
          ← Back to portal
        </Link>

        {/* Invoice detail card */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 mb-5">
          <div className="flex items-start justify-between mb-5">
            <div>
              <p className="text-xs font-semibold tracking-widest text-zinc-400 uppercase mb-1">
                Tire Rack
              </p>
              <p className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
                Invoice {invoice.number}
              </p>
              {invoice.po_number && (
                <p className="text-sm text-zinc-500 dark:text-zinc-400">PO: {invoice.po_number}</p>
              )}
              {invoice.customer_name && (
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                  {invoice.customer_name}
                </p>
              )}
            </div>
            <div className="text-right">
              <p className="text-xs text-zinc-400 mb-0.5">Due Date</p>
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                {dueDate ? formatDate(dueDate) : "—"}
              </p>
            </div>
          </div>

          <table className="w-full text-sm mb-4">
            <thead>
              <tr className="text-left text-xs text-zinc-400 border-b border-zinc-100 dark:border-zinc-800">
                <th className="pb-2 font-medium">Description</th>
                <th className="pb-2 font-medium text-right">Qty</th>
                <th className="pb-2 font-medium text-right">Unit Price</th>
                <th className="pb-2 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {invoice.lines.map((line) => (
                <tr
                  key={line.id}
                  className="border-b border-zinc-50 dark:border-zinc-800/50 last:border-0"
                >
                  <td className="py-2.5 text-zinc-700 dark:text-zinc-300">{line.description}</td>
                  <td className="py-2.5 text-right text-zinc-500">{line.quantity}</td>
                  <td className="py-2.5 text-right text-zinc-500">
                    {formatCurrency(line.unit_amount)}
                  </td>
                  <td className="py-2.5 text-right font-medium text-zinc-900 dark:text-zinc-50">
                    {formatCurrency(line.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td
                  colSpan={3}
                  className="pt-3 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wide"
                >
                  Total Due
                </td>
                <td className="pt-3 text-right text-lg font-bold text-zinc-900 dark:text-zinc-50">
                  {formatCurrency(invoice.amount_due)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Payment options */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6">
          <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-4">Payment</h3>

          {!shortPayMode ? (
            <div className="space-y-3">
              <a
                href={invoice.hosted_invoice_url}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full rounded-lg bg-zinc-900 dark:bg-zinc-50 px-4 py-3 text-sm font-semibold text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-200 transition-colors text-center"
              >
                Pay in Full — {formatCurrency(invoice.amount_due)}
              </a>
              <button
                onClick={() => setShortPayMode(true)}
                className="block w-full rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-3 text-sm font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center"
              >
                Short Pay (partial amount)
              </button>
            </div>
          ) : (
            <form onSubmit={handleShortPay} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Amount to Pay ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={(invoice.amount_due / 100 - 0.01).toFixed(2)}
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  required
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-zinc-500"
                />
                {payAmount && !isNaN(parseFloat(payAmount)) && (
                  <p className="mt-1 text-xs text-zinc-400">
                    Remaining:{" "}
                    {formatCurrency(invoice.amount_due - Math.round(parseFloat(payAmount) * 100))}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  Reason <span className="text-red-500">*</span>
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                  className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-zinc-500"
                >
                  {SHORT_PAY_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              {reason === "Other" && (
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Notes
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    placeholder="Describe the reason…"
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500"
                  />
                </div>
              )}

              {submitError && (
                <p className="text-sm text-red-600 dark:text-red-400">{submitError}</p>
              )}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShortPayMode(false);
                    setSubmitError("");
                    setPayAmount(String(invoice.amount_due / 100));
                  }}
                  className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2.5 text-sm font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-lg bg-zinc-900 dark:bg-zinc-50 px-4 py-2.5 text-sm font-semibold text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {submitting ? "Recording…" : "Submit Short Pay"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
