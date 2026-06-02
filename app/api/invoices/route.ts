import Stripe from "stripe";
import { NextResponse } from "next/server";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
const DEMO_EMAIL = "example@example.com";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get("customerId");

    let customer: import("stripe").Stripe.Customer;
    if (customerId) {
      const fetched = await stripe.customers.retrieve(customerId);
      if (fetched.deleted) {
        return NextResponse.json({ customer: null, invoices: [] });
      }
      customer = fetched as import("stripe").Stripe.Customer;
    } else {
      const customers = await stripe.customers.list({ email: DEMO_EMAIL, limit: 1 });
      if (customers.data.length === 0) {
        return NextResponse.json({ customer: null, invoices: [] });
      }
      customer = customers.data[0];
    }
    const invoiceList = await stripe.invoices.list({
      customer: customer.id,
      status: "open",
      expand: ["data.lines"],
    });

    const invoices = invoiceList.data.map((inv) => ({
      id: inv.id,
      number: inv.number,
      created: inv.created,
      due_date: inv.due_date,
      demo_due_date: inv.metadata?.demo_due_date ? parseInt(inv.metadata.demo_due_date) : null,
      amount_due: inv.amount_due,
      amount_remaining: inv.amount_remaining,
      hosted_invoice_url: inv.hosted_invoice_url,
      po_number: inv.metadata?.po_number ?? null,
      lines: inv.lines.data.map((line) => {
        const qty = parseInt(line.metadata?.quantity ?? "") || 1;
        const unitAmt = parseInt(line.metadata?.unit_amount ?? "") || line.amount;
        return {
          id: line.id,
          description: line.description,
          quantity: qty,
          unit_amount: unitAmt,
          amount: line.amount,
        };
      }),
    }));

    return NextResponse.json({
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        tirerack_customer_id: customer.metadata?.tirerack_customer_id ?? null,
      },
      invoices,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
