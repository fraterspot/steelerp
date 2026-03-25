import { NextResponse } from "next/server";
import { db } from "@/db";
import { deliveries, payments } from "@/db/schema";
import { sql, eq } from "drizzle-orm";

export async function GET() {
  const deliveryData = await db.select({
    reference: deliveries.reference,
    quantity: deliveries.quantity,
    unitPrice: deliveries.unitPrice,
  }).from(deliveries).where(sql`${deliveries.unitPrice} is not null`);
  
  const paymentData = await db.select({
    date: payments.date,
    reference: payments.reference,
    amount: payments.amount,
    vendor: payments.vendor,
    notes: payments.notes,
  }).from(payments);
  
  const ordersByRef: Record<string, { ordered: number; vendor?: string }> = {};
  
  for (const d of deliveryData) {
    if (d.reference) {
      if (!ordersByRef[d.reference]) {
        ordersByRef[d.reference] = { ordered: 0 };
      }
      ordersByRef[d.reference].ordered += (d.quantity || 0) * (d.unitPrice || 0);
    }
  }
  
  const paymentsByRef: Record<string, { paid: number; date?: string; vendor?: string; notes?: string }> = {};
  
  for (const p of paymentData) {
    if (p.reference) {
      if (!paymentsByRef[p.reference]) {
        paymentsByRef[p.reference] = { paid: 0 };
      }
      paymentsByRef[p.reference].paid += p.amount || 0;
      if (p.date) paymentsByRef[p.reference].date = new Date(p.date).toISOString().split("T")[0];
      if (p.vendor) paymentsByRef[p.reference].vendor = p.vendor;
      if (p.notes) paymentsByRef[p.reference].notes = p.notes;
    }
  }
  
  const allRefs = new Set([...Object.keys(ordersByRef), ...Object.keys(paymentsByRef)]);
  
  const rows: string[] = ["Date,Reference,Vendor,OrderedAmount,PaidAmount,Outstanding,Notes"];
  
  for (const ref of allRefs) {
    const order = ordersByRef[ref] || { ordered: 0 };
    const payment = paymentsByRef[ref] || { paid: 0 };
    const outstanding = order.ordered - payment.paid;
    
    rows.push([
      payment.date || "",
      ref,
      payment.vendor || order.vendor || "",
      order.ordered.toFixed(2),
      payment.paid.toFixed(2),
      outstanding.toFixed(2),
      payment.notes || ""
    ].join(","));
  }
  
  rows.sort((a, b) => {
    if (a === b) return 0;
    const refA = a.split(",")[1];
    const refB = b.split(",")[1];
    return refA.localeCompare(refB);
  });
  
  const totalOrdered = Object.values(ordersByRef).reduce((sum, o) => sum + o.ordered, 0);
  const totalPaid = Object.values(paymentsByRef).reduce((sum, p) => sum + p.paid, 0);
  
  rows.push(["", "TOTAL", "", totalOrdered.toFixed(2), totalPaid.toFixed(2), (totalOrdered - totalPaid).toFixed(2), ""].join(","));
  
  const csv = rows.join("\n");
  
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": "attachment; filename=cashflow.csv"
    }
  });
}
