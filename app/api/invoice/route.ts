import Stripe from "stripe";
import { NextResponse } from "next/server";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(request: Request) {
  try {
    const { name, email, year, make, model } = await request.json();

    if (!name || !email || !year || !make || !model) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const customer = await stripe.customers.create({ name, email });

    const invoice = await stripe.invoices.create({
      customer: customer.id,
      collection_method: "send_invoice",
      days_until_due: 30,
    });

    await stripe.invoiceItems.create({
      customer: customer.id,
      invoice: invoice.id,
      pricing: { price: process.env.SET_OF_TIRES_PRICE_ID! },
      metadata: { year, make, model },
    });

    const finalized = await stripe.invoices.finalizeInvoice(invoice.id);

    return NextResponse.json({ url: finalized.hosted_invoice_url });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
