import Stripe from "stripe";
import { NextResponse } from "next/server";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ invoiceId: string }> }
) {
  try {
    const { invoiceId } = await params;
    const inv = await stripe.invoices.retrieve(invoiceId, {
      expand: ["lines"],
    });

    return NextResponse.json({
      id: inv.id,
      number: inv.number,
      created: inv.created,
      due_date: inv.due_date,
      demo_due_date: inv.metadata?.demo_due_date ? parseInt(inv.metadata.demo_due_date) : null,
      amount_due: inv.amount_remaining,
      hosted_invoice_url: inv.hosted_invoice_url,
      po_number: inv.metadata?.po_number ?? null,
      customer_name: inv.customer_name ?? null,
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
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
