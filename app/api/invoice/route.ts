import Stripe from "stripe";
import { NextResponse } from "next/server";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(request: Request) {
  try {
    const { name, email, year, make, model, quantity = 1 } = await request.json();

    if (!name || !email || !year || !make || !model) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const customer = await stripe.customers.create({ name, email });

    const invoice = await stripe.invoices.create({
      customer: customer.id,
      collection_method: "send_invoice",
      days_until_due: 30,
    });

    const qty = Math.max(1, parseInt(quantity, 10) || 1);
    await stripe.invoiceItems.create({
      customer: customer.id,
      invoice: invoice.id,
      pricing: { price: process.env.SET_OF_TIRES_PRICE_ID! },
      quantity: qty,
      description: `${year} ${make} ${model} — ${qty} set${qty > 1 ? "s" : ""} (Wholesale)`,
      metadata: { year, make, model, quantity: String(qty) },
    });

    const finalized = await stripe.invoices.finalizeInvoice(invoice.id);

    return NextResponse.json({ url: finalized.hosted_invoice_url, customerId: customer.id });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
