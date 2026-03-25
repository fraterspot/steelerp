import { NextResponse } from "next/server";
import { db } from "@/db";
import { deliveries, materialIssues, stockAdjustments, materialClasses, locations } from "@/db/schema";
import { eq, sql, and } from "drizzle-orm";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const locationId = parseInt(searchParams.get("locationId") || "0");
  
  if (!locationId) {
    return NextResponse.json({ error: "locationId required" }, { status: 400 });
  }
  
  const [loc] = await db.select().from(locations).where(eq(locations.id, locationId));
  if (!loc || (loc.type !== "warehouse" && loc.type !== "scrap")) {
    return NextResponse.json({ error: "locationId must be a warehouse or scrap" }, { status: 400 });
  }
  
  const materialData = await db.select().from(materialClasses);
  
  const items: { materialClass: string; qty: number; unitPrice: number; value: number }[] = [];
  let totalValue = 0;
  
  for (const mc of materialData) {
    const [inQty] = await db.select({
      total: sql<number>`coalesce(sum(${deliveries.quantity}), 0)`,
    })
    .from(deliveries)
    .where(and(eq(deliveries.toLocationId, locationId), eq(deliveries.materialClassId, mc.id)));
    
    const [outQty] = await db.select({
      total: sql<number>`coalesce(sum(${materialIssues.quantity}), 0)`,
    })
    .from(materialIssues)
    .where(and(eq(materialIssues.fromLocationId, locationId), eq(materialIssues.materialClassId, mc.id)));
    
    const [adjQty] = await db.select({
      total: sql<number>`coalesce(sum(${stockAdjustments.quantityDelta}), 0)`,
    })
    .from(stockAdjustments)
    .where(and(eq(stockAdjustments.locationId, locationId), eq(stockAdjustments.materialClassId, mc.id)));
    
    const stock = (Number(inQty?.total) || 0) - (Number(outQty?.total) || 0) + (Number(adjQty?.total) || 0);
    
    if (stock > 0) {
      const [latestDelivery] = await db.select({ unitPrice: deliveries.unitPrice })
        .from(deliveries)
        .where(and(eq(deliveries.toLocationId, locationId), eq(deliveries.materialClassId, mc.id)))
        .orderBy(deliveries.date)
        .limit(1);
      
      const unitPrice = latestDelivery?.unitPrice || 0;
      const value = stock * unitPrice;
      
      if (unitPrice > 0) {
        items.push({
          materialClass: mc.code,
          qty: stock,
          unitPrice,
          value,
        });
        totalValue += value;
      }
    }
  }
  
  return NextResponse.json({ totalValue, items });
}
