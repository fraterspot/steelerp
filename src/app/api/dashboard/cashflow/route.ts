import { NextResponse } from "next/server";
import { db } from "@/db";
import { payments, deliveries } from "@/db/schema";
import { sql, eq } from "drizzle-orm";

export async function GET() {
  const [totalPaidResult] = await db.select({
    total: sql<number>`coalesce(sum(${payments.amount}), 0)`,
  }).from(payments);
  
  const deliveryData = await db.select({ quantity: deliveries.quantity, unitPrice: deliveries.unitPrice })
    .from(deliveries)
    .where(sql`${deliveries.unitPrice} is not null`);
  
  let totalOrdered = 0;
  for (const d of deliveryData) {
    totalOrdered += (d.quantity || 0) * (d.unitPrice || 0);
  }
  
  const totalPaid = Number(totalPaidResult?.total) || 0;
  const totalOutstanding = totalOrdered - totalPaid;
  
  return NextResponse.json({
    totalOrdered,
    totalPaid,
    totalOutstanding,
  });
}
