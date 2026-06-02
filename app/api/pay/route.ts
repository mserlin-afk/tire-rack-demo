import Stripe from "stripe";
import { NextResponse } from "next/server";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(request: Request) {
  try {
    const { invoiceId, amount, reason, notes } = await request.json();

    if (!invoiceId || !amount || !reason) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const invoice = await stripe.invoices.retrieve(invoiceId);

    if (amount >= invoice.amount_due) {
      return NextResponse.json({ error: "Short pay amount must be less than invoice total" }, { status: 400 });
    }

    // Create a PaymentIntent for the partial amount.
    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: "usd",
      customer: invoice.customer as string,
      payment_method_types: ["us_bank_account"],
      description: `Short pay — ${reason}${reason === "Other" && notes ? `: ${notes}` : ""}`,
      metadata: {
        invoice_id: invoiceId,
        invoice_number: invoice.number ?? "",
        short_pay_reason: reason,
        ...(reason === "Other" && notes ? { short_pay_notes: notes } : {}),
      },
    });

    // Confirm with a test ACH payment method so the intent immediately succeeds in test mode.
    const confirmed = await stripe.paymentIntents.confirm(paymentIntent.id, {
      payment_method: "pm_usBankAccount_success",
    });

    // Attach the (now-succeeded) PaymentIntent to the invoice to record the partial payment.
    await stripe.rawRequest("POST", `/v1/invoices/${invoiceId}/attach_payment`, {
      payment_intent: confirmed.id,
    });

    const updated = await stripe.invoices.retrieve(invoiceId);

    return NextResponse.json({
      paymentIntentId: confirmed.id,
      invoiceStatus: updated.status,
      invoiceNumber: invoice.number,
      originalAmount: invoice.amount_due,
      paidAmount: amount,
      remainingBalance: updated.amount_remaining,
      reason,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
