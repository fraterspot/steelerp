import { NextResponse } from "next/server";
import { db } from "@/db";
import { payments, deliveries } from "@/db/schema";
import { sql, eq } from "drizzle-orm";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const reference = searchParams.get("reference");
  
  if (!reference) {
    return NextResponse.json({ error: "reference required" }, { status: 400 });
  }
  
  const deliveryData = await db.select({ quantity: deliveries.quantity, unitPrice: deliveries.unitPrice })
    .from(deliveries)
    .where(eq(deliveries.reference, reference));
  
  let ordered = 0;
  for (const d of deliveryData) {
    ordered += (d.quantity || 0) * (d.unitPrice || 0);
  }
  
  const paymentData = await db.select({ amount: payments.amount })
    .from(payments)
    .where(eq(payments.reference, reference));
  
  let paid = 0;
  for (const p of paymentData) {
    paid += p.amount || 0;
  }
  
  const outstanding = ordered - paid;
  
  return NextResponse.json({
    reference,
    ordered,
    paid,
    outstanding,
  });
}
