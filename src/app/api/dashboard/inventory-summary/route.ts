import { NextResponse } from "next/server";
import { db } from "@/db";
import { deliveries, materialIssues, stockAdjustments, materialClasses, locations } from "@/db/schema";
import { eq, inArray, sql, and } from "drizzle-orm";

export async function GET() {
  const warehouseLocs = await db.select().from(locations).where(eq(locations.type, "warehouse"));
  const scrapLocs = await db.select().from(locations).where(eq(locations.type, "scrap"));
  const materialData = await db.select().from(materialClasses);

  let warehouseValue = 0;
  let scrapValue = 0;

  const warehouseIds = warehouseLocs.map(l => l.id);
  const scrapIds = scrapLocs.map(l => l.id);

  for (const mc of materialData) {
    for (const whId of warehouseIds) {
      const [inQty] = await db.select({
        total: sql<number>`coalesce(sum(${deliveries.quantity}), 0)`,
      })
      .from(deliveries)
      .where(and(eq(deliveries.toLocationId, whId), eq(deliveries.materialClassId, mc.id)));

      const [outQty] = await db.select({
        total: sql<number>`coalesce(sum(${materialIssues.quantity}), 0)`,
      })
      .from(materialIssues)
      .where(and(eq(materialIssues.fromLocationId, whId), eq(materialIssues.materialClassId, mc.id)));

      const [adjQty] = await db.select({
        total: sql<number>`coalesce(sum(${stockAdjustments.quantityDelta}), 0)`,
      })
      .from(stockAdjustments)
      .where(and(eq(stockAdjustments.locationId, whId), eq(stockAdjustments.materialClassId, mc.id)));

      const stock = (Number(inQty?.total) || 0) - (Number(outQty?.total) || 0) + (Number(adjQty?.total) || 0);

      if (stock > 0) {
        const [latestDelivery] = await db.select({ unitPrice: deliveries.unitPrice })
          .from(deliveries)
          .where(and(eq(deliveries.toLocationId, whId), eq(deliveries.materialClassId, mc.id)))
          .orderBy(deliveries.date)
          .limit(1);

        const unitPrice = latestDelivery?.unitPrice || 0;
        warehouseValue += stock * unitPrice;
      }
    }

    for (const scrapId of scrapIds) {
      const [inQty] = await db.select({
        total: sql<number>`coalesce(sum(${materialIssues.quantity}), 0)`,
      })
      .from(materialIssues)
      .where(and(eq(materialIssues.toLocationId, scrapId), eq(materialIssues.materialClassId, mc.id)));

      const stock = Number(inQty?.total) || 0;

      if (stock > 0) {
        const [latestDelivery] = await db.select({ unitPrice: deliveries.unitPrice })
          .from(deliveries)
          .orderBy(deliveries.date)
          .limit(1);

        const unitPrice = latestDelivery?.unitPrice || 0;
        scrapValue += stock * unitPrice * 0.3;
      }
    }
  }

  return NextResponse.json({
    warehouseValue,
    scrapValue,
    totalValue: warehouseValue + scrapValue,
  });
}
