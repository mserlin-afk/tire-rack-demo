import Stripe from "stripe";
import { NextResponse } from "next/server";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
const DEMO_EMAIL = "example@example.com";
const DAY = 86400;

async function buildInvoice(
  customerId: string,
  item: { description: string; unit_amount: number; quantity: number },
  poNumber: string,
  dueDateOffsetDays: number
) {
  const dueDate = Math.floor(Date.now() / 1000) + dueDateOffsetDays * DAY;

  const invoice = await stripe.invoices.create({
    customer: customerId,
    collection_method: "send_invoice",
    days_until_due: 30,
    metadata: { po_number: poNumber, demo_due_date: String(dueDate) },
  });

  await stripe.invoiceItems.create({
    customer: customerId,
    invoice: invoice.id,
    amount: item.unit_amount * item.quantity,
    currency: "usd",
    description: item.description,
    metadata: {
      quantity: String(item.quantity),
      unit_amount: String(item.unit_amount),
    },
  });

  return stripe.invoices.finalizeInvoice(invoice.id);
}

export async function POST() {
  try {
    const existing = await stripe.customers.list({ email: DEMO_EMAIL, limit: 1 });
    if (existing.data.length > 0) {
      return NextResponse.json(
        { error: "Demo data already seeded. Delete the customer in the Stripe dashboard to re-seed." },
        { status: 409 }
      );
    }

    const customer = await stripe.customers.create({
      name: "Hank's Tire & Service",
      email: DEMO_EMAIL,
      metadata: { tirerack_customer_id: "TR-10042" },
    });

    const inv1 = await buildInvoice(
      customer.id,
      { description: "Michelin P235/45R17 (Wholesale)", unit_amount: 35000, quantity: 12 },
      "PO-2026-0441",
      5
    );

    const inv2 = await buildInvoice(
      customer.id,
      { description: "Goodyear Eagle F1 Asymmetric (Wholesale)", unit_amount: 47500, quantity: 6 },
      "PO-2026-0398",
      -15
    );

    const inv3 = await buildInvoice(
      customer.id,
      { description: "Bridgestone Potenza RE-71RS (Wholesale)", unit_amount: 45000, quantity: 15 },
      "PO-2026-0455",
      20
    );

    return NextResponse.json({
      customerId: customer.id,
      invoiceIds: [inv1.id, inv2.id, inv3.id],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
