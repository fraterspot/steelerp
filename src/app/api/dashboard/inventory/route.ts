import { NextResponse } from "next/server";
import { db } from "@/db";
import { deliveries, materialIssues, stockAdjustments, materialClasses, locations } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const locationId = parseInt(searchParams.get("locationId") || "0");
  
  if (!locationId) {
    return NextResponse.json({ error: "locationId required" }, { status: 400 });
  }
  
  const [loc] = await db.select().from(locations).where(eq(locations.id, locationId));
  if (!loc || loc.type !== "warehouse") {
    return NextResponse.json({ error: "locationId must be a warehouse" }, { status: 400 });
  }
  
  const materialData = await db.select().from(materialClasses);
  
  const result = [];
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
    
    result.push({
      materialClass: mc.code,
      stock,
      in: Number(inQty?.total) || 0,
      out: Number(outQty?.total) || 0,
      adjustment: Number(adjQty?.total) || 0,
    });
  }
  
  return NextResponse.json(result);
}
