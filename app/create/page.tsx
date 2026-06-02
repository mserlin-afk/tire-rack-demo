"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const YEARS = Array.from({ length: 2026 - 1981 + 1 }, (_, i) => 2026 - i);

type Step = "order" | "dealer" | "result";

interface NHTSAMake {
  MakeId: number;
  MakeName: string;
}

interface NHTSAModel {
  Model_ID: number;
  Model_Name: string;
}

export default function CreateInvoice() {
  const [step, setStep] = useState<Step>("order");

  const [year, setYear] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [quantity, setQuantity] = useState(4);
  const [makes, setMakes] = useState<string[]>([]);
  const [models, setModels] = useState<string[]>([]);
  const [makesLoading, setMakesLoading] = useState(false);
  const [modelsLoading, setModelsLoading] = useState(false);

  const [dealerName, setDealerName] = useState("");
  const [dealerEmail, setDealerEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [invoiceUrl, setInvoiceUrl] = useState("");
  const [newCustomerId, setNewCustomerId] = useState("");

  useEffect(() => {
    if (!year) return;
    setMake("");
    setModel("");
    setMakes([]);
    setModels([]);
    setMakesLoading(true);
    fetch("https://vpic.nhtsa.dot.gov/api/vehicles/GetMakesForVehicleType/car?format=json")
      .then((r) => r.json())
      .then((data) => {
        const sorted: string[] = data.Results.map((m: NHTSAMake) => m.MakeName).sort(
          (a: string, b: string) => a.localeCompare(b)
        );
        setMakes(sorted);
      })
      .finally(() => setMakesLoading(false));
  }, [year]);

  useEffect(() => {
    if (!year || !make) return;
    setModel("");
    setModels([]);
    setModelsLoading(true);
    fetch(
      `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/${encodeURIComponent(make)}/modelyear/${year}?format=json`
    )
      .then((r) => r.json())
      .then((data) => {
        const sorted: string[] = data.Results.map((m: NHTSAModel) => m.Model_Name).sort(
          (a: string, b: string) => a.localeCompare(b)
        );
        setModels(sorted);
      })
      .finally(() => setModelsLoading(false));
  }, [year, make]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: dealerName, email: dealerEmail, year, make, model, quantity }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create invoice");
      setInvoiceUrl(data.url);
      setNewCustomerId(data.customerId ?? "");
      setStep("result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setStep("order");
    setYear("");
    setMake("");
    setModel("");
    setQuantity(4);
    setMakes([]);
    setModels([]);
    setDealerName("");
    setDealerEmail("");
    setInvoiceUrl("");
    setNewCustomerId("");
    setError("");
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold tracking-widest text-zinc-400 uppercase mb-1">
            Tire Rack
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Create Dealer Invoice
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Generate a wholesale invoice for a tire shop order
          </p>
        </div>

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-3 mb-8">
          {(["order", "dealer", "result"] as Step[]).map((s, i) => (
            <div key={s} className="flex items-center gap-3">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                  step === s
                    ? "bg-zinc-900 text-white dark:bg-zinc-50 dark:text-zinc-900"
                    : step === "result" || (step === "dealer" && i === 0)
                    ? "bg-zinc-300 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300"
                    : "border border-zinc-300 text-zinc-400 dark:border-zinc-600"
                }`}
              >
                {i + 1}
              </div>
              {i < 2 && <div className="w-8 h-px bg-zinc-200 dark:bg-zinc-700" />}
            </div>
          ))}
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-sm border border-zinc-200 dark:border-zinc-800 p-6">
          {/* Step 1: Order details */}
          {step === "order" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-1">
                  Order details
                </h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  Select the vehicle fitment and quantity for this wholesale order.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Year
                  </label>
                  <select
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-zinc-500"
                  >
                    <option value="">Select year</option>
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Make
                  </label>
                  <select
                    value={make}
                    onChange={(e) => setMake(e.target.value)}
                    disabled={!year || makesLoading}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-zinc-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="">{makesLoading ? "Loading…" : "Select make"}</option>
                    {makes.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Model
                  </label>
                  <select
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    disabled={!make || modelsLoading}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-zinc-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="">{modelsLoading ? "Loading…" : "Select model"}</option>
                    {models.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Sets to Order
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-zinc-500"
                  />
                </div>
              </div>

              <button
                onClick={() => setStep("dealer")}
                disabled={!year || !make || !model}
                className="w-full rounded-lg bg-zinc-900 dark:bg-zinc-50 px-4 py-2.5 text-sm font-semibold text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Continue
              </button>
            </div>
          )}

          {/* Step 2: Dealer details */}
          {step === "dealer" && (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-1">
                  Dealer details
                </h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  Invoice for {quantity} set{quantity !== 1 ? "s" : ""} —{" "}
                  <span className="font-medium text-zinc-700 dark:text-zinc-300">
                    {year} {make} {model}
                  </span>
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Dealer Name
                  </label>
                  <input
                    type="text"
                    value={dealerName}
                    onChange={(e) => setDealerName(e.target.value)}
                    required
                    placeholder="Hank's Tire & Service"
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Dealer Email
                  </label>
                  <input
                    type="email"
                    value={dealerEmail}
                    onChange={(e) => setDealerEmail(e.target.value)}
                    required
                    placeholder="example@example.com"
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-50 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-500"
                  />
                </div>
              </div>

              {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep("order")}
                  className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2.5 text-sm font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-lg bg-zinc-900 dark:bg-zinc-50 px-4 py-2.5 text-sm font-semibold text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {submitting ? "Generating…" : "Create Invoice"}
                </button>
              </div>
            </form>
          )}

          {/* Step 3: Result */}
          {step === "result" && (
            <div className="space-y-5 text-center">
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 mx-auto">
                <svg
                  className="w-6 h-6 text-green-600 dark:text-green-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>

              <div>
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  Invoice created
                </h2>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                  {quantity} set{quantity !== 1 ? "s" : ""} — {year} {make} {model}
                </p>
              </div>

              <a
                href={invoiceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full rounded-lg bg-zinc-900 dark:bg-zinc-50 px-4 py-2.5 text-sm font-semibold text-white dark:text-zinc-900 hover:bg-zinc-700 dark:hover:bg-zinc-200 transition-colors"
              >
                View Invoice ↗
              </a>

              {newCustomerId && (
                <div className="space-y-2">
                  <Link
                    href={`/portal/${newCustomerId}`}
                    className="block w-full rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2.5 text-sm font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors text-center"
                  >
                    Open Dealer Portal
                  </Link>
                </div>
              )}

              <button
                onClick={reset}
                className="text-sm text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
              >
                Create another invoice
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
